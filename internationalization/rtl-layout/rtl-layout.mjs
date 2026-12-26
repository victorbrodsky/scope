#!/usr/bin/env node
// scope-fix:rtl (#790, 93.40: Hebrew now, Arabic later): one stylesheet for both directions. The language build writes <html dir="rtl">
// for a right-to-left language; this script makes the pages lay out correctly there while the English (left-to-right) rendering stays
// pixel-identical:
//   1. every physical left/right property of the stylesheets, of the style attributes and of the cssText strings the code writes becomes
//      its logical twin (lib/logical-css.mjs: margin/padding/border-left -> -inline-start, text-align left -> start, left -> inset-inline-
//      start, asymmetric shorthands and corner radii), which computes to the same value in a left-to-right page;
//   2. a sheet active only under :root[dir="rtl"] (plus the font stacks of the scripts the embedded fonts lack, active only under
//      :lang(he), :lang(zh), ...) with what a logical property cannot express: the drawer's slide-in transform, floats, arrows that
//      point a direction, the MathML formulas and the formula rows as left-to-right islands (owner, #790: every formula in an explicit
//      dir="ltr" island), and the raw numbers, intervals and English acronyms of the sticky bar and the cards as isolated left-to-right
//      islands (the sticky bar itself keeps the page's natural right-to-left direction).
//
//   node rtl-layout.mjs --calculator <in.html> <out.html> [--minified <index.html>] [--check]
//   node rtl-layout.mjs --manual <in manual/index.html> <out.html> [--check]
//   node rtl-layout.mjs --page <in privacy-policy.html|terms-of-use.html> <out.html> [--check]
//   node rtl-layout.mjs --tour <in scope-tour.src.js> <out scope-tour.src.js> [--minify <scope-tour.js>] [--check]
//   --check: every step and check runs, nothing is written. --report: the conversion counts as JSON (nothing written).
// Idempotent (marker scope-fix:rtl); counted anchors (each insertion point is found exactly once; the conversion's postcondition: a
// second conversion of the output changes nothing); every inline script compiles, the count unchanged; the static DOM-keyword count
// of compute_n_kernel unchanged; the English texts the language pipeline extracts unchanged (the same unit keys and texts); atomic writes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { convertSheet, convertDecls, residue } from './lib/logical-css.mjs';
import { RTL_SHEETS } from './lib/rtl-sheets.mjs';

const MARK = 'scope-fix:rtl';
const argv = process.argv.slice(2);
const die = (m) => { console.error('rtl-layout: ' + m); process.exit(1); };
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const CHECK = has('check') || has('report');
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
const guard = (p) => { if (/\/\.claude\/worktrees\/v9339\//.test(path.resolve(p))) die('refusing to write under a release worktree: ' + p); };

function scripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1]; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$|^module$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
const compileAll = (html, what) => { const sc = scripts(html); sc.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; };
const kernelDom = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); if (i < 0 || j < 0) return null; const k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };

// the style blocks of a page (not the font blocks), converted; then the style attributes and cssText strings anywhere in the file
function convertHtml(t, stats, ctx = {}, protect = []) {
  // first the style attributes and cssText strings, at their offsets in the input (a range in `protect` is a unit text that holds a raw tag
  // with its style: its key is the hash of that text, so it is kept as it is, or every language's translation of it would go stale)
  const inProt = (o) => protect.some(([a, b]) => o >= a && o < b);
  const attr = (q) => new RegExp('(\\sstyle=' + q + ')([^' + q + '<>]*)(' + q + ')', 'g');
  const physical = /(margin|padding|border)-(left|right)|text-align\s*:\s*(left|right)|(^|[;\s])(left|right)\s*:|(margin|padding|border-radius|inset)\s*:/i;
  const one = (pre, css, post, kind, off) => {
    if (!physical.test(css)) return pre + css + post;
    if (inProt(off)) { (stats.keptInUnitText = stats.keptInUnitText || []).push(css.slice(0, 60)); return pre + css + post; }
    const st = {}; const c = convertDecls(css, '', st, ctx);
    if (c !== css) { stats[kind] = (stats[kind] || 0) + 1; for (const [k, v] of Object.entries(st)) if (typeof v === 'number') stats['inline:' + k] = (stats['inline:' + k] || 0) + v; else (stats['inline:' + k] = (stats['inline:' + k] || [])).push(...v.map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))); }
    return pre + c + post;
  };
  const RX = [[attr('"'), 'styleAttrs'], [attr("'"), 'styleAttrs'], [/(\.style\.cssText\s*=\s*')([^'\n]*)(')/g, 'cssText'], [/(prop:\s*'cssText',\s*value:\s*')([^'\n]*)(')/g, 'cssText']];
  // one pass over the input for all four patterns, so every offset is an input offset
  const hits = [];
  for (const [re, kind] of RX) for (const m of t.matchAll(re)) hits.push([m.index, m[0].length, m[1], m[2], m[3], kind]);
  hits.sort((x, y) => x[0] - y[0]);
  let out = '', last = 0;
  for (const [i, len, a, css, b, kind] of hits) { if (i < last) continue; out += t.slice(last, i) + one(a, css, b, kind, i); last = i + len; }
  t = out + t.slice(last);
  let n = 0;
  t = t.replace(/(<style\b([^>]*)>)([\s\S]*?)(<\/style>)/gi, (m, open, attrs, css, close) => {
    if (/id="scope-fonts"|id="scope-font-fallbacks"|id="scope-i18n-layout"/.test(attrs)) return m;
    n++; return open + convertSheet(css, stats, ctx) + close;
  });
  stats.styleBlocks = n;
  return t;
}
function residueHtml(t, ctx, protect) { const st = {}; const t2 = convertHtml(t, st, ctx, protect); return t2 === t ? 0 : [...t2].findIndex((c, i) => c !== t[i]); }

// the English texts the pipeline extracts (unit key -> text): a layout change must not change any
async function unitsOf(html) {
  // the language pipeline's extractor: installed beside scripts-v2 (internationalization/rtl-layout/), or this work folder's pipe/ copy
  const here = path.dirname(new URL(import.meta.url).pathname);
  const U = [path.join(here, '..', 'scripts-v2', 'lib', 'units.mjs'), path.join(here, '..', 'pipe', 'scripts-v2', 'lib', 'units.mjs')].find((f) => fs.existsSync(f));
  if (!U) die('the extractor scripts-v2/lib/units.mjs was not found beside this script (pass --no-units to skip the text check)');
  const { extractUnits } = await import(U);
  const us = extractUnits(html).units;
  return { texts: [...new Set(us.map((u) => u.text))].sort(), protect: us.filter((u) => /\sstyle=/.test(u.text)).map((u) => [u.start, u.end]) };
}

// the Hebrew and Arabic words inside a MathML <mtext> (#790 follow-up, he NEEDS N4.5): MathML lays an mtext out in its <math>'s
// left-to-right direction, and neither CSS direction (it reverses Latin mtext too) nor unicode-bidi: plaintext on mtext (no effect) fixes
// it in Chromium or WebKit, while dir="rtl" on that mtext does (tested: r2/mtext/). So on a right-to-left page each mtext that holds a
// right-to-left letter gets dir="rtl", after every render flush that wrote HTML and once at load; a left-to-right page returns at once.
const MTEXT_HELPER =
  "// scope-fix:rtl (#790): dir=\"rtl\" on each MathML <mtext> holding Hebrew or Arabic letters (a right-to-left page only; MathML lays mtext\n" +
  "// out left to right, and only the attribute reverses it in Chromium and WebKit); outside compute_n_kernel, called after each flush\n" +
  "function _v9340_rtlMtext() {\n" +
  "  try {\n" +
  "    if (document.documentElement.getAttribute('dir') !== 'rtl') return;\n" +
  "    var list = document.querySelectorAll('mtext:not([dir])');\n" +
  "    for (var i = 0; i < list.length; i++) if (/[\\u0590-\\u05FF\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB1D-\\uFDFF\\uFE70-\\uFEFF]/.test(list[i].textContent)) list[i].setAttribute('dir', 'rtl');\n" +
  "  } catch (e) { /* layout only */ }\n" +
  "}\n" +
  "try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _v9340_rtlMtext); else _v9340_rtlMtext(); } catch (e) { /* a worker's stub document */ }\n";
const CALC_EDITS = [
  ['the mtext helper, before attachGlossaryToFormulas', 'function attachGlossaryToFormulas() {', MTEXT_HELPER + 'function attachGlossaryToFormulas() {'],
  ['the mtext pass after each flush that wrote HTML', "  if (stats.htmlWrites > 0 && typeof _v9323_labelStackedTables === 'function') _v9323_labelStackedTables();",
    "  if (stats.htmlWrites > 0 && typeof _v9323_labelStackedTables === 'function') _v9323_labelStackedTables();\n  if (stats.htmlWrites > 0 && typeof _v9340_rtlMtext === 'function') _v9340_rtlMtext();   // scope-fix:rtl: Hebrew or Arabic mtext"],
];
function calcEdits(t) {
  if (t.includes('function _v9340_rtlMtext()')) return t;
  for (const [d, a, b] of CALC_EDITS) { const n = count(t, a); if (n !== 1) die(`calculator: anchor "${d}" found ${n} times, expected 1`); t = t.replace(a, () => b); }
  return t;
}
const SHEET_RE = /\n<style id="scope-i18n-layout">[\s\S]*?<\/style>(?=\n<\/head>)/;

async function doHtml(kind, inp, outp) {
  const src = fs.readFileSync(inp, 'utf8'), rep = { kind, input: inp, input_sha256: sha(src) };
  const sheet = RTL_SHEETS[kind];
  if (!sheet) die('no rtl sheet for ' + kind);
  const stats = {};
  const U0 = has('no-units') ? null : await unitsOf(src);
  let t;
  if (src.includes(MARK)) {
    // an earlier version applied: the conversion stands (checked below), the sheet is replaced by this version's and the calculator gains
    // what this version adds (an upgrade; a file already at this version comes out unchanged)
    if (count(src, '<style id="scope-i18n-layout">') !== 1 || !SHEET_RE.test(src)) die(`${kind}: the marker is there but not the sheet once before </head>`);
    t = src.replace(SHEET_RE, () => '\n<style id="scope-i18n-layout">' + sheet + '</style>');
    if (kind === 'calculator') t = calcEdits(t);
    rep.result = t === src ? 'already at this version: unchanged' : 'upgraded (sheet replaced' + (kind === 'calculator' ? ', mtext pass' : '') + ')';
  } else {
    t = convertHtml(src, stats, {}, U0 ? U0.protect : []);
    const ANCH = '\n</head>';
    if (count(t, ANCH) !== 1) die(`${kind}: the anchor </head> is not there once (${count(t, ANCH)})`);
    t = t.replace(ANCH, () => '\n<style id="scope-i18n-layout">' + sheet + '</style>' + ANCH);
    if (kind === 'calculator') t = calcEdits(t);
  }
  // checks
  const U1 = has('no-units') ? null : await unitsOf(t);
  const r = residueHtml(t, {}, U1 ? U1.protect : []); if (r) die(`${kind}: a second conversion still changes the output (offset ${r})`);
  if (kind === 'calculator') {
    const k0 = kernelDom(src), k1 = kernelDom(t); if (k0 !== k1) die(`compute_n_kernel static DOM count changed ${k0} -> ${k1}`); rep.kernelDom = k1;
  }
  const s0 = compileAll(src, kind + ' input'), s1 = compileAll(t, kind + ' output'); if (s0 !== s1) die(`${kind}: ${s1} inline scripts, expected ${s0}`); rep.scripts = s1;
  if (U0) { const u0 = U0.texts, u1 = U1.texts; if (JSON.stringify(u0) !== JSON.stringify(u1)) { const A = new Set(u0), Bs = new Set(u1); die(`${kind}: the extracted English texts changed (${u0.length} -> ${u1.length}): removed ${JSON.stringify(u0.filter((x) => !Bs.has(x)).slice(0, 4))} added ${JSON.stringify(u1.filter((x) => !A.has(x)).slice(0, 4))}`); } rep.unitTexts = u1.length + ' unchanged'; }
  rep.stats = stats; rep.output_sha256 = sha(t); rep.bytes = [Buffer.byteLength(src), Buffer.byteLength(t)];
  if (has('report')) { console.log(JSON.stringify(rep, null, 1)); return rep; }
  if (!CHECK) { guard(outp); if (t === src && outp === inp) rep.written = 'unchanged'; else { atomicWrite(outp, t); rep.written = outp; } }
  return { t, rep };
}

// the tour engine: its stylesheet is one JS template string (CSS) in scope-tour.src.js; the tooltip's left/top are written by its
// placement code (kept physical: .tip and the tour's positioned boxes), the rest converted; its rtl rules are appended to that string
async function doTour(inp, outp) {
  const src = fs.readFileSync(inp, 'utf8'), rep = { kind: 'tour', input: inp, input_sha256: sha(src) };
  if (src.includes(MARK)) { rep.result = 'already applied'; if (!CHECK && outp !== inp) { guard(outp); atomicWrite(outp, src); } return rep; }
  const A = 'const TOUR_CSS = `', i = src.indexOf(A); if (i < 0 || count(src, A) !== 1) die('tour: the anchor "const TOUR_CSS = `" is not there once');
  const j = src.indexOf('`;', i + A.length); if (j < 0) die('tour: the end of the CSS string not found');
  const css = src.slice(i + A.length, j); if (css.includes('${')) die('tour: the CSS string has an expression');
  const stats = {}; const ctx = { keep: ['.tip', '.toast', '.hole', '.ring', '.spot', '.pulse', '.arrow', '.dlg', '.backdrop'] };
  const c2 = convertSheet(css, stats, ctx) + RTL_SHEETS.tour;
  if (residue(c2, ctx).changes) die('tour: a second conversion still changes the CSS');
  let t = src.slice(0, i + A.length) + c2 + src.slice(j);
  // the keyboard follows the buttons: on a right-to-left page Next sits on the left, so the left arrow goes forward and the right arrow
  // back (the two button titles and their aria-keyshortcuts say so); a left-to-right page is unchanged. The language's tour text says
  // "[[←]] next stop, [[→]] back" (tour translation).
  const KEYS = [
    ['the page direction helper', "  let host = null, root = null, layer = null,", "  // scope-fix:rtl: the page's direction (the tour host inherits it)\n  const RTLDIR = () => { try { return getComputedStyle(document.documentElement).direction === 'rtl'; } catch (e) { return false; } };\n  let host = null, root = null, layer = null,"],
    ['Back: its key', "back.title = T('back') + ' (\\u2190)'; back.setAttribute('aria-keyshortcuts', 'ArrowLeft PageUp');", "back.title = T('back') + (RTLDIR() ? ' (\\u2192)' : ' (\\u2190)'); back.setAttribute('aria-keyshortcuts', RTLDIR() ? 'ArrowRight PageUp' : 'ArrowLeft PageUp');"],
    ['Next: its key', "next.title = T('next') + ' (\\u2192)'; next.setAttribute('aria-keyshortcuts', 'ArrowRight PageDown');", "next.title = T('next') + (RTLDIR() ? ' (\\u2190)' : ' (\\u2192)'); next.setAttribute('aria-keyshortcuts', RTLDIR() ? 'ArrowLeft PageDown' : 'ArrowRight PageDown');"],
    ['the arrow keys', "    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); next(); }\n    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {", "    const fwdKey = RTLDIR() ? 'ArrowLeft' : 'ArrowRight', bwdKey = RTLDIR() ? 'ArrowRight' : 'ArrowLeft';   // scope-fix:rtl\n    if (e.key === fwdKey || e.key === 'PageDown') { e.preventDefault(); e.stopPropagation(); next(); }\n    else if (e.key === bwdKey || e.key === 'PageUp') {"],
  ];
  for (const [d, a, b] of KEYS) { const n = count(t, a); if (n !== 1) die(`tour: anchor "${d}" found ${n} times, expected 1`); t = t.replace(a, () => b); }
  try { new vm.Script(t); } catch (e) { die('tour: the engine does not compile: ' + e.message); }
  rep.stats = stats; rep.output_sha256 = sha(t);
  if (has('report')) { console.log(JSON.stringify(rep, null, 1)); return rep; }
  if (!CHECK) {
    guard(outp); atomicWrite(outp, t); rep.written = outp;
    const mz = vals('minify', 1);
    if (mz) {
      guard(mz[0]);
      const r = spawnSync('npx', ['--yes', 'terser@5.51.2', outp, '-c', '-m', '--comments', '/^!/', '-o', mz[0] + '.tmp'], { encoding: 'utf8' });
      if (r.status !== 0) die('tour: terser failed ' + r.stderr);
      fs.renameSync(mz[0] + '.tmp', mz[0]); rep.minified = mz[0];
    }
  }
  return rep;
}

(async () => {
  const out = [];
  for (const kind of ['calculator', 'manual', 'page']) {
    const v = vals(kind, 2); if (!v) continue;
    const r = await doHtml(kind, v[0], v[1]); const rep = r.rep || r; out.push(rep);
    if (kind === 'calculator' && vals('minified', 1) && r.t && !CHECK) {
      const mz = vals('minified', 1)[0]; guard(mz);
      const x = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', v[1], '--output', mz + '.tmp', '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
      if (x.status !== 0) die('minify failed: ' + x.stderr.slice(0, 400));
      const m = fs.readFileSync(mz + '.tmp', 'utf8'); compileAll(m, 'minified'); fs.renameSync(mz + '.tmp', mz); rep.minified = { file: mz, sha256: sha(m) };
    }
  }
  const tv = vals('tour', 2); if (tv) out.push(await doTour(tv[0], tv[1]));
  if (!out.length) die('usage: see the header');
  if (!has('report')) console.log(JSON.stringify(out, null, 1));
})().catch((e) => die(e.stack || String(e)));

#!/usr/bin/env node
// D3 (owner, 2026-12-20; #768 b5): the English SOURCE carries the language selector, its language table and the hreflang alternates of the
// published languages, so that the repository's index.html stays minify(source) (rule 1, the CI) and the English page of the site tree
// (make-site-tree.mjs, which builds English with build.mjs --lang en) is byte for byte the release's page. The same for the readable
// English manual (manual/index.html).
//
//   node english-languages.mjs --calculator <in.html> <out.html> [--manual <in.html> <out.html>] --langs en,es,it,fr,ja
//        --tms "<work>/{lang}/{lang}.tm.json" [--base https://samplesize.org/scope/] [--termbase-dir <dir>] [--check-cli]
//   node english-languages.mjs --verify --calculator <file> [--manual <file>] --langs ... --tms ...      (checks, writes nothing)
//
// One step, in this order (each part refuses on a mismatch; nothing is written unless every check passes):
//   1. ../i18n-lang-selector/patch-lang-selector.mjs --calculator / --manual --langs <langs> (skipped when the file already carries the
//      selector: its marker);
//   2. the language links, written by the builders themselves on the English page (build.mjs --lang en --no-minify, build-manual.mjs
//      --lang en), so the source holds exactly what a site build writes: the hreflang alternates of every listed language plus x-default,
//      the selector's language table and head flag, the language folders in the version check (official and mirror), every listed
//      language's pilot-provenance default (from its TM: a plan saved in that language opens as illustrative on the English page too),
//      their percentage-point words and the offer lines of the 27 languages;
//   3. a marker before the canonical link (<!-- scope-fix:lang-links ... -->), which the builders keep.
// Checks: the hreflang set (one per language plus x-default, right after the one canonical link), the table's codes, the version check
// (official and mirror, each once), one pilot default per listed language, the offer line of every listed language; every inline script
// compiles, two more than before the selector; the static DOM-keyword count of compute_n_kernel is unchanged; no English text of the page
// changes except the selector's own (reported); a second build of the English page from the output is byte-identical (the fixpoint the site tree
// relies on), and so is the manual's; --check-cli also minifies with the project's command (npx html-minifier-terser@7.2.0, rule 1) and
// compares it with the builder's minified page. A second run on its own output writes the same bytes (idempotent).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { extractUnits } from './lib/units.mjs';
import { LANGS, orderLangs } from './lib/langs.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const SELECTOR = path.join(HERE, '..', 'i18n-lang-selector', 'patch-lang-selector.mjs');
const SEL_MARK = 'i18n language selector (patch-lang-selector.mjs)';
const MARK_ID = 'scope-fix:lang-links';
const argv = process.argv.slice(2);
const die = (m) => { console.error('english-languages: ' + m); process.exit(1); };
const pair = (flag, n) => { const i = argv.indexOf(flag); return i < 0 ? null : argv.slice(i + 1, i + 1 + n); };
const opt = (flag, d) => { const i = argv.indexOf(flag); return i < 0 ? d : argv[i + 1]; };
const VERIFY = argv.includes('--verify'), CLI = argv.includes('--check-cli');
const calc = pair('--calculator', VERIFY ? 1 : 2), man = pair('--manual', VERIFY ? 1 : 2);
const langs = String(opt('--langs', '')).split(',').filter(Boolean), tms = opt('--tms', null);
const base = String(opt('--base', 'https://samplesize.org/scope/')).replace(/\/?$/, '/');
const tbDir = opt('--termbase-dir', null);
if (!calc || calc.some((x) => !x || x.startsWith('--')) || (man && man.some((x) => !x || x.startsWith('--')))) die('usage: see the header (--calculator <in> <out> [--manual <in> <out>] --langs en,... --tms "<work>/{lang}/{lang}.tm.json")');
if (langs[0] !== 'en' || langs.length < 2 || langs.some((c) => !LANGS[c]) || new Set(langs).size !== langs.length) die('--langs must start with en, list at least one other language and only known codes');
if (!tms || !tms.includes('{lang}')) die('--tms "<path with {lang}>" is required: the English page lists every language\'s pilot-provenance default from its TM');
for (const c of langs.slice(1)) if (!fs.existsSync(tms.replace(/\{lang\}/g, c))) die(`no TM for ${c}: ${tms.replace(/\{lang\}/g, c)}`);

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'english-languages-'));
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const node = (script, a) => execFileSync(process.execPath, [script, ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });
const common = ['--langs', langs.join(','), '--base', base, ...(tbDir ? ['--termbase-dir', tbDir] : [])];
const kspan = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); return i < 0 || j < 0 ? '' : t.slice(i, j); };
const kdom = (t) => { const k = kspan(t); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
function scripts(html) {   // the executable inline scripts (as patch-lang-selector.mjs counts them)
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1]; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$|^module$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, where) { const sc = scripts(html); sc.forEach((code, i) => { try { new vm.Script(code); } catch (e) { die(`${where}: inline script ${i + 1} does not compile: ${e.message}`); } }); return sc.length; }
const count = (t, s) => t.split(s).length - 1;
const marker = (kind) => `<!-- ${MARK_ID} (D3, #768): the hreflang alternates${kind === 'calculator' ? ', the language table and the language folders of the version check' : ' and the language table'} of ${langs.join(', ')}, written by internationalization/scripts-v2/english-languages.mjs (the builders write the same on the English page; a language build rewrites them) -->\n`;
const withMarker = (t, kind) => {
  const re = new RegExp('<!-- ' + MARK_ID + ' [^\\n]*-->\\n', 'g');
  const n = (t.match(re) || []).length; if (n > 1) die(`${kind}: ${n} markers`);
  const t2 = t.replace(re, '');
  if (count(t2, '<link rel="canonical" href="') !== 1) die(`${kind}: the canonical link is not there once`);
  return t2.replace('<link rel="canonical" href="', () => marker(kind) + '<link rel="canonical" href="');
};
// the English texts a reader sees, as the language pipeline extracts them: none may change but the selector's own
const textsOf = (t) => { const m = new Map(); for (const u of extractUnits(t).units) m.set(u.key, u.text); return m; };
function textDiff(before, after) { const a = textsOf(before), b = textsOf(after); return { removed: [...a].filter(([k]) => !b.has(k)).map(([, v]) => v), added: [...b].filter(([k]) => !a.has(k)).map(([, v]) => v) }; }

function checkHead(t, kind) {
  const head = t.slice(0, t.indexOf('</head>'));
  const canon = /<link rel="canonical" href="([^"]*)">/.exec(head);
  if (!canon || count(head, '<link rel="canonical"') !== 1) die(`${kind}: canonical not once in <head>`);
  const own = (c) => (kind === 'calculator' ? (c === 'en' ? base : base + LANGS[c].path) : (c === 'en' ? base : base + LANGS[c].path) + 'manual/');
  const want = langs.map((c) => `<link rel="alternate" hreflang="${LANGS[c].hreflang}" href="${own(c)}">`).concat(`<link rel="alternate" hreflang="x-default" href="${own('en')}">`).join('\n');
  if (!head.includes(canon[0] + '\n' + want)) die(`${kind}: the hreflang alternates are not the expected set right after the canonical link`);
  const n = (head.match(/<link rel="alternate" hreflang=/g) || []).length;
  if (n !== langs.length + 1) die(`${kind}: ${n} hreflang links, expected ${langs.length + 1}`);
  if (canon[1] !== own('en')) die(`${kind}: the canonical address ${canon[1]} is not ${own('en')}`);
  const tab = /var SCOPE_LANGS = (\[[^\]]*\]);/.exec(t);
  if (!tab || count(t, 'var SCOPE_LANGS = ') !== 1) die(`${kind}: the selector's table not found once`);
  const codes = JSON.parse(tab[1]).map((x) => x.code).join(',');
  if (codes !== orderLangs(langs).join(',')) die(`${kind}: the selector's table lists ${codes}, expected ${orderLangs(langs).join(',')} (scope-fix:lang-order)`);
  if (count(t, `)('${kind}', 1);</script>`) !== 1) die(`${kind}: the selector's head flag (built with other languages) is not set once`);
  const offers = /var SCOPE_LANG_OFFERS_NOTRANSLATE = (\{.*?\});\n/.exec(t);
  if (!offers) die(`${kind}: the offer lines not found`);
  const o = JSON.parse(offers[1]); const noOffer = langs.filter((c) => !o[c] || !o[c].offer || !o[c].go || !o[c].no);
  if (noOffer.length) die(`${kind}: no offer line for ${noOffer.join(', ')}`);
  const res = { hreflang: n, table: codes, offers: Object.keys(o).length };
  if (kind === 'calculator') {
    const folders = langs.slice(1).map((c) => LANGS[c].path.replace(/\/$/, '')).join('|');
    const vc = `/^\\/scope(\\/|\\/index\\.html|\\/(?:${folders})(?:\\/|\\/index\\.html)?)?$/.test(p)`;
    if (count(t, vc) !== 2) die(`calculator: the version check names the language folders ${count(t, vc)} time(s), expected 2 (official and mirror)`);
    const pil = /var _V9339_PILOT_ILLUS_TEXTS = \[_V9276_PILOT_ILLUS_TEXT\]\.concat\((\[[^\n]*?\])\);/.exec(t);
    const np = pil ? JSON.parse(pil[1].replace(/\\x3c/g, '\\u003c')).length : 0;
    if (np !== langs.length - 1) die(`calculator: ${np} pilot-provenance defaults of other languages, expected ${langs.length - 1} (a TM lacks the default's translation)`);
    if (!/var _V9339_PCT_UNIT_RE = \/percentage point\|[^\n]+\/i;/.test(t)) die('calculator: the percentage-point words of the listed languages are missing');
    Object.assign(res, { versionCheck: 2, pilotDefaults: np });
  }
  return res;
}
// the English page as the site tree builds it (make-site-tree.mjs runs exactly these builders for English)
function siteBuild(kind, file) {
  const out = path.join(TMP, kind + '-' + crypto.randomBytes(4).toString('hex'));
  if (kind === 'calculator') {
    node(path.join(HERE, 'build.mjs'), ['--source', file, '--lang', 'en', '--out', out, '--tms', tms, ...common, ...(VERIFY || CLI ? [] : ['--no-minify'])]);
    return { readable: fs.readFileSync(path.join(out, 'pathology-ai-sample-size-calculator.en.html'), 'utf8'), min: fs.existsSync(path.join(out, 'index.html')) ? fs.readFileSync(path.join(out, 'index.html'), 'utf8') : null };
  }
  node(path.join(HERE, 'build-manual.mjs'), ['--source', file, '--lang', 'en', '--out', out, ...common]);
  return { readable: fs.readFileSync(path.join(out, 'index.html'), 'utf8') };
}
function one(kind, inp, outp) {
  const src = fs.readFileSync(inp, 'utf8');
  const report = { kind, input: inp, input_sha256: sha(src) };
  let t = src;
  if (!VERIFY) {
    const had = src.includes(SEL_MARK);
    if (!had) {
      const f = path.join(TMP, kind + '-selector.html');
      node(SELECTOR, ['--' + kind, inp, f, '--langs', langs.join(','), ...(tbDir ? ['--termbase-dir', tbDir] : [])]);
      t = fs.readFileSync(f, 'utf8');
    }
    report.selector = had ? 'already in the input (kept)' : 'added (patch-lang-selector.mjs --' + kind + ')';
    const f2 = path.join(TMP, kind + '-step1.html'); fs.writeFileSync(f2, t);
    t = withMarker(siteBuild(kind, f2).readable, kind);
    // the scripts and the kernel
    const s0 = compileAll(src, kind + ' input'), s1 = compileAll(t, kind + ' output');
    if (s1 !== s0 + (had ? 0 : 2)) die(`${kind}: ${s1} inline scripts after the step, expected ${s0 + (had ? 0 : 2)}`);
    report.scripts = [s0, s1];
    if (kind === 'calculator') { const k0 = kdom(src), k1 = kdom(t); if (k0 !== k1) die(`calculator: compute_n_kernel static DOM count changed ${k0} -> ${k1}`); report.kernelDom = k1; }
    // the reader's English: the language links change no text at all; the selector's own texts (its panel, and the top line that now holds
    // its button) are reported
    const dSel = textDiff(src, fs.readFileSync(f2, 'utf8')), dLinks = textDiff(fs.readFileSync(f2, 'utf8'), t);
    if (dLinks.removed.length || dLinks.added.length) die(`${kind}: the language links changed English texts: ${JSON.stringify(dLinks).slice(0, 400)}`);
    report.selectorTexts = dSel;
  } else {
    if (!src.includes(SEL_MARK)) die(`${kind}: no language selector in ${inp}`);
    if (count(src, '<!-- ' + MARK_ID + ' ') !== 1) die(`${kind}: the ${MARK_ID} marker is not there once`);
    compileAll(src, kind);
    if (kind === 'calculator') report.kernelDom = kdom(src);
  }
  Object.assign(report, checkHead(t, kind));
  // the fixpoint: the English page that make-site-tree.mjs builds from this file is this file
  const f3 = path.join(TMP, kind + '-final.html'); fs.writeFileSync(f3, t);
  const again = siteBuild(kind, f3);
  if (again.readable !== t) {
    const a = again.readable, i = [...a].findIndex((ch, k) => ch !== t[k]);
    die(`${kind}: a site build of the English page from the output differs (first difference near ${JSON.stringify(t.slice(Math.max(0, i - 80), i + 80))})`);
  }
  report.fixpoint = 'the site build of the English page is byte-identical';
  if (kind === 'calculator' && again.min && CLI) {
    // rule 1: index.html = the project's command on the source; the site tree's index.html is the builder's minification: they must agree
    const cliOut = path.join(TMP, 'cli-index.html');
    execFileSync('npx', ['--yes', 'html-minifier-terser@7.2.0', f3, '--output', cliOut, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    const cli = fs.readFileSync(cliOut, 'utf8');
    if (cli !== again.min) die('calculator: the project command minifies the output differently from the builder (index.html would not equal the site tree\'s)');
    report.minified = { sha256: sha(cli), bytes: Buffer.byteLength(cli), equal: 'the project command and the builder agree' };
  }
  if (!VERIFY) {
    if (fs.existsSync(outp) && fs.readFileSync(outp, 'utf8') === t) report.written = 'unchanged (already this output)';
    else { const tmp = outp + '.tmp-' + process.pid; fs.writeFileSync(tmp, t); fs.renameSync(tmp, outp); report.written = outp; }
    report.output_sha256 = sha(t);
    report.idempotent = (src === t) ? 'the input was already this output' : 'a second run on the output writes the same bytes (fixpoint)';
  }
  return report;
}
try {
  const out = { langs, base, tms, reports: [one('calculator', calc[0], calc[1])] };
  if (man) out.reports.push(one('manual', man[0], man[1]));
  console.log(JSON.stringify(out, null, 1));
} finally { fs.rmSync(TMP, { recursive: true, force: true }); }

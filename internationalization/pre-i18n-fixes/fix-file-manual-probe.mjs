#!/usr/bin/env node
// #774 (93.39 re-release): a calculator opened as a file (file://) in a whole saved tree (a download of the repository, the unpacked archive)
// shows its manual links, as a served copy does. Since #703 the manual probe makes no request on file:// (no engine lets a page opened from
// the disk read another file), so even a tree with manual/ beside the page hid them. This fix adds:
//   calculator  _v9339_fileManualProbe(): on file:// only, and only when the page keeps a file name of the tree (index.html,
//               pathology-ai-sample-size-calculator.html or a language's .<lang>.html: the tour loader's rule, #755), the page loads
//               ./manual/index.html in a hidden sandboxed frame with #scope-lang-probe=<nonce>; the manual answers by postMessage and the
//               links are revealed by the unchanged _initManualLinks (the TOC card a.toc-manual-link, #ledeManualFrag, #ledeAiFrag), each
//               manual link pointing at the manual's file (manual/index.html: a folder address opens a file listing, or nothing, on file://).
//               A copy saved under its title ("Save Page As") makes no probe and no request. Over http(s) nothing changes: the fetch probe
//               is untouched and the new code never runs.
//   manual      the first script after <meta charset>: framed with #scope-lang-probe=<nonce> on file://, it answers
//               { scopeLangProbe: <nonce>, kind: 'manual', lang } and stops loading the page (window.stop()), so nothing else of the manual
//               runs in the frame. It is the protocol of the language selector's frames (internationalization/i18n-lang-selector, 93.40):
//               the selector's own responder (script#scope-lang-probe, inserted above this one) answers the same probe, and this one then
//               stays silent; a manual that already has the selector's responder gets only the marker.
// The release-notes links stay hidden on file:// (no engine reads scope-release-notes.json from a page opened as a file), and so does the
// manual's release-notes sentence (scope-fix:manual-rn-file).
//
//   node fix-file-manual-probe.mjs --calculator <in.html> <out.html> [--manual <in.html> <out.html>] [--minified <out index.html>] [--tests <test-suite/tests>] [--check]
//   node fix-file-manual-probe.mjs --repo <tree> [--check]
//
//   --repo      patches, inside the tree: pathology-ai-sample-size-calculator.html, index.html (minified again from it with
//               html-minifier-terser 7.2.0, the command of CLAUDE.md), manual/index.html, the two tests whose locked file:// behaviour
//               this fix changes on purpose (EA140 and EA613 test the hidden links on a lone copy of the build), and adds the
//               regression test EA665. It refuses the read-only release worktree (.claude/worktrees/v9339) and a checkout of main, v93.39
//               or v93.36-publication.
//   --check     a dry run: every step runs and is checked, nothing is written
// Exact, counted anchors (the first mismatch stops the run; nothing is written); idempotent (marker scope-fix:file-manual-probe: a second
// run reports "already" and writes nothing new); every inline script of the calculator, the manual and the minified page compiles (V8,
// and node --check for each script this fix changed); the static DOM-keyword count of compute_n_kernel is unchanged (the code is outside
// it); writes are atomic, after every step has succeeded.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'file-manual-probe';
const MARK = 'scope-fix:' + ID;
const TEST_NAME = 'EA665_v93_39_file_manual_probe.js';
const die = (m) => { console.error('fix-file-manual-probe: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const read = (p) => fs.readFileSync(p, 'utf8');

// ---------------------------------------------------------------------------------------------------------------------------------------
// arguments
const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const CHECK = has('check');
let io = { calculator: null, manual: null, minified: null, tests: null };
if (has('repo')) {
  if (has('calculator') || has('manual')) die('--repo and --calculator/--manual are exclusive');
  const tree = path.resolve(vals('repo', 1)[0]);
  if (!fs.existsSync(path.join(tree, 'pathology-ai-sample-size-calculator.html'))) die('--repo: no pathology-ai-sample-size-calculator.html in ' + tree);
  if (!CHECK) guardTree(tree);
  io = { calculator: { in: path.join(tree, 'pathology-ai-sample-size-calculator.html'), out: path.join(tree, 'pathology-ai-sample-size-calculator.html') },
    manual: fs.existsSync(path.join(tree, 'manual', 'index.html')) ? { in: path.join(tree, 'manual', 'index.html'), out: path.join(tree, 'manual', 'index.html') } : null,
    minified: path.join(tree, 'index.html'), tests: fs.existsSync(path.join(tree, 'test-suite', 'tests')) ? path.join(tree, 'test-suite', 'tests') : null };
} else {
  const c = has('calculator') ? vals('calculator', 2) : null, m = has('manual') ? vals('manual', 2) : null;
  if (!c && !m) die('usage: --calculator <in> <out> [--manual <in> <out>] [--minified <index.html>] [--tests <dir>] [--check] | --repo <tree> [--check]');
  if (c) io.calculator = { in: path.resolve(c[0]), out: path.resolve(c[1]) };
  if (m) io.manual = { in: path.resolve(m[0]), out: path.resolve(m[1]) };
  if (has('minified')) io.minified = path.resolve(vals('minified', 1)[0]);
  if (has('tests')) io.tests = path.resolve(vals('tests', 1)[0]);
  if (io.minified && !io.calculator) die('--minified needs --calculator');
}
for (const p of [io.calculator && io.calculator.out, io.manual && io.manual.out, io.minified, io.tests].filter(Boolean)) {
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(p) && !CHECK) die('refusing to write into the read-only 93.39 release worktree: ' + p);
}
function guardTree(dir) {   // as the bundle (apply-pre-i18n-fixes.mjs): never the release worktree or a checkout of a release branch in place
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// helpers
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-file-manual-probe-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) { /* gone */ } });
function edit(s, what, anchor, to, n = 1) {   // an exact anchor that must occur exactly n times
  const k = count(s, anchor);
  if (k !== n) die(`${what}: the anchor occurs ${k} times (expected ${n}): ${JSON.stringify(anchor.slice(0, 140))}`);
  return s.split(anchor).join(to);
}
function kernelDomCount(html) {   // the five DOM keywords of the purity contract inside compute_n_kernel (comments included, as synchk)
  const at = html.indexOf('function compute_n_kernel('); if (at < 0) die('compute_n_kernel not found');
  const end = html.indexOf('\n};', at); const body = html.slice(at, end);
  return ['getElementById', 'querySelector', '.innerHTML=', '.innerHTML =', '.textContent=', '.textContent =', 'document.title='].map((k) => body.split(k).length - 1).join('/');
}
function kernelSpan(html) { const at = html.indexOf('function compute_n_kernel('); return [at, html.indexOf('\n};', at)]; }
function scripts(html) {   // the executable inline scripts (no src; no type or a JavaScript type)
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1] || '';
    if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, what) { const sc = scripts(html); sc.forEach((code, i) => { try { new vm.Script(code); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; }
function nodeCheck(code, what) {   // node --check on one extracted script (the scripts this fix changed)
  const f = path.join(TMP, 'check-' + crypto.randomBytes(4).toString('hex') + '.js'); fs.writeFileSync(f, code);
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) die(`${what}: node --check failed:\n${r.stderr}`);
}
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------------------
// the calculator: the sibling-frame probe, called by _probeManualFile on file:// (where it returned false since #703)
const CALC_PATH_ANCHOR = "  const MANUAL_INDEX_PATH = './manual/index.html';\n";
const CALC_HELPER = String.raw`  // #774 (scope-fix:file-manual-probe): a calculator opened as a file. A page opened from the disk can request no other file (#703),
  // but a whole saved tree (a download of the repository, the unpacked archive) has manual/ beside it. On file:// the page loads
  // MANUAL_INDEX_PATH in a hidden sandboxed frame with the marker #scope-lang-probe=<nonce>; the manual's first script answers by
  // postMessage ({ scopeLangProbe: <nonce>, kind: 'manual' }) and stops loading the manual at once (the protocol of the language
  // selector's frames, whose own responder answers it too). Only a page that keeps a file name of the tree probes (the tour loader's
  // rule, #755): a copy saved under its title ("Save Page As") makes no probe and no request. A missing file never loads in Firefox and
  // WebKit and loads an empty error page in Chromium, so the wait ends after 3 s, or 0.5 s after the frame loaded without an answer,
  // counted only while this page's main thread is free (a long calculation never ends it early), and after 60 s of wall time in any
  // case. Once found, the manual links point at the manual's file: a folder address opens a file listing, or nothing, on file://.
  // One probe per page (the promise is kept). Main thread only (outside compute_n_kernel); over http(s) it never runs.
  let _v9339_fileManualMemo = null;
  function _v9339_fileManualProbe() {   /*! scope-fix:file-manual-probe (#774) */
    if (_v9339_fileManualMemo) return _v9339_fileManualMemo;
    _v9339_fileManualMemo = new Promise(function (resolve) {
      var name = '';
      try { name = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (e) { name = ''; }
      if (!/^(index|pathology-ai-sample-size-calculator(\.[a-z]{2,3}(-[a-z0-9]{2,8})*)?)\.html?$/i.test(name) || !document.body) { resolve(false); return; }
      var nonce = ''; while (nonce.length < 16) nonce += Math.random().toString(36).slice(2);
      nonce = nonce.slice(0, 16);
      var f = document.createElement('iframe'), done = false, clock = 0, loadedAt = -1, wall0 = Date.now(), timer = 0;
      function onMessage(e) {
        var x = e.data;
        if (x && x.scopeLangProbe === nonce && x.kind === 'manual' && e.source === f.contentWindow) settle(true);
      }
      function settle(found) {
        if (done) return; done = true; clearTimeout(timer); window.removeEventListener('message', onMessage);
        if (f.parentNode) f.parentNode.removeChild(f);
        if (found) _v9339_fileManualHrefs();
        resolve(found);
      }
      window.addEventListener('message', onMessage);
      f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('tabindex', '-1'); f.hidden = true;
      f.addEventListener('load', function () { if (loadedAt < 0) loadedAt = clock; });
      f.src = MANUAL_INDEX_PATH + '#scope-lang-probe=' + nonce;
      document.body.appendChild(f);
      (function tick(prev) {
        timer = setTimeout(function () {
          var now = Date.now(); if (now - prev < 400) clock += 250;
          if (clock >= 3000 || (loadedAt >= 0 && clock - loadedAt >= 500) || now - wall0 > 60000) settle(false); else tick(now);
        }, 250);
      })(Date.now());
    });
    return _v9339_fileManualMemo;
  }
  // the links the manual probe reveals, on file://: a relative address of a folder (manual/, manual/#ai-assistant, a language build's
  // ../manual/) gets the folder's index.html, its #fragment kept; any other address (llms.txt) stays as it is
  function _v9339_fileManualHrefs() {
    document.querySelectorAll('a.toc-manual-link, #ledeManualFrag a, #ledeAiFrag a').forEach(function (a) {
      var m = /^([^:?#]*\/)(#.*)?$/.exec(a.getAttribute('href') || '');
      if (m) a.setAttribute('href', m[1] + 'index.html' + (m[2] || ''));
    });
  }
`;
const CALC_GUARD_OLD = "    if (location.protocol === 'file:' && !window.__SCOPE_PROBE_LOCAL) return false;   // #703 (tests: window.__SCOPE_PROBE_LOCAL)\n";
const CALC_GUARD_NEW = "    if (location.protocol === 'file:' && !window.__SCOPE_PROBE_LOCAL) return _v9339_fileManualProbe();   // #703: no request on file://; #774: a sibling frame instead (tests: window.__SCOPE_PROBE_LOCAL)\n";
const CALC_DOC_OLD = "  // the calculator (opened via file://, or hosted without the /manual subfolder) can't resolve the probe,\n" +
  "  // so both stay hidden and the lede reads \"See safety notice.\" — no broken links. The path is relative so\n";
const CALC_DOC_NEW = "  // the calculator (a page saved alone, or hosted without the /manual subfolder) finds no manual, so both stay\n" +
  "  // hidden and the lede reads \"See safety notice.\": no broken links (on file:// a whole saved tree finds it through a\n" +
  "  // sibling frame, _v9339_fileManualProbe below, #774). The path is relative so\n";
function patchCalculator(s) {
  s = edit(s, 'calculator: the probe helper after MANUAL_INDEX_PATH', CALC_PATH_ANCHOR, CALC_PATH_ANCHOR + CALC_HELPER);
  s = edit(s, 'calculator: _probeManualFile on file://', CALC_GUARD_OLD, CALC_GUARD_NEW);
  s = edit(s, 'calculator: the probe comment', CALC_DOC_OLD, CALC_DOC_NEW);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// the manual: the responder, first after <meta charset>
const MAN_ANCHOR = '<meta charset="utf-8">\n';
const MAN_RESPONDER = `<script>/* ${MARK} (#774): a calculator opened as a file finds this manual by loading it in a hidden sandboxed frame with
   #scope-lang-probe=<nonce>; this page answers with its kind and language and stops loading at once, so nothing else of it runs there.
   The protocol of the language selector's frames: when the selector's own responder (script#scope-lang-probe) is above, it has answered. */
(function () {
  var m = /^#scope-lang-probe=([A-Za-z0-9]{8,40})$/.exec(location.hash || '');
  if (!m || location.protocol !== 'file:' || window.parent === window || document.getElementById('scope-lang-probe')) return;
  try { window.parent.postMessage({ scopeLangProbe: m[1], kind: 'manual', lang: document.documentElement.getAttribute('lang') || '' }, '*'); } catch (e) { /* no parent to answer */ }
  try { window.stop(); } catch (e) { /* already stopped */ }
})();
</script>
`;
const MAN_DOC_OLD = '   The manual is otherwise fully static; this is its only script. On a locally-saved or standalone copy (or if\n';
const MAN_DOC_NEW = '   The manual is otherwise fully static: its only other script answers the file:// probe of the calculator (#774). On a\n   locally-saved or standalone copy (or if\n';
const MAN_SELECTOR_NOTE = `<!-- ${MARK} (#774): the language selector's responder (script#scope-lang-probe) answers the calculator's file:// probe -->\n`;
function patchManual(s) {
  if (/<script id="scope-lang-probe">/.test(s)) return { text: edit(s, 'manual: the marker after <meta charset>', MAN_ANCHOR, MAN_ANCHOR + MAN_SELECTOR_NOTE), how: 'marker only (the language selector answers)' };
  s = edit(s, 'manual: the responder after <meta charset>', MAN_ANCHOR, MAN_ANCHOR + MAN_RESPONDER);
  s = edit(s, 'manual: the release-notes probe comment', MAN_DOC_OLD, MAN_DOC_NEW);
  return { text: s, how: 'responder added' };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// the tests whose locked file:// behaviour this fix changes on purpose: the hidden links are tested on a lone copy of the build
const TESTS = [
  ['EA140_v92_73_manual_link_conditional.js', [
    ["const URL = 'file://' + path.resolve(HTML);\n",
      "// #774 (" + MARK + "): a page opened as a file in its tree finds the manual beside it through a sibling frame, so the ABSENT path\n" +
      "// runs on a lone copy (index.html alone in a temporary folder: the frame finds no manual); EA665 tests the whole tree\n" +
      "const LONE_DIR = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'ea140-'));\n" +
      "require('fs').copyFileSync(path.resolve(HTML), path.join(LONE_DIR, 'index.html'));\n" +
      "process.on('exit', () => { try { require('fs').rmSync(LONE_DIR, { recursive: true, force: true }); } catch (_e) { /* gone */ } });\n" +
      "const URL = 'file://' + path.join(LONE_DIR, 'index.html');\n"],
    ["    await p.waitForTimeout(4500);  // let the requestIdleCallback probe run (and fail, under file://)\n",
      "    await p.waitForTimeout(4500);  // let the requestIdleCallback probe run (and find no manual beside the lone copy, #774)\n"]]],
  ['EA613_v93_36_joint_success.js', [
    ["const T = 240000;\n",
      "const T = 240000;\n" +
      "// #774 (" + MARK + "): a page opened as a file in its tree finds the manual beside it through a sibling frame, so (9) and (10) run on a\n" +
      "// lone copy of the build (index.html alone in a temporary folder), where the lede keeps \"See safety notice.\"; EA665 tests the tree\n" +
      "const LONE = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'ea613-')), 'index.html'); fs.copyFileSync(path.resolve(HTML), LONE);\n" +
      "process.on('exit', () => { try { fs.rmSync(path.dirname(LONE), { recursive: true, force: true }); } catch (_e) { /* gone */ } });\n"],
    ["  const open = async () => {\n", "  const open = async (file) => {\n"],
    ["await p.goto('file://' + path.resolve(HTML) + '?liveci=0', { timeout: T });\n", "await p.goto('file://' + (file || path.resolve(HTML)) + '?liveci=0', { timeout: T });\n"],
    ["    const s = await open();\n", "    const s = await open(LONE);\n"]]]
];
function patchTest(name, s) {
  if (s.includes(MARK)) return null;   // already
  for (const [a, b] of TESTS.find((t) => t[0] === name)[1]) s = edit(s, 'test ' + name, a, b);
  return s;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// run
const report = { calculator: null, manual: null, minified: null, tests: [] };
const out = {};   // path -> text, written at the end
if (io.calculator) {
  const s0 = read(io.calculator.in);
  if (s0.includes(MARK)) {
    report.calculator = { status: 'already', sha256: sha(s0) };
    if (io.calculator.out !== io.calculator.in) out[io.calculator.out] = s0;
  } else {
    const k0 = kernelDomCount(s0), n0 = compileAll(s0, 'calculator (input)');
    const s1 = patchCalculator(s0);
    const k1 = kernelDomCount(s1);
    if (k1 !== k0) die(`compute_n_kernel static DOM count changed: ${k0} -> ${k1}`);
    const [ka, kb] = kernelSpan(s1), at = s1.indexOf('function _v9339_fileManualProbe(');
    if (at >= ka && at <= kb) die('the probe landed inside compute_n_kernel');
    const n1 = compileAll(s1, 'calculator');
    if (n1 !== n0) die(`calculator: ${n0} inline scripts before, ${n1} after`);
    scripts(s1).filter((c) => c.includes(MARK)).forEach((c) => nodeCheck(c, 'calculator'));
    report.calculator = { status: 'applied', sha256: sha(s1), kernel_dom_count: k1, inline_scripts_compiled: n1 };
    out[io.calculator.out] = s1;
  }
  // the minified page, from the patched source (CLAUDE.md: html-minifier-terser 7.2.0)
  if (io.minified) {
    const src = out[io.calculator.out] != null ? out[io.calculator.out] : s0;
    const cur = fs.existsSync(io.minified) ? read(io.minified) : null;
    if (report.calculator.status === 'already' && cur && cur.includes(MARK)) report.minified = { status: 'already', sha256: sha(cur) };
    else {
      const sf = path.join(TMP, 'source.html'), mf = path.join(TMP, 'index.html'); fs.writeFileSync(sf, src);
      const r = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', sf, '--output', mf, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
      if (r.status !== 0 || !fs.existsSync(mf)) die('html-minifier-terser failed:\n' + (r.stderr || r.stdout));
      const m = read(mf);
      if (!m.includes(MARK)) die('the marker did not reach the minified page');
      report.minified = { status: 'rebuilt', sha256: sha(m), inline_scripts_compiled: compileAll(m, 'minified page') };
      out[io.minified] = m;
    }
  }
}
if (io.manual) {
  const s0 = read(io.manual.in);
  if (s0.includes(MARK)) {
    report.manual = { status: 'already', sha256: sha(s0) };
    if (io.manual.out !== io.manual.in) out[io.manual.out] = s0;
  } else {
    const n0 = compileAll(s0, 'manual (input)');
    const r = patchManual(s0);
    const n1 = compileAll(r.text, 'manual');
    const added = r.how === 'responder added' ? 1 : 0;
    if (n1 !== n0 + added) die(`manual: ${n0} inline scripts before, ${n1} after (expected ${n0 + added})`);
    scripts(r.text).filter((c) => c.includes(MARK)).forEach((c) => nodeCheck(c, 'manual'));
    // the responder is the first executable script of the page (or follows the selector's, which answers first)
    const firstScript = r.text.indexOf('<script', r.text.indexOf(MAN_ANCHOR));
    if (added && r.text.slice(firstScript, firstScript + 60).indexOf(MARK) < 0) die('manual: the responder is not the first script after <meta charset>');
    report.manual = { status: 'applied (' + r.how + ')', sha256: sha(r.text), inline_scripts_compiled: n1 };
    out[io.manual.out] = r.text;
  }
}
if (io.tests) {
  for (const [name] of TESTS) {
    const p = path.join(io.tests, name);
    if (!fs.existsSync(p)) { report.tests.push(name + ': not in this suite'); continue; }
    const t = patchTest(name, read(p));
    if (t == null) report.tests.push(name + ': already'); else { out[p] = t; report.tests.push(name + ': updated'); }
  }
  const src = path.join(HERE, 'tests', TEST_NAME), dst = path.join(io.tests, TEST_NAME);
  if (!fs.existsSync(src)) die('the regression test is missing beside this script: ' + src);
  const other = fs.readdirSync(io.tests).filter((f) => /^EA665_/.test(f) && f !== TEST_NAME);
  if (other.length) die('the suite already has another EA665 test (' + other.join(', ') + '): rename ' + TEST_NAME + ' to the next free number');
  const t = read(src);
  if (fs.existsSync(dst) && read(dst) === t) report.tests.push(TEST_NAME + ': already');
  else { out[dst] = t; report.tests.push(TEST_NAME + ': added'); }
}

// write (only now, after every step has succeeded)
const written = [];
if (!CHECK) for (const [p, t] of Object.entries(out)) { if (fs.existsSync(p) && read(p) === t) continue; atomicWrite(p, t); written.push(p); }
console.log(JSON.stringify({ fix: ID, mode: CHECK ? 'check (nothing written)' : 'written', ...report, written }, null, 1));

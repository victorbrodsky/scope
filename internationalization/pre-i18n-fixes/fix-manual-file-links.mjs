#!/usr/bin/env node
// #776 (93.39 re-release): the manual's links back to the calculator (href="../" twice, "../?tour", "../#release-notes") name the
// calculator's folder. A web server answers a folder address with its index.html; a browser reading files does not (Chromium and
// Firefox show a file listing, WebKit refuses), so in a copy opened as files (a downloaded repository, the unpacked archive) the manual
// could not lead back to the calculator. This fix adds one script at the end of the manual's body: on file:// only (and not when a test
// simulates a served copy with window.__SCOPE_PROBE_LOCAL), every relative link whose address ends at a folder points at that folder's
// index.html, its query and fragment kept ("../" -> "../index.html", "../?tour" -> "../index.html?tour", "../#release-notes" ->
// "../index.html#release-notes"). A served manual is untouched: its addresses stay /scope/ (no second address of the same page).
// The calculator needs no change: its only folder links are the manual links that #774 already points at manual/index.html on file://,
// and the legacy archive link, which is shown only on the site's own host.
//
//   node fix-manual-file-links.mjs --manual <in.html> <out.html> [--tests <test-suite/tests>] [--check]
//   node fix-manual-file-links.mjs --repo <tree> [--check]
//
//   --repo    patches manual/index.html inside the tree, updates the one test that locks the release-notes link's raw address on file://
//             (EA192 5 (a)), and adds the regression test EA667. It refuses the read-only release worktree (.claude/worktrees/v9339) and a
//             checkout of main, v93.39 or v93.36-publication.
//   --check   a dry run: every step runs and is checked, nothing is written
// One exact anchor (the end of the body, once), far from the head's icon links (#775), so the two scripts apply in either order; it also
// applies after the 93.40 language selector (its script then stays last but one). Idempotent (marker scope-fix:manual-file-links);
// every inline script of the manual compiles (V8, and node --check on the new one); atomic writes after every step has succeeded.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'manual-file-links';
const MARK = 'scope-fix:' + ID;
const TEST_NAME = 'EA667_v93_39_manual_file_links.js';
const die = (m) => { console.error('fix-manual-file-links: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const read = (p) => fs.readFileSync(p, 'utf8');

const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const CHECK = has('check');
let io = { manual: null, tests: null };
if (has('repo')) {
  if (has('manual')) die('--repo and --manual are exclusive');
  const tree = path.resolve(vals('repo', 1)[0]);
  if (!fs.existsSync(path.join(tree, 'manual', 'index.html'))) die('--repo: no manual/index.html in ' + tree);
  if (!CHECK) guardTree(tree);
  io = { manual: { in: path.join(tree, 'manual', 'index.html'), out: path.join(tree, 'manual', 'index.html') },
    tests: fs.existsSync(path.join(tree, 'test-suite', 'tests')) ? path.join(tree, 'test-suite', 'tests') : null };
} else {
  const m = has('manual') ? vals('manual', 2) : null;
  if (!m) die('usage: --manual <in> <out> [--tests <dir>] [--check] | --repo <tree> [--check]');
  io.manual = { in: path.resolve(m[0]), out: path.resolve(m[1]) };
  if (has('tests')) io.tests = path.resolve(vals('tests', 1)[0]);
}
for (const p of [io.manual.out, io.tests].filter(Boolean)) if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(p) && !CHECK) die('refusing to write into the read-only 93.39 release worktree: ' + p);
function guardTree(dir) {   // as the bundle: never the release worktree or a checkout of a release branch in place
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-manual-file-links-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) { /* gone */ } });
function edit(s, what, anchor, to, n = 1) { const k = count(s, anchor); if (k !== n) die(`${what}: the anchor occurs ${k} times (expected ${n}): ${JSON.stringify(anchor.slice(0, 140))}`); return s.split(anchor).join(to); }
function scripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1] || ''; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, what) { const sc = scripts(html); sc.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; }
function nodeCheck(code, what) { const f = path.join(TMP, 'check-' + crypto.randomBytes(4).toString('hex') + '.js'); fs.writeFileSync(f, code); const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); if (r.status !== 0) die(`${what}: node --check failed:\n${r.stderr}`); }
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------------------
// the manual: one script at the end of the body (every link of the page is parsed by then; links that scripts add later, as the language
// selector's, already name index.html on file://)
const ANCHOR = '\n</body>';
const SCRIPT = `
<script>/* ${MARK} (#776): a manual opened as a file (a downloaded repository, the unpacked archive). A browser reading files opens a
   folder address as a file listing (or not at all), not as its index.html, so each relative link whose address ends at a folder ("../",
   "../?tour", "../#release-notes") points at that folder's index.html, its query and fragment kept. A served manual is untouched: the
   server answers a folder with its index.html, and the addresses stay as written (tests that simulate a served copy set
   window.__SCOPE_PROBE_LOCAL). */
(function () {
  if (location.protocol !== 'file:' || window.__SCOPE_PROBE_LOCAL) return;
  var links = document.querySelectorAll('a[href]');
  for (var i = 0; i < links.length; i++) {
    var m = /^([^:?#\\/][^:?#]*\\/|\\.{1,2}\\/)([?#][\\s\\S]*)?$/.exec(links[i].getAttribute('href') || '');
    if (m) links[i].setAttribute('href', m[1] + 'index.html' + (m[2] || ''));
  }
})();
</script>`;
// the test that locks the raw address of the release-notes link in a manual opened as a file (EA192 5 (a))
const TESTS = [['EA192_v92_86_release_notes_links.js', [
  ["    rec('5 (a) manual sentence exists with link href=../#release-notes', manAbsent.exists && manAbsent.href === '../#release-notes', 'href=' + manAbsent.href);\n",
    "    // " + MARK + " (#776): a manual opened as a file points its folder links at the folder's index.html (the sentence stays hidden there)\n" +
    "    const RN_HREF = require('fs').readFileSync(path.resolve(path.dirname(path.resolve(HTML)), 'manual', 'index.html'), 'utf8').includes('" + MARK + "') ? '../index.html#release-notes' : '../#release-notes';\n" +
    "    rec('5 (a) manual sentence exists with link href=' + RN_HREF + ' (as a file)', manAbsent.exists && manAbsent.href === RN_HREF, 'href=' + manAbsent.href);\n"]]]];

// ---------------------------------------------------------------------------------------------------------------------------------------
const report = { manual: null, tests: [] }, out = {};
{
  const s0 = read(io.manual.in);
  if (s0.includes(MARK)) { report.manual = { status: 'already', sha256: sha(s0) }; if (io.manual.out !== io.manual.in) out[io.manual.out] = s0; }
  else {
    if (count(s0, '</body>') !== 1) die('the manual holds </body> ' + count(s0, '</body>') + ' times (expected 1)');
    const n0 = compileAll(s0, 'manual (input)');
    const s1 = edit(s0, 'manual: the script before </body>', ANCHOR, SCRIPT + ANCHOR);
    const n1 = compileAll(s1, 'manual');
    if (n1 !== n0 + 1) die(`manual: ${n0} inline scripts before, ${n1} after (expected ${n0 + 1})`);
    scripts(s1).filter((c) => c.includes(MARK)).forEach((c) => nodeCheck(c, 'manual'));
    // what the script will rewrite, measured on the page's own links with the same expression
    const re = /^([^:?#\/][^:?#]*\/|\.{1,2}\/)([?#][\s\S]*)?$/, links = [...s1.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
    report.manual = { status: 'applied', sha256: sha(s1), inline_scripts_compiled: n1, links: links.length, rewritten_on_file: links.filter((h) => re.test(h)) };
    out[io.manual.out] = s1;
  }
}
if (io.tests) {
  for (const [name, edits] of TESTS) {
    const p = path.join(io.tests, name);
    if (!fs.existsSync(p)) { report.tests.push(name + ': not in this suite'); continue; }
    let t = read(p);
    if (t.includes(MARK)) { report.tests.push(name + ': already'); continue; }
    for (const [a, b] of edits) t = edit(t, 'test ' + name, a, b);
    out[p] = t; report.tests.push(name + ': updated');
  }
  const src = path.join(HERE, 'tests', TEST_NAME), dst = path.join(io.tests, TEST_NAME);
  if (!fs.existsSync(src)) die('the regression test is missing beside this script: ' + src);
  const other = fs.readdirSync(io.tests).filter((f) => /^EA667_/.test(f) && f !== TEST_NAME);
  if (other.length) die('the suite already has another EA667 test (' + other.join(', ') + '): rename ' + TEST_NAME + ' to the next free number');
  const t = read(src);
  if (fs.existsSync(dst) && read(dst) === t) report.tests.push(TEST_NAME + ': already'); else { out[dst] = t; report.tests.push(TEST_NAME + ': added'); }
}
const written = [];
if (!CHECK) for (const [p, t] of Object.entries(out)) { if (fs.existsSync(p) && read(p) === t) continue; atomicWrite(p, t); written.push(p); }
console.log(JSON.stringify({ fix: ID, mode: CHECK ? 'check (nothing written)' : 'written', ...report, written }, null, 1));

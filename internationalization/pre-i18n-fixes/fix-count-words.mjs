#!/usr/bin/env node
// #778 (93.39 re-release): two English wording defects of the calculator.
//   1. "one bilogistic score shapes". _v9336_apNumWord(k) writes a count as a word ("seven") and ten call sites follow it with a plural
//      noun; a score-spread range of a single value (r_min = r_max = 1) gives one shape, so the AUPRC and AUROC texts read "under one
//      bilogistic score shapes", "the largest of one values", "the largest of one order statistics", "for each of one bilogistic score
//      shapes". Each count and its noun (with the words around it that change with the number) now go through the plural helper of #752
//      as one phrase, singular when the count is 1: "under one bilogistic score shape", "The critical value is the order statistic …",
//      "Each critical value is the order statistic of T …", "for one bilogistic score shape …", ", for the one shape". For every other
//      count the English is byte-identical (each phrase's plural form is the old text). The phrases are the ones the language pipeline
//      (#767, 93.40) translates, so 93.40 only adds the numeral of a language page and the translations.
//   2. "v93.23 TD2". A reader prognostic formula printed "N patients (the per-stratum aggregate; v93.23 TD2)": the development tag is
//      removed ("N patients (the per-stratum aggregate)").
//
//   node fix-count-words.mjs --calculator <in.html> <out.html> [--minified <out index.html>] [--tests <test-suite/tests>] [--check]
//   node fix-count-words.mjs --repo <tree> [--check]
//
//   --repo    patches, inside the tree: pathology-ai-sample-size-calculator.html, index.html (minified again from it with
//             html-minifier-terser 7.2.0, the command of CLAUDE.md), and adds the regression test EA669 to test-suite/tests. It refuses the
//             read-only release worktree (.claude/worktrees/v9339) and a checkout of main, v93.39 or v93.36-publication in place.
//   --check   a dry run: every step runs and is checked, nothing is written
// Exact anchors in the calculator's script code, each counted (the first mismatch stops the run and nothing is written); idempotent
// (marker /*! scope-fix:count-words (#778) */, which the minifier keeps); needs the #752 plural helper (_i18n_pl, fix id readiness);
// every inline script of the calculator and of the minified page compiles; the static DOM-keyword count of compute_n_kernel is unchanged;
// a self-test runs each new phrase for k = 1, 5 and 7 against the old English; atomic writes after every step has succeeded.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'count-words';
const MARK = 'scope-fix:' + ID;
const MARK_CODE = '/*! ' + MARK + ' (#778) */';
const TEST_NAME = 'EA669_v93_39_count_words.js';
const die = (m) => { console.error('fix-count-words: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const read = (p) => fs.readFileSync(p, 'utf8');

const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const CHECK = has('check');
let io = { calculator: null, minified: null, tests: null };
if (has('repo')) {
  if (has('calculator')) die('--repo and --calculator are exclusive');
  const tree = path.resolve(vals('repo', 1)[0]);
  const calc = path.join(tree, 'pathology-ai-sample-size-calculator.html');
  if (!fs.existsSync(calc)) die('--repo: no pathology-ai-sample-size-calculator.html in ' + tree);
  if (!CHECK) guardTree(tree);
  io = { calculator: { in: calc, out: calc }, minified: path.join(tree, 'index.html'),
    tests: fs.existsSync(path.join(tree, 'test-suite', 'tests')) ? path.join(tree, 'test-suite', 'tests') : null };
} else {
  const c = has('calculator') ? vals('calculator', 2) : null;
  if (!c) die('usage: --calculator <in> <out> [--minified <index.html>] [--tests <dir>] [--check] | --repo <tree> [--check]');
  io.calculator = { in: path.resolve(c[0]), out: path.resolve(c[1]) };
  if (has('minified')) io.minified = path.resolve(vals('minified', 1)[0]);
  if (has('tests')) io.tests = path.resolve(vals('tests', 1)[0]);
}
for (const p of [io.calculator.out, io.minified, io.tests].filter(Boolean)) if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(p) && !CHECK) die('refusing to write into the read-only 93.39 release worktree: ' + p);
function guardTree(dir) {   // as the bundle: never the release worktree or a checkout of a release branch in place
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-count-words-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) { /* gone */ } });
function edit(s, what, anchor, to, n = 1) { const k = count(s, anchor); if (k !== n) die(`${what}: the anchor occurs ${k} times (expected ${n}): ${JSON.stringify(anchor.slice(0, 160))}`); return s.split(anchor).join(to); }
function scripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1] || ''; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$/i.test(t) && t !== 'module') continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, what) { const sc = scripts(html); sc.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; }
const kernelDomCount = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); if (i < 0 || j < 0) die('compute_n_kernel not found'); const k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------------------
// the phrases: pl(k, word, one, other) shows the count ({0}, the number word) in both forms; pl1 names the single shape in its "=1" form
const pl = (k, w, one, other, sp = ' ') => `_i18n_pl(${k},${sp}${k} === 1,${sp}[${w}],${sp}'${one}',${sp}'${other}')`;
const pl1 = (k, w, one, other, sp = ' ') => `_i18n_pl1(${k},${sp}${k} === 1,${sp}[${w}],${sp}'${one}',${sp}'${other}')`;
const SH = ['{0} bilogistic score shape', '{0} bilogistic score shapes'];
const R = '(r.refSd || []).length', RW = '_v9336_apNumWord((r.refSd || []).length)';
const RC = '(rec.refSd || []).length', RCW = '_v9336_apNumWord((rec.refSd || []).length)';
const G1 = '_v9336_apGrid([inputs.scoreSpreadMin,inputs.scoreSpreadMax]).length';
// [site, old, new, count]
const EDITS = [
  ['the marker, before the number word (a top-level comment, which the minifier keeps)', 'function _v9336_apNumWord(k) { return ',
    MARK_CODE.replace(' */', ': each count of shapes and its noun are one phrase (_i18n_pl / _i18n_pl1, #752), singular for one shape */') + '\nfunction _v9336_apNumWord(k) { return ', 1],
  ['the shared count of _v9322_apSimRowText', 'nw680 = _v9336_apNumWord(rs680.length || (fda ? 5 : 7));',
    'k680 = rs680.length || (fda ? 5 : 7), nw680 = _v9336_apNumWord(k680);', 1],
  ['the simulation row lead: critical value under … shapes', "critical value under ' + nw680 + ' bilogistic score shapes' :", "critical value under ' + " + pl('k680', 'nw680', ...SH) + ' :', 1],
  ['the simulation row lead: multipliers under … shapes', "multipliers under ' + nw680 + ' bilogistic score shapes')", "multipliers under ' + " + pl('k680', 'nw680', ...SH) + ')', 1],
  ['the multipliers: over … shapes', "over ' + nw680 + ' bilogistic score shapes (the positive scores '", "over ' + " + pl('k680', 'nw680', ...SH) + " + ' (the positive scores '", 1],
  ['the critical values: the largest of … order statistics', "' Each critical value is the largest of ' + nw680 + ' order statistics of T",
    "' Each critical value is ' + " + pl1('k680', 'nw680', 'the order statistic', 'the largest of {0} order statistics') + " + ' of T", 1],
  ['the large-count row: as the largest over … shapes', "'as the largest over ' + " + RW + " + ' bilogistic score shapes (the positive scores '",
    pl1(R, RW, 'under one bilogistic score shape', 'as the largest over {0} bilogistic score shapes') + " + ' (the positive scores '", 1],
  ['the critical value: the largest of … values', "' The critical value is the largest of ' + " + RW + " + ' values, each order statistic ' + ",
    "' The critical value is ' + " + pl1(R, RW, 'the order statistic', 'the largest of {0} values, each order statistic') + " + ' ' + ", 1],
  ['the interval row: under … shapes', "' under ' + " + RW + " + ' bilogistic score shapes (the positive scores '", "' under ' + " + pl(R, RW, ...SH) + " + ' (the positive scores '", 1],
  ['the AUROC chain: pivots under each of … shapes', "' pivots simulated under each of ' + " + RW + " + ' bilogistic score shapes (the positive scores '",
    "' pivots simulated under ' + " + pl1(R, RW, 'one bilogistic score shape', 'each of {0} bilogistic score shapes') + " + ' (the positive scores '", 1],
  ['the AUPRC chain: the shapes of the range (definition)', "const shp665 = `${_v9336_apNumWord(((rec && rec.refSd) || []).length || 5)} bilogistic score shapes of the score-shape range ",
    "const k665 = ((rec && rec.refSd) || []).length || 5, w665 = _v9336_apNumWord(k665);\n    const shp665 = ` of the score-shape range ", 1],
  ['the AUPRC chain: as the largest over the shapes', "' as the largest over ' + shp665}", "' ' + " + pl1('k665', 'w665', 'under one bilogistic score shape', 'as the largest over {0} bilogistic score shapes') + ' + shp665}', 1],
  ['the AUPRC chain: for each of the shapes', 'for each of ${shp665}', "for ${" + pl1('k665', 'w665', 'one bilogistic score shape', 'each of {0} bilogistic score shapes') + '}${shp665}', 2],
  ['the AUPRC interval chain: pivots under each of … shapes', 'pivots simulated under each of ${' + RCW + '} bilogistic score shapes (the positive scores',
    'pivots simulated under ${' + pl1(RC, RCW, 'one bilogistic score shape', 'each of {0} bilogistic score shapes') + '} (the positive scores', 1],
  ['the AUROC interval methods: for … shapes', "'+_v9336_apNumWord(_G.length)+' bilogistic score shapes (", "'+" + pl('_G.length', '_v9336_apNumWord(_G.length)', ...SH, '') + "+' (", 1],
  ['the AUPRC interval methods: for the … shapes of the range', "'+_v9336_apNumWord(" + G1 + ")+' bilogistic score shapes of the score-shape range",
    "'+" + pl(G1, '_v9336_apNumWord(' + G1 + ')', ...SH, '') + "+' of the score-shape range", 1],
  ['the AUPRC test methods: the largest over the … shapes', "', the largest over the '+_v9336_apNumWord((_r.refSd||[]).length)+' shapes')",
    "', '+" + pl1('(_r.refSd||[]).length', '_v9336_apNumWord((_r.refSd||[]).length)', 'for the one shape', 'the largest over the {0} shapes', '') + ')', 1],
  // 2. the development tag of the per-stratum aggregate row
  ['the per-stratum aggregate row: no development tag', '<mtext>&#160;patients (the per-stratum aggregate; v93.23 TD2)</mtext>', '<mtext>&#160;patients (the per-stratum aggregate)</mtext>', 1],
];

// the phrases as the page runs them: the English of each, for k = 1, 5 and 7, against the old text
function selfTest(page) {
  const ctx = {}; vm.createContext(ctx);
  const a = page.indexOf('var _I18N_PLURALS = null;'), b = page.indexOf('function _i18n_pl1(');
  if (a < 0 || b < 0) die('the #752 plural helper (_i18n_pl, fix id readiness) is not in the page');
  vm.runInContext(page.slice(a, page.indexOf('\n', b)) + '\n' + page.slice(page.indexOf('function _v9336_apNumWord(k)'), page.indexOf('\n', page.indexOf('function _v9336_apNumWord(k)'))), ctx);
  const t = (expr, want) => { const got = vm.runInContext(expr, ctx); if (got !== want) die('self-test: ' + expr + ' gave ' + JSON.stringify(got) + ', expected ' + JSON.stringify(want)); };
  for (const [k, w] of [[5, 'five'], [7, 'seven']]) {
    t(`(()=>{const k=${k};return _i18n_pl(k, k === 1, [_v9336_apNumWord(k)], '{0} bilogistic score shape', '{0} bilogistic score shapes')})()`, w + ' bilogistic score shapes');
    t(`(()=>{const k=${k};return _i18n_pl1(k, k === 1, [_v9336_apNumWord(k)], 'the order statistic', 'the largest of {0} values, each order statistic')})()`, 'the largest of ' + w + ' values, each order statistic');
    t(`(()=>{const k=${k};return _i18n_pl1(k, k === 1, [_v9336_apNumWord(k)], 'for the one shape', 'the largest over the {0} shapes')})()`, 'the largest over the ' + w + ' shapes');
  }
  t("(()=>{const k=1;return _i18n_pl(k, k === 1, [_v9336_apNumWord(k)], '{0} bilogistic score shape', '{0} bilogistic score shapes')})()", 'one bilogistic score shape');
  t("(()=>{const k=1;return _i18n_pl1(k, k === 1, [_v9336_apNumWord(k)], 'the order statistic', 'the largest of {0} values, each order statistic')})()", 'the order statistic');
}

// ---------------------------------------------------------------------------------------------------------------------------------------
const report = { calculator: null, minified: null, tests: [] }, out = {};
const s0 = read(io.calculator.in);
if (s0.includes(MARK)) { report.calculator = { status: 'already', sha256: sha(s0) }; if (io.calculator.out !== io.calculator.in) out[io.calculator.out] = s0; }
else {
  const n0 = compileAll(s0, 'calculator (input)'), k0 = kernelDomCount(s0);
  let s1 = s0; const sites = [];
  for (const [what, a, b, n] of EDITS) { s1 = edit(s1, what, a, b, n); sites.push(what + (n > 1 ? ' (x' + n + ')' : '')); }
  // every call of the number word now sits inside a plural phrase (or names the shared count of its function)
  const bare = [...s1.matchAll(/_v9336_apNumWord\(/g)].map((m) => s1.slice(Math.max(0, m.index - 40), m.index)).filter((pre) => !/\[\s*$/.test(pre) && !/function\s*$/.test(pre) && !/nw680 = $/.test(pre) && !/w665 = $/.test(pre));
  if (bare.length) die('a number word outside a plural phrase is left: ' + JSON.stringify(bare.slice(0, 3)));
  if (/v93\.23 TD2\)<\/mtext>/.test(s1)) die('the development tag is still in a formula');
  const n1 = compileAll(s1, 'calculator'), k1 = kernelDomCount(s1);
  if (n1 !== n0) die(`calculator: ${n0} inline scripts before, ${n1} after`);
  if (k1 !== k0) die('compute_n_kernel static DOM count changed: ' + k0 + ' -> ' + k1);
  selfTest(s1);
  report.calculator = { status: 'applied', sha256: sha(s1), edits: EDITS.length, replacements: EDITS.reduce((a, e) => a + e[3], 0), sites, kernel_dom_count: k1, inline_scripts_compiled: n1 };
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
    if (m.includes('v93.23 TD2')) die('the development tag is in the minified page');
    report.minified = { status: 'rebuilt', sha256: sha(m), inline_scripts_compiled: compileAll(m, 'minified page') };
    out[io.minified] = m;
  }
}
if (io.tests) {
  const src = path.join(HERE, 'tests', TEST_NAME), dst = path.join(io.tests, TEST_NAME);
  if (!fs.existsSync(src)) die('the regression test is missing beside this script: ' + src);
  const other = fs.readdirSync(io.tests).filter((f) => /^EA669_/.test(f) && f !== TEST_NAME);
  if (other.length) die('the suite already has another EA669 test (' + other.join(', ') + '): rename ' + TEST_NAME + ' to the next free number');
  const t = read(src);
  if (fs.existsSync(dst) && read(dst) === t) report.tests.push(TEST_NAME + ': already'); else { out[dst] = t; report.tests.push(TEST_NAME + ': added'); }
}
const written = [];
if (!CHECK) for (const [p, t] of Object.entries(out)) { if (fs.existsSync(p) && read(p) === t) continue; atomicWrite(p, t); written.push(p); }
console.log(JSON.stringify({ fix: ID, mode: CHECK ? 'check (nothing written)' : 'written', ...report, written }, null, 1));

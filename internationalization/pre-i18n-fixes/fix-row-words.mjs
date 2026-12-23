#!/usr/bin/env node
// #780 (93.39 re-release): English row words and count nouns that code inserts into the texts a language build translates. A language
// build translates a sentence as one unit and each value the code inserts as a hole; where the code inserts a word it chose itself ("class",
// "strata", "positive", "patients") or builds a plural by appending "s"/"es", that word stays English on a language page ("por class").
// Each such place now chooses a whole phrase by the row's code, one alternative per row kind, with the words that agree with the noun inside
// it ("each of the 3 classes", "the rarest bin", "per-label minimum"), and a count with its noun is one #752 plural phrase ("120 cases").
// A closed choice (a local variable set from fixed English words) is a condition over every value; an open one goes through one pure helper,
// _i18n_byRow(code, table, fallback), whose fallback is the expression the code wrote before, so a value the table misses keeps its English.
// The English page is byte-identical on every design, with two deliberate exceptions: two plurals the old code built as "class" + "s"
// ("× 3 classs", "with 3 classs") now read "classes". The two texts of the ticket: the tooltip of the "≈" Total Cohort card
// (_v9336_approxTipHtml; its copy after the selective-prediction pass now calls the same function) and the covered-case sentence of selective
// prediction ("at least about 120 covered cases per class on average"); and every other place the sweep of #780 found on a page outside
// the formulas (#767's), outside the Limited-sample sentences the staged language chain converts itself (#761/#763: it anchors on them)
// and outside the unit vocabulary of the Diagnostic unit field and of a unit inside a part (a separate follow-up). It applies to the
// re-release tree and to the staged language chain (integrate-r3/switch-final.html) alike, after count-words (#778).
//
//   node fix-row-words.mjs --calculator <in.html> <out.html> [--minified <out index.html>] [--tests <test-suite/tests>] [--check]
//   node fix-row-words.mjs --repo <tree> [--check]
//
//   --repo    patches, inside the tree: pathology-ai-sample-size-calculator.html, index.html (minified again from it with html-minifier-terser
//             7.2.0, the command of CLAUDE.md), and adds the regression test EA671 to test-suite/tests. It refuses the read-only release
//             worktree (.claude/worktrees/v9339) and a checkout of main, v93.39 or v93.36-publication in place.
//   --check   a dry run: every step runs and is checked, nothing is written
//   --report  each site's anchor count on an unpatched page (expected and found), nothing written; --anchors prints the anchors as JSON
// Exact anchors, each counted (the first mismatch stops the run and nothing is written); idempotent (marker /*! scope-fix:row-words (#780) */,
// a top-level comment the minifier keeps); needs readiness (the #752 plural helper) and count-words (#778); a self-test evaluates every
// alternative of every site against the English it replaces; every inline script of the calculator and of the minified page compiles; the
// static DOM-keyword count of compute_n_kernel is unchanged; atomic writes.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'row-words';
const MARK = 'scope-fix:' + ID;
const TEST_NAME = 'EA671_v93_39_row_words.js';
const die = (m) => { console.error('fix-row-words: ' + m); process.exit(1); };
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
function guardTree(dir) {
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}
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
// writers of the new code. q: a string literal (an apostrophe as ', the project's rule); pick: a closed choice over every value of a
// variable set from fixed English words (the last pair is the else branch, the value the old code's own else gave); byRow: an open choice
// through the page helper, the old expression its fallback; pl: a #752 plural phrase whose English test is the old one (false where the old
// code always printed the plural, so the English page keeps its words; a language page chooses the form by the count).
const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, '\\u0027') + "'";
const key = (c) => /^[A-Za-z_$][\w$]*$/.test(c) ? c : q(c);
const pick = (v, pairs) => '(' + pairs.slice(0, -1).map(([c, e]) => `${v} === ${q(c)} ? ${e} : `).join('') + pairs[pairs.length - 1][1] + ')';
const byRow = (v, pairs, fb) => `_i18n_byRow(${v}, { ${pairs.map(([c, e]) => `${key(c)}: ${/^_i18n_pl/.test(e) ? '() => ' + e : e}`).join(', ')} }, () => ${fb})`;
const pl = (n, one, other, vals, isOne = 'false') => `_i18n_pl(${n}, ${isOne}, [${vals || n}], ${q(one)}, ${q(other)})`;
const each = (v, words, f) => pick(v, words.map((w) => [w, f(w)]));
const PLURAL = { class: 'classes', label: 'labels', level: 'levels', bin: 'bins', row: 'rows', stratum: 'strata', block: 'blocks', reader: 'readers', condition: 'conditions', 'ordinal-level': 'ordinal levels', ordinal: 'ordinals' };

// the helpers (page code, pure: the kernel's Web Worker runs the same script); inserted before the floor-row helper of the joiners fix
const UNITS = [['cases', 'case'], ['evaluable cases', 'evaluable case'], ['patients', 'patient'], ['samples', 'sample'], ['parts', 'part'], ['objects', 'object'],
  ['cells', 'cell'], ['image patches', 'image patch'], ['whole slide images', 'whole slide image'], ['slides', 'slide'], ['tissue blocks', 'tissue block']];
const HELPER_ANCHOR = 'function _i18n_floorRowWord(w) {';
const HELPERS = `/*! ${MARK} (#780): a phrase that names a row kind or counts a unit, chosen whole by the row's code or the unit's word */
// _i18n_byRow(code, table, fallback): the table's phrase for the code (a value or a function that returns it); a code the table does not
// hold keeps the English the code wrote before (fallback()). Each phrase is a text of its own for a language build.
function _i18n_byRow(code, table, fallback) {
  var v = (table && Object.prototype.hasOwnProperty.call(table, code)) ? table[code] : undefined;
  if (typeof v === 'function') v = v();
  return (v === undefined) ? fallback() : v;
}
// a count and its unit noun as one plural phrase ("120 cases"): n the number, txt as the page prints it; the English test of the old code
// (it always printed the plural), a language page choosing the form by the count
function _i18n_countOf(n, txt, unit) {
  var x = Number(n);
  return _i18n_byRow(unit, {
${UNITS.map(([m, o]) => `    ${q(m)}: function () { return _i18n_pl(x, false, [txt], ${q('{0} ' + o)}, ${q('{0} ' + m)}); }`).join(',\n')}
  }, function () { return txt + ' ' + unit; });
}
// "fewer cases" (the Limited-sample section's "If you have fewer cases than the calculated minimum")
function _i18n_fewerOf(unit) {
  return _i18n_byRow(unit, { ${UNITS.filter(([m]) => m !== 'evaluable cases').map(([m]) => `${q(m)}: ${q('fewer ' + m)}`).join(', ')} }, function () { return 'fewer ' + unit; });
}
`;

// ---------------------------------------------------------------------------------------------------------------------------------------
// the sites: [what, anchor, replacement, count, test]. test = { mode, cases, differs? }: mode 'tpl' evaluates anchor and replacement as
// template literals, 'expr' as expressions, 'frag' pads a quote before (pre) and after (post) a fragment that starts or ends inside a string
// literal, 'fn' and 'block' run the old and the new code; cases lists the values of every variable the anchor reads; differs(env) names a
// case whose English changes on purpose.
const SITES = [];
const S = (what, anchor, repl, n, test) => SITES.push({ what, anchor, repl, n, test });
const tpl = (cases, differs) => ({ mode: 'tpl', cases, differs });
const expr = (cases, differs) => ({ mode: 'expr', cases, differs });
const frag = (pre, post, cases) => ({ mode: 'frag', pre, post, cases });
const vs = (name, list, extra = {}) => list.map((v) => Object.assign({ [name]: v }, extra));

// 1. the "≈" tooltip of the Total Cohort card
const ROWS_TIP = ['class', 'label', 'bin', 'ordinal', 'stratum'];
const TIP_UNITS = [['object', 'objects'], ['cell', 'cells'], ['image patch', 'image patches'], ['whole slide image', 'whole slide images'], ['slide', 'slides'], ['tissue block', 'tissue blocks']];
const TIP_OLD = "function _v9336_approxTipHtml(cohortCeil, sumCeil, N, rowTerm) {\n  return `<strong>Why the value shows &ldquo;≈&rdquo;:</strong> the calculated total for ` +\n" +
  "    `your study, rounded up to whole ${_V9335_UW ? _V9335_UW.many : 'samples'}, is <strong>${cohortCeil.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. To make sure each of the ` +\n" +
  "    `<strong>${N} ${rowTerm === 'stratum' && N !== 1 ? 'strata' : (rowTerm + (N === 1 ? '' : (rowTerm === 'class' ? 'es' : 's')))}</strong> can be allocated a whole number of ` +\n" +
  "    `${_V9335_UW ? _V9335_UW.many + ' (you can&#39;t collect a fractional ' + _V9335_UW.one + ')' : 'samples (you can&#39;t collect a fractional part)'}, the calculator rounds each ` +\n" +
  "    `per-${rowTerm} target up to the next integer and sums them, which lifts the total to ` +\n" +
  "    `<strong>${sumCeil.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. The difference of ` +\n" +
  "    `${_i18n_pl(sumCeil - cohortCeil, sumCeil - cohortCeil === 1, [`<strong>${(sumCeil - cohortCeil).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} sample', '{0} samples')} is the rounding overhead, bounded ` +\n" +
  "    `above by the row count (at most one extra sample per ${rowTerm}).`;\n}";
const uwOne = '(_V9335_UW ? _V9335_UW.one : \'\')';
const TIP_NEW_SPLIT = "function _v9336_approxTipHtml(cohortCeil, sumCeil, N, rowTerm) {   // #780: each row word and unit word in a phrase of its own\n" +
  "  const uw = " + uwOne + ";\n" +
  "  return `<strong>Why the value shows &ldquo;≈&rdquo;:</strong> the calculated total for ` +\n" +
  "    `your study, rounded up to ${" + byRow('uw', [['', q('whole samples')], ...TIP_UNITS.map(([o, m]) => [o, q('whole ' + m)])], "('whole ' + (_V9335_UW ? _V9335_UW.many : 'samples'))") + "}, is <strong>${cohortCeil.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. To make sure ` +\n" +
  "    `${" + byRow('rowTerm', ROWS_TIP.map((r) => [r, pl('N', 'each of the <strong>{0} ' + r + '</strong>', 'each of the <strong>{0} ' + PLURAL[r] + '</strong>', 'N', 'N === 1')]),
    "('each of the <strong>' + N + ' ' + (rowTerm === 'stratum' && N !== 1 ? 'strata' : (rowTerm + (N === 1 ? '' : (rowTerm === 'class' ? 'es' : 's')))) + '</strong>')") + "} can be allocated a whole number of ` +\n" +
  "    `${" + byRow('uw', [['', q('samples (you can&#39;t collect a fractional part)')], ...TIP_UNITS.map(([o, m]) => [o, q(m + ' (you can&#39;t collect a fractional ' + o + ')')])],
    "(_V9335_UW ? _V9335_UW.many + ' (you can&#39;t collect a fractional ' + _V9335_UW.one + ')' : 'samples (you can&#39;t collect a fractional part)')") + "}, the calculator rounds each ` +\n" +
  "    `${" + byRow('rowTerm', ROWS_TIP.map((r) => [r, q('per-' + r + ' target')]), "('per-' + rowTerm + ' target')") + "} up to the next integer and sums them, which lifts the total to ` +\n" +
  "    `<strong>${sumCeil.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. The difference of ` +\n" +
  "    `${_i18n_pl(sumCeil - cohortCeil, sumCeil - cohortCeil === 1, [`<strong>${(sumCeil - cohortCeil).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} sample', '{0} samples')} is the rounding overhead, bounded ` +\n" +
  "    `above by the row count (${" + byRow('rowTerm', ROWS_TIP.map((r) => [r, q('at most one extra sample per ' + r)]), "('at most one extra sample per ' + rowTerm)") + "}).`;\n}";
// one template literal (a language build translates the tooltip as one sentence, its phrases as holes); the pieces were joined by +
const TIP_NEW = TIP_NEW_SPLIT.split('` +\n    `').join('').replace('// #780: each row word and unit word in a phrase of its own', '// #780: one text; each row word and unit word in a phrase of its own');
if (TIP_NEW.split('`').length - 1 !== 4) die('the tooltip is not one template literal');
const tipCases = [];
for (const r of [...ROWS_TIP, 'segment']) for (const N of [1, 2, 7]) for (const u of [null, ...TIP_UNITS, ['crystal', 'crystals']]) tipCases.push({ rowTerm: r, N, cohortCeil: 1200, sumCeil: 1200 + N, _V9335_UW: u ? { one: u[0], many: u[1] } : null });
S('the "≈" tooltip of the Total Cohort card (_v9336_approxTipHtml)', TIP_OLD, TIP_NEW, 1, { mode: 'fn', fn: '_v9336_approxTipHtml', args: ['cohortCeil', 'sumCeil', 'N', 'rowTerm'], cases: tipCases });
// its copy written after the selective-prediction pass: the same text, so the same function (the plural table it built is no longer read)
const POST_OLD = "              const _rowPlural = _rowTerm_v99 === 'class' ? 'classes'\n                              : _rowTerm_v99 === 'stratum' ? 'strata'\n                              : _rowTerm_v99 + 's';\n" +
  "              const _tooltipHtml_post = `<strong>Why the value shows &ldquo;≈&rdquo;:</strong> the calculated total for your study, rounded up to whole ${_V9335_UW ? _V9335_UW.many : 'samples'}, is <strong>${_cohortCeil_post.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. To make sure each of the <strong>${_N_post} ${_N_post === 1 ? _rowTerm_v99 : _rowPlural}</strong> can be allocated a whole number of ${_V9335_UW ? _V9335_UW.many + ' (you can&#39;t collect a fractional ' + _V9335_UW.one + ')' : 'samples (you can&#39;t collect a fractional part)'}, the calculator rounds each per-${_rowTerm_v99} target up to the next integer and sums them, which lifts the total to <strong>${_sumCeil_post.toLocaleString(SCOPE_NUM_LOCALE)}</strong>. The difference of ${_i18n_pl(_sumCeil_post - _cohortCeil_post, _sumCeil_post - _cohortCeil_post === 1, [`<strong>${(_sumCeil_post - _cohortCeil_post).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} sample', '{0} samples')} is the rounding overhead, bounded above by the row count (at most one extra sample per ${_rowTerm_v99}).`;";
const POST_NEW = "              const _tooltipHtml_post = _v9336_approxTipHtml(_cohortCeil_post, _sumCeil_post, _N_post, _rowTerm_v99);   // #780: the card's own tooltip text (it was a copy)";
S('the "≈" tooltip after the selective-prediction pass: the same function', POST_OLD, POST_NEW, 1,
  { mode: 'block', ret: '_tooltipHtml_post', cases: tipCases.map((c) => ({ _rowTerm_v99: c.rowTerm, _N_post: c.N, _cohortCeil_post: c.cohortCeil, _sumCeil_post: c.sumCeil, _V9335_UW: c._V9335_UW })) });

// 2. the covered-case sentence of selective prediction (the Covered cases card), two variants
const UB = ['stratum', 'label', 'level', 'bin', 'row', 'class'];
S('the covered-case sentence: a count of covered cases per row kind', 'at least about ${Math.floor(_ubM35).toLocaleString(SCOPE_NUM_LOCALE)} covered cases per ${_ubU35} on average',
  '${' + each('_ubU35', UB, (w) => pl('Math.floor(_ubM35)', 'at least about {0} covered case per ' + w + ' on average', 'at least about {0} covered cases per ' + w + ' on average', 'Math.floor(_ubM35).toLocaleString(SCOPE_NUM_LOCALE)')) + '}', 2,
  tpl(UB.flatMap((w) => [{ _ubU35: w, _ubM35: 1.4 }, { _ubU35: w, _ubM35: 1234.5 }])));

// 3. the sweep's other sites on a page
// the Multiple-testing state notes (Input parameters, the per-row targets)
S('Multiple-testing state: the rarest row', "'<strong>Applied in the sizing.</strong> Under natural sampling the rarest ' + u + ' is planned to receive at least '",
  "'<strong>Applied in the sizing.</strong> Under natural sampling ' + " + each('u', ['label', 'class'], (w) => q('the rarest ' + w)) + " + ' is planned to receive at least '", 1, expr(vs('u', ['label', 'class'])));
S('Multiple-testing state: each level or bin', "'<strong>Applied in the sizing.</strong> Each ' + u + ' is planned for at least '",
  "'<strong>Applied in the sizing.</strong> ' + " + each('u', ['level', 'bin'], (w) => q('Each ' + w)) + " + ' is planned for at least '", 1, expr(vs('u', ['level', 'bin'])));
S('Multiple-testing state: that per-row minimum', "'that per-' + u + ' minimum sets the Total.'", each('u', ['level', 'bin'], (w) => q('that per-' + w + ' minimum sets the Total.')), 1, expr(vs('u', ['level', 'bin'])));
// the per-row breakdown table of the Results (Se/Sp rows)
S('the breakdown table: the binding side', 'binding (${sideText} side)', '${' + each('sideText', ['positive', 'negative'], (w) => q('binding (' + w + ' side)')) + '}', 1, tpl(vs('sideText', ['positive', 'negative'])));
// the learning-curve note of the training Results
const LCU = ['label', 'bin', 'level', 'class'];
S('training: the learning-curve minimum per row', "fl.toLocaleString(SCOPE_NUM_LOCALE) + ' per ' + unit + ')'", "fl.toLocaleString(SCOPE_NUM_LOCALE) + ' ' + " + each('unit', LCU, (w) => q('per ' + w)) + " + ')'", 1, expr(vs('unit', LCU, { fl: 1500 })));
S('training: the per-row minimum and rounding', "'the per-' + unit + ' minimum and rounding up'", each('unit', LCU, (w) => q('the per-' + w + ' minimum and rounding up')), 1, expr(vs('unit', LCU)));
// the cohort breakdown note (_v9335_breakdownNote)
const BRK = ['label', 'ordinal-level', 'class'];
const brk = BRK.map((noun) => ({ noun, nouns: PLURAL[noun], rows: [1, 2, 3] }));
S('cohort breakdown note: its head', "const head = 'Per-' + noun + ' cohort breakdown: ';", 'const head = ' + each('noun', BRK, (w) => q('Per-' + w + ' cohort breakdown: ')) + ';', 1,
  { mode: 'block', ret: 'head', cases: brk });
S('cohort breakdown note: each of the rows (enriched)', "'under enriched sampling each of the ' + rows.length + ' ' + nouns + ' is recruited to the same count, '",
  "'under enriched sampling ' + " + each('noun', BRK, (w) => pl('rows.length', 'each of the {0} ' + w.replace('-', ' '), 'each of the {0} ' + PLURAL[w])) + " + ' is recruited to the same count, '", 1, expr(brk));
S('cohort breakdown note: the per-row minimum', "'the per-' + noun + ' minimum'", each('noun', BRK, (w) => q('the per-' + w + ' minimum')), 1, expr(brk));
S('cohort breakdown note: recruited row by row', "'. The cases are recruited ' + noun + ' by ' + noun + ', so a rare ' + noun + ' does not enlarge the cohort ('",
  "'. ' + " + each('noun', BRK, (w) => q('The cases are recruited ' + w + ' by ' + w + ', so a rare ' + w + ' does not enlarge the cohort')) + " + ' ('", 1, expr(brk));
S('cohort breakdown note: each row alone', "'under natural sampling the evaluable cohort each ' + noun + ' alone would need at its prevalence is '",
  "'under natural sampling ' + " + each('noun', BRK, (w) => q('the evaluable cohort each ' + w + ' alone would need at its prevalence')) + " + ' is '", 1, expr(brk));
// an invalid composition (a prevalence of 0): the headline and the plain-language sentence
S('invalid configuration: every row needs a prevalence', "'Invalid configuration: every ' + _w9323 + ' needs a prevalence above 0'", each('_w9323', ['label', 'class'], (w) => q('Invalid configuration: every ' + w + ' needs a prevalence above 0')), 1, expr(vs('_w9323', ['label', 'class'])));
S('invalid configuration: a row with a prevalence of 0', "'A ' + _w9323 + ' with a prevalence of 0 has no cases in the study, so its own claim cannot be tested and no sample size is defined. Enter its prevalence, or delete the row.'",
  each('_w9323', ['label', 'class'], (w) => q('A ' + w + ' with a prevalence of 0 has no cases in the study, so its own claim cannot be tested and no sample size is defined. Enter its prevalence, or delete the row.')), 1, expr(vs('_w9323', ['label', 'class'])));
// training under natural sampling: the card labels
const LC2 = ['label', 'class'];
S('training: largest per-row minimum', '`largest per-${_v925_rareTerm} minimum`', each('_v925_rareTerm', LC2, (w) => q('largest per-' + w + ' minimum')), 1, expr(vs('_v925_rareTerm', LC2)));
S('training: parts per row (binding row)', '`parts per ${_v925_rareTerm} (binding ${_v925_rareTerm} reaches minimum exactly)`', each('_v925_rareTerm', LC2, (w) => q('parts per ' + w + ' (binding ' + w + ' reaches minimum exactly)')), 1, expr(vs('_v925_rareTerm', LC2)));
S('training: driven by the rarest row', 'driven by rarest ${_v925_rareTerm}', '${' + each('_v925_rareTerm', LC2, (w) => q('driven by rarest ' + w)) + '}', 1, tpl(vs('_v925_rareTerm', LC2)));
// the Multiple-testing notes of the methods and Results (Bonferroni, Holm, BH, BY): "across the 3 classes"
S('multiple testing: the count of claims and its noun (six notes)', '${_mtK9302} ${_mtNoun9302}',
  '${' + pick('_mtNoun9302', [['labels', pl('_mtK9302', '{0} label', '{0} labels')], ['classes', pl('_mtK9302', '{0} class', '{0} classes')]]) + '}', 6,
  tpl([2, 5].flatMap((k) => vs('_mtNoun9302', ['labels', 'classes'], { _mtK9302: k }))));
// the uniform cohort breakdown (FDA and CAP Se/Sp)
const U83 = (s, u) => BRK.map((w) => ({ [s]: w, [u]: PLURAL[w], classComposition: [{}, {}, {}] }));
for (const [s, u, cap] of [['_rowNounSingular_v83', '_rowNounUniform_v83', false], ['_rowNounSingularCAP_v83', '_rowNounUniformCAP_v83', true]]) {
  S('uniform cohort breakdown' + (cap ? ' (CAP)' : '') + ': the head and the count of rows', `Per-\${${s}} cohort breakdown: all \${classComposition.length} \${${u}} equally weighted`,
    '${' + each(s, BRK, (w) => q('Per-' + w + ' cohort breakdown:')) + '} ${' + each(s, BRK, (w) => pl('classComposition.length', 'all {0} ' + w.replace('-', ' ') + ' equally weighted', 'all {0} ' + PLURAL[w] + ' equally weighted')) + '}', 1, tpl(U83(s, u)));
  if (!cap) S('uniform cohort breakdown: the per-row minimum', `per-\${${s}} minimum`, '${' + each(s, BRK, (w) => q('per-' + w + ' minimum')) + '}', 1, tpl(U83(s, u)));
  else S('uniform cohort breakdown (CAP): the per-row minimum', `'per-' + ${s} + ' minimum'`, each(s, BRK, (w) => q('per-' + w + ' minimum')), 1, expr(U83(s, u)));
}
// the multi-label card: the binding label's side
S('multi-label card: on the binding side', 'on the ${bindingSide} side at p = ', '${' + byRow('bindingSide', [['positive', q('on the positive side')], ['negative', q('on the negative side')]], '`on the ${bindingSide} side`') + '} at p = ', 1,
  tpl(vs('bindingSide', ['positive', 'negative', 'other'])));
// training under natural sampling: the collection-target unit line and the explainer
S('training: average parts per row', 'avg parts per ${_v925_unitName} (Total', '${' + each('_v925_unitName', LC2, (w) => q('avg parts per ' + w)) + '} (Total', 1, tpl(vs('_v925_unitName', LC2)));
const EXPL = "`<strong>Why is total cohort &gt; per-${_v925_unitName} minimum × ${(outcome === 'multi') ? N : 'N'}?</strong> The <em>per-${_v925_unitName} minimum</em> is the count of training examples each ${_v925_unitName} needs for the learning curve to reach your target accuracy (constant across ${_v925_unitPlural} — each one needs the same learning-curve floor). Under <strong>natural sampling</strong>, your data has ${_v925_unitPlural} at their real-world frequencies, so to find enough examples of the <em>rarest</em> ${_v925_unitName}, you must collect a larger total cohort (other ${_v925_unitPlural} will be naturally over-represented). The cohort accounts for: (i)&nbsp;<strong>prevalence scaling</strong>: the rarest ${_v925_unitName} drives the total; (v)&nbsp;<strong>patch redundancy (ρ<sub>patch</sub>)</strong>: patches from the same part are statistically correlated. Training mode does <em>not</em> apply dropout (sample loss) or the reference-error model (ε<sub>Se</sub>, ε<sub>Sp</sub>); both belong to validation and verification designs.`";
S('training: the explainer of the natural cohort, one text per row kind', EXPL,
  each('_v925_unitName', LC2, (w) => EXPL.split('${_v925_unitName}').join(w).split('${_v925_unitPlural}').join(PLURAL[w])), 1,
  expr(LC2.flatMap((w) => [{ _v925_unitName: w, _v925_unitPlural: PLURAL[w], outcome: w === 'label' ? 'multi' : 'single', N: 4 }])));
// the MRMC per-unit floor callout (Assistive reader studies)
const UW4 = ['label', 'bin', 'row', 'class'];
S('MRMC floor callout: the per-row floor', 'per-${_unitWord} user-selected operational floor', '${' + each('_unitWord', UW4, (w) => q('per-' + w + ' user-selected operational floor')) + '}', 1, tpl(vs('_unitWord', UW4)));
S('MRMC floor callout: per row × the number of rows', 'per ${_unitWord} × <strong>${_units}</strong> ${_unitWord}s',
  '${' + each('_unitWord', UW4, (w) => q('per ' + w)) + '} × ${' + each('_unitWord', UW4, (w) => pl('_units', '<strong>{0}</strong> ' + w, '<strong>{0}</strong> ' + PLURAL[w])) + '}', 1,
  tpl(vs('_unitWord', UW4, { _units: 3 }), (e) => e._unitWord === 'class'));   // "× 3 classs" was a misspelling: now "× 3 classes"
// the continuous-timing window label (Results)
const R36 = ['labels', 'bins', 'cases', 'levels', 'classes'];
S('continuous window label: all rows', "('Window W (all ' + _rows9336 + ')')", each('_rows9336', R36, (w) => q('Window W (all ' + w + ')')), 1, expr(vs('_rows9336', R36)));
// the per-level / per-bin floor note (ordinal, binned)
const LB = ['level', 'bin'];
S('per-level floor note: each of the K rows', 'each of the ${_v9225_K} ${_perLevelLabel}s must reach', '${' + each('_perLevelLabel', LB, (w) => pl('_v9225_K', 'each of the {0} ' + w + ' must reach', 'each of the {0} ' + PLURAL[w] + ' must reach')) + '}', 1,
  tpl(vs('_perLevelLabel', LB, { _v9225_K: 4 })));
S('per-level floor note: the rarest row', 'rarest ${_perLevelLabel} "', '${' + each('_perLevelLabel', LB, (w) => q('rarest ' + w)) + '} "', 1, tpl(vs('_perLevelLabel', LB)));
S('per-level floor note: the floor drives the cohort', 'Per-${_perLevelLabel} floor drives the cohort:', '${' + each('_perLevelLabel', LB, (w) => q('Per-' + w + ' floor drives the cohort:')) + '}', 1, tpl(vs('_perLevelLabel', LB)));
S('per-level floor note: the floor is satisfied', 'Per-${_perLevelLabel} floor (satisfied):', '${' + each('_perLevelLabel', LB, (w) => q('Per-' + w + ' floor (satisfied):')) + '}', 1, tpl(vs('_perLevelLabel', LB)));
// the natural per-class breakdown table and its minimum-target panel
S('natural breakdown table: the per-row column', 'Per-${labelOrClass} min positives', '${' + each('labelOrClass', LC2, (w) => q('Per-' + w + ' min positives')) + '}', 1, tpl(vs('labelOrClass', LC2)));
S('minimum-target panel: the binding count', '`min-${labelOrClass} positives`', each('labelOrClass', LC2, (w) => q('min-' + w + ' positives')), 1, expr(vs('labelOrClass', LC2)));
S('minimum-target panel: the rarest row', '`rarest ${labelOrClass}`', each('labelOrClass', LC2, (w) => q('rarest ' + w)), 1, expr(vs('labelOrClass', LC2)));
// the extreme-prevalence call-out (natural sampling)
S('extreme prevalence: this row', 'this ${_v910_outcomeLabel} (', '${' + each('_v910_outcomeLabel', LC2, (w) => q('this ' + w)) + '} (', 2, tpl(vs('_v910_outcomeLabel', LC2)));
S('extreme prevalence: the row index', '${_v910_outcomeLabel} index', '${' + each('_v910_outcomeLabel', LC2, (w) => q(w + ' index')) + '}', 2, tpl(vs('_v910_outcomeLabel', LC2)));
S('extreme prevalence: the row prevalence', 'extreme ${_v910_outcomeLabel} prevalence', '${' + each('_v910_outcomeLabel', LC2, (w) => q('extreme ' + w + ' prevalence')) + '}', 2, tpl(vs('_v910_outcomeLabel', LC2)));
S('extreme prevalence: at least one row', 'At least one ${_v910_outcomeLabel}', '${' + each('_v910_outcomeLabel', LC2, (w) => q('At least one ' + w)) + '}', 2, tpl(vs('_v910_outcomeLabel', LC2)));
S('extreme prevalence: the binding side', "Binding (${_v910_lr.binding_side || 'negative'} side)",
  '${' + byRow("(_v910_lr.binding_side || 'negative')", [['positive', q('Binding (positive side)')], ['negative', q('Binding (negative side)')]], "`Binding (${_v910_lr.binding_side || 'negative'} side)`") + '}', 2,
  tpl([{ _v910_lr: { binding_side: 'positive' } }, { _v910_lr: { binding_side: 'negative' } }, { _v910_lr: {} }, { _v910_lr: { binding_side: 'both' } }]));
// the MRMC divisibility notes (reader blocks)
const BLK = ['block', 'reader', 'condition'];
S('MRMC divisibility note: per block', 'per ${_blkUnit})</div>', '${' + each('_blkUnit', BLK, (w) => q('per ' + w)) + '})</div>', 1, tpl(vs('_blkUnit', BLK)));
S('MRMC divisibility note: and per block', '` and per ${_blkUnit}`', each('_blkUnit', BLK, (w) => q(' and per ' + w)), 1, expr(vs('_blkUnit', BLK)));
// the minimum-target panels of the Results (Enforcement ON / OFF): lc is the panel's row word (open: ctx.labelSing)
const LCW = ['class', 'label', 'level', 'bin'];
const lcCases = vs('lc', [...LCW, 'segment'], { K: 3 });
S('minimum-target panel: the per-row count', 'per-${lc} count', '${' + byRow('lc', LCW.map((w) => [w, q('per-' + w + ' count')]), '`per-${lc} count`') + '}', 1, tpl(lcCases));
S('minimum-target panel: each row reaches', 'each ${lc} reaches', '${' + byRow('lc', LCW.map((w) => [w, q('each ' + w + ' reaches')]), '`each ${lc} reaches`') + '}', 1, tpl(lcCases));
S('minimum-target panel: with K rows', 'with ${K} ${lc}s', '${' + byRow('lc', LCW.map((w) => [w, pl('K', 'with {0} ' + w, 'with {0} ' + PLURAL[w])]), '`with ${K} ${lc}s`') + '}', 1,
  tpl(lcCases, (e) => e.lc === 'class'));   // "with 3 classs" was a misspelling: now "with 3 classes"
S('minimum-target panel: each row is expected', 'each ${lc} is expected', '${' + byRow('lc', LCW.map((w) => [w, q('each ' + w + ' is expected')]), '`each ${lc} is expected`') + '}', 1, tpl(lcCases));
S('minimum-target panel: the rarest row (OFF)', 'Rarest ${lc} (prevalence', '${' + byRow('lc', LCW.map((w) => [w, q('Rarest ' + w)]), '`Rarest ${lc}`') + '} (prevalence', 1, tpl(lcCases));
S('minimum-target panel: the rarest row reaches', 'the rarest ${lc} reaches', '${' + byRow('lc', LCW.map((w) => [w, q('the rarest ' + w + ' reaches')]), '`the rarest ${lc} reaches`') + '}', 1, tpl(lcCases));
S('minimum-target panel: with the rarest row (ON)', 'with rarest ${lc} at p=', '${' + byRow('lc', LCW.map((w) => [w, q('with rarest ' + w)]), '`with rarest ${lc}`') + '} at p=', 1, tpl(lcCases));
// the Limited-sample section: the training card's available count, the intros' "fewer cases" and the impact sentence's stratum. Its counts, bottom line and row
// cards are not edited here: the staged language chain converts them itself (the #761/#763 shortage chain: _scopeLssText, _scopeLssCount,
// a plural count per unit) and reads these very lines as its anchors, so an edit here would stop that chain on the re-release tree.
const unitCases = (n) => [...UNITS.map(([m]) => m), 'crystals'].flatMap((unit) => [Object.assign({ unit }, n(1)), Object.assign({ unit }, n(1234))]);
// the impact sentence's row (rowWord: the #748 row word of a row design, already translated there; "stratum" for strata, which needs its phrase)
const rwCases = vs('rowWord', ['stratum', 'class', 'ordinal level']);
S('Limited-sample impact: for each stratum', 'for each ${rowWord}', '${' + byRow('rowWord', [['stratum', q('for each stratum')]], '`for each ${rowWord}`') + '}', 1, tpl(rwCases));
S('Limited-sample impact: in each stratum', 'in each ${rowWord}', '${' + byRow('rowWord', [['stratum', q('in each stratum')]], '`in each ${rowWord}`') + '}', 3, tpl(rwCases));
S('Limited-sample cards: the available count (training)', '${d.available.toLocaleString(SCOPE_NUM_LOCALE)} ${_u9320}', '${_i18n_countOf(d.available, d.available.toLocaleString(SCOPE_NUM_LOCALE), _u9320)}', 1,
  tpl(['parts', 'samples'].flatMap((u) => [{ _u9320: u, d: { available: 1 } }, { _u9320: u, d: { available: 4321 } }])));
S('Limited-sample intro: fewer cases', 'fewer ${_uN_9323}', '${_i18n_fewerOf(_uN_9323)}', 4, tpl([...UNITS.map(([m]) => m), 'crystals'].map((u) => ({ _uN_9323: u }))));
// the reader claim of a Hybrid workflow with routing by class or level (methods)
const CL = [['level', 'levels'], ['class', 'classes']];
S('Hybrid methods: the rows routed at different fractions', "'; the '+_cls9336+' are routed to readers at different fractions, so the autonomous arm keeps the Autonomous design\\'s own count of each '+_cl9336+' among the cases that '+_cl9336+' sends to the AI, and the '+_cl9336+' sent least to the AI sets the cohort'",
  each('_cl9336', ['level', 'class'], (w) => q('; the ' + PLURAL[w] + " are routed to readers at different fractions, so the autonomous arm keeps the Autonomous design's own count of each " + w + ' among the cases that ' + w + ' sends to the AI, and the ' + w + ' sent least to the AI sets the cohort')), 1,
  expr(CL.map(([a, b]) => ({ _cl9336: a, _cls9336: b }))));
// the training methods
S('training methods: the per-row minimum applied', "' A per-'+unit+' minimum of '+_pcf+' '+(T.tl==='tile'?'parts':'samples')+' was applied'",
  "' A '+" + each('unit', LC2, (w) => q('per-' + w + ' minimum')) + "+' of '+(T.tl==='tile'?" + pl('_pcf', '{0} part', '{0} parts') + ':' + pl('_pcf', '{0} sample', '{0} samples') + ")+' was applied'", 1,
  expr(LC2.flatMap((unit) => ['tile', 'part'].map((tl) => ({ unit, _pcf: 25, T: { tl } })))));
S('training methods: the cohort under natural sampling', "' Under natural sampling the cohort is the per-'+unit+' requirement divided by the smallest '+unit+' prevalence, rounded up to whole parts.'",
  each('unit', LC2, (w) => q(' Under natural sampling the cohort is the per-' + w + ' requirement divided by the smallest ' + w + ' prevalence, rounded up to whole parts.')), 1, expr(vs('unit', LC2)));
// the allowances of an Assistive or Hybrid design (methods): patients in a prognostic study, cases otherwise
const PC = [['patients', 'study'], ['cases', 'reader-study']];
const pcCases = PC.map(([u, w]) => ({ _unitR9303: u, _who9308: w }));
S('methods allowances: the inflated counts', "'The '+_who9308+' '+_unitR9303+' were inflated for '", each('_unitR9303', ['patients', 'cases'], (u) => q('The ' + (u === 'patients' ? 'study' : 'reader-study') + ' ' + u + ' were inflated for ')), 1, expr(pcCases));
S('methods allowances: the attrition', "'% (attrition: unreadable, lost or excluded '+_unitR9303+')'", "'% ('+" + each('_unitR9303', ['patients', 'cases'], (u) => q('attrition: unreadable, lost or excluded ' + u)) + "+')'", 1, expr(pcCases));
S('methods allowances: evaluated on the evaluable counts', "'⌉, and the power is evaluated on the evaluable '+_unitR9303+'.'", "'⌉, '+" + each('_unitR9303', ['patients', 'cases'], (u) => q('and the power is evaluated on the evaluable ' + u)) + "+'.'", 1, expr(pcCases));
S('methods allowances: the reader-study counts (Hybrid, no AI-only arm)', "'The reader-study '+_unitR9303+' were inflated for '", each('_unitR9303', ['patients', 'cases'], (u) => q('The reader-study ' + u + ' were inflated for ')), 1, expr(pcCases));
S('methods allowances: the reader arm\'s counts', "'; the '+((outcome==='prognostic-time-to-event')?'assisted':'reader')+' arm\\'s '+_unitR9303",
  "'; '+((outcome==='prognostic-time-to-event')?" + each('_unitR9303', ['patients', 'cases'], (u) => q('the assisted arm\'s ' + u)) + ':' + each('_unitR9303', ['patients', 'cases'], (u) => q('the reader arm\'s ' + u)) + ')', 1,
  expr(['prognostic-time-to-event', 'single'].flatMap((outcome) => ['patients', 'cases'].map((u) => ({ outcome, _unitR9303: u })))));
// the selective-prediction methods: per stratum in a prognostic design, per row otherwise
const SR = ['stratum', 'row'];
const srCases = SR.map((w) => ({ _unit03: w, _units03: PLURAL[w], _wd03: { n: 1234 }, _K03: 3, _R03: { n_hoeffding_per_class: 1 } }));
S('selective-prediction methods: the number of rows with coverage below 1', "_rows03.length+' '+(_rows03.length>1?_units03:_unit03)",
  each('_unit03', SR, (w) => pl('_rows03.length', '{0} ' + w, '{0} ' + PLURAL[w], null, '!(_rows03.length>1)')), 1,
  expr(srCases.flatMap((c) => [1, 2, 5].map((n) => Object.assign({ _rows03: new Array(n).fill(0) }, c)))));
S('selective-prediction methods: the row\'s coverage', "with the '+_unit03+'\\'s coverage; '", "with '+" + each('_unit03', SR, (w) => q('the ' + w + '\'s coverage')) + "+'; '", 1, frag("'", '', srCases));
S('selective-prediction methods: the row\'s cases a random share', "('the '+_unit03+'\\'s cases a random share of the cohort under natural sampling')", '(' + each('_unit03', SR, (w) => q('the ' + w + '\'s cases a random share of the cohort under natural sampling')) + ')', 1, expr(srCases));
S('selective-prediction methods: evaluable cases per row', "('a planned number of evaluable cases per '+_unit03)", '(' + each('_unit03', SR, (w) => q('a planned number of evaluable cases per ' + w)) + ')', 1, expr(srCases));
S('selective-prediction methods: evaluable cases in the most demanding row', "(_wd03.n.toLocaleString(SCOPE_NUM_LOCALE)+' evaluable cases in the most demanding '+_unit03)",
  '(' + each('_unit03', SR, (w) => pl('_wd03.n', '{0} evaluable case in the most demanding ' + w, '{0} evaluable cases in the most demanding ' + w, '_wd03.n.toLocaleString(SCOPE_NUM_LOCALE)')) + ')', 1, expr(srCases));
S('selective-prediction methods: each row\'s expected count', "(each '+_unit03+'\\'s expected number of covered cases is at least its whole-number share of the primary requirement)",
  "('+" + each('_unit03', SR, (w) => q('each ' + w + '\'s expected number of covered cases is at least its whole-number share of the primary requirement')) + "+')", 1, frag("'", "'", srCases));
S('selective-prediction methods: each row needs (Wilks)', "('In addition, each '+_unit03+' with coverage below 1 needs '", '(' + each('_unit03', SR, (w) => q('In addition, each ' + w + ' with coverage below 1 needs ')), 1, frag('', ')', srCases));
S('selective-prediction methods: each row was sized (Clopper-Pearson)', "('In addition, each '+_unit03+' with coverage below 1 was sized so that the one-sided '", '(' + each('_unit03', SR, (w) => q('In addition, each ' + w + ' with coverage below 1 was sized so that the one-sided ')), 1, frag('', ')', srCases));
S('selective-prediction methods: covered cases per row and the Bonferroni count', "(+_R03.n_hoeffding_per_class).toLocaleString(SCOPE_NUM_LOCALE)+' covered cases per '+_unit03+(_K03>1?(', Bonferroni over K = '+_K03+' '+_units03+'; Dunn 1961'):'')",
  each('_unit03', SR, (w) => pl('(+_R03.n_hoeffding_per_class)', '{0} covered case per ' + w, '{0} covered cases per ' + w, '(+_R03.n_hoeffding_per_class).toLocaleString(SCOPE_NUM_LOCALE)')) + "+(_K03>1?(', Bonferroni over '+" + each('_unit03', SR, (w) => pl('_K03', 'K = {0} ' + w, 'K = {0} ' + PLURAL[w])) + "+'; Dunn 1961'):'')", 1,
  expr(srCases.flatMap((c) => [c, Object.assign({}, c, { _K03: 1 })])));
S('selective-prediction methods: through the row\'s share', "through the '+_unit03+'\\'s share of the cohort'", "through '+" + each('_unit03', SR, (w) => q('the ' + w + '\'s share of the cohort')), 1, frag("'", '', srCases));
S('selective-prediction methods: the cases a row routes to the AI (Hybrid)', "the cases a '+_unit03+' routes to the AI (a planned share 1 − Q of its cases, every '+_unit03+' at its own routing fraction Q)",
  "'+" + each('_unit03', SR, (w) => q('the cases a ' + w + ' routes to the AI (a planned share 1 − Q of its cases, every ' + w + ' at its own routing fraction Q)')) + "+'", 1, frag("'", "'", srCases));
// the migration note of a saved plan (Upload, share link)
const MN = ['labels', 'bins', 'classes'];
const SING = { labels: 'label', bins: 'bin', classes: 'class' };
S('migration note: each of its claims', "tested each of its ' + K + ' ' + noun + ' at the full α",
  "tested ' + " + each('noun', MN, (w) => pl('K', 'each of its {0} ' + SING[w], 'each of its {0} ' + w)) + " + ' at the full α", 1, frag("'", "'", MN.map((noun) => ({ noun, K: 3 }))));
// the Hybrid reader-claim tie note: "tied with label #3" / "tied with 2 other rows"
S('reader-claim tie note: the tied rows', "return '; tied with ' + (tr.length === 1 ? (rowLabel + ' #' + (tr[0] + 1)) : (tr.length + ' other ' + rowLabel + 's'));",
  "return (tr.length === 1 ? " + byRow('rowLabel', ['label', 'row'].map((w) => [w, `'; tied with ${w} #' + (tr[0] + 1)`]), "('; tied with ' + rowLabel + ' #' + (tr[0] + 1))") +
  ' : ' + byRow('rowLabel', ['label', 'row'].map((w) => [w, pl('tr.length', '; tied with {0} other ' + w, '; tied with {0} other ' + PLURAL[w])]), "('; tied with ' + tr.length + ' other ' + rowLabel + 's')") + ');   // #780: whole phrases per row kind', 1,
  { mode: 'block', ret: null, cases: ['label', 'row', 'bin'].flatMap((rowLabel) => [{ rowLabel, tr: [2] }, { rowLabel, tr: [1, 4] }]) });

// the prognostic Results card labels: the strata phrases of the #748 unit-label table (_i18n_unitLabel), as the other card labels read them
const cw = ['stratum', 'class', 'label'].flatMap((w) => [{ _v9157_classWord: w, _v9157_unitPlural: 'patients' }]);
S('prognostic card label: per-stratum minimum', '`Per-${_v9157_classWord} minimum`', byRow('_v9157_classWord', [['stratum', "_i18n_unitLabel('stratum', 'min')"]], '`Per-${_v9157_classWord} minimum`'), 1, expr(cw));
S('prognostic card unit: of the rarest stratum', '`${_v9157_unitPlural} of the rarest ${_v9157_classWord}`', '`${_v9157_unitPlural} ${' + byRow('_v9157_classWord', [['stratum', "_i18n_unitLabel('stratum', 'rarest')"]], '`of the rarest ${_v9157_classWord}`') + '}`', 1, expr(cw));
S('prognostic card label: per-stratum collection target', '`Per-${_v9157_classWord} collection target`', byRow('_v9157_classWord', [['stratum', "_i18n_unitLabel('stratum', 'coll')"]], '`Per-${_v9157_classWord} collection target`'), 1, expr(cw));
S('prognostic card unit: to procure per stratum', '`${_v9157_unitPlural} to actually procure, per ${_v9157_classWord}`', '`${_v9157_unitPlural} ${' + byRow('_v9157_classWord', [['stratum', "_i18n_unitLabel('stratum', 'procure')"]], '`to actually procure, per ${_v9157_classWord}`') + '}`', 1, expr(cw));
// the methods sentence on the card's rounding (selective prediction): each row's count rounded up to a whole case
const GAP = ['class', 'label', 'category', 'bin', 'stratum', 'row'];
S('methods: each row\'s count rounded up', "with each '+_gap35.unit+'\\'s count rounded up to a whole '+(_oc9304==='prognostic-time-to-event'?'patient':'case')",
  "'+" + byRow('_gap35.unit', GAP.map((u) => [u, `(_oc9304==='prognostic-time-to-event'?${q('with each ' + u + "'s count rounded up to a whole patient")}:${q('with each ' + u + "'s count rounded up to a whole case")})`]),
    "('with each '+_gap35.unit+'\\'s count rounded up to a whole '+(_oc9304==='prognostic-time-to-event'?'patient':'case'))"), 1,
  frag("'", '', [...GAP, 'segment'].flatMap((u) => ['prognostic-time-to-event', 'single'].map((oc) => ({ _gap35: { unit: u }, _oc9304: oc })))));

// ---------------------------------------------------------------------------------------------------------------------------------------
// the self-test: every alternative of every site against the English it replaces
function selfTest(patched) {
  const a = patched.indexOf('var _I18N_PLURALS = null;'), b = patched.indexOf('\n', patched.indexOf('function _i18n_pl1('));
  if (a < 0 || b < 0) die('self-test: the #752 plural helper not found');
  const c = patched.indexOf('var _I18N_UNIT_LABELS = {'), d = patched.indexOf('\n}\n', patched.indexOf('function _i18n_unitLabel('));
  if (c < 0 || d < 0) die('self-test: the #748 unit-label table not found');
  const PRE = 'var SCOPE_NUM_LOCALE = "en-US";\n' + patched.slice(a, b) + '\n' + patched.slice(c, d + 2) + '\n' + HELPERS + '\n';
  let cur = '';
  const call = (k, env, body) => { let f; try { f = new Function(...k, PRE + body); } catch (e) { die(`self-test: ${cur}: the test code does not compile (${e.message}):\n${body.slice(0, 1500)}`); } return f(...k.map((x) => env[x])); };
  let checked = 0; const differ = [];
  for (const s of SITES) {
    cur = s.what;
    const t = s.test; if (!t) continue;
    for (const env of t.cases) {
      const k = Object.keys(env); let before, after;
      if (t.mode === 'fn') { const c = `(${t.args.join(', ')})`; before = call(k, env, s.anchor + '\nreturn ' + t.fn + c + ';'); after = call(k, env, s.repl + '\nreturn ' + t.fn + c + ';'); }
      else if (t.mode === 'block') {
        const body = (code, ret) => TIP_NEW + '\n' + (ret ? code + '\nreturn ' + ret + ';' : 'return (function () { ' + code + '\n})();');
        before = call(k, env, body(s.anchor, t.ret)); after = call(k, env, body(s.repl, t.retNew || t.ret));
      }
      else if (t.mode === 'tpl') { before = call(k, env, 'return `' + s.anchor + '`;'); after = call(k, env, 'return `' + s.repl + '`;'); }
      else if (t.mode === 'frag') { before = call(k, env, 'return (' + t.pre + s.anchor + t.post + ');'); after = call(k, env, 'return (' + t.pre + s.repl + t.post + ');'); }
      else { before = call(k, env, 'return (' + s.anchor + ');'); after = call(k, env, 'return (' + s.repl + ');'); }
      checked++;
      const declared = !!(t.differs && t.differs(env));
      if (before !== after) { if (declared) differ.push(`${s.what}: "${before}" -> "${after}"`); else die(`self-test: ${s.what} changes the English for ${JSON.stringify(env)}:\n  before: ${before}\n  after:  ${after}`); }
      else if (declared) die(`self-test: ${s.what} was declared to change for ${JSON.stringify(env)} but does not`);
    }
  }
  return { checked, differ };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
const src0 = read(io.calculator.in);
const needs = ['scope-fix:readiness', 'scope-fix:joiners', 'scope-fix:count-words'];
let status = '';
let out = src0;
if (src0.includes('/*! ' + MARK)) status = 'already applied (marker present): nothing to do for the calculator';
else {
  for (const n of needs) if (!src0.includes(n)) die(`the calculator lacks ${n}: apply the bundle and fix-count-words.mjs first`);
  const domBefore = kernelDomCount(src0);
  if (count(out, HELPER_ANCHOR) !== 1) die('helper anchor: expected 1, found ' + count(out, HELPER_ANCHOR));
  out = out.replace(HELPER_ANCHOR, () => HELPERS + HELPER_ANCHOR);
  if (has('anchors')) { console.log(JSON.stringify(SITES.map((x) => ({ what: x.what, anchor: x.anchor })))); process.exit(0); }
  if (has('report')) { for (const s of SITES) { const c = count(out, s.anchor); console.log((c === s.n ? 'ok  ' : 'MISS') + ' ' + c + '/' + s.n + '  ' + s.what); } process.exit(0); }
  let reps = 0;
  for (const s of SITES) {
    const c = count(out, s.anchor);
    if (c !== s.n) die(`${s.what}: expected ${s.n} occurrence(s) of the anchor, found ${c}\n  anchor: ${s.anchor.slice(0, 160)}`);
    out = out.split(s.anchor).join(s.repl); reps += c;
  }
  // nothing of the old forms is left
  for (const [w, re] of [['a row word built with "es"/"s" in the "≈" tooltip', /rowTerm === 'class' \? 'es' : 's'\)\)\)\}<\/strong>/], ['the copy of the tooltip', /const _rowPlural = _rowTerm_v99/], ['covered cases per ${_ubU35}', /covered cases per \$\{_ubU35\}/]]) if (re.test(out)) die('left after the patch: ' + w);
  const nSc = compileAll(out, 'patched calculator');
  const domAfter = kernelDomCount(out);
  if (domAfter !== domBefore) die(`the kernel's DOM-keyword count changed: ${domBefore} -> ${domAfter}`);
  const st = selfTest(out);
  status = `${SITES.length} sites, ${reps} replacements, helpers inserted; ${nSc} inline scripts compile; kernel DOM-keyword count ${domAfter} (unchanged); self-test ${st.checked} cases` +
    (st.differ.length ? `, all identical but ${st.differ.length} declared English corrections:\n  ` + st.differ.join('\n  ') : ', all identical');
}
console.log('fix-row-words: calculator: ' + status);
// the minified page
let minOut = null;
if (io.minified) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-row-words-'));
  const sf = path.join(tmp, 'src.html'), mf = path.join(tmp, 'index.html');
  fs.writeFileSync(sf, out);
  const r = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', sf, '--output', mf, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8' });
  if (r.status !== 0) die('minify failed: ' + (r.stderr || r.stdout));
  minOut = read(mf); fs.rmSync(tmp, { recursive: true, force: true });
  if (!minOut.includes(MARK)) die('the minified page lost the marker');
  const n = compileAll(minOut, 'minified page');
  console.log(`fix-row-words: minified page: ${n} inline scripts compile, marker kept`);
}
if (CHECK) { console.log('fix-row-words: --check: nothing written (calculator sha256 would be ' + sha(out) + ')'); process.exit(0); }
// write only what differs from the file on disk (a second run writes nothing)
const written = [];
const put = (p, text) => { if (fs.existsSync(p) && read(p) === text) return; atomicWrite(p, text); written.push(p); };
put(io.calculator.out, out);
if (minOut != null) put(io.minified, minOut);
if (io.tests) { const t = path.join(HERE, 'tests', TEST_NAME); if (!fs.existsSync(t)) die('missing ' + t); put(path.join(io.tests, TEST_NAME), read(t)); }
console.log('fix-row-words: ' + (written.length ? 'written: ' + written.join(', ') : 'nothing written (every file already up to date)'));
console.log('fix-row-words: calculator sha256 ' + sha(out));

#!/usr/bin/env node
// #767: the words of the formulas that code reads back, and the English number words of the AUPRC and AUROC sentences, made so that a
// language build translates them without breaking the code that reads them. English stays byte-identical.
// For 93.40 (languages, #748); it can join the pre-release bundle (pre-i18n-fixes, fix id "formula-words", after "joiners" and
// "count-words"). It applies to the 93.39 re-release (the rr9339 tree: the #764 bundle, #765, #762, #756, #771-#777 and #778's
// fix-count-words.mjs) and to the staged language chain built on it; it refuses a page without #778 (scope-fix:count-words).
//
//   node patch-767-formula-words.mjs <in.html> <out.html> [--check] [--ticket N]
//
// Part 1, number words. _v9336_apNumWord(k) writes "seven" into the AUPRC and AUROC simulation sentences, so a language page read
//   "las seven formas" and "seven通り". #778 (fix-count-words.mjs, 93.39) already made each count and its noun one plural phrase
//   (_i18n_pl / _i18n_pl1 of #752, singular for one shape), so this part is one line: on a language page (_I18N_PLURALS.lang, the locale
//   of the plural helpers that every language build sets) _v9336_apNumWord returns the numeral; on the English page the word, as before.
// Part 2, words inside MathML. The language pipeline (scripts-v2, lib/mathml-units.mjs of this ticket) makes a unit of the words a person
//   reads inside an <mtext> of the Semantic formulas and leaves symbol names (one bare word, any script position) as they are. Two
//   places of the code read those words back:
//   - _v9335_mathRow moves a closing note "(…)" out of the MathML by its parentheses: it also accepts the full-width parentheses a
//     Japanese or Chinese translation writes;
//   - the prognostic with-values row "patients (each stratum's collection rounded up …)" was guarded by its own English words; the
//     guard is removed (the block is that row's only writer and runs once per calculation, so the guard was always true).
//   And two notes printed an English row word inside a translated note ("(each ${_row350} rounded up to a whole case)"): each is now a
//   whole phrase per row kind.
// Part 3, the Active formula's words that code reads back (found by the same inventory; they are live defects of the language pages):
//   - the #350 rewrite of a chain's last step (… ≈ 193 (procurement total) → = 192.84 → 194 (procurement total: Σ …), so that the
//     chain ends at the Total Cohort card) found that step by its English label: on a language page it never matched, and the Active
//     formula of 7 of 18 checked designs ended one step short of the card. The label is now written by _i18n_chainEnd(k) at its nine
//     writers, and the rewrite builds its pattern from the same helper, so it finds the label in any language;
//   - the second "procurement total" step of an Autonomous prognostic chain with two or more strata (#391 and RES-11 c) was skipped by
//     an English search: on a language page the step was printed twice. A flag of the calculation now records the first step;
//   - the rewritten step's row words ("over the 2 classes, each class's collection") are whole phrases per row kind.
// Exact anchors, each counted; the marker scope-fix:formula-words makes a second run a no-op; every inline script compiles; the static
// DOM-keyword count of compute_n_kernel is unchanged; atomic write.
import fs from 'node:fs'; import vm from 'node:vm';
const die = (m) => { console.error('patch-767-formula-words: ' + m); process.exit(1); };
const args = process.argv.slice(2), CHECK = args.includes('--check');
const ti = args.indexOf('--ticket'), TICKET = ti >= 0 ? String(args[ti + 1] || '').replace(/\D/g, '') : '';
const files = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1)), [inp, outp] = files;
if (!inp || (!outp && !CHECK)) die('usage: node patch-767-formula-words.mjs <in.html> <out.html> [--check] [--ticket N]');
const REF = TICKET ? ' (#' + TICKET + ')' : '';
const MARK = '/*! scope-fix:formula-words' + REF + ' */';
let s = fs.readFileSync(inp, 'utf8');
if (s.includes('scope-fix:formula-words')) { console.log('the input already carries scope-fix:formula-words: no change'); process.exit(0); }
if (!s.includes('scope-fix:joiners') && !s.includes('function _i18n_floorRowWord(w) {')) die('the input lacks the joiners fix (scope-fix:joiners), which this patch follows');
if (!s.includes('scope-fix:count-words')) die('the input lacks #778 (scope-fix:count-words, pre-i18n-fixes/fix-count-words.mjs), which this patch follows: apply it first');

const FLOOR_ROW = "function _i18n_floorRowWord(w) { return ({ 'class': 'class', 'label': 'label', 'ordinal-level': 'ordinal-level', 'segment': 'segment', 'stratum': 'stratum' })[w] || w; }   // the row word of the floor-field labels (the key stays the code)";
const HELPERS = `
${MARK}
// #767${REF}: the label after the last "≈ ⌈n⌉" of a chain that ends at the Total Cohort card. Its writers and the rewrite of #350 that
// finds it both call this helper, so a language build translates the label once (scripts-v2 CONTEXT_TEXTS) and the rewrite still finds
// it. On the English page it returns exactly the text the code wrote before. Pure (no DOM): the kernel's Web Worker runs the same script.
function _i18n_chainEnd(k) {
  if (k === 'procurement') return ' (procurement total)';
  if (k === 'card') return ' (matches Total Cohort card)';
  return ' (the exact total behind the Total Cohort card, which marks with ≈ any rounding of each class up to a whole case)';
}
// #767: the words of a formula written inside a whole <math> of a text (the language build keeps such a formula as one piece): passed
// through this helper they are a text of their own that the build translates. Returns its argument.
function _i18n_ft(t) { return t; }`;

// [site, old, new, count]; each old text must occur exactly count times
const EDITS = [
  ['helpers after _i18n_floorRowWord', FLOOR_ROW, FLOOR_ROW + HELPERS, 1],
  // Part 1: number words
  ['_v9336_apNumWord: the numeral on a language page', "function _v9336_apNumWord(k) { return ['no', ",
    "function _v9336_apNumWord(k) { if (_I18N_PLURALS && _I18N_PLURALS.lang) return String(k); return ['no', ", 1],   // #767: a language page prints the numeral, inside a plural phrase
  // Part 2: words inside MathML that code reads back
  ['_v9335_mathRow: a closing note in full-width parentheses too', "const m = note ? null : /<mtext>((?:&#160;|\\s)*\\([^<]*\\))<\\/mtext>\\s*$/.exec(r);",
    "const m = note ? null : /<mtext>((?:&#160;|\\s)*[(\\uFF08][^<]*[)\\uFF09])<\\/mtext>\\s*$/.exec(r);   // #767: a translated note may use full-width parentheses", 1],
  ['prognostic with-values row: no guard by its own English words', " && result.formulaMMLWithValues.indexOf('stratum\\'s collection rounded up') < 0) {",
    ") {   // #767: the block is this row's only writer and runs once per calculation (a guard by the row's English words failed on a translated page)", 1],
  ['the per-row note of the #350 with-values row: a whole phrase per row kind', '<mtext>&#160;(each ${_row350} rounded up to a whole case)</mtext>',
    "<mtext>&#160;${_row350 === 'label' ? '(each label rounded up to a whole case)' : '(each class rounded up to a whole case)'}</mtext>", 1],
  ['the per-row note of the metric with-values row: a whole phrase per row kind', '<mtext>&#160;(each ${_row350} rounded up to a whole case, as on the Total Cohort card)</mtext>',
    "<mtext>&#160;${_row350 === 'label' ? '(each label rounded up to a whole case, as on the Total Cohort card)' : '(each class rounded up to a whole case, as on the Total Cohort card)'}</mtext>", 1],
  ['selective prediction, the covered-case formula: its note as a text of its own', "<mtext>(the number of covered cases m is random)</mtext>",
    "<mtext>${_i18n_ft('(the number of covered cases m is random)')}</mtext>", 1],
  ['selective prediction, the share formula: its note as a text of its own', "<mtext> = the row\u0027s share of the cohort)</mtext>",
    "<mtext>${_i18n_ft(' = the row\\u0027s share of the cohort)')}</mtext>", 1],
  // Part 3: the Active formula's words that code reads back
  ['chain end (Se/Sp chains): the label by _i18n_chainEnd', '≈ ${Math.ceil(projNCohortSL_v807).toLocaleString(SCOPE_NUM_LOCALE)} (procurement total)`',
    "≈ ${Math.ceil(projNCohortSL_v807).toLocaleString(SCOPE_NUM_LOCALE)}${_i18n_chainEnd('procurement')}`", 2],
  ['chain end (Se/Sp chain, CAP): the label by _i18n_chainEnd', '≈ ${Math.ceil(projNCohortSL_v807_cap).toLocaleString(SCOPE_NUM_LOCALE)} (procurement total)`',
    "≈ ${Math.ceil(projNCohortSL_v807_cap).toLocaleString(SCOPE_NUM_LOCALE)}${_i18n_chainEnd('procurement')}`", 1],
  ['chain end (ordinal and multi-class steps): the label by _i18n_chainEnd', '${_v9026_step3Vals} (matches Total Cohort card)`', "${_v9026_step3Vals}${_i18n_chainEnd('card')}`", 1],
  ['chain end (metric chains): the label by _i18n_chainEnd', '≈ ${_ceilLocale(result.nTotal)} (matches Total Cohort card)', "≈ ${_ceilLocale(result.nTotal)}${_i18n_chainEnd('card')}", 4],
  ['chain end (reference-error chain): the label by _i18n_chainEnd', '≈ ${_cl9302(result.nTotal)} (the exact total behind the Total Cohort card, which marks with ≈ any rounding of each class up to a whole case)`',
    "≈ ${_cl9302(result.nTotal)}${_i18n_chainEnd('exact')}`", 1],
  ['the #350 rewrite finds the label by _i18n_chainEnd', "const _m350 = result.formula.match(/≈ ([\\d\\u0660-\\u0669\\u06F0-\\u06F9\\u09E6-\\u09EF,.\\u00A0\\u202F\\u2009'\\u066C]+) \\((?:procurement total|matches Total Cohort card|the exact total behind the Total Cohort card, which marks with ≈ any rounding of each (?:class|label) up to a whole case)\\)/);",
    "const _m350 = result.formula.match(new RegExp(/≈ ([\\d\\u0660-\\u0669\\u06F0-\\u06F9\\u09E6-\\u09EF,.\\u00A0\\u202F\\u2009'\\u066C]+)/.source + '(?:' + ['procurement', 'card', 'exact'].map((k) => _i18n_chainEnd(k).replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')).join('|') + ')'));   // #767: the label as its writer printed it, in any language", 1],
  ['the row words of the #350 step: only the singular is still read', "const _row350 = (outcome === 'multi') ? 'label' : 'class', _rows350 = (outcome === 'multi') ? 'labels' : 'classes';",
    "const _row350 = (outcome === 'multi') ? 'label' : 'class';   // #767: a code; the phrases below are whole per row kind", 1],
  ['the #350 rewritten step: whole phrases per row kind', "if (_m350) result.formula = result.formula.slice(0, _m350.index) + `= ${result.nTotal.toFixed(2)} → ${sumCeil.toLocaleString(SCOPE_NUM_LOCALE)} (procurement total: Σ ⌈n_total × share⌉ over the ${_K350} ${_rows350}, each ${_row350}'s collection rounded up to a whole case, as on the Total Cohort card)` + result.formula.slice(_m350.index + _m350[0].length);",
    "if (_m350) result.formula = result.formula.slice(0, _m350.index) + (_row350 === 'label'\n            ? `= ${result.nTotal.toFixed(2)} → ${sumCeil.toLocaleString(SCOPE_NUM_LOCALE)} (procurement total: Σ ⌈n_total × share⌉ over the ${_K350} labels, each label's collection rounded up to a whole case, as on the Total Cohort card)`\n            : `= ${result.nTotal.toFixed(2)} → ${sumCeil.toLocaleString(SCOPE_NUM_LOCALE)} (procurement total: Σ ⌈n_total × share⌉ over the ${_K350} classes, each class's collection rounded up to a whole case, as on the Total Cohort card)`) + result.formula.slice(_m350.index + _m350[0].length);   // #767: whole phrases per row kind", 1],
  ['the prognostic procurement step: a flag records the first one', "    // v93.23 (#391): an Autonomous prognostic chain with two or more strata ends at the Total Cohort card too: the card sums each stratum's",
    "    let _procTotal767 = false;   // #767: set when the #391 step below prints the prognostic procurement total (its English words are no key on a translated page)\n    // v93.23 (#391): an Autonomous prognostic chain with two or more strata ends at the Total Cohort card too: the card sums each stratum's", 1],
  ['the prognostic procurement step (#391): set the flag', "result.formula = result.formula.replace(/\\.\\s*$/, '') + `; procurement total: Σ ⌈N × stratum share⌉ over the ${_tg9323.length} strata = ",
    "_procTotal767 = true; result.formula = result.formula.replace(/\\.\\s*$/, '') + `; procurement total: Σ ⌈N × stratum share⌉ over the ${_tg9323.length} strata = ", 1],
  ['the prognostic procurement step (RES-11 c): skipped after #391 by the flag', "          if (typeof result.formula === 'string' && result.formula.indexOf('procurement total: Σ') < 0) {",
    "          if (typeof result.formula === 'string' && result.formula.indexOf('procurement total: Σ') < 0 && !_procTotal767) {", 1],
];
let out = s; const report = [];
for (const [site, old, next, count] of EDITS) {
  const c = out.split(old).length - 1;
  if (c !== count) die(`${site}: anchor found ${c} time(s), expected ${count}`);
  out = out.split(old).join(next); report.push(site);
}
// every inline script compiles; the kernel's static DOM keywords are unchanged; the new flag sits inside compute_n_kernel
const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0;
while ((m = re.exec(out))) { if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1] || '')) continue; n++; try { new vm.Script(m[2]); } catch (e) { die('a script does not compile: ' + e.message); } }
const kspan = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); return t.slice(i, j); };
const kdom = (t) => { const k = kspan(t); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
if (kdom(s) !== kdom(out)) die('compute_n_kernel static DOM count changed: ' + kdom(s) + ' -> ' + kdom(out));
const ks = kspan(out); if (ks.split('_procTotal767').length - 1 !== 3) die('the flag _procTotal767 is not inside compute_n_kernel (expected its declaration, setter and test there)');
// the helpers run as the page runs them: the English path of each phrase is the text the code wrote before
const ctx = {}; vm.createContext(ctx);
const plDef = out.slice(out.indexOf('var _I18N_PLURALS = null;'), out.indexOf('/*! scope-fix:joiners'));
vm.runInContext(plDef + '\n' + HELPERS.replace(MARK, '') + '\n' + out.slice(out.indexOf('function _v9336_apNumWord(k)'), out.indexOf('\n', out.indexOf('function _v9336_apNumWord(k)'))), ctx);
const t = (x, want) => { if (x !== want) die('self-test: ' + JSON.stringify(x) + ' is not ' + JSON.stringify(want)); };
t(vm.runInContext("_i18n_pl(7, 7 === 1, [_v9336_apNumWord(7)], '{0} bilogistic score shape', '{0} bilogistic score shapes')", ctx), 'seven bilogistic score shapes');
t(vm.runInContext("_i18n_pl(1, 1 === 1, [_v9336_apNumWord(1)], '{0} bilogistic score shape', '{0} bilogistic score shapes')", ctx), 'one bilogistic score shape');
t(vm.runInContext("_i18n_chainEnd('procurement') + '|' + _i18n_chainEnd('card')", ctx), ' (procurement total)| (matches Total Cohort card)');
vm.runInContext("_I18N_PLURALS = { lang: 'es', forms: {} }", ctx);
t(vm.runInContext("_i18n_pl(7, 7 === 1, [_v9336_apNumWord(7)], '{0} bilogistic score shape', '{0} bilogistic score shapes')", ctx), '7 bilogistic score shapes');
console.log(JSON.stringify({ edits: report.length, replacements: EDITS.reduce((a, e) => a + e[3], 0), scripts: n, kernelDom: kdom(out), bytes: [s.length, out.length] }));
if (CHECK) { console.log('check only: nothing written'); process.exit(0); }
fs.writeFileSync(outp + '.tmp-' + process.pid, out); fs.renameSync(outp + '.tmp-' + process.pid, outp); console.log('written ' + outp);

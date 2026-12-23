#!/usr/bin/env node
// English joiners written by code between program values (" and ", " to ", " per ", " in ", " of ", " at ", " with "): each becomes a
// whole phrase that a language build translates, or, for a list, the page language's own conjunction. English stays byte-identical.
// For the 93.39 re-release before languages (pre-i18n-fixes bundle, fix id "joiners", after "readiness" and "ci-ratio").
//
//   node patch-joiners.mjs <in.html> <out.html> [--check] [--ticket N]
//
// Applies to the bundle output (readiness, ci-ratio and the other fixes) with or without the #763 source steps (methods, shortage, rows,
// feasibility, preset); it touches none of their anchors. It adds, after the #752 plural helpers (_i18n_pl1), one block of pure helpers:
//   _i18n_andList(a)        a list joined by "and"; on the English page exactly a.slice(0, -1).join(', ') + ' and ' + last, on a language
//                           page Intl.ListFormat in the page language (_I18N_PLURALS.lang, the locale of the plural helpers)
//   _i18n_range(a, b)       "⟦0⟧ to ⟦1⟧"          _i18n_rangeAny(lo, hi)   the same, a missing bound written "any"
//   _i18n_atN(v, n)         "⟦0⟧ at ⟦1⟧" (a value at a count)            _i18n_powerAt(p, n)   "power ⟦0⟧ at n = ⟦1⟧"
//   _i18n_perUnit(x)        " per ⟦0⟧"            _i18n_inRow(t)   " in ⟦0⟧"            _i18n_floorOf(n)   " of ⟦0⟧"
//   _i18n_assurance(a)      "assurance ⟦0⟧"       _i18n_mccNullTables(tbl, eq)   the words of the MCC / F1 two-variance formula note
//   _i18n_floorRowWord(w)   the row word of the four floor-field labels (class, label, ordinal-level, segment, stratum)
// and rewrites 30 sites to call them (the 16 that remained after Astra's chain, 11 more inside placeholder expressions, and 3 MathML
// notes found in the rendered Spanish page); the four
// floor-field labels become whole phrases chosen by field id (window._v9156_getFloorLabel(baseLabel, grpId); its regular expressions
// matched only the English labels, so a translated page kept "per class" for every outcome and unit).
// Exact anchors, each counted; the marker scope-fix:joiners makes a second run a no-op; every inline script compiles; the static
// DOM-keyword count of compute_n_kernel is unchanged; atomic write. The phrases are scripts-v2 CONTEXT_TEXTS entries keyed by the
// helper's name (pipeline.diff of this work); their translations are the TM additions.
import fs from 'node:fs'; import vm from 'node:vm';
const die = (m) => { console.error('patch-joiners: ' + m); process.exit(1); };
const args = process.argv.slice(2), CHECK = args.includes('--check');
const ti = args.indexOf('--ticket'), TICKET = ti >= 0 ? String(args[ti + 1] || '').replace(/\D/g, '') : '';
const files = args.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1)), [inp, outp] = files;
if (!inp || (!outp && !CHECK)) die('usage: node patch-joiners.mjs <in.html> <out.html> [--check] [--ticket N]');
const REF = TICKET ? ' (#' + TICKET + ')' : '';
const MARK = '/*! scope-fix:joiners' + REF + ' */';
let s = fs.readFileSync(inp, 'utf8');
if (s.includes('scope-fix:joiners')) { console.log('the input already carries scope-fix:joiners: no change'); process.exit(0); }

const HELPERS = `
${MARK}
// English joiners written by code between program values${REF}, as whole phrases a language build translates (scripts-v2 CONTEXT_TEXTS,
// keyed by each helper's name). On the English page every helper returns exactly the text the code wrote before. A list takes the page
// language's own conjunction (Intl.ListFormat in the language of _I18N_PLURALS, which every language build sets). Pure (no DOM): the
// kernel's Web Worker runs the same script.
var _I18N_LIST_FORMAT = {};
function _i18n_andList(a) {
  var L = _I18N_PLURALS && _I18N_PLURALS.lang;
  if (L) { try { var f = _I18N_LIST_FORMAT[L] || (_I18N_LIST_FORMAT[L] = new Intl.ListFormat(L, { type: 'conjunction' })); return f.format(a.map(String)); } catch (e) { } }
  return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}
function _i18n_range(a, b) { return \`\${a} to \${b}\`; }   // a range of values ("0.5 to 2")
function _i18n_rangeAny(lo, hi) { return _i18n_range(lo == null ? 'any' : lo, hi == null ? 'any' : hi); }   // a field's supported range; a missing bound is "any"
function _i18n_atN(v, n) { return \`\${v} at \${n}\`; }   // a value at a count ("assurance 0.812; 0.794 at 45": the count one below the solution)
function _i18n_powerAt(p, n) { return \`power \${p} at n = \${n}\`; }
function _i18n_perUnit(x) { return \` per \${x}\`; }   // " per class"
function _i18n_inRow(t) { return \` in \${t}\`; }   // " in Class A": the row a value belongs to
function _i18n_floorOf(n) { return \` of \${n}\`; }   // "the total-cohort floor of 60 evaluable cases"
function _i18n_assurance(a) { return \`assurance \${a}\`; }   // a formula note: the assurance a count achieves
function _i18n_mccNullTables(tbl, eq) { return \`V₀ at the restricted null table \${tbl} with \${eq}, V₁ at the anticipated table\`; }
function _i18n_floorRowWord(w) { return ({ 'class': 'class', 'label': 'label', 'ordinal-level': 'ordinal-level', 'segment': 'segment', 'stratum': 'stratum' })[w] || w; }   // the row word of the floor-field labels (the key stays the code)`;

const FLOOR_OLD = `      return baseLabel
        .replace(/diagnostic units/g, _plural)
        .replace(/ per class$/, ' per ' + _classWord)
        .replace(/ per class /g, ' per ' + _classWord + ' ');`;
const FLOOR_NEW = `      // the four floor fields' labels as whole phrases chosen by field id${REF}: a language build translates them, while the regular
      // expressions below match only the English labels; the row word comes from its display table
      const _cw = _i18n_floorRowWord(_classWord);
      if (grpId === 'grp_diagnosticUnitsFloor') return \`Minimum \${_plural} per \${_cw}\`;
      if (grpId === 'grp_positiveDiagnosticUnitFloor') return \`Minimum positive \${_plural} per \${_cw}\`;
      if (grpId === 'grp_negativeDiagnosticUnitFloor') return \`Minimum negative \${_plural} per \${_cw}\`;
      if (grpId === 'grp_diagnosticUnitsTotalCohortFloor') return \`Minimum \${_plural} in total cohort\`;
` + FLOOR_OLD.replace("' per ' + _classWord)", '_i18n_perUnit(_classWord))').replace("' per ' + _classWord + ' ')", "_i18n_perUnit(_classWord) + ' ')");

// [site, old, new, count]; each old text must occur exactly count times (the new text not at all)
const EDITS = [
  ['helpers after _i18n_pl1', 'function _i18n_pl1(n, isOne, vals, one, other, key) { return _i18n_pl(n, isOne, vals, one, other, key); }',
    'function _i18n_pl1(n, isOne, vals, one, other, key) { return _i18n_pl(n, isOne, vals, one, other, key); }' + HELPERS, 1],
  // lists ("and")
  ['_v9335_nameList', "function _v9335_nameList(a) { return (a.length <= 1) ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }",
    "function _v9335_nameList(a) { return (a.length <= 1) ? (a[0] || '') : _i18n_andList(a); }", 1],
  ['sdT (AUPRC critical-value spreads)', "const sdT = ((a) => (a.length > 1) ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''))(r.refSd || [])",
    "const sdT = ((a) => (a.length > 1) ? _i18n_andList(a) : a.join(''))(r.refSd || [])", 1],
  ['_v9336_apListTxt', "function _v9336_apListTxt(a) { a = Array.isArray(a) ? a : []; return (a.length > 1) ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''); }",
    "function _v9336_apListTxt(a) { a = Array.isArray(a) ? a : []; return (a.length > 1) ? _i18n_andList(a) : a.join(''); }", 1],
  ['shp665 (score shapes, in a placeholder)', "the positive scores ${((a) => (a.length > 1) ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''))((rec && rec.refSd) || [])}",
    "the positive scores ${((a) => (a.length > 1) ? _i18n_andList(a) : a.join(''))((rec && rec.refSd) || [])}", 1],
  ['_v9231_trainMods', "  return m.length>1?(m.slice(0,-1).join(', ')+' and '+m[m.length-1]):m[0];", '  return m.length>1?_i18n_andList(m):m[0];', 1],
  ['_list9303', "const _list9303=(a)=>(a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]);", 'const _list9303=(a)=>(a.length>1?_i18n_andList(a):a[0]);', 1],
  ['nameList (§06 ties)', "const nameList = names ? (names.length === 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]) : null;",
    'const nameList = names ? _i18n_andList(names) : null;', 1],
  ['training slider (drawn inputs, in a placeholder)', "(function (L) { return (L.length > 1) ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]; })",
    '(function (L) { return (L.length > 1) ? _i18n_andList(L) : L[0]; })', 1],
  // ranges ("to")
  ['rng (reference-error rates)', "f(Math.min.apply(null, a), 3) + ' to ' + f(Math.max.apply(null, a), 3);", '_i18n_range(f(Math.min.apply(null, a), 3), f(Math.max.apply(null, a), 3));', 1],
  ['_v9336_apRangeTxt', "function _v9336_apRangeTxt(sh) { const s = _v9336_apShape(sh); return s[0] + ' to ' + s[1]; }",
    'function _v9336_apRangeTxt(sh) { const s = _v9336_apShape(sh); return _i18n_range(s[0], s[1]); }', 1],
  ['tail9335 (score spreads, in a placeholder)', "(rs680.length ? rs680[0] + ' to ' + rs680[rs680.length - 1] : '0.5 to 1')", '(rs680.length ? _i18n_range(rs680[0], rs680[rs680.length - 1]) : _i18n_range(0.5, 1))', 1],
  ['natCap530 (score spreads, in a placeholder)', "(rs680.length ? rs680[0] + ' to ' + rs680[rs680.length - 1] : '0.5 to 2')", '(rs680.length ? _i18n_range(rs680[0], rs680[rs680.length - 1]) : _i18n_range(0.5, 2))', 1],
  ['rangeTxt (input-domain message)', "const rangeTxt = (isFinite(d.min) || isFinite(d.max)) ? ((isFinite(d.min) ? d.min : 'any') + ' to ' + (isFinite(d.max) ? d.max : 'any')) : 'see the field';",
    "const rangeTxt = (isFinite(d.min) || isFinite(d.max)) ? _i18n_rangeAny(isFinite(d.min) ? d.min : null, isFinite(d.max) ? d.max : null) : 'see the field';", 1],
  ['rng (methods, reference-error rates)', "rng=(a)=>(Math.min.apply(null,a)===Math.max.apply(null,a))?f(a[0],3):(f(Math.min.apply(null,a),3)+' to '+f(Math.max.apply(null,a),3));",
    'rng=(a)=>(Math.min.apply(null,a)===Math.max.apply(null,a))?f(a[0],3):_i18n_range(f(Math.min.apply(null,a),3),f(Math.max.apply(null,a),3));', 1],
  // "per", "in", "of"
  ['floor-field labels (kernel helper)', FLOOR_OLD, FLOOR_NEW, 1],
  ['floor-field label signature', 'window._v9156_getFloorLabel = function(baseLabel) {', 'window._v9156_getFloorLabel = function(baseLabel, grpId) {', 1],
  ['floor-field label caller', ': window._v9156_getFloorLabel(_baseLabel));', ': window._v9156_getFloorLabel(_baseLabel, _grpId));', 1],
  ['reader-study minimum (methods)', "cases'+(_unit?(' per '+_unit):' in total')+' was applied", "cases'+(_unit?_i18n_perUnit(_unit):' in total')+' was applied", 1],
  ['training slider (row noun, in a placeholder)', "${_useShared9318 ? ' in the set' : ' per ' + _v9302_rowNoun(last.outcome)}", "${_useShared9318 ? ' in the set' : _i18n_perUnit(_v9302_rowNoun(last.outcome))}", 1],
  ['_at (§06 impact sentence)', "const _at = (_b && _b.titleDisplay && !_pooled9304 && !isCorr) ? ' in ' + _b.titleDisplay : '';",
    "const _at = (_b && _b.titleDisplay && !_pooled9304 && !isCorr) ? _i18n_inRow(_b.titleDisplay) : '';", 1],
  ['minimum-cohort floor (formula, in a placeholder)', "the total-cohort floor${_F23 > 0 ? ' of ' + _F23 : ''} evaluable cases", "the total-cohort floor${_F23 > 0 ? _i18n_floorOf(_F23) : ''} evaluable cases", 1],
  // formula text ("at", "with")
  ['interval-width assurance n_TP (formula, in a placeholder)', '`; ${result._v9321_widthAssur.assurancePrev.toFixed(3)} at ${Math.ceil(result._v9321_widthAssur.n) - 1}`',
    '`; ${_i18n_atN(result._v9321_widthAssur.assurancePrev.toFixed(3), Math.ceil(result._v9321_widthAssur.n) - 1)}`', 1],
  ['interval-width assurance C_A (formula, in a placeholder)', '`; ${result._v9321_widthAssur.assurancePrev.toFixed(3)} at ${Math.ceil(result._v9321_widthAssur.n - 1e-9) - 1}`',
    '`; ${_i18n_atN(result._v9321_widthAssur.assurancePrev.toFixed(3), Math.ceil(result._v9321_widthAssur.n - 1e-9) - 1)}`', 1],
  ['_tx and _rowV (assurance one count below)', "'; ' + _wa.assurancePrev.toFixed(3) + ' at ' + (_nA - 1)", "'; ' + _i18n_atN(_wa.assurancePrev.toFixed(3), _nA - 1)", 2],
  ['_rowV (MathML note)', "<mtext>&#160;(assurance ' + _wa.assurance.toFixed(3) + '&#160;≥&#160;'", "<mtext>&#160;(' + _i18n_assurance(_wa.assurance.toFixed(3)) + '&#160;≥&#160;'", 1],
  ['TOST power one count below (formula, in a placeholder)', '` (${_tost320.powerPrev.toFixed(4)} at ${_tost320.n - 1})`', '` (${_i18n_atN(_tost320.powerPrev.toFixed(4), _tost320.n - 1)})`', 1],
  ['_pw318 (binned limits of agreement)', "const _pw318 = _lu318 ? ` power ${_lu318.power.toFixed(4)} at n = ${_lu318.n}${isFinite(_lu318.powerPrev) ? ` (${_lu318.powerPrev.toFixed(4)} at ${_lu318.n - 1})` : ''}` : '';",
    "const _pw318 = _lu318 ? ` ${_i18n_powerAt(_lu318.power.toFixed(4), _lu318.n)}${isFinite(_lu318.powerPrev) ? ` (${_i18n_atN(_lu318.powerPrev.toFixed(4), _lu318.n - 1)})` : ''}` : '';", 1],
  ['binned limits of agreement (MathML note, power one count below)', '<mtext>&#160;(${_tost320.powerPrev.toFixed(4)} at n = ${_tost320.n - 1})</mtext>',
    "<mtext>&#160;(${_i18n_atN(_tost320.powerPrev.toFixed(4), 'n = ' + (_tost320.n - 1))})</mtext>", 1],
  ['binned limits of agreement, Lu (MathML notes, power one count below)', '<mtext>&#160;(${_L.powerPrev.toFixed(4)} at n = ${_L.n - 1})</mtext>',
    "<mtext>&#160;(${_i18n_atN(_L.powerPrev.toFixed(4), 'n = ' + (_L.n - 1))})</mtext>", 2],
  ['_v9315_metMML (MathML note)', "<mtext>&#160;(V₀ at the restricted null table ' + tbl + ' with ' + (isM ? 'MCC = MCC₀' : 'F1 = F1₀') + ', V₁ at the anticipated table)</mtext>",
    "<mtext>&#160;(' + _i18n_mccNullTables(tbl, isM ? 'MCC = MCC₀' : 'F1 = F1₀') + ')</mtext>", 1],
];
let out = s; const report = [];
for (const [site, old, next, count] of EDITS) {
  const c = out.split(old).length - 1;
  if (c !== count) die(`${site}: anchor found ${c} time(s), expected ${count}`);
  out = out.split(old).join(next); report.push(site);
}
// every inline script compiles; the kernel's static DOM keywords are unchanged
const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0;
while ((m = re.exec(out))) { if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1] || '')) continue; n++; try { new vm.Script(m[2]); } catch (e) { die('a script does not compile: ' + e.message); } }
const kdom = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i), k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
if (kdom(s) !== kdom(out)) die('compute_n_kernel static DOM count changed: ' + kdom(s) + ' -> ' + kdom(out));
console.log(JSON.stringify({ edits: report.length, sites: EDITS.reduce((a, e) => a + e[3], 0) - 1, scripts: n, kernelDom: kdom(out), bytes: [s.length, out.length] }));
if (CHECK) { console.log('check only: nothing written'); process.exit(0); }
fs.writeFileSync(outp + '.tmp-' + process.pid, out); fs.renameSync(outp + '.tmp-' + process.pid, outp); console.log('written ' + outp);

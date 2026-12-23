// Unit tests of the pure parts of the number-format runtime (no browser): the parser, the formatter, the text conversion of the native
// mode and the reader canonicalization, in every mode. node tests/unit-pure.cjs  (exit 1 on any failure)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RT = fs.readFileSync(path.join(__dirname, '..', 'files', 'number-format-runtime.js'), 'utf8');
function ctxFor(cfg) {
  const code = RT.replace("var SCOPE_NUM_FORMAT = { mode: 'en' };", 'var SCOPE_NUM_FORMAT = ' + JSON.stringify(cfg) + ';');
  const c = { console };
  vm.createContext(c); vm.runInContext('var SCOPE_NUM_LOCALE = "en-US"; var SCOPE_FIELD_DOMAINS = { N: { kind: "count" } };' + code + ';this.R={P:_scopeNumParse,O:_scopeNumOut,L:_scopeNumLocalizeText,C:_scopeNumCanon,S:_scopeNumShow,H:_scopeNumHuman,A:_scopeNumAmbiguous,NF:_SCOPE_NF,TLS:function(n,o){return n.toLocaleString(SCOPE_NUM_LOCALE,o);},TLS2:function(n,l){return n.toLocaleString(l);}};', c);
  return c.R;
}
let pass = 0, fail = 0; const fails = [];
const eq = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; fails.push(name + ': got ' + g + ' want ' + w); } };
const EN = ctxFor({ mode: 'en' }), PS = ctxFor({ mode: 'point-space', locale: 'fr-FR' }), FR = ctxFor({ mode: 'native', locale: 'fr-FR' }), IT = ctxFor({ mode: 'native', locale: 'it-IT' });
const N = '\u202F';
// --- English: nothing changes
eq('en out', EN.O('1,775.5'), '1,775.5'); eq('en canon', EN.C('1 775'), '1 775'); eq('en localize', EN.L('0.95 and 1,775'), '0.95 and 1,775');
eq('en toLocaleString', EN.TLS(1775), '1,775'); eq('en ambiguous', EN.A('DEFF', '1,775', 1, 5), null); eq('en input', EN.NF.input, 'none');
// --- point-space formatting
eq('ps toLocaleString', PS.TLS(1775), '1' + N + '775'); eq('ps big', PS.TLS(-1234567.891), '-1' + N + '234' + N + '567.891');
eq('ps decimals', PS.TLS(0.95), '0.95'); eq('ps fraction digits', PS.TLS(12345.6, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), '12' + N + '345.60');
eq('ps small', PS.TLS(999), '999'); eq('ps other locale untouched', PS.TLS2(1775, 'en-GB'), '1,775');
eq('ps canon', PS.C('Cohort: 1' + N + '775 | 2' + N + '570.5'), 'Cohort: 1,775 | 2,570.5'); eq('ps canon nbsp', PS.C('1\u00A0775'), '1,775');
eq('ps canon keeps a list', PS.C('1 2 3'), '1 2 3');
// --- native formatting (text layer conversion)
eq('fr token grouped', FR.L('Total 1,775 cases'), 'Total 1' + N + '775 cases'); eq('fr token decimal', FR.L('α = 0.05'), 'α = 0,05');
eq('fr grouped decimal', FR.L('n = 12,345.6'), 'n = 12' + N + '345,6'); eq('fr negative', FR.L('bias -0.25 and \u22121.5'), 'bias -0,25 and \u22121,5');
eq('fr range', FR.L('95% UI: 4,500 – 5,400'), '95% UI: 4' + N + '500 – 5' + N + '400'); eq('fr en-dash range', FR.L('0.80–0.95'), '0,80–0,95');
eq('fr ungrouped integer untouched', FR.L('in 2026 with 1775 cases'), 'in 2026 with 1775 cases');
eq('fr version untouched', FR.L('S.C.O.P.E. 93.39 and v93.39 and version 93.39'), 'S.C.O.P.E. 93.39 and v93.39 and version 93.39');
eq('fr doi untouched', FR.L('doi:10.1056/NEJMoa1234 and https://doi.org/10.1148/radiol.2017'), 'doi:10.1056/NEJMoa1234 and https://doi.org/10.1148/radiol.2017');
eq('fr dotted untouched', FR.L('pmvalsampsize 0.1.0 and § 5.3.4 and Section 6.3'), 'pmvalsampsize 0.1.0 and § 5.3.4 and Section 6.3');
eq('fr code untouched', FR.L('EP12 and x1.5 and 1.5x and file.v2'), 'EP12 and x1.5 and 1.5x and file.v2');
eq('fr list untouched', FR.L('classes 1,2,3'), 'classes 1,2,3'); eq('fr exponent', FR.L('p = 1.5e-7'), 'p = 1,5e-7');
eq('fr sentence end', FR.L('is 0.95. Next'), 'is 0,95. Next'); eq('fr comma list', FR.L('0.95, 0.80'), '0,95, 0,80');
eq('fr parens', FR.L('(0.95)'), '(0,95)'); eq('fr percent', FR.L('12.5%'), '12,5%'); eq('fr z', FR.L('z = 1.960'), 'z = 1,960');
eq('fr R language untouched, a symbol r converted', FR.L('R 4.4 and (plan Δr 0.0500)'), 'R 4.4 and (plan Δr 0,0500)');
eq('fr hyphen range', FR.L('Validation: positive, 0.05-0.50.'), 'Validation: positive, 0,05-0,50.');
eq('fr license and codes untouched', FR.L('AGPL-3.0 and EP12-A3 and ISO 80000-1'), 'AGPL-3.0 and EP12-A3 and ISO 80000-1');
eq('fr section words', FR.L('Section 6.3, section 5.5, §5.6, Tableau 2.1, Python 3.10'), 'Section 6.3, section 5.5, §5.6, Tableau 2.1, Python 3.10');
eq('it grouped min grouping', IT.L('Total 1,775 and 10,000 and 1,234,567.5'), 'Total 1775 and 10.000 and 1.234.567,5');
eq('it elision', IT.L("dall'89.5% al 96.8% e dell'82.5%"), "dall'89,5% al 96,8% e dell'82,5%"); eq('fr elision', FR.L("l'1.5 et d'0.25"), "l'1,5 et d'0,25");
eq('it decimal', IT.L('α = 0.05; z = 2.576'), 'α = 0,05; z = 2,576');
eq('fr canon is the identity (the layer gives the code English text)', FR.C('1,674 and 0.95'), '1,674 and 0.95'); eq('it canon is the identity', IT.C('1,674'), '1,674');
eq('fr show', FR.S('0.95'), '0,95'); eq('ps show', PS.S('0.95'), '0.95'); eq('fr show exp', FR.S('1e-7'), '1e-7');
eq('fr human', FR.H('1775'), '1' + N + '775'); eq('it human', IT.H('1775'), '1775'); eq('it human 10000', IT.H('10000'), '10.000'); eq('ps human', PS.H('1.775'), '1.775');
// --- the parser, the same rules in every configured mode
const P = (r, ctx) => { const x = PS.P(r, ctx); return x.status === 'ok' ? x.value : (x.status === 'ambiguous' ? 'AMB:' + x.readings.join('|') : x.status.toUpperCase()); };
const cases = [
  ['0,95', '0.95'], ['0.95', '0.95'], ['1 775', '1775'], ['1' + N + '775', '1775'], ['1\u00A0775', '1775'], ['1\u2009775', '1775'], ['12 345 678', '12345678'],
  ['1.775', 'AMB:1775|1.775'], ['1,775', 'AMB:1775|1.775'], ['10.000', 'AMB:10000|10.000'], ['999,999', 'AMB:999999|999.999'],
  ['0,775', '0.775'], ['0.775', '0.775'], ['1,7750', '1.7750'], ['1.7750', '1.7750'], ['1,77', '1.77'], ['1,5', '1.5'], ['1234,567', '1234.567'], ['1234.567', '1234.567'],
  ['1.234.567', '1234567'], ['1,234,567', '1234567'], ['1.234,5', '1234.5'], ['1,234.5', '1234.5'], ['1 234,5', '1234.5'], ['1 234.5', '1234.5'], ['1 234,567', '1234.567'],
  ['-0,5', '-0.5'], ['\u22120,5', '-0.5'], ['+2', '2'], ['-1 775', '-1775'], [',5', '.5'], ['.5', '.5'], ['5', '5'], ['', 'EMPTY'], ['   ', 'EMPTY'],
  ['1e-4', '1e-4'], ['1,5e-3', '1.5e-3'], ['1.5E3', '1.5E3'], ['2,000e3', '2.000e3'],
  ['1,', 'INVALID'], ['1.', 'INVALID'], ['-', 'INVALID'], ['abc', 'INVALID'], ['1,2,3', 'INVALID'], ['1.23.4', 'INVALID'], ['12 34', 'INVALID'], ['1  775', 'INVALID'],
  ['1 775 ,5', 'INVALID'], ['1,234.567,8', 'INVALID'], ['1.234 567', '1.234567'], ['1,5%', 'INVALID'], ['0x10', 'INVALID'], ['1_000', 'INVALID'], ['∞', 'INVALID'],
  ['0,123 45', '0.12345'], ['3,141 592 6', '3.1415926'], ['1,12 3', 'INVALID'], ['  0,95  ', '0.95'], ['00,5', '00.5'], ['0,000', '0.000'], ['01,775', '01.775'],
];
for (const [r, w] of cases) eq('parse ' + JSON.stringify(r), P(r), w);
// the field decides an ambiguous entry: its whole-number rule, then its range
eq('integer field', P('1.775', { integer: true }), '1775'); eq('integer field comma', P('1,775', { integer: true }), '1775');
eq('range decides decimal', P('1,775', { min: 1, max: 5 }), '1.775'); eq('range decides whole', P('1,775', { min: 100, max: 100000 }), '1775');
eq('range keeps ambiguity', P('1,775', { min: 0, max: 1000000 }), 'AMB:1775|1.775'); eq('range both out', P('1,775', { min: 2, max: 5 }), 'AMB:1775|1.775');
eq('ambiguity message parts fr', FR.A('DEFF', '1,775', 0, 1e6), ['1' + N + '775', '1,775', '1775', '1,7750']);
eq('ambiguity message parts it', IT.A('x', '1.775', 0, 1e6), ['1775', '1,775', '1775', '1,7750']);
eq('ambiguity message parts ps', PS.A('x', '1.775', 0, 1e6), ['1' + N + '775', '1.775', '1775', '1.7750']);
eq('ambiguity count field resolves', PS.A('N', '1.775', 0, 1e6), null); eq('ambiguity none', PS.A('x', '0,95', 0, 1), null);
// every canonical number the page writes reads back unchanged once shown (the field shows _scopeNumShow, the parser reads it)
for (const M of [PS, FR, IT]) for (const v of ['0.95', '1.775', '1775', '0.000001', '100000', '-2.5', '1e-7', '0', '.5', '2.0', '12.345']) {
  const shown = M.S(v), r = M.P(shown, {});
  // a shown 3-decimal value is exactly what the field remembers it wrote (the getter returns the canonical value without parsing)
  if (r.status !== 'ok') eq('round trip needs the memory ' + M.NF.mode + ' ' + v, /^-?[1-9]\d{0,2}\.\d{3}$/.test(v), true); else eq('round trip ' + M.NF.mode + ' ' + v, r.value, v);
}
console.log(JSON.stringify({ pass, fail }));
if (fail) { console.log(fails.join('\n')); process.exit(1); }

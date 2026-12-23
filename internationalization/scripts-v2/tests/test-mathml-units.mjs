// #767: node checks of lib/mathml-units.mjs (no browser): the word rule, the raw/cooked map of literals, and the builder's rendering of
// an mtext unit (in place, inside a template, across a '+' chain), each rendering evaluated against the English it replaces.
//   node tests/test-mathml-units.mjs [english.html]
//   With a page: every mtext unit of the page re-rendered with its own English must leave every inline script compiling (the
//   identity build), and the extractor's read-back hazard list must be empty.
import fs from 'node:fs';
import vm from 'node:vm';
import { mtextIsWords, decodeMap } from '../lib/mathml-units.mjs';
import { realWords, extractUnits, renderSource } from '../lib/units.mjs';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL ' + m); } };
const H = '';
// the word rule
for (const [t, want] of [['power', false], ['cohort', false], ['max', false], ['&#160;patients', true], ['(binding bin)', true], ['(binding)', true], ['start&#160;', true],
  ['at', true], ['Se:', false], ['DEFF/(1 − dropout)', false], ['min{ n : ' + H + ' , P(X ≥ c | Se) ≥ 1 − β }', false], ['Not sized: ' + H, true],
  ['(BY-FDR, Benjamini-Yekutieli 2001)', false], ['model-based false-positive rate', true], ['_final', false], ['Binomial', false], ['&#160;events/stratum', true]]) ok(mtextIsWords(t, realWords) === want, 'word rule ' + JSON.stringify(t) + ' -> ' + !want);
// raw and cooked
for (const raw of ["the row\\u0027s share", 'a\\tb', "it\\'s", 'x\\x3cy', 'plain']) { const d = decodeMap(raw); ok(d.cooked === eval("'" + raw + "'"), 'decode ' + raw); ok(d.map.length === d.cooked.length + 1 && d.map[d.cooked.length] === raw.length, 'map ' + raw); }
// rendering: a small script with the three forms, extracted, re-rendered with a pseudo translation, evaluated
const page = `<html><body><script>
var a = 2, b = 3, name = 'X';
function f1() { return '<math><mrow><mi>n</mi><mtext>&#160;(binding bin)</mtext></mrow></math>'; }
function f2() { return \`<math><mrow><mn>\${a}</mn><mtext>&#160;(Wilson half-width at n = \${a}: \${b} ≤ W)</mtext></mrow></math>\`; }
function f3() { return '<math><mrow><mtext>&#160;(assurance ' + a + '&#160;≥&#160;' + b + ' at the planned count)</mtext></mrow></math>'; }
function f4() { return '<math><mrow><msub><mi>n</mi><mtext>total</mtext></msub><mtext>cohort</mtext></mrow></math>'; }
</script></body></html>`;
const { units } = extractUnits(page);
const mt = units.filter((u) => u.kind === 'mtext');
ok(mt.length === 3, 'three mtext units (not the subscript, not the bare word): ' + mt.map((u) => u.text).join(' | '));
const tr = { '(binding bin)': '(casilla limitante)', '(Wilson half-width at n = ⟦0⟧: ⟦1⟧ ≤ W)': '(semiamplitud de Wilson con n = ⟦0⟧: ⟦1⟧ ≤ W)', '(assurance ⟦0⟧&#160;≥&#160;⟦1⟧ at the planned count)': '(garantía ⟦0⟧&#160;≥&#160;⟦1⟧ en el recuento previsto)' };
for (const u of mt) ok(tr[u.text] != null, 'known unit ' + u.text);
const out = renderSource(page, units, (u) => (u.kind === 'mtext' ? tr[u.text] : null));
const code = /<script>([\s\S]*?)<\/script>/.exec(out)[1];
const ctx = {}; vm.createContext(ctx); vm.runInContext(code, ctx);
ok(vm.runInContext('f1()', ctx) === '<math><mrow><mi>n</mi><mtext>&#160;(casilla limitante)</mtext></mrow></math>', 'in place: ' + vm.runInContext('f1()', ctx));
ok(vm.runInContext('f2()', ctx) === '<math><mrow><mn>2</mn><mtext>&#160;(semiamplitud de Wilson con n = 2: 3 ≤ W)</mtext></mrow></math>', 'template: ' + vm.runInContext('f2()', ctx));
ok(vm.runInContext('f3()', ctx) === '<math><mrow><mtext>&#160;(garantía 2&#160;≥&#160;3 en el recuento previsto)</mtext></mrow></math>', 'chain: ' + vm.runInContext('f3()', ctx));
ok(vm.runInContext('f4()', ctx) === '<math><mrow><msub><mi>n</mi><mtext>total</mtext></msub><mtext>cohort</mtext></mrow></math>', 'symbols unchanged');
// the same page with every unit "translated" to its own English gives the English results
const same = renderSource(page, units, (u) => (u.kind === 'mtext' ? u.text : null));
const c2 = {}; vm.createContext(c2); vm.runInContext(/<script>([\s\S]*?)<\/script>/.exec(same)[1], c2);
const c0 = {}; vm.createContext(c0); vm.runInContext(/<script>([\s\S]*?)<\/script>/.exec(page)[1], c0);
for (const f of ['f1', 'f2', 'f3', 'f4']) ok(vm.runInContext(f + '()', c2) === vm.runInContext(f + '()', c0), 'identity ' + f);
// a real page
if (process.argv[2]) {
  const src = fs.readFileSync(process.argv[2], 'utf8');
  const r = extractUnits(src, { withHazards: true });
  const rb = r.hazards.filter((h) => h.kind === 'formula-words-read-back' || h.kind === 'mtext-in-text-unit' || h.kind === 'mtext-crossing');
  ok(!rb.length, 'no read-back or dropped mtext hazard: ' + JSON.stringify(rb.slice(0, 3)));
  const id = renderSource(src, r.units, (u) => (u.kind === 'mtext' ? u.text : null));
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0;
  while ((m = re.exec(id))) { if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1] || '')) continue; n++; try { new vm.Script(m[2]); } catch (e) { ok(false, 'identity build script compiles: ' + e.message); } }
  ok(n > 0, 'identity build scripts ' + n);
  console.log(JSON.stringify({ page: process.argv[2].split('/').pop(), mtextUnits: r.units.filter((u) => u.kind === 'mtext').length, stats: (r.hazards.find((h) => h.kind === 'mtext-stats') || {}).stats }));
}
console.log(`${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;

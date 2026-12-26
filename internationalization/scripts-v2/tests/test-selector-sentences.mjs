// A sentence that ends in a number or a placeholder and a full stop is prose, not a CSS selector (a selector never ends in a full
// stop): the budget message "Enter a value from 1 to 1,000,000." and the Upload message "toggle ⟦0⟧ is ⟦1⟧, file says ⟦2⟧." stayed
// English on every language page. Usage: node tests/test-selector-sentences.mjs  (exit 1 on a failure)
import { extractUnits } from '../lib/units.mjs';
const page = (js) => `<!doctype html><html><body><p>Hello world text.</p><script>${js}</script></body></html>`;
const texts = (js) => extractUnits(page(js)).units.map((u) => u.text);
let fail = 0;
const check = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++; };
const prose = ['Enter a value from 1 to 1,000,000.', 'Give 1 to 9.', 'Use a value of 0.5 to 2.', 'Whole numbers only (1 to 1,000,000).', 'Give a value of 1 or more.'];
for (const t of prose) check('prose kept: ' + t, texts(`function f(){ return { status: 'invalid', reason: ${JSON.stringify(t)} }; }`).includes(t));
check('ternary branch kept', texts(`function f(n){ return n > 1 ? { status: 'ok' } : { status: 'invalid', reason: 'Enter a value from 1 to 1,000,000.' }; }`).includes('Enter a value from 1 to 1,000,000.'));
check('placeholder sentence kept', texts(`function f(id,a,b){ return { message: 'toggle ' + id + ' is ' + a + ', file says ' + b + '.' }; }`).some((t) => /file says/.test(t)));
const selectors = ['.scope-tour-btn', '#nTotal .ci-marker', 'input[name="mode"]', 'div.card > span', '.a, .b'];
for (const t of selectors) check('selector left out: ' + t, !texts(`function f(){ return document.querySelector(${JSON.stringify(t)}) || { label: ${JSON.stringify(t)} }; }`).includes(t));
console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);

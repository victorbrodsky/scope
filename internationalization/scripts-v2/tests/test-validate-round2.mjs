// Fixtures of the round-2 validator and typography changes (no model call): node tests/test-validate-round2.mjs
import { validateUnit } from '../lib/validate.mjs';
import { typography } from '../lib/typography.mjs';
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) pass++; else { fail++; console.log('FAIL', name, detail || ''); } };
const U = (text) => ({ key: 'k', kind: 'js', text });
// em-dash between CJK characters, and the horizontal bar
ok('ja em-dash rejected', validateUnit(U('The check raises an alarm when the upper confidence limit falls below the floor of the claim.'), '信頼上限が主張の下限を下回ると—チェックは警報を出します。', { lang: 'ja' }).some((e) => /em-dash/.test(e)));
ok('ja horizontal bar rejected', validateUnit(U('The check raises an alarm when the upper confidence limit falls below the floor of the claim.'), '信頼上限が主張の下限を下回ると―チェックは警報を出します。', { lang: 'ja' }).some((e) => /em-dash/.test(e)));
ok('an em-dash in the English may stay', !validateUnit(U('Prostate — Gleason grade group'), '前立腺 — グリーソン', { lang: 'ja' }).some((e) => /em-dash/.test(e)));
// a digit for an English number word
ok('2 for "two readers" accepted', validateUnit(U('range 2 – 10 (at least two readers per block)'), '範囲2 – 10（ブロックあたり2名以上の読影者）', { lang: 'ja' }).length === 0, JSON.stringify(validateUnit(U('range 2 – 10 (at least two readers per block)'), '範囲2 – 10（ブロックあたり2名以上の読影者）', { lang: 'ja' })));
ok('kanji for "two" accepted', validateUnit(U('range 2 – 10 (at least two readers per block)'), '範囲2 – 10（ブロックあたり二名以上の読影者）', { lang: 'ja' }).length === 0);
ok('an added digit without a number word rejected', validateUnit(U('the readers of each block read the cases'), '各ブロックの3名の読影者が症例を読影します', { lang: 'ja' }).some((e) => /numeric/.test(e)));
ok('a changed number rejected', validateUnit(U('1 in one group, 1 in another'), '1 en un grupo, 2 en otro', { lang: 'es' }).some((e) => /numeric|numbers/.test(e)));
ok('a lost number rejected', validateUnit(U('at least 30 positive cases'), 'al menos treinta casos positivos', { lang: 'es' }).some((e) => /numeric|numbers/.test(e)));
// French typography
const t = typography('fr', 'Remarque : voir « ceci » ; ok ? <g1>x</g1> : ⟦0⟧ ! https://a.b/c?d=1', 'x');
ok('fr narrow no-break spaces', t === 'Remarque : voir « ceci » ; ok ? <g1>x</g1> : ⟦0⟧ ! https://a.b/c?d=1', JSON.stringify(t));
ok('fr icon "!" keeps no space', typography('fr', ' ! Puissance réduite', '! Reduced power') === '! Puissance réduite');
ok('fr idempotent', typography('fr', t, 'x') === t);
ok('other languages unchanged', typography('es', 'a : b', 'x') === 'a : b');
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

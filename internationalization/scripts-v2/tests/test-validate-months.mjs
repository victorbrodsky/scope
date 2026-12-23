// lib/validate.mjs (zh NEEDS N3): a month name of the English may become its number (1 to 12), one number per month name present, as the
// number words one..twelve may; a number that is neither in the English nor a converted month or number word is still rejected.
//   node tests/test-validate-months.mjs
import assert from 'node:assert/strict';
import { validateUnit } from '../lib/validate.mjs';
const u = (text, kind = 'html') => ({ key: 'k', kind, text, codes: {} });
const ok = (unit, tr, lang) => validateUnit(unit, tr, { lang }).filter((e) => /numeric/.test(e));
let n = 0; const t = (name, f) => { f(); n++; console.log('  ✓ ' + name); };
t('zh: December 20, 2026 -> 2026年12月20日', () => assert.deepEqual(ok(u('Last updated: December 20, 2026'), '最后更新：2026年12月20日', 'zh'), []));
t('ja: December 18, 2026 -> 2026年12月18日', () => assert.deepEqual(ok(u('Last updated: December 18, 2026'), '最終更新：2026年12月18日', 'ja'), []));
t('the month word kept (2026年十二月20日) still passes', () => assert.deepEqual(ok(u('Last updated: December 20, 2026'), '最后更新：2026年十二月20日', 'zh'), []));
t('a wrong month number is rejected (11 for December)', () => assert.ok(ok(u('Last updated: December 20, 2026'), '最后更新：2026年11月20日', 'zh').length > 0));
t('a month number without a month name is rejected', () => assert.ok(ok(u('Last updated: 20, 2026'), '最后更新：2026年12月20日', 'zh').length > 0));
t('a lower-case "may" (the verb) is no month', () => assert.ok(ok(u('You may enter 20 cases'), 'Puede introducir 5 20 casos', 'es').length > 0));
t('two month names allow two numbers', () => assert.deepEqual(ok(u('From January 5 to March 7'), '从1月5日到3月7日', 'zh'), []));
t('the number words still work (two readers -> 2名)', () => assert.deepEqual(ok(u('two readers'), '読影者2名', 'ja'), []));
console.log(`\n${n} passed`);

// SCOPE i18n (#752): count plurals. The English source writes each count-dependent phrase as one call,
//   _i18n_pl(n, isOne, vals, one, other)    a phrase that shows the count ("{0} case" / "{0} cases": CLDR "one" and "other"), or
//   _i18n_pl1(n, isOne, vals, one, other)   a phrase that means "exactly one" against "more" ("that bin is" / "those bins are": ICU "=1"),
// and the extractor makes one plural unit of its two English forms. Its text is an ICU-like message, the form a translator and a
// reviewer read and return:
//   {N, plural, one {⟦0⟧ case} other {⟦0⟧ cases}}        {N, plural, =1 {that bin is} other {those bins are}}
// where ⟦k⟧ is the site's value {k}. A translation gives exactly the target language's CLDR cardinal categories (Intl.PluralRules), plus
// "=1" for an exactly-one phrase; no form holds a brace. The builder writes the forms into the page's table (_I18N_PLURALS) and the
// site's own one/other pair as the fallback.
import { LANGS } from './langs.mjs';

export const PLURAL_CALLS = new Set(['_i18n_pl', '_i18n_pl1']);
export const CATEGORY_ORDER = ['=1', 'zero', 'one', 'two', 'few', 'many', 'other'];

// the message's forms by key, or null when the text is not a well-formed plural message (a key twice, a brace inside a form, no "other")
export function parsePlural(text) {
  const m = /^\s*\{N,\s*plural,([\s\S]*)\}\s*$/.exec(String(text == null ? '' : text));
  if (!m) return null;
  const forms = {}, order = [];
  let rest = m[1];
  const re = /^\s*(=1|zero|one|two|few|many|other)\s*\{([^{}]*)\}/;
  while (rest.trim()) {
    const x = re.exec(rest);
    if (!x || Object.prototype.hasOwnProperty.call(forms, x[1])) return null;
    forms[x[1]] = x[2]; order.push(x[1]);
    rest = rest.slice(x[0].length);
  }
  return Object.prototype.hasOwnProperty.call(forms, 'other') ? { forms, order } : null;
}
export function formatPlural(forms) {
  return '{N, plural, ' + CATEGORY_ORDER.filter((k) => forms[k] != null).map((k) => k + ' {' + forms[k] + '}').join(' ') + '}';
}
export const isExactPlural = (unit) => /^\s*\{N,\s*plural,\s*=1\s*\{/.test(String(unit && unit.text || ''));
// the locale Intl.PluralRules reads for a language of the plan: its <html lang>
export const pluralLocale = (lang) => (LANGS[lang] && LANGS[lang].htmlLang) || lang || 'en';
export function categoriesFor(lang) {
  const c = new Intl.PluralRules(pluralLocale(lang)).resolvedOptions().pluralCategories;
  return CATEGORY_ORDER.filter((k) => c.includes(k));
}
// the keys a translation of this unit must give, in order
export const requiredKeys = (unit, lang) => (isExactPlural(unit) ? ['=1'] : []).concat(categoriesFor(lang));
// whole numbers 0..1999 by category, and whether a decimal (0.5, 1.5, ...) falls in it
function census(lang) {
  const pr = new Intl.PluralRules(pluralLocale(lang)), out = {};
  for (const k of categoriesFor(lang)) out[k] = { ints: [], dec: null };
  for (let i = 0; i < 2000; i++) out[pr.select(i)].ints.push(i);
  for (let i = 0; i < 200; i++) { const k = pr.select(i + 0.5); if (out[k].dec == null) out[k].dec = i + 0.5; }   // the first decimal a category holds
  for (const n of [1000000, 2000000, 1000000000]) { const k = pr.select(n); if (!out[k].ints.length) out[k].big = true; }   // es, fr, it, pt "many"
  return out;
}
// a category that holds a single whole number and no decimal (Arabic zero, one, two; Hebrew one, two): its form may name the number by
// the noun itself (Arabic "حالتان", two cases) and leave the count out
export function singleValued(lang, cat) { const c = census(lang)[cat]; return !!(c && c.ints.length === 1 && c.dec == null); }
// a category that holds a whole number below 1000 besides "one" and "other" (Russian few and many, Arabic two to many): the language
// changes a noun's form with the count, so a count printed before a noun outside a plural message needs care (translate.system.md)
export const richPlurals = (lang) => { const c = census(lang); return Object.keys(c).some((k) => k !== 'one' && k !== 'other' && c[k].ints.some((i) => i < 1000)); };
// one line per category with its first numbers, for the translator's prompt
export function categoryExamples(lang) {
  const c = census(lang), rng = (a) => { const out = []; for (let i = 0; i < a.length && out.length < 8; i++) out.push(a[i]); return out.join(', ') + (a.length > 8 ? ', …' : ''); };
  return categoriesFor(lang).map((k) => '"' + k + '": ' + (c[k].ints.length ? rng(c[k].ints) : (c[k].big ? 'round millions (1000000, 2000000)' : 'no whole number')) + (c[k].dec != null ? (c[k].ints.length ? ', and decimals such as ' : ', decimals such as ') + c[k].dec : '')).join('; ');
}

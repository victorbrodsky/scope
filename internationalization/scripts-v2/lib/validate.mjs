// SCOPE i18n prototype: mechanical checks of one translated unit against its English source.
// A translation that fails a check is never built in; it is sent back to the model with the reason (translate.mjs).

import { LANGS } from './langs.mjs';
import { parsePlural, requiredKeys, singleValued, CATEGORY_ORDER } from './plural.mjs';
const LENGTH_RANGE = { Hans: [0.15, 1.6], Hant: [0.15, 1.6], Jpan: [0.2, 1.8], Kore: [0.2, 1.8], Thai: [0.35, 2.6] };
const CODE_RE = /<\/?g\d+>|<x\d+\/>|⟦\d+⟧/g;
const RAW_TAG_RE = /<\/?([a-zA-Z][\w:-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*\/?>/g;
const TEXT_ATTR = /^(title|aria-label|placeholder|alt|data-tip|data-label|aria-valuetext|aria-roledescription)$/i;   // the same text attributes the extractor translates

const multiset = (arr) => { const m = new Map(); for (const a of arr) m.set(a, (m.get(a) || 0) + 1); return m; };
const sameMultiset = (a, b) => { const A = multiset(a), B = multiset(b); if (A.size !== B.size) return false; for (const [k, v] of A) if (B.get(k) !== v) return false; return true; };
const codesOf = (s) => s.match(CODE_RE) || [];
// a kept raw tag (one that carries a translatable attribute): its name and every non-text attribute must survive
const rawTagSig = (s) => {
  const out = []; let m; RAW_TAG_RE.lastIndex = 0;
  const t = s.replace(CODE_RE, '');
  while ((m = RAW_TAG_RE.exec(t))) {
    const attrs = []; const ar = /([^\s=>\/]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g; let a;
    while ((a = ar.exec(m[2] || ''))) if (!TEXT_ATTR.test(a[1])) attrs.push(a[1] + '=' + (a[2] || ''));
    out.push((m[0][1] === '/' ? '/' : '') + m[1].toLowerCase() + '[' + attrs.sort().join(' ') + ']');
  }
  return out;
};
// numbers written in the text (not inside codes): each must appear in the translation
const numbersOf = (s) => (s.replace(CODE_RE, ' ').replace(/<[^>]+>/g, ' ').replace(/&#?\w+;/g, ' ').match(/\d+(?:[.,]\d+)*/g) || []);
const stripForWords = (s) => String(s).replace(CODE_RE, ' ').replace(/<[^>]+>/g, ' ');
const entityOk = (s) => !/&(?!(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/i.test(s);

export function validateUnit(unit, tr, { lang } = {}) {
  const errs = [];
  if (typeof tr !== 'string' || !tr.trim()) return ['empty translation'];
  if (unit.kind === 'plural') return validatePlural(unit, tr, lang);
  if (!sameMultiset(codesOf(unit.text), codesOf(tr))) errs.push(`codes differ: source has ${codesOf(unit.text).join(' ') || 'none'}, translation has ${codesOf(tr).join(' ') || 'none'}`);
  // Exact nesting, not merely opening-before-closing for each tag (Astra). A paired code whose element has no end tag in the source
  // (HTML closes it implicitly, so the unit holds <g3> without </g3>) is exempt: it may stay open in the translation as in the source.
  const openInSource = new Set(codesOf(unit.text).filter((c) => /^<g/.test(c)).map((c) => c.slice(1, -1)).filter((g) => !codesOf(unit.text).includes('</' + g + '>')));
  const stack = [];
  for (const c of codesOf(tr)) {
    if (/^<g/.test(c)) { if (!openInSource.has(c.slice(1, -1))) stack.push(c.slice(1, -1)); }
    else if (/^<\/g/.test(c) && stack.pop() !== c.slice(2, -1)) errs.push('crossed or unbalanced inline tags');
  }
  if (stack.length) errs.push('unclosed inline tags');
  // #749: reference IDs and formula-role markers are machine metadata, not prose.
  const semanticTokens = s => String(s).match(/\uE000[pocf]:[a-z0-9-]+\uE001|\uE100ref-\d+\uE101|\uE102/g) || [];
  if (!sameMultiset(semanticTokens(unit.text), semanticTokens(tr))) errs.push('semantic reference/formula tokens changed');
  const citationShape = s => {
    let open=false;
    for(const t of semanticTokens(s)) {
      if(t.charCodeAt(0)===0xE100) {if(open)return false;open=true;}
      else if(t.charCodeAt(0)===0xE102) {if(!open)return false;open=false;}
    }
    return !open;
  };
  if(citationShape(unit.text) && !citationShape(tr)) errs.push('citation token structure changed');
  // Literals are locked until numbers become typed formatter placeholders.
  // This deliberately rejects localized literal punctuation rather than guess.
  // every number of the English the same number of times; a number the translation adds is allowed only for an English number word
  // ("two readers" may become 2名 in Japanese), one digit per word
  {
    const src = multiset(numbersOf(unit.text)), dst = multiset(numbersOf(tr));
    const W = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
    // a month name may become its number too (zh NEEDS N3: "December 20, 2026" is 2026年12月20日 in Chinese and Japanese)
    const MO = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
    const plainEn = stripForWords(unit.text);
    const allow = multiset((plainEn.toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g) || []).map((w) => String(W[w]))
      .concat((plainEn.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g) || []).map((m) => String(MO[m.toLowerCase()]))));
    let bad = false;
    for (const [n, c] of src) if ((dst.get(n) || 0) < c) bad = true;
    for (const [n, c] of dst) { const extra = c - (src.get(n) || 0); if (extra > 0 && extra > (allow.get(n) || 0)) bad = true; }
    if (bad) errs.push('numeric literal multiset changed');
  }
  if (/<\/script/i.test(tr) && !/<\/script/i.test(unit.text)) errs.push('new closing script tag');
  // every opening <gN> must precede its </gN>
  for (const c of new Set(codesOf(unit.text).filter((x) => /^<g/.test(x)))) {
    const n = c.slice(2, -1); const o = tr.indexOf('<g' + n + '>'), cl = tr.indexOf('</g' + n + '>');
    if (o >= 0 && cl >= 0 && cl < o) errs.push(`<g${n}> closes before it opens`);
  }
  if (!sameMultiset(rawTagSig(unit.text), rawTagSig(tr))) errs.push('an HTML tag or a non-text attribute changed');
  if (unit.kind !== 'js' && /<(?!\/?g\d+>|x\d+\/>)[a-zA-Z\/]/.test(tr) && !/<(?!\/?g\d+>|x\d+\/>)[a-zA-Z\/]/.test(unit.text)) errs.push('new markup introduced');
  // every number of the source, as written (0.005 stays 0.005); a decimal-comma language may write 0,005, and its grouping may differ
  const srcNums = numbersOf(unit.text), trNums = numbersOf(tr.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g, '$1'));   // 12 345,6 (fr, ru) reads as 12345,6
  const forms = (n) => { const plain = n.replace(/,/g, ''); return [n, plain, n.replace(/\./g, ','), plain.replace('.', ',')]; };
  const trSet = new Set(trNums.flatMap((n) => [n, n.replace(/[.,\s\u00a0\u202f](?=\d{3}\b)/g, '')]));
  const missing = srcNums.filter((n) => !forms(n).some((f) => trSet.has(f)));
  if (missing.length) errs.push('numbers missing or changed: ' + [...new Set(missing)].join(', '));
  if ((unit.kind === 'html' || unit.kind === 'mtext') && !entityOk(tr)) errs.push('a bare & (write &amp;)');
  // #767: a formula's words (kind mtext) keep the brackets that open and close them: the page moves a closing note "(…)" out of the
  // formula by its parentheses (full-width ones allowed, as Chinese and Japanese write them)
  if (unit.kind === 'mtext' && !unit.attr) {
    const t = unit.text.trim(), r = tr.trim(), OPEN = { '(': '(（', '[': '[［' }, CLOSE = { ')': ')）', ']': ']］' };
    if (OPEN[t[0]] && !OPEN[t[0]].includes(r[0])) errs.push('keep the opening ' + t[0] + ' of the formula text');
    if (CLOSE[t[t.length - 1]] && !CLOSE[t[t.length - 1]].includes(r[r.length - 1])) errs.push('keep the closing ' + t[t.length - 1] + ' of the formula text');
  }
  // plausible length per script (#748 lesson 3: one range rejected correct Chinese, Cantonese, Japanese and Korean): characters of the
  // translation over characters of the English, measured on the 17-text sample of measure-languages.mjs and widened by half
  const ratio = tr.length / Math.max(1, unit.text.length);
  const [lo, hi] = LENGTH_RANGE[(LANGS[lang] || {}).script] || [0.45, 2.6];
  if (unit.text.length > 40 && (ratio < lo || ratio > hi)) errs.push(`length ratio ${ratio.toFixed(2)} is implausible (expected ${lo} to ${hi})`);
  if (/^```|```$/.test(tr.trim())) errs.push('code fence in translation');
  if (/\s[—―]\s|[\p{L}\p{N}][—―]+[\p{L}\p{N}]/u.test(tr.replace(/<[^>]+>/g, '')) && !/[—―]/.test(unit.text)) errs.push('em-dash used as punctuation');
  return errs;
}

// #752: a plural message. Exactly the keys the language needs (its CLDR cardinal categories, and "=1" for an exactly-one phrase); each form
// passes the checks above against the English form it stands for: "=1" against the English "=1", every category against the English
// plural (codes, nesting, numbers, length, em-dash). The count ⟦0⟧ stays in every form that covers more than one number; a category
// that holds a single number (Arabic zero, one and two, Hebrew two) may name it by the noun and leave ⟦0⟧ out. No form may add the count
// where the English form has none (the site may pass no value for it).
function validatePlural(unit, tr, lang) {
  const src = parsePlural(unit.text), P = parsePlural(tr);
  if (!src) return ['the English plural unit is malformed'];
  if (!P) return ['not a plural message {N, plural, key {form} ...} with an "other" form and no brace inside a form'];
  const errs = [];
  const need = lang ? requiredKeys(unit, lang) : Object.keys(src.forms);
  const have = Object.keys(P.forms);
  const missing = need.filter((k) => !have.includes(k)), extra = have.filter((k) => !need.includes(k));
  if (missing.length) errs.push('plural keys missing: ' + missing.join(', ') + ' (this language needs ' + need.join(', ') + ')');
  if (extra.length) errs.push('plural keys not used by this language: ' + extra.join(', ') + ' (it needs ' + need.join(', ') + ')');
  const count = (t) => (String(t).match(/⟦0⟧/g) || []).length;
  for (const k of have.filter((x) => need.includes(x))) {
    const en = k === '=1' ? src.forms['=1'] : src.forms.other, form = P.forms[k];
    if (en == null) continue;
    const nEn = count(en), nTr = count(form);
    if (nEn === 0 && nTr > 0) errs.push(k + ': the count ⟦0⟧ appears though the English form shows none');
    if (nEn > 0 && nTr === 0 && !(k !== '=1' && lang && singleValued(lang, k))) errs.push(k + ': the count ⟦0⟧ is missing');
    // the remaining checks against the English form, with the count's code as often as the translation uses it
    const ref = nTr === nEn ? en : (nTr === 0 ? en.replace(/⟦0⟧/g, '') : en.replace(/⟦0⟧/g, '').concat(' ⟦0⟧'.repeat(nTr)));
    for (const e of validateUnit({ kind: 'js', text: ref }, form, { lang })) errs.push(k + ': ' + e);
  }
  return errs;
}

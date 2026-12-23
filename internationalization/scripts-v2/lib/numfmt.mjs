// The number format of a language build (the builders' side of ../../i18n-number-format/patch-number-format.mjs).
// A language's termbase sets resources.numberFormat: 'point-space' (decimal point, groups of three separated by a narrow no-break space,
// U+202F: 0.95, 1 775) or 'native' (the format Intl.NumberFormat prints for the language's numLocale: fr-FR 0,95 and 1 775; it-IT 0,95,
// 1775 and 10.000). No setting: the English format, as before. resources.numberInput: 'parser' (the default with a format: the page's
// number fields read either separator and grouping spaces, and flag an entry that two conventions read differently) or 'browser'.
// The translation memories keep every number exactly as the English writes it (the validator checks that); the builder converts the
// numbers of each translated text after the validator and the typography, as typography does with spaces.
//   - point-space: the grouping commas of a grouped number become U+202F, in the page's texts and in the manual;
//   - native: the page converts its own text at load and whenever its code writes text (the runtime's text layer), so the page's texts
//     are left in the English format here; the manual (no runtime) is converted here with the same rules.
export const NUMBER_FORMATS = ['point-space', 'native'];
const NNBSP = '\u202F';
// codes, holes, raw tags, entities and addresses are never touched (as in typography.mjs)
const PROTECT = /(<\/?g\d+>|<x\d+\/>|⟦\d+⟧|<[a-zA-Z\/!][^>]*>|&#?\w+;|https?:\/\/\S+|\bdoi:\S+|\b10\.\d{4,9}\/\S+)/g;

export function numberFormatConfig(lang, L, resources, args) {
  resources = resources || {}; args = args || {};
  let mode = args['number-format'] != null ? String(args['number-format']) : resources.numberFormat;
  if (mode == null || mode === '' || mode === 'en' || mode === 'off' || lang === 'en') return null;
  if (!NUMBER_FORMATS.includes(mode)) throw new Error(`Unknown number format "${mode}" (expected ${NUMBER_FORMATS.join(' or ')})`);
  const input = String(args['number-input'] || resources.numberInput || 'parser');
  if (!['parser', 'browser'].includes(input)) throw new Error(`Unknown number input "${input}" (expected parser or browser)`);
  const locale = L.numLocale;
  let parts;
  try { parts = new Intl.NumberFormat(locale).formatToParts(-12345.6); } catch (e) { throw new Error(`Number locale ${locale} is not available`); }
  const dec = (parts.find((p) => p.type === 'decimal') || {}).value, grp = (parts.find((p) => p.type === 'group') || {}).value;
  const digitsAscii = parts.filter((p) => p.type === 'integer' || p.type === 'fraction').every((p) => /^[0-9]+$/.test(p.value));
  if (mode === 'native') {
    // the text layer and the parser know Latin digits, a point or comma decimal, and a space, point or comma grouping
    if (!digitsAscii || !['.', ','].includes(dec) || ![',', '.', NNBSP, '\u00A0', ' '].includes(grp))
      throw new Error(`Number format "native" is not supported for ${locale} (digits ${digitsAscii ? 'Latin' : 'not Latin'}, decimal ${JSON.stringify(dec)}, group ${JSON.stringify(grp)})`);
    if (dec !== '.' && input !== 'parser') throw new Error(`Number format "native" with a decimal comma (${locale}) needs numberInput "parser": the browser's number fields would read 0,95 as 95 or as nothing`);
  }
  return { mode, locale, input };
}

// point-space: 1,775 / 12,345.6 / 1,000,000 -> U+202F between the groups (only a number grouped with commas in groups of three;
// a list without spaces such as 1,2,3 has no group of three and is left as it is)
// 93.40: a grouped number that the same text also writes with a decimal point or without grouping ("1,775 in a field that accepts both 1775
// and 1.775") is an example of an ambiguous entry, not a count: it is kept as typed
function pointSpace(t) {
  return t.replace(/(?<![\w.,\/])\d{1,3}(?:,\d{3})+(?![\d]|,\d)/g, (m) => (t.includes(m.replace(/,/g, '.')) || new RegExp('(?<![\\d.,])' + m.replace(/,/g, '') + '(?![\\d])').test(t) ? m : m.replace(/,/g, NNBSP)));
}
// native (the manual): the same rules as the page's text layer (_scopeNumLocalizeText of the runtime)
const TOKEN = /(^|[^\w.,\/\\@#&§\u2011-])([-\u2212]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(?!(?![eE][-+]?\d)[\w\/@]|[.,]\d|\.[A-Za-z])/g;
const SKIP_R = /\bR\s*$/;   // the R language, upper case only ("Δr 0.05" is a number)
const SKIP_BEFORE = /(?:\bv|\bversion|\bversi[oó]n|\bversione|\brelease|\bS\.C\.O\.P\.E\.|\bSCOPE|\bsection|\bsecci[oó]n|\bsezione|\bchapitre|\bcapitolo|\bTable|\bTableau|\bTabella|\bFig(?:ure|\.)?|\bFigura|\beq\.?|\b[ÉEé]q\.?|\bequation|\b[ée]quation|\bequazione|\bISO|\bIEC|\bCLSI|\bPython|\bStata|\bSAS|\bpackage|\bpaquet|\bpacchetto|§)\s*$/i;
function nativeText(t, cfg) {
  const f = new Intl.NumberFormat(cfg.locale), dec = f.formatToParts(1.5).find((p) => p.type === 'decimal').value;
  return t.replace(TOKEN, (m, pre, sign, intPart, frac, off, all) => {
    if (!frac && intPart.indexOf(',') < 0) return m;
    const before = all.slice(Math.max(0, off - 24), off) + pre; if (SKIP_BEFORE.test(before) || SKIP_R.test(before)) return m;
    const digits = intPart.replace(/,/g, '');
    const i = (intPart.indexOf(',') >= 0 && digits.length <= 15) ? f.format(Number(digits)) : digits;
    return pre + sign + i + (frac ? dec + frac : '');
  }).replace(/(\d)-(\d+)\.(\d+)(?!(?![eE][-+]?\d)[\w\/@]|[.,]\d|\.[A-Za-z])/g, (m, a, i, f) => a + '-' + i + dec + f);   // a range with a hyphen
}
// one translated text (a unit of the page or of the manual) -> its numbers in the build's format. doc: 'page' or 'manual'.
export function staticNumbers(cfg, text, doc) {
  if (!cfg || typeof text !== 'string' || !/\d,\d|\d\.\d/.test(text)) return text;
  if (cfg.mode === 'native' && doc !== 'manual') return text;   // the page's text layer converts at load
  const parts = text.split(PROTECT);
  for (let i = 0; i < parts.length; i += 2) parts[i] = cfg.mode === 'point-space' ? pointSpace(parts[i]) : nativeText(parts[i], cfg);
  return parts.join('');
}

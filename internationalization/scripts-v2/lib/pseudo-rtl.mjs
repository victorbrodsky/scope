// scope-fix:rtl: a pseudo right-to-left text for reviewing a right-to-left layout at no cost (build.mjs, build-manual.mjs and
// build-privacy.mjs with --pseudo-rtl). Lower-case Latin letters become Hebrew letters; upper-case letters (acronyms such as HER2, CAP,
// AUROC), digits, punctuation, codes, tags and entities stay as they are, as on a real Hebrew page, and nothing is lengthened. A text the
// extractor missed stays in lower-case Latin letters, so it shows.
const HEB = { a: 'א', b: 'ב', c: 'כ', d: 'ד', e: 'ע', f: 'פ', g: 'ג', h: 'ה', i: 'י', j: 'ז',
  k: 'ק', l: 'ל', m: 'מ', n: 'נ', o: 'ו', p: 'פ', q: 'ק', r: 'ר', s: 'ס', t: 'ת', u: 'ו',
  v: 'ו', w: 'ש', x: 'צ', y: 'י', z: 'ז' };
const KEEP = /(<\/?g\d+>|<x\d+\/>|⟦\d+⟧|<[^>]+>|&#?\w+;|https?:\/\/\S+)/;
// --pseudo-script cyrl | hans (scope-fix:rtl, fonts): the same with Cyrillic letters, or with common Chinese characters (one per letter),
// to review the fonts of a script the embedded fonts lack
const CYR = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, 'абцдефгхийклмнопярстувшхыз'[i]]));
const HAN = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, i) => [c, '的一是不了人我在有他这中大来上国个到说们为子和你地出道'[i]]));
const MAPS = { hebr: HEB, cyrl: CYR, hans: HAN };
export function pseudoRtl(text, script = 'hebr') {
  const M = MAPS[script] || HEB;
  return String(text).split(KEEP).map((p, i) => (i % 2 ? p : p.replace(/[a-z]/g, (ch) => M[ch]))).join('');
}

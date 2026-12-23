// Per-language typography, applied by the builders to each translation after it passes the validator, so that a reviewer's later fix
// can never bring back a wrong space.
// French (from the French lead's pass, typo-fr.mjs, tested on its pilot): the translator writes an ordinary space before ; : ! ? and
// inside « »; French puts a narrow no-break space (U+202F) there, so a line never breaks before the sign. A leading ! or ? in the English
// is an icon (a warning mark, a help button), not punctuation: no space before it. Codes, raw tags, entities and URLs are left alone.
// Other languages: unchanged.
const NN = ' ';
const PROTECT = /(<\/?g\d+>|<x\d+\/>|⟦\d+⟧|<[a-zA-Z\/][^>]*>|&#?\w+;|https?:\/\/\S+)/g;
function fr(tr, en) {
  // English curly quotes (or their entities) become guillemets (the French lead found 12 such texts)
  const parts = tr.replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”').split(PROTECT);
  for (let i = 0; i < parts.length; i += 2) {
    let t = parts[i];
    t = t.replace(/“\s*/g, '«' + NN).replace(/\s*”/g, NN + '»');
    t = t.replace(/(?<=\S)[  ]+(?=[;:!?»])/gu, NN);
    t = t.replace(/«[  ]+/g, '«' + NN);
    t = t.replace(/[  ]+»/g, NN + '»');
    parts[i] = t;
  }
  let out = parts.join('');
  out = out.replace(/(⟧|<\/g\d+>|<x\d+\/>)[  ]+([;:!?»])/g, '$1' + NN + '$2');
  out = out.replace(/^[   ]*([;:])/, NN + '$1');
  if (/^[!?]/.test(en)) out = out.replace(/^[   ]+(?=[!?])/, '');
  return out;
}
// Right to left (scope-fix:rtl, #790: he now, ar later). The bidirectional algorithm places most mixed text correctly, with two exceptions
// that a translation cannot avoid:
//   - the name S.C.O.P.E. ends in a full stop, which the algorithm moves to the far side of the name when Hebrew text follows ("‏.S.C.O.P.E"):
//     the name is isolated as a left-to-right run (U+2066 LEFT-TO-RIGHT ISOLATE ... U+2069 POP DIRECTIONAL ISOLATE), invisible in the page;
//   - an arrow points a direction, and U+2190..U+21FF are not mirrored by the algorithm: "A → B" written in a right-to-left sentence shows B
//     on the left of A, so the arrow must point left (←) to read "A to B"; the horizontal arrows of the prose are swapped (the formulas are
//     MathML, never units here, and run left to right in their own islands).
// Codes, raw tags, entities and URLs are left alone; a text the English writes without these is unchanged.
const LRI = '\u2066', PDI = '\u2069';
const ARROWS = { '\u2192': '\u2190', '\u2190': '\u2192', '\u21D2': '\u21D0', '\u21D0': '\u21D2', '\u27F6': '\u27F5', '\u27F5': '\u27F6' };
const arrowsOf = (t) => (String(t).split(PROTECT).filter((x, i) => i % 2 === 0).join('').match(/[\u2192\u2190\u21D2\u21D0\u27F6\u27F5]/g) || []).join('');
// N14 (he, 93.40): an arrow between two left-to-right runs (a formula written as text, "n_TN = min{ … } → ⟦3⟧", or "0.80 → 0.85" after Latin
// symbols) sits inside a left-to-right run, where it already reads left to right: it is never swapped. An arrow is swapped only where the
// bidirectional algorithm resolves it right to left: a strong right-to-left letter on either side, or no strong letter on a side (the
// paragraph is right to left). Digits and placeholders (⟦n⟧, a value) are weak: they take the direction of the last strong letter before them.
// A side with no letter takes the direction of the text around the unit: left to right for a formula line ("= ⟦0⟧ → ⟦1⟧ (procurement
// total …", an English text with "="; the Active formula is a left-to-right block), right to left otherwise.
const RTL_LETTER = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/, LETTER = /\p{L}/u, WEAK = /[0-9\uE000]/;
function arrowSide(t, i, step, edge) {
  let digit = false;
  for (let k = i + step; k >= 0 && k < t.length; k += step) {
    const c = t[k];
    if (c === '\uE000' && edge === 'L') return { strong: 'L', digit };   // N16a: in a formula line a value (⟦n⟧) is left to right ("ρ = 0.667)")
    if (RTL_LETTER.test(c)) return { strong: 'R', digit };
    if (LETTER.test(c)) return { strong: 'L', digit };
    if (WEAK.test(c)) digit = true;
  }
  return { strong: null, digit };
}
// N16b: an arrow at the end of a label, or at its start before a number ("← 1.0 (single-label-equivalent)", "L = ⟦0⟧ (…) →"), points along a
// slider axis, which a right-to-left page mirrors: it is always swapped (a formula line starts "→ N = …", with a letter after the arrow)
function axisArrow(t, i) {
  const after = t.slice(i + 1), before = t.slice(0, i);
  if (/^\s*$/.test(after)) return true;
  return /^\s*$/.test(before) && /^\s*[0-9\uE000]/.test(after);
}
function arrowIsRtl(t, i, edge) {
  if (axisArrow(t, i)) return true;
  const b = arrowSide(t, i, -1, edge), a = arrowSide(t, i, 1, edge);
  const before = b.strong || edge;
  const after = (a.digit && before === 'L') ? 'L' : (a.strong || (a.digit ? before : edge));   // digits after the arrow follow the last strong letter before them
  return !(before === 'L' && after === 'L');
}
function rtl(tr, en) {
  // N16c: the arrow entities are arrows too (a button's "&rarr;", a prose "… / f_aug &rarr; per level")
  const ent = (x) => String(x).replace(/&rarr;/g, '\u2192').replace(/&larr;/g, '\u2190');
  tr = ent(tr); en = ent(en);
  // the arrows are swapped only when the translation kept the English arrows as they are (a translator who already mirrored them is right)
  const swap = arrowsOf(tr) !== '' && arrowsOf(tr) === arrowsOf(en);
  const parts = tr.split(PROTECT);
  // the plain text the bidirectional algorithm sees: tags dropped, a placeholder as one weak character (U+E000), so arrow positions map back
  const flat = parts.map((x, i) => (i % 2 === 0 ? x : (/^⟦\d+⟧$/.test(x) ? '\uE000' : ''))).join('');
  let pos = 0;
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) { pos += /^⟦\d+⟧$/.test(parts[i]) ? 1 : 0; continue; }
    const start = pos; pos += parts[i].length;
    let x = parts[i].replace(/(?<!\u2066)S\.C\.O\.P\.E\.(?!\u2069)/g, LRI + 'S.C.O.P.E.' + PDI);
    if (swap) { x = parts[i].replace(/[\u2192\u2190\u21D2\u21D0\u27F6\u27F5]/g, (a, off) => (arrowIsRtl(flat, start + off, /=/.test(en) ? 'L' : 'R') ? ARROWS[a] : a)).replace(/(?<!\u2066)S\.C\.O\.P\.E\.(?!\u2069)/g, LRI + 'S.C.O.P.E.' + PDI); }
    parts[i] = x;
  }
  return parts.join('');
}
const RULES = { fr, he: rtl, ar: rtl, fa: rtl };
export function typography(lang, tr, en) {
  const f = RULES[String(lang || '').split('-')[0]];
  return f && typeof tr === 'string' ? f(tr, en || '') : tr;
}

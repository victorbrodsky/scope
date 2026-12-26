// scope-fix:rtl: physical CSS properties -> logical properties, so that one stylesheet lays out a left-to-right page exactly as before
// and mirrors a right-to-left page (<html dir="rtl">, he; later ar). In a left-to-right document a logical property computes to the
// physical one it replaces, with the same specificity and source order, so the English rendering does not change (tests: pixel and
// layout comparison before and after). Converted:
//   margin|padding-left|right                    -> margin|padding-inline-start|end
//   border-left|right[-width|-style|-color]      -> border-inline-start|end[...]
//   text-align: left|right                       -> text-align: start|end
//   left|right (positioned boxes)                -> inset-inline-start|end, except: a value of 50%, a rule that also translates
//                                                   (centring and slide-in transforms: physical by design, mirrored by hand in the
//                                                   rtl sheet where needed), and the boxes that code positions with style.left
//                                                   (KEEP_POSITIONED: their stylesheet left must stay the property the code writes)
//   margin|padding|inset: a b c d (left != right) -> margin|padding|inset-block: a c; ...-inline: d b
//   border-radius with left and right corners that differ -> the four logical corner radii
// Kept and reported (the rtl sheet handles them): float, @keyframes, transition lists, elliptical radii ("/").
export const KEEP_POSITIONED = ['.lang-offer', '.scope-ui-tip-pop', '.section-nav-tip', '.strata-title-tooltip', '#glossaryTooltip', '#stickyShyList',
  '.help-tooltip', '.ai-add-copybuf'];
const keepRe = (list) => new RegExp('(?<![\\w-])(?:' + list.map((k) => k.replace(/[.#]/g, (c) => '\\' + c)).join('|') + ')(?![\\w-])');

const SIDE = { left: 'start', right: 'end' };
const RENAME = new Map();
for (const s of ['left', 'right']) {
  for (const p of ['margin', 'padding']) RENAME.set(`${p}-${s}`, `${p}-inline-${SIDE[s]}`);
  RENAME.set(`border-${s}`, `border-inline-${SIDE[s]}`);
  for (const q of ['width', 'style', 'color']) RENAME.set(`border-${s}-${q}`, `border-inline-${SIDE[s]}-${q}`);
}

// mask comments and strings with spaces (same length) so that positions in the mask are positions in the text
export function maskCss(t) {
  let out = '', i = 0;
  while (i < t.length) {
    if (t.startsWith('/*', i)) { const j = t.indexOf('*/', i + 2); const e = j < 0 ? t.length : j + 2; out += ' '.repeat(e - i); i = e; continue; }
    const c = t[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < t.length && t[j] !== c) { if (t[j] === '\\') j++; j++; } out += c + ' '.repeat(Math.max(0, Math.min(j, t.length) - i - 1)) + (j < t.length ? c : ''); i = j + 1; continue; }
    out += c; i++;
  }
  return out;
}

// the values of a shorthand, split on whitespace outside parentheses
function words(v) {
  const out = []; let d = 0, cur = '';
  for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (/\s/.test(ch) && d === 0) { if (cur) out.push(cur); cur = ''; } else cur += ch; }
  if (cur) out.push(cur);
  return out;
}

// one declaration block (the text between { and }) -> the converted text; sel: the rule's selector ('' for a style attribute)
export function convertDecls(body, sel, stats, ctx = {}) {
  const m = maskCss(body);
  // the boxes the code positions are matched on each selector's subject (its last compound), not on an ancestor: a callout inside a tooltip mirrors
  const subjects = sel.split(',').map((x) => { const parts = x.replace(/\([^()]*\)/g, (p) => p.replace(/[\s>+~]/g, '_')).trim().split(/\s*[\s>+~]\s*/); return parts[parts.length - 1] || ''; });
  const keepPos = ctx.keepPositioned != null ? ctx.keepPositioned : subjects.some((x) => keepRe(ctx.keep || KEEP_POSITIONED).test(x));
  // a horizontal transform (translateX, translate(x, ...) with x not 0, translate3d, the translate property): the box's left/right stay physical
  const translates = /translateX\s*\(|translate3d\s*\(|\btranslate\s*:/i.test(m) || [...m.matchAll(/translate\s*\(\s*([^,)]+)/gi)].some((x) => !/^0(px|%)?$/.test(x[1].trim()));
  // the declarations: split the mask on ; outside parentheses and braces (a template's ${...})
  const segs = []; let d = 0, s0 = 0;
  for (let i = 0; i <= m.length; i++) {
    const ch = m[i];
    if (ch === '(' || ch === '{') d++; else if (ch === ')' || ch === '}') d--;
    if (i === m.length || (ch === ';' && d === 0)) { segs.push([s0, i]); s0 = i + 1; }
  }
  const edits = [];   // [start, end, replacement] on body
  for (const [a, b] of segs) {
    const seg = m.slice(a, b);
    const dm = /^(\s*)([-a-zA-Z]+)(\s*:\s*)([\s\S]*?)(\s*)$/.exec(seg);
    if (!dm) continue;
    const prop = dm[2].toLowerCase(), pStart = a + dm[1].length, pEnd = pStart + dm[2].length;
    const vStart = pEnd + dm[3].length, vEnd = vStart + dm[4].length;
    const raw = body.slice(vStart, vEnd), imp = /\s*!important\s*$/i.exec(raw), val = imp ? raw.slice(0, imp.index) : raw, impTxt = imp ? imp[0] : '';
    if (RENAME.has(prop) && keepPos && /^border-/.test(prop)) { (stats.keptPositioned = stats.keptPositioned || []).push(sel + ' ' + prop); continue; }   // a positioned box's border may draw an arrow: geometric
    if (RENAME.has(prop)) { edits.push([pStart, pEnd, RENAME.get(prop)]); stats[prop] = (stats[prop] || 0) + 1; continue; }
    if (prop === 'text-align' && /^(left|right)$/i.test(val.trim())) { edits.push([vStart, vStart + val.length, val.trim().toLowerCase() === 'left' ? 'start' : 'end']); stats['text-align'] = (stats['text-align'] || 0) + 1; continue; }
    if (prop === 'left' || prop === 'right') {
      if (keepPos) { (stats.keptPositioned = stats.keptPositioned || []).push(sel + ' ' + prop); continue; }
      if (translates || /^50%$/.test(val.trim())) { (stats.keptTranslate = stats.keptTranslate || []).push(sel + ' ' + prop + ': ' + val.trim()); continue; }
      edits.push([pStart, pEnd, 'inset-inline-' + SIDE[prop]]); stats.inset = (stats.inset || 0) + 1; continue;
    }
    if (prop === 'float' && /^(left|right)$/i.test(val.trim())) { (stats.float = stats.float || []).push({ sel, val: val.trim() }); continue; }
    if ((prop === 'margin' || prop === 'padding' || (prop === 'inset' && !keepPos)) && !/\$\{/.test(val)) {
      const w = words(val.trim());
      if (w.length === 4 && w[1] !== w[3]) {
        edits.push([pStart, vEnd, `${prop}-block: ${w[0]} ${w[2]}${impTxt}; ${prop}-inline: ${w[3]} ${w[1]}${impTxt}`]);
        stats[prop + '4'] = (stats[prop + '4'] || 0) + 1;
      }
      continue;
    }
    if (prop === 'border-radius' && !/\$\{/.test(val)) {
      if (val.includes('/')) { (stats.radiusElliptic = stats.radiusElliptic || []).push(sel); continue; }
      const w = words(val.trim()); if (w.length < 2) continue;
      const [tl, tr, br, bl] = w.length === 2 ? [w[0], w[1], w[0], w[1]] : w.length === 3 ? [w[0], w[1], w[2], w[1]] : w;
      if (tl === tr && bl === br) continue;   // the same on both sides: nothing to mirror
      edits.push([pStart, vEnd, `border-start-start-radius: ${tl}${impTxt}; border-start-end-radius: ${tr}${impTxt}; border-end-end-radius: ${br}${impTxt}; border-end-start-radius: ${bl}${impTxt}`]);
      stats.radius = (stats.radius || 0) + 1;
    }
  }
  let out = body;
  for (const [s, e, r] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, s) + r + out.slice(e);
  return out;
}

// a whole stylesheet: every rule's declarations, outside @keyframes; at-rule preludes untouched
export function convertSheet(css, stats, ctx = {}) {
  const m = maskCss(css);
  const stack = []; let out = '', last = 0, preludeStart = 0;
  const edits = [];
  for (let i = 0; i < m.length; i++) {
    const ch = m[i];
    if (ch === '{') {
      const prelude = m.slice(preludeStart, i).trim();
      if (prelude.startsWith('@')) { stack.push(/^@(-webkit-)?keyframes/i.test(prelude) ? 'kf' : (/^@(media|supports|layer|container|document)/i.test(prelude) ? 'group' : 'atdecl')); preludeStart = i + 1; continue; }
      const inKf = stack.includes('kf');
      // a rule: its body is up to the matching } (no nested rules in this stylesheet; checked)
      const j = m.indexOf('}', i + 1), k = m.indexOf('{', i + 1);
      if (j < 0) throw new Error('unbalanced stylesheet');
      if (k >= 0 && k < j) throw new Error('a nested rule inside "' + prelude.slice(0, 80) + '": not supported');
      if (!inKf) edits.push([i + 1, j, css.slice(i + 1, j), prelude]);
      else stats.keyframeRules = (stats.keyframeRules || 0) + 1;
      i = j; preludeStart = j + 1; continue;
    }
    if (ch === '}') { stack.pop(); preludeStart = i + 1; continue; }
    if (ch === ';' && stack.length && stack[stack.length - 1] !== 'atdecl') { preludeStart = i + 1; }   // @import / @charset lines
  }
  for (const [s, e, body, sel] of edits) {
    out += css.slice(last, s) + (stack.length >= 0 ? convertDecls(body, sel.replace(/\s+/g, ' '), stats, ctx) : body); last = e;
  }
  return out + css.slice(last);
}

// what is still physical after a conversion (the postcondition): the declarations a conversion would change again
export function residue(css, ctx = {}) {
  const st = {}; convertSheet(css, st, ctx);
  const n = Object.entries(st).filter(([k, v]) => typeof v === 'number' && k !== 'keyframeRules').reduce((a, [, v]) => a + v, 0);
  return { changes: n, stats: st };
}

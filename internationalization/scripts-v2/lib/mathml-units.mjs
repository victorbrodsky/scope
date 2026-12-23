// #767: the words inside the MathML formulas the calculator's scripts build (<mtext> elements of the Semantic formulas). A formula is
// written as JavaScript strings: a literal, a template, a '+' chain, or a call of a one-line helper (mt('…'), mtextN('…')). The rest of
// the extractor keeps every string that holds MathML as code (a formula is not prose); this pass makes a unit of the text inside each
// <mtext> that a person reads as words, and leaves every other character of the formula (tags, symbols, numbers, the code around it)
// byte-identical. Units of this kind (kind 'mtext') cover only the text between <mtext …> and </mtext> (trimmed of spaces and no-break
// spaces), so the builder replaces that text in place:
//   - inside one literal or template piece: the translation, escaped for that literal's quote;
//   - with expressions inside (a template, or a '+' chain): one expression that evaluates every hole once, in source order (the same
//     form as the builder's other units), placed as ${…} inside a template or as ' + (…) + ' between the chain's literals.
// What stays English, by rule:
//   - a symbol name: one bare word with nothing around it ("cohort", "power", "total", "logit", "max"), the function names of SYMBOL_WORDS,
//     and any text in a script position (the subscript or superscript of msub, msup, munder, mover: n_eval, κ_ref); code reads several of
//     these back (buildMathMLAssistiveMRMC matches <mtext>power</mtext>, the kernel matches <mtext>total</mtext> and
//     <mtext data-gloss="total-cohort">cohort</mtext>), and the glossary links a formula's msub by its text;
//   - text that holds no word a person reads (numbers, symbols, a formula written as text: "min{ n : P(X ≥ c | Se) ≥ 1 − β }");
//   - a string the code compares or searches for (isCodeContext), and a reference table.
// Translated: two words or more, a word with spaces, brackets or a colon around it (running text: " patients", "(binding)",
// "start "), and a joining word between symbols ("at", "and", "with"). Each unit carries the formula's other words in order ("sentence")
// for the translator.
import * as walk from 'acorn-walk';

export const MTEXT_SYMBOL_WORDS = new Set(['max', 'min', 'logit', 'expit', 'exp', 'log', 'ln', 'Var', 'var', 'Cov', 'cov', 'SD', 'sd', 'E', 'P', 'Pr', 'sup', 'inf',
  'lim', 'det', 'Se', 'Sp', 'ceil', 'round', 'sgn', 'sign', 'argmin', 'argmax', 'diag', 'tr']);
export const MTEXT_JOINERS = new Set(['at', 'and', 'with', 'for', 'of', 'to', 'in', 'by', 'under', 'from', 'per', 'or', 'where', 'if', 'then', 'else', 'over', 'is', 'are']);
const SCRIPT_TAG = /^(msub|msup|msubsup|munder|mover|munderover)$/;
const SCRIPT_HELPER = /^(m?sub|m?sup|m?subsup|m?under|m?over|msubT|subT|supT)$/i;
const SPACE_RE = /^(?:\s|&#160;|&nbsp;|&#xa0;|&#8239;|&#x202f;|&#8201;|&thinsp;)+/i;
const SPACE_END_RE = /(?:\s|&#160;|&nbsp;|&#xa0;|&#8239;|&#x202f;|&#8201;|&thinsp;)+$/i;
const HOLE = '\uE000';

// the cooked text of a literal's raw source, with the raw index of every cooked character (map[cooked.length] = raw.length)
export function decodeMap(raw) {
  let cooked = ''; const map = [];
  const simple = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v' };
  for (let i = 0; i < raw.length;) {
    const c = raw[i];
    if (c !== '\\') { map.push(i); cooked += c; i++; continue; }
    const n = raw[i + 1];
    if (n === 'u') {
      if (raw[i + 2] === '{') { const e = raw.indexOf('}', i); const s = String.fromCodePoint(parseInt(raw.slice(i + 3, e), 16)); for (const ch of s.split('')) { map.push(i); cooked += ch; } i = e + 1; continue; }
      map.push(i); cooked += String.fromCharCode(parseInt(raw.slice(i + 2, i + 6), 16)); i += 6; continue;
    }
    if (n === 'x') { map.push(i); cooked += String.fromCharCode(parseInt(raw.slice(i + 2, i + 4), 16)); i += 4; continue; }
    if (n === '\r') { i += (raw[i + 2] === '\n') ? 3 : 2; continue; }   // a line continuation
    if (n === '\n' || n === '\u2028' || n === '\u2029') { i += 2; continue; }
    if (n === '0' && !/[0-9]/.test(raw[i + 2] || '')) { map.push(i); cooked += '\0'; i += 2; continue; }
    if (simple[n] !== undefined) { map.push(i); cooked += simple[n]; i += 2; continue; }
    map.push(i); cooked += n; i += 2;   // \' \" \\ \` \$ and the other identity escapes
  }
  map.push(raw.length);
  return { cooked, map };
}

// true when the content of an <mtext> (as the code writes it; HOLE for an expression) is words a person reads (see the header)
export function mtextIsWords(content, realWords) {
  const plain = content.split(HOLE).join(' ').replace(/&#160;|&nbsp;|&#xa0;|&#8239;|&#x202f;|&#8201;|&thinsp;/gi, ' ').replace(/(\p{L})\/(\p{L})/gu, '$1 / $2');   // a unit label "events/stratum" is two words
  const W = realWords(plain).filter((w) => !MTEXT_SYMBOL_WORDS.has(w));
  if (W.length >= 2) return true;
  if (W.length !== 1) return false;
  const w = W[0];
  if (MTEXT_JOINERS.has(w.toLowerCase())) return true;
  if (plain === w) return false;                       // a bare word: a symbol name
  const rest = plain.replace(w, '');
  return /^[\s()[\]{}:;,.!?'"’]*$/.test(rest) && /[\s()[\]:]/.test(rest);
}

// the open MathML elements before a position of the joined text, and whether an element at that position is a script (or the base of one)
function scriptAt(J, p) {
  const stack = []; const re = /<(\/?)([a-zA-Z][\w-]*)\b[^>]*?(\/?)>|\uE000/g; let m;
  re.lastIndex = 0;
  while ((m = re.exec(J)) && m.index < p) {
    if (m[0] === HOLE) { if (stack.length) stack[stack.length - 1].kids++; continue; }
    const name = m[2].toLowerCase();
    if (m[1]) { for (let k = stack.length - 1; k >= 0; k--) if (stack[k].name === name) { stack.length = k; break; } continue; }
    if (stack.length) stack[stack.length - 1].kids++;
    if (!m[3]) stack.push({ name, kids: 0 });
  }
  const top = stack[stack.length - 1];
  return !!(top && SCRIPT_TAG.test(top.name));   // the script, or the base of a script element: a symbol either way
}

// ctx: { ast, code, base, isCodeContext(node, anc), inRefTable(anc), fnOf(anc), realWords, units, hazards, stats }
export function mtextUnits(ctx) {
  const { ast, code, base, isCodeContext, inRefTable, fnOf, realWords, units } = ctx;
  const stats = ctx.stats || (ctx.stats = {});
  const bump = (k) => { stats[k] = (stats[k] || 0) + 1; };
  const unparen = (n) => { while (n && n.type === 'ParenthesizedExpression') n = n.expression; return n; };
  const isStr = (o) => o && o.type === 'Literal' && typeof o.value === 'string';
  // the one-line helpers of this script that wrap their argument in <mtext> (mt, mtextN)
  const helpers = new Set(); const otherFns = new Set();
  walk.fullAncestor(ast, (node, st, anc) => {
    if (!/Function/.test(node.type)) return;
    const name = node.id ? node.id.name : (() => { const q = anc[anc.length - 2]; return (q && q.type === 'VariableDeclarator' && q.id && q.id.name) || ''; })();
    if (!name) return;
    const p0 = node.params[0] && node.params[0].type === 'Identifier' ? node.params[0].name : null;
    const body = code.slice(node.body.start, node.body.end).trim();
    const isH = p0 && node.params.length === 1 && new RegExp('^\\{?\\s*(return\\s*)?(\'<mtext>\'\\s*\\+\\s*' + p0 + '\\s*\\+\\s*\'</mtext>\'|`<mtext>\\$\\{' + p0 + '\\}</mtext>`)\\s*;?\\s*\\}?$').test(body);
    (isH ? helpers : otherFns).add(name);
  });
  for (const h of helpers) if (otherFns.has(h)) throw new Error('mathml-units: the name ' + h + ' is an <mtext> helper in one place and another function elsewhere; rename one');
  // text segments of a construct: { cooked, rawAbs[] (absolute source index per cooked char, and one past the end), quote, node } and holes
  const litSeg = (node) => { const raw = code.slice(node.start + 1, node.end - 1); const d = decodeMap(raw); if (d.cooked !== node.value) return null; return { cooked: d.cooked, rawAbs: d.map.map((i) => base + node.start + 1 + i), quote: code[node.start], node }; };
  const quasiSeg = (q, tpl) => { const raw = code.slice(q.start, q.end); if (raw !== q.value.raw) return null; const d = decodeMap(raw); if (q.value.cooked == null || d.cooked !== q.value.cooked) return null; return { cooked: d.cooked, rawAbs: d.map.map((i) => base + q.start + i), quote: '`', node: tpl }; };
  function piecesOf(node) {   // [segment | { hole: node, ctxKind }] or null when a piece cannot be mapped
    const out = [];
    const addTpl = (t) => { for (let i = 0; i < t.quasis.length; i++) { const s = quasiSeg(t.quasis[i], t); if (!s) return false; out.push(s); if (i < t.expressions.length) out.push({ hole: t.expressions[i], ctxKind: 'template' }); } return true; };
    if (node.type === 'TemplateLiteral') return addTpl(node) ? out : null;
    if (isStr(node)) { const s = litSeg(node); return s ? [s] : null; }
    const ops = []; const rec = (n) => { n = unparen(n); if (n.type === 'BinaryExpression' && n.operator === '+') { rec(n.left); ops.push(unparen(n.right)); } else ops.push(n); }; rec(node);
    const k = ops.findIndex((o) => isStr(o) || o.type === 'TemplateLiteral'); if (k < 0) return [];   // no string at this level: its operands are constructs of their own
    if (k > 0) out.push({ hole: null, from: ops[0], to: ops[k - 1], ctxKind: 'chain' });   // numbers added before the first string: one value
    for (let i = k; i < ops.length; i++) { const o = ops[i]; if (isStr(o)) { const s = litSeg(o); if (!s) return null; out.push(s); } else if (o.type === 'TemplateLiteral') { if (!addTpl(o)) return null; } else out.push({ hole: o, ctxKind: 'chain' }); }
    return out;
  }
  // joined text (HOLE for an expression) with a map from each joined index to its segment
  function joinPieces(pieces) {
    let J = ''; const at = [];   // at[j] = { seg, i } for text, { hole } for a hole
    for (const p of pieces) { if (p.cooked !== undefined) { for (let i = 0; i < p.cooked.length; i++) { at.push({ seg: p, i }); J += p.cooked[i]; } at.push({ segEnd: p }); J += '\u0001'; } else { at.push({ holeP: p }); J += HOLE; } }
    return { J, at };   // \u0001 marks a segment's end (a literal's closing quote, or the ${ of a template)
  }
  const constructs = [];   // { node, anc, kind: 'tpl'|'chain'|'lit'|'call' }
  walk.fullAncestor(ast, (node, st, anc0) => {
    const anc = anc0.filter((a) => a.type !== 'ParenthesizedExpression' || a === node);
    const parent = anc[anc.length - 2], pp = unparen(parent);
    if (node.type === 'TemplateLiteral') { if (pp && ((pp.type === 'BinaryExpression' && pp.operator === '+') || pp.type === 'TaggedTemplateExpression')) return; if (node.quasis.some((q) => /<mtext\b/.test(q.value.cooked || ''))) constructs.push({ node, anc, kind: 'tpl' }); }
    else if (node.type === 'BinaryExpression' && node.operator === '+') { if (pp && pp.type === 'BinaryExpression' && pp.operator === '+' && unparen(pp.left) === node) return; if (/<mtext\b/.test(code.slice(node.start, node.end))) constructs.push({ node, anc, kind: 'chain' }); }
    else if (isStr(node)) { if (pp && pp.type === 'BinaryExpression' && pp.operator === '+') return; if (/<mtext\b/.test(node.value)) constructs.push({ node, anc, kind: 'lit' }); }
    else if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && helpers.has(node.callee.name) && node.arguments.length === 1) {
      const a = unparen(node.arguments[0]); if (isStr(a) || a.type === 'TemplateLiteral') constructs.push({ node, arg: a, anc, kind: 'call' });
    }
  });
  const holeScript = [];   // { start, end, script }: each hole of a construct and whether it sits in a script position
  const found = [];        // every <mtext> content found (words or not), for the translators' context: { start, end, text, stmt }
  const made = [];
  const stmtOf = (anc) => { for (let i = anc.length - 1; i >= 0; i--) if (/Statement$|VariableDeclaration$/.test(anc[i].type) && anc[i].type !== 'BlockStatement') return anc[i]; return null; };
  for (const c of constructs.filter((x) => x.kind !== 'call')) {
    const pieces = piecesOf(c.node); if (!pieces) { bump('unmapped-construct'); (ctx.unmapped || (ctx.unmapped = [])).push(base + c.node.start); continue; }
    const { J, at } = joinPieces(pieces);
    for (let j = 0; j < at.length; j++) if (at[j] && at[j].holeP) { const h = at[j].holeP; const n = h.hole || h.from; if (n) holeScript.push({ start: base + n.start, end: base + (h.hole ? h.hole.end : h.to.end), script: scriptAt(J, j) }); }
    const re = /<mtext\b([^>]*)>([^<]*?)<\/mtext>/g; let m;
    while ((m = re.exec(J))) {
      const cs0 = m.index + m[0].indexOf('>') + 1, ce0 = cs0 + m[2].length;
      handle(c, J, at, cs0, ce0, m[2], scriptAt(J, m.index), m[1]);
    }
  }
  for (const c of constructs.filter((x) => x.kind === 'call')) {
    const pieces = piecesOf(c.arg); if (!pieces) { bump('unmapped-construct'); continue; }
    const { J, at } = joinPieces(pieces);
    const p = c.anc[c.anc.length - 2], pi = (p && p.type === 'CallExpression') ? p.arguments.indexOf(c.node) : -1;
    const scriptByHelper = pi >= 0 && p.callee.type === 'Identifier' && SCRIPT_HELPER.test(p.callee.name);
    const h = holeScript.filter((x) => x.start <= base + c.node.start && base + c.node.end <= x.end).sort((a, b) => (a.end - a.start) - (b.end - b.start))[0];
    handle(c, J, at, 0, J.length, J, scriptByHelper || !!(h && h.script), '');
  }
  function handle(c, J, at, cs0, ce0, content, script, attrs) {
    const plainContent = content.split('\u0001').join('');
    found.push({ start: base + c.node.start, at: cs0, text: plainContent, stmt: stmtOf(c.anc), node: c.node });
    if (!script && !(c.kind !== 'call' && isCodeContext(c.kind === 'call' ? c.arg : c.node, c.anc))) {
      // a text attribute of the <mtext> tag itself (aria-label, title): its value, in place
      const am = /\s(aria-label|title)\s*=\s*"([^"]*)"/.exec(attrs || '');
      if (am && am[2] && /\p{L}{3,}\s+\p{L}{3,}/u.test(am[2])) {
        const tagStart = J.lastIndexOf('<mtext', cs0); const vs = tagStart + J.slice(tagStart).indexOf(am[0]) + am[0].indexOf('"') + 1, ve = vs + am[2].length;
        const X = at[vs], Y = at[ve - 1];
        if (X && X.seg && Y && Y.seg && X.seg === Y.seg) { made.push({ kind: 'mtext', attr: true, text: am[2], codes: {}, start: X.seg.rawAbs[X.i], end: Y.seg.rawAbs[Y.i + 1], holes: [], qs: X.seg.quote, qe: X.seg.quote, same: true, ctx: 'mathml attribute ' + am[1] + ' ' + (fnOf(c.anc) || ''), stmt: stmtOf(c.anc), fpos: base + c.node.start }); bump('attr-unit'); }
      }
    }
    if (!plainContent.trim()) return;
    if (script) { bump('script-position'); return; }
    if (!mtextIsWords(plainContent, realWords)) { bump('symbol-or-no-words'); return; }
    if (inRefTable(c.anc)) { bump('ref-table'); return; }
    const top = c.kind === 'call' ? c.arg : c.node;
    if (c.kind !== 'call' && isCodeContext(top, c.anc)) { bump('code-context'); return; }
    // trim spaces and no-break spaces at both ends (they stay in the source); \u0001 is a segment's end
    let cs = cs0, ce = ce0;
    const lead = /^(?:\u0001|\s|&#160;|&nbsp;|&#xa0;|&#8239;|&#x202f;|&#8201;|&thinsp;)+/i.exec(J.slice(cs, ce)); if (lead) cs += lead[0].length;
    const trail = /(?:\u0001|\s|&#160;|&nbsp;|&#xa0;|&#8239;|&#x202f;|&#8201;|&thinsp;)+$/i.exec(J.slice(cs, ce)); if (trail) ce -= trail[0].length;
    if (ce <= cs) return;
    // the two ends as source positions inside text segments: a unit that begins with an expression starts where the text before it ends
    // (a literal's closing quote, the ${ of a template); one that ends with an expression ends where the text after it begins
    let segA, start, segB, end;
    const x0 = at[cs], y0 = at[ce - 1], y1 = at[ce];
    if (x0 && x0.seg) { segA = x0.seg; start = segA.rawAbs[x0.i]; }
    else if (x0 && x0.holeP && at[cs - 1] && at[cs - 1].segEnd) { segA = at[cs - 1].segEnd; start = segA.rawAbs[segA.cooked.length]; }
    else { bump('edge-unmapped'); return; }
    if (y0 && y0.seg) { segB = y0.seg; end = segB.rawAbs[y0.i + 1]; }
    else if (y0 && y0.holeP && y1 && y1.seg) { segB = y1.seg; end = segB.rawAbs[y1.i]; }
    else if (y0 && y0.holeP && y1 && y1.segEnd) { segB = y1.segEnd; end = segB.rawAbs[segB.cooked.length]; }
    else { bump('edge-unmapped'); return; }
    const holes = [], holeNodes = []; let text = '';
    for (let j = cs; j < ce; j++) {
      const x = at[j];
      if (x.segEnd) continue;
      if (x.holeP) { const h = x.holeP; const n = h.hole || null; if (!n) { bump('numeric-prefix-hole'); return; } text += '⟦' + holes.length + '⟧'; holes.push([base + n.start, base + n.end, h.ctxKind]); holeNodes.push(n); }
      else text += x.seg.cooked[x.i];
    }
    if (/[<>]/.test(text.replace(/⟦\d+⟧/g, ''))) { bump('markup-inside'); return; }
    const same = segA === segB || (segA.node === segB.node && segA.node.type === 'TemplateLiteral');
    if (!same && !holes.length) { bump('span-without-hole'); return; }
    made.push({ kind: 'mtext', text, codes: {}, start, end, holes, qs: segA.quote, qe: segB.quote, same, ctx: 'mathml ' + (fnOf(c.anc) || 'script'), stmt: stmtOf(c.anc), fpos: base + (c.node.start), viaHelper: c.kind === 'call' });
    bump('unit');
    // a word or phrase chosen by a condition inside one of the unit's expressions ((sampling === 'enriched') ? 'fixed-stratum' : 'multinomial'
    // before "covariance"): its value is printed here only, so it is translated in place (a text the code also compares elsewhere is a
    // literal of its own there)
    for (const hn of holeNodes) {
      const leaves = []; const rec = (e) => { e = unparen(e); if (!e) return; if (e.type === 'ConditionalExpression') { rec(e.consequent); rec(e.alternate); } else if (e.type === 'LogicalExpression') { rec(e.left); rec(e.right); } else if (isStr(e)) leaves.push(e); }; rec(hn);
      for (const lf of leaves) {
        if (!lf.value.trim() || /[<>]/.test(lf.value) || !realWords(lf.value).filter((w) => !MTEXT_SYMBOL_WORDS.has(w)).length) continue;
        made.push({ kind: 'js', text: lf.value, codes: {}, start: base + lf.start, end: base + lf.end, holes: [], lit: code[lf.start], ctx: 'mathml-hole ' + (fnOf(c.anc) || 'script'), inHole: true, leaf: true, stmt: stmtOf(c.anc), fpos: base + lf.start });
        bump('hole-word');
      }
    }

  }
  // the translators' context: the words of every <mtext> of the same statement, in source order
  for (const u of made) {
    const near = found.filter((f) => f.stmt && f.stmt === u.stmt).sort((a, b) => a.start - b.start || a.at - b.at).map((f) => f.text.replace(/&#160;|&nbsp;/g, ' ').split(HOLE).join('…').replace(/\s+/g, ' ').trim()).filter(Boolean);
    const s = near.join(' · ');
    if (s && s !== u.text) u.sentence = s.length > 700 ? s.slice(0, 700) + ' …' : s;
    delete u.stmt; delete u.fpos;
    units.push(u);
  }
  return stats;
}

// the strings and regular expressions the code searches a text for, or compares a text with (the read-back check of the formula words):
// the first argument of indexOf, includes, startsWith, endsWith, split, match, search, replace, a RegExp, a regular-expression literal
// that tests or executes, and a string compared with === or !==
export function searchLiterals(ast, code, base) {
  const out = []; const SEARCH = new Set(['indexOf', 'lastIndexOf', 'includes', 'startsWith', 'endsWith', 'split', 'match', 'matchAll', 'search', 'replace', 'replaceAll']);
  const lit = (n) => (n && n.type === 'Literal') ? (n.regex ? n.regex.pattern.replace(/\\(.)/g, '$1') : (typeof n.value === 'string' ? n.value : null)) : (n && n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null);
  walk.full(ast, (node) => {
    let t = null;
    if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
      const nm = node.callee.property.name || '';
      if (SEARCH.has(nm)) t = lit(node.arguments[0]);
      else if ((nm === 'test' || nm === 'exec') && node.callee.object.type === 'Literal' && node.callee.object.regex) t = lit(node.callee.object);
    } else if (node.type === 'NewExpression' && node.callee.type === 'Identifier' && node.callee.name === 'RegExp') t = lit(node.arguments[0]);
    else if (node.type === 'BinaryExpression' && /^(===|!==|==|!=)$/.test(node.operator)) t = lit(node.right) || lit(node.left);
    if (t && /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(t)) out.push({ at: base + node.start, t });
  });
  return out;
}

// the builder's rendering of an mtext unit (renderSource): the translated text, escaped for the literal it sits in; with holes, one
// expression that evaluates each hole once, in source order
export function renderMtext(u, tr, sub, escapeFor) {
  let t = tr;
  if (u.attr) t = t.replace(/&/g, (m, i) => (/^&[#\w]+;/.test(t.slice(i)) ? '&' : '&amp;')).replace(/"/g, '&quot;');
  if (!u.holes || !u.holes.length) {
    if (!u.same) throw new Error('an mtext unit without holes spans two literals: ' + u.key);
    return escapeFor(u.qs, t);
  }
  const values = u.holes.map((h) => { const e = sub(u, h[0], h[1]); return h[2] === 'template' ? '`${(' + e + ')}`' : "('' + (" + e + '))'; });
  const body = t.split(/(⟦\d+⟧)/).map((piece) => { const m = /^⟦(\d+)⟧$/.exec(piece); if (!m) return escapeFor('`', piece); if (!u.holes[+m[1]]) throw new Error('Unknown expression placeholder ' + piece); return '${__scopeTextArgs[' + (+m[1]) + ']}'; }).join('');
  const expr = '((...__scopeTextArgs) => `' + body + '`)(' + values.join(',') + ')';
  if (u.same) return '${' + expr + '}';                       // inside one template literal
  return u.qs + ' + ' + expr + ' + ' + u.qe;                   // across the operands of a '+' chain: close, add, reopen
}

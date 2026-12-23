#!/usr/bin/env node
// #782 (93.39 re-release): the unit nouns and the row-word possessives that code inserts into the texts a language build translates, the
// follow-ups of #780's sweep. A language build translates a sentence as one unit and each value the code inserts as a hole; a word the code
// chose itself (the plural of a unit inside a part, "objects"; the plural of the Diagnostic unit field, "patients") stays English on a
// language page, and an article or adjective beside the hole cannot agree with it ("los células"). A possessive glued after a #748 row word
// ("${_rowTerm}s'") is English morphology. And a function that rewrites finished English ("cases" -> "objects" in _v9335_totalUnitLabel)
// finds nothing to rewrite in a translated sentence.
//   1. A unit inside a part (_V9332_WITHIN_PART: object, cell, image patch, whole slide image, slide, tissue block): each count and its unit
//      noun is one #752 plural phrase per unit (_i18n_unitCount, or a site's own phrase when words stand between the count and the noun:
//      "{0} independent objects"); a noun with the words that agree with it is one phrase per unit ("the objects of a class", "independent
//      objects"); a bare noun is the unit's word (_i18n_unitWord, a word a language build translates). Each choice is made by the unit's
//      CODE (the option value of the Diagnostic unit field, _i18n_unitKey), never by its English word, which a language build translates
//      in part (the multi-word entries of _V9332_WITHIN_PART are translated there); so the "≈" tooltip of #780, keyed by the English
//      singular, now reads the code too. _V9335_UW and _v9335_uwNow carry the code. The Total card's unit line is built with its unit
//      head where it is written (_i18n_totalHead) instead of being rewritten afterwards; the floors note of the Results is one sentence
//      per unit. _v9335_unitText stays as the fallback of whatever no writer's text below matches (on the English page every path gives
//      exactly what it gave) and of the Limited-sample section, which the staged language chain converts itself.
//   2. The Diagnostic unit field (18 options): the plural of the five count headers of the Hybrid prognostic table is a word a language build
//      translates; "Total cohort (parts)" and the prognostic unit lines ("patients of the rarest stratum") are one text with the noun as a
//      hole, so a translation can order them.
//   3. The possessives after a #748 row word in the reader-study trade-off slider (a binned design: "the bin's own cases", "the bins'
//      design shares") are phrases chosen by the row kind's code (getShortageRowTerm), which a language build never translates.
//   4. _v9200_perMinTargetRecompute (the v92.00 Enforcement ON/OFF texts of the minimum-target panels) is removed: it has no caller.
//   5. The texts _v9335_unitText rewrote after they were built, outside the Limited-sample section: the Results count-card and sticky
//      labels, the count cards' unit lines and the cohort explainer (written through _v9335_unitDescriptor, about 270 writers), and the
//      monitoring card, read their unit text from one table of their writers' own texts (_I18N_UNIT_TEXT_ROWS: each writer's text, a
//      template function where it has holes, and its text for each unit code), which a language build translates like any other text;
//      _i18n_unitTextKeyed matches the finished text against the writers' texts (a card whole, the explainer and the monitoring card text
//      by text) and fills the holes the same way. The table is generated here from the page itself: each unit's text is the page's own
//      _v9335_unitText of the writer's text, so the English is the same by construction (and checked for every row and unit, and against
//      78 recorded card texts of 31 unit-plan designs). The methods floor, lifted-cohort and dropout sentences of a unit plan are one
//      message per unit (the whole sentence; every other design keeps its sentence as it was); the MRMC divisibility tooltip takes the
//      unit's word.
//   6. The words of the clustered check (size, power, correct calls; a drift check's false-alarm and detection probabilities and misses; a
//      lower-limit claim's null and success probabilities) are phrases chosen by the check's kind, as #752 asks.
// The English page is byte-identical on every design. It applies to the re-release tree and to the staged language chain
// (integrate-r3/switch-final.html with #778 and #780) alike, after row-words (#780), and leaves alone the lines of #781 (the reader-study
// floor texts), of #767 (the formula words) and of the staged chain's shortage and feasibility scripts (#761/#763).
//
//   node fix-unit-words.mjs --calculator <in.html> <out.html> [--minified <out index.html>] [--tests <test-suite/tests>] [--check]
//   node fix-unit-words.mjs --repo <tree> [--check]
//
//   --repo    patches, inside the tree: pathology-ai-sample-size-calculator.html, index.html (minified again from it with html-minifier-terser
//             7.2.0, the command of CLAUDE.md), and adds the regression test EA673 to test-suite/tests. It refuses the read-only release
//             worktree (.claude/worktrees/v9339) and a checkout of main, v93.39 or v93.36-publication in place.
//   --check   a dry run: every step runs and is checked, nothing is written
//   --report  each site's anchor count on an unpatched page (expected and found), nothing written; --anchors prints the anchors as JSON
// Exact anchors, each counted (the first mismatch stops the run and nothing is written); idempotent (marker /*! scope-fix:unit-words (#782) */,
// a top-level comment the minifier keeps); needs readiness (the #752 plural helper), count-words (#778) and row-words (#780); a self-test
// evaluates every alternative of every site against the English it replaces; every inline script of the calculator and of the minified
// page compiles; the static DOM-keyword count of compute_n_kernel is unchanged; atomic writes; a file whose content would not change is not
// written (a second run writes nothing).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'unit-words';
const MARK = 'scope-fix:' + ID;
const TEST_NAME = 'EA673_v93_39_unit_words.js';
const die = (m) => { console.error('fix-unit-words: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const read = (p) => fs.readFileSync(p, 'utf8');

const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const CHECK = has('check');
let io = { calculator: null, minified: null, tests: null };
if (has('repo')) {
  if (has('calculator')) die('--repo and --calculator are exclusive');
  const tree = path.resolve(vals('repo', 1)[0]);
  const calc = path.join(tree, 'pathology-ai-sample-size-calculator.html');
  if (!fs.existsSync(calc)) die('--repo: no pathology-ai-sample-size-calculator.html in ' + tree);
  if (!CHECK) guardTree(tree);
  io = { calculator: { in: calc, out: calc }, minified: path.join(tree, 'index.html'),
    tests: fs.existsSync(path.join(tree, 'test-suite', 'tests')) ? path.join(tree, 'test-suite', 'tests') : null };
} else {
  const c = has('calculator') ? vals('calculator', 2) : null;
  if (!c) die('usage: --calculator <in> <out> [--minified <index.html>] [--tests <dir>] [--check] | --repo <tree> [--check]');
  io.calculator = { in: path.resolve(c[0]), out: path.resolve(c[1]) };
  if (has('minified')) io.minified = path.resolve(vals('minified', 1)[0]);
  if (has('tests')) io.tests = path.resolve(vals('tests', 1)[0]);
}
for (const p of [io.calculator.out, io.minified, io.tests].filter(Boolean)) if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(path.resolve(p)) && !CHECK) die('refusing to write into the read-only 93.39 release worktree: ' + p);
function guardTree(dir) {
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}
function scripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1] || ''; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$/i.test(t) && t !== 'module') continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, what) { const sc = scripts(html); sc.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; }
const kernelSpan = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); if (i < 0 || j < 0) die('compute_n_kernel not found'); return t.slice(i, j); };
const kernelDomCount = (t) => { const k = kernelSpan(t); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------------------
// writers of the new code. q: a string literal (an apostrophe as ', the project's rule).
const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, '\\u0027') + "'";
const key = (c) => /^[A-Za-z_$][\w$]*$/.test(c) ? c : q(c);
// the six units inside a part: [code (_i18n_unitKey), singular, plural]; the two image-patch options share their words
const U6 = [['object', 'object', 'objects'], ['cell', 'cell', 'cells'], ['patch', 'image patch', 'image patches'], ['wsi', 'whole slide image', 'whole slide images'],
  ['slide', 'slide', 'slides'], ['tissueblock', 'tissue block', 'tissue blocks']];
const fillU = (t, one, many) => t.split('{u1}').join(one).split('{u}').join(many);
const words = (s) => s.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
// a phrase per unit (two words or more: a language build translates a phrase of a table, never a single word there), chosen by the unit's
// code; fb: the expression the code wrote before (a unit outside the table keeps its English)
const uPh = (x, tmpl, fb) => {
  const v = U6.map(([k, one, many]) => [k, fillU(tmpl, one, many)]);
  for (const [, s] of v) if (words(s) < 2) die('a unit phrase needs two words or more: ' + s);
  return `_i18n_byRow(_i18n_unitKey(${x}), { ${v.map(([k, s]) => `${key(k)}: ${q(s)}`).join(', ')} }, () => ${fb})`;
};
// a count with the unit noun and the words between or after them, one #752 plural phrase per unit; its English test is the old one
// (false: the old code always printed the plural)
const uPl = (x, n, shown, one, other, fb, isOne = 'false') => {
  for (const t of [one, other]) if (!t.includes('{0}')) die('a count phrase shows its count {0}: ' + t);
  return `_i18n_byRow(_i18n_unitKey(${x}), { ${U6.map(([k, o, m]) => `${key(k)}: () => _i18n_pl(${n}, ${isOne}, [${shown}], ${q(fillU(one, o, m))}, ${q(fillU(other, o, m))})`).join(', ')} }, () => ${fb})`;
};
// a count and the bare unit noun: the shared helper (its forms are the texts of _i18n_countOf, already translated)
const uCnt = (x, n, shown, fb, isOne) => `_i18n_unitCount(${n}, ${shown}, ${x}, () => ${fb}${isOne ? ', ' + isOne : ''})`;
// the bare unit noun: the unit's word ("singular" or "plural")
const uW = (x, form, fb) => `_i18n_unitWord(${x}, ${q(form)}, () => ${fb})`;
// a phrase per row kind (the code of getShortageRowTerm, or 'row' for the slider's own default)
const rPh = (x, pairs, fb) => `_i18n_byRow(${x}, { ${pairs.map(([c, e]) => `${key(c)}: ${e}`).join(', ')} }, () => ${fb})`;
// a whole sentence per unit, chosen by the unit's code: uMs a #752 plural message (n chooses the form; the English test is the old one,
// which always printed the plural), uTp a template per unit (no count). parts: text (with {u}, {u1}) and { h: 'expression' } holes
const uMs = (x, n, vals, one, other, fb) => `_i18n_byRow(_i18n_unitKey(${x}), { ${U6.map(([k, o, m]) => `${key(k)}: () => _i18n_pl(${n}, false, [${vals}], ${q(fillU(one, o, m))}, ${q(fillU(other, o, m))})`).join(', ')} }, () => ${fb})`;
const escT = (t) => t.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/'/g, '\\u0027');
const uTp = (x, parts, fb) => `_i18n_byRow(_i18n_unitKey(${x}), { ${U6.map(([k, o, m]) => `${key(k)}: () => \`${parts.map((p) => (typeof p === 'string') ? escT(fillU(p, o, m)) : '${' + p.h + '}').join('')}\``).join(', ')} }, () => ${fb})`;

// the helpers (page code, pure: the kernel's Web Worker runs the same script); inserted before the floor-row helper of the joiners fix
const HELPER_ANCHOR = 'function _i18n_floorRowWord(w) {';
const HELPERS = `/*! ${MARK} (#782): the words of a counted unit and the possessives of a row word, chosen whole by the unit's or the row's code */
// _i18n_unitKey(x): the code of a unit inside a part (object, cell, patch, wsi, slide, tissueblock): from a unit plan (_v9332_unit: unit),
// the page's unit words (_V9335_UW, _v9335_uwNow: code) or an option value of the Diagnostic unit field; '' for none. The code, not the
// English word: a language build translates the words (the two image-patch options share theirs).
// An object without a code (a caller that built the words itself) is read by its English word, as the code chose its phrase before.
var _I18N_UNIT_BY_WORD = { 'object': 'object', 'cell': 'cell', 'image patch': 'patch', 'whole slide image': 'wsi', 'slide': 'slide', 'tissue block': 'tissueblock' };
function _i18n_unitKey(x) {
  var c = (x == null) ? '' : (typeof x === 'string') ? x : (x.code || x.unit || '');
  if (!c && x && typeof x === 'object' && Object.prototype.hasOwnProperty.call(_I18N_UNIT_BY_WORD, x.one || x.singular || '')) c = _I18N_UNIT_BY_WORD[x.one || x.singular];
  return (c === 'patch-nonover' || c === 'patch-over') ? 'patch' : c;
}
// the bare unit nouns (a language build translates the values of "singular" and "plural")
var _I18N_UNIT_WORDS = {
${U6.map(([k, one, many]) => `  ${key(k)}: { singular: ${q(one)}, plural: ${q(many)} }`).join(',\n')}
};
// _i18n_unitWord(x, form, fallback): the unit's noun ('singular' or 'plural'); a unit the table does not hold keeps fallback()
function _i18n_unitWord(x, form, fallback) {
  var t = _I18N_UNIT_WORDS[_i18n_unitKey(x)];
  return (t && t[form] != null) ? t[form] : fallback();
}
// _i18n_unitCount(n, txt, x, fallback, isOne): a count and the unit noun as one plural phrase ("120 objects"); txt the count as the page
// prints it; isOne the site's English test (by default the plural, as the old code printed it), a language page choosing the form by the count
function _i18n_unitCount(n, txt, x, fallback, isOne) {
  var v = Number(n), one = !!isOne;
  return _i18n_byRow(_i18n_unitKey(x), {
${U6.map(([k, o, m]) => `    ${key(k)}: function () { return _i18n_pl(v, one, [txt], ${q('{0} ' + o)}, ${q('{0} ' + m)}); }`).join(',\n')}
  }, fallback);
}
// the head of the Total card's unit line (the allowances applied, by name; in a unit plan it counts the unit and names the unit design effect;
// attrition only when its rate is above 0), written whole where the line is built. It replaces _v9335_totalUnitLabel, which rewrote the
// line's English head afterwards: a translated line has no English head, and the head it compared stayed untranslated on a language page.
function _i18n_totalHead(I) {
  var drop = Number(I && I.dropRate) > 0, uw = _v9335_uw(I), dp = Number(I && I.DEFF_part);
  if (!uw) return drop ? 'cohort after DEFF, attrition' : 'cohort after DEFF';
  var sym = uw.sym.replace(/<[^>]+>/g, '').replace('Du', 'D_u'), andDeff = dp > 1;
  return _i18n_byRow(_i18n_unitKey(uw), {
${U6.map(([k, o, m]) => `    ${key(k)}: function () { return andDeff ? (drop ? \`${m} after the unit design effect \${sym} and DEFF, attrition\` : \`${m} after the unit design effect \${sym} and DEFF\`) : (drop ? \`${m} after the unit design effect \${sym}, attrition\` : \`${m} after the unit design effect \${sym}\`); }`).join(',\n')}
  }, function () { return uw.many + ' after the unit design effect ' + sym + (andDeff ? ' and DEFF' : '') + (drop ? ', attrition' : ''); });
}
// the row kind's code (CLASS, LABEL, BIN, ORDINAL, STRATUM) when w is that kind's #748 singular as this page writes it (in any language);
// '' otherwise
function _i18n_rowCodeOf(outcome, w) {
  var c = getShortageRowTerm(outcome), t = _I18N_ROW_WORDS[c];
  return (t && t.singular === w) ? c : '';
}
` + String.raw`// _i18n_unitTextKeyed(s, uw, mode, opts, hole): the text a writer wrote with "cases" (or "parts") for the counted unit, in a plan on a unit
// inside a part, as the unit's own text: the Results count cards and sticky labels (mode card, parts, explainer) and the monitoring card
// (monitor). A row of _I18N_UNIT_TEXT_ROWS is a writer's own text (a string, or a function of the text's holes) and the unit's text for
// each unit's code; a language build translates both alike, so a translated text is found by its translated template, never by an English
// word. A whole text is matched first (its holes the same way, one by one); a card that holds writers' texts (the monitoring card, an
// explainer with a note) has each one replaced where it stands; whatever no row writes goes through _v9335_unitText as before (on the
// English page every row gives exactly what that function gives).
var _I18N_UNIT_TEXT_RE = (typeof WeakMap === 'function') ? new WeakMap() : null;
function _i18n_unitRowRe(row) {
  var c = _I18N_UNIT_TEXT_RE ? _I18N_UNIT_TEXT_RE.get(row) : null;
  if (c) return c;
  var b = row[0], n = (typeof b === 'function') ? b.length : 0, args = [], i;
  for (i = 0; i < n; i++) args.push('\u0001' + i + '\u0002');
  var t = String((typeof b === 'function') ? b.apply(null, args) : b), order = [];
  var body = t.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&').replace(/\u0001(\d+)\u0002/g, function (m, k) { order.push(+k); return '([\\s\\S]*?)'; });
  // in a container a writer's text may stand with its first letter lowered (a label after a prefix: "Aided sensitivity (...)")
  var f0 = t.charAt(0), lo = f0.toLowerCase(), gb = (n && f0 !== lo && f0 === f0.toUpperCase()) ? '[' + f0 + lo + ']' + body.slice(1) : body;
  c = { n: n, order: order, lit: n ? null : t, a: n ? new RegExp('^' + body + '$') : null, g: n ? new RegExp(gb, 'g') : null, f0: f0, len: t.replace(/\u0001\d+\u0002/g, '').length };
  if (_I18N_UNIT_TEXT_RE) _I18N_UNIT_TEXT_RE.set(row, c);
  return c;
}
function _i18n_unitTextKeyed(s, uw, mode, opts, hole) {
  var old = function (t) { var r = _v9335_unitText(t, uw, opts || undefined); return (mode === 'explainer' && !hole) ? _v9335_unitExplainer(r, uw) : r; };
  if (!uw || typeof s !== 'string') return s;
  var rows = (typeof _I18N_UNIT_TEXT_ROWS !== 'undefined' && _I18N_UNIT_TEXT_ROWS[mode]) || [], k = _i18n_unitKey(uw);
  var d = (mode === 'explainer') ? (Number.isFinite(uw.D) ? uw.D.toFixed(2) : null) : '';
  if (!k || d === null || !rows.length) return old(s);
  var build = function (row, c, m) {
    var alt = row[1][k];
    if (alt === undefined) return null;
    if (typeof alt !== 'function') return alt;
    var args = [], i;
    for (i = 0; i < c.order.length; i++) args[c.order[i]] = _i18n_unitTextKeyed(m[i + 1], uw, mode, opts, true);
    return alt.apply(null, args.concat([uw.sym, d]));
  };
  var r, c, m, v;
  for (r = 0; r < rows.length; r++) {
    c = _i18n_unitRowRe(rows[r]);
    m = (c.lit != null) ? ((s === c.lit) ? [s] : null) : c.a.exec(s);
    if (m) { v = build(rows[r], c, m); if (v != null) return v; }
  }
  if (hole || (mode !== 'monitor' && mode !== 'explainer')) return old(s);
  var out = s, ord = rows.map(function (row) { return [row, _i18n_unitRowRe(row)]; }).sort(function (x, y) { return y[1].len - x[1].len; });
  ord.forEach(function (rc) {
    var row = rc[0], cc = rc[1], lv;
    if (cc.lit != null) { if (out.indexOf(cc.lit) >= 0) { lv = build(row, cc, [cc.lit]); if (lv != null) out = out.split(cc.lit).join(lv); } return; }
    cc.g.lastIndex = 0;
    out = out.replace(cc.g, function () { var w = build(row, cc, arguments), m0 = arguments[0]; if (w == null) return m0; return (m0.charAt(0) !== cc.f0 && typeof w === 'string') ? w.charAt(0).toLowerCase() + w.slice(1) : w; });
  });
  return old(out);
}
` + '/*__UNIT_TEXT_ROWS__*/\n';

// ---------------------------------------------------------------------------------------------------------------------------------------
// the sites: [what, anchor, replacement, count, test]. test = { mode, cases, pre, post }: 'expr' evaluates anchor and replacement as
// expressions, 'tpl' as template-literal bodies, 'frag' pads pre and post around a fragment that starts or ends inside a string literal,
// 'block' runs the old and the new code (ret: the variable it returns), 'custom' a function of its own.
const SITES = [];
const S = (what, anchor, repl, n, test) => SITES.push({ what, anchor, repl, n, test });
const expr = (cases) => ({ mode: 'expr', cases });
const tpl = (cases) => ({ mode: 'tpl', cases });
const frag = (pre, post, cases) => ({ mode: 'frag', pre, post, cases });
// the units of the test cases: every option of a unit inside a part, and one the tables do not hold
const WP = { object: ['object', 'objects'], cell: ['cell', 'cells'], 'patch-nonover': ['image patch', 'image patches'], 'patch-over': ['image patch', 'image patches'],
  wsi: ['whole slide image', 'whole slide images'], slide: ['slide', 'slides'], tissueblock: ['tissue block', 'tissue blocks'], crystal: ['crystal', 'crystals'] };
const CODES = Object.keys(WP);
const plan = (c, extra) => Object.assign({ unit: c, singular: WP[c][0], plural: WP[c][1], active: true, mu: 4, cv: 0, rho: 0.3, mix: 0.25, Du: 1.9, D: 1.9, Dmodel: 1.9, cls: null }, extra || {});
const uwOf = (c) => ({ one: WP[c][0], many: WP[c][1], code: c, sym: 'D<sub>u</sub>', D: 1.9, Du: 1.9 });
// the page's unit words of every unit, with their code and without it (a caller that built them itself), and none
const uwCases = (name) => [...CODES.flatMap((c) => [{ [name]: uwOf(c) }, { [name]: { one: WP[c][0], many: WP[c][1], sym: 'D<sub>u</sub>' } }]), { [name]: null }];
// every unit, crossed with each extra object of a list
const uCases = (name, extras = [{}], mk = plan) => CODES.flatMap((c) => extras.map((e) => Object.assign({ [name]: mk(c) }, e)));
const N = (k) => Number(k).toLocaleString('en-US');
const nf = { n: N };

// 0. the codes the phrases are chosen by: the page's unit words carry the unit's code
S('_v9335_uw: the unit words carry the unit code', "{ one: u.singular, many: u.plural, sym: (u.cls && u.cls.on) ? 'D' : 'D<sub>u</sub>', D: Number(u.D), Du: Number(u.Du) }",
  "{ one: u.singular, many: u.plural, sym: (u.cls && u.cls.on) ? 'D' : 'D<sub>u</sub>', D: Number(u.D), Du: Number(u.Du), code: u.unit }", 1, { mode: 'custom', run: testUw });
S('_v9335_uwNow: the unit words carry the unit code', '    return { one: nm[0], many: nm[1] };\n  } catch (_e) { return null; }',
  '    return { one: nm[0], many: nm[1], code: sel.value };   // #782: the unit\'s code chooses its phrases\n  } catch (_e) { return null; }', 1, { mode: 'covered', by: 'EA673 (the page reads the unit words and their code from the controls)' });

// 1. a unit inside a part: the notes of the clustered check and of the large-sample score rule (Parts card, Active formula, methods)
const INDEP = (x) => uPh(x, 'independent {u}', `'independent ' + ${x}.plural`);
S('large-sample rule (methods): the independent count', "n(ls.nLS) + ' independent ' + u.plural + ' ('",
  uPl('u', 'ls.nLS', 'n(ls.nLS)', '{0} independent {u1}', '{0} independent {u}', "n(ls.nLS) + ' independent ' + u.plural") + " + ' ('", 1, expr(uCases('u', [{ ls: { nLS: 1 } }, { ls: { nLS: 2345 } }]).map((e) => Object.assign(e, nf))));
S('large-sample rule (methods): a varying number per part', "' With a varying number of ' + u.plural + ' per part that count is a normal approximation, and under strong clustering the count of '",
  "' With a varying number of ' + " + uW('u', 'plural', 'u.plural') + " + ' per part that count is a normal approximation, and under strong clustering the count of '", 1, expr(uCases('u')));
S('large-sample rule (methods): equal yields per part', "' + n(Math.round(u.mu)) + ' ' + u.plural\n    + ' per part with the within-part correlation that gives the same design effect",
  "' + " + uCnt('u', 'Math.round(u.mu)', 'n(Math.round(u.mu))', "n(Math.round(u.mu)) + ' ' + u.plural") + "\n    + ' per part with the within-part correlation that gives the same design effect", 1,
  frag("'", "'", uCases('u', [{ n: N }, { n: N, u2: 1 }]).map((e) => { if (e.u2) { e.u = Object.assign({}, e.u, { mu: 1 }); delete e.u2; } return e; })));
S('the selected rule: those of independent units (three notes)', "are those of independent ' + u.plural + '.'", "are those of ' + " + INDEP('u') + " + '.'", 3, frag("'", '', uCases('u')));
S('large-sample rule (methods): the clustered score test', "the planned score test on clustered ' + u.plural\n    + ' does not follow the saw-tooth",
  "the planned score test on ' + " + uPh('u', 'clustered {u}', "'clustered ' + u.plural") + "\n    + ' does not follow the saw-tooth", 1, frag("'", "'", uCases('u')));
S('large-sample rule (methods): independent units at the first count', "are those of independent ' + u.plural + ' at the first count.'",
  "are those of ' + " + INDEP('u') + " + ' at the first count.'", 1, frag("'", '', uCases('u')));
S('Parts card: the large-sample count', "Number(ls.nLS).toLocaleString(SCOPE_NUM_LOCALE) + ' independent ' + u.plural + ' in place of '",
  uPl('u', 'Number(ls.nLS)', 'Number(ls.nLS).toLocaleString(SCOPE_NUM_LOCALE)', '{0} independent {u1}', '{0} independent {u}', "Number(ls.nLS).toLocaleString(SCOPE_NUM_LOCALE) + ' independent ' + u.plural") + " + ' in place of '", 1,
  expr(uCases('u', [{ ls: { nLS: 1 } }, { ls: { nLS: 2345 } }])));
// the parts of the check in words
S('the parts of the check: units of each class', "' parts of each class (' + n(r0.n) + ' ' + u.plural + ' of each class)'",
  "' parts of each class (' + " + uCnt('u', 'r0.n', 'n(r0.n)', "n(r0.n) + ' ' + u.plural") + " + ' of each class)'", 1, expr(uCases('u', [{ r0: { n: 1 } }, { r0: { n: 800 } }]).map((e) => Object.assign(e, nf))));
S('the parts of the check: units of the two classes', "' and ' + n(r1.n) + ' ' + u.plural + ')'",
  "' and ' + " + uCnt('u', 'r1.n', 'n(r1.n)', "n(r1.n) + ' ' + u.plural") + " + ')'", 1, expr(uCases('u', [{ r1: { n: 575 } }]).map((e) => Object.assign(e, nf))));
S('the parts of the check: units of each class or of the two classes', "((r0.n === r1.n) ? n(r0.n) + ' ' + u.plural + ' of each class' : n(r0.n) + ' and ' + n(r1.n) + ' ' + u.plural + ' of the two classes')",
  "((r0.n === r1.n) ? " + uCnt('u', 'r0.n', 'n(r0.n)', "n(r0.n) + ' ' + u.plural") + " + ' of each class' : n(r0.n) + ' and ' + " + uCnt('u', 'r1.n', 'n(r1.n)', "n(r1.n) + ' ' + u.plural") + " + ' of the two classes')", 1,
  expr(uCases('u', [{ r0: { n: 575 }, r1: { n: 575 } }, { r0: { n: 575 }, r1: { n: 1 } }]).map((e) => Object.assign(e, nf))));
// the line of the Active formula
const MHI = 'Math.max.apply(null, x.rows.map(r => r.mHi))';
S('clustered check (formula): units in every part', "'one class per part, ' + n(u.mu) + ' ' + u.plural + ' in every part'",
  "'one class per part, ' + " + uCnt('u', 'u.mu', 'n(u.mu)', "n(u.mu) + ' ' + u.plural") + " + ' in every part'", 1, expr(uCases('u').map((e) => Object.assign(e, nf))));
S('clustered check (formula): units of a class per part', `' to ' + n(${MHI}) + ' ' + u.plural + ' of a class per part'`,
  "' to ' + " + uCnt('u', MHI, `n(${MHI})`, `n(${MHI}) + ' ' + u.plural`) + " + ' of a class per part'", 1, expr(uCases('u', [{ x: { rows: [{ mHi: 1 }] } }, { x: { rows: [{ mHi: 3 }, { mHi: 9 }] } }]).map((e) => Object.assign(e, nf))));
S('clustered check (formula and methods): the critical count among the units', "' among ' + n(b.n) + ' ' + u.plural",
  "' among ' + " + uCnt('u', 'b.n', 'n(b.n)', "n(b.n) + ' ' + u.plural"), 2, expr(uCases('u', [{ b: { n: 1 } }, { b: { n: 1234 } }]).map((e) => Object.assign(e, nf))));
S('clustered check (formula): the random number of units of the class', "'; averaged over the random number of ' + u.plural + ' of the class (SD '",
  "'; averaged over the random number of ' + " + uW('u', 'plural', 'u.plural') + " + ' of the class (SD '", 1, expr(uCases('u')));
S('clustered check (formula and methods): more independent units', "' The committed design holds more independent ' + u.plural + ' than the",
  "' The committed design holds ' + " + uPh('u', 'more independent {u}', "'more independent ' + u.plural") + " + ' than the", 2, frag('', "'", uCases('u')));
// the methods sentences of the clustered check
S('clustered check (methods): independent, not clustered, units', "are those of independent ' + u.plural + ', not of the clustered ' + u.plural + ' of the plan.'",
  "are those of ' + " + INDEP('u') + " + ', not of ' + " + uPh('u', 'the clustered {u} of the plan', "'the clustered ' + u.plural + ' of the plan'") + " + '.'", 1, frag("'", '', uCases('u')));
S('clustered check (methods): the number of units per part varies', "'the number of ' + u.plural + ' per part varies (CV_u above 0)'",
  "'the number of ' + " + uW('u', 'plural', 'u.plural') + " + ' per part varies (CV_u above 0)'", 1, expr(uCases('u')));
S('clustered check (methods): the number of units per part is not whole', "'the number of ' + u.plural + ' per part is not a whole number'",
  "'the number of ' + " + uW('u', 'plural', 'u.plural') + " + ' per part is not a whole number'", 1, expr(uCases('u')));
S('clustered check (methods): a fixed whole number of units per part', "a fixed whole number of ' + u.plural + ' per part; it was not run here (",
  "a fixed whole number of ' + " + uW('u', 'plural', 'u.plural') + " + ' per part; it was not run here (", 2, frag("'", "'", uCases('u')));
S('clustered check (methods): every part holds units of one class', "'every part holds ' + u.plural + ' of one class, '",
  "'every part holds ' + " + uW('u', 'plural', 'u.plural') + " + ' of one class, '", 1, expr(uCases('u')));
S('clustered check (methods): units of both classes, and the units of a class', "'every part holds ' + u.plural + ' of both classes, and the ' + u.plural + ' of a class in the parts were given the yields",
  "'every part holds ' + " + uW('u', 'plural', 'u.plural') + " + ' of both classes, and ' + " + uPh('u', 'the {u} of a class', "'the ' + u.plural + ' of a class'") + " + ' in the parts were given the yields", 1, frag('', "'", uCases('u')));
S('clustered check (methods): units of a class per part (quantiles)', "' and ' + n(hi) + ' ' + u.plural + ' of a class per part).'",
  "' and ' + " + uCnt('u', 'hi', 'n(hi)', "n(hi) + ' ' + u.plural") + " + ' of a class per part).'", 1, expr(uCases('u', [{ hi: 1 }, { hi: 12 }]).map((e) => Object.assign(e, nf))));
S('clustered check (methods): the units given by the design effect', "', the whole parts that hold the ' + u.plural + ' given by the design effect, '",
  "', the whole parts that hold ' + " + uPh('u', 'the {u} given by the design effect', "'the ' + u.plural + ' given by the design effect'") + " + ', '", 1, expr(uCases('u')));
S('clustered check (methods): the number of units of a class is random', "' Because the classes are mixed within parts, the number of ' + u.plural + ' of a class in the study is random'",
  "' Because the classes are mixed within parts, the number of ' + " + uW('u', 'plural', 'u.plural') + " + ' of a class in the study is random'", 1, expr(uCases('u')));
S('the selected rule (methods): for independent units, the clustered units', "(cap ? 'For' : 'for') + ' independent ' + u.plural + (short ? ' ' : ' (before the within-part correlation; the test on the clustered ' + u.plural + ' of the plan is described below) ')",
  "(cap ? " + uPh('u', 'For independent {u}', "'For independent ' + u.plural") + " : " + uPh('u', 'for independent {u}', "'for independent ' + u.plural") + ") + (short ? ' ' : ' (before the within-part correlation; the test on ' + " +
  uPh('u', 'the clustered {u} of the plan', "'the clustered ' + u.plural + ' of the plan'") + " + ' is described below) ')", 1, expr(uCases('u', [{ cap: true, short: false }, { cap: false, short: true }, { cap: false, short: false }])));
S('enriched recruitment (methods): not the number of units of each class', "not the number of ' + u.plural + ' of each class, which is an expected count (see above)",
  "not the number of ' + " + uW('u', 'plural', 'u.plural') + " + ' of each class, which is an expected count (see above)", 1, frag("'", "'", uCases('u')));
S('enriched recruitment (methods): the units per part vary', "' (the ' + u.plural + ' per part vary, so the ' + u.plural + ' of a class are an expected count)'",
  "' (' + " + uPh('u', 'the {u} per part vary', "'the ' + u.plural + ' per part vary'") + " + ', so ' + " + uPh('u', 'the {u} of a class are an expected count', "'the ' + u.plural + ' of a class are an expected count'") + " + ')'", 1, expr(uCases('u')));

// the methods sentence of a unit plan (_v9332_methodsSentence)
S('unit plan (methods): the claim per unit, and the units per part', "'The claim is assessed per '+u.singular+', and each part contributes on average m_u = '+(Math.round(u.mu*100)/100).toLocaleString(SCOPE_NUM_LOCALE)+' '+(u.mu===1?u.singular:u.plural)",
  "'The claim is assessed per '+" + uW('u', 'singular', 'u.singular') + "+', and each part contributes on average m_u = '+" +
  uCnt('u', 'Math.round(u.mu*100)/100', '(Math.round(u.mu*100)/100).toLocaleString(SCOPE_NUM_LOCALE)', "(Math.round(u.mu*100)/100).toLocaleString(SCOPE_NUM_LOCALE)+' '+(u.mu===1?u.singular:u.plural)", 'u.mu===1'), 1,
  expr(uCases('u', [{ m: 1 }, { m: 2.5 }, { m: 12 }]).map((e) => { e.u = Object.assign({}, e.u, { mu: e.m }); delete e.m; return e; })));
S('unit plan (methods): results of units from the same part', "'. Results of '+u.plural+' from the same part were treated as correlated",
  "'. Results of '+" + uW('u', 'plural', 'u.plural') + "+' from the same part were treated as correlated", 1, frag('', "'", uCases('u')));
S("unit plan (methods): each unit's agreement with the reference", "' (with an imperfect reference, the correlation of each '+u.singular+'\\'s agreement with the reference)'",
  "' (with an imperfect reference, the correlation of '+" + uPh('u', "each {u1}'s agreement with the reference", "'each '+u.singular+'\\'s agreement with the reference'") + "+')'", 1, expr(uCases('u')));
S('unit plan (methods): the units of a part that share a class', "' (the default, which counts the '+u.plural+' of a part that share a class as one observation)'",
  "' (the default, which counts '+" + uPh('u', 'the {u} of a part that share a class', "'the '+u.plural+' of a part that share a class'") + "+' as one observation)'", 1, expr(uCases('u')));
S('unit plan (methods): the units of its own class', "' Each endpoint is measured on the '+u.plural+' of its own class (sensitivity) or of the other classes (specificity), so its design effect",
  "' Each endpoint is measured on '+" + uPh('u', 'the {u} of its own class', "'the '+u.plural+' of its own class'") + "+' (sensitivity) or of the other classes (specificity), so its design effect", 1, frag('', "'", uCases('u')));
S('unit plan (methods): the design effect of all units of a part', "' is the design effect of all '+u.plural+' of a part '+huCite",
  "' is the design effect of '+" + uPh('u', 'all {u} of a part', "'all '+u.plural+' of a part'") + "+' '+huCite", 1, expr(uCases('u', [{ huCite: '(Donner and Klar 2000)' }])));
S("unit plan (methods): a part's units", "', s is the expected share of a part\\'s '+u.plural+' on which the endpoint is measured, and ρ_mix = '",
  "', s is the expected share of '+" + uPh('u', "a part's {u}", "'a part\\'s '+u.plural") + "+' on which the endpoint is measured, and ρ_mix = '", 1, expr(uCases('u')));
S('unit plan (methods): two units of one part', "' is the correlation between the class membership of two '+u.plural+' of one part ('",
  "' is the correlation between the class membership of '+" + uPh('u', 'two {u} of one part', "'two '+u.plural+' of one part'") + "+' ('", 1, expr(uCases('u')));
S('unit plan (methods): the required number of independent units (class-specific)', "'). The required number of independent '+u.plural+' was multiplied by D = '",
  "'). The required number of '+" + INDEP('u') + "+' was multiplied by D = '", 1, expr(uCases('u')));
S('unit plan (methods): all the other units of a part', "classes the specificity of a class is measured on all the other '+u.plural+' of a part, and the larger",
  "classes the specificity of a class is measured on '+" + uPh('u', 'all the other {u} of a part', "'all the other '+u.plural+' of a part'") + "+', and the larger", 1, frag("'", "'", uCases('u')));
S('unit plan (methods): the number of units of each class is expected', "' With classes mixed within parts, the number of '+u.plural+' of each class in the study is an expected count, not a fixed one.'",
  "' With classes mixed within parts, the number of '+" + uW('u', 'plural', 'u.plural') + "+' of each class in the study is an expected count, not a fixed one.'", 1, expr(uCases('u')));
S('unit plan (methods): independent units, and all units of a part (common design effect)', "' The required number of independent '+u.plural+' was therefore multiplied by the design effect of all '+u.plural+' of a part, D_u = 1",
  "' The required number of '+" + INDEP('u') + "+' was therefore multiplied by the design effect of '+" + uPh('u', 'all {u} of a part', "'all '+u.plural+' of a part'") + "+', D_u = 1", 1, frag('', "'", uCases('u')));
S('unit plan (methods): all the units of a part for every endpoint', "' This common design effect counts all the '+u.plural+' of a part for every endpoint'",
  "' This common design effect counts '+" + uPh('u', 'all the {u} of a part', "'all the '+u.plural+' of a part'") + "+' for every endpoint'", 1, expr(uCases('u')));
S('unit plan (methods): a part holds units of several classes', "'; when a part holds '+u.plural+' of several classes it is an upper bound, not the smallest count.'",
  "'; when a part holds '+" + uW('u', 'plural', 'u.plural') + "+' of several classes it is an upper bound, not the smallest count.'", 1, expr(uCases('u')));
S('unit plan (methods): MCC or F1, the share of units of each class', "' With a varying number of '+u.plural+' per part the share of '+u.plural+' of each class in the study is random, so the '",
  "' With a varying number of '+" + uW('u', 'plural', 'u.plural') + "+' per part the share of '+" + uW('u', 'plural', 'u.plural') + "+' of each class in the study is random, so the '", 1, expr(uCases('u')));
S('unit plan (methods): analyzes the units with a GEE', "or analyzes the '+u.plural+' with a GEE or cluster-robust method",
  "or analyzes '+" + uPh('u', 'the {u}', "'the '+u.plural") + "+' with a GEE or cluster-robust method", 1, frag("'", "'", uCases('u')));
S('unit plan (methods): a reader-study case is one unit', "' In the reader study a case is one '+u.singular+': where this paragraph counts reader-study cases it counts '+u.plural+'.'",
  "' In the reader study a case is '+" + uPh('u', 'one {u1}', "'one '+u.singular") + "+': where this paragraph counts reader-study cases it counts '+" + uW('u', 'plural', 'u.plural') + "+'.'", 1, expr(uCases('u')));
S('unit plan (methods): the plan needs N units', "' The plan needs '+fN(N)+' '+u.plural+' from '",
  "' The plan needs '+" + uCnt('u', 'Math.ceil(Number(N)-1e-9)', 'fN(N)', "fN(N)+' '+u.plural") + "+' from '", 1,
  expr(uCases('u', [{ N: 1 }, { N: 1234.2 }]).map((e) => Object.assign(e, { fN: (x) => Math.ceil(Number(x) - 1e-9).toLocaleString('en-US') }))));
S('unit plan (methods): the unit-level claim; individual units', "' These operating characteristics concern the '+u.singular+'-level claim; accuracy for individual '+u.plural+' does not by itself establish",
  "' These operating characteristics concern '+" + uPh('u', 'the {u1}-level claim', "'the '+u.singular+'-level claim'") + "+'; accuracy for '+" + uPh('u', 'individual {u}', "'individual '+u.plural") + "+' does not by itself establish", 1, frag('', "'", uCases('u')));
// the Diagnostic unit explainer (a unit inside a part), the chart observations, the cards and the Active formula of a unit plan
S('Diagnostic unit explainer: planning in units', "' <strong>Planning in ' + _V9332_WITHIN_PART[sel][1] + ':</strong> set",
  "' <strong>' + " + uPh('sel', 'Planning in {u}', "'Planning in ' + _V9332_WITHIN_PART[sel][1]") + " + ':</strong> set", 1, frag('', "'", CODES.filter((c) => c !== 'crystal').map((c) => ({ sel: c }))));
S('Diagnostic unit explainer: accuracy for units', "Accuracy for ' + _V9332_WITHIN_PART[sel][1] + ' does not by itself establish",
  "Accuracy for ' + " + uW('sel', 'plural', '_V9332_WITHIN_PART[sel][1]') + " + ' does not by itself establish", 1, frag("'", "'", CODES.filter((c) => c !== 'crystal').map((c) => ({ sel: c }))));
S('continuous charts of a unit plan: the units of a part observation', "obs: 'parts (' + me + ' ' + u.plural + ' each; '",
  "obs: 'parts (' + " + uCnt('u', 'me', 'me', "me + ' ' + u.plural") + " + ' each; '", 1, frag('({ ', ' })', uCases('u', [{ me: 2 }, { me: 7 }])));
S('Approx. patients card: units per part', "' ' + u.plural + '/part (m_u), '", "' ' + " + uW('u', 'plural', 'u.plural') + " + '/part (m_u), '", 1, expr(uCases('u')));
S('Parts card: N units / m_u per part', "Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + u.plural + ' / ' + f(u.mu) + ' per part (m_u)'",
  uCnt('u', 'Math.ceil(Number(N) - 1e-9)', 'Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE)', "Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + u.plural") + " + ' / ' + f(u.mu) + ' per part (m_u)'", 1,
  expr(uCases('u', [{ N: 1 }, { N: 2345.4 }]).map((e) => Object.assign(e, { f: (x) => (Math.round(x * 100) / 100).toLocaleString('en-US') }))));
S('sticky patients tile tooltip: the parts hold the N units', "' parts hold the ' + Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + u.plural + ' ('",
  "' parts hold ' + " + uPl('u', 'Math.ceil(Number(N) - 1e-9)', 'Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE)', 'the {0} {u1}', 'the {0} {u}', "'the ' + Math.ceil(Number(N) - 1e-9).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + u.plural") + " + ' ('", 1,
  expr(uCases('u', [{ N: 1 }, { N: 2345 }])));
S('operating-point methodology: independent-equivalent evaluable units', "independent-equivalent evaluable ${(inputs && inputs._v9332_unit && inputs._v9332_unit.active) ? inputs._v9332_unit.plural : 'cases'}",
  "independent-equivalent evaluable ${(inputs && inputs._v9332_unit && inputs._v9332_unit.active) ? " + uW('inputs._v9332_unit', 'plural', 'inputs._v9332_unit.plural') + " : 'cases'}", 1,
  tpl([...uCases('inputs', [{}], (c) => ({ _v9332_unit: plan(c) })), { inputs: { _v9332_unit: plan('object', { active: false }) } }, { inputs: null }].map((e) => Object.assign(e, { _v9327_opSpecS: { hybrid: false } }))));
S('continuous monitoring context: the per-unit charts', "its per-${_V9335_UW ? _V9335_UW.one : 'case'} charts detect",
  "its ${_V9335_UW ? " + uPh('_V9335_UW', 'per-{u1} charts', "'per-' + _V9335_UW.one + ' charts'") + " : 'per-case charts'} detect", 1, tpl(uwCases('_V9335_UW')));
S('Results note "Why the ÷(N−1)?": the units of the other classes', "${_V9335_UW ? _V9335_UW.many : 'patients'}",
  "${_V9335_UW ? " + uW('_V9335_UW', 'plural', '_V9335_UW.many') + " : 'patients'}", 6, tpl(uwCases('_V9335_UW')));
S('floor tooltip and interval-slider notes: evaluable or expected units', "${_V9335_UW ? _V9335_UW.many : 'cases'}",
  "${_V9335_UW ? " + uW('_V9335_UW', 'plural', '_V9335_UW.many') + " : 'cases'}", 6, tpl(uwCases('_V9335_UW')));
S('collection-target card (multi-label): units to procure per class', "(inputs._v9332_unit.plural + ' to procure per class (Total ÷ N)')",
  "(" + uW('inputs._v9332_unit', 'plural', 'inputs._v9332_unit.plural') + " + ' to procure per class (Total ÷ N)')", 1, expr(uCases('inputs', [{}], (c) => ({ _v9332_unit: plan(c) }))));
S('per-class card: independent units per class needed', "'independent ' + inputs._v9332_unit.plural + ' per class needed (before the design effect '",
  uPh('inputs._v9332_unit', 'independent {u} per class needed', "'independent ' + inputs._v9332_unit.plural + ' per class needed'") + " + ' (before the design effect '", 1, expr(uCases('inputs', [{}], (c) => ({ _v9332_unit: plan(c) }))));
S('periodic cadence formula: N units / m_u', "${Math.ceil(_nUnits9333 - 1e-9).toLocaleString(SCOPE_NUM_LOCALE)} ${_u9333c.plural} / m_u = ",
  "${" + uCnt('_u9333c', 'Math.ceil(_nUnits9333 - 1e-9)', 'Math.ceil(_nUnits9333 - 1e-9).toLocaleString(SCOPE_NUM_LOCALE)', "Math.ceil(_nUnits9333 - 1e-9).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + _u9333c.plural") + "} / m_u = ", 1,
  tpl(uCases('_u9333c', [{ _nUnits9333: 1 }, { _nUnits9333: 4567.3 }])));
S('unit formula addendum: N units', "N = ${_N.toLocaleString(SCOPE_NUM_LOCALE)} ${_u9332.plural}; parts",
  "N = ${" + uCnt('_u9332', '_N', '_N.toLocaleString(SCOPE_NUM_LOCALE)', "_N.toLocaleString(SCOPE_NUM_LOCALE) + ' ' + _u9332.plural") + "}; parts", 1, tpl(uCases('_u9332', [{ _N: 1 }, { _N: 4567 }])));
S('unit formula addenda: Units (the unit)', '>Units (${_u9332.plural}): DEFF = D',
  ">${" + uPh('_u9332', 'Units ({u})', "'Units (' + _u9332.plural + ')'") + "}: DEFF = D", 2, tpl(uCases('_u9332')));
S('periodic interval slider: the accrual rate in units per part', "('about ' + (Math.round(Number(rate) * 100) / 100).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + uw.many + ' per part')",
  "(" + uPl('uw', 'Math.round(Number(rate) * 100) / 100', '(Math.round(Number(rate) * 100) / 100).toLocaleString(SCOPE_NUM_LOCALE)', 'about {0} {u1} per part', 'about {0} {u} per part',
    "'about ' + (Math.round(Number(rate) * 100) / 100).toLocaleString(SCOPE_NUM_LOCALE) + ' ' + uw.many + ' per part'") + ")", 1,
  expr(CODES.flatMap((c) => [1, 2.345, 12.3].map((rate) => ({ uw: uwOf(c), rate })))));
S('Total card unit line: its head written whole (Autonomous FDA and CAP)', "result.totalLabel = 'cohort after DEFF, attrition' + (appliesEpsilonInflation",
  "result.totalLabel = _i18n_totalHead(inputs) + (appliesEpsilonInflation", 2, { mode: 'custom', run: testTotalHead });
S('Total card unit line: the rewrite of its English head is no longer needed', "  result.totalLabel = _v9335_totalUnitLabel(result.totalLabel, inputs);   // v93.35 (#537): the allowances applied, by name (the card and the Download carry the same line)\n",
  "  // #782: the Total card's unit line (the allowances applied, by name; the card and the Download carry the same line) is written whole where it is built (_i18n_totalHead)\n", 1,
  { mode: 'covered', by: 'the Total card unit line head written whole (its test compares with _v9335_totalUnitLabel of 93.39)' });
const TUL_OLD = "// the Total card's unit line: the allowances that were applied, by name. In a unit plan it counts the unit and names the unit design\n// effect; attrition and the calibration reservation are named only when their rate is above 0 (the line said \"attrition\" at a rate of 0).\nfunction _v9335_totalUnitLabel(label, I) {\n" +
  "  if (typeof label !== 'string' || label.indexOf('cohort after DEFF, attrition') !== 0) return label;\n  const rest = label.slice('cohort after DEFF, attrition'.length), drop = Number(I && I.dropRate) > 0, uw = _v9335_uw(I), dp = Number(I && I.DEFF_part);\n" +
  "  const head = uw ? (uw.many + ' after the unit design effect ' + uw.sym.replace(/<[^>]+>/g, '').replace('Du', 'D_u') + ((dp > 1) ? ' and DEFF' : '')) : 'cohort after DEFF';\n  return head + (drop ? ', attrition' : '') + rest;\n}\n";
S('Total card unit line: _v9335_totalUnitLabel removed (its one caller is converted)', TUL_OLD,
  "// #782: _v9335_totalUnitLabel (the rewrite of the Total card's unit line) is removed: the line is written whole where it is built (_i18n_totalHead).\n", 1,
  { mode: 'covered', by: 'the Total card unit line head written whole' });
S('methods: enriched recruitment screens the units', "? _uw9335r.many : _i18n_methodsCountNoun(_oc9304)",
  "? " + uW('_uw9335r', 'plural', '_uw9335r.many') + " : _i18n_methodsCountNoun(_oc9304)", 1,
  frag("(_uw9335r && _oc9304!=='prognostic-time-to-event' ", ')', [...CODES.map((c) => ({ _uw9335r: uwOf(c), _oc9304: 'single' })), { _uw9335r: null, _oc9304: 'single' }, { _uw9335r: uwOf('cell'), _oc9304: 'prognostic-time-to-event' }]));
// the methods paragraph of a continuous monitoring design on units (the unit read from the controls, as the paragraph's other unit words)
S('monitoring methods: the unit of the part-level charts', "{ const pp=(D.charts||[]).filter(c=>c.perPart), un=spec&&spec.unit;",
  "{ const pp=(D.charts||[]).filter(c=>c.perPart), un=spec&&spec.unit, unk=(typeof _v9335_uwNow==='function')?_v9335_uwNow():null;   // #782: the unit's code chooses its words", 1,
  { mode: 'covered', by: 'the five monitoring-methods sites below (their unit is this unk) and EA673' });
const UNK = (c) => ({ unk: uwOf(c), un: { plural: WP[c][1], singular: WP[c][0] } });
S('monitoring methods: the claim is made on units inside parts', "chartTxt+='. The claim is made on '+un.plural+' inside parts, so '",
  "chartTxt+='. The claim is made on '+" + uW('unk', 'plural', 'un.plural') + "+' inside parts, so '", 1, { mode: 'block', ret: 'chartTxt', cases: CODES.map((c) => Object.assign({ chartTxt: '' }, UNK(c))) });
S('monitoring methods: two or more units per part', "'each chart whose class holds two or more '+un.plural+' per part'",
  "'each chart whose class holds two or more '+" + uW('unk', 'plural', 'un.plural') + "+' per part'", 1, expr(CODES.map(UNK)));
S('monitoring methods: the correct calls among its m_e units', "'the number of correct calls among its m_e '+un.plural+' (m_e = m_u",
  "'the number of correct calls among '+" + uPh('unk', 'its m_e {u}', "'its m_e '+un.plural") + "+' (m_e = m_u", 1, frag('', "'", CODES.map(UNK)));
S("monitoring methods: the mean of its m_e units' differences", "'the mean of its m_e '+un.plural+'\\u0027 differences, whose",
  "'the mean of '+" + uPh('unk', "its m_e {u}' differences", "'its m_e '+un.plural+'\\u0027 differences'") + "+', whose", 1, frag('', "'", CODES.map(UNK)));
S('monitoring methods: run lengths reported in units', "'; the average run lengths are counted in parts and reported in '+un.plural+' (× m_u = '",
  "'; the average run lengths are counted in parts and reported in '+" + uW('unk', 'plural', 'un.plural') + "+' (× m_u = '", 1, expr(CODES.map(UNK)));
// the Results floors note (Autonomous FDA): one sentence per unit where it is built (it was rewritten by _v9335_unitText afterwards)
const FLOOR_OLD = "_v9335_unitText('Floors: ' + Math.max(diagnosticUnitsFloor, floor) + ' evaluable cases per class with a ' + Math.max(0, inputs.diagnosticUnitsTotalCohortFloor ?? 60) + '-case total', _V9335_UW)";
const FLOOR_NEW = '(_V9335_UW ? ' + `_i18n_byRow(_i18n_unitKey(_V9335_UW), { ${U6.map(([k, o, m]) => `${key(k)}: () => \`Floors: \${Math.max(diagnosticUnitsFloor, floor)} evaluable ${m} per class with a \${Math.max(0, inputs.diagnosticUnitsTotalCohortFloor ?? 60)}-${o} total\``).join(', ')} }, () => ${FLOOR_OLD})` +
  " : 'Floors: ' + Math.max(diagnosticUnitsFloor, floor) + ' evaluable cases per class with a ' + Math.max(0, inputs.diagnosticUnitsTotalCohortFloor ?? 60) + '-case total')";
S('Results floors note: one sentence per unit', FLOOR_OLD, FLOOR_NEW, 1,
  expr(uwCases('_V9335_UW').flatMap((e) => [{ diagnosticUnitsFloor: 30, floor: 50, inputs: { diagnosticUnitsTotalCohortFloor: 60 } }, { diagnosticUnitsFloor: 30, floor: 10, inputs: {} }].map((x) => Object.assign({}, e, x)))));
// the "≈" tooltip of #780: its unit phrases chosen by the unit's code (its English singular is translated on a language page for three units)
const TIPW = [['', 'samples', 'part'], ...U6.map(([k, o, m]) => [k, m, o])];
S('the "≈" tooltip (#780): the unit read by its code', "  const uw = (_V9335_UW ? _V9335_UW.one : '');\n  return `<strong>Why the value shows",
  "  const uw = (_V9335_UW ? (_i18n_unitKey(_V9335_UW) || '-') : '');   // #782: the unit's code (its English word is translated on a language page)\n  return `<strong>Why the value shows", 1,
  { mode: 'covered', by: 'the whole tooltip function, old against new (the next site)' });
S('the "≈" tooltip (#780): whole units, keyed by code', "_i18n_byRow(uw, { '': 'whole samples', object: 'whole objects', cell: 'whole cells', 'image patch': 'whole image patches', 'whole slide image': 'whole whole slide images', slide: 'whole slides', 'tissue block': 'whole tissue blocks' }, () => ('whole ' + (_V9335_UW ? _V9335_UW.many : 'samples')))",
  "_i18n_byRow(uw, { " + TIPW.map(([k, m]) => `${key(k)}: ${q('whole ' + m)}`).join(', ') + " }, () => ('whole ' + (_V9335_UW ? _V9335_UW.many : 'samples')))", 1, { mode: 'custom', run: testTip });
S('the "≈" tooltip (#780): a fractional unit, keyed by code', "_i18n_byRow(uw, { '': 'samples (you can&#39;t collect a fractional part)', object: 'objects (you can&#39;t collect a fractional object)', cell: 'cells (you can&#39;t collect a fractional cell)', 'image patch': 'image patches (you can&#39;t collect a fractional image patch)', 'whole slide image': 'whole slide images (you can&#39;t collect a fractional whole slide image)', slide: 'slides (you can&#39;t collect a fractional slide)', 'tissue block': 'tissue blocks (you can&#39;t collect a fractional tissue block)' }",
  "_i18n_byRow(uw, { " + TIPW.map(([k, m, o]) => `${key(k)}: ${q(m + ' (you can&#39;t collect a fractional ' + o + ')')}`).join(', ') + " }", 1,
  { mode: 'covered', by: 'the whole tooltip function, old against new (the previous site)' });

// 2. the Diagnostic unit field (18 options)
const DU = [['part', 'parts'], ['tissueblock', 'blocks'], ['slide', 'slides'], ['wsi', 'whole slide images'], ['patch-nonover', 'image patches'], ['patch-over', 'image patches'], ['object', 'objects'], ['cell', 'cells'],
  ['patient', 'patients'], ['specimen', 'specimens'], ['sample', 'samples'], ['aliquot', 'aliquots'], ['assay', 'tests'], ['exam', 'exams'], ['case', 'cases'], ['procedure', 'procedures'], ['problem', 'problems'], ['encounter', 'encounters']];
const DU_OLD = "    const _map = {\n      'part': 'parts', 'tissueblock': 'blocks', 'slide': 'slides', 'wsi': 'whole slide images',\n      'patch-nonover': 'image patches', 'patch-over': 'image patches', 'object': 'objects', 'cell': 'cells',\n" +
  "      'patient': 'patients', 'specimen': 'specimens', 'sample': 'samples', 'aliquot': 'aliquots',\n      'assay': 'tests', 'exam': 'exams', 'case': 'cases', 'procedure': 'procedures',\n      'problem': 'problems', 'encounter': 'encounters'\n    };\n" +
  "    const _v = _el.value;\n    if (Object.prototype.hasOwnProperty.call(_map, _v)) return _map[_v];";
const DU_NEW = "    // #782: each plural is a word a language build translates (it reads the values of \"plural\"); the keys stay the option values\n    const _map = {\n" +
  [0, 4, 8, 12, 16].map((i) => '      ' + DU.slice(i, i + 4).map(([k, p]) => `${q(k)}: { plural: ${q(p)} }`).join(', ')).join(',\n') + "\n    };\n" +
  "    const _v = _el.value;\n    if (Object.prototype.hasOwnProperty.call(_map, _v)) return _map[_v].plural;";
S('Hybrid prognostic table: the Diagnostic unit plurals of its five count headers', DU_OLD, DU_NEW, 1,
  { mode: 'block', ret: null, cases: [...DU.map(([k]) => ({ _el: { value: k } })), { _el: { value: 'other' } }] });
const TC_A = ['Total cohort (parts): the Autonomous label', "`Total cohort${_suffix}`", "(_plural ? `Total cohort (${_plural})` : 'Total cohort')", (p) => ({ _plural: p, _suffix: p ? ` (${p})` : '' }), ['parts', 'image patches (non-overlapping)', '']];
const TC_P = ['Total cohort (parts): the prognostic label', "`Total cohort${_suffix}`", "(_plural ? `Total cohort (${_plural.toLowerCase()})` : 'Total cohort')", (p) => ({ _plural: p, _suffix: p ? ` (${p.toLowerCase()})` : '' }), ['Patients', 'Image patches (overlapping)', undefined]];
const tcTest = ([, a, b, mk, list]) => ({ mode: 'custom', run: (_, run) => list.map((p) => [run('return ' + a + ';', mk(p)), run('return ' + b + ';', mk(p)), String(p)]) });
S('Total Cohort card: "Total cohort (parts)" one text (Autonomous label)', ": " + TC_A[1] + "), v9339", ": " + TC_A[2] + "), v9339", 1, tcTest(TC_A));
S('Total Cohort card: "Total cohort (parts)" one text (prognostic label)', "value: " + TC_P[1] + " } });", "value: " + TC_P[2] + " } });", 1, tcTest(TC_P));
// the prognostic and per-row unit lines: the Diagnostic unit's plural and the row phrase are one text (a translation orders them)
const RW5 = ['class', 'label', 'ordinal-level', 'segment', 'stratum'];
const RAREST = { class: 'of the rarest class', label: 'of the rarest label', 'ordinal-level': 'of the rarest ordinal-level', segment: 'of the rarest segment', stratum: 'of the rarest stratum' };
const PROCURE = { class: 'to actually procure, per class', label: 'to actually procure, per label', 'ordinal-level': 'to actually procure, per ordinal-level', segment: 'to actually procure, per segment', stratum: 'to actually procure, per stratum' };
const P_OLD = "value: `${_v9157_unitPlural} ${_i18n_byRow(_v9157_classWord, { stratum: _i18n_unitLabel('stratum', 'rarest') }, () => `of the rarest ${_v9157_classWord}`)}`";
S('prognostic unit line: units of the rarest stratum', P_OLD,
  "value: " + rPh('_v9157_classWord', [['stratum', '() => `${_v9157_unitPlural} of the rarest stratum`']], P_OLD.slice('value: '.length)), 1,
  frag('({ ', ' })', ['stratum', 'class'].map((w) => ({ _v9157_classWord: w, _v9157_unitPlural: 'patients' }))));
const P2_OLD = "value: `${_v9157_unitPlural} ${_i18n_byRow(_v9157_classWord, { stratum: _i18n_unitLabel('stratum', 'procure') }, () => `to actually procure, per ${_v9157_classWord}`)}`";
S('prognostic unit line: units to procure per stratum', P2_OLD,
  "value: " + rPh('_v9157_classWord', [['stratum', '() => `${_v9157_unitPlural} to actually procure, per stratum`']], P2_OLD.slice('value: '.length)), 1,
  frag('({ ', ' })', ['stratum', 'class'].map((w) => ({ _v9157_classWord: w, _v9157_unitPlural: 'patients' }))));
S('per-row unit line: units of the rarest row', "value: `${_plural} ${_i18n_unitLabel(_classWord, 'rarest')}`",
  "value: " + rPh('_classWord', RW5.map((w) => [w, '() => `${_plural} ' + RAREST[w] + '`']), "`${_plural} ${_i18n_unitLabel(_classWord, 'rarest')}`"), 1,
  frag('({ ', ' })', [...RW5, 'crystal'].map((w) => ({ _classWord: w, _plural: 'parts' }))));
S('per-row unit line: units to procure per row', "value: `${_plural} ${_i18n_unitLabel(_classWord, 'procure')}`",
  "value: " + rPh('_classWord', RW5.map((w) => [w, '() => `${_plural} ' + PROCURE[w] + '`']), "`${_plural} ${_i18n_unitLabel(_classWord, 'procure')}`"), 1,
  frag('({ ', ' })', [...RW5, 'crystal'].map((w) => ({ _classWord: w, _plural: 'parts' }))));

// 3. the reader-study trade-off slider: the possessives after the row word (a binding row exists only in a binned design; 'row' otherwise)
S('trade-off slider: the row kind\'s code', "  const _rowTerm = (bindingRow && bindingRow.term) ? bindingRow.term : 'row';\n",
  "  const _rowTerm = (bindingRow && bindingRow.term) ? bindingRow.term : 'row';\n  const _rtK9 = (_rowTerm === 'row') ? 'row' : _i18n_rowCodeOf(last && last.outcome, _rowTerm);   // #782: the possessives below are phrases chosen by this code\n", 1,
  { mode: 'custom', run: testRowKey });
const BR = (fn) => [['BIN', fn('bin')], ['row', fn('row')]];
const slCases = (extra) => [{ _rtK9: 'BIN', _rowTerm: 'bin' }, { _rtK9: 'row', _rowTerm: 'row' }, { _rtK9: '', _rowTerm: 'clase' }].map((e) => Object.assign(e, extra || {}));
S("trade-off slider: the row's own cases", "`the ${_rowTerm}'s own cases`", rPh('_rtK9', BR((w) => q(`the ${w}'s own cases`)), "`the ${_rowTerm}'s own cases`"), 1, expr(slCases()));
for (const [what, tail] of [['share s', "'s share s = ${_sh.toFixed(2)} of the cohort`"], ['pre-assigned collection', "'s pre-assigned reader collection, ${Math.round(_sh * 100)}% of the cohort`"], ['routed share', "'s routed share s·Q = ${_sh.toFixed(2)} of the cohort`"]]) {
  const old = '`${_rowTerm} #${(_arm.bindRow || 0) + 1}' + tail;
  S(`trade-off slider: row #k's ${what}`, old, rPh('_rtK9', BR((w) => '() => `' + w + ' #${(_arm.bindRow || 0) + 1}' + tail), old), 1, expr(slCases({ _arm: { bindRow: 2 }, _sh: 0.3456 })));
}
S("trade-off slider: the binding row's n (two labels)", "`binding ${_rowTerm}'s`", rPh('_rtK9', BR((w) => q(`binding ${w}'s`)), "`binding ${_rowTerm}'s`"), 2, expr(slCases()));
S("trade-off slider: the binding row's reader claim reads", "the binding ${_rowTerm}'s reader claim reads <strong>",
  "${" + rPh('_rtK9', BR((w) => q(`the binding ${w}'s reader claim reads`)), "`the binding ${_rowTerm}'s reader claim reads`") + "} <strong>", 1, tpl(slCases()));
const SPLIT_OLD = "this splits the total at the ${_rowTerm}s' design shares, which are not the counts you entered; the binding-${_rowTerm} view reads ${_rowTerm} #${(_arm.bindRow || 0) + 1}'s own Available";
S("trade-off slider: the rows' design shares, row #k's own Available", SPLIT_OLD,
  "${" + rPh('_rtK9', BR((w) => '() => `this splits the total at the ' + w + "s' design shares, which are not the counts you entered; the binding-" + w + ' view reads ' + w + " #${(_arm.bindRow || 0) + 1}'s own Available`"), '`' + SPLIT_OLD + '`') + '}', 1,
  tpl(slCases({ _arm: { bindRow: 1 } })));
S("trade-off slider: each row's cases enter its own claim", "`Each ${_rowTerm}'s cases enter its own reader claim, each read by every reader, so the `",
  rPh('_rtK9', BR((w) => q(`Each ${w}'s cases enter its own reader claim, each read by every reader, so the `)), "`Each ${_rowTerm}'s cases enter its own reader claim, each read by every reader, so the `"), 1, expr(slCases()));
S("trade-off slider: every row's own claim must be met", "`every ${_rowTerm}'s own claim must be met`",
  rPh('_rtK9', BR((w) => q(`every ${w}'s own claim must be met`)), "`every ${_rowTerm}'s own claim must be met`"), 1, expr(slCases()));

// 5. the fallback callers of _v9335_unitText (the ticket's item 1, extended): the Results count cards and sticky labels, the cohort
// explainer and the monitoring card read the unit's text from a table of their writers' texts (_I18N_UNIT_TEXT_ROWS, built below from the
// writers' own source and the page's own _v9335_unitText); the methods floor, lifted-cohort and dropout sentences take the unit's phrases
// where they are built (their guideline quotations keep "cases"); the MRMC divisibility tooltip takes the unit's word.
S('Results count cards and sticky labels: the unit text by the writer\'s template', "    let v = _v9335_unitText(p.value, uw, { parts: k === 2 });\n    if (k === 3) v = _v9335_unitExplainer(v, uw);",
  "    let v = _i18n_unitTextKeyed(p.value, uw, (k === 3) ? 'explainer' : ((k === 2) ? 'parts' : 'card'), { parts: k === 2 }, false);   // #782: by the writer's text, in any language", 1,
  { mode: 'covered', by: 'the row table against _v9335_unitText (every row, unit and mode) and the recorded card texts of 31 unit-plan designs' });
S('monitoring card: the unit text by the writers\' templates', "  container.innerHTML = _V9335_UW ? _v9335_unitText(html, _V9335_UW) : html;",
  "  container.innerHTML = _V9335_UW ? _i18n_unitTextKeyed(html, _V9335_UW, 'monitor', null, false) : html;   // #782: by the writers' texts, in any language", 1,
  { mode: 'covered', by: 'the row table against _v9335_unitText and the recorded monitoring cards' });
S('MRMC divisibility tooltip: the unit\'s word', "To allocate a whole number of ${_V9335_UW ? _V9335_UW.many : 'samples'} per unit",
  "To allocate a whole number of ${_V9335_UW ? " + uW('_V9335_UW', 'plural', '_V9335_UW.many') + " : 'samples'} per unit", 1, tpl(uwCases('_V9335_UW')));
// the methods paragraph: a unit plan's floor, lifted-cohort and dropout sentences (the default sentence is kept as it is)
const UWM = '_v9335_uw(inputs)';
const inpCases = (extra) => [...CODES.map((c) => ({ inputs: { _v9332_unit: plan(c) } })), { inputs: { _v9332_unit: null } }].map((e) => Object.assign(e, extra || {}));
S('methods (dropout): rounded up to a whole unit', "const _ru18=(_u18&&(N>1||outcome==='prognostic-time-to-event'))?(', each '+_u18+'\\'s count rounded up to a whole '+(outcome==='prognostic-time-to-event'?'patient':'case')):', rounded up to a whole case';",
  "const _ru18=(" + UWM + "&&outcome!=='prognostic-time-to-event')?((_u18&&N>1)?(', each '+_u18+'\\'s count '+" + uPh(UWM, 'rounded up to a whole {u1}', "'rounded up to a whole case'") + "):(', '+" + uPh(UWM, 'rounded up to a whole {u1}', "'rounded up to a whole case'") +
  ")):((_u18&&(N>1||outcome==='prognostic-time-to-event'))?(', each '+_u18+'\\'s count rounded up to a whole '+(outcome==='prognostic-time-to-event'?'patient':'case')):', rounded up to a whole case');", 1,
  { postUnit: true, mode: 'block', ret: '_ru18', cases: inpCases().flatMap((e) => ['single', 'multi', 'prognostic-time-to-event'].flatMap((outcome) => [1, 3].map((N) => Object.assign({}, e, { outcome, N, _u18: outcome === 'multi' ? 'label' : 'class' })))) });
S('methods (floors): a count per row', "_it.push(_f+' cases per '+_u);",
  "_it.push(" + UWM + "?(" + uCnt(UWM, '_f', '_f', "_f+' cases'") + "+_i18n_perUnit(_u)):(_f+' cases per '+_u));", 1, { postUnit: true, mode: 'block', ret: '_it', cases: inpCases({ _f: 30, _u: 'class', _it: [] }) });
S('methods (floors): positive and negative counts per row', "_it.push(_fp+' positive and '+_fn+' negative cases per '+_u);",
  "_it.push(" + UWM + "?(" + uPl(UWM, '_fn', '_fp, _fn', '{0} positive and {1} negative {u1}', '{0} positive and {1} negative {u}', "_fp+' positive and '+_fn+' negative cases'") + "+_i18n_perUnit(_u)):(_fp+' positive and '+_fn+' negative cases per '+_u));", 1,
  { postUnit: true, mode: 'block', ret: '_it', cases: inpCases({ _fp: 50, _fn: 50, _u: 'label', _it: [] }) });
S('methods (floors): the total count', "_it.push(_ft9308+' cases in total');",
  "_it.push(" + UWM + "?" + uPl(UWM, '_ft9308', '_ft9308', '{0} {u1} in total', '{0} {u} in total', "_ft9308+' cases in total'") + ":(_ft9308+' cases in total'));", 2,
  { postUnit: true, mode: 'block', ret: '_it', cases: inpCases({ _ft9308: 60, _it: [] }) });
S('methods (floors): a count per category', "_it.push(floor+' cases per category');",
  "_it.push(" + UWM + "?" + uPl(UWM, 'floor', 'floor', '{0} {u1} per category', '{0} {u} per category', "floor+' cases per category'") + ":(floor+' cases per category'));", 1,
  { postUnit: true, mode: 'block', ret: '_it', cases: inpCases({ floor: 30, _it: [] }) });
// a sentence of the methods paragraph is replaced whole: a unit plan takes one message per unit (the whole sentence, so a language orders
// it freely), every other design the original expression, unchanged
const ARG = (old) => old.replace(/^parts\.push\(/, '(').replace(/\);$/, ')');   // the sentence's own expression: a unit outside the table keeps it
const MW = (old, msg) => old.replace(/^parts\.push\(/, 'parts.push(' + UWM + '?' + msg + ':(').replace(/\);$/, '));');
const HEAD_A = "parts.push('Operational minimums of evaluable cases were applied'+_arm9308+' '+_pre9308+': '+_list9308(_it)+(_Lf9308._v9156_composite_floor_applied?' (they set the cohort)':'')+(_nat9314?'; under natural sampling each '+_u+'\\'s positives and negatives are its share of the cohort, so the per-'+_u+' minimum applies to the rarest '+_u+' or side':'')+'.'+_att);";
S('methods (floors): the sentence of the minimums (classes and labels)', HEAD_A,
  MW(HEAD_A, uTp(UWM, ['Operational minimums of evaluable {u} were applied', { h: '_arm9308' }, ' ', { h: '_pre9308' }, ': ', { h: '_list9308(_it)' }, { h: "(_Lf9308._v9156_composite_floor_applied?' (they set the cohort)':'')" },
    { h: "(_nat9314?'; under natural sampling each '+_u+'\\'s positives and negatives are its share of the cohort, so the per-'+_u+' minimum applies to the rarest '+_u+' or side':'')" }, '.', { h: '_att' }], ARG(HEAD_A))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => [true, false].flatMap((nat) => [true, false].map((cf) => Object.assign({}, e, { parts: [], _arm9308: ' before the design effect', _pre9308: 'and dropout',
    _list9308: (a) => a.join(' and '), _it: ['30 cases per class', '60 cases in total'], _Lf9308: { _v9156_composite_floor_applied: cf }, _nat9314: nat, _u: 'class', _att: ' (Evans 2022)' })))) });
const HEAD_B = "parts.push('Operational minimums of evaluable cases were applied'+_arm9308+' '+_pre9308+': '+_list9308(_it)+(_Lf9308._v9156_composite_floor_applied?' (they set the cohort)':'')+'.'+_att9308(_i18n_methodsRowNoun('ordinal'),false));";
S('methods (floors): the sentence of the minimums (ordinal)', HEAD_B,
  MW(HEAD_B, uTp(UWM, ['Operational minimums of evaluable {u} were applied', { h: '_arm9308' }, ' ', { h: '_pre9308' }, ': ', { h: '_list9308(_it)' }, { h: "(_Lf9308._v9156_composite_floor_applied?' (they set the cohort)':'')" }, '.',
    { h: "_att9308(_i18n_methodsRowNoun('ordinal'),false)" }], ARG(HEAD_B))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => [true, false].map((cf) => Object.assign({}, e, { parts: [], _arm9308: '', _pre9308: 'before inflation', _list9308: (a) => a.join(', '),
    _it: ['30 cases per category'], _Lf9308: { _v9156_composite_floor_applied: cf }, _att9308: (w, b) => ' (per ' + w + ')', _i18n_methodsRowNoun: (o) => 'category' }))) });
const K1 = "parts.push('The weighted-κ test requirement of '+_Lf9308.ordinalFormulaRequired+' cases was lifted to '+_ce9315+' evaluable cases by the per-category minimum ('+(floor||0)+' cases in each of the '+_v9231_nClasses()+' categories'+((_Lf9308._v9159_ordinal_per_level_floor_details&&_Lf9308._v9159_ordinal_per_level_floor_details.sampling==='natural')?', at the prevalence of the rarest category':'')+').');";
S('methods (weighted kappa): lifted by the per-category minimum', K1,
  MW(K1, uMs(UWM, '_ce9315', "_Lf9308.ordinalFormulaRequired, _ce9315, (floor||0), _v9231_nClasses(), ((_Lf9308._v9159_ordinal_per_level_floor_details&&_Lf9308._v9159_ordinal_per_level_floor_details.sampling==='natural')?', at the prevalence of the rarest category':'')",
    'The weighted-κ test requirement of {0} {u} was lifted to {1} evaluable {u1} by the per-category minimum ({2} {u} in each of the {3} categories{4}).',
    'The weighted-κ test requirement of {0} {u} was lifted to {1} evaluable {u} by the per-category minimum ({2} {u} in each of the {3} categories{4}).', ARG(K1))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => ['natural', 'enriched'].flatMap((sm) => [30, 0].map((fl) => Object.assign({}, e, { parts: [],
    _Lf9308: { ordinalFormulaRequired: 45, _v9159_ordinal_per_level_floor_details: { sampling: sm } }, _ce9315: 150, floor: fl, _v9231_nClasses: () => 5 })))) });
const K2 = "parts.push('The weighted-κ test requirement of '+_Lf9308.ordinalFormulaRequired+' cases was lifted to the total minimum of '+_Lf9308.ordinalEffectiveFloor+' evaluable cases ('+((phase==='validation'&&style!=='fda')?'the CAP-style validation floor':'the phase floor')+').');";
S('methods (weighted kappa): lifted to the total minimum', K2,
  MW(K2, uMs(UWM, '_Lf9308.ordinalEffectiveFloor', "_Lf9308.ordinalFormulaRequired, _Lf9308.ordinalEffectiveFloor, ((phase==='validation'&&style!=='fda')?'the CAP-style validation floor':'the phase floor')",
    'The weighted-κ test requirement of {0} {u} was lifted to the total minimum of {1} evaluable {u1} ({2}).', 'The weighted-κ test requirement of {0} {u} was lifted to the total minimum of {1} evaluable {u} ({2}).', ARG(K2))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => [['validation', 'cap'], ['validation', 'fda'], ['verification', 'cap']].map(([phase, style]) => Object.assign({}, e, { parts: [], phase, style,
    _Lf9308: { ordinalFormulaRequired: 45, ordinalEffectiveFloor: 60 } }))) });
const CORR = "parts.push('Operational minimums of evaluable cases (the per-part and total-cohort minimums, calculator conventions) lifted the '+(_mode9301==='hybrid'?'autonomous design\\'s ':'')+'cohort from '+_pre+' to '+_fin+' cases.');";
S('methods (correlation): the minimums lifted the cohort', CORR,
  MW(CORR, uMs(UWM, '_fin', "(_mode9301==='hybrid'?'autonomous design\\'s ':''), _pre, _fin",
    'Operational minimums of evaluable {u} (the per-part and total-cohort minimums, calculator conventions) lifted the {0}cohort from {1} to {2} {u1}.',
    'Operational minimums of evaluable {u} (the per-part and total-cohort minimums, calculator conventions) lifted the {0}cohort from {1} to {2} {u}.', ARG(CORR))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => ['hybrid', 'autonomous'].map((m) => Object.assign({}, e, { _mode9301: m, _pre: 27, _fin: 30, parts: [] }))) });
const B1 = "parts.push('An operational minimum of '+pf.applied+' evaluable cases per measurement bin was applied'+_arm9308+' '+_pre9308+' ('+(pf.intrinsic?'the CLSI EP09c method-comparison minimum of 40, a study total that this design applies per bin as a calculator convention':'the per-unit floor input, a calculator convention')+(pf.user>pf.intrinsic?'; the per-unit floor input of '+pf.user+' binds':'')+').');";
S('methods (binned): the per-bin minimum (the floor of the result model)', B1,
  MW(B1, uMs(UWM, 'pf.applied', "pf.applied, _arm9308, _pre9308, (pf.intrinsic?'the CLSI EP09c method-comparison minimum of 40, a study total that this design applies per bin as a calculator convention':'the per-unit floor input, a calculator convention')+(pf.user>pf.intrinsic?'; the per-unit floor input of '+pf.user+' binds':'')",
    'An operational minimum of {0} evaluable {u1} per measurement bin was applied{1} {2} ({3}).', 'An operational minimum of {0} evaluable {u} per measurement bin was applied{1} {2} ({3}).', ARG(B1))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases().flatMap((e) => [{ applied: 40, intrinsic: 40, user: 30 }, { applied: 50, intrinsic: 40, user: 50 }, { applied: 30, intrinsic: 0, user: 30 }].map((pf) => Object.assign({}, e, { parts: [], pf,
    _arm9308: ' before the design effect', _pre9308: 'and dropout' }))) });
const B2 = "parts.push('An operational minimum of '+floor+' evaluable cases per measurement bin was applied'+_arm9308+' '+_pre9308+' (a calculator convention).');";
S('methods (binned): the per-bin minimum (the floor input)', B2,
  MW(B2, uMs(UWM, 'floor', 'floor, _arm9308, _pre9308', 'An operational minimum of {0} evaluable {u1} per measurement bin was applied{1} {2} (a calculator convention).',
    'An operational minimum of {0} evaluable {u} per measurement bin was applied{1} {2} (a calculator convention).', ARG(B2))), 1,
  { postUnit: true, mode: 'block', ret: 'parts[0]', cases: inpCases({ floor: 30, _arm9308: '', _pre9308: 'before inflation', parts: [] }) });

// 6. the words of the clustered check (size, power, correct calls): phrases chosen by the check's kind (det: a drift check's misses, lb: a
// lower-limit claim, test: the test of each endpoint); the view carries the kind's code
const KW = { det: ['false-alarm probability', 'detection probability', 'miss', 'misses'], lb: ['null probability', 'success probability', 'correct call', 'correct calls'], test: ['size', 'power', 'correct call', 'correct calls'] };
const kPh = (fn, fb) => `_i18n_byRow(v.kind, { ${Object.entries(KW).map(([k, w]) => `${k}: ${fn(w)}`).join(', ')} }, () => ${fb})`;
const kq = (f) => (w) => q(f(w));
const kt = (f) => (w) => '() => `' + f(w) + '`';
const vOf = (k) => ({ sizeWord: KW[k][0], powerWord: KW[k][1], callWord: KW[k][3], kind: k });
const vCases = (extra) => [...Object.keys(KW).map((k) => ({ v: vOf(k) })), { v: Object.assign(vOf('test'), { kind: 'other' }) }].map((e) => Object.assign(e, extra || {}));
const XS = { x: { size: 0.0223, power: 0.9071, atPlan: { size: 0.0164, power: 0.8734 }, avg: { power: 0.894 }, Pplan: 228, alpha: 0.025 }, b: { c: 439, n: 470 }, a: { size: 0.0212, power: 0.8934 }, n: N, tgt: '80%' };
S('clustered check: the view carries its kind', "callWord: det ? 'misses' : 'correct calls',", "callWord: det ? 'misses' : 'correct calls', kind: det ? 'det' : (lbk ? 'lb' : 'test'),", 1,
  { mode: 'covered', by: 'the word sites below (each kind, and a kind outside the table) and EA673' });
const PAIR = (S1, P1) => kPh(kt((w) => `${w[0]} \${${S1}}, ${w[1]} \${${P1}}`), `(v.sizeWord + ' ' + ${S1} + ', ' + v.powerWord + ' ' + ${P1})`);
S('clustered check: size and power (Parts card, Active formula)', "v.sizeWord + ' ' + x.size.toFixed(4) + ', ' + v.powerWord + ' ' + x.power.toFixed(3)", PAIR('x.size.toFixed(4)', 'x.power.toFixed(3)'), 2, expr(vCases(XS)));
S('clustered check: size and power at the parts of the design effect', "v.sizeWord + ' ' + x.atPlan.size.toFixed(4) + ', ' + v.powerWord + ' ' + x.atPlan.power.toFixed(3)", PAIR('x.atPlan.size.toFixed(4)', 'x.atPlan.power.toFixed(3)'), 1, expr(vCases(XS)));
S('clustered check: power at the parts of the design effect (Parts card)', "'; ' + v.powerWord + ' ' + x.atPlan.power.toFixed(3) + ' at the ' + n(x.Pplan) + ' parts of the design effect'",
  "'; ' + " + kPh(kt((w) => `${w[1]} \${x.atPlan.power.toFixed(3)} at the \${n(x.Pplan)} parts of the design effect`), "(v.powerWord + ' ' + x.atPlan.power.toFixed(3) + ' at the ' + n(x.Pplan) + ' parts of the design effect')"), 1, expr(vCases(XS)));
S('clustered check: the critical count (Active formula)', "': reject at ≥ ' + n(b.c) + ' ' + v.callWord + ' among '",
  "': reject at ≥ ' + " + kPh((w) => `() => _i18n_pl(b.c, false, [n(b.c)], ${q('{0} ' + w[2])}, ${q('{0} ' + w[3])})`, "(n(b.c) + ' ' + v.callWord)") + " + ' among '", 1, expr(vCases(XS)));
S('clustered check: the lowest power and the largest size', "' (the lowest ' + v.powerWord + ' and the largest ' + v.sizeWord + ' over the endpoints)'",
  "' (' + " + kPh(kq((w) => `the lowest ${w[1]} and the largest ${w[0]} over the endpoints`), "('the lowest ' + v.powerWord + ' and the largest ' + v.sizeWord + ' over the endpoints')") + " + ')'", 1, expr(vCases(XS)));
S('clustered check: the averaged power', "'): ' + v.powerWord + ' ≈ ' + x.avg.power.toFixed(2)",
  "'): ' + " + kPh(kt((w) => `${w[1]} ≈ \${x.avg.power.toFixed(2)}`), "(v.powerWord + ' ≈ ' + x.avg.power.toFixed(2))"), 1, expr(vCases(XS)));
S('clustered check: the size and power printed above', "'. The ' + v.sizeWord + ' and ' + v.powerWord + ' printed above for n<sub>TP</sub>",
  "'. ' + " + kPh(kq((w) => `The ${w[0]} and ${w[1]} printed above`), "('The ' + v.sizeWord + ' and ' + v.powerWord + ' printed above')") + " + ' for n<sub>TP</sub>", 1, frag('', "'", vCases(XS)));
S('clustered check (methods): a size of s and a power of p', "const oc = (s, p) => (v.sizeWord === 'size' ? 'a one-sided ' : 'a ') + v.sizeWord + ' of ' + s.toFixed(4) + ' and a ' + v.powerWord + ' of ' + p.toFixed(3);",
  "const oc = (s, p) => " + kPh(kt((w) => `${w[0] === 'size' ? 'a one-sided ' : 'a '}${w[0]} of \${s.toFixed(4)} and a ${w[1]} of \${p.toFixed(3)}`), "((v.sizeWord === 'size' ? 'a one-sided ' : 'a ') + v.sizeWord + ' of ' + s.toFixed(4) + ' and a ' + v.powerWord + ' of ' + p.toFixed(3))") + ";", 1,
  { mode: 'block', ret: 'oc(0.0223, 0.9071)', cases: vCases(XS) });
S('clustered check (methods): the test rejects at c or more', "'the test rejects at ' + n(b.c) + ' or more ' + v.callWord + ' among '",
  "'the test rejects at ' + " + kPh((w) => `() => _i18n_pl(b.c, false, [n(b.c)], ${q('{0} or more ' + w[2])}, ${q('{0} or more ' + w[3])})`, "(n(b.c) + ' or more ' + v.callWord)") + " + ' among '", 1, expr(vCases(XS)));
S('clustered check (methods): the lowest power, the largest size', "t += ' The ' + v.powerWord + ' is the lowest and the ' + v.sizeWord + ' the largest over the endpoints.';",
  "t += " + kPh(kq((w) => ` The ${w[1]} is the lowest and the ${w[0]} the largest over the endpoints.`), "(' The ' + v.powerWord + ' is the lowest and the ' + v.sizeWord + ' the largest over the endpoints.')") + ";", 1, { mode: 'block', ret: 't', cases: vCases({ t: '' }) });
S('clustered check (methods): its attained size', "here its attained ' + v.sizeWord + ' exceeds the nominal level",
  "here ' + " + kPh(kq((w) => `its attained ${w[0]}`), "('its attained ' + v.sizeWord)") + " + ' exceeds the nominal level", 1, frag("'", "'", vCases()));
S('clustered check (methods): the size and power above', "'. The ' + v.sizeWord + ' and ' + v.powerWord + ' above are those at the expected class yields.'",
  "'. ' + " + kPh(kq((w) => `The ${w[0]} and ${w[1]} above are those at the expected class yields.`), "('The ' + v.sizeWord + ' and ' + v.powerWord + ' above are those at the expected class yields.')"), 1, expr(vCases()));
S('clustered check (methods): a size and a power of about', "the planned test has a ' + v.sizeWord + ' of about ' + a.size.toFixed(3) + ' and a ' + v.powerWord + ' of about ' + a.power.toFixed(2)",
  "the planned test has ' + " + kPh(kt((w) => `a ${w[0]} of about \${a.size.toFixed(3)} and a ${w[1]} of about \${a.power.toFixed(2)}`), "('a ' + v.sizeWord + ' of about ' + a.size.toFixed(3) + ' and a ' + v.powerWord + ' of about ' + a.power.toFixed(2))"), 1, frag("'", '', vCases(XS)));
S('clustered check (methods): the stated power on average', "if the study needs the stated ' + v.powerWord + ' on average over the class counts.'",
  "if the study needs ' + " + kPh(kq((w) => `the stated ${w[1]} on average over the class counts`), "('the stated ' + v.powerWord + ' on average over the class counts')") + " + '.'", 1, frag("'", '', vCases()));

// 4. the retired minimum-target recompute (no caller): removed whole, by a counted region
const DEAD_START = 'function _v9200_perMinTargetRecompute(input, toggle, info, ctx, stateKey, enforceKey) {\n';
const DEAD_END = '\n}\n// === VISIBILITY ===\n';
const DEAD_NOTE = '// #782 (scope-fix:unit-words): _v9200_perMinTargetRecompute, the v92.00 Enforcement ON/OFF texts of the minimum-target panels, is removed: it had\n// no caller since the v93.24 texts replaced it (_v9324_installMinTargetDelegation and the kernel\'s panels).';

// the writers' texts of the Results count cards, sticky labels, cohort explainers and monitoring card that _v9335_unitText rewrote, found from
// the rewrite inventory of 31 unit-plan designs, a static scan of the writers of the 15 card ids and the monitoring card's text functions (tools/unit-rows.mjs of the work
// folder): [mode, the writer's source (present in the patched page), its base function (holes as arguments; null: the literal itself), arity]
const UNIT_ROWS = [["explainer","((L.length === story.K) ? 'it raises every bin' : ('it raises ' + L.length + ' of the ' + story.K + ' bins (' + nm + ')')) + ' to ' + fmt(Math.ceil(L[0].min - 1e-9)) + ' cases'\n        + (story.raisesTotal ? ' and the Total with ' + _i18n_pl1(L.length, L.length === 1, null, 'it.', 'them.') : ('; the Total is unchanged, because the bin that sets the cohort' + (story.setter ? ' (' + esc(story.setter) + ')' : '') + ' needs more.'))","(a0, a1, a2) => a0 + ' to ' + a1 + ' cases'\n        + a2",3],["monitor","'parts (' + _i18n_unitCount(me, me, u, () => me + ' ' + u.plural) + ' each; ' + (ch.obs || 'cases') + ')'","(a0, a1) => 'parts (' + a0 + ' each; ' + a1 + ')'",2],["monitor","'Sensitivity (' + name(0, 'Class 1') + ' cases)'","(a0) => 'Sensitivity (' + a0 + ' cases)'",1],["monitor","'Specificity (' + name(1, 'Class 2') + ' cases)'","(a0) => 'Specificity (' + a0 + ' cases)'",1],["monitor","'cases read by the AI alone'",null,0],["monitor","'cases read with the AI'",null,0],["monitor","\"Each case is read either by the AI alone (the share (1 − Q)·c_cov of its row) or by a pathologist with the AI (the share Q), and the two streams are charted separately: the AI-only reads at the AI's validated values and the aided reads at \" + aided + \"; the cases the AI defers are read without it and are not charted.\"","(a0) => \"Each case is read either by the AI alone (the share (1 − Q)·c_cov of its row) or by a pathologist with the AI (the share Q), and the two streams are charted separately: the AI-only reads at the AI's validated values and the aided reads at \" + a0 + \"; the cases the AI defers are read without it and are not charted.\"",1],["monitor","` For example, with the ${nInt(w.design.phase1N)} reference cases of the ${/^(AI|Aided):\\s*/.test(w.label) ? w.label.replace(/^(AI|Aided):\\s*(\\S)/, (m, a, c) => (a === 'AI' ? 'AI-only ' : 'aided ') + c.toLowerCase()) : (w.label.charAt(0).toLowerCase() + w.label.slice(1))} chart, ${what} one standard error worse than its Phase I estimate gives an in-control ARL of about ${nInt(w.design.a0SE)} instead of ${nInt(D.arl0Target)}${gk ? ' with the guaranteed limits' : ' (<a href=\"https://doi.org/10.1002/qre.1413\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Lee et al. 2013</a> quantify this for the Bernoulli CUSUM); limits adjusted for the estimation error hold the target with a stated probability (Chart limits, Gandy &amp; Kvaløy 2013)'}.`","(a0, a1, a2, a3, a4, a5) => ` For example, with the ${a0} reference cases of the ${a1} chart, ${a2} one standard error worse than its Phase I estimate gives an in-control ARL of about ${a3} instead of ${a4}${a5}.`",6],["monitor","'each adjudicated case is classified correctly or not, so each class (or each label\\'s positives and negatives) gives a Bernoulli stream: sensitivity and specificity, in control at the validated values and drifting down by Δ<sub>drift</sub>.'",null,0],["monitor","'each adjudicated case either receives the reference grade or not. In control, the exact-agreement probability is the one implied by κ<sub>w</sub> and the category mix (p<sub>0</sub> = κ<sub>w</sub> + (1 − κ<sub>w</sub>)Σp<sub>i</sub><sup>2</sup>, the table the κ<sub>w</sub> sizing uses); the drift is the same quantity at κ<sub>w</sub> − Δ<sub>drift</sub>.'",null,0],["monitor","'the per-case AI-minus-reference difference d in each bin, in control around the validated mean bias μ<sub>d</sub> with SD σ<sub>d,k</sub> (including the reference error), drifting by Δ<sub>drift,bias</sub> in either direction (a two-sided chart per bin).'",null,0],["monitor","'the per-case difference d = reference − AI. In control its mean is 0 (calibration-in-the-large) and its SD is σ<sub>e</sub> = σ<sub>Y</sub>√(1 − R²); a two-sided chart watches the mean for a shift of Δ<sub>drift,bias</sub> and a χ<sup>2</sup> chart watches the spread for a fall in R² of Δ<sub>drift</sub> (Archer 2021 residual model). The calibration slope has no per-case readout and is re-estimated at each review.'",null,0],["monitor","'the per-case AI-minus-reference difference d. On standardized scales Var(d) = 2(1 − ρ), so a drop of the correlation by Δ<sub>drift</sub> raises the spread of d (its mean is unchanged); the chart watches that spread (the squared standardized difference, a χ<sup>2</sup><sub>1</sub> variable).'",null,0],["monitor","'the signed error e = reference − reading of each case read with the AI, centred at its reader\\'s validated mean. In control its mean is 0 and its SD is that of one reading\\'s error, √(c·σ²<sub>ε,b</sub>); a two-sided chart watches the mean for a shift of Δ<sub>drift,bias</sub> in either direction. The unaided readings are not charted: routine work has none.'",null,0],["monitor","`<div class=\"pill-cream\"><div class=\"label-mono-9\">Adjudication burden</div><div class=\"${isFinite(adjudicationPerMonth) ? 'serif-value-22' : 'mon-value-muted'}\">${Number.isFinite(adjudicationPerMonth) ? adjudicationPerMonth.toFixed(0) : 'specify throughput'}</div><div class=\"label-meta-10\">expert-reviewed parts / month</div></div>`","(a0, a1) => `<div class=\"pill-cream\"><div class=\"label-mono-9\">Adjudication burden</div><div class=\"${a0}\">${a1}</div><div class=\"label-meta-10\">expert-reviewed parts / month</div></div>`",2],["monitor","'last W cases, re-tested for drift'",null,0],["monitor","`<div class=\"body-sans-13-mb\"><strong>Monitored per-case readout:</strong> ${(statText[spec.statistic] || '').replace(/AI-minus-reference/g, _v9311_streamText(spec, (typeof readInputs === 'function') ? readInputs() : {}) ? 'reading-minus-reference' : 'AI-minus-reference')}</div>`","(a0) => `<div class=\"body-sans-13-mb\"><strong>Monitored per-case readout:</strong> ${a0}</div>`",1],["monitor","`<div class=\"mon-status-block\"><strong>No per-case chart for ${ml}:</strong> ${ml} is computed from the whole table of cases, so no single case carries a readout to chart, and a drift in ${ml} does not translate into one drift per class without an allocation assumption. To monitor continuously, select Sensitivity &amp; Specificity as the primary metric: its per-class charts are calibrated here at the operating threshold.</div>`","(a0, a1, a2) => `<div class=\"mon-status-block\"><strong>No per-case chart for ${a0}:</strong> ${a1} is computed from the whole table of cases, so no single case carries a readout to chart, and a drift in ${a2} does not translate into one drift per class without an allocation assumption. To monitor continuously, select Sensitivity &amp; Specificity as the primary metric: its per-class charts are calibrated here at the operating threshold.</div>`",3],["monitor","`<div class=\"body-sans-13-mb\"><strong>Monitored per-case readout:</strong> ${_sx9311}${_st9311 ? ' ' + _st9311 : ''}</div>`","(a0, a1) => `<div class=\"body-sans-13-mb\"><strong>Monitored per-case readout:</strong> ${a0}${a1}</div>`",2],["monitor","`<th class=\"cell-left-pad\">Chart</th><th class=\"cell-left-pad\">Observations</th><th class=\"cell-left-pad\">In control → drift</th><th class=\"cell-left-pad\">Boundaries</th><th class=\"cell-right-2\">ASN H<sub>0</sub></th><th class=\"cell-right-2\">ASN H<sub>1</sub></th><th class=\"cell-right-2\">ASN H<sub>1</sub>, all cases</th>`",null,0],["monitor","`<th class=\"cell-left-pad\">Chart</th><th class=\"cell-left-pad\">Observations</th><th class=\"cell-left-pad\">In control → drift</th><th class=\"cell-left-pad\">Limit${gl('monitor-control-limit')}</th><th class=\"cell-right-2\">ARL<sub>0</sub></th><th class=\"cell-right-2\">ARL<sub>1</sub></th><th class=\"cell-right-2\">ARL<sub>1</sub>, all cases</th><th class=\"cell-right-2\">Time to detect</th>`","(a0) => `<th class=\"cell-left-pad\">Chart</th><th class=\"cell-left-pad\">Observations</th><th class=\"cell-left-pad\">In control → drift</th><th class=\"cell-left-pad\">Limit${a0}</th><th class=\"cell-right-2\">ARL<sub>0</sub></th><th class=\"cell-right-2\">ARL<sub>1</sub></th><th class=\"cell-right-2\">ARL<sub>1</sub>, all cases</th><th class=\"cell-right-2\">Time to detect</th>`",1],["monitor","`<div class=\"pill-cream\"><div class=\"label-mono-9\">Combined ARL<sub>0</sub>${gl('monitor-combined-arl0')}</div><div class=\"serif-value-22\">${nInt(D.combinedArl0Cases)}</div><div class=\"label-meta-10\">cases between false alarms across the ${_i18n_pl(D.charts.length, D.charts.length === 1, [D.charts.length], '{0} chart', '{0} charts')} (long-run rate)</div></div>`","(a0, a1, a2) => `<div class=\"pill-cream\"><div class=\"label-mono-9\">Combined ARL<sub>0</sub>${a0}</div><div class=\"serif-value-22\">${a1}</div><div class=\"label-meta-10\">cases between false alarms across the ${a2} (long-run rate)</div></div>`",3],["monitor","`<div class=\"pill-cream\"><div class=\"label-mono-9\">Slowest detection</div><div class=\"serif-value-22\">${nInt(D.slowestArl1Cases)}</div><div class=\"label-meta-10\">cases after a drift of the stated size${isFinite(slowT.months) ? ' (about ' + slowT.formattedLong + ')' : ''}</div></div>`","(a0, a1) => `<div class=\"pill-cream\"><div class=\"label-mono-9\">Slowest detection</div><div class=\"serif-value-22\">${a0}</div><div class=\"label-meta-10\">cases after a drift of the stated size${a1}</div></div>`",2],["monitor","` Each case feeds ${D.feeds} charts (one per label), so false alarms add up across labels.`","(a0) => ` Each case feeds ${a0} charts (one per label), so false alarms add up across labels.`",1],["monitor","` <strong>Guaranteed limits:</strong> ${_i18n_pl1(nCh, nCh === 1, null, 'the limit was', 'each limit was')} raised (× ${_gk9320.map(g => n2(g.factor, 2)).join(', ')}) so that ${_i18n_pl1(nCh, nCh === 1, null, 'its', 'each chart\\'s')} in-control ARL is at least ${nInt(D.arl0Target)} with probability p<sub>G</sub> = ${n2(_gk9320[0].pG, 2)} over the validation sample of its Phase I reference cases (a parametric bootstrap of the in-control estimates, <a href=\"https://doi.org/10.1002/sjos.12006\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Gandy &amp; Kvaløy 2013</a>); the table shows the raised limits, their in-control ARL at the planned values and the slower detection.${_gkMiss9320.length ? ' A chart whose limit cannot be adjusted (' + (_gkMiss9320[0].status === 'too-few' ? 'fewer than 10 reference cases' : 'the e-detector on a bias chart') + ') keeps its calibrated limit.' : ''}`","(a0, a1, a2, a3, a4, a5) => ` <strong>Guaranteed limits:</strong> ${a0} raised (× ${a1}) so that ${a2} in-control ARL is at least ${a3} with probability p<sub>G</sub> = ${a4} over the validation sample of its Phase I reference cases (a parametric bootstrap of the in-control estimates, <a href=\"https://doi.org/10.1002/sjos.12006\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Gandy &amp; Kvaløy 2013</a>); the table shows the raised limits, their in-control ARL at the planned values and the slower detection.${a5}`",6],["monitor","'fewer than 10 reference cases'",null,0],["monitor","'fewer than 10 reference cases behind a chart'",null,0],["monitor","'1 per ' + nInt(1 / D.ratePerCase) + ' cases'","(a0) => '1 per ' + a0 + ' cases'",1],["monitor","'<strong>Enrich-then-FIFO-when-balanced</strong>: when a new minority-class specimen arrives, drop oldest majority-class instead. Improves rare-class ARL<sub>1</sub> at the cost of composition drift from live case-mix.'",null,0],["monitor","'<strong>Preserve composition</strong> (rigid FIFO-by-class). Cohort composition matches the validated case-mix at every moment. Regulatory-defensible.'",null,0],["monitor","`, so a drift can be caught up to ${_i18n_pl((opts.stepSize - 1).toFixed(0), opts.stepSize === 2, [(opts.stepSize - 1).toFixed(0)], '{0} case', '{0} cases')} later than with a re-test on every case`","(a0) => `, so a drift can be caught up to ${a0} later than with a re-test on every case`",1],["monitor","`<br><br><strong>Metric note for ${metricLabel} monitoring:</strong> monitoring ${metricLabel} itself requires block statistics computed over batches of cases and a model of their dependence, which this calculator does not implement; your anticipated ${metricLabel} of ${Number.isFinite(_v904_metricVal) ? _v904_metricVal.toFixed(3) : '—'} states the level to protect.`","(a0, a1, a2, a3) => `<br><br><strong>Metric note for ${a0} monitoring:</strong> monitoring ${a1} itself requires block statistics computed over batches of cases and a model of their dependence, which this calculator does not implement; your anticipated ${a2} of ${a3} states the level to protect.`",4],["monitor","`<br><br><strong>Streaming AUROC / AUPRC caveat:</strong> true AUROC and AUPRC require the full score distribution across cases; they cannot be updated from one specimen at a time without buffering scores or maintaining a sufficient statistic. Production systems typically monitor a related quantity (Brier score, classifier output mean, or distributional divergence between recent and reference score distributions) and back-infer ${metricLabel} drift. For direct ${metricLabel} streaming, see <a href=\"https://doi.org/10.1007/s10115-017-1022-8\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Brzezinski 2017</a> (prequential AUC for data streams) and <a href=\"https://doi.org/10.1007/978-3-030-10925-7_41\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Tatti 2019</a> (AUC over a sliding window).`","(a0, a1) => `<br><br><strong>Streaming AUROC / AUPRC caveat:</strong> true AUROC and AUPRC require the full score distribution across cases; they cannot be updated from one specimen at a time without buffering scores or maintaining a sufficient statistic. Production systems typically monitor a related quantity (Brier score, classifier output mean, or distributional divergence between recent and reference score distributions) and back-infer ${a0} drift. For direct ${a1} streaming, see <a href=\"https://doi.org/10.1007/s10115-017-1022-8\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Brzezinski 2017</a> (prequential AUC for data streams) and <a href=\"https://doi.org/10.1007/978-3-030-10925-7_41\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Tatti 2019</a> (AUC over a sliding window).`",2],["parts","'cases × 2 modalities × ' + J + ' readers'","(a0) => 'cases × 2 modalities × ' + a0 + ' readers'",1],["parts","'parts to procure (single global test)'",null,0],["parts","'label-positive parts needed per label (set by the negatives requirement)'",null,0],["parts","'parts in the binding bin'",null,0],["parts","'total parts (single global test)'",null,0],["parts","'parts to actually procure (after δ_drop dropout inflation)'",null,0],["parts","'parts: the ordinal total floor of ' + effectiveFloor + ' evaluable cases × DEFF (the weighted-κ formula needs ' + Math.ceil(nRaw) + ')'","(a0, a1) => 'parts: the ordinal total floor of ' + a0 + ' evaluable cases × DEFF (the weighted-κ formula needs ' + a1 + ')'",2],["parts","'evaluable parts: ' + _cl35.needs + ' ' + _needTxt35 + ', raised to the minimum of ' + _v9335_f2(_st35.nFloor) + ' parts'","(a0, a1, a2) => 'evaluable parts: ' + a0 + ' ' + a1 + ', raised to the minimum of ' + a2 + ' parts'",3],["parts","'parts to procure: the total-cohort minimum of ' + _v9335_f2(_st35c.totFloor) + ' evaluable parts, with the design effect and dropout'","(a0) => 'parts to procure: the total-cohort minimum of ' + a0 + ' evaluable parts, with the design effect and dropout'",1],["explainer","`<strong>Why is the collection target &gt; statistical minimum?</strong> The <em>statistical minimum</em> is the number of <strong>evaluable parts</strong> ${_what35} (raised to the minimum parts for the claim where that is larger). The <em>collection target</em> is what you must <strong>actually procure</strong>: the evaluable count is multiplied by the <strong>design effect (DEFF)</strong>, because parts from the same patient are not independent, and divided by 1 − the <strong>dropout</strong> rate, because some parts are lost (failed quality control, missing slides); the total-cohort minimum is compared before both.${_fl35} A whole-range continuous design has one cohort, so no class prevalence and no per-class collection applies, and it reads neither the Se/Sp reference-error model nor the patch ICC. An imperfect reference enters through its reliability instead, ${_ref35} (Reference standard reliability).`","(a0, a1, a2) => `<strong>Why is the collection target &gt; statistical minimum?</strong> The <em>statistical minimum</em> is the number of <strong>evaluable parts</strong> ${a0} (raised to the minimum parts for the claim where that is larger). The <em>collection target</em> is what you must <strong>actually procure</strong>: the evaluable count is multiplied by the <strong>design effect (DEFF)</strong>, because parts from the same patient are not independent, and divided by 1 − the <strong>dropout</strong> rate, because some parts are lost (failed quality control, missing slides); the total-cohort minimum is compared before both.${a1} A whole-range continuous design has one cohort, so no class prevalence and no per-class collection applies, and it reads neither the Se/Sp reference-error model nor the patch ICC. An imperfect reference enters through its reliability instead, ${a2} (Reference standard reliability).`",3],["parts","'parts to procure per ordinal level (Total ÷ k)'",null,0],["explainer","`<strong>Why is total cohort &gt; statistical (total) minimum?</strong> The <em>statistical (total) minimum</em> is the formula's direct answer, the number of parts needed to test κ_w vs κ_0 at the chosen power, with patient-clustering (DEFF) already baked in. The <em>total cohort</em> is what you must <strong>actually procure</strong> after accounting for: the <strong>evaluable-case floors</strong> (the ordinal total floor and the per-level floor, compared before the inflations below; when one binds it, not the formula, sets the total), the <strong>calibration set</strong> (1 + p<sub>calib</sub>) and <strong>dropout</strong> (some samples will be lost: failed QC, missing slides). The within-part patch correlation ρ<sub>patch</sub> is not applied outside training. <strong>Why split the total across ordinal levels?</strong> Although κ_w is a single one-sample test (not K separate tests), the variance estimates V_0 and V_1 assume the cohort's marginal proportions p<sub>i</sub> match your specified case mix. A cohort drawn entirely from one Gleason grade would have undefined variance. The <span class=\"tooltip-emphasis\">per-ordinal collection target</span> tells you how many parts to source per level so the math holds: gather <em>that many</em> per ordinal level (or scale by your specified marginal proportions if non-uniform). The sensitivity/specificity reference-error allowance (ε<sub>Se</sub>, ε<sub>Sp</sub>) is not applied: κ<sub>w</sub> is defined as agreement with the reference as read, so reference error lowers the κ<sub>w</sub> you should anticipate (enter a lower κ<sub>w</sub>) rather than inflating the variance.`",null,0],["parts","'avg parts per label'",null,0],["parts","'avg parts per class'",null,0],["parts","`parts to collect per label if no part carried two labels (Total ÷ N); at ${_L23} labels per part each label has about ${fmt(result.nTotal * _L23 / N)} label-positive parts`","(a0, a1) => `parts to collect per label if no part carried two labels (Total ÷ N); at ${a0} labels per part each label has about ${a1} label-positive parts`",2],["parts","'parts to procure per class (Total ÷ N)'",null,0],["explainer","`<strong>Why is total cohort &gt; per-class minimum × N?</strong> The <em>per-class minimum</em> is the number of evaluable paired measurements (AI and reference on the same case) each bin's agreement claim needs: the exact limits-of-agreement test (Carkeet 2015) on the FDA validation route, the bias-interval precision on the CAP route, or the bias test in verification. The <em>total cohort</em> is what you must <strong>actually procure</strong>: the bins' requirements are summed when each bin is recruited to its own count (enriched) or the binding bin is reached at its share of one unselected cohort (natural sampling), and the result is inflated for <strong>patient clustering (DEFF)</strong>, the <strong>calibration set</strong> (1 + p<sub>calib</sub>) and <strong>dropout</strong>. The sensitivity/specificity reference-error allowance (ε<sub>Se</sub>, ε<sub>Sp</sub>) and the patch correlation ρ<sub>patch</sub> do not apply to a binned measurement; an imperfect reference enters through its measurement-error SD σ<sub>ref</sub>.`",null,0],["explainer","` <strong>Which to choose:</strong> use <em>SUM (balanced cohort, Σ_k n_k)</em> when you collect <strong>one cohort</strong> with intentionally balanced bin proportions, the typical clinical-trial enrichment design where you recruit until each bin reaches its target share (e.g., a Ki-67 study where you deliberately over-collect rare bins so each is equally represented). Use <em>MAX (rarest bin drives)</em> when you collect a <strong>single unstratified cohort</strong> and accept the natural prevalence distribution, the rarest bin determines how large the total cohort must be so that even that bin reaches its statistical minimum. For uniform bin prevalences (the default), SUM and MAX produce identical cohorts; they diverge when one bin is much rarer than the others, in which case <strong>MAX is more conservative (larger)</strong> because the cohort must be inflated to find enough rare-bin cases.`",null,0],["explainer","`<strong>Why is total cohort &gt; per-class minimum × N?</strong> The <em>per-class minimum</em> is a required number of <strong>evaluable cases per class</strong>. For sensitivity and specificity, the applicable gold-standard or imperfect-reference model defines the denominators; these are not counts of correctly classified AI outputs. False negatives remain in the sensitivity denominator. The <em>total cohort</em> is what you must <strong>actually procure</strong> to obtain the required evaluable cases, accounting for: (i)&nbsp;<strong>prevalence scaling</strong>: if only 20% of cases have this finding, you must screen 5× as many to find one case with that finding on average; (ii)&nbsp;<strong>patient clustering (DEFF)</strong>: parts from the same patient aren\\u0027t statistically independent; (iii)&nbsp;<strong>dropout</strong>: some samples will be lost (failed QC, missing slides); (iv)&nbsp;<strong>calibration reservation</strong>: when a held-out calibration set is planned (p<sub>calib</sub> &gt; 0), the cohort is multiplied by 1 + p<sub>calib</sub>. Correlated image patches within a part (ρ<sub>patch</sub>) matter only for training with labels on patches (the patch factor f<sub>patch</sub>); a validation or verification count is of independent specimens, so ρ<sub>patch</sub> is not applied here. An imperfect reference standard (ε<sub>Se</sub>, ε<sub>Sp</sub>) is not one of these factors: when its error rates are entered, the reference-error model already counts it in the per-class minimum.\n      The <span class=\"tooltip-emphasis\">per-class collection target</span> tells you how many parts to source per class so the math works out: gather <em>that many</em> per class (not just the minimum), with allowances for expected attrition. Check that the final evaluable counts still meet the statistical requirements.`",null,0],["card","'Window W (all cases)'",null,0],["parts","'parts in the binding (largest-n) bin'",null,0],["parts","'parts in each bin'",null,0],["parts","'average parts to procure per bin (Total ÷ K)'",null,0],["parts","'parts to procure per bin (Total ÷ K)'",null,0],["parts","`of ${_E9336.toLocaleString(SCOPE_NUM_LOCALE)} evaluable cases, ${_eP9336} positives expected (natural prevalence; F1 ignores true negatives)`","(a0, a1) => `of ${a0} evaluable cases, ${a1} positives expected (natural prevalence; F1 ignores true negatives)`",2],["parts","`of ${_E9336.toLocaleString(SCOPE_NUM_LOCALE)} evaluable cases, ${_eP9336} positives & ${_eN9336} negatives expected (natural prevalence)`","(a0, a1, a2) => `of ${a0} evaluable cases, ${a1} positives & ${a2} negatives expected (natural prevalence)`",3],["parts","'evaluable cases for the largest-prevalence (highest-accumulation) label'",null,0],["parts","'evaluable cases for the largest-prevalence (highest-accumulation) class'",null,0],["parts","'average parts per label across the cohort'",null,0],["parts","'average parts per class across the cohort'",null,0],["card","'Positive cases (diseased)'",null,0],["card","'Negative cases (non-diseased)'",null,0],["card","'Total cases (MRMC)'",null,0],["parts","`at case ratio ${(inputs.case_ratio||1).toFixed(2)}:1`","(a0) => `at case ratio ${a0}:1`",1],["card","'Cases in the binding class'",null,0],["card","'Cases in the other classes'",null,0],["parts","'its specificity is read on these cases'",null,0],["card","` at the operational cohort of ${Number(_mrmcResult_v914.N_cases).toLocaleString(SCOPE_NUM_LOCALE)} cases (target not certified)`","(a0) => ` at the operational cohort of ${a0} cases (target not certified)`",1],["card","'Positive cases'",null,0],["card","'Negative cases'",null,0],["card","'Total cases'",null,0],["card","'Positive cases (label-binding)'",null,0],["card","'Negative cases (label-binding)'",null,0],["card","'Total cases (multi-label MRMC)'",null,0],["card","'Total cohort (cases)'",null,0],["parts","`cases in the binding ordinal category`",null,0],["parts","`cases in the binding bin (#${_contSegResult_v916.bindingBinIndex + 1})`","(a0) => `cases in the binding bin (#${a0})`",1],["card","'Evaluable cases'",null,0],["parts","'check cases left after case loss (the count the test needs)'",null,0],["parts","'cases left after case loss (the count the test needs)'",null,0],["card","'Cases per check (reader study)'",null,0],["card","'Total cases (reader study)'",null,0],["card","`σ<sub>case</sub> = ${_v9335_num(_rb.sigmaCase)} · power ${Number(_rb.achievedPower).toFixed(3)} at ${_rbEval.toLocaleString(SCOPE_NUM_LOCALE)} evaluable cases`","(a0, a1, a2) => `σ<sub>case</sub> = ${a0} · power ${a1} at ${a2} evaluable cases`",3],["card","'N × J, every reader reading every check case once, with AI'",null,0],["card","'Total cases (paired-r)'",null,0],["card","`${_v9320_mBar(inputs) > 1 ? _v9320_patientsUnit(inputs) + ' · ' : ''}paired-r cases · ${_v9276_readWorkloadText(_contCorrResult_v916)} reads (${_v9276_readConventionLabel(_contCorrResult_v916)})`","(a0, a1, a2) => `${a0}paired-r cases · ${a1} reads (${a2})`",3],["card","'Autonomous-arm cases, AUPRC claim'",null,0],["card","'Autonomous-arm cases'",null,0],["card","'Assistive-arm cases, AUROC claim'",null,0],["card","'Assistive-arm cases'",null,0],["card","'κ<sub>w</sub> ± z·√(V<sub>1</sub>/n), n = ' + Math.round(k.n).toLocaleString(SCOPE_NUM_LOCALE) + ' evaluable cases (<a href=\"https://psycnet.apa.org/record/1970-01528-001\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Fleiss-Cohen-Everitt 1969</a>)'","(a0) => 'κ<sub>w</sub> ± z·√(V<sub>1</sub>/n), n = ' + a0 + ' evaluable cases (<a href=\"https://psycnet.apa.org/record/1970-01528-001\" target=\"_blank\" rel=\"noopener\" class=\"tooltip-link\">Fleiss-Cohen-Everitt 1969</a>)'",1]];
const SENT = (i) => '\u0001' + i + '\u0002', SYM_S = '\u0001s\u0002', D_S = '\u0001d\u0002';
// the page's own rewrite (_v9335_unitText, _v9335_unitExplainer), sliced from a page
function oldRewrite(page) {
  const a = page.indexOf('function _v9335_cap(w)'), b = page.indexOf('\n}\n', page.indexOf('function _v9335_unitExplainer(')) + 3;
  if (a < 0 || b < 3) die('the unit rewrite (_v9335_unitText, _v9335_unitExplainer) not found');
  return new Function('SCOPE_NUM_LOCALE', page.slice(a, b) + '\nreturn { text: _v9335_unitText, explainer: _v9335_unitExplainer };')('en-US');
}
const tplSrc = (v, args) => '(' + args.join(', ') + ') => `' + v.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${').replace(/\u0001(\d+)\u0002/g, (m, i) => '${a' + i + '}').replace(/\u0001s\u0002/g, '${sym}').replace(/\u0001d\u0002/g, '${d}') + '`';
// the table: per mode, [base, { code: the unit's text }] for each writer's text that the rewrite changes
function unitTable(page, patched) {
  const old = oldRewrite(page), modes = {}, seen = new Set(), stats = { rows: 0, skipped: 0 };
  for (const [mode, raw, fnSrc, arity] of UNIT_ROWS) {
    if (!patched.includes(raw)) die('unit-text row: its writer is not in the page: ' + raw.slice(0, 120));
    const base = arity ? (0, eval)(fnSrc)(...Array.from({ length: arity }, (_, i) => SENT(i))) : (0, eval)(raw);
    if (typeof base !== 'string') die('unit-text row: the base is not a text: ' + raw.slice(0, 80));
    if (seen.has(mode + '|' + base)) continue; seen.add(mode + '|' + base);
    if (mode === 'explainer' && base.includes('7.32')) die('unit-text row: the design-effect sentinel occurs in the base');
    // a hole whose neighbour decides the rewrite (a word glued to it: "cases⟦2⟧") is left to the rewrite: the variants are made with a
    // sentinel that is no word character and with one that is, and must agree
    const baseW = arity ? (0, eval)(fnSrc)(...Array.from({ length: arity }, (_, i) => 'zq' + i + 'qz')) : base;
    const variant = (b, k, one, many) => { const uw = { one, many, sym: SYM_S, D: 7.3191, code: k }; let v = old.text(b, uw, (mode === 'parts') ? { parts: true } : undefined); if (mode === 'explainer') v = old.explainer(v, uw).split('7.32').join(D_S); return v; };
    const alts = U6.map(([k, one, many]) => [k, variant(base, k, one, many)]);
    if (alts.every(([, v]) => v === base)) { stats.skipped++; continue; }
    if (U6.some(([k, one, many], i) => variant(baseW, k, one, many).replace(/zq(\d+)qz/g, (m, j) => SENT(+j)) !== alts[i][1])) { stats.skipped++; stats.boundary = (stats.boundary || 0) + 1; continue; }
    const args = Array.from({ length: arity }, (_, i) => 'a' + i).concat(mode === 'explainer' ? ['sym', 'd'] : []);
    const altSrc = (v) => /\u0001/.test(v) ? tplSrc(v, args) : q(v);
    for (const [, v] of alts) if (words(v.replace(/\u0001\w+\u0002/g, ' ')) < 2) die('unit-text row: a unit text of one word: ' + v);
    (modes[mode] = modes[mode] || []).push('    [' + (arity ? fnSrc : raw) + ', { ' + alts.map(([k, v]) => key(k) + ': ' + altSrc(v)).join(', ') + ' }]');
    stats.rows++;
  }
  const code = '// #782: the writers\' texts the unit rewrite changes, by mode (card and sticky labels, the count cards\' unit lines with "parts", the cohort\n' +
    '// explainers, the monitoring card), each with the unit\'s text for each unit\'s code: generated from the writers\' own source and the page\'s own\n' +
    '// _v9335_unitText (and _v9335_unitExplainer), so the English is what that function gives\nvar _I18N_UNIT_TEXT_ROWS = {\n' +
    Object.entries(modes).map(([m, list]) => '  ' + m + ': [\n' + list.join(',\n') + '\n  ]').join(',\n') + '\n};\n';
  return { code, stats, old };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// custom self-tests
function testTotalHead(env, run) {
  // the old label (head 'cohort after DEFF, attrition' rewritten by _v9335_totalUnitLabel of 93.39) against the new head written whole,
  // for every unit, design effect form, DEFF_part and dropout
  const out = [];
  for (const c of [...CODES, null]) for (const on of [false, true]) for (const dp of [1, 1.5]) for (const drop of [0, 0.1]) for (const rest of ['', ', reference-error allowance, calibration reservation']) {
    const I = { dropRate: drop, DEFF_part: dp, _v9332_unit: c ? plan(c, { cls: on ? { on: true } : null }) : null };
    out.push([run('return _v9335_totalUnitLabel(' + JSON.stringify('cohort after DEFF, attrition' + rest) + ', I);', { I }), run('return _i18n_totalHead(I) + ' + JSON.stringify(rest) + ';', { I }), JSON.stringify(I)]);
  }
  return out;
}
function testTip(env, run) {
  // the #780 tooltip, old (keyed by the English singular) against new (keyed by the code), every row kind, one and several rows, every unit
  const out = [];
  for (const r of ['class', 'label', 'bin', 'ordinal', 'stratum']) for (const n of [1, 3]) for (const c of [...CODES, null]) for (const withCode of [true, false]) {
    const uw = c ? (withCode ? uwOf(c) : { one: WP[c][0], many: WP[c][1] }) : null;   // an object without a code too (EA671 builds one)
    out.push([run(TIP_FN_OLD + '\nreturn _v9336_approxTipHtml(1200, 1200 + n, n, r);', { _V9335_UW: uw, n, r }), run(TIP_FN_NEW + '\nreturn _v9336_approxTipHtml(1200, 1200 + n, n, r);', { _V9335_UW: uw, n, r }), r + ' ' + n + ' ' + c + ' ' + withCode]);
  }
  return out;
}
let TIP_FN_OLD = '', TIP_FN_NEW = '', UW_FN_OLD = '';
function testUw(env, run) {
  // the page's unit words: the object of 93.39 with the unit's code added (every unit, class-specific effect or not, an inactive plan)
  const out = [];
  for (const c of [...CODES, null]) for (const on of [false, true]) {
    const I = { _v9332_unit: c ? plan(c, { cls: on ? { on: true } : null }) : plan('object', { active: false }) };
    const a = run(UW_FN_OLD + '\nreturn _v9335_uw_old(I);', { I }), b = run('return _v9335_uw(I);', { I });
    out.push([JSON.stringify(a ? Object.assign({}, a, { code: I._v9332_unit.unit }) : null), JSON.stringify(b), String(c) + ' ' + on]);
  }
  return out;
}
function testRowKey(env, run) {
  // the slider's row code: a binned design's binding row ('bin', any language: the #748 table's own word) is BIN; the slider's default
  // 'row' is 'row'; a word that is not the outcome's row word (or another outcome) chooses no phrase, so the old English stays
  const out = [];
  for (const o of ['cont-segmented', 'multi', 'single', 'ordinal', 'prognostic-time-to-event', 'cont-correlation']) {
    const own = run('return _i18n_rowWords(o).singular;', { o }), code = run('return getShortageRowTerm(o);', { o });
    const k = (t) => run("const _rowTerm = t; return (_rowTerm === 'row') ? 'row' : _i18n_rowCodeOf(last && last.outcome, _rowTerm);", { t, last: { outcome: o } });
    out.push([code, k(own), o + ' own word'], ['row', k('row'), o + ' row'], ['', k('crystal'), o + ' other word']);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// the self-test: every alternative of every site against the English it replaces
function selfTest(patched, original) {
  const sl = (t, a, b, what) => { const i = t.indexOf(a), j = (typeof b === 'number') ? b : t.indexOf(b, i); if (i < 0 || j < 0) die('self-test: ' + what + ' not found'); return t.slice(i, j); };
  const a = patched.indexOf('var _I18N_PLURALS = null;'), b = patched.indexOf('\n', patched.indexOf('function _i18n_pl1('));
  const PRE = 'var SCOPE_NUM_LOCALE = "en-US";\n' + patched.slice(a, b) + '\n' +
    sl(patched, 'function getShortageRowTerm(outcome) {', '\n}\n', 'getShortageRowTerm') + '\n}\n' +
    sl(patched, 'var _I18N_ROW_WORDS = {', '\n};\n', 'the #748 row words') + '\n};\n' + sl(patched, 'function _i18n_rowWords(outcome)', '\n', '_i18n_rowWords') + '\n' +
    sl(patched, 'function _i18n_methodsCountNoun(outcome)', '\n', '_i18n_methodsCountNoun') + '\n' +
    sl(patched, 'var _I18N_UNIT_LABELS = {', '\n}\n', 'the #748 unit labels') + '\n}\n' + sl(patched, 'function _i18n_unitLabel(', '\n}\n', '_i18n_unitLabel') + '\n}\n' +
    sl(patched, '/*! scope-fix:row-words', HELPER_ANCHOR, 'the #780 and #782 helpers') + '\n' +
    sl(patched, 'const _V9332_WITHIN_PART = {', '\n', '_V9332_WITHIN_PART') + '\n' + sl(patched, 'function _v9335_uw(I) {', '\n}\n', '_v9335_uw') + '\n}\n' +
    sl(original, 'function _v9335_totalUnitLabel(label, I) {', '\n}\n', '_v9335_totalUnitLabel (93.39)') + '\n}\n' +
    sl(patched, 'function _v9335_cap(w)', '\n// the Results count cards whose label', '_v9335_unitText') + '\n' +
    sl(patched, 'function _v9335_unitExplainer(', '\n}\n', '_v9335_unitExplainer') + '\n}\n' + sl(patched, 'function _i18n_perUnit(', '\n', '_i18n_perUnit') + '\n';
  // the #780 tooltip function, before and after
  TIP_FN_OLD = sl(original, 'function _v9336_approxTipHtml(', '\n}\n', 'the "≈" tooltip (original)') + '\n}';
  TIP_FN_NEW = sl(patched, 'function _v9336_approxTipHtml(', '\n}\n', 'the "≈" tooltip (patched)') + '\n}';
  UW_FN_OLD = sl(original, 'function _v9335_uw(I) {', '\n}\n', '_v9335_uw (original)').replace('function _v9335_uw(', 'function _v9335_uw_old(') + '\n}';
  let cur = '';
  // each run gets its own copy of the test values (a block that pushes to an array must not see the other run's push)
  const clone = (v) => Array.isArray(v) ? v.map(clone) : (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, clone(b)])) : v;
  const call = (k, env, body) => { let f; try { f = new Function(...k, PRE + body); } catch (e) { die(`self-test: ${cur}: the test code does not compile (${e.message}):\n${body.slice(0, 1500)}`); } try { return f(...k.map((x) => clone(env[x]))); } catch (e) { die(`self-test: ${cur}: the test code throws (${e.message}) for ${JSON.stringify(env).slice(0, 300)}:\n${body.slice(0, 900)}`); } };
  const run = (body, env) => call(Object.keys(env), env, body);
  let checked = 0; const untested = [], covered = [];
  for (const s of SITES) {
    cur = s.what;
    const t = s.test; if (!t) { untested.push(s.what); continue; }
    if (t.mode === 'covered') { covered.push(s.what + ' (' + t.by + ')'); continue; }
    if (t.mode === 'custom') { for (const [x, y, d] of t.run(null, run)) { checked++; if (x !== y) die(`self-test: ${s.what} changes the English for ${d}:\n  before: ${x}\n  after:  ${y}`); } continue; }
    for (const env of t.cases) {
      const k = Object.keys(env); let before, after;
      if (t.mode === 'block') {
        const body = (code) => t.ret ? code + '\nreturn ' + t.ret + ';' : 'return (function () { ' + code + '\n})();';
        before = call(k, env, body(s.anchor)); after = call(k, env, body(s.repl));
      }
      else if (t.mode === 'tpl') { before = call(k, env, 'return `' + s.anchor + '`;'); after = call(k, env, 'return `' + s.repl + '`;'); }
      else if (t.mode === 'frag') { before = call(k, env, 'return (' + t.pre + s.anchor + t.post + ');'); after = call(k, env, 'return (' + t.pre + s.repl + t.post + ');'); }
      else { before = call(k, env, 'return (' + s.anchor + ');'); after = call(k, env, 'return (' + s.repl + ');'); }
      if (t.postUnit) {   // a methods sentence: compared as the paragraph prints it, after the rewrite that follows (_v9335_unitText of the plan's unit)
        const pu = (x) => run('const uw = _v9335_uw(inputs), f = (t) => (typeof t === \'string\') ? _v9335_unitText(t, uw) : t; return Array.isArray(X) ? X.map(f) : f(X);', { X: x, inputs: env.inputs });
        before = pu(before); after = pu(after);
      }
      checked++;
      if (JSON.stringify(before) !== JSON.stringify(after)) die(`self-test: ${s.what} changes the English for ${JSON.stringify(env).slice(0, 400)}:\n  before: ${JSON.stringify(before)}\n  after:  ${JSON.stringify(after)}`);
    }
  }
  // the unit-text table: every row, unit and mode against the page's own rewrite, with numbers and texts in its holes
  cur = 'the unit-text table';
  const tableCases = run(`
    const out = [], argsets = [['1'], ['1,234'], ['7', '12'], ['1,090', '4', '3,456']];
    const U = { object: ['object', 'objects'], cell: ['cell', 'cells'], 'patch-over': ['image patch', 'image patches'], wsi: ['whole slide image', 'whole slide images'], slide: ['slide', 'slides'], tissueblock: ['tissue block', 'tissue blocks'] };
    for (const mode of Object.keys(_I18N_UNIT_TEXT_ROWS)) for (const row of _I18N_UNIT_TEXT_ROWS[mode]) for (const code of Object.keys(U)) for (const D of [1.9, 2.346]) {
      const uw = { one: U[code][0], many: U[code][1], code, sym: (D > 2) ? 'D' : 'D<sub>u</sub>', D, Du: D };
      const n = (typeof row[0] === 'function') ? row[0].length : 0;
      for (const set of (n ? argsets.filter((a) => a.length >= Math.min(n, 3)) : [[]])) {
        const args = Array.from({ length: n }, (_, i) => set[i % set.length]);
        const text = (typeof row[0] === 'function') ? row[0].apply(null, args) : row[0];
        const opts = { parts: mode === 'parts' };
        let before = _v9335_unitText(text, uw, mode === 'monitor' ? undefined : opts); if (mode === 'explainer') before = _v9335_unitExplainer(before, uw);
        const after = _i18n_unitTextKeyed(text, uw, mode, mode === 'monitor' ? null : opts, false);
        out.push([before, after, mode + ' ' + code + ' ' + text.slice(0, 80)]);
      }
    }
    return out;`, {});
  for (const [x, y, d] of tableCases) { checked++; if (x !== y) die(`self-test: the unit-text table changes the English for ${d}:\n  before: ${x.slice(0, 600)}\n  after:  ${y.slice(0, 600)}`); }
  // the texts recorded on 31 unit-plan designs (tests/unit-text-pairs-782.json): each card text and monitoring card as the rewrite gave it
  const pairsFile = path.join(HERE, 'tests', 'unit-text-pairs-782.json');
  let pairs = 0;
  if (fs.existsSync(pairsFile)) {
    cur = 'the recorded card texts';
    const P = JSON.parse(read(pairsFile));
    const res = run(`return P.map((r) => { const uw = r.uw; uw.sym = uw.sym || 'D<sub>u</sub>'; return [r.b, _i18n_unitTextKeyed(r.a, uw, r.mode, r.mode === 'monitor' ? null : { parts: r.mode === 'parts' }, false), r.mode + ' ' + r.id + ' ' + r.a.slice(0, 80)]; });`, { P });
    for (const [x, y, d] of res) { checked++; pairs++; if (x !== y) die(`self-test: a recorded card text differs for ${d}:\n  recorded: ${x.slice(0, 600)}\n  now:      ${y.slice(0, 600)}`); }
  }
  return { checked, untested, covered, pairs };
}

// ---------------------------------------------------------------------------------------------------------------------------------------
const src0 = read(io.calculator.in);
const needs = ['scope-fix:readiness', 'scope-fix:joiners', 'scope-fix:count-words', 'scope-fix:row-words'];
let status = '';
let out = src0;
if (src0.includes('/*! ' + MARK)) status = 'already applied (marker present): nothing to do for the calculator';
else {
  for (const n of needs) if (!src0.includes(n)) die(`the calculator lacks ${n}: apply the bundle, fix-count-words.mjs and fix-row-words.mjs first`);
  const domBefore = kernelDomCount(src0);
  if (count(out, HELPER_ANCHOR) !== 1) die('helper anchor: expected 1, found ' + count(out, HELPER_ANCHOR));
  out = out.replace(HELPER_ANCHOR, () => HELPERS + HELPER_ANCHOR);
  if (has('anchors')) { console.log(JSON.stringify(SITES.map((x) => ({ what: x.what, anchor: x.anchor })).concat([{ what: 'dead code start', anchor: DEAD_START }]))); process.exit(0); }
  if (has('report')) {
    for (const s of SITES) { const c = count(out, s.anchor); console.log((c === s.n ? 'ok  ' : 'MISS') + ' ' + c + '/' + s.n + '  ' + s.what); }
    console.log((count(out, DEAD_START) === 1 ? 'ok  ' : 'MISS') + ' ' + count(out, DEAD_START) + '/1  the retired _v9200_perMinTargetRecompute');
    process.exit(0);
  }
  let reps = 0;
  for (const s of SITES) {
    const c = count(out, s.anchor);
    if (c !== s.n) die(`${s.what}: expected ${s.n} occurrence(s) of the anchor, found ${c}\n  anchor: ${s.anchor.slice(0, 200)}`);
    out = out.split(s.anchor).join(s.repl); reps += c;
  }
  // the table of the writers' texts (section 5), generated from the patched page's writers and the input page's own rewrite
  const UT = unitTable(src0, out);
  if (count(out, '/*__UNIT_TEXT_ROWS__*/\n') !== 1) die('the unit-text table placeholder: expected 1');
  out = out.replace('/*__UNIT_TEXT_ROWS__*/\n', () => UT.code);
  // the retired function: its only occurrence is its definition (a call, a string or a reference anywhere would stop the run). Its last
  // caller sat in the code that #773 (scope-fix:dead-code) removed after a return; a page without #773 (the staged language chain built
  // before it) keeps that unreachable caller, so the function stays there and the step is reported as skipped.
  let deadNote = '', deadRemoved = false;
  if (!out.includes('scope-fix:dead-code (#773)')) {
    const nm = '_v9200_perMinTargetRecompute', i = out.indexOf("window._v9182_renderTaskRegistry['wireMinTargetEnforceControls'] = function(params) {"), r = out.indexOf('\n    return;\n', i);
    const call = out.indexOf('const recompute = () => ' + nm + '(', i);
    if (count(out, nm) !== 2 || i < 0 || r < 0 || !(call > r) || count(out, DEAD_START) !== 1) die(`${nm}: a page without #773 must hold the definition and the one call #773 retires, after its return`);
    deadNote = `; ${nm} kept (this page lacks #773, whose removed code holds its last, unreachable call)`;
  } else {
    const nm = '_v9200_perMinTargetRecompute';
    if (count(out, nm) !== 1 || count(out, DEAD_START) !== 1) die(`${nm}: expected its definition as its only occurrence, found ${count(out, nm)}`);
    if (/perMinTargetRecompute/.test(out.replace(DEAD_START, ''))) die(`${nm}: a reference to it remains`);
    const i = out.indexOf(DEAD_START), j = out.indexOf(DEAD_END, i);
    if (j < 0) die(`${nm}: its end (the VISIBILITY section) not found`);
    const body = out.slice(i, j + 3);
    for (const must of ['Enforcement OFF.', 'Enforcement ON.', 'window._lastResult[ctx.lastResultEnforceKeys.enforced] = true;']) if (!body.includes(must)) die(`${nm}: the region lacks "${must}"`);
    if (count(body, '\nfunction ') !== 0) die(`${nm}: the region holds another function`);
    out = out.slice(0, i) + DEAD_NOTE + out.slice(j + 2);
    reps++;
    deadNote = `; ${nm} removed`; deadRemoved = true;
  }
  // nothing of the old forms is left
  for (const [w, re] of [['the tooltip keyed by the English singular', /_V9335_UW \? _V9335_UW\.one : ''\)/], ['_V9335_UW.many as a bare hole', /\$\{_V9335_UW \? _V9335_UW\.many : '(cases|patients)'\}/],
    ...(deadRemoved ? [['the retired function', /_v9200_perMinTargetRecompute\s*\(/]] : [])]) if (re.test(out)) die('left after the patch: ' + w);
  if (process.env.FIX782_DUMP) fs.writeFileSync(process.env.FIX782_DUMP, out);   // development: the page before its compile check
  const nSc = compileAll(out, 'patched calculator');
  const domAfter = kernelDomCount(out);
  if (domAfter !== domBefore) die(`the kernel's DOM-keyword count changed: ${domBefore} -> ${domAfter}`);
  const st = selfTest(out, src0);
  status = `${SITES.length} sites${deadNote}, ${reps} replacements, helpers inserted, the unit-text table (${UT.stats.rows} writers' texts; ${UT.stats.skipped} the rewrite leaves alone); ${nSc} inline scripts compile; kernel DOM-keyword count ${domAfter} (unchanged); self-test ${st.checked} cases (${st.pairs} recorded card texts), all identical` +
    (st.covered.length ? `; ${st.covered.length} sites tested through another: ${st.covered.join('; ')}` : '') + (st.untested.length ? `; UNTESTED: ${st.untested.join('; ')}` : '');
  if (st.untested.length) die('every site needs a test: ' + st.untested.join('; '));
}
console.log('fix-unit-words: calculator: ' + status);
// the minified page
let minOut = null;
if (io.minified) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-unit-words-'));
  const sf = path.join(tmp, 'src.html'), mf = path.join(tmp, 'index.html');
  fs.writeFileSync(sf, out);
  const r = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', sf, '--output', mf, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8' });
  if (r.status !== 0) die('minify failed: ' + (r.stderr || r.stdout));
  minOut = read(mf); fs.rmSync(tmp, { recursive: true, force: true });
  if (!minOut.includes(MARK)) die('the minified page lost the marker');
  const n = compileAll(minOut, 'minified page');
  console.log(`fix-unit-words: minified page: ${n} inline scripts compile, marker kept`);
}
if (CHECK) { console.log('fix-unit-words: --check: nothing written (calculator sha256 would be ' + sha(out) + ')'); process.exit(0); }
// write only what differs from the file on disk (a second run writes nothing)
const written = [];
const put = (p, text) => { if (fs.existsSync(p) && read(p) === text) return; atomicWrite(p, text); written.push(p); };
put(io.calculator.out, out);
if (minOut != null) put(io.minified, minOut);
if (io.tests) { const t = path.join(HERE, 'tests', TEST_NAME); if (!fs.existsSync(t)) die('missing ' + t); put(path.join(io.tests, TEST_NAME), read(t)); }
console.log('fix-unit-words: ' + (written.length ? 'written: ' + written.join(', ') : 'nothing written (every file already up to date)'));
console.log('fix-unit-words: calculator sha256 ' + sha(out));

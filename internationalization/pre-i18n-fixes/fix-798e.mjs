#!/usr/bin/env node
// fix-798e.mjs (S.C.O.P.E. 93.40 re-release, ticket #798, agent A, after fix-798a --with-item15, fix-798b and fix-798c): the Limited-sample
// below-minimum banner's head is two whole messages per row kind, one for the statistical minimum and one for the training floor, each
// holding its glossary-linked term inside the message ("⚠ {0} classes below the {1}statistical minimum{2}."), so that a language makes the
// article agree with its own term (German "unter dem statistischen Minimum" / "unter der Trainingsuntergrenze"). {1} and {2} are the
// glossary link's opening and closing tags, cut from _v9318_gt's own output (_i18n_glossWrap), so the link wraps the same words with the
// same attributes; the English page is byte-identical.
//   node fix-798e.mjs <calculator source> [--check]
// Counted anchors (each exactly once; a mismatch stops the run and nothing is written); a second run prints "no change (already applied)";
// every inline script must compile and the static DOM-keyword count of compute_n_kernel must be unchanged; atomic write. Node only.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const MARK = '/*! scope-fix:798e ';
const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, '\\u0027') + "'";
const K = [['CLASS', 'class', 'classes'], ['LABEL', 'label', 'labels'], ['BIN', 'bin', 'bins'], ['ORDINAL', 'ordinal', 'ordinals'], ['STRATUM', 'stratum', 'stratums']];
const F = [['stat', 'statistical minimum'], ['train', 'training floor']];
const OLD_TABLE = [
  '// the below-minimum banner\'s head ("⚠ 2 classes below the statistical minimum."), one plural message per row kind, gt the glossary term',
  'var _I18N_BELOW_HEAD = {',
  ...K.map(([k, a, b], i) => `  ${k}: function (n, one, gt) { return _i18n_pl(null, one, [n, gt], '<strong>⚠ {0} ${a} below the {1}.</strong>', '<strong>⚠ {0} ${b} below the {1}.</strong>'); }${i < K.length - 1 ? ',' : ''}`),
  '};',
  'function _i18n_belowHead(code, n, one, gt) { var f = _I18N_BELOW_HEAD[code] || _I18N_BELOW_HEAD.CLASS; return f(n, !!one, gt); }'
].join('\n');
const NEW_TABLE = [
  MARK + '(#798 agent A): the below-minimum banner\'s head, one whole message per row kind and floor kind, the glossary-linked term inside it */',
  '// the glossary link _v9318_gt(slug, words) would write, cut around its words: [opening tag, closing tag] (both \'\' when the glossary has no such',
  '// entry, as _v9318_gt then writes the words alone), so a message can hold the linked words itself',
  'function _i18n_glossWrap(slug) { var h = String(_v9318_gt(slug, \'\\u0001\')), i = h.indexOf(\'\\u0001\'); return (i < 0) ? [\'\', \'\'] : [h.slice(0, i), h.slice(i + 1)]; }',
  '// the below-minimum banner\'s head ("⚠ 2 classes below the statistical minimum."), one plural message per row kind and floor (statistical',
  '// minimum, training floor), its glossary link {1} … {2} around the term\'s own words',
  'var _I18N_BELOW_HEAD = {',
  ...K.map(([k, a, b], i) => `  ${k}: { ${F.map(([f, w]) => `${f}: function (n, one, g) { return _i18n_pl(null, one, [n, g[0], g[1]], ${q('<strong>⚠ {0} ' + a + ' below the {1}' + w + '{2}.</strong>')}, ${q('<strong>⚠ {0} ' + b + ' below the {1}' + w + '{2}.</strong>')}); }`).join(', ')} }${i < K.length - 1 ? ',' : ''}`),
  '};',
  'function _i18n_belowHead(code, n, one, train) { var t = _I18N_BELOW_HEAD[code] || _I18N_BELOW_HEAD.CLASS; return t[train ? \'train\' : \'stat\'](n, !!one, _i18n_glossWrap(\'per-row-minimum\')); }'
].join('\n');
const EDITS = [
  [OLD_TABLE, NEW_TABLE],
  ["_i18n_belowHead(TERM, _below.length, _one, _v9318_gt('per-row-minimum', 'training floor'))", "_i18n_belowHead(TERM, _below.length, _one, true /* scope-fix:798e */)"],
  ["_i18n_belowHead(TERM, _below.length, _one, _v9318_gt('per-row-minimum', 'statistical minimum'))", "_i18n_belowHead(TERM, _below.length, _one, false /* scope-fix:798e */)"]
];
const argv = process.argv.slice(2), CHECK = argv.includes('--check'), file = argv.find((a) => !a.startsWith('--'));
const die = (m) => { console.error('fix-798e: ' + m + ' (nothing written)'); process.exit(1); };
if (!file) die('usage: node fix-798e.mjs <calculator source> [--check]');
const src = fs.readFileSync(path.resolve(file), 'utf8');
if (src.includes(MARK)) { console.log('fix-798e: no change (already applied)'); process.exit(0); }
if (!src.includes('/*! scope-fix:798a (#798')) die('the source does not carry fix-798a');
let out = src;
EDITS.forEach(([a, b], i) => { const c = out.split(a).length - 1; if (c !== 1) die(`edit ${i + 1} of ${EDITS.length}: its anchor occurs ${c} times, expected 1`); out = out.replace(a, () => b); });
const scripts = [...out.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter((m) => !/\ssrc\s*=/i.test(m[1] || '') && !((/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1] || '') || [])[1] && !/^(text|application)\/(java|ecma)script$|^module$/i.test((/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(m[1] || '') || [])[1])) && m[2].trim()).map((m) => m[2]);
scripts.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`inline script ${i + 1} of ${scripts.length} does not compile: ${e.message}`); } });
const kdom = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); const k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
if (kdom(src) !== kdom(out)) die('the static DOM-keyword count of compute_n_kernel changed');
const sha = crypto.createHash('sha256').update(out).digest('hex');
if (CHECK) { console.log(`fix-798e: --check: would apply ${EDITS.length} edits; ${scripts.length} scripts compile; kernel ${kdom(out)}; sha256 ${sha}`); process.exit(0); }
const tmp = path.resolve(file) + '.tmp-798e-' + process.pid; fs.writeFileSync(tmp, out); fs.renameSync(tmp, path.resolve(file));
console.log(`fix-798e: applied ${EDITS.length} edits; ${scripts.length} scripts compile; kernel ${kdom(out)} (unchanged); sha256 ${sha}`);

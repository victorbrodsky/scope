#!/usr/bin/env node
// #760, the English-source part, for the 93.39 re-release before languages (pre-i18n-fixes bundle, fix id "ci-ratio", after "readiness"):
// the two draw-count ratios of the methods' uncertainty-interval clause (_v9231_ciClause) are written as one template each,
//   (_v9336_n(a)+' of '+_v9336_n(b))   ->   (`${_v9336_n(a)} of ${_v9336_n(b)}`)
// so the language pipeline can extract "⟦0⟧ of ⟦1⟧" whole (with the function-scoped CONTEXT_TEXTS entry that Astra's
// patch-ci-count-fragments.mjs adds to the extractor in the language build). The English text is the same: the same numbers, formatted by
// the same calls in the same order. The result is exactly the form patch-ci-count-fragments.mjs writes, so that script recognizes it as
// already applied and only adds the extractor entry and the translations.
//
//   node patch-760-ci-ratio.mjs <in.html> <out.html> [--check]
// Exact anchors inside _v9231_ciClause, each found once (or already in the new form); the marker scope-fix:ci-ratio; every inline script
// compiled; the static DOM-keyword count of compute_n_kernel unchanged; atomic write. A file that carries the marker is left as it is.
import fs from 'node:fs'; import vm from 'node:vm';
const die = (m) => { console.error('patch-760-ci-ratio: ' + m); process.exit(1); };
const args = process.argv.slice(2), CHECK = args.includes('--check'), [inp, outp] = args.filter((a) => !a.startsWith('--'));
if (!inp || (!outp && !CHECK)) die('usage: node patch-760-ci-ratio.mjs <in.html> <out.html> [--check]');
const MARK = '/*! scope-fix:ci-ratio (#760) */';
let s = fs.readFileSync(inp, 'utf8');
if (s.includes(MARK)) { console.log('the input already carries scope-fix:ci-ratio: no change'); process.exit(0); }
const a = s.indexOf('function _v9231_ciClause('), b = a < 0 ? -1 : s.indexOf('\n}', a) + 2;
if (a < 0 || b < 2) die('function _v9231_ciClause not found');
let body = s.slice(a, b);
const pairs = [['_nRes9294', '_ci.attempted'], ['_cu.unattainable', '_cu.attempted']];
for (const [n, total] of pairs) {
  const old = `(_v9336_n(${n})+' of '+_v9336_n(${total}))`, next = '(`${_v9336_n(' + n + ')} of ${_v9336_n(' + total + ')}`)';
  const c = body.split(old).length - 1, d = body.split(next).length - 1;
  if (c === 1 && d === 0) body = body.replace(old, () => next);
  else if (!(c === 0 && d === 1)) die('anchor for ' + n + ' found ' + c + ' time(s), new form ' + d + ' time(s)');
}
const head = 'function _v9231_ciClause(ci,cites,noun){';
if (!body.startsWith(head)) die('signature of _v9231_ciClause changed');
body = head + '   ' + MARK + body.slice(head.length);
const out = s.slice(0, a) + body + s.slice(b);
// every inline script compiles; the kernel's static DOM keywords are unchanged
const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0;
while ((m = re.exec(out))) { if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1] || '')) continue; n++; try { new vm.Script(m[2]); } catch (e) { die('a script does not compile: ' + e.message); } }
const kdom = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i), k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };
if (kdom(s) !== kdom(out)) die('compute_n_kernel static DOM count changed');
console.log(JSON.stringify({ scripts: n, kernelDom: kdom(out), bytes: [s.length, out.length] }));
if (CHECK) { console.log('check only: nothing written'); process.exit(0); }
fs.writeFileSync(outp + '.tmp-' + process.pid, out); fs.renameSync(outp + '.tmp-' + process.pid, outp); console.log('written ' + outp);

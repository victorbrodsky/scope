#!/usr/bin/env node
// French and Italian number format (new ticket, after #747 and #748): the hook a language build uses to print numbers in the language's
// format, and the reader of what a person types in the number fields. Apply it to the English working copy AFTER the readiness patch
// (#752) and BEFORE the language-selector patch:
//
//   node patch-number-format.mjs <in.html> <out.html> [--check]
//
// On the English page nothing changes: SCOPE_NUM_FORMAT stays { mode: 'en' }, so no wrapper, text layer or field change is installed,
// and every helper the patch calls returns its input unchanged (en-identity.cjs: 60 designs and 9 with live intervals, identical).
// A language build (scripts-v2/build.mjs, resources.numberFormat of the termbase) sets the mode: 'point-space' (decimal point, U+202F
// between groups: the release default) or 'native' (Intl.NumberFormat of the language), and the field reader ('parser', the default).
//
// What it changes (README.md has each change, why, and how it was verified):
//   1. the runtime (files/number-format-runtime.js and files/number-format-text-layer.js), inserted on the line after the definition of
//      SCOPE_NUM_LOCALE, at the top of the main script (the kernel's worker runs the same script: the pure parts exist there too; the
//      DOM parts never install in a worker);
//   2. every selector input[type="number"] / input[type=number] of the page's styles and scripts also matches the fields the reader
//      turned into text fields (input:is([type="number"],[data-scope-num])); same specificity, nothing matches it on the English page;
//   3. the readers of printed numbers (the tab title's check of the cards, _v9325_tileNumber, the methods sentences that compare the
//      printed Total and per-row counts, the unused _parseNum) read them through _scopeNumCanon (the identity on the English page);
//   4. the field-entry check names an entry that two conventions read differently ("1,775" can be read as 1 775 or as 1,775) instead of
//      calling it "not a number" (never on the English page: _scopeNumAmbiguous returns null there).
// Every edit names an exact anchor and its count; the first anchor that does not match stops the run and nothing is written. A file that
// already carries the marker is left as it is. The input's SHA-256 is not checked (the scripts before this one change it). After the
// edits every inline script is compiled (nothing runs), the static DOM-keyword count of compute_n_kernel may not change, and the output
// is written through a temporary file and a rename.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const MARKER = '/* i18n number format applied */';
const here = path.dirname(new URL(import.meta.url).pathname);
const die = (m) => { console.error('patch-number-format: ' + m); process.exit(1); };
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const [inPath, outPath] = args.filter((a) => !a.startsWith('--'));
if (!inPath || (!outPath && !flags.has('--check'))) die('usage: node patch-number-format.mjs <in.html> <out.html> [--check]');
let s = fs.readFileSync(inPath, 'utf8');
if (s.indexOf(MARKER) >= 0) {
  console.log('the input already carries the number-format patch (marker found): no change');
  if (outPath && path.resolve(outPath) !== path.resolve(inPath)) { const tmp = outPath + '.tmp-' + process.pid; fs.writeFileSync(tmp, s); fs.renameSync(tmp, outPath); }
  process.exit(0);
}
const RUNTIME = fs.readFileSync(path.join(here, 'files', 'number-format-runtime.js'), 'utf8').trimEnd() + '\n'
  + fs.readFileSync(path.join(here, 'files', 'number-format-text-layer.js'), 'utf8').trimEnd() + '\n';
if (/<\/script/i.test(RUNTIME)) die('the runtime contains </script');

const report = [];
function edit(label, anchor, to, count) {
  const n = s.split(anchor).length - 1;
  if (n !== count) die(`${label}: anchor found ${n} times, expected ${count}: ${JSON.stringify(anchor.slice(0, 120))}`);
  s = s.split(anchor).join(to);
  report.push({ label, count });
}
function kernelDomCount(html) {   // the static DOM-keyword count of compute_n_kernel (the purity contract counts these five)
  const at = html.indexOf('function compute_n_kernel('); if (at < 0) die('compute_n_kernel not found');
  const end = html.indexOf('\n};', at); const body = html.slice(at, end);
  return ['getElementById', 'querySelector', '.innerHTML=', '.innerHTML =', '.textContent=', '.textContent =', 'document.title='].map((k) => body.split(k).length - 1).join('/');
}
const kBefore = kernelDomCount(s);

// 2. selectors (before the runtime goes in: the runtime has its own input[type="number"] query, which must stay as it is)
edit('selector input[type="number"]', 'input[type="number"]', 'input:is([type="number"],[data-scope-num])', 37);
edit('selector input[type=number]', 'input[type=number]', 'input:is([type=number],[data-scope-num])', 3);
// 2b. a converted field is a text field: the style rules written for text fields (a text stepper, the §06 rows, the methods' reporting
// fields) must not reach it. Inside the style blocks only; :where() keeps every rule's specificity, so the English cascade is unchanged.
{
  let nq = 0, nu = 0;
  s = s.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (m, a, css) => '<style' + a + '>' + css
    .replace(/input\[type="text"\]/g, () => { nq++; return 'input[type="text"]:where(:not([data-scope-num]))'; })
    .replace(/input\[type=text\]/g, () => { nu++; return 'input[type=text]:where(:not([data-scope-num]))'; }) + '</style>');
  if (nq !== 9 || nu !== 2) die(`style rules for text fields: found ${nq} + ${nu}, expected 9 + 2`);
  report.push({ label: 'style rules for text fields exclude converted number fields', count: nq + nu });
}
// 3. readers of printed numbers
edit('title: a card number printed with grouping spaces', "return (v === s || v === String(n)) ? s : null;",
  "return (v === s || v === String(n) || v === s.replace(/\\s+/g, ' ')) ? s : null;", 1);
edit('_v9325_tileNumber', "const t = String(text || ''); const all = t.match(", "const t = _scopeNumCanon(String(text || '')); const all = t.match(", 1);
edit('methods: training-set size', "parseFloat(String(_nT).replace(/,/g,''))", "parseFloat(_scopeNumCanon(String(_nT)).replace(/,/g,''))", 1);
edit('methods: printed Total', "parseFloat(String(nTotal).replace(/[^0-9.]/g,''))", "parseFloat(_scopeNumCanon(String(nTotal)).replace(/[^0-9.]/g,''))", 2);
edit('methods: printed per-row count', "parseFloat(String(nPer).replace(/[^0-9.]/g,''))", "parseFloat(_scopeNumCanon(String(nPer)).replace(/[^0-9.]/g,''))", 1);
edit('_parseNum (unused today)', "const m = text.replace(/,/g, '').match(/-?\\d+(\\.\\d+)?/);", "const m = _scopeNumCanon(text).replace(/,/g, '').match(/-?\\d+(\\.\\d+)?/);", 1);
// 4. the field-entry check: an entry two conventions read differently is named so
edit('field check: ambiguous entry',
  "  if (!/^[-+]?(\\d+\\.?\\d*|\\.\\d+)([eE][-+]?\\d+)?$/.test(text)) return { id: id, code: 'malformed'",
  "  { const amb = (typeof _scopeNumAmbiguous === 'function') ? _scopeNumAmbiguous(id, text, min, max) : null;\n" +
  "    if (amb) return { id: id, code: 'ambiguous', message: _scopeNumAmbiguityMessage(label, text, amb) }; }\n" +
  "  if (!/^[-+]?(\\d+\\.?\\d*|\\.\\d+)([eE][-+]?\\d+)?$/.test(text)) return { id: id, code: 'malformed'", 1);
// 4b. the field checks read a converted field's own text when the page cannot read it (its value is then '', as a browser's number field
// gives for a text it cannot read): the check then names the problem; the identity for every other field and on the English page
edit('field check: whole-result entries', "out[el.id] = { raw: el.value,", "out[el.id] = { raw: _scopeNumEntry(el),", 1);
edit('field check: on change and on blur', "_v9276_validateEntry(el.id, el.value,", "_v9276_validateEntry(el.id, _scopeNumEntry(el),", 2);
edit('field check: labels per part', "_v9276_validateEntry(lppNumInput.id, lppNumInput.value,", "_v9276_validateEntry(lppNumInput.id, _scopeNumEntry(lppNumInput),", 1);
edit('field check: number of classes', "_v9276_validateEntry(nInput.id, nInput.value,", "_v9276_validateEntry(nInput.id, _scopeNumEntry(nInput),", 1);
// 4c. the outline of a converted field whose text the page could not read (in the stylesheet, after the field-error rule; nothing has
// the attribute on the English page)
edit('style: unreadable converted field', "  background: rgba(var(--red-soft-rgb),  0.04);     /* very subtle burgundy tint */\n}\n",
  "  background: rgba(var(--red-soft-rgb),  0.04);     /* very subtle burgundy tint */\n}\n" +
  "/* i18n number format: a number field of a language page whose text the page could not read (an entry two conventions read differently,\n" +
  "   or not a number); the reason is the field's tooltip, and the field check's message under fields it covers */\n" +
  "input[data-scope-num-bad] { outline: 1.5px solid rgba(var(--red-soft-rgb), 1); outline-offset: -1px; background: rgba(var(--red-soft-rgb), 0.04); }\n", 1);
// 4d. the methods' Copy button copies what the person sees (a native page's numbers), not the text the page's code reads
edit('methods copy: the markup as shown', "const html=node.innerHTML, text=node.innerText;",
  "const html=(typeof _scopeNumText !== 'undefined' && _scopeNumText.on) ? _scopeNumText.shownHtml(node) : node.innerHTML, text=node.innerText;", 1);
// 1. the runtime, on the line after the SCOPE_NUM_LOCALE definition (the marker goes on that line's end, as #749 and #748 did)
{
  const anchor = "var SCOPE_NUM_LOCALE = 'en-US';";
  const n = s.split(anchor).length - 1; if (n !== 1) die(`SCOPE_NUM_LOCALE definition found ${n} times, expected 1`);
  const at = s.indexOf(anchor), eol = s.indexOf('\n', at);
  s = s.slice(0, eol) + ' ' + MARKER + '\n' + RUNTIME + s.slice(eol);
  report.push({ label: 'runtime after SCOPE_NUM_LOCALE', count: 1 });
}
// checks: every inline script compiles, the kernel's static DOM count is unchanged, the helpers exist, nothing else references them
const scripts = []; { const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m; while ((m = re.exec(s))) { const t = (m[1] || '').match(/type="([^"]*)"/); if (!t || /javascript|module/.test(t[1])) scripts.push(m[2]); } }
let compiled = 0; for (const code of scripts) { if (!code.trim()) continue; try { new vm.Script(code); compiled++; } catch (e) { die('an inline script does not compile after the patch: ' + e.message); } }
const kAfter = kernelDomCount(s);
if (kAfter !== kBefore) die(`compute_n_kernel static DOM count changed: ${kBefore} -> ${kAfter}`);
for (const f of ['_scopeNumCanon', '_scopeNumAmbiguous', '_scopeNumAmbiguityMessage', '_scopeNumEntry', '_scopeNumParse', '_scopeNumOut', '_SCOPE_NF', 'SCOPE_NUM_FORMAT']) if (!new RegExp('(?:function |var )' + f + '\\b').test(s)) die('helper not defined: ' + f);
const left = (s.match(/input\[type="?number"?\]/g) || []).length;
if (left !== 1) die(`expected exactly one plain input[type="number"] selector left (the runtime's own), found ${left}`);
console.log(JSON.stringify({ edits: report, scripts_compiled: compiled, kernel_dom_count: kAfter, bytes_added: Buffer.byteLength(s) - fs.statSync(inPath).size }));
if (flags.has('--check')) process.exit(0);
const tmp = outPath + '.tmp-' + process.pid;
fs.writeFileSync(tmp, s); fs.renameSync(tmp, outPath);
console.log('written ' + outPath);

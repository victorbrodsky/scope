#!/usr/bin/env node
// Patch a WORKING COPY of the English source so that every number the page writes uses one locale, SCOPE_NUM_LOCALE ('en-US'),
// instead of the visitor's browser locale. This is the tested fix of the bug ticket filed with the i18n ticket, and the hook the
// builder sets per language (build.mjs replaces the constant).
//
//   node patch-number-locale.mjs <in.html> <out.html>
//
// Before: 1,088 lines call toLocaleString() with no locale (the browser's: a German browser shows the Total "1,775" as "1.775", a
// French one as "1 775", and the tab title then drops its numbers, #745's reader accepts only commas), next to calls pinned to 'en'.
// After: the constant is defined at the top of the main script (the Web Worker loads the same script text, so it exists there too)
// and every toLocaleString() call in that script names it. Dates formatted with toLocaleString() follow the same locale.
import fs from 'node:fs';

const [inp, outp] = process.argv.slice(2);
if (!inp || !outp) { console.error('usage: node patch-number-locale.mjs <in.html> <out.html>'); process.exit(2); }
let s = fs.readFileSync(inp, 'utf8');
if (/var SCOPE_NUM_LOCALE = /.test(s)) { console.log('already patched'); fs.writeFileSync(outp, s); process.exit(0); }
const anchor = '<script>\n// v92.01 HP-4: Worker compatibility stub.';
const at = s.indexOf(anchor);
if (at < 0) throw new Error('main-script anchor not found');
// the main script is the largest inline script: from the anchor to its </script>
const end = s.indexOf('</script>', at);
let main = s.slice(at, end);
const counts = {};
const sub = (re, to, label) => { let n = 0; main = main.replace(re, () => { n++; return to; }); counts[label] = n; };
sub(/\.toLocaleString\(\)/g, '.toLocaleString(SCOPE_NUM_LOCALE)', "toLocaleString()");
sub(/\.toLocaleString\(undefined,/g, '.toLocaleString(SCOPE_NUM_LOCALE,', 'toLocaleString(undefined, ...)');
sub(/\.toLocaleString\('en(?:-US)?'\)/g, '.toLocaleString(SCOPE_NUM_LOCALE)', "toLocaleString('en' | 'en-US')");
sub(/\.toLocaleString\('en(?:-US)?',/g, '.toLocaleString(SCOPE_NUM_LOCALE,', "toLocaleString('en' | 'en-US', ...)");
main = main.replace(anchor, '<script>\n// The one locale of every number this page writes (a translated build sets its own; never the browser\'s, which made a German browser\n// show 1,775 as 1.775). The Web Worker runs this same script, so the constant exists there too.\nvar SCOPE_NUM_LOCALE = \'en-US\';\n// v92.01 HP-4: Worker compatibility stub.');
s = s.slice(0, at) + main + s.slice(end);
const left = (main.match(/\.toLocaleString\((?!SCOPE_NUM_LOCALE)/g) || []).length;
fs.writeFileSync(outp, s);
console.log(JSON.stringify({ replaced: counts, remaining_other_forms: left }));

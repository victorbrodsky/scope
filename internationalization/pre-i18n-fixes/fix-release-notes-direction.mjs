#!/usr/bin/env node
// The release-notes version note says "(Displayed release notes are associated with one of the previous versions)" whenever the notes'
// newest version differs from the page's, also when the notes are NEWER than the page (a page loaded before a release, reading the
// site's current scope-release-notes.json). This fix tells the two cases apart (owner's report of 2026-12-18; 93.39 re-release):
//   notes newer than the page  ->  " (Displayed release notes are associated with a later version, 93.39)"
//   notes older than the page  ->  " (Displayed release notes are associated with one of the previous versions)"   (unchanged)
//   same version               ->  hidden                                                                              (unchanged)
//
//   node fix-release-notes-direction.mjs <in.html> <out.html> [--check]
//
// One counted anchor in _updateMismatchWarning (outside compute_n_kernel); a second run reports "already applied" (marker
// scope-fix:rn-direction); every inline script must still compile; atomic write. The later-version note is a template literal, so the
// #748 extractor takes it as one unit with the version as a placeholder.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const argv = process.argv.slice(2);
const CHECK = argv.includes('--check');
const [inp, outp] = argv.filter((a) => !a.startsWith('--'));
if (!inp || (!outp && !CHECK)) { console.error('usage: node fix-release-notes-direction.mjs <in.html> <out.html> [--check]'); process.exit(2); }
let s = fs.readFileSync(inp, 'utf8');
const MARK = 'scope-fix:rn-direction';
if (s.includes(MARK)) { if (!CHECK) fs.writeFileSync(outp, s); console.log(JSON.stringify({ applied: 0, already: 1 })); process.exit(0); }
const OLD = "      scopeVersionMismatch.textContent = ' (Displayed release notes are associated with one of the previous versions)';\n";
const n = s.split(OLD).length - 1;
if (n !== 1) { console.error('anchor expected once, found ' + n); process.exit(1); }
const NEW = "      // " + MARK + ": the notes can be newer than this page (a page loaded before a release reads the site's current notes) or older\n" +
  "      if (isFinite(jsonNum) && isFinite(scopeNum) && jsonNum > scopeNum) scopeVersionMismatch.textContent = ` (Displayed release notes are associated with a later version, ${_v9337_displayVersion(jsonTopVersion)})`;\n" +
  "      else scopeVersionMismatch.textContent = ' (Displayed release notes are associated with one of the previous versions)';\n";
s = s.replace(OLD, NEW);
// every inline classic script still compiles
let bad = 0, scripts = 0;
for (const m of s.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
  const attrs = m[1] || ''; if (/type="(?!text\/javascript|module)[^"]*"/.test(attrs) || /src=/.test(attrs)) continue;
  scripts++; try { new vm.Script(m[2]); } catch (e) { if (!/module/.test(attrs)) bad++; }
}
if (bad) { console.error(bad + ' inline script(s) no longer compile'); process.exit(1); }
if (!CHECK) { const tmp = path.join(path.dirname(path.resolve(outp)), '.' + path.basename(outp) + '.tmp-' + process.pid); fs.writeFileSync(tmp, s); fs.renameSync(tmp, outp); }
console.log(JSON.stringify({ applied: 1, already: 0, scripts, check: CHECK }));

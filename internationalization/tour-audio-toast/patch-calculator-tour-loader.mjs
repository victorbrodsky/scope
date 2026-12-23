#!/usr/bin/env node
// The calculator's tour loader, opened as a file (file://, #700): a page saved on its own makes no request for a tour/ folder it
// does not have, so it prints no console line.
//
//   node patch-calculator-tour-loader.mjs <in calculator .html> <out .html> [--ticket N] [--dry-run]
//   The input is the unminified calculator: the English source, any later step of the language chain (source-748.html,
//   switch.html), or a built language page (pathology-ai-sample-size-calculator.<lang>.html, whose loader reads ../tour/). Minify
//   afterwards as usual. Exact anchors, counted (refused on any mismatch, nothing written); a second run is a no-op, and so is a run on
//   a page that carries the 93.39 fix bundle's version (marker scope-fix:tour-loader); every inline
//   script must still compile; atomic write.
//
// Why: on file:// no request can probe a local file, so the loader's probe is the script tag itself (#700). In a copy saved on
// its own ("Save Page As" on the site, which names the file after the page's title) the tag misses, and every browser prints one
// line: Chromium "Failed to load resource: net::ERR_FILE_NOT_FOUND", Firefox "Loading failed for the <script> with source ...",
// WebKit "Not allowed to load local resource: ...". A silent probe for a local file does not exist (a hidden iframe is silent in
// Chromium and Firefox but not in WebKit, and needs a page in tour/ that answers it).
// The change: on file://, only a page that keeps a file name of the site's tree looks for its tour/ folder: index.html, the
// English calculator pathology-ai-sample-size-calculator.html, a language's pathology-ai-sample-size-calculator.<lang>.html. A page
// under any other name makes no request (and drops a ?tour flag, as a missing folder does). Over http(s) nothing changes; in a
// saved tree (the repository, the archive, a downloaded site) the tour works as before. A copy saved on its own under a tree
// name (index.html downloaded alone) still prints its one line.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const argv = process.argv.slice(2);
const dry = argv.includes('--dry-run');
const ti = argv.indexOf('--ticket'), ticket = ti >= 0 ? argv[ti + 1] : null;
const pos = argv.filter((a, i) => !a.startsWith('--') && !(ti >= 0 && i === ti + 1));
const [inFile, outFile] = pos;
if (!inFile || (!outFile && !dry) || (ticket && !/^\d+$/.test(ticket))) { console.error('usage: node patch-calculator-tour-loader.mjs <in .html> <out .html> [--ticket N] [--dry-run]'); process.exit(2); }
const TAG = ticket ? `#${ticket}` : 'tour loader';
const MARK = 'function savedTreePage()';
const BASE_FIX = 'scope-fix:tour-loader';   // the 93.39 fix bundle's marker for this change (it runs this script, so MARK is there too)

const A = "  function load() {\n    if (LOCAL) {\n      if (window.ScopeTour) return;\n      var f = document.createElement('script');\n";
const B = "  // " + TAG + ": a page saved on its own (\"Save Page As\" names the file after the page's title) has no tour/ beside it, and the\n" +
  "  // script tag that misses prints a console line in every browser: on file:// only a page that keeps a file name of the site's tree\n" +
  "  // (index.html, pathology-ai-sample-size-calculator.html or a language's .<lang>.html) looks for its tour/ folder\n" +
  "  function savedTreePage() {\n" +
  "    try { return /^(index|pathology-ai-sample-size-calculator(\\.[a-z]{2,3}(-[a-z0-9]{2,8})*)?)\\.html?$/i.test(decodeURIComponent(location.pathname.split('/').pop() || '')); } catch (e) { return true; }\n" +
  "  }\n" +
  "  function load() {\n    if (LOCAL) {\n      if (window.ScopeTour) return;\n" +
  "      if (!savedTreePage()) { if (hasTourFlag()) stripTourFlag(); return; }\n" +
  "      var f = document.createElement('script');\n";

const src = fs.readFileSync(inFile, 'utf8');
if (src.includes(MARK) || src.includes(BASE_FIX)) { console.log(`${inFile}: already patched: nothing to do`); if (!dry && path.resolve(outFile) !== path.resolve(inFile)) fs.copyFileSync(inFile, outFile); process.exit(0); }
const n = src.split(A).length - 1;
if (n !== 1) { console.error(`${inFile}: the loader anchor occurs ${n} times (1 expected): nothing written`); process.exit(1); }
// the loader's own context, so that the anchor is the tour loader's and no other function's
const i = src.indexOf(A), ctx = src.slice(Math.max(0, i - 2500), i);
if (!/var SRC = '(\.\/|\.\.\/)tour\/scope-tour\.js';/.test(ctx) || !/function stripTourFlag\(\)/.test(ctx) || !/function hasTourFlag\(\)/.test(ctx)) { console.error(`${inFile}: the anchor is not inside the tour loader: nothing written`); process.exit(1); }
const out = src.replace(A, () => B);
// every inline script still compiles (classic scripts only)
let bad = 0, scripts = 0;
const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m;
while ((m = re.exec(out))) {
  const attrs = m[1] || '';
  if (/\bsrc=/.test(attrs) || /type="(?!text\/javascript|application\/javascript)[^"]*"/i.test(attrs)) continue;
  scripts++;
  try { new vm.Script(m[2]); } catch (e) { bad++; console.error('a script does not compile: ' + e.message); }
}
if (bad) { console.error('nothing written'); process.exit(1); }
if (dry) { console.log(`dry run: the change applies cleanly (${out.length - src.length} characters added; ${scripts} inline scripts compile); nothing written`); process.exit(0); }
const tmp = outFile + '.tmp-' + process.pid; fs.writeFileSync(tmp, out); fs.renameSync(tmp, outFile);
console.log(`${outFile}: the tour loader looks for tour/ only from a page with a tree name (${out.length - src.length} characters added; ${scripts} inline scripts compile)`);

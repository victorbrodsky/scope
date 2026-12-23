#!/usr/bin/env node
// Patch a WORKING COPY of the English user manual (manual/index.html) so that every language build of it keeps its structure (#748).
//
//   node patch-manual-readiness.mjs <in.html> <out.html>
//
// What it changes (and nothing else):
//   The table of contents leaves three links open before their nested list:
//     <li><a href="#design">4. Study design: the five decisions        (no </a>)
//       <ol> <li><a href="#mode">4.1 ...</a></li> ...
//   and the same for "7. How the numbers are calculated ..." (#methods) and "9. Reading the results" (#results).
//   A browser repairs this on screen (the unclosed link then wraps the start of the nested list), but the manual builder's units
//   follow the parsed tree: the unit of "4. Study design ..." swallowed the "<ol><li>" start of its sub-list, so every language manual
//   showed "...decisiones4.1 Mode: autonomous, assistive, or hybrid" with 4.1, 7.1 and 9.1 left in English.
//   The patch closes each of these links right after its title text. In English the only visible change is that the nested list is no
//   longer inside the section's link (its first entry stops underlining as part of the parent link).
// Safety: exact, counted anchors (refuses unless exactly the expected open links are found); a second run reports no change; atomic write.
import fs from 'node:fs';
import path from 'node:path';

const [inp, outp] = process.argv.slice(2);
if (!inp || !outp) { console.error('usage: node patch-manual-readiness.mjs <in.html> <out.html>'); process.exit(2); }
const src = fs.readFileSync(inp, 'utf8');
// a TOC link whose title text runs to the end of the line, followed by its nested list on the next line
const RE = /(<li><a href="#(design|methods|results)">)([^<\n]+?)(\n\s*<ol>)/g;
const found = [...src.matchAll(RE)].map((m) => m[2]);
const closed = ['design', 'methods', 'results'].filter((id) => new RegExp('<li><a href="#' + id + '">[^<\\n]+</a>\\n\\s*<ol>').test(src));
if (!found.length && closed.length === 3) { fs.writeFileSync(outp, src); console.log(JSON.stringify({ changed: 0, note: 'already patched' })); process.exit(0); }
if (found.join(',') !== 'design,methods,results') throw new Error('patch-manual-readiness: expected the three open TOC links design,methods,results; found [' + found.join(',') + ']');
const out = src.replace(RE, (m, open, id, title, list) => open + title.replace(/\s+$/, '') + '</a>' + list);
// every TOC link now closes on its own line
const toc = out.slice(out.indexOf('<nav'), out.indexOf('</nav>') > 0 ? out.indexOf('</nav>') : out.length);
const open = (toc.match(/<a href="#[^"]*">[^<\n]*\n/g) || []).length;
if (open) throw new Error('patch-manual-readiness: ' + open + ' TOC link(s) still open');
const tmp = path.join(path.dirname(path.resolve(outp)), '.' + path.basename(outp) + '.tmp-' + process.pid);
fs.writeFileSync(tmp, out); fs.renameSync(tmp, outp);
console.log(JSON.stringify({ changed: 3, closed: found }));

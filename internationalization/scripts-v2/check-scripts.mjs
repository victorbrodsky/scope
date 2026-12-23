#!/usr/bin/env node
// Syntax-check every inline JavaScript block of a built page (a translated string must never break the code around it).
//   node check-scripts.mjs <page.html>    exit 1 on the first error, with the line and the source around it
import fs from 'node:fs';
import { parse } from 'parse5';
import * as acorn from 'acorn';
const html = fs.readFileSync(process.argv[2], 'utf8');
const doc = parse(html, { sourceCodeLocationInfo: true });
let n = 0, bad = 0;
(function walk(el) {
  for (const k of el.childNodes || []) {
    if (k.nodeName === 'script') {
      const type = ((k.attrs || []).find((a) => a.name === 'type') || {}).value || '';
      const tn = (k.childNodes || [])[0];
      if (tn && (!type || /javascript|module/.test(type))) {
        n++;
        const code = html.slice(tn.sourceCodeLocation.startOffset, tn.sourceCodeLocation.endOffset);
        try { acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }); }
        catch (e) {
          bad++;
          const pos = e.pos || 0, line = html.slice(0, tn.sourceCodeLocation.startOffset + pos).split('\n').length;
          console.log(`script ${n}: ${e.message} at page line ${line}\n  ...${code.slice(Math.max(0, pos - 160), pos)}⟪HERE⟫${code.slice(pos, pos + 120)}...`);
        }
      }
    }
    walk(k);
  }
})(doc);
console.log(`scripts ${n} bad ${bad}`);
process.exit(bad ? 1 : 0);

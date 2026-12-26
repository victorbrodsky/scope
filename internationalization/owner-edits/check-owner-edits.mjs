#!/usr/bin/env node
// The owner's own wording in a language (owner-edits/<lang>.<doc>-edits.json) must survive every re-translation and review. This checks
// that each memory holds it and, optionally, that the built pages show it. Exit 1 on a miss (then re-apply with scripts-v2/merge-tm.mjs
// --into <tm> --out <new tm> --edits owner-edits/<lang>.<doc>-edits.json; an edit whose "before" no longer matches is re-made by hand).
//   node check-owner-edits.mjs --tms <folder with <lang>/<lang>.manual.tm.json> [--site <site tree with <lang>/manual/index.html>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const tms = arg('--tms'), site = arg('--site');
if (!tms && !site) { console.error('usage: check-owner-edits.mjs --tms <dir> [--site <dir>]'); process.exit(2); }
const strip = (s) => s.replace(/<\/?[gx]\d+\/?>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
let bad = 0, ok = 0;
for (const f of fs.readdirSync(HERE).filter((n) => /^[a-z]{2,3}\.[a-z]+-edits\.json$/.test(n)).sort()) {
  const E = JSON.parse(fs.readFileSync(path.join(HERE, f), 'utf8')), L = E.lang, doc = E.doc;
  if (tms) {
    const p = path.join(tms, L, `${L}.${doc}.tm.json`);
    if (!fs.existsSync(p)) { console.log(`MISS ${f}: no memory ${p}`); bad++; continue; }
    const U = JSON.parse(fs.readFileSync(p, 'utf8')).units;
    for (const e of E.edits) {
      const u = U[e.key];
      if (u && u.en === e.en && u.tr === e.after) { ok++; continue; }
      bad++; console.log(`MISS ${L} ${doc} ${e.key}: ${u ? (u.en !== e.en ? 'the English changed' : 'the translation is ' + JSON.stringify(u.tr).slice(0, 160)) : 'no unit'}`);
    }
  }
  if (site && doc === 'manual') {
    const p = path.join(site, L, 'manual', 'index.html');
    if (!fs.existsSync(p)) { console.log(`MISS ${f}: no built manual ${p}`); bad++; continue; }
    const html = strip(fs.readFileSync(p, 'utf8'));
    for (const e of E.edits) { const t = strip(e.after); if (html.includes(t)) ok++; else { bad++; console.log(`MISS ${L} built manual: ${JSON.stringify(t).slice(0, 120)}`); } }
  }
}
console.log(`check-owner-edits: ${ok} ok, ${bad} missing`);
process.exit(bad ? 1 : 0);

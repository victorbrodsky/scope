#!/usr/bin/env node
// Extract the translatable units of the site's English privacy policy and terms of use (#725 with #748, document type "privacy") into
// one catalog, in the format of extract.mjs (their texts share one TM per language).
//   node extract-privacy.mjs <privacy-policy.html> <terms-of-use.html> <out-dir>
// Writes <out-dir>/catalog.en.json (unique units in source order, the privacy policy first, each with the page it comes from).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { extractUnits } from './lib/units.mjs';

const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const outDir = files.pop();
if (files.length < 1 || !outDir) { console.error('usage: node extract-privacy.mjs <privacy-policy.html> <terms-of-use.html> <out-dir>'); process.exit(2); }
const byKey = new Map(), list = [], sources = [];
let offset = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  sources.push({ file: path.basename(f), sha256: crypto.createHash('sha256').update(src).digest('hex') });
  for (const u of extractUnits(src).units) {
    const e = byKey.get(u.key);
    if (e) { e.count++; continue; }
    const x = Object.assign({ key: u.key, kind: u.kind, text: u.text, ctx: u.ctx, count: 1, first: offset + u.start, page: path.basename(f) }, u.sentence ? { sentence: u.sentence } : {});
    byKey.set(u.key, x); list.push(x);
  }
  offset += src.length;
}
list.sort((a, b) => a.first - b.first);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'catalog.en.json'), JSON.stringify({ source: sources.map((s) => s.file).join(' + '), sha256: sources.map((s) => s.sha256).join(','), extracted_at: new Date().toISOString(), units: list }, null, 1));
const chars = list.reduce((a, u) => a + u.text.length, 0);
console.log(JSON.stringify({ files: sources.length, unique: list.length, chars }));

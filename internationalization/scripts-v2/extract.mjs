#!/usr/bin/env node
// Extract the translatable units of the English calculator into a catalog.
//   node extract.mjs <english-source.html> <out-dir> [--freeze-words]
// --freeze-words records every capitalized single-word decision of this run in lib/single-words.json (deterministic extraction: the
// operating system's word list is then consulted only for a word the file does not decide, and such words are listed for a person).
// Writes <out-dir>/catalog.en.json (unique units in source order, with context and occurrence count),
// <out-dir>/hazards.json (code that reads English back from the page) and prints the volume.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { extractUnits, SINGLE_WORD_DECISIONS, UNDECIDED_SINGLE_WORDS } from './lib/units.mjs';

const [srcPath, outDir] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const FREEZE = process.argv.includes('--freeze-words');
if (!srcPath || !outDir) { console.error('usage: node extract.mjs <english-source.html> <out-dir>'); process.exit(2); }
const t0 = Date.now();
const src = fs.readFileSync(srcPath, 'utf8');
const { units, hazards } = extractUnits(src, { withHazards: true });
const byKey = new Map();
for (const u of units) {
  const e = byKey.get(u.key);
  if (e) { e.count++; continue; }
  byKey.set(u.key, Object.assign({ key: u.key, kind: u.kind, text: u.text, ctx: u.ctx, count: 1, first: u.start }, u.sentence ? { sentence: u.sentence } : {}));   // #752: a plural phrase's sentence
}
const list = [...byKey.values()].sort((a, b) => a.first - b.first);
fs.mkdirSync(outDir, { recursive: true });
const sha256 = crypto.createHash('sha256').update(src).digest('hex');
fs.writeFileSync(path.join(outDir, 'catalog.en.json'), JSON.stringify({ source: path.basename(srcPath), sha256, extracted_at: new Date().toISOString(), units: list }, null, 1));
fs.writeFileSync(path.join(outDir, 'hazards.json'), JSON.stringify(hazards, null, 1));
if (FREEZE) {
  const f = new URL('./lib/single-words.json', import.meta.url);
  let prev = { accepted: [], rejected: [] }; try { prev = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* first freeze */ }
  const acc = new Set(prev.accepted), rej = new Set(prev.rejected);
  for (const [w, ok] of SINGLE_WORD_DECISIONS) { if (ok) { acc.add(w); rej.delete(w); } else if (!acc.has(w)) rej.add(w); }
  fs.writeFileSync(f, JSON.stringify({ note: 'Capitalized single words: accepted = translated as a label; rejected = kept as code. Written by extract.mjs --freeze-words; edit by hand to change a decision.', accepted: [...acc].sort(), rejected: [...rej].sort() }, null, 1));
}
if (UNDECIDED_SINGLE_WORDS.size) fs.writeFileSync(path.join(outDir, 'undecided-single-words.json'), JSON.stringify([...UNDECIDED_SINGLE_WORDS].sort().map((w) => ({ word: w, decided_by_os_dictionary: SINGLE_WORD_DECISIONS.get(w) })), null, 1));
const chars = list.reduce((a, u) => a + u.text.length, 0);
const words = list.reduce((a, u) => a + (u.text.replace(/<[^>]+>|⟦\d+⟧/g, ' ').match(/\p{L}+/gu) || []).length, 0);
const kinds = {}; for (const u of list) { kinds[u.kind] = kinds[u.kind] || { units: 0, chars: 0 }; kinds[u.kind].units++; kinds[u.kind].chars += u.text.length; }
const hz = {}; for (const h of hazards) hz[h.kind] = (hz[h.kind] || 0) + 1;
console.log(JSON.stringify({ undecided_single_words: UNDECIDED_SINGLE_WORDS.size, occurrences: units.length, unique: list.length, chars, words, kinds, hazards: hz, seconds: (Date.now() - t0) / 1000 }, null, 1));

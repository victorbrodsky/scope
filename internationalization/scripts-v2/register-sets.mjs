#!/usr/bin/env node
// Find the register sets of an English page (lib/register-sets.mjs) and write them beside its catalog, where translate.mjs, review.mjs
// and check-tm.mjs read them (a set applies to a language only when its termbase has "registers": {"<set>": ...}).
//   node register-sets.mjs <english.html> <catalog dir> [--set methods]
// Writes <catalog dir>/register-sets.json and prints the counts. Run it after extract.mjs, on the same English page.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { registerSets, SET_CONFIG } from './lib/register-sets.mjs';

const pos = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] || '').startsWith('--'));
const [page, dir] = pos;
if (!page || !dir) { console.error('usage: node register-sets.mjs <english.html> <catalog dir> [--set methods]'); process.exit(2); }
const i = process.argv.indexOf('--set');
const config = i > 0 ? Object.fromEntries(process.argv[i + 1].split(',').map((s) => [s, SET_CONFIG[s]])) : SET_CONFIG;
const t0 = Date.now();
const src = fs.readFileSync(page, 'utf8');
const sets = registerSets(src, config);
const doc = { source: path.basename(page), sha256: crypto.createHash('sha256').update(src).digest('hex'), written_at: new Date().toISOString(), sets };
fs.mkdirSync(dir, { recursive: true });
const tmp = path.join(dir, 'register-sets.json.tmp'); fs.writeFileSync(tmp, JSON.stringify(doc, null, 1)); fs.renameSync(tmp, path.join(dir, 'register-sets.json'));
console.log(JSON.stringify({ seconds: (Date.now() - t0) / 1000, sets: Object.fromEntries(Object.entries(sets).map(([k, s]) => [k, { functions: s.functions.length, keys: s.keys.length, variants: s.variants.length, conflicts: s.conflicts.length }])) }));

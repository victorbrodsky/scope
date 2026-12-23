#!/usr/bin/env node
// Push an English update to a language build: translate only what changed, rebuild everything else from the translation memory.
//
//   node update.mjs --old <english-before.html> --new <english-after.html> --lang es --tm <es.tm.json> --out <dir>
//                   [--langs en,es] [--dry-run] [--model claude-opus-5-5] [--effort medium]
//
// 1. Extract both English versions and compare their units by content hash:
//      unchanged  same key in both: its translation is reused as it is (no model call);
//      added      a key only in the new version: a new or an edited sentence;
//      removed    a key only in the old version (its translation stays in the TM, marked retired, for reuse).
// 2. Each added unit is matched to the removed unit it most likely replaces (same place in the source, similar wording); that pair goes
//    to the model in post-edit mode: the old English, its translation and the new English, so only the edit changes in the translation.
//    Its neighbours travel with it as read-only context, with their current translations.
// 3. The language page is rebuilt from the new English source; its scripts are syntax-checked.
// A code-only change (HTML, CSS or JavaScript with no reader-facing text changed) finds no added unit and costs no model call at all.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { extractUnits } from './lib/units.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
if (!args.old || !args.new || !args.lang || !args.tm || !args.out) { console.error('usage: node update.mjs --old <en-before.html> --new <en-after.html> --lang <code> --tm <tm.json> --out <dir>'); process.exit(2); }
const here = path.dirname(new URL(import.meta.url).pathname);
const t0 = Date.now();
fs.mkdirSync(args.out, { recursive: true });

// 1. the two catalogs
const ex = (f) => { const src = fs.readFileSync(f, 'utf8'); return extractUnits(src).units; };
const oldU = ex(args.old), newU = ex(args.new);
const oldKeys = new Set(oldU.map((u) => u.key)), newKeys = new Set(newU.map((u) => u.key));
const uniq = (list) => { const m = new Map(); for (const u of list) if (!m.has(u.key)) m.set(u.key, u); return [...m.values()]; };
const added = uniq(newU.filter((u) => !oldKeys.has(u.key)));
const removed = uniq(oldU.filter((u) => !newKeys.has(u.key)));
const tmDoc = JSON.parse(fs.readFileSync(args.tm, 'utf8'));
const missingAlready = uniq(newU.filter((u) => oldKeys.has(u.key) && !tmDoc.units[u.key]));   // never translated before (e.g. a failed item)

// 2. match each added unit to the removed unit it replaces: nearest in source order among those with similar words (Dice on word bigrams)
const words = (t) => t.replace(/<[^>]+>|⟦\d+⟧/g, ' ').toLowerCase().match(/\p{L}+/gu) || [];
const bigrams = (t) => { const w = words(t); const s = new Set(); for (let i = 0; i < w.length - 1; i++) s.add(w[i] + ' ' + w[i + 1]); w.forEach((x) => s.add(x)); return s; };
const dice = (a, b) => { const A = bigrams(a), B = bigrams(b); let n = 0; for (const x of A) if (B.has(x)) n++; return (2 * n) / Math.max(1, A.size + B.size); };
const hints = {};
const removedPool = removed.filter((r) => tmDoc.units[r.key]);
for (const a of added) {
  let best = null, bestScore = 0;
  for (const r of removedPool) {
    const sim = dice(a.text, r.text); if (sim < 0.5) continue;
    const near = 1 / (1 + Math.abs(a.start - r.start) / 20000);       // positions shift a little with every edit
    const score = sim * 0.8 + near * 0.2;
    if (score > bestScore) { best = r; bestScore = score; }
  }
  if (best) hints[a.key] = { was_en: tmDoc.units[best.key].en, was_tr: tmDoc.units[best.key].tr, similarity: +dice(a.text, best.text).toFixed(2) };
}
const todo = [...added, ...missingAlready];
const report = { lang: args.lang, old: path.basename(args.old), new: path.basename(args.new), units_new: newU.length, unique_new: newKeys.size, added: added.length, removed: removed.length, post_edit: Object.keys(hints).length, never_translated: missingAlready.length, model_calls: 0 };
console.log(JSON.stringify(report));
fs.writeFileSync(path.join(args.out, 'update-diff.json'), JSON.stringify({ report, added: added.map((u) => ({ key: u.key, text: u.text, ctx: u.ctx, was: hints[u.key] || null })), removed: removed.map((u) => ({ key: u.key, text: u.text.slice(0, 400) })) }, null, 1));
if (args['dry-run']) process.exit(0);

// translate the added units (post-edit where matched), with neighbours as context
let usage = null;
if (todo.length) {
  // a catalog of the new version (for neighbours) and the list of keys to translate
  const catPath = path.join(args.out, 'catalog.new.json'); const keysPath = path.join(args.out, 'keys.json'); const hintsPath = path.join(args.out, 'hints.json');
  const seen = new Set(); const catUnits = [];
  for (const u of [...newU].sort((a, b) => a.start - b.start)) { if (seen.has(u.key)) continue; seen.add(u.key); catUnits.push(Object.assign({ key: u.key, kind: u.kind, text: u.text, ctx: u.ctx }, u.sentence ? { sentence: u.sentence } : {})); }   // #752
  fs.writeFileSync(catPath, JSON.stringify({ units: catUnits }));
  fs.writeFileSync(keysPath, JSON.stringify(todo.map((u) => u.key)));
  fs.writeFileSync(hintsPath, JSON.stringify(hints));
  const log = path.join(args.out, 'usage-update.jsonl');
  const out = execFileSync('node', [path.join(here, 'translate.mjs'), '--catalog', catPath, '--lang', args.lang, '--tm', args.tm, '--keys', keysPath, '--hints', hintsPath, '--context', '--log', log,
    '--model', args.model || 'claude-opus-5-5', '--effort', args.effort || 'medium', '--concurrency', '4', '--batch-chars', '6000'], { encoding: 'utf8' });
  const last = out.trim().split('\n').pop(); usage = JSON.parse(last);
  report.model_calls = usage.totals.calls;
}
// retire translations of removed units (kept for reuse, not built)
const tm2 = JSON.parse(fs.readFileSync(args.tm, 'utf8'));
tm2.retired = tm2.retired || {};
for (const r of removed) if (tm2.units[r.key]) { tm2.retired[r.key] = Object.assign({ retired_at: new Date().toISOString() }, tm2.units[r.key]); delete tm2.units[r.key]; }
fs.writeFileSync(args.tm, JSON.stringify(tm2, null, 1));

// 3. rebuild and check
const b = execFileSync('node', [path.join(here, 'build.mjs'), '--source', args.new, '--lang', args.lang, '--tm', args.tm, '--out', path.join(args.out,'built'), '--langs', args.langs || 'en,' + args.lang], { encoding: 'utf8' }).trim().split('\n').pop();
let syntax = 'ok';
execFileSync('node', [path.join(here, 'check-scripts.mjs'), path.join(args.out, 'built', `pathology-ai-sample-size-calculator.${args.lang}.html`)], { encoding: 'utf8' });
const summary = Object.assign(report, { build: JSON.parse(b), syntax, translate: usage && { totals: usage.totals, wall_minutes: usage.wall_minutes, failures: usage.failures }, seconds: (Date.now() - t0) / 1000 });
fs.writeFileSync(path.join(args.out, 'update-report.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify(summary));

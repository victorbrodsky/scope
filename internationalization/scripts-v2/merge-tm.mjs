#!/usr/bin/env node
// Merge translation-memory additions into a copy of a TM, and apply keyed edits, without ever writing the input.
//
//   node merge-tm.mjs --into <xx.tm.json> --out <NEW xx.tm.json> [--from <tm or additions.json>]... [--edits <edits.json>]...
//                     [--on-conflict stop|keep|take] [--report <report.json>]
//
//   --from    a whole TM ({ lang, units: { key: entry } }) or an additions file ({ key: entry }); an entry is { en, tr, ... }. A key the TM
//             lacks is added; an identical entry (same en and tr) is skipped; a key whose English or translation differs is a conflict:
//             stop (default: nothing is written), keep the TM's, or take the addition's (the replaced text stays in tr_before_merge).
//   --edits   keyed edits a person decided ([{ key, en?, before, after, why? }] or { lang, edits: [...] }): the TM's current translation
//             must be exactly "before" (else the run stops), and becomes "after" (tr_before_edit keeps it; status "edited", marked
//             reviewed by the decision, so a model review does not undo it).
//   The output must be new; the report lists every key added, skipped, in conflict and edited (before -> after).
import fs from 'node:fs';

const argv = process.argv.slice(2);
const all = (k) => argv.flatMap((x, i) => (x === k ? [argv[i + 1]] : []));
const one = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const into = one('--into'), out = one('--out'), policy = one('--on-conflict', 'stop'), rep = one('--report', null);
if (!into || !out) { console.error('usage: node merge-tm.mjs --into <tm> --out <new tm> [--from <file>]... [--edits <file>]... [--on-conflict stop|keep|take]'); process.exit(2); }
if (!['stop', 'keep', 'take'].includes(policy)) { console.error('--on-conflict stop|keep|take'); process.exit(2); }
if (fs.existsSync(out)) { console.error('--out must be new: ' + out); process.exit(2); }
const tm = JSON.parse(fs.readFileSync(into, 'utf8'));
if (!tm.units) { console.error('--into is not a TM (no units)'); process.exit(2); }
const report = { into, out, policy, from: [], edits: [] };
const conflicts = [];
for (const f of all('--from')) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (j.lang && tm.lang && j.lang !== tm.lang) { console.error(`${f} is a ${j.lang} TM, --into is ${tm.lang}`); process.exit(1); }
  const add = j.units || j, r = { file: f, added: [], identical: 0, conflict: [] };
  for (const [k, e] of Object.entries(add)) {
    if (!e || typeof e.en !== 'string' || typeof e.tr !== 'string') { console.error(`${f}: ${k} is not an entry { en, tr }`); process.exit(1); }
    const cur = tm.units[k];
    if (!cur) { tm.units[k] = e; r.added.push(k); continue; }
    if (cur.en === e.en && cur.tr === e.tr) { r.identical++; continue; }
    // an addition re-merged after a keyed edit or a reviewer's fix of that entry (its text is one the entry replaced, or the entry was fixed
    // by a reviewer or edited by a person since; the addition is not itself a person's edit): the newer text stands
    if (cur.en === e.en && (cur.tr_before_edit === e.tr || cur.tr_before_merge === e.tr || cur.tr_before_review === e.tr || cur.tr_before_fix === e.tr || (/^(reviewed-fixed|edited)$/.test(cur.status || '') && e.status !== 'edited'))) { r.superseded = (r.superseded || 0) + 1; continue; }
    r.conflict.push({ key: k, tm: { en: cur.en, tr: cur.tr }, addition: { en: e.en, tr: e.tr } });
    if (policy === 'take') tm.units[k] = Object.assign({}, e, { tr_before_merge: cur.tr });
  }
  conflicts.push(...r.conflict);
  report.from.push({ file: f, added: r.added.length, identical: r.identical, superseded: r.superseded || 0, conflicts: r.conflict.length, added_keys: r.added, conflict_list: r.conflict });
}
if (conflicts.length && policy === 'stop') { console.log(JSON.stringify(report, null, 1)); console.error(`${conflicts.length} conflict(s): nothing written (--on-conflict keep or take to decide)`); process.exit(1); }
for (const f of all('--edits')) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8')), list = Array.isArray(j) ? j : j.edits;
  if (!Array.isArray(list)) { console.error(`${f}: no edits list`); process.exit(1); }
  if (!Array.isArray(j) && j.lang && tm.lang && j.lang !== tm.lang) continue;   // an edits file of another language
  for (const e of list) {
    const cur = tm.units[e.key];
    if (!cur) { console.error(`${f}: no entry ${e.key}`); process.exit(1); }
    if (e.en != null && cur.en !== e.en) { console.error(`${f}: ${e.key}: the English is ${JSON.stringify(cur.en)}, not ${JSON.stringify(e.en)}`); process.exit(1); }
    if (cur.tr === e.after) { report.edits.push({ key: e.key, status: 'already', after: e.after }); continue; }
    if (cur.tr !== e.before) { console.error(`${f}: ${e.key}: the translation is ${JSON.stringify(cur.tr)}, not the expected ${JSON.stringify(e.before)}`); process.exit(1); }
    // a person's decision: marked reviewed by it, so review.mjs --scope changed leaves it (a later English change still makes it stale)
    const now = new Date().toISOString();
    tm.units[e.key] = Object.assign({}, cur, { tr: e.after, tr_before_edit: cur.tr, status: 'edited', edited_at: now, reviewed_at: now, reviewer: e.by || 'owner decision', edit_why: e.why || null });
    delete tm.units[e.key].review_blocked;
    report.edits.push({ key: e.key, en: cur.en, before: e.before, after: e.after, why: e.why || null });
  }
}
tm.updated_at = new Date().toISOString();
const tmp = out + '.tmp-' + process.pid; fs.writeFileSync(tmp, JSON.stringify(tm, null, 2) + '\n'); fs.renameSync(tmp, out);
if (rep) fs.writeFileSync(rep, JSON.stringify(report, null, 1));
console.log(JSON.stringify({ out, added: report.from.reduce((a, r) => a + r.added, 0), identical: report.from.reduce((a, r) => a + r.identical, 0), conflicts: conflicts.length, edits: report.edits.length }));

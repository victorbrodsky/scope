#!/usr/bin/env node
// Check a TM against a catalog with the current validator: lists every unit whose stored translation no longer passes (a stricter check,
// or an English edit). Exit 1 when any fails.   node check-tm.mjs --catalog <catalog.en.json> --tm <tm.json> --lang <code> [--out file]
//   [--sets <register-sets.json>] [--termbase <file>]: a register set the termbase defines is checked under its own TM keys (context
//   variants included) and against its forbidden forms (default: <catalog dir>/register-sets.json and termbase/<lang>.json)
import fs from 'node:fs';
import path from 'node:path';
import { validateUnit } from './lib/validate.mjs';
import { annotateCatalog, tmKeyOf } from './lib/register-sets.mjs';
import { ctxKeyOf, norm } from './lib/units.mjs';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1]]); return a; }, []));
const here = path.dirname(new URL(import.meta.url).pathname);
const setsPath = args.sets || path.join(path.dirname(args.catalog), 'register-sets.json');
const setsDoc = fs.existsSync(setsPath) ? JSON.parse(fs.readFileSync(setsPath, 'utf8')).sets || {} : {};
const tbPath = args.termbase || path.join(here, 'termbase', args.lang + '.json');
const REG = Object.fromEntries(Object.entries((fs.existsSync(tbPath) ? JSON.parse(fs.readFileSync(tbPath, 'utf8')).registers : null) || {}).filter(([k]) => setsDoc[k]));
const cat = annotateCatalog(JSON.parse(fs.readFileSync(args.catalog, 'utf8')).units, setsDoc, Object.keys(REG));
const sets = {};
const tm = JSON.parse(fs.readFileSync(args.tm, 'utf8')).units;
const bad = []; let ok = 0, missing = 0;
for (const u of cat) {
  if (u.set) sets[u.set] = sets[u.set] || { ok: 0, missing: 0, invalid: 0, variants_on_shared: 0 };
  // a context variant without its own entry prints the shared one (the builder's fallback): that text is checked under the set's rule
  // the builder's lookup: a context variant of the unit's (first) context, then the shared entry; a text translated only under its
  // context key (a reviewer's choice for one place) is not missing
  // (build.mjs get(): tm[ctxKeyOf(u)] || tm[u.key], the English compared after norm(), so " per ⟦0⟧" and "per ⟦0⟧", one key, each find
  // their own context entry)
  const own = u.tmKey ? tm[u.tmKey] : (tm[ctxKeyOf(u)] || tm[u.key]), e = own || (u.tmKey ? tm[u.key] : null);
  if (u.tmKey && !own && e) sets[u.set].variants_on_shared++;
  if (!e || norm(e.en) !== norm(u.text)) { if (u.tmKey && !own) continue; missing++; if (u.set) sets[u.set].missing++; continue; }
  const errs = validateUnit(u, e.tr, { lang: args.lang });
  const r = u.set && REG[u.set]; if (r && r.forbid) { const m = new RegExp(r.forbid, 'u').exec(e.tr); if (m) errs.push(`register: the "${u.set}" set forbids ${m[0]}`); }
  if (u.set) sets[u.set][errs.length ? 'invalid' : 'ok']++;
  if (errs.length) bad.push({ key: tmKeyOf(u), errs, en: u.text.slice(0, 300), tr: e.tr.slice(0, 300) }); else ok++;
}
if (args.out) fs.writeFileSync(args.out, JSON.stringify(bad, null, 1));
console.log(JSON.stringify(Object.assign({ ok, missing, invalid: bad.length }, Object.keys(sets).length ? { register_sets: sets } : {})));
for (const b of bad.slice(0, 20)) console.log(JSON.stringify(b));
process.exit(bad.length ? 1 : 0);

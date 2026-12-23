#!/usr/bin/env node
// Independent review of machine translations (MQM-style), applying the reviewer's fix where it reports a critical or major error.
//
//   node review.mjs --catalog <catalog.en.json> --lang es --tm <es.tm.json> [--model claude-opus-5-5] [--effort medium]
//                   [--scope all|changed|high] [--batch-chars 12000] [--concurrency 8] [--log <usage.jsonl>]
//
//   --scope all      every machine translation not yet reviewed (the first full translation of a language);
//           changed  only units translated or edited since the last review (an update);
//           high     units in the methods, results, safety notice, patient note and glossary (risk-based sampling).
//   --sets <file>    the register sets (register-sets.mjs; default <catalog dir>/register-sets.json): a set the termbase defines
//                    ("registers") is reviewed in batches of its own, against its own register lines, and its context variants are
//                    reviewed under their own TM keys; --set <name> reviews only that set's units.
// The reviewer sees the English and the translation only, returns only the items with an error ({i, sev, cat, why, fix}); a fix for a
// critical or major error replaces the translation when it passes the validator; minor ones are logged for the human reviewers.
// Best practice: a reviewer from another model family than the translator (an LLM judge favours its own outputs); --model takes any
// model the CLI can reach, and callModel() is the one function to replace for another provider.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { validateUnit } from './lib/validate.mjs';
import { LANGS } from './lib/langs.mjs';
import { annotateCatalog, tmKeyOf } from './lib/register-sets.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const lang = args.lang;
if (!args.catalog || !lang || !args.tm) { console.error('usage: node review.mjs --catalog <catalog.en.json> --lang <code> --tm <tm.json>'); process.exit(2); }
const MODEL = args.model || 'claude-opus-5-5', EFFORT = args.effort || 'medium', SCOPE = args.scope || 'all';
const BATCH_CHARS = +(args['batch-chars'] || 12000), CONC = +(args.concurrency || 8);
const here = path.dirname(new URL(import.meta.url).pathname);
const L = LANGS[lang];
const tb = JSON.parse(fs.readFileSync(args.termbase || path.join(here, 'termbase', lang + '.json'), 'utf8'));
const sys = fs.readFileSync(path.join(here, 'prompts', 'review.system.md'), 'utf8')
  .replace(/\{LANG_NAME\}/g, L.enName || L.name).replace(/\{VARIANT\}/g, L.variant)
  .replace('{TERMS}', tb.terms.map(([en, tr]) => `${en} = ${tr}`).join('; ') + (tb.keep && tb.keep.length ? `\nKeep unchanged (never 'fix' these into a translation): ${tb.keep.join(', ')}.` : '')).replace('{STYLE}', (tb.style || []).map((s) => '- ' + s).join('\n'));
const sysFile = path.join(os.tmpdir(), `scope-i18n-review-${lang}-${process.pid}.md`); fs.writeFileSync(sysFile, sys);
const setsPath = args.sets || path.join(path.dirname(args.catalog), 'register-sets.json');
const setsDoc = fs.existsSync(setsPath) ? JSON.parse(fs.readFileSync(setsPath, 'utf8')).sets || {} : {};
const REG = Object.fromEntries(Object.entries(tb.registers || {}).filter(([k]) => setsDoc[k]));
const sysFiles = { '': sysFile };
for (const [name, r] of Object.entries(REG)) { sysFiles[name] = sysFile.replace(/\.md$/, `-${name}.md`); fs.writeFileSync(sysFiles[name], sys + `\n\nRegister set "${name}": these items belong to ${setsDoc[name].about || name}. For them, these lines replace the register line of the Style section above (a translation in another register is a style error of severity major):\n` + (r.style || []).map((x) => '- ' + x).join('\n')); }
const validate = (u, tr) => { const errs = validateUnit(u, tr, { lang }); const r = u.set && REG[u.set]; if (!errs.length && r && r.forbid && new RegExp(r.forbid, 'u').test(String(tr))) errs.push(`register: the "${u.set}" set forbids ${new RegExp(r.forbid, 'u').exec(String(tr))[0]}`); return errs; };
const LOG = args.log || path.join(path.dirname(args.tm), `usage-review-${lang}.jsonl`);

const cat = JSON.parse(fs.readFileSync(args.catalog, 'utf8'));
const catUnits = annotateCatalog(cat.units, setsDoc, Object.keys(REG));
const tmDoc = JSON.parse(fs.readFileSync(args.tm, 'utf8'));
const catIndex = new Map(cat.units.map((u, i) => [u.key, i]));
const HIGH = /section-0[4589]|section-10|methods|Methodology|legend|LEGEND|prop body|prop why|_v9231|justif|safety|patient/i;
const todo = catUnits.filter((u) => {
  if (args.set && u.set !== args.set) return false;
  const e = tmDoc.units[tmKeyOf(u)]; if (!e || e.en !== u.text) return false;
  if (e.review_blocked) return true;
  if (SCOPE === 'all') return !e.reviewed_at;
  if (SCOPE === 'changed') return !e.reviewed_at || e.at > e.reviewed_at;
  return HIGH.test(u.ctx) && !e.reviewed_at;
});
const batches = [];
for (const setName of Object.keys(sysFiles)) {   // one register per batch
  let cur = [], chars = 0;
  for (const u of todo.filter((x) => (x.set || '') === setName)) { const n = u.text.length + tmDoc.units[tmKeyOf(u)].tr.length; if (cur.length && chars + n > BATCH_CHARS) { batches.push(cur); cur = []; chars = 0; } cur.push(u); chars += n; }
  if (cur.length) batches.push(cur);
}
console.log(JSON.stringify({ lang, model: MODEL, scope: SCOPE, units: todo.length, batches: batches.length }));

function callModel(text, attempt = 0, set = '') {
  return new Promise((resolve) => {
    const ch = spawn('claude', ['-p', '--model', MODEL, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--setting-sources', '', '--system-prompt-file', sysFiles[set || ''], '--effort', EFFORT], { stdio: ['pipe', 'pipe', 'pipe'], cwd: os.tmpdir() });
    let out = ''; ch.stdout.on('data', (d) => (out += d));
    const killer = setTimeout(() => ch.kill('SIGTERM'), 60000 * +(args['call-timeout-min'] || 15));
    ch.on('close', async () => { clearTimeout(killer); let j = null; try { j = JSON.parse(out); } catch (e) { /* */ } if ((!j || j.is_error) && attempt < 3) { await new Promise((r) => setTimeout(r, 5000 * (attempt + 1))); return resolve(callModel(text, attempt + 1, set)); } resolve(j || { is_error: true }); });
    ch.stdin.end(text);
  });
}
const parse = (t) => { const s = String(t || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}'); try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; } };
const totals = { calls: 0, input: 0, cache_create: 0, cache_read: 0, output: 0, cost_usd: 0, reviewed: 0, issues: { critical: 0, major: 0, minor: 0 }, fixed: 0, fix_rejected: 0, unparsed_batches: 0 };
const findings = [];
const t0 = Date.now(); let next = 0, done = 0;
await Promise.all(Array.from({ length: Math.min(CONC, batches.length) }, async () => {
  while (next < batches.length) {
    const bi = next++; const units = batches[bi];
    const items = units.map((u, i) => ({ i: String(i), en: u.text, tr: tmDoc.units[tmKeyOf(u)].tr, c: String(u.ctx || '').replace(/^js /, '').slice(0, 48) }));
    // the neighbouring pieces (the texts that fill or follow an item's slots in one sentence), read-only: without them a reviewer saw a
    // host piece alone and removed a verb its filling piece had left to it (Japanese lead, unit c2ba2a331ff0)
    const ctxKeys = new Set();
    for (const u of units) { const k = catIndex.get(u.key); for (const d of [-2, -1, 1, 2]) { const n = cat.units[k + d]; if (n && tmDoc.units[n.key] && !units.some((x) => x.key === n.key) && tmDoc.units[n.key].en === n.text) ctxKeys.add(n.key); } }
    const context = [...ctxKeys].slice(0, 60).map((k) => ({ en: tmDoc.units[k].en, tr: tmDoc.units[k].tr }));
    const j = await callModel(JSON.stringify(context.length ? { items, context } : items), 0, units[0].set || '');
    const u2 = (j && j.usage) || {};
    totals.calls++; totals.input += u2.input_tokens || 0; totals.cache_create += u2.cache_creation_input_tokens || 0; totals.cache_read += u2.cache_read_input_tokens || 0; totals.output += u2.output_tokens || 0; totals.cost_usd += (j && j.total_cost_usd) || 0;
    const ans = parse(j && j.result);
    if (!ans || !Array.isArray(ans.issues)) totals.unparsed_batches++;
    const now = new Date().toISOString();
    if (ans && Array.isArray(ans.issues)) {
      const indices = ans.issues.map(x=>String(x.i));
      // a malformed answer approves nothing in its batch (Astra); the run goes on, and the batch is picked up again by the next run
      if(ans.issues.some(x=>!/^\d+$/.test(String(x.i)) || !units[+x.i] || !['critical','major','minor'].includes(x.sev)) || new Set(indices).size!==indices.length) { totals.invalid_batches = (totals.invalid_batches || 0) + 1; fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), kind: 'review-invalid', batch: bi, input_tokens: u2.input_tokens, cache_creation_input_tokens: u2.cache_creation_input_tokens, cache_read_input_tokens: u2.cache_read_input_tokens, output_tokens: u2.output_tokens, cost_usd: j && j.total_cost_usd }) + '\n'); done++; continue; }
      // coverage: an item counts as reviewed only when the reviewer lists it under "checked" (absence of a finding is not proof of review)
      const checked = new Set(Array.isArray(ans.checked) ? ans.checked.map(String) : []);
      units.forEach((u) => { delete tmDoc.units[tmKeyOf(u)].reviewed_at; tmDoc.units[tmKeyOf(u)].reviewer = MODEL; });
      for (const is of ans.issues) {
        const u = units[+is.i]; if (!u) continue;
        const sev = /critical/.test(is.sev) ? 'critical' : /major/.test(is.sev) ? 'major' : 'minor';
        totals.issues[sev]++;
        const E = tmDoc.units[tmKeyOf(u)];
        const f = { key: tmKeyOf(u), sev, cat: is.cat, why: is.why, en: u.text, tr: E.tr, fix: String(is.fix || ''), applied: false };   // whole texts: a minor finding on a long unit can be applied from the report (it lead)
        if (sev !== 'minor' && typeof is.fix === 'string') {
          const errs = validate(u, is.fix);
          if (!errs.length) { E.tr_before_review = E.tr; E.tr = is.fix; E.status = 'reviewed-fixed'; E.review = { sev, cat: is.cat, why: is.why }; f.applied = true; totals.fixed++; }
          else { f.fix_errors = errs; totals.fix_rejected++; }
        }
        if(sev!=='minor') E.review_blocked = true; // A proposed repair needs a fresh review.
        findings.push(f);
      }
      units.forEach((u, i) => {
        const finding=ans.issues.find(x=>units[+x.i]===u);
        if (!checked.has(String(i)) && !finding) { totals.not_checked = (totals.not_checked || 0) + 1; return; }
        if(!finding || finding.sev==='minor') {tmDoc.units[tmKeyOf(u)].reviewed_at=now;delete tmDoc.units[tmKeyOf(u)].review_blocked;totals.reviewed++;}
      });
    }
    fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), kind: 'review', batch: bi, items: units.length, input_tokens: u2.input_tokens, cache_creation_input_tokens: u2.cache_creation_input_tokens, cache_read_input_tokens: u2.cache_read_input_tokens, output_tokens: u2.output_tokens, cost_usd: j && j.total_cost_usd, duration_ms: j && j.duration_ms, issues: ans && ans.issues ? ans.issues.length : null }) + '\n');
    done++;
    if (done % 5 === 0 || done === batches.length) { fs.writeFileSync(args.tm, JSON.stringify(tmDoc, null, 1)); console.log(`  ${done}/${batches.length} batches, issues ${JSON.stringify(totals.issues)}, fixed ${totals.fixed}, ${((Date.now() - t0) / 60000).toFixed(1)} min`); }
  }
}));
fs.writeFileSync(args.tm, JSON.stringify(tmDoc, null, 1));
for (const f of Object.values(sysFiles)) fs.rmSync(f, { force: true });
const summary = { lang, model: MODEL, effort: EFFORT, scope: SCOPE, units: todo.length, batches: batches.length, wall_minutes: +((Date.now() - t0) / 60000).toFixed(2), totals };
fs.writeFileSync(path.join(path.dirname(args.tm), `review-${path.basename(args.tm).replace(/\.json$/, '')}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)   /* named by its TM: the page and the manual reports no longer look alike (it lead) */, JSON.stringify(Object.assign({}, summary, { findings }), null, 1));
console.log(JSON.stringify(summary));

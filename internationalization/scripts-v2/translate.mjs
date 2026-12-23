#!/usr/bin/env node
// Translate the units a language's translation memory (TM) lacks, in batches, with a language model, and record every token.
//
//   node translate.mjs --catalog <catalog.en.json> --lang es --tm <es.tm.json> [--termbase termbase/es.json]
//                      [--model claude-opus-5-5] [--effort medium] [--batch-chars 9000] [--concurrency 8]
//                      [--keys keys.json] [--limit N] [--log <usage.jsonl>] [--dry-run]
//                      [--ref-tm <page.tm.json>] [--doc page|manual|privacy] [--max-cost-usd N] [--call-timeout-min 15]
//   --ref-tm       another TM whose translations of short labels (the calculator's control names) travel with each batch, read-only,
//                  wherever the English label occurs in an item: the manual then names every control exactly as the page does
//   --doc manual   tells the model these are the user manual's texts
//   --doc privacy  the site's privacy policy and terms of use (#725): legal texts, translated faithfully and completely
//   --max-cost-usd stop starting new batches once the run's reported cost passes N (the rest stays untranslated; run again to resume)
//   --call-timeout-min  a model call that runs longer is stopped and retried (at most three retries)
//   --sets <file>  the register sets of the English page (register-sets.mjs; default <catalog dir>/register-sets.json when it exists).
//                  A set applies when the termbase has "registers": {"<set>": {"style": [...], "forbid": "<regex>"}}: its units travel in
//                  batches of their own whose system prompt adds the set's style lines (they replace the general register line for
//                  those items), an answer that matches "forbid" is rejected like any validator error, and a context variant of the set
//                  ("<key>@<ctxhash>", the set's occurrence of a text the interface also prints) is written under its own key
//   --retranslate  also the units the TM already holds (with --keys: only those); each item carries its current translation ("cur")
//                  and the model rewrites it, keeping its wording except where the set's register requires a change
//
// Only the text goes to the model, never the page's code: each item is the unit's English text with its markup reduced to codes
// (<g1>..</g1>, <x2/>, ⟦0⟧), a short note of where it appears, and the system prompt (rules, termbase, style). Units are sent in source
// order, so the pieces of one sentence travel together. Each answer is checked (validate.mjs: codes, tags, numbers, entities, length,
// em-dash); a failed item is sent back once with the reasons; what still fails stays English in the build and is listed.
//
// The model runs through the Claude Code CLI in headless mode (claude -p), on the account's plan, with no tools, no MCP servers and
// no project context (about 630 tokens of overhead per call instead of about 38,000), and reports exact usage per call. Another
// provider fits by replacing callModel().
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { validateUnit } from './lib/validate.mjs';
import { LANGS } from './lib/langs.mjs';
import { annotateCatalog, tmKeyOf } from './lib/register-sets.mjs';
import { requiredKeys, categoriesFor, categoryExamples, richPlurals } from './lib/plural.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const lang = args.lang;
if (!args.catalog || !lang || !args.tm) { console.error('usage: node translate.mjs --catalog <catalog.en.json> --lang <code> --tm <tm.json> [...]'); process.exit(2); }
const MODEL = args.model || 'claude-opus-5-5';
const EFFORT = args.effort || 'medium';
const BATCH_CHARS = +(args['batch-chars'] || 9000);
const CONC = +(args.concurrency || 8);
const here = path.dirname(new URL(import.meta.url).pathname);
const termbasePath = args.termbase || path.join(here, 'termbase', lang + '.json');
const LOG = args.log || path.join(path.dirname(args.tm), `usage-translate-${lang}.jsonl`);
const L = LANGS[lang];

// --- system prompt -----------------------------------------------------------------------------------------------------
const tb = fs.existsSync(termbasePath) ? JSON.parse(fs.readFileSync(termbasePath, 'utf8')) : { terms: [], style: [], keep: [] };
const sys = fs.readFileSync(path.join(here, 'prompts', 'translate.system.md'), 'utf8')
  .replace(/\{LANG_NAME\}/g, L.enName || L.name).replace(/\{VARIANT\}/g, L.variant)
  .replace('{TERMS}', tb.terms.map(([en, tr]) => `${en} = ${tr}`).join('; ') + (tb.keep && tb.keep.length ? `\nKeep unchanged: ${tb.keep.join(', ')}.` : ''))
  .replace('{STYLE}', (tb.style || []).map((s) => '- ' + s).join('\n'))
  // #752: the language's plural categories (CLDR, as Intl.PluralRules gives them) and the first numbers of each
  .replace('{PLURAL_CATEGORIES}', categoriesFor(lang).map((k) => '"' + k + '"').join(', ') + ' (' + categoryExamples(lang) + ')')
  .replace('{PLURAL_FIXED}', richPlurals(lang) ? ` Outside plural messages, a count the program prints before a noun ("⟦0⟧ cases", "N = ⟦0⟧ patients") is usually large, so the English always takes the plural. ${L.enName} changes the noun with the number: write such a count so that it reads correctly for any number (for example the noun first, "noun: ⟦0⟧"), unless the sentence itself fixes the number.` : '');
const sysFile = path.join(os.tmpdir(), `scope-i18n-sys-${lang}-${process.pid}.md`);
const DOC_NOTE = args.doc === 'manual' ? '\n\nThese items are from the calculator\'s user manual (a long-form guide). Where "context" pairs give the calculator\'s own translation of a control\'s name, a menu item or a section title, use exactly that wording when the manual names it.'
  : args.doc === 'privacy' ? '\n\nThese items are from the site\'s privacy policy and terms of use: legal texts for the public. Translate faithfully and completely: keep every statement, condition, number, period, right, limitation and example exactly as in English; add nothing and leave nothing out. Keep the deliberate wording of intent ("is designed to", "Google states that", "we set") as such: never turn it into a promise or drop it. Name laws, regulations and authorities in their official form in the language (for example the language\'s official name or abbreviation of the GDPR and of the ePrivacy Directive; the ICO and the FDPIC as they are known), and keep product, company and service names (SCOPE, S.C.O.P.E., Google, Google Analytics, Google Fonts, GitHub, Anthropic, OpenAI, xAI, Claude, ChatGPT, Gemini, Grok, samplesize.ai) and every address and cookie name as they are. A quoted label of the site\'s buttons and links ("Allow analytics", "Decline", "Cookie settings", "Turn off analytics", "No, thanks", "Hide this notice") takes the translation that the "context" pairs give, in the language\'s quotation marks. Use the formal address of the language.' : '';
fs.writeFileSync(sysFile, sys + DOC_NOTE);
// register sets: the set's own system prompt (the general one plus its style lines) and its forbidden forms
const setsPath = args.sets || path.join(path.dirname(args.catalog), 'register-sets.json');
const setsDoc = fs.existsSync(setsPath) ? JSON.parse(fs.readFileSync(setsPath, 'utf8')).sets || {} : {};
const REG = Object.fromEntries(Object.entries(tb.registers || {}).filter(([k]) => setsDoc[k]));
const SET_NOTE = '\n\nRegister set "{SET}". The items of this request belong to {ABOUT}. For them, these lines replace the register line of the Style section above:\n';
const CUR_NOTE = '\nAn item may carry "cur": its current translation, reviewed but written in the interface register. Rewrite "cur" in the register above: keep its terminology, word choices, codes and meaning, and change only what the register requires. Check the result against the English "t". An item with "same_order": true is printed by code that the interface shares: keep its codes and ⟦n⟧ holes in exactly the order of "cur", and add no text before the first or after the last of them.';
const sysFiles = { '': sysFile };
for (const [name, r] of Object.entries(REG)) { sysFiles[name] = sysFile.replace(/\.md$/, `-${name}.md`); fs.writeFileSync(sysFiles[name], sys + DOC_NOTE + SET_NOTE.replace('{SET}', name).replace('{ABOUT}', setsDoc[name].about || name) + (r.style || []).map((x) => '- ' + x).join('\n') + CUR_NOTE); }
const forbidOf = (u) => (u.set && REG[u.set] && REG[u.set].forbid ? new RegExp(REG[u.set].forbid, 'u') : null);
const TOKS = (t) => String(t).split(/(⟦\d+⟧|<\/?g\d+>|<x\d+\/>)/);
const validate = (u, tr) => { const errs = validateUnit(u, tr, { lang }); const f = forbidOf(u); if (!errs.length && f && typeof tr === 'string' && f.test(tr)) errs.push(`register: the "${u.set}" set forbids ${f.exec(tr)[0]} (${REG[u.set].forbid})`);
  // a register variant (u.shared) is applied at run time over the interface wording: same tokens in the same order, no text outside them
  const base = u.shared && tmDoc.units[u.key];
  if (!errs.length && base && typeof tr === 'string') { const a = TOKS(base.tr), b = TOKS(tr); if (a.filter((x, i) => i % 2).join('|') !== b.filter((x, i) => i % 2).join('|')) errs.push('register variant: keep the codes and holes in the order of "cur"'); else if ((a[0] === '' && b[0] !== '') || (a[a.length - 1] === '' && b[b.length - 1] !== '')) errs.push('register variant: no text before the first or after the last code or hole'); }
  return errs; };

// --- work list -----------------------------------------------------------------------------------------------------------
const cat = JSON.parse(fs.readFileSync(args.catalog, 'utf8'));
const catUnits = annotateCatalog(cat.units, setsDoc, Object.keys(REG));
const tmDoc = fs.existsSync(args.tm) ? JSON.parse(fs.readFileSync(args.tm, 'utf8')) : { lang, units: {} };
tmDoc.units = tmDoc.units || {};
const only = args.keys ? new Set(JSON.parse(fs.readFileSync(args.keys, 'utf8'))) : null;
// a listed key brings its context variants along (an update of a changed text renews every form of it)
let todo = catUnits.filter((u) => (!only || only.has(tmKeyOf(u)) || only.has(u.key)) && (args.retranslate || !(tmDoc.units[tmKeyOf(u)] && tmDoc.units[tmKeyOf(u)].en === u.text)));
if (args.limit) todo = todo.slice(0, +args.limit);
// update mode (update.mjs): --hints <file> maps a key to the edited sentence it replaces {was_en, was_tr}; --context adds, for each item,
// its neighbours with their current translations, read-only, so an edited piece stays consistent with the text around it
const hints = args.hints ? JSON.parse(fs.readFileSync(args.hints, 'utf8')) : {};
const catIndex = new Map(cat.units.map((u, i) => [u.key, i]));
// --ref-tm: short labels of another TM (1 to 8 words), by their English text, for exact control names in the manual
const refTm = args['ref-tm'] && fs.existsSync(args['ref-tm']) ? JSON.parse(fs.readFileSync(args['ref-tm'], 'utf8')).units || {} : {};
const refLabels = Object.values(refTm).filter((e) => e && e.en && e.tr && !/[<⟦]/.test(e.en) && /^\S+(\s+\S+){0,7}$/.test(e.en.trim()) && /\p{L}{3}/u.test(e.en) && /^\p{Lu}/u.test(e.en.trim()));
const refFor = (texts) => { const out = []; const seen = new Set(); for (const e of refLabels) { if (seen.has(e.en)) continue; if (texts.some((t) => t.includes(e.en))) { seen.add(e.en); out.push({ t: e.en, tr: e.tr }); } } return out.slice(0, 40); };
const shortCtx = (c) => String(c || '').replace(/^js /, '').slice(0, 48);
// #752: a plural message carries the keys this language needs ("p") and the sentence it sits in ("s")
const pluralItem = (u, it) => { if (u.kind === 'plural') { it.p = requiredKeys(u, lang); if (u.sentence) it.s = u.sentence; } if (u.kind === 'mtext') { it.m = 1; if (u.sentence) it.s = u.sentence; } return it; };   // #767: "m", a formula's words, with the formula's other words in "s"
const batches = [];
for (const setName of Object.keys(sysFiles)) {   // one register per batch (source order inside each)
  let cur = [], chars = 0;
  for (const u of todo.filter((x) => (x.set || '') === setName)) {
    if (cur.length && chars + u.text.length > BATCH_CHARS) { batches.push(cur); cur = []; chars = 0; }
    cur.push(u); chars += u.text.length;
  }
  if (cur.length) batches.push(cur);
}
console.log(JSON.stringify({ lang, model: MODEL, effort: EFFORT, units_todo: todo.length, chars: todo.reduce((a, u) => a + u.text.length, 0), batches: batches.length, concurrency: CONC, system_prompt_chars: sys.length }));
if (Object.keys(REG).length) console.log(JSON.stringify({ register_sets: Object.fromEntries(Object.keys(REG).map((k) => [k, todo.filter((u) => u.set === k).length])) }));
const rmSys = () => { for (const f of Object.values(sysFiles)) fs.rmSync(f, { force: true }); };
if (args['dry-run']) { rmSys(); process.exit(0); }

// --- the model call ----------------------------------------------------------------------------------------------------------
function callModel(userText, attempt = 0, set = '') {
  return new Promise((resolve) => {
    const a = ['-p', '--model', MODEL, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--setting-sources', '', '--system-prompt-file', sysFiles[set || ''], '--effort', EFFORT];
    const ch = spawn('claude', a, { stdio: ['pipe', 'pipe', 'pipe'], cwd: os.tmpdir() });
    let out = '', err = '';
    const killer = setTimeout(() => { err += ' [timeout]'; ch.kill('SIGTERM'); }, 60000 * +(args['call-timeout-min'] || 15));
    ch.stdout.on('data', (d) => (out += d)); ch.stderr.on('data', (d) => (err += d));
    ch.on('close', async () => {
      clearTimeout(killer);
      let j = null; try { j = JSON.parse(out); } catch (e) { /* not JSON */ }
      if ((!j || j.is_error) && attempt < 3) { await new Promise((r) => setTimeout(r, 5000 * (attempt + 1))); return resolve(callModel(userText, attempt + 1, set)); }
      resolve(j || { is_error: true, result: '', error: (err || out).slice(0, 400) });
    });
    ch.stdin.end(userText);
  });
}
function parseAnswer(txt) {
  const s = String(txt || ''); const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
const totals = { calls: 0, input: 0, cache_create: 0, cache_read: 0, output: 0, cost_usd: 0, api_ms: 0, ok: 0, repaired: 0, failed: 0 };
const failures = [];
function account(j, info) {
  const u = (j && j.usage) || {};
  totals.calls++; totals.input += u.input_tokens || 0; totals.cache_create += u.cache_creation_input_tokens || 0; totals.cache_read += u.cache_read_input_tokens || 0;
  totals.output += u.output_tokens || 0; totals.cost_usd += (j && j.total_cost_usd) || 0; totals.api_ms += (j && j.duration_api_ms) || 0;
  fs.appendFileSync(LOG, JSON.stringify(Object.assign({ at: new Date().toISOString(), lang, model: MODEL, effort: EFFORT, input_tokens: u.input_tokens, cache_creation_input_tokens: u.cache_creation_input_tokens, cache_read_input_tokens: u.cache_read_input_tokens, output_tokens: u.output_tokens, cost_usd: j && j.total_cost_usd, duration_ms: j && j.duration_ms, is_error: !j || !!j.is_error }, info)) + '\n');
}
let saveTimer = null;
function saveTm() { tmDoc.lang = lang; tmDoc.updated_at = new Date().toISOString(); const tmp = args.tm + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(tmDoc, null, 1)); fs.renameSync(tmp, args.tm); }

async function runBatch(units, bi) {
  const set = units[0].set || '';
  const items = units.map((u, i) => { const it = { i: String(i), t: u.text, c: shortCtx(u.ctx) }; const h = hints[u.key]; if (h) it.was = { t: h.was_en, tr: h.was_tr };
    if (args.retranslate || u.shared) { const e = tmDoc.units[tmKeyOf(u)] || tmDoc.units[u.key]; if (e && e.en === u.text && e.tr) it.cur = e.tr; }   // the current translation to rewrite
    if (u.shared) it.same_order = true;
    return pluralItem(u, it); });
  let payload = JSON.stringify(items);
  if (!args.context && refLabels.length) {
    const ref = refFor(units.map((u) => u.text));
    if (ref.length) payload = JSON.stringify({ items, context: ref });
  }
  if (args.context) {
    const ctxKeys = new Set();
    for (const u of units) { const k = catIndex.get(u.key); for (const d of [-2, -1, 1, 2]) { const n = cat.units[k + d]; if (n && tmDoc.units[n.key] && !units.some((x) => x.key === n.key)) ctxKeys.add(n.key); } }
    const context = [...ctxKeys].map((k) => ({ t: tmDoc.units[k].en, tr: tmDoc.units[k].tr }));
    payload = JSON.stringify({ items, context });
  }
  const j = await callModel(payload, 0, set);
  const ans = parseAnswer(j && j.result) || {};
  const bad = [];
  const entry = (u, tr, extra) => { const prev = tmDoc.units[tmKeyOf(u)]; const e = Object.assign({ en: u.text, tr, status: 'machine', model: MODEL }, u.set ? { register: u.set } : {}, extra || {}, { at: new Date().toISOString() }); if (args.retranslate && prev && prev.en === u.text && prev.tr !== tr) e.tr_before_register = prev.tr; tmDoc.units[tmKeyOf(u)] = e; };
  units.forEach((u, i) => {
    const tr = ans[String(i)];
    const errs = validate(u, tr);
    if (!errs.length) { entry(u, tr); totals.ok++; }
    else bad.push({ u, tr, errs });
  });
  account(j, { kind: 'translate', set: set || undefined, batch: bi, items: units.length, chars: units.reduce((a, u) => a + u.text.length, 0), rejected: bad.length, rejected_reasons: bad.map((b) => ({ key: b.u.key, errs: b.errs })) });
  if (bad.length) {
    // one repair round: the item, the rejected answer and the validator's reasons
    const rep = bad.map((b, i) => pluralItem(b.u, { i: String(i), t: b.u.text, c: shortCtx(b.u.ctx), rejected: typeof b.tr === 'string' ? b.tr : null, fix: b.errs }));
    const j2 = await callModel('These translations were rejected by the validator for the reasons in "fix". Translate each item again so that it passes; same output format.\n' + JSON.stringify(rep), 0, set);
    const a2 = parseAnswer(j2 && j2.result) || {};
    let fixed = 0;
    bad.forEach((b, i) => {
      const tr = a2[String(i)]; const errs = validate(b.u, tr);
      if (!errs.length) { entry(b.u, tr, { repaired: true }); totals.repaired++; fixed++; }
      else { totals.failed++; failures.push({ key: tmKeyOf(b.u), en: b.u.text.slice(0, 300), tr: typeof tr === 'string' ? tr.slice(0, 300) : null, errs }); }
    });
    account(j2, { kind: 'repair', batch: bi, items: bad.length, fixed });
  }
  clearTimeout(saveTimer); saveTimer = setTimeout(saveTm, 200);
}

const t0 = Date.now();
let next = 0, done = 0;
await Promise.all(Array.from({ length: Math.min(CONC, batches.length) }, async () => {
  while (next < batches.length) {
    if (args['max-cost-usd'] && totals.cost_usd > +args['max-cost-usd']) { if (!totals.stopped_at_cost) { totals.stopped_at_cost = true; console.log(`  cost ceiling ${args['max-cost-usd']} USD reached: no new batch started`); } break; }
    const bi = next++;
    await runBatch(batches[bi], bi);
    done++;
    if (done % 5 === 0 || done === batches.length) console.log(`  ${done}/${batches.length} batches, ${totals.ok + totals.repaired} units ok, ${totals.failed} failed, ${(totals.output / 1000).toFixed(0)}k output tokens, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
}));
clearTimeout(saveTimer); saveTm();
const summary = { lang, model: MODEL, effort: EFFORT, units: todo.length, batches: batches.length, wall_minutes: +((Date.now() - t0) / 60000).toFixed(2), totals };
fs.writeFileSync(path.join(path.dirname(args.tm), `translate-summary-${lang}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), JSON.stringify(Object.assign(summary, { failures }), null, 1));
rmSys();
console.log(JSON.stringify(Object.assign({}, summary, { failures: failures.length })));

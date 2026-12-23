// The translation stage: the tour's on-screen text (start dialog, buttons, tooltips) and its TTS-ready narration, through the
// Claude Code CLI in headless mode (claude -p), as the page prototype (../scripts-v1/translate.mjs) calls it: no tools, no MCP
// servers, no project context, a system prompt from prompts/, the account's plan. Two calls per language (display text, then the
// narration written against the translated tooltips), each checked mechanically, with one repair round for rejected items.
// A per-language state file keeps every translation with the hash of its English, so an unchanged English text is never sent
// again and a reviewer's correction (status "reviewed") survives every later run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runAsync, sha256, writeJson, readJson, warn, log } from './common.mjs';
import { termbaseLabels, applyLabels } from './scripts.mjs';

export const ALLOWED_TAGS = ['warmly', 'excited', 'curious', 'confident', 'cheerfully', 'softly', 'short pause', 'pause'];
export const MAX_TAGGED = 6;
const h = (s) => sha256(String(s)).slice(0, 16);

// ---------------------------------------------------------------------------------------------------------------------------
// English source: the flat list of display fields (path -> English text) and the narration of every stop.
export function displayFields(tour) {
  const f = {};
  for (const [k, v] of Object.entries(tour.modal || {})) f[`modal.${k}`] = v;
  for (const [k, v] of Object.entries(tour.ui || {})) f[`ui.${k}`] = v;
  for (const [id, s] of Object.entries(tour.steps || {})) {
    f[`steps.${id}.title`] = s.title;
    f[`steps.${id}.text`] = s.text;
    if (s.tip) { f[`steps.${id}.tip.label`] = s.tip.label; f[`steps.${id}.tip.text`] = s.tip.text; }
  }
  return f;
}
function nest(flat) {
  const o = {};
  for (const [p, v] of Object.entries(flat)) {
    const parts = p.split('.'); let cur = o;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]] = cur[parts[i]] || {};
    cur[parts[parts.length - 1]] = v;
  }
  return o;
}
function flatten(o, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out); else out[p] = v;
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Mechanical checks
const bolds = (s) => (String(s).match(/\*\*[^*]+\*\*/g) || []);
const caps = (s) => (String(s).match(/\[\[[^\]]+\]\]/g) || []).sort();
const digits = (s) => (String(s).replace(/\[\[[^\]]+\]\]/g, '').match(/\d+/g) || []).sort();
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function checkDisplay(path_, en, tr) {
  const e = [];
  if (typeof tr !== 'string' || !tr.trim()) return ['missing or empty'];
  if (bolds(en).length !== bolds(tr).length) e.push(`bold spans: English has ${bolds(en).length}, translation ${bolds(tr).length}`);
  if (!sameList(caps(en), caps(tr))) e.push(`keyboard caps must be exactly ${JSON.stringify(caps(en))}`);
  for (const ph of ['{n}', '{total}']) if (en.includes(ph) && !tr.includes(ph)) e.push(`placeholder ${ph} missing`);
  if (!sameList(digits(en), digits(tr))) e.push(`numbers must stay as written: ${JSON.stringify(digits(en))} (got ${JSON.stringify(digits(tr))})`);
  if (/—/.test(tr) && !/—/.test(en)) e.push('em-dash used as punctuation');
  // bold symbols stay unchanged
  for (const b of bolds(en)) { const inner = b.slice(2, -2); if (/^[^\p{L}]*$/u.test(inner) || /^(Q|JSON|S\.C\.O\.P\.E\.)$/.test(inner)) { if (!tr.includes(b)) e.push(`bold symbol ${b} must stay unchanged`); } }
  return e;
}

const stripTags = (s) => String(s).replace(/\[[^\]]*\]/g, ' ');
const stripIpa = (s) => String(s).replace(/\/[^/\s][^/]*\//g, ' ');
export const spokenChars = (s) => stripIpa(stripTags(s)).replace(/\s+/g, ' ').trim().length;
const firstLetter = (s) => { const m = /\p{L}/u.exec(stripTags(s)); return m ? m[0] : ''; };
const hasCase = (ch) => ch && ch.toLowerCase() !== ch.toUpperCase();

// Where a tag may stand (#751, owner's decision 5): at the start of the line or of a sentence or clause (after the clause marks
// below, the language's own included), before the words whose delivery it sets: never at the end of the line, never before a
// number or a symbol. A Spanish opening mark (¡ ¿) or an IPA spelling (/…/) may follow it: they open the words it sets.
// Thai separates clauses with a space, so there a space before the tag is a clause boundary too.
export const CLAUSE_MARKS = '.,;:!?…。、，．！？；：،؛؟।॥';
const TAG_RE = /\[([^\]]*)\]/g;
export function tagPlacement(text, { script } = {}) {
  const errs = [], s = String(text);
  const tags = [...s.matchAll(TAG_RE)];
  if (tags.length > 1) errs.push(`${tags.length} tags in one line (${tags.map((m) => m[0]).join(' ')}): at most one tag per line, before the words whose tone changes`);
  for (const m of tags) {
    const tag = m[0], before = s.slice(0, m.index), after = s.slice(m.index + tag.length);
    const prev = before.replace(/\s+$/, '');
    const spaced = prev.length < before.length;
    const last = prev.slice(-1);
    const atClause = !prev.length || CLAUSE_MARKS.includes(last) || (script === 'Thai' && spaced);
    if (!atClause) errs.push(`tag ${tag} is inside a clause (after "${prev.slice(-12)}"): put it at the start of the line, sentence or clause whose delivery it sets (after a period, comma, colon or the language's own clause mark), in this language's word order`);
    const rest = after.replace(/^\s+/, '');
    if (!rest.replace(/[\s\p{P}\p{S}]/gu, '').length) { errs.push(`tag ${tag} ends the line: a tag sets the delivery of the words after it, so it goes before them`); continue; }
    const ch = rest[0];
    if (/\p{N}/u.test(ch)) errs.push(`tag ${tag} comes before a number ("${rest.slice(0, 8)}"): put it before a word (and write numbers in words)`);
    else if (!(/\p{L}/u.test(ch) || ch === '¡' || ch === '¿' || (ch === '/' && /^\/[^/\s][^/]*\//.test(rest)))) errs.push(`tag ${tag} comes before a symbol ("${rest.slice(0, 8)}"): put it directly before the words it sets`);
  }
  return errs;
}

export function checkNarration(clips, lines, { cfg, brand, isEnglish, script }) {
  const errs = {};
  const add = (id, m) => (errs[id] = errs[id] || []).push(m);
  const [lo, hi] = cfg.narration_length || [0.5, 2];
  let tagged = 0, enTotal = 0, trTotal = 0;
  clips.forEach((c, k) => {
    const tr = lines[c.id];
    if (typeof tr !== 'string' || !tr.trim()) return add(c.id, 'missing or empty');
    if (/[\r\n\u2028\u2029]/.test(tr)) add(c.id, 'a line break inside the line: each stop is one line');
    const tags = (tr.match(/\[([^\]]*)\]/g) || []).map((t) => t.slice(1, -1));
    for (const t of tags) if (!ALLOWED_TAGS.includes(t)) add(c.id, `tag [${t}] is not in the allowed list (English tags only, never translated: ${ALLOWED_TAGS.map((x) => `[${x}]`).join(', ')})`);
    const lead = /^\s*\[([^\]]*)\]/.exec(tr);
    if (k === 0 && !(lead && lead[1] === 'warmly')) add(c.id, 'the first stop must begin with [warmly]');
    if (k === clips.length - 1 && !(lead && lead[1] === 'excited')) add(c.id, 'the last stop must begin with [excited]');
    if (k > 0 && k < clips.length - 1 && tags.length) tagged++;
    for (const e of tagPlacement(tr, { script })) add(c.id, e);
    const plain = stripIpa(tr);
    if (!isEnglish) {
      if (/\d/.test(plain)) add(c.id, 'digits: write numbers in words');
      if (/[%+−—–()"“”«»•]/.test(plain)) add(c.id, 'a symbol, dash, parenthesis or quotation mark the voice skips or misreads');
      if ((tr.match(/\//g) || []).length % 2) add(c.id, 'unbalanced slashes (IPA is written between two slashes)');
      if (/S\.C\.O\.P\.E\./.test(tr)) add(c.id, 'S.C.O.P.E. with dots is spelled out by the voice');
      if (/SCOPE/.test(c.text) && !tr.includes(brand)) add(c.id, `the product name must be written ${brand}`);
      if (/\bSCOPE\b/.test(plain)) add(c.id, `bare SCOPE: write ${brand}`);
    }
    const endsEll = /(…|\.\.\.)\s*$/.test(c.text), trEll = /(…|\.\.\.)\s*$/.test(tr);
    if (endsEll && !trEll) add(c.id, 'the English line ends with … (the next stop continues the sentence): end this line with … too');
    const prev = clips[k - 1];
    if (prev && /(…|\.\.\.)\s*$/.test(prev.text) && /^[a-z]/.test(stripTags(c.text).trim())) {
      const fl = firstLetter(tr);
      if (hasCase(fl) && fl !== fl.toLowerCase()) add(c.id, 'this line continues the previous stop\'s sentence: start it in lower case');
    }
    const ec = spokenChars(c.text), tc = spokenChars(tr);
    enTotal += ec; trTotal += tc;
    if (!isEnglish && ec > 20 && tc / ec > hi * 1.25) add(c.id, `too long to say in the English time (${(tc / ec).toFixed(2)} × the English length): condense the wording`);
  });
  const ratio = enTotal ? trTotal / enTotal : 1;
  const tourErrs = [];
  if (tagged > MAX_TAGGED) tourErrs.push(`${tagged} tagged lines besides the first and last (at most ${MAX_TAGGED})`);
  if (!isEnglish && (ratio < lo || ratio > hi)) tourErrs.push(`whole narration ${ratio.toFixed(2)} × the English length, outside ${lo} to ${hi}`);
  return { errs, tourErrs, ratio };
}

// ---------------------------------------------------------------------------------------------------------------------------
// The page's own labels (its translation memory) and the words the tour types or looks for on the translated page.
const normUnit = (s) => String(s || '').replace(/<\/?g\d+>|<x\d+\/>|⟦\d+⟧/g, '').replace(/\s+/g, ' ').trim().replace(/[:：]$/, '').trim();
export function pageLabels(tour, tm, tb) {
  const tbl = termbaseLabels(tb);
  if ((!tm || !tm.units) && !tbl.length) return [];
  const wanted = new Set();
  for (const s of Object.values(tour.steps)) {
    for (const t of [s.title, s.text, s.tip && s.tip.text]) for (const b of bolds(t || '')) wanted.add(b.slice(2, -2));
    wanted.add(s.title);
  }
  for (const x of ['Study design', 'Input parameters', 'Results', 'Sample-size justification and methods', 'Limited-sample scenario', 'Glossary', 'A note for patients', 'References', 'Safety notice', 'Show me!', 'Where do I start?', 'Readability', 'Live intervals', 'Share link', 'Release notes', 'Manual', 'Total cohort', 'Copy methods']) wanted.add(x);
  const byEn = new Map();
  for (const u of Object.values((tm && tm.units) || {})) {
    const e = normUnit(u.en); if (!e || e.length > 60) continue;
    const t = normUnit(u.tr); if (!t) continue;
    for (const key of [e, e.toLowerCase()]) { if (!byEn.has(key)) byEn.set(key, new Set()); byEn.get(key).add(t); }
  }
  // Only whole units count: a unit that merely starts with a label ("95% UI: 4,500 – 5,400") is a different text, and the page
  // may show that label untranslated elsewhere (the Spanish cards keep "95% UI"): the screenshot review caught such a mismatch.
  // A termbase's resources.labels (scripts-v2) are rewritten by the builder on the whole page, after the translation memory: the
  // page prints the mapped form (the Spanish page "II 95%" for "95% UI"), in its own units and in every translated unit.
  const out = [];
  for (const w of wanted) {
    if (!w || !/\p{L}/u.test(w) || w.length < 2) continue;
    const hits = byEn.get(w) || byEn.get(w.toLowerCase()) || byEn.get(w.replace(/!$/, ''));
    const lab = tbl.find(([from]) => from === w);
    const forms = [...new Set([...(lab ? [lab[1]] : []), ...[...(hits || [])].map((f) => applyLabels(f, tbl))])];
    if (forms.length) out.push({ en: w, tr: forms.slice(0, 3).join(' | '), forms, ...(lab ? { source: 'termbase resources.labels (the builder prints it on the whole page)' } : {}) });
  }
  return out;
}

// Tooltip bold spans that do not use the page's current label (a report: inflected forms are legitimate, a reviewer decides).
// The tooltip text is compared as the json stage writes it (the termbase's labels applied).
export function pageLabelMismatches(enFields, display, labels, tbLabels = []) {
  const byEn = new Map(labels.map((l) => [l.en, l.forms || String(l.tr).split(' | ')]));
  const out = [];
  for (const [p, en] of Object.entries(enFields)) {
    const tr = display[p] && typeof display[p].tr === 'string' ? applyLabels(display[p].tr, tbLabels) : null;
    if (!tr) continue;
    for (const b of bolds(en)) {
      const x = b.slice(2, -2), forms = byEn.get(x);
      if (!forms || forms.includes(x)) continue;
      if (!forms.some((f) => tr.includes(`**${f}**`))) out.push({ field: p, en: x, page: forms, tooltip: bolds(tr).map((t) => t.slice(2, -2)) });
    }
  }
  return out;
}

// The demo preset's search text on the translated page: the " - " segment of the preset's own label that holds the digits of the
// English search text ("Prostate Algorithm 01" in "... - Prostate Algorithm 01 - Validation"), so the tour types what the
// translated list shows. Read from the built page when given (exact), else from the page's translation memory.
export function demoPresetQuery({ englishQuery, demoPreset, pageHtml, tm }) {
  const dig = (englishQuery.match(/\d+/) || [''])[0];
  const pick = (label) => { const seg = String(label).split(/\s+-\s+/).find((s) => dig && s.includes(dig)); return seg ? seg.trim() : null; };
  if (pageHtml) {
    const m = new RegExp(`<option value="${demoPreset.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([^<]+)<`).exec(pageHtml);
    if (m) { const q = pick(m[1]); if (q && m[1].toLowerCase().includes(q.toLowerCase())) return { query: q, source: 'built page', label: m[1] }; }
  }
  if (tm && tm.units) {
    const cands = new Map();
    for (const u of Object.values(tm.units)) if (String(u.en).includes(englishQuery)) { const q = pick(normUnit(u.tr)); if (q) cands.set(q, (cands.get(q) || 0) + 1); }
    if (cands.size) { const best = [...cands.entries()].sort((a, b) => b[1] - a[1])[0][0]; return { query: best, source: `translation memory (${cands.size} form${cands.size > 1 ? 's' : ''})` }; }
  }
  return null;
}
// The label of the glossary entry the tour opens ("95% UI" in English). Kept English in the Spanish page; another language may
// translate it, then the engine needs the translated label.
export function glossEntryLabel({ pageHtml, tm, tb }) {
  if (pageHtml && /symbol:\s*'95% UI'/.test(pageHtml)) return null;   // the page given keeps the English symbol: nothing to do
  const lab = termbaseLabels(tb).find(([from]) => from === '95% UI');   // scripts-v2: the builder rewrites the symbol on the page
  if (lab) return lab[1];
  if (tm && tm.units) for (const u of Object.values(tm.units)) if (normUnit(u.en) === '95% UI') return normUnit(u.tr);
  return undefined;   // unknown
}

// ---------------------------------------------------------------------------------------------------------------------------
// The model call (Claude Code CLI, headless).
function parseAnswer(txt) {
  const s = String(txt || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}
export async function callClaude({ system, payload, model, effort, logFile, kind, lang }) {
  const sysFile = path.join(os.tmpdir(), `tour-i18n-sys-${lang}-${kind}-${process.pid}.md`);
  fs.writeFileSync(sysFile, system);
  const args = ['-p', '--model', model, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--disable-slash-commands',
    '--no-session-persistence', '--setting-sources', '', '--system-prompt-file', sysFile, '--effort', effort];
  let j = null, attempt = 0;
  const t0 = Date.now();
  for (; attempt < 3; attempt++) {
    const r = await runAsync('claude', args, { cwd: os.tmpdir(), input: typeof payload === 'string' ? payload : JSON.stringify(payload) });
    try { j = JSON.parse(r.stdout); } catch (e) { j = null; }
    if (j && !j.is_error) break;
    warn(`model call (${kind}) failed${attempt < 2 ? ', retrying' : ''}: ${(r.stderr || r.stdout || '').slice(0, 300)}`);
    await new Promise((res) => setTimeout(res, 4000 * (attempt + 1)));
  }
  fs.rmSync(sysFile, { force: true });
  const u = (j && j.usage) || {};
  if (logFile) {
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, JSON.stringify({ at: new Date().toISOString(), lang, kind, model, effort, attempts: attempt + 1, input_tokens: u.input_tokens, cache_creation_input_tokens: u.cache_creation_input_tokens, cache_read_input_tokens: u.cache_read_input_tokens, output_tokens: u.output_tokens, cost_usd: j && j.total_cost_usd, duration_ms: Date.now() - t0, is_error: !j || !!j.is_error }) + '\n');
  }
  if (!j || j.is_error) throw new Error(`the translation model call (${kind}) failed three times`);
  return { answer: parseAnswer(j.result), usage: u, cost: j.total_cost_usd || 0 };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Prompts
function termText(tb) {
  if (!tb) return '(no termbase for this language: use the standard terms of biostatistics and pathology)';
  const t = (tb.terms || []).map(([en, tr]) => `${en} = ${tr}`).join('; ');
  return t + (tb.keep && tb.keep.length ? `\nKeep unchanged: ${tb.keep.join(', ')}.` : '');
}
export function systemPrompts({ here, L, langName, tb, model, brand }) {
  const fill = (s) => s.replace(/\{LANG_NAME\}/g, langName).replace(/\{VARIANT\}/g, L.variant)
    .replace('{TERMS}', termText(tb)).replace('{STYLE}', ((tb && tb.style) || []).map((x) => '- ' + x).join('\n') || '- plain, precise, friendly')
    .replace(/\{MODEL\}/g, model).replace('{TAGS}', ALLOWED_TAGS.map((t) => `[${t}]`).join(', ')).replace('{MAX_TAGGED}', String(MAX_TAGGED)).replace(/\{BRAND\}/g, brand);
  return {
    display: fill(fs.readFileSync(path.join(here, 'prompts', 'tour-display.system.md'), 'utf8')),
    narration: fill(fs.readFileSync(path.join(here, 'prompts', 'tour-narration.system.md'), 'utf8')),
  };
}

// ---------------------------------------------------------------------------------------------------------------------------
// The stage. Returns the state: { display: {path: {en, enHash, tr, status}}, narration: {id: {en, enHash, ctxHash, tr, status}}, flags, pageMatch }
// A dry run calls no model and writes nothing; it lists every field and line that a run would send, with the reason, and what
// fails a current check.
export async function translateLanguage({ lang, L, langName, cfg, tour, narrSpec, statePath, tb, tm, pageHtml, model, effort, ttsModel, brand, here, force, logFile, dryRun }) {
  const state = fs.existsSync(statePath) ? readJson(statePath) : { lang, display: {}, narration: {}, flags: [] };
  state.display = state.display || {}; state.narration = state.narration || {};
  const prompts = systemPrompts({ here, L, langName, tb, model: ttsModel, brand });
  const enFields = displayFields(tour);
  const script = L && L.script;
  const tbl = termbaseLabels(tb);
  const short = (x) => { const t = String(x == null ? '' : x).replace(/\s+/g, ' '); return t.length > 110 ? t.slice(0, 107) + '...' : t; };

  // ---- 1. display text
  const why = (p) => (force ? 'forced (--force)' : !state.display[p] ? 'new: no translation yet' : state.display[p].enHash !== h(enFields[p]) ? 'the English changed' : null);
  const todo = Object.keys(enFields).filter((p) => why(p));
  const labels = pageLabels(tour, tm, tb);
  log(`  display text: ${Object.keys(enFields).length} fields, ${todo.length} to translate${labels.length ? `, ${labels.length} page labels (${tm ? 'the page\'s translation memory' : ''}${tm && tbl.length ? ' and ' : ''}${tbl.length ? 'the termbase\'s resources.labels' : ''})` : ''}`);
  if (dryRun) for (const p of todo) log(`    ${p}: ${why(p)}${state.display[p] && state.display[p].en !== enFields[p] ? `\n      was: ${short(state.display[p].en)}\n      now: ${short(enFields[p])}` : ''}`);
  for (const [from, to] of tbl) {
    const n = Object.keys(enFields).filter((p) => state.display[p] && typeof state.display[p].tr === 'string' && state.display[p].tr.includes(from)).length;
    log(`  page label from the termbase: "${from}" -> "${to}" (the builder prints it on the whole page); the json stage writes it into ${n} tooltip field(s)`);
    if (pageHtml && !pageHtml.includes(to)) warn(`the page given (--page-html) does not print "${to}": it was not built with this termbase's labels; the tour follows the termbase`);
  }
  // the model gets the page's labels from its translation memory; a termbase's own labels are applied by the json stage instead,
  // mechanically, as the builder applies them to the page (the prompt keeps symbols such as "95% UI" unchanged)
  const modelLabels = labels.filter((l) => !l.source).map(({ en, tr }) => ({ en, tr }));
  if (todo.length && !dryRun) {
    const payload = { ...nest(Object.fromEntries(todo.map((p) => [p, enFields[p]]))), pageLabels: modelLabels };
    const was = todo.filter((p) => state.display[p] && state.display[p].tr).map((p) => ({ field: p, en: state.display[p].en, tr: state.display[p].tr }));
    if (was.length) payload.was = was;
    const { answer } = await callClaude({ system: prompts.display, payload, model, effort, logFile, kind: 'display', lang });
    const got = flatten(answer || {});
    const bad = [];
    for (const p of todo) {
      const e = checkDisplay(p, enFields[p], got[p]);
      if (!e.length) state.display[p] = { en: enFields[p], enHash: h(enFields[p]), tr: got[p], status: 'machine', model, at: new Date().toISOString() };
      else bad.push({ p, tr: got[p], e });
    }
    if (bad.length) {
      log(`  display text: ${bad.length} rejected, one repair round`);
      const rep = { note: 'These translations were rejected by the validator for the reasons in "fix". Translate each again so that it passes. Return {"<field>": "<translation>"} for exactly these fields.', items: bad.map((b) => ({ field: b.p, en: enFields[b.p], rejected: b.tr || null, fix: b.e })), pageLabels: modelLabels };
      const { answer: a2 } = await callClaude({ system: prompts.display, payload: rep, model, effort, logFile, kind: 'display-repair', lang });
      const got2 = a2 ? (a2.items ? a2.items : a2) : {};
      for (const b of bad) {
        const tr = got2[b.p] !== undefined ? got2[b.p] : flatten(got2)[b.p];
        const e = checkDisplay(b.p, enFields[b.p], tr);
        if (!e.length) state.display[b.p] = { en: enFields[b.p], enHash: h(enFields[b.p]), tr, status: 'machine', repaired: true, model, at: new Date().toISOString() };
        else { warn(`display ${b.p} still rejected: ${e.join('; ')}`); state.display[b.p] = { en: enFields[b.p], enHash: h(enFields[b.p]), tr: typeof tr === 'string' ? tr : (b.tr || enFields[b.p]), status: 'rejected', errors: e, model, at: new Date().toISOString() }; }
      }
    }
    writeJson(statePath, state);
  }
  // retire fields the English no longer has
  const retire = Object.keys(state.display).filter((p) => !(p in enFields));
  if (retire.length) log(`  display text: ${retire.length} field(s) the English no longer has${dryRun ? ' would be' : ''} retired: ${retire.join(', ')}`);
  for (const p of retire) { (state.retired = state.retired || {})[p] = state.display[p]; delete state.display[p]; }
  // what fails a current check (kept as it is: not re-sent unless its English changes; a reviewer or --force fixes it)
  const dispFail = Object.keys(enFields).filter((p) => !todo.includes(p) && state.display[p]).map((p) => [p, checkDisplay(p, enFields[p], state.display[p].tr)]).filter(([, e]) => e.length);
  if (dispFail.length) { warn(`${dispFail.length} display field(s) fail a current check (kept; not re-sent automatically):`); for (const [p, e] of dispFail) log(`    ${p}: ${e.join('; ')}`); }
  const mism = pageLabelMismatches(enFields, state.display, labels, tbl);
  if (mism.length) { log(`  page labels: ${mism.length} tooltip bold span(s) differ from the page's current label (a report: an inflected form is legitimate; a reviewer decides):`); for (const m of mism) log(`    ${m.field}: **${m.en}** is ${m.tooltip.map((t) => `**${t}**`).join(', ') || 'not bold'} in the tooltip; the page prints ${m.page.map((f) => `"${f}"`).join(' or ')}`); }
  else if (labels.length) log(`  page labels: every tooltip bold span that names a page label uses the page's current form`);

  // ---- 2. narration (written against the translated tooltips: a stop whose tooltip changed is rewritten too)
  const clips = narrSpec.clips.slice().sort((a, b) => a.n - b.n);
  const ctxHash = (c) => h(JSON.stringify([state.display[`steps.${c.id}.title`] && state.display[`steps.${c.id}.title`].tr, state.display[`steps.${c.id}.text`] && state.display[`steps.${c.id}.text`].tr]));
  const nwhy = (c) => {
    const n = state.narration[c.id];
    if (force) return 'forced (--force)';
    if (!n) return 'new: no line yet';
    if (n.enHash !== h(c.text)) return 'the English line changed';
    if (n.status !== 'reviewed' && n.ctxHash !== ctxHash(c)) return 'its tooltip\'s translation changed';
    if (dryRun && n.status !== 'reviewed' && todo.some((p) => p === `steps.${c.id}.title` || p === `steps.${c.id}.text`)) return 'its tooltip is retranslated first (the line is rewritten if the tooltip\'s translation changes)';
    return null;
  };
  const ntodo = clips.filter((c) => nwhy(c));
  log(`  narration: ${clips.length} lines, ${ntodo.length} to write`);
  if (dryRun && ntodo.length) {
    for (const c of ntodo) log(`    ${c.n}. ${c.id}: ${nwhy(c)}${state.narration[c.id] && state.narration[c.id].en !== c.text ? `\n      was: ${short(state.narration[c.id].en)}\n      now: ${short(c.text)}` : ''}`);
    const chars = ntodo.reduce((x, c) => x + ((state.narration[c.id] && state.narration[c.id].tr) || c.text).length, 0);
    log(`    If a rewritten line comes back with other words, its clip is regenerated: up to ${ntodo.length} clip(s), about ${chars} characters.`);
  }
  if (ntodo.length && !dryRun) {
    const stopOf = (c) => ({ id: c.id, n: c.n, en: c.text, enSeconds: c.trimmedSeconds, title: (state.display[`steps.${c.id}.title`] || {}).tr, text: (state.display[`steps.${c.id}.text`] || {}).tr });
    const payload = { stops: ntodo.map(stopOf), pronunciation: cfg.pronunciation || [] };
    const was = ntodo.filter((c) => state.narration[c.id] && state.narration[c.id].tr).map((c) => ({ id: c.id, en: state.narration[c.id].en, line: state.narration[c.id].tr }));
    if (was.length) payload.was = was;
    if (ntodo.length < clips.length) {   // an update: the neighbours, read-only, keep continued sentences and wording consistent
      const ids = new Set(ntodo.map((c) => c.id)), ctx = [];
      clips.forEach((c, k) => { if (!ids.has(c.id) && state.narration[c.id] && ((clips[k - 1] && ids.has(clips[k - 1].id)) || (clips[k + 1] && ids.has(clips[k + 1].id)))) ctx.push({ id: c.id, en: c.text, line: state.narration[c.id].tr }); });
      payload.context = ctx;
      payload.note = 'Only the stops listed in "stops" are to be written; "context" holds neighbouring stops with their current lines, read-only.';
    }
    const { answer } = await callClaude({ system: prompts.narration, payload, model, effort, logFile, kind: 'narration', lang });
    const lines = Object.assign({}, ...clips.map((c) => (state.narration[c.id] ? { [c.id]: state.narration[c.id].tr } : {})), (answer && answer.lines) || {});
    const flagsAll = ((answer && answer.flags) || []).slice();
    let chk = checkNarration(clips, lines, { cfg, brand, isEnglish: false, script });
    const badIds = ntodo.filter((c) => chk.errs[c.id]).map((c) => c.id);
    if (badIds.length || chk.tourErrs.length) {
      log(`  narration: ${badIds.length} lines rejected${chk.tourErrs.length ? ' (' + chk.tourErrs.join('; ') + ')' : ''}, one repair round`);
      const fixIds = badIds.length ? badIds : ntodo.map((c) => c.id);
      const rep = { note: 'These lines were rejected for the reasons in "fix" (and "tour", which applies to the whole narration). Write each again so that it passes. Return {"lines": {...exactly these ids...}, "flags": [...]}.', tour: chk.tourErrs, stops: clips.filter((c) => fixIds.includes(c.id)).map((c) => ({ ...stopOf(c), rejected: lines[c.id] || null, fix: chk.errs[c.id] || [] })), pronunciation: cfg.pronunciation || [] };
      const { answer: a2 } = await callClaude({ system: prompts.narration, payload: rep, model, effort, logFile, kind: 'narration-repair', lang });
      Object.assign(lines, (a2 && a2.lines) || {});
      if (a2 && Array.isArray(a2.flags)) flagsAll.push(...a2.flags);
      chk = checkNarration(clips, lines, { cfg, brand, isEnglish: false, script });
    }
    for (const c of ntodo) {
      const e = chk.errs[c.id] || [];
      state.narration[c.id] = { en: c.text, enHash: h(c.text), ctxHash: ctxHash(c), tr: lines[c.id], status: e.length ? 'rejected' : 'machine', ...(e.length ? { errors: e } : {}), model, at: new Date().toISOString() };
      if (e.length) warn(`narration ${c.id} still rejected: ${e.join('; ')}`);
    }
    state.narrationRatio = +chk.ratio.toFixed(3);
    state.narrationTourChecks = chk.tourErrs;
    const ids = new Set(ntodo.map((c) => c.id));
    state.flags = (state.flags || []).filter((f) => !ids.has(f.id)).concat(flagsAll.filter((f) => f && f.id));
    writeJson(statePath, state);
  }
  // the current lines against the current checks (the tag rules included); a failure is kept, never re-sent automatically
  {
    const cur = Object.fromEntries(clips.filter((c) => state.narration[c.id]).map((c) => [c.id, state.narration[c.id].tr]));
    if (Object.keys(cur).length === clips.length) {
      const chk = checkNarration(clips, cur, { cfg, brand, isEnglish: false, script });
      const failing = clips.filter((c) => chk.errs[c.id] && !(ntodo.includes(c) && dryRun));
      if (failing.length || chk.tourErrs.length) {
        warn(`${failing.length} narration line(s) fail a current check${chk.tourErrs.length ? `; whole tour: ${chk.tourErrs.join('; ')}` : ''} (kept; a reviewer edits the state, or --force retranslates):`);
        for (const c of failing) log(`    ${c.n}. ${c.id}: ${chk.errs[c.id].join('; ')}`);
      } else log('  narration: every line passes the current checks (the tag rules included)');
    }
  }

  // ---- 3. the words the tour looks for on the translated page
  const pm = Object.assign({}, state.pageMatch || {});   // a run without the page files keeps what an earlier run found
  const before = JSON.stringify(state.pageMatch || {});
  const q = demoPresetQuery({ englishQuery: 'Prostate Algorithm 01', demoPreset: tour.demoPreset, pageHtml, tm });
  if (q) { pm.demoPresetQuery = q.query; log(`  demo preset search text: "${q.query}" (${q.source})`); }
  else if (pm.demoPresetQuery) log(`  demo preset search text: "${pm.demoPresetQuery}" (kept from an earlier run)`);
  else warn('demo preset search text not found (no --page-html or --page-tm for this language): the tour types the English name; on a translated page it then applies the preset without the typed filter');
  const g = (pageHtml || tm || tbl.length) ? glossEntryLabel({ pageHtml, tm, tb }) : (pm.glossEntryLabel || null);
  if (g) { pm.glossEntryLabel = g; log(`  glossary entry label on the page: "${g}"`); }
  else if (g === null) delete pm.glossEntryLabel;
  else if (g === undefined) warn('the 95% UI glossary label of the translated page is unknown: the engine falls back to the first glossary entry if the English label is missing');
  if (JSON.stringify(pm) !== before) log(`  pageMatch ${dryRun ? 'would change' : 'changed'}: ${before} -> ${JSON.stringify(pm)}`);
  state.pageMatch = pm;
  if (!dryRun) writeJson(statePath, state);
  return state;
}

// English: no translation; the texts are the English files' own.
export function englishState(tour, narrSpec) {
  const state = { lang: 'en', display: {}, narration: {}, flags: [], pageMatch: {} };
  for (const [p, v] of Object.entries(displayFields(tour))) state.display[p] = { en: v, enHash: h(v), tr: v, status: 'source' };
  for (const c of narrSpec.clips) state.narration[c.id] = { en: c.text, enHash: h(c.text), tr: c.text, status: 'source' };
  return state;
}
export { h as textHash, nest };

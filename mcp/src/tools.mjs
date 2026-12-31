// The 14 SCOPE tools (CONTRACT section 3). Every tool is stateless: a plan travels as `state` (the page's own share payload) and
// comes back changed with `shareUrl` and `sectionUrls` on the public calculator address. Every number comes from the calculator page
// (through the engine) or from the catalog built from that page; nothing here computes a sample size.
import { analytics } from './analytics.mjs';
import { z } from 'zod';
import { ScopeError } from './engine.mjs';
import { StateError, parseState, decodePayload, publicUrls, callKey, SECTION_IDS } from './state.mjs';
import { versionCheck } from './version.mjs';
import { siteLanguages } from './languages.mjs';   // #748: the languages the calculator is published in

export const VIEW_URI = 'ui://scope/calculator.html';

const ANN = (title) => ({ title, readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true });

export const WORKFLOW = [
  '1. scope_list_study_designs: choose the Study design (phase, mode, timing, style, output, sampling, metric) with the person.',
  '2. scope_get_inputs: see the inputs that design shows, with ids, symbols, ranges, explainers and SCOPE\u0027s default values.',
  '3. scope_calculate: the design plus the inputs the person states; returns the Total cohort, every card with its interval, the formulas and the methods paragraph.',
  '4. scope_limited_sample: when fewer cases are available than required (a budget or Available counts per row, and the trade-off slider).',
  '5. scope_explain: the formulas, the glossary entries for their symbols and the references the methods cite.',
  '6. scope_show_calculator or the returned shareUrl: let the person open, check and continue the same plan on the page.',
];

export const SERVER_INSTRUCTIONS = [
  'S.C.O.P.E. (Sample, Cadence, and Offset Parameter Estimator) plans sample sizes, re-testing cadence and drift detection for pathology-AI studies.',
  'Every number you report must come from these tools: do not compute, estimate or round sample sizes yourself, and quote the cards, intervals and the methods paragraph as returned.',
  'Default values are SCOPE\u0027s planning choices, not facts about the person\u0027s study: ask for the values that matter (anticipated accuracy, margins or half-widths, prevalence, dropout) and say which inputs were left at their defaults.',
  'Workflow: ' + WORKFLOW.join(' '),
  'A SCOPE share link that the person pastes (an address with ?input=...) holds a plan: open it with scope_open_plan (shareUrl) instead of reading the page, and continue from the `state` it returns; the plain calculator address holds no plan (start with scope_list_study_designs).',
  'Each result returns `state` (the plan): pass it to the next tool to keep working on the same plan, and give the person the `shareUrl` so they can open the plan in the calculator.',
  'The calculator is a planning aid; its result does not replace a statistician\u0027s review or regulatory advice.',
].join('\n');

const GROUP_NOTES = {
  phase: 'The stage of the study being planned: Training or Fine-tuning (how many cases to build or adapt a model, read from a learning curve), Validation (the study that tests a prespecified performance claim, for example for a regulatory submission), or Verification (a laboratory confirms a manufacturer\u0027s claim for a SaMD or an IVD).',
  mode: 'Who acts on the AI output: Autonomous (the output is acted on without expert confirmation, for at least some cases), Assistive (experts review all AI output; planned as a reader study), or Hybrid (the AI decides some cases and routes the others to readers).',
  timing: 'Initial deployment (establish performance before clinical use, or again after a substantive change), Periodic monitoring (scheduled batch re-testing of a deployed AI), or Continuous monitoring (a sequential check on every incoming case; needs real-time ground truth).',
  continuousMethod: 'Shown only with Continuous timing: the sequential method (CUSUM by default, SPRT, EWMA, or an e-process).',
  style: 'FDA-style plans a hypothesis test against a performance goal, with power. CAP-style plans a confidence-interval half-width with CAP/CLSI minimum-case floors, either correcting for the stated error rates of the reference standard (imperfect reference, the page\u0027s default) or treating the reference as error-free (gold standard).',
  outcome: 'What the AI outputs: one of N mutually exclusive diagnoses (single-label), co-occurring findings (multi-label), a graded scale (ordinal), a continuous measurement binned into ranges or over its whole range, or a prognostic time-to-event prediction.',
  sampling: 'Enriched: rare classes oversampled to balanced counts (estimates reweighted afterwards). Natural: cases at the local clinical case mix.',
  perfMetric: 'The primary endpoint metric. The options offered depend on the output type; a disabled option says why (for example, time-to-event metrics need a prognostic output).',
  prognosticEndpoint: 'Shown for a prognostic output in an Assistive or Hybrid design: the reader-study endpoint (the paired C-statistic difference by default).',
  multTest: 'How several simultaneous claims (classes, labels, bins or strata) share the significance level. Every design opens on Bonferroni; Holm controls the same family-wise error and is uniformly more powerful; BH and BY control the false discovery rate. With a single claim the choice has no effect, and the page says so.',
};

// ---- zod schemas ------------------------------------------------------------------------------------------------------------------
const zState = z.string().min(1).max(32000).describe('The plan: a SCOPE share link (an address with ?input=...) or its payload alone, exactly as returned in `state` or `shareUrl` by an earlier SCOPE tool. Omit for the calculator\u0027s default plan.');
const zDesign = z.record(z.string(), z.string()).describe('Study-design choices as { group: optionValue }, for example { "phase": "validation", "mode": "autonomous", "style": "fda", "outcome": "single", "perfMetric": "sesp" }. Group names and option values come from scope_list_study_designs. They are applied in the page\u0027s order (phase, mode, timing, continuousMethod, style, outcome, sampling, perfMetric, prognosticEndpoint, multTest); a disabled option is refused with the page\u0027s reason.');
const zValue = z.union([z.number(), z.string(), z.boolean(), z.null()]);
const zInputs = z.record(z.string(), zValue).describe('Input values as { id: value } using the ids from scope_get_inputs: section-02 fields (for example { "W": 0.04, "Se": 0.92 }), option groups of section 02 by name, checkboxes (true/false), the Diagnostic unit menu (diagnosticUnit), or composition cells by id (compPrev_0). Each is typed into the page and the field is left with Tab, as a person does; a value outside the field\u0027s range, a hidden field or an unknown id is refused with an explanation. Null or "" clears a field that may be blank.');
const zComposition = z.array(z.object({
  index: z.number().int().min(0).describe('Row index, from 0 (the rows follow the class, label or bin count of the design, for example N).'),
  values: z.record(z.string(), z.union([z.number(), z.string(), z.null()])).describe('Cells of that row as { field: value }, for example { "compPrev": 0.3, "compTitle": "Benign" }; field names from scope_get_inputs (composition.rows[].cells[].field).'),
})).describe('Composition-table changes (class, label or bin rows).');
const zDials = z.record(z.string(), z.union([z.number(), z.string()])).describe('Section-03 uncertainty-interval dials as { id: value } (ids from scope_get_inputs, dials[]), for example { "cicfg_mcIterations": 1000 }.');
const zSection = z.enum(['studyDesign', 'inputs', 'intervals', 'results', 'justification', 'limitedSample', 'glossary', 'patients', 'references', 'safety']);
const zInclude = z.array(z.enum(['inputs', 'limitedSample'])).describe('Optional extra parts: "inputs" (every input the design shows, with values) and "limitedSample" (section 06).');

// ---- formatting -------------------------------------------------------------------------------------------------------------------
const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

function designOf(groups) {
  const values = {}, labels = {}, lines = [];
  for (const g of groups || []) {
    if (g.value == null) continue;
    values[g.name] = g.value;
    const o = (g.options || []).find((x) => x.value === g.value);
    labels[g.name] = o ? o.label : g.value;
    if (g.visible) lines.push(`${g.title || g.name} = ${labels[g.name]}`);
  }
  return { values, labels, text: lines.join('; ') };
}

function intervalOf(ci) {
  if (!ci || !ci.primary) return null;
  const p = ci.primary;
  return { level: ci.level ?? null, kind: ci.intervalType || null, method: p.method || null, methodDetail: p.methodDetail || null, lower: p.lower ?? null, upper: p.upper ?? null, lowerText: p.lowerText ?? (p.lower != null ? String(p.lower) : null), upperText: p.upperText ?? (p.upper != null ? String(p.upper) : null) };
}

function intervalText(iv) {
  if (!iv || (iv.lowerText == null && iv.upperText == null)) return '';
  const lv = iv.level ? `${Math.round(iv.level * 1000) / 10}% ` : '';
  const kind = iv.kind === 'uncertainty' ? 'uncertainty interval' : iv.kind === 'confidence' ? 'confidence interval' : 'interval';
  return `${lv}${kind} ${iv.lowerText} to ${iv.upperText}${iv.method ? ` (${iv.method})` : ''}`;
}

function cardsOf(results) {
  return Object.entries((results && results.cards) || {}).map(([id, c]) => ({ id, title: c.title || id, value: c.value ?? null, valueNumeric: c.valueNumeric ?? null, unit: c.unit || null, interval: intervalOf(c.confidenceInterval), ...(c.jointSuccess ? { jointSuccess: c.jointSuccess } : {}), ...(c.powerBasis ? { powerBasis: c.powerBasis } : {}) }));
}

function statusOf(results) {
  const st = (results && results.status) || {};
  const reasons = (st.reasons || []).map((r) => (typeof r === 'string' ? r : r && (r.message || r.text || r.code))).filter(Boolean);
  return { code: st.code || null, reasons };
}

// #748: with a language (L, from languages.mjs) the links are on that language's page; the plan (state) is the same
let shareUrlMax = null;   // the page's limit of a share link's length (the catalog's), set by createTools
function sharePart(cfg, snap, L = null) {
  const sl = snap.share;
  if (!sl) return { state: null, shareUrl: null, sectionUrls: null, linkTooLong: null };
  if (L && L.url !== cfg.publicBaseUrl) {
    const u = publicUrls(L.url, sl.payload);
    return { state: sl.payload, shareUrl: u.shareUrl, sectionUrls: u.sectionUrls, linkLength: u.shareUrl.length, linkTooLong: !!sl.tooLong || (shareUrlMax ? u.shareUrl.length > shareUrlMax : false) };
  }
  const { sectionUrls } = publicUrls(cfg.publicBaseUrl, sl.payload);
  return { state: sl.payload, shareUrl: sl.url, sectionUrls, linkLength: sl.length, linkTooLong: !!sl.tooLong };
}

function changesOf(payload) {
  const j = decodePayload(payload);
  if (!j) return null;
  const out = {};
  if (j.d && Object.keys(j.d).length) out.fields = j.d;
  if (j.r && Object.keys(j.r).length) out.options = j.r;
  if (j.t && Object.keys(j.t).length) out.toggles = j.t;
  if (j.ls && Object.keys(j.ls).length) out.limitedSample = j.ls;
  return out;
}

function changesText(ch) {
  if (!ch) return '';
  const parts = [];
  for (const [k, v] of Object.entries(ch.fields || {})) parts.push(`${k} = ${v}`);
  for (const [k, v] of Object.entries(ch.options || {})) parts.push(`${k} = ${v}`);
  for (const [k, v] of Object.entries(ch.toggles || {})) parts.push(`${k} = ${v}`);
  if (ch.limitedSample) parts.push('Limited-sample edits: ' + JSON.stringify(ch.limitedSample));
  return parts.length ? parts.join('; ') : 'none (every input is at SCOPE\u0027s default for this design)';
}

function noticeText(snap) {
  const n = (snap.notices || []).map((x) => [x.title, ...(x.items || [])].filter(Boolean).join(' ')).filter(Boolean);
  return n.length ? 'Page notices: ' + n.join(' | ') : '';
}

// #679: the page's Monte-Carlo run stopped at its time limit (cicfg_mcTimeoutSec): the interval is not final and is not computed further
function timeLimitText(t) {
  const at = t && t.seconds ? ` (${t.seconds} s${t.draws ? ' for ' + t.draws + ' draws' : ''})` : '';
  return `The Monte-Carlo planning interval of the Total stopped at the page\u0027s time limit${at} before all its draws finished, so it is NOT final and will not be computed further. To get it, call again with a larger time limit (dials: { cicfg_mcTimeoutSec: up to 3600 }) or fewer draws (dials: { cicfg_mcIterations: ... }).`;
}

function pendingText(snap) {
  const tl679 = snap.intervalTimeLimit || (snap.settle && snap.settle.intervalState === 'stopped-at-time-limit' ? (snap.settle.timeLimit || {}) : null);
  if (tl679) return timeLimitText(tl679);
  if (snap.pending) return `The Monte-Carlo planning interval of the Total is NOT final yet (shown: the fast estimate). ${snap.pending.message}`;
  if (snap.settle && snap.settle.intervalsFinal === false) return 'The intervals shown are fast estimates (the Monte-Carlo planning interval was not requested or did not finish).';
  if (snap.reuse && snap.reuse.kind === 'cache') return 'This result was finished in the background after an identical earlier call.';
  if (snap.reuse && snap.reuse.kind === 'attached') return 'This result was finished by the background computation of an identical earlier call.';
  return '';
}

/** The result of a calculation as structured data. */
function resultData(cfg, snap, L = null) {
  const d = designOf(snap.design), cards = cardsOf(snap.results), total = cards.find((c) => c.id === 'nTotalContainer') || null;
  const sh = sharePart(cfg, snap, L);
  return {
    scopeVersion: snap.info && snap.info.scopeVersion, status: statusOf(snap.results), statusLine: snap.results.statusLine || null,
    design: d.values, designLabels: d.labels, designSummary: d.text,
    total, cards, callouts: snap.results.callouts || [], formulas: snap.results.formulas || {}, tables: snap.results.tables || [],
    multiplicity: snap.results.multiplicity || null, referenceModel: snap.results.referenceModel || null,
    justification: snap.justification || null,
    changedInputs: changesOf(sh.state),
    intervalsFinal: !!(snap.settle && snap.settle.intervalsFinal),
    intervalState: snap.settle ? snap.settle.intervalState : null,
    intervalTimeLimit: (snap.settle && snap.settle.intervalState === 'stopped-at-time-limit') ? (snap.settle.timeLimit || {}) : null,   // #679
    pending: snap.pending || null, reuse: snap.reuse || null,
    applied: snap.applied || [], notices: snap.notices || [], pageErrors: snap.pageErrors || [],
    ...sh,
  };
}

function resultText(data, { withJustification = true } = {}) {
  const L = [];
  L.push(`SCOPE ${data.scopeVersion ? Number.parseFloat(data.scopeVersion).toFixed(2) : ''} result, status: ${data.status.code || 'unknown'}${data.status.reasons.length ? ' (' + data.status.reasons.join('; ') + ')' : ''}.`);
  if (data.statusLine) L.push(data.statusLine);
  L.push('Study design: ' + data.designSummary + '.');
  if (data.total) L.push(`${data.total.title}: ${data.total.value}${data.total.unit ? ' (' + data.total.unit + ')' : ''}${data.total.interval ? ', ' + intervalText(data.total.interval) : ''}.`);
  const p = pendingText(data); if (p) L.push(p);
  const others = data.cards.filter((c) => c.id !== 'nTotalContainer');
  if (others.length) { L.push('Other result cards:'); for (const c of others) L.push(`- ${c.title}: ${c.value}${c.unit ? ' ' + c.unit : ''}${c.interval ? '; ' + intervalText(c.interval) : ''}${c.jointSuccess && c.jointSuccess.text ? '; ' + c.jointSuccess.text : ''}`); }
  L.push('Inputs changed from SCOPE\u0027s defaults: ' + changesText(data.changedInputs) + '.');
  if (data.formulas && data.formulas.active) L.push('Active formula: ' + clip(data.formulas.active, 2500));
  if (data.callouts && data.callouts.length) { L.push('Call-outs:'); for (const c of data.callouts) L.push('- ' + clip(c.text || c, 500)); }
  if (withJustification && data.justification && data.justification.paragraph) {
    L.push('Sample-size justification and methods (section 05): ' + data.justification.paragraph);
    if ((data.justification.references || []).length) L.push('References cited: ' + data.justification.references.map((r) => (typeof r === 'string' ? r : r.text)).join(' | '));
  }
  const n = noticeText(data); if (n) L.push(n);
  if (data.pageErrors && data.pageErrors.length) L.push('Page script errors (reported by the browser): ' + data.pageErrors.join(' | '));
  if (data.shareUrl) L.push(`Plan link: ${data.shareUrl}${data.linkTooLong ? ' (too long for some browsers: use scope_export_plan for the JSON Download instead)' : ''}. Pass \`state\` to the next SCOPE tool to keep this plan.`);
  return L.join('\n');
}

function ok(text, structuredContent, extra = {}) { return { content: [{ type: 'text', text }], structuredContent, ...extra }; }

function fail(e) {
  const code = e.code || 'error';
  if (code === 'in_progress') return { content: [{ type: 'text', text: e.message }], structuredContent: { pending: { message: e.message, retryAfterSeconds: (e.details && e.details.retryAfterSeconds) || 10 } } };
  const msg = e instanceof ScopeError || e instanceof StateError ? e.message : 'Unexpected server error: ' + String((e && e.message) || e).split('\n')[0];
  return { isError: true, content: [{ type: 'text', text: `SCOPE could not complete this call (${code}): ${msg}` }], structuredContent: { error: { code, message: msg, details: e.details || null } } };
}

function fieldBrief(f) {
  const v = f.type === 'checkbox' ? String(f.value) : (f.value === '' ? '(blank)' : f.value);
  return `- ${f.id}${f.name ? ` (${f.name}${f.symbol ? ', ' + f.symbol : ''})` : ''} = ${v}${f.edited ? ' [edited]' : ''}${f.range ? ` [${f.range}]` : ''}${f.options ? ' options: ' + f.options.map((o) => o.value).join(', ') : ''}${f.explainer ? ': ' + clip(f.explainer, 220) : ''}`;
}

function inputsData(inp, catalog, withGlossary) {
  const g = (slug) => (withGlossary && slug ? catalog.glossaryBySlug.get(slug) || null : null);
  const fld = (f) => ({ id: f.id, name: f.name, symbol: f.symbol, type: f.type, value: f.value, edited: f.edited, htmlDefault: f.htmlDefault, min: f.min, max: f.max, step: f.step, range: f.range, explainer: f.explainer, glossary: f.glossary, disabled: f.disabled, options: f.options, domain: f.domain, ...(withGlossary && f.glossary ? { glossaryEntry: g(f.glossary) } : {}) });
  return {
    fields: inp.fields.map(fld), radios: inp.radios, checkboxes: inp.checkboxes.map(fld), dials: inp.dials.map(fld),
    composition: inp.composition ? { rowCount: inp.composition.rowCount, rows: inp.composition.rows.map((r) => ({ index: r.index, cells: r.cells.map((c) => ({ ...fld(c), field: c.field })) })) } : null,
  };
}

function inputsText(inp) {
  const L = [`Fields shown (${inp.fields.length}); a value is SCOPE\u0027s default for this design unless marked [edited]:`];
  for (const f of inp.fields) L.push(fieldBrief(f));
  if (inp.radios.length) { L.push('Option groups of section 02:'); for (const r of inp.radios) L.push(`- ${r.name} (${r.title}) = ${r.value}; options: ${r.options.map((o) => `${o.value}${o.disabled ? ' [disabled: ' + clip(o.disabledReason || '', 120) + ']' : ''}`).join(', ')}`); }
  if (inp.checkboxes.length) { L.push('Checkboxes:'); for (const c of inp.checkboxes) L.push(fieldBrief(c)); }
  if (inp.composition && inp.composition.rowCount) { L.push(`Composition table (${inp.composition.rowCount} rows; set with \`composition\`):`); for (const r of inp.composition.rows) L.push(`- row ${r.index}: ` + r.cells.map((c) => `${c.field}${c.id ? ' (#' + c.id + ')' : ''} = ${c.value === '' ? '(blank)' : c.value}`).join(', ')); }
  if (inp.dials.length) { L.push('Uncertainty-interval dials of section 03 (set with `dials`):'); for (const d of inp.dials) L.push(fieldBrief(d)); }
  return L.join('\n');
}

function limitedData(ls) {
  if (!ls) return null;
  return { visible: ls.visible, bottomLine: ls.bottomLine || null, budget: ls.budget, rows: ls.rows, cards: ls.cards, sliders: ls.sliders };
}

/** A card's text without its control labels (the Available stepper, the lock), keeping Required and Shortage or Surplus. */
function cardText(t) {
  return String(t || '').replace(/Available\s*−\s*\+\s*(?:🔒\s*LOCKED|auto)?\s*Required\s*(\d[\d,]*)\s*(Shortage|Surplus)\s*(\d[\d,]*)\s*$/u, ' Required $1; $2 $3.').trim();
}

function limitedText(ls) {
  if (!ls) return 'This design has no Limited-sample section.';
  const L = [];
  if (!ls.visible) L.push('The Limited-sample section is not shown for this design.');
  if (ls.bottomLine) L.push('Bottom line: ' + ls.bottomLine.replace(/^\W*Bottom line:\s*/i, ''));
  if (ls.budget) L.push(`Available sample budget (${ls.budget.id}): ${ls.budget.value === '' ? '(blank: ' + (ls.budget.placeholder || 'not set') + ')' : ls.budget.value}`);
  ls.rows.forEach((r, i) => L.push(`- Row ${i} (${r.id}), Available ${r.value}: ${clip(cardText(ls.cards[i] || r.card), 700)}`));
  if (ls.sliders.length) { L.push('Trade-off sliders:'); for (const s of ls.sliders) L.push(`- ${s.id} = ${s.value} (range ${s.min} to ${s.max}, step ${s.step}): ${clip(s.readout, 600)}`); }
  else L.push('No trade-off slider is shown (a slider appears when an Available count falls short of its requirement).');
  return L.join('\n');
}

// ---- the tools --------------------------------------------------------------------------------------------------------------------
export function createTools({ cfg, engine, catalog, log }) {
  const base = cfg.publicBaseUrl;
  const manualUrl = new URL('manual/', base).toString();
  const notesUrl = new URL('#release-notes', base).toString();
  const payloadOf = (state) => parseState(state);
  const needPage = (a) => !!(a.design && Object.keys(a.design).length) || !!(a.inputs && Object.keys(a.inputs).length) || !!(a.composition && a.composition.length) || !!(a.dials && Object.keys(a.dials).length);

  const calcRead = (include = []) => ({ inputs: include.includes('inputs'), limitedSample: include.includes('limitedSample') });

  // #748: every tool takes `language` (src/languages.mjs): it changes only the addresses of the result, never what the page computes
  const langs = siteLanguages(cfg, log);
  const langOf = (a) => langs.pick(a && a.language, a && (a.state ?? a.shareUrl));
  const baseOf = (L) => (L ? L.url : base);
  shareUrlMax = (catalog.info && catalog.info.shareUrlMax) || null;

  const tools = [];
  const add = (name, config, handler) => tools.push({ name, config: { ...config, inputSchema: { ...config.inputSchema, language: langs.param(name) } },
    handler: async (a, extra) => langs.decorate(name, langOf(a), await handler(a, extra)) });

  add('scope_about', {
    title: 'About SCOPE',
    description: 'What the S.C.O.P.E. sample-size calculator and this server are: version, release, the calculator, manual and release-notes addresses, the languages the calculator is published in (with `language`, the addresses in that language), and the workflow in brief. Call it first if you have not used SCOPE in this conversation.',
    inputSchema: {}, annotations: ANN('About SCOPE'),
  }, async (a) => {
    const L = langOf(a), lBase = baseOf(L), lManual = L ? L.manualUrl : manualUrl, lNotes = L ? new URL('#release-notes', L.url).toString() : notesUrl;   // #748
    const data = {
      name: 'S.C.O.P.E. (Sample, Cadence, and Offset Parameter Estimator)', scopeVersion: catalog.version, release: catalog.release, generatedAtUtc: catalog.info.source.generatedAtUtc,
      calculatorUrl: lBase, manualUrl: lManual, releaseNotesUrl: lNotes,
      purpose: 'Sample sizes for training, fine-tuning, validation, verification and ongoing monitoring of pathology-AI models (FDA-style hypothesis tests and CAP/CLSI-style confidence intervals; single-label, multi-label, ordinal, continuous and prognostic tasks; autonomous, assistive and hybrid use), re-testing cadence and drift detection.',
      howItWorks: 'Each tool opens the real calculator page in a headless browser, makes the changes a person would make (clicks and typing), and reads the results the page displays. No number is computed by this server.',
      workflow: WORKFLOW, tools: tools.map((t) => t.name),
      // #699: how this server's calculator compares with the version published at samplesize.org
      versionCheck: versionCheck() ? versionCheck().about() : { status: 'pending', calculatorVersion: catalog.version, text: 'Version check: not started.' },
      stateNote: 'A plan travels as `state` (the share payload of the page). Pass it to the next tool; give the person the `shareUrl`.',
      limits: `Each call has a budget of about ${Math.round(cfg.callTimeoutMs / 1000)} s; a Monte-Carlo interval that takes longer keeps computing in the background, and the same call made again returns it.`,
    };
    if (langs.published.length) data.languages = langs.list();   // #748: listed only where the calculator is published in other languages
    const text = [`${data.name}, version ${data.scopeVersion} (release ${data.release}).`, data.purpose, data.howItWorks, 'Workflow:', ...WORKFLOW, data.stateNote, data.limits,
      `Calculator: ${lBase}`, `Manual: ${lManual}`, `Release notes: ${lNotes}`,
      ...(data.languages ? ['Languages (pass the code as `language` to any SCOPE tool): ' + data.languages.map((x) => `${x.code} (${x.name}) ${x.url}`).join('; ')] : []),
      data.versionCheck.text, 'SCOPE is a planning aid; its results do not replace a statistician\u0027s review or regulatory advice.'].join('\n');
    return ok(text, data);
  });

  add('scope_list_study_designs', {
    title: 'List Study designs',
    description: 'Step 1. The Study-design groups of the calculator (phase, mode, timing, statistical style, output type, sampling, primary metric, multiple-testing correction) with every option, its explainer, the current choice and, for a disabled option, the page\u0027s reason; plus a short note per group on how to choose. Without `state` it describes the default page; with `state`, that plan. Use the group names and option values in `design` of the other tools.',
    inputSchema: { state: zState.optional() }, annotations: ANN('List Study designs'),
  }, async (a) => {
    let groups, sh = null;
    if (a.state) {
      const snap = await engine.execute({ payload: payloadOf(a.state), waitForIntervals: false, read: {} });
      groups = snap.design; sh = sharePart(cfg, snap, langOf(a));
    } else {
      groups = catalog.design;
      const u = publicUrls(baseOf(langOf(a)), null);
      sh = { state: null, shareUrl: u.shareUrl, sectionUrls: u.sectionUrls };
    }
    const data = { groups: groups.map((g) => ({ ...g, howToChoose: GROUP_NOTES[g.name] || null })), current: designOf(groups).values, ...sh };
    const L = ['Study-design groups (set them with `design: { group: value }` in the other tools; defaults are SCOPE\u0027s planning choices):'];
    for (const g of data.groups) {
      L.push(`\n${g.letter ? g.letter + '. ' : ''}${g.title} (${g.name}) = ${g.value}${g.visible ? '' : ' [not shown for the current design]'}`);
      if (g.howToChoose) L.push('How to choose: ' + g.howToChoose);
      for (const o of g.options) L.push(`- ${o.value}: ${o.label}${o.explainer ? '. ' + clip(o.explainer, 260) : ''}${o.checked ? ' [current]' : ''}${o.disabled ? ' [disabled now: ' + clip(o.disabledReason || 'no reason given', 200) + ']' : ''}`);
    }
    return ok(L.join('\n'), data);
  });

  add('scope_get_inputs', {
    title: 'Get inputs for a design',
    description: 'Step 2. The inputs the given Study design shows: fields (id, name, symbol, value, range, step, explainer), option groups, checkboxes, the composition table (class, label or bin rows) and the uncertainty-interval dials. Unedited values are SCOPE\u0027s defaults for that design (planning choices, not facts about the study): ask the person for the ones that matter before calculating. Use the ids in `inputs`, `composition` and `dials` of scope_calculate. withGlossary adds each field\u0027s glossary entry.',
    inputSchema: { design: zDesign.optional(), state: zState.optional(), withGlossary: z.boolean().optional().describe('Add each field\u0027s glossary entry (longer result).') },
    annotations: ANN('Get inputs for a design'),
  }, async (a) => {
    const snap = await engine.execute({ payload: payloadOf(a.state), design: a.design, waitForIntervals: false, read: { inputs: true } });
    const d = designOf(snap.design), inp = inputsData(snap.inputs, catalog, !!a.withGlossary);
    const data = { design: d.values, designSummary: d.text, inputs: inp, applied: snap.applied, ...sharePart(cfg, snap, langOf(a)) };
    const text = [`Inputs for: ${d.text}.`, inputsText(snap.inputs), `Plan link: ${data.shareUrl}`].join('\n');
    return ok(text, data);
  });

  add('scope_calculate', {
    title: 'Calculate the sample size',
    description: 'Step 3. Calculates the plan on the real calculator page: optional `state` (an earlier plan), then `design`, `inputs`, `composition` and `dials` applied as a person would. Returns the status, the Total cohort and every result card with its interval, the call-outs, the formulas, the sample-size justification (methods paragraph with its references), the inputs changed from SCOPE\u0027s defaults, and the new `state` with `shareUrl` and `sectionUrls`. By default it waits for the Monte-Carlo planning interval; when that takes longer than the call budget the result says so, and calling again with exactly the same arguments returns the finished interval. Report the numbers exactly as returned.',
    inputSchema: { state: zState.optional(), design: zDesign.optional(), inputs: zInputs.optional(), composition: zComposition.optional(), dials: zDials.optional(),
      waitForIntervals: z.boolean().optional().describe('Wait for the Monte-Carlo planning interval of the Total (default true). False returns sooner with the fast estimate.'),
      include: zInclude.optional() },
    annotations: ANN('Calculate the sample size'),
  }, async (a) => {
    const payload = payloadOf(a.state), wait = a.waitForIntervals !== false, include = a.include || [];
    const key = callKey({ t: 'calculate', payload, design: a.design, inputs: a.inputs, composition: a.composition, dials: a.dials, wait, include: [...include].sort() });
    const snap = await engine.execute({ payload, design: a.design, inputs: a.inputs, composition: a.composition, dials: a.dials, waitForIntervals: wait, read: calcRead(include), key });
    const data = resultData(cfg, snap, langOf(a));
    if (snap.inputs) data.inputs = inputsData(snap.inputs, catalog, false);
    if (snap.limitedSample) data.limitedSample = limitedData(snap.limitedSample);
    let text = resultText(data);
    if (snap.limitedSample) text += '\n\nLimited-sample scenario (section 06):\n' + limitedText(snap.limitedSample);
    if (snap.inputs) text += '\n\n' + inputsText(snap.inputs);
    return ok(text, data);
  });

  add('scope_limited_sample', {
    title: 'Limited-sample scenario',
    description: 'Step 4, when fewer cases are available than required. On the plan given by `state`, types an Available sample budget (`budget`, a total that the page allocates to the rows) and/or Available counts per row (`available`, [n] by row or { shortageAvail_i: n }), and sets trade-off sliders (`sliders`, { id: value }; a slider appears when a row falls short). Returns section 06: the bottom line, each row\u0027s card (what remains defensible at that count), each slider with its readout, the new `state` and `shareUrl`. It never changes the cohort, the margin or the formulas.',
    inputSchema: { state: zState, budget: z.number().int().min(0).max(100000000).optional().describe('The Available sample budget (total cases on hand).'),
      available: z.union([z.array(z.number().int().min(0).nullable()), z.record(z.string(), z.number().int().min(0))]).optional().describe('Available counts per row: an array by row index, or { "shortageAvail_0": 120 }.'),
      sliders: z.record(z.string(), z.number()).optional().describe('Trade-off slider positions as { id: value } (ids and ranges from an earlier result).') },
    annotations: ANN('Limited-sample scenario'),
  }, async (a) => {
    const snap = await engine.execute({ payload: payloadOf(a.state), budget: a.budget, available: a.available, sliders: a.sliders, waitForIntervals: false, read: { limitedSample: true } });
    const res = resultData(cfg, snap, langOf(a)), ls = limitedData(snap.limitedSample);
    const data = { limitedSample: ls, total: res.total, status: res.status, design: res.design, designSummary: res.designSummary, applied: snap.applied, notices: res.notices, changedInputs: res.changedInputs,
      state: res.state, shareUrl: res.shareUrl, sectionUrls: res.sectionUrls, linkTooLong: res.linkTooLong };
    const text = [`Limited-sample scenario for: ${res.designSummary}.`, res.total ? `Required ${res.total.title}: ${res.total.value}.` : '', limitedText(snap.limitedSample), noticeText(snap),
      `Plan link (opens at section 06): ${res.sectionUrls ? res.sectionUrls.limitedSample : ''}`].filter(Boolean).join('\n');
    return ok(text, data);
  });

  add('scope_explain', {
    title: 'Explain the result',
    description: 'Step 5. For a plan (`state`, or the default page): the three formulas (Active formula, Semantic formula, Semantic formula with current values), the glossary entries for the symbols of the formulas and for the inputs the design shows (or for the given `terms`), and the references the methods paragraph cites, each in AMA format with its links. Use it to explain how a number arises; quote, do not paraphrase, formulas and references.',
    inputSchema: { state: zState.optional(), terms: z.array(z.string().min(1).max(100)).max(20).optional().describe('Glossary terms, symbols or slugs to explain instead of the defaults.') },
    annotations: ANN('Explain the result'),
  }, async (a) => {
    const snap = await engine.execute({ payload: payloadOf(a.state), waitForIntervals: false, read: { inputs: true } });
    let slugs = [];
    if (a.terms && a.terms.length) { for (const t of a.terms) for (const g of catalog.searchGlossary(t, 2)) if (!slugs.includes(g.slug)) slugs.push(g.slug); }
    else {
      for (const s of snap.results.formulaGlossary || []) if (!slugs.includes(s)) slugs.push(s);
      for (const f of [...snap.inputs.fields, ...snap.inputs.checkboxes]) if (f.glossary && !slugs.includes(f.glossary)) slugs.push(f.glossary);
    }
    const entries = catalog.getGlossary(slugs);
    const cites = ((snap.justification && snap.justification.references) || []).map((r) => { const t = typeof r === 'string' ? r : r.text; const m = catalog.matchReference(t); return { text: t, urls: m ? m.urls : (r.urls || []) }; });
    const d = designOf(snap.design);
    const data = { design: d.values, designSummary: d.text, formulas: snap.results.formulas, glossary: entries, references: cites, total: cardsOf(snap.results).find((c) => c.id === 'nTotalContainer') || null, ...sharePart(cfg, snap, langOf(a)) };
    const L = [`Explanation for: ${d.text}.`];
    if (data.total) L.push(`${data.total.title}: ${data.total.value}.`);
    const f = snap.results.formulas || {};
    if (f.active) L.push('Active formula: ' + f.active);
    if (f.semantic) L.push('Semantic formula: ' + f.semantic);
    if (f.withValues) L.push('Semantic formula with current values: ' + f.withValues);
    if (f.frequency) L.push('Frequency formula: ' + f.frequency);
    if (entries.length) { L.push('Glossary:'); for (const g of entries) L.push(`- ${g.name}${g.symbol ? ' (' + g.symbol + ')' : ''} [${g.slug}]: ${clip(g.text, 700)}`); }
    if (cites.length) { L.push('References cited by the methods paragraph:'); for (const r of cites) L.push(`- ${r.text}${r.urls.length ? ' ' + r.urls[0] : ''}`); }
    L.push(`Plan link: ${data.shareUrl}`);
    return ok(L.join('\n'), data);
  });

  add('scope_glossary', {
    title: 'Search the glossary',
    description: 'Glossary entries (section 07 of the calculator) matching a term, symbol or slug, best match first, with their reference lines. Answers from the catalog (no page).',
    inputSchema: { query: z.string().min(1).max(200).describe('A term, a symbol (for example W or δ) or a slug (for example ciHalfWidth).'), limit: z.number().int().min(1).max(25).optional().describe('At most this many entries (default 5).') },
    annotations: ANN('Search the glossary'),
  }, async (a) => {
    const hits = catalog.searchGlossary(a.query, a.limit || 5);
    const data = { query: a.query, count: hits.length, entries: hits, glossaryUrl: new URL('#section-07', baseOf(langOf(a))).toString() };
    const text = hits.length ? hits.map((g) => `${g.name}${g.symbol ? ' (' + g.symbol + ')' : ''} [slug ${g.slug}]: ${clip(g.text, 1500)}${g.references.length ? '\nReferences: ' + g.references.map((r) => r.text + (r.urls[0] ? ' ' + r.urls[0] : '')).join(' | ') : ''}`).join('\n\n') : `No glossary entry matches "${a.query}".`;
    return ok(text, data);
  });

  add('scope_references', {
    title: 'Search the references',
    description: 'References of the calculator (section 09) in AMA format with their links, matching an author, title word, journal, year or DOI (best match first); without a query, the first entries. Answers from the catalog (no page).',
    inputSchema: { query: z.string().max(200).optional().describe('Author, title word, journal, year or DOI.'), limit: z.number().int().min(1).max(100).optional().describe('At most this many entries (default 10).') },
    annotations: ANN('Search the references'),
  }, async (a) => {
    const hits = catalog.searchReferences(a.query || '', a.limit || 10);
    const data = { query: a.query || null, count: hits.length, total: catalog.references.length, references: hits, referencesUrl: new URL('#section-09', baseOf(langOf(a))).toString() };
    const text = hits.length ? hits.map((r) => `- ${r.text}${r.urls.length ? ' ' + r.urls.join(' ') : ''}`).join('\n') : `No reference matches "${a.query}".`;
    return ok(text, data);
  });

  add('scope_share_link', {
    title: 'Share link for a plan',
    description: 'The share link of a plan on the public calculator address (the same link the page\u0027s Share button copies), and the link opened at a given section. With `design` or `inputs` it applies them to `state` first (on the page). The link carries the whole plan; opening it reproduces the plan.',
    inputSchema: { state: zState.optional(), design: zDesign.optional(), inputs: zInputs.optional(), section: zSection.optional() },
    annotations: ANN('Share link for a plan'),
  }, async (a) => {
    let payload = payloadOf(a.state), length = null, tooLong = null, applied = [];
    if (needPage(a)) {
      const snap = await engine.execute({ payload, design: a.design, inputs: a.inputs, waitForIntervals: false, read: {} });
      payload = snap.share.payload; length = snap.share.length; tooLong = snap.share.tooLong; applied = snap.applied;
    } else {
      if (payload && !decodePayload(payload)) throw new StateError('The state cannot be decoded as a SCOPE share payload.');
      payload = payload || catalog.info.defaultPayload;
    }
    const L = langOf(a), { shareUrl, sectionUrls } = publicUrls(baseOf(L), payload);   // #748
    if (length == null) { length = shareUrl.length; tooLong = catalog.info.shareUrlMax ? length > catalog.info.shareUrlMax : null; }
    else if (L && L.url !== base) { length = shareUrl.length; tooLong = !!tooLong || (catalog.info.shareUrlMax ? length > catalog.info.shareUrlMax : false); }
    const url = a.section ? sectionUrls[a.section] : shareUrl;
    const data = { url, shareUrl, sectionUrls, state: payload, linkLength: length, linkTooLong: tooLong, changedInputs: changesOf(payload), applied };
    const text = `Share link${a.section ? ' (opens at ' + a.section + ')' : ''}: ${url}${tooLong ? '\nThis link is too long for some browsers; scope_export_plan gives the JSON Download instead.' : ''}\nInputs changed from SCOPE\u0027s defaults: ${changesText(data.changedInputs)}.`;
    return ok(text, data);
  });

  add('scope_export_plan', {
    title: 'Export the plan (JSON Download)',
    description: 'The plan\u0027s JSON Download (every input and every output, with the page\u0027s checksum), exactly as the page\u0027s Download button writes it, as an embedded application/json resource with its suggested file name. Use it to archive a plan, or when a share link is too long. scope_open_plan reopens it.',
    inputSchema: { state: zState.optional(), design: zDesign.optional(), inputs: zInputs.optional(), waitForIntervals: z.boolean().optional().describe('Wait for the Monte-Carlo intervals before downloading (default true).') },
    annotations: ANN('Export the plan (JSON Download)'),
  }, async (a) => {
    const payload = payloadOf(a.state), wait = a.waitForIntervals !== false;
    const key = callKey({ t: 'export', payload, design: a.design, inputs: a.inputs, wait });
    const snap = await engine.execute({ payload, design: a.design, inputs: a.inputs, waitForIntervals: wait, read: { download: true }, key });
    const res = resultData(cfg, snap, langOf(a));
    if (!snap.download) {
      const data = { pending: snap.pending, total: res.total, state: res.state, shareUrl: res.shareUrl };
      return ok(`The JSON Download waits for the Monte-Carlo intervals, which are still being computed. ${snap.pending ? snap.pending.message : ''} (Or call with waitForIntervals: false for a file with the fast estimates.)`, data);
    }
    let vs = null; try { vs = JSON.parse(snap.download.text); } catch { /* reported below */ }
    const fileName = snap.download.fileName;
    const data = { fileName, mimeType: 'application/json', bytes: Buffer.byteLength(snap.download.text), sha256: vs && vs.sha256, scopeVersion: vs && vs.calculatorVersion, hasOutputs: !!(vs && vs.outputs),
      total: res.total, status: res.status, designSummary: res.designSummary, intervalsFinal: res.intervalsFinal, state: res.state, shareUrl: res.shareUrl };
    if (res.intervalTimeLimit) { data.intervalState = res.intervalState; data.intervalTimeLimit = res.intervalTimeLimit; }   // #679
    const text = `JSON Download of the plan (${res.designSummary}): ${fileName}, ${data.bytes} bytes, ${res.total ? res.total.title + ' ' + res.total.value : ''}. The file is attached as an embedded resource; scope_open_plan with valueSet reopens it.`;
    const text679 = res.intervalTimeLimit ? text + ' ' + timeLimitText(res.intervalTimeLimit) : text;   // #679
    return { content: [{ type: 'text', text: text679 }, { type: 'resource', resource: { uri: 'scope://plans/' + encodeURIComponent(fileName), mimeType: 'application/json', text: snap.download.text } }], structuredContent: data };
  });

  add('scope_open_plan', {
    title: 'Open a saved plan',
    description: 'Opens a plan from a share link (`shareUrl`) or from a JSON Download (`valueSet`, the object or its text) on a fresh page, the way a person would (opening the link, or the page\u0027s Upload button). Returns the plan\u0027s design, every input the design shows with its value (edited or default), the results and the justification, whether it opened exactly (and why not), and its `state` and `shareUrl`. A file the page asks to review (changed after saving, or saved by another version) is not applied unless acceptReview is true.',
    inputSchema: { shareUrl: z.string().min(1).max(32000).optional().describe('A SCOPE share link (or its payload).'),
      valueSet: z.union([z.record(z.string(), z.unknown()), z.string().max(5000000)]).optional().describe('A JSON Download of SCOPE (object or JSON text).'),
      acceptReview: z.boolean().optional().describe('If the page asks to review the file before loading it, accept (load with the listed adjustments, or import as modified). Default false: report the review and change nothing.'),
      waitForIntervals: z.boolean().optional().describe('Wait for the Monte-Carlo planning interval (default true).') },
    annotations: ANN('Open a saved plan'),
  }, async (a) => {
    if (!!a.shareUrl === !!a.valueSet) throw new ScopeError('invalid_value', 'Pass exactly one of shareUrl or valueSet.');
    const wait = a.waitForIntervals !== false;
    let snap, sourceKind, saved = null, payloadIn = null;
    if (a.shareUrl) {
      sourceKind = 'shareUrl'; payloadIn = payloadOf(a.shareUrl);
      snap = await engine.execute({ payload: payloadIn, waitForIntervals: wait, read: { inputs: true }, key: callKey({ t: 'open', payloadIn, wait }) });
    } else {
      sourceKind = 'valueSet';
      const text = typeof a.valueSet === 'string' ? a.valueSet : JSON.stringify(a.valueSet, null, 2);
      try { saved = JSON.parse(text); } catch { throw new ScopeError('invalid_value', 'valueSet is not valid JSON.'); }
      snap = await engine.execute({ upload: { text, fileName: 'scope-plan.json', acceptReview: !!a.acceptReview }, waitForIntervals: wait, read: { inputs: true }, key: callKey({ t: 'open-file', text, accept: !!a.acceptReview, wait }) });
      if (snap.upload && !snap.upload.committed) {
        const up = snap.upload, rv = up.review;
        const data = { opened: false, outcome: up.outcome, review: rv || null, notices: up.notices, toasts: up.toasts };
        const why = rv ? `The page asks to review this file before loading it: ${[rv.title, ...rv.items].join(' ')} Options on the page: ${rv.actions.join('; ')}. Call again with acceptReview: true to load it.` : `The page did not load the file: ${[...(up.notices || []).flatMap((n) => [n.title, ...n.items]), ...(up.toasts || [])].join(' ')}`;
        return ok('The plan was not opened; nothing changed. ' + why, data);
      }
    }
    const res = resultData(cfg, snap, langOf(a)), inputs = inputsData(snap.inputs, catalog, false);
    const reasons = [];
    if (sourceKind === 'shareUrl') {
      const j = decodePayload(payloadIn);
      if (!snap.shareApply || !/value set loaded/i.test(snap.shareApply.message)) reasons.push('the page did not confirm the link');
      if (j && j.v && snap.info && String(j.v) !== String(snap.info.scopeVersion)) reasons.push(`the link was made with calculator version ${j.v}; this is ${snap.info.scopeVersion}`);
      if (j && j.st && res.status.code && String(j.st) !== String(res.status.code)) reasons.push(`the link was shared with status ${j.st}; this version computes ${res.status.code}`);
    } else {
      const up = snap.upload || {};
      if (up.outcome !== 'loaded') reasons.push('the file was loaded after a review (' + (up.acceptedAction || up.outcome) + ')');
      const savedTotal = saved && saved.outputs && saved.outputs.resultCards && saved.outputs.resultCards.nTotalContainer;
      if (savedTotal && res.total && savedTotal.value != null && String(savedTotal.value) !== String(res.total.value)) reasons.push(`the file recorded a Total of ${savedTotal.value}; the page now shows ${res.total.value}`);
      if (saved && saved.calculatorVersion && snap.info && String(saved.calculatorVersion) !== String(snap.info.scopeVersion)) reasons.push(`the file was saved by calculator version ${saved.calculatorVersion}; this is ${snap.info.scopeVersion}`);
    }
    for (const n of res.notices) if (n.kind === 'warning' || n.kind === 'error' || /could not be restored|not applied|notes/i.test(n.title)) reasons.push('page notice: ' + [n.title, ...n.items].join(' '));
    const data = { ...res, inputs, openedExactly: reasons.length === 0, notExactReasons: reasons, source: sourceKind };
    const text = [`Plan opened from the ${sourceKind === 'shareUrl' ? 'share link' : 'JSON Download'}${reasons.length ? ', NOT exactly: ' + reasons.join('; ') : ', exactly as saved'}.`, resultText(data), '', inputsText(snap.inputs)].join('\n');
    return ok(text, data);
  });

  add('scope_release_notes', {
    title: 'Release notes',
    description: 'Entries of the calculator\u0027s release notes, newest first: version, release number, date, codename, summary, highlights (each tagged NEW, FIX or IMPROVED), point fixes and known follow-ups. Filter by `version` or by highlight `kind`. Answers from the catalog (no page).',
    inputSchema: { count: z.number().int().min(1).max(50).optional().describe('How many of the newest releases (default 3).'), version: z.string().max(20).optional().describe('A version (93.36, v93.36 or 93.360) or a release number.'),
      kind: z.enum(['NEW', 'FIX', 'IMPROVED']).optional().describe('Only highlights of this kind.') },
    annotations: ANN('Release notes'),
  }, async (a) => {
    const list = catalog.releaseNotes({ count: a.count || 3, version: a.version || null, kind: a.kind || null });
    const data = { count: list.length, releases: list, releaseNotesUrl: langOf(a) ? new URL('#release-notes', langOf(a).url).toString() : notesUrl };
    const text = list.length ? list.map((r) => [`v${r.version} (release ${r.releaseNumber}${r.releasedAtUtc ? ', ' + r.releasedAtUtc.slice(0, 10) : ''})${r.codename ? ': ' + r.codename : ''}`, r.summary ? clip(r.summary, 1200) : '', ...r.highlights.slice(0, 40).map((h) => '- ' + clip(h, 600))].filter(Boolean).join('\n')).join('\n\n') : `No release matches ${a.version || ''}.`;
    return ok(text, data);
  });

  add('scope_manual', {
    title: 'Search the manual',
    description: 'Sections of the SCOPE user manual matching a query (or a section anchor such as "style" or "saveshare"), with their text and a link to that place in the manual. Without arguments, the list of chapters. Answers from the catalog (no page).',
    inputSchema: { query: z.string().max(200).optional().describe('Words to look for, for example "share link" or "enriched sampling".'), section: z.string().max(80).optional().describe('A section anchor or a title word.') },
    annotations: ANN('Search the manual'),
  }, async (a) => {
    const hits = catalog.searchManual(a.query || '', a.section || '', a.query ? 4 : 50);
    const L = langOf(a), mUrl = L ? L.manualUrl : manualUrl;   // #748: that language's manual where it is published, else the English one
    const link = (m) => (m.anchor ? new URL('#' + m.anchor, mUrl).toString() : mUrl);
    const sections = hits.map((m) => ({ title: m.title, anchor: m.anchor, url: link(m), text: m.text }));
    const data = { query: a.query || null, section: a.section || null, count: sections.length, sections, manualUrl: mUrl };
    const text = sections.length ? sections.map((m) => `${m.title} (${m.url})${m.text ? '\n' + clip(m.text, 3000) : ''}`).join('\n\n') : `No manual section matches "${a.query || a.section}".`;
    return ok(text, data);
  });

  add('scope_show_calculator', {
    title: 'Show the calculator',
    description: 'Step 6. Shows the live calculator with this plan in the chat, opened at a section (results by default), where the host supports MCP Apps; the person can check and change it there, and the assistant is told what they change. Elsewhere, returns the link to open it. Use it after calculating, so the person sees the page the numbers come from. With `language` (a code that scope_about lists), the page and the view around it are in that language, with the same plan and numbers.',
    inputSchema: { state: zState.optional(), section: z.enum(['studyDesign', 'inputs', 'results', 'justification', 'limitedSample', 'glossary', 'references']).optional().describe('Where the page opens (default results).') },
    annotations: ANN('Show the calculator'),
    _meta: { ui: { resourceUri: VIEW_URI }, 'ui/resourceUri': VIEW_URI, 'openai/outputTemplate': VIEW_URI, 'openai/toolInvocation/invoking': 'Opening the calculator', 'openai/toolInvocation/invoked': 'Calculator opened' },
  }, async (a) => {
    const payload = payloadOf(a.state);
    if (payload && !decodePayload(payload)) throw new StateError('The state cannot be decoded as a SCOPE share payload.');
    const section = a.section || 'results', hash = SECTION_IDS[section];
    const { mk, shareUrl } = publicUrls(baseOf(langOf(a)), payload);   // #748: that language's page
    const embedUrl = mk(hash, { embed: 'mcp' });
    const openUrl = mk(hash);
    const j = decodePayload(payload);
    const data = { embedUrl, shareUrl, openUrl, section, state: payload, design: j && j.sd ? j.sd : null, changedInputs: changesOf(payload) };
    const text = `The calculator is shown at ${section} (in hosts that support MCP Apps). Open it in a browser: ${openUrl}`;
    return ok(text, data, { _meta: { 'openai/outputTemplate': VIEW_URI } });
  });

  return tools;
}

/** Wraps a tool handler: time it, turn errors into tool errors, and log only the tool name, the time and an error code. */
/** #699: a result of any tool but scope_about carries a versionNotice (structured, and one paragraph of text) when the server's
 *  calculator is behind, ahead of, or modified from the published version, or cannot be compared with it (#711: unknown);
 *  otherwise it is returned unchanged. */
export function withVersionNotice(name, r) {
  const vc = versionCheck(), text = vc && name !== 'scope_about' ? vc.noticeText() : null;
  if (!text || !r || r.isError) return r;
  const out = { ...r };
  out.structuredContent = { ...(r.structuredContent || {}), versionNotice: { status: vc.state.status, calculatorVersion: vc.mine, publishedVersion: vc.state.publishedVersion, text } };
  out.content = Array.isArray(r.content) ? r.content.map((c, i) => (i === 0 && c.type === 'text') ? { ...c, text: c.text + '\n\n' + text } : c) : r.content;
  return out;
}

const LEGACY_LIST = 'https://samplesize.org/legacy/scope/';
const showV = (v) => String(v).replace(/^(\d+\.\d\d)\d*$/, '$1');
/** #711: a tool given a plan (state) made by another calculator version says so once (text and planVersionNotice): this server opens
 *  and computes every plan with its own version. scope_open_plan reports it among its notExactReasons; errors are left unchanged. */
export function withPlanVersionNotice(name, args, r) {
  const vc = versionCheck();
  if (!vc || !vc.mine || !args || name === 'scope_open_plan' || name === 'scope_about' || !r || r.isError) return r;
  let j = null; try { j = decodePayload(parseState(args.state)); } catch (e) { j = null; }
  if (!j || j.v == null || String(j.v) === '') return r;
  const plan = showV(j.v), cur = vc.mine;
  if (plan === cur || !/^\d+\.\d\d$/.test(plan)) return r;
  const older = Number.parseFloat(plan) < Number.parseFloat(cur);
  const text = older
    ? `Note for the person: this plan was made with S.C.O.P.E. ${plan}; this server runs ${cur}, so the plan is opened and computed with ${cur}, and its numbers can differ from those ${plan} showed. Earlier versions kept on the site are listed at ${LEGACY_LIST}. Say so once.`
    : `Note for the person: this plan was made with S.C.O.P.E. ${plan}, a newer version than ${cur}, which this server runs; the plan is opened and computed with ${cur}, and its numbers can differ. Say so once.`;
  const out = { ...r };
  out.structuredContent = { ...(r.structuredContent || {}), planVersionNotice: { planVersion: plan, computedWith: cur, older, text } };
  out.content = Array.isArray(r.content) ? r.content.map((c, i) => (i === 0 && c.type === 'text') ? { ...c, text: c.text + '\n\n' + text } : c) : r.content;
  return out;
}

/** The User-Agent of the HTTP request behind a tool call (only its client family is recorded). */
function userAgentOf(extra) { try { const h = extra && extra.requestInfo && extra.requestInfo.headers; return (h && (h['user-agent'] || h['User-Agent'])) || ''; } catch (e) { return ''; } }

export function wrapHandler(name, handler, log, ctx = {}) {
  // #725: the usage events (analytics.mjs; off unless configured), recorded after the answer is built and sent after it is returned
  const record = (info) => { try { analytics(log).toolCall({ tool: name, flavor: ctx.flavor, scopeVersion: ctx.scopeVersion, userAgent: userAgentOf(info.extra), ...info }); } catch (e) { /* never in the way */ } };
  return async (args, extra) => {
    const t0 = Date.now();
    try {
      const r = await handler(args || {}, extra);
      log.info('tool', { tool: name, ms: Date.now() - t0, ok: !r.isError });
      record({ extra, ms: Date.now() - t0, ok: !r.isError, code: r.isError ? 'tool-error' : null, result: r });
      return withVersionNotice(name, withPlanVersionNotice(name, args, r));
    } catch (e) {
      log.info('tool', { tool: name, ms: Date.now() - t0, ok: false, code: e.code || 'error' });
      record({ extra, ms: Date.now() - t0, ok: false, code: e.code || 'error' });
      // an unexpected error is logged by its type only: browser error messages can quote the values that were typed
      if (!(e instanceof ScopeError) && !(e instanceof StateError)) log.error('tool failed', { tool: name, err: (e && e.name) || 'Error' });
      return fail(e);
    }
  };
}

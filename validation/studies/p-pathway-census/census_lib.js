// Shared helpers for the pathway census of SCOPE (Study design section, section-01).
// Every function that runs in the page is passed to page.evaluate as source; nothing here edits the calculator.
const path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..');
const { chromium } = require(path.join(REPO, 'validation/node_modules/playwright'));

// The ten radio groups that live in section-01 (measured by dump_radios.js), with their selector wrappers.
const GROUPS = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest'];
const WRAP = { phase: 'selPhase', mode: 'selMode', timing: 'selTiming', continuousMethod: 'selContinuousMethod', style: 'selStyle', outcome: 'selOutcome', sampling: 'selSampling', perfMetric: 'selPerfMetric', prognosticEndpoint: 'grp_endpoint_choice', multTest: 'selMultTest' };
const VALUES = {
  phase: ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation', 'validation', 'verification-samd', 'verification-ivd'],
  mode: ['autonomous', 'assistive', 'hybrid'],
  timing: ['initial', 'periodic', 'continuous'],
  continuousMethod: ['cusum', 'sprt', 'ewma', 'eprocess'],
  style: ['fda', 'cap-imperfect', 'cap-gold'],
  outcome: ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'],
  sampling: ['enriched', 'natural'],
  perfMetric: ['sesp', 'ba', 'mcc', 'f1', 'auroc', 'auprc', 'tdauc', 'c-index'],
  prognosticEndpoint: ['delta-c', 'delta-idi', 'delta-nri', 'delta-tdauc', 'mgmt-decision'],
  multTest: ['bonferroni', 'bh-fdr', 'holm', 'by-fdr'],
};

// ---- in-page functions (serialised) -------------------------------------------------------------------------------------------------
// State of the ten groups: group visibility, the checked value, and for every option whether it is visible and enabled.
function pageReadState(args) {
  const GROUPS = args.GROUPS, WRAP = args.WRAP;
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.width > 0)) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const out = {};
  for (const n of GROUPS) {
    const wrap = document.getElementById(WRAP[n]);
    const radios = Array.from(document.querySelectorAll('#section-01 input[type=radio][name="' + n + '"]'));
    // a group is a choice in this design only when its card is shown AND at least one of its options is shown (the metric card also
    // holds the prognostic endpoint list, so the card can be visible while every metric radio is hidden)
    const gv = shown(wrap) && radios.some(r => shown(r.closest('label')));
    const opts = radios.map(r => { const lab = r.closest('label'); const en = !r.disabled && !(lab && /disabled/.test(lab.className)); return { v: r.value, vis: gv && shown(lab), en: en, chk: r.checked }; });
    const c = radios.find(r => r.checked);
    out[n] = { vis: gv, val: c ? c.value : null, opts: opts };
  }
  return out;
}
// A real click on one option, only if it is visible and enabled. Returns what happened.
function pageClick(args) {
  const n = args.n, v = args.v, WRAP = args.WRAP;
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.width > 0)) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const r = document.querySelector('#section-01 input[type=radio][name="' + n + '"][value="' + v + '"]');
  if (!r) return { ok: false, why: 'missing' };
  const lab = r.closest('label'), wrap = document.getElementById(WRAP[n]);
  if (!shown(wrap) || !shown(lab)) return { ok: false, why: 'hidden' };
  if (r.disabled || (lab && /disabled/.test(lab.className))) return { ok: false, why: 'disabled' };
  if (r.checked) return { ok: true, noop: true };
  r.click();
  return { ok: true, noop: false, took: r.checked };
}
// Everything the census records about the published result and the page text.
function pageSnapshot() {
  const P = window._publishedResult || {};
  const T = (id) => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const s = (v, n) => { if (v === null || v === undefined) return null; let x; try { x = (typeof v === 'object') ? JSON.stringify(v) : String(v); } catch (e) { x = '[object]'; } return x.length > (n || 90) ? x.slice(0, n || 90) : x; };
  const ids = {};
  const pick = ['capSizingRule', 'formula_source', 'modelVersion', 'mrmcDesign', 'bindingCriterion', 'binding_level', 'varianceMode', 'breakdown_source', 'checkObjective', 'driftSized', 'windowDrift', 'periodicMode', 'methodId', 'stratification_method', 'studySampling', 'estimationTarget', 'perfMetric', 'aggMethod', 'ordinalPhaseFloorReason', 'floorRule', 'trainingTarget'];
  for (const k of pick) if (P[k] !== null && P[k] !== undefined && P[k] !== '') ids[k] = s(P[k], 130);
  try { if (P.seSpDesign) ids.seSpTest = s(P.seSpDesign.test); } catch (e) {}
  try { if (P.lowerBoundDesign) ids.lowerBound = s(P.lowerBoundDesign.test || P.lowerBoundDesign.rule || 'present'); } catch (e) {}
  try { if (P.driftCheckDesign) ids.driftCheck = s(P.driftCheckDesign.test || P.driftCheckDesign.rule || 'present'); } catch (e) {}
  try { if (P._v9309_driftCheck) ids.driftRule = s(P._v9309_driftCheck.rule); } catch (e) {}
  try { if (P.referenceModel) { ids.refModel = s(P.referenceModel.referenceErrorModel); ids.refRule = s(P.referenceModel.rule); } } catch (e) {}
  try { if (P.calibSlopeMethod) ids.calibSlope = s(P.calibSlopeMethod.method); } catch (e) {}
  try { if (P.multiplicity) { ids.multMethod = s(P.multiplicity.method || P.multiplicity.correction || P.multiplicity.kind); ids.multApplied = s(P.multiplicity.appliedToSizing); ids.multClaims = s(P.multiplicity.claims); } } catch (e) {}
  try { if (P.metricRowModel) ids.metricModel = s(P.metricRowModel.kind || P.metricRowModel.metric || (P.metricRowModel.capPB ? 'capPB' : (P.metricRowModel.twoVar ? 'twoVar' : 'present'))); } catch (e) {}
  try { if (P._v9322_ordSim) ids.ordSim = s(P._v9322_ordSim.status); } catch (e) {}
  try { if (P._v9322_apSim) ids.apSim = s(P._v9322_apSim.status); } catch (e) {}
  try { if (P.contCalib) ids.contCalib = s(P.contCalib.methodId || 'present'); } catch (e) {}
  try { if (P.assistiveMRMC) { ids.mrmcPowerMethod = s(P.assistiveMRMC.powerMethod); ids.mrmcJ = s(P.assistiveMRMC.J || P.assistiveMRMC.n_readers); } } catch (e) {}
  try { if (P.exactCheck) ids.exactCheck = s(P.exactCheck.method); } catch (e) {}
  try { if (P.hybridPrognostic) ids.hybridPrognostic = 'present'; } catch (e) {}
  try { if (P._v9310_progStrata) ids.progFloorRule = s(P._v9310_progStrata.floorRule); } catch (e) {}
  try { if (P._criteria) ids.criteria = s(Object.keys(P._criteria).filter(k => Number(P._criteria[k]) > 0).join('+'), 160); } catch (e) {}
  // generic catch-all: any other top-level string identifier whose key names a method, rule or source
  for (const k of Object.keys(P)) { if (ids[k] !== undefined) continue; if (/(method|rule|source|criterion)$/i.test(k) && typeof P[k] === 'string' && P[k]) ids[k] = s(P[k], 130); }
  let reasons = [];
  try { reasons = (P.statusReasons || []).map(r => (r && (r.code || r.id || r.reason || r.message)) ? String(r.code || r.id || r.reason || r.message) : String(r)); } catch (e) {}
  let inval = [];
  try { inval = (window._v72InvalidConfigs || []).map(c => (c && (c.code || c.id || c.key)) ? String(c.code || c.id || c.key) : String(c)).slice(0, 6); } catch (e) {}
  const noteEl = document.getElementById('natRefPendingNote');
  // a simulated count that the design does not read (an Assistive reader study sizes its Total with the reader model; the page neither
  // posts nor shows that simulation) carries the terminal status "skip"; should it still read "pending", it is recorded, not waited for
  let simInert = false;
  try { simInert = (typeof window._v9336_simInert === 'function') && !!window._v9336_simInert(); } catch (e) {}
  const simPend = !!((P._v9322_ordSim && P._v9322_ordSim.status === 'pending') || (P._v9322_apSim && P._v9322_apSim.status === 'pending'));
  if (simInert && simPend) ids.simInert = 'pending simulation not read by the design';
  return {
    version: (typeof SCOPE_VERSION !== 'undefined') ? SCOPE_VERSION : (window.SCOPE_VERSION || null),
    nTotal: (typeof P.nTotal === 'number') ? (Number.isFinite(P.nTotal) ? P.nTotal : String(P.nTotal)) : (P.nTotal === null || P.nTotal === undefined ? null : String(P.nTotal)),
    status: P.status || null, reasons: reasons, invalid: inval,
    card: T('nTotal'), label: T('nTotalLabel'), unit: T('nTotalUnit'), sticky: T('stickyTotalValue'),
    ids: ids,
    formula: T('formulaText').slice(0, 200), methods: T('methodsParagraphText').slice(0, 200),
    natPending: !!P._v9327_natPending || !!(noteEl && noteEl.getBoundingClientRect().height > 0),
    simPending: !simInert && simPend,
  };
}


// Single-evaluate reach: click every target option that is visible and enabled (each click recalculates synchronously), up to three
// passes; a group that the design hides is not a dimension of that design and is ignored. Returns { reached, blocked, clicks, na }.
function pageReach(args) {
  const target = args.target, order = args.order, WRAP = args.WRAP;
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.width > 0)) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const cur = (n) => { const all = Array.from(document.querySelectorAll('#section-01 input[type=radio][name="' + n + '"]')); const c = all.find(r => r.checked); return { vis: shown(document.getElementById(WRAP[n])) && all.some(r => shown(r.closest('label'))), val: c ? c.value : null }; };
  let blocked = null, clicks = 0;
  for (let pass = 0; pass < 3; pass++) {
    let any = false; blocked = null;
    for (const n of order) {
      const c = cur(n);
      if (!c.vis) continue;                          // hidden group: not a dimension here
      if (c.val === target[n]) continue;
      const r = document.querySelector('#section-01 input[type=radio][name="' + n + '"][value="' + target[n] + '"]');
      const lab = r && r.closest('label');
      if (!r) { blocked = blocked || (n + '=' + target[n] + ' (missing)'); continue; }
      if (!shown(lab)) { blocked = blocked || (n + '=' + target[n] + ' (option hidden)'); continue; }
      if (r.disabled || /disabled/.test(lab.className)) { blocked = blocked || (n + '=' + target[n] + ' (disabled)'); continue; }
      r.click(); any = true; clicks++;
    }
    const bad = order.filter(n => { const c = cur(n); return c.vis && c.val !== target[n]; });
    if (!bad.length) return { reached: true, clicks: clicks, na: order.filter(n => !cur(n).vis) };
    if (!blocked) blocked = bad.map(n => n + '=' + target[n] + ' (page keeps ' + cur(n).val + ')').join('; ');
    if (!any) break;
  }
  return { reached: false, blocked: blocked, clicks: clicks };
}

// ---- node-side helpers ----------------------------------------------------------------------------------------------------------
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function openPage(browser, build) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1400 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 180000 });
  await page.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult && typeof window._publishedResult.nTotal !== 'undefined', null, { timeout: 180000 });
  await sleep(700);
  return { ctx, page };
}
const readState = (page) => page.evaluate(pageReadState, { GROUPS, WRAP });
const click = (page, n, v) => page.evaluate(pageClick, { n, v, WRAP });
// Click the target values (object name -> value) in the given order, up to three passes, then check the read-back.
// Returns { reached, state, blocked } where blocked names the first option that could not be clicked or that the page moved away.
async function reach(page, target, order) {
  let st = null, blocked = null;
  for (let pass = 0; pass < 3; pass++) {
    let any = false; blocked = null;
    for (const n of order) {
      if (!(n in target)) continue;
      st = await readState(page);
      if (st[n].val === target[n] && st[n].vis) continue;
      const r = await click(page, n, target[n]);
      if (!r.ok) { if (!blocked) blocked = n + '=' + target[n] + ' (' + r.why + ')'; continue; }
      if (!r.noop) { any = true; await sleep(90); }
    }
    await sleep(any ? 330 : 0);
    st = await readState(page);
    const bad = order.filter(n => (n in target) && !(st[n].vis && st[n].val === target[n]));
    if (!bad.length) return { reached: true, state: st, blocked: null };
    if (!blocked) blocked = bad.map(n => n + '=' + target[n] + ' (page keeps ' + st[n].val + (st[n].vis ? '' : ', group hidden') + ')').join('; ');
    if (!any) break;
  }
  return { reached: false, state: st, blocked };
}
// One explicit calculation, then poll until two consecutive snapshots agree and nothing is pending.
async function settle(page, maxMs) {
  await page.evaluate(() => { try { window.calculate(); } catch (e) {} });
  const t0 = Date.now(); let prev = null, snap = null, same = 0;
  while (Date.now() - t0 < (maxMs || 150000)) {
    await sleep(170);
    snap = await page.evaluate(pageSnapshot);
    const key = JSON.stringify([snap.nTotal, snap.status, snap.card, snap.sticky, snap.reasons]);
    if (!snap.natPending && !snap.simPending) { if (key === prev) { same++; if (same >= 1) break; } else same = 0; } else same = 0;
    prev = key;
  }
  snap.settleMs = Date.now() - t0;
  return snap;
}
const fastReach = (page, target, order) => page.evaluate(pageReach, { target, order, WRAP });
// Snapshot and radio state in one round trip; polls only while a simulated count or the natural-reference sum is pending.
async function snapState(page, maxMs) {
  const t0 = Date.now(); let o = null;
  for (;;) {
    o = await page.evaluate(new Function('args', 'return { snap: (' + pageSnapshot.toString() + ')(), state: (' + pageReadState.toString() + ')(args) };'), { GROUPS, WRAP });
    if (!(o.snap.natPending || o.snap.simPending) || Date.now() - t0 > (maxMs || 180000)) break;
    await sleep(300);
  }
  o.snap.settleMs = Date.now() - t0;
  return o;
}
// One round trip per pathway: reach the target (each click recalculates synchronously), then snapshot and read the state.
const STEP = new Function('args', 'var reach = (' + pageReach.toString() + ')(args); if (!reach.reached) return { reach: reach }; return { reach: reach, snap: (' + pageSnapshot.toString() + ')(), state: (' + pageReadState.toString() + ')(args) };');
async function step(page, target, order, maxMs) {
  const t0 = Date.now();
  let o = await page.evaluate(STEP, { target, order, GROUPS, WRAP });
  if (!o.reach.reached) return o;
  while ((o.snap.natPending || o.snap.simPending) && Date.now() - t0 < (maxMs || 180000)) { await sleep(300); const o2 = await snapState(page, 1); o.snap = o2.snap; o.state = o2.state; }
  o.snap.settleMs = Date.now() - t0;
  return o;
}
// After the clicks that define a group (output, phase, mode) the page writes the minimum counts of the new phase and output into
// three input fields by a deferred task and recalculates. Wait until those fields hold the values that the page itself deduces for
// the design on display (nothing to wait for where the page deduces none: training phases, a prognostic output).
async function waitDefaults(page, maxMs) {
  const t0 = Date.now(); let ok = false, last = null;
  while (Date.now() - t0 < (maxMs || 90000)) {
    last = await page.evaluate(() => { try {
      const d = (typeof window._v9157_deducePathwayFloors === 'function') ? window._v9157_deducePathwayFloors() : null;
      if (!d) return { ok: true, deduced: null };
      const cur = {}; let ok = true;
      for (const k of ['positiveDiagnosticUnitFloor', 'negativeDiagnosticUnitFloor', 'diagnosticUnitsTotalCohortFloor']) { const el = document.getElementById(k); if (!el) continue; cur[k] = el.value; if (el.dataset._v9157_userModified !== 'true' && String(d[k]) !== el.value) ok = false; }
      return { ok, deduced: [d.positiveDiagnosticUnitFloor, d.negativeDiagnosticUnitFloor, d.diagnosticUnitsTotalCohortFloor].join('/'), fields: [cur.positiveDiagnosticUnitFloor, cur.negativeDiagnosticUnitFloor, cur.diagnosticUnitsTotalCohortFloor].join('/') };
    } catch (e) { return { ok: true, error: String(e).slice(0, 120) }; } });
    if (last.ok) { ok = true; break; }
    await sleep(200);
  }
  await sleep(300);
  return { waitedMs: Date.now() - t0, settled: ok, deduced: last && last.deduced, fields: last && last.fields, error: last && last.error };
}
const sig = (st) => GROUPS.map(n => st[n].vis ? (st[n].val === null ? 'none' : st[n].val) : 'n/a').join('|');

module.exports = { REPO, chromium, GROUPS, WRAP, VALUES, pageReadState, pageClick, pageSnapshot, sleep, openPage, readState, click, reach, settle, sig, pageReach, fastReach, snapState, step, waitDefaults };

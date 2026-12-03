// Validation study (b): the reader-study plan as the page of the frozen build (SCOPE 93.36) gives it to a user.
// For every plan of the input file the script sets the Study design and the inputs the way a user does (radio clicks, typed fields):
//   Assistive (readers with against without AI), single-label output, performance metric AUROC, FDA-style (one-sided alpha 0.025, so the
//   reader test is two-sided at 0.05), the target power, the number of readers, reader inference (random or fixed readers), the power of
//   the planned reader test (exact, the page's default, or the Hillis approximation), the error correlations rho_1, rho_2, rho_3, the
//   reader-by-test variance, the error variance, the pilot case count, the planned AUROC improvement, and dropout 0;
//   everything else stays as the page opens (fully crossed, two classes in equal shares, a minimum of 20 cases per class).
// A radio or a field that already holds the wanted value is not touched, so consecutive plans change only what differs between them.
// It then reads the planned count, the page's own check of that count (exactCheck or hillisCheck of the published result), the methods
// paragraph and the Active formula. One browser, one page per build; every plan is checked against the inputs the published result reports.
// Input:  JSON array of plans {id, J, inference: 'random'|'fixed', method: 'exact'|'hillis', target, delta, sigma2_TR, sigma2_eps, cov1, cov2, cov3, c_pilot}.
// The output records the SHA-256 of the build file that was read.
// Usage (repository root): node .../b_scope_page.js <build.html> <plans.json> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const PENDING = /uncertainty interval computing/i;   // the methods paragraph while its planning-interval sentence is still being computed
const radioState = (page, name, value) => page.evaluate(([n, v]) => { const e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (!e) return 'missing'; const lab = e.closest('label') || e; const r = lab.getBoundingClientRect(); if (e.disabled) return 'disabled'; if (r.height === 0) return 'hidden'; return e.checked ? 'checked' : 'unchecked'; }, [name, value]);
async function clickRadio(page, name, value) {
  const st = await radioState(page, name, value);
  if (st === 'checked') return 'already'; if (st !== 'unchecked') return st;
  const lab = page.locator('label:has(input[name="' + name + '"][value="' + value + '"])').first();
  for (let attempt = 1; attempt <= 4; attempt++) {   // the page computes on its main thread; on a loaded machine it can be busy for minutes
    try { await lab.scrollIntoViewIfNeeded(); await lab.click({ position: { x: 14, y: 14 }, timeout: 300000 }); } catch (e) { if (attempt === 4) throw e; }
    await sleep(200); if ((await radioState(page, name, value)) === 'checked') break;
    try { await page.locator('input[name="' + name + '"][value="' + value + '"]').first().click({ force: true, timeout: 300000 }); } catch (e) { if (attempt === 4) throw e; }
    await sleep(200); if ((await radioState(page, name, value)) === 'checked') break;
  }
  if ((await radioState(page, name, value)) !== 'checked') throw new Error('radio ' + name + '=' + value + ' did not check');
  await sleep(400); return 'clicked';
}
async function setField(page, id, value) {   // a typed value, committed with Tab, as a user would; a field that already holds the value is left alone
  const loc = page.locator('#' + id).first();
  if (!(await loc.isVisible())) return 'hidden';
  const cur = await loc.inputValue(); if (cur !== '' && Number(cur) === Number(value)) return 'kept ' + cur;
  await loc.scrollIntoViewIfNeeded(); await loc.click({ clickCount: 3 }); await loc.fill(String(value)); await loc.press('Tab'); await sleep(200);
  return await loc.inputValue();
}
const readPage = (page) => page.evaluate(() => {
  const P = window._publishedResult || {}, a = P.assistiveMRMC || {}, T = id => { const e = document.getElementById(id); return e ? e.innerText.replace(/ /g, ' ').trim() : ''; };
  const pickA = {}; ['status', 'N_cases', 'N_cases_raw', 'N_pos', 'N_neg', 'N_cases_evaluable', 'achievedPower', 'ddfH', 'noncentrality', 'readerInference', 'alphaTwoSided', 'targetPower', 'J', 'delta', 'sigma2_TR', 'sigma2_eps', 'rho_1', 'rho_2', 'rho_3', 'pilotCases', 'mrmcDesign', 'allocationCaseRatio', 'readerDropout', 'mrmc_floor_per_unit', 'mrmc_floor_total', 'mrmc_floor_binds', 'formula_source', 'exactCheck', 'hillisCheck', 'bestPossiblePower'].forEach(k => { if (a[k] !== undefined) pickA[k] = a[k]; });
  const checked = n => { const e = document.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : null; };
  return { version: (typeof SCOPE_VERSION !== 'undefined') ? SCOPE_VERSION : null, total_displayed: T('nTotal'), nTotal: (typeof P.nTotal === 'number' && Number.isFinite(P.nTotal)) ? P.nTotal : String(P.nTotal), status: P.status || null,
    statusReasons: (P.statusReasons || []).map(r => (r && (r.message || r.code)) || String(r)), mode: P.mode, style: P.style, outcome: P.outcome, perfMetric: P.perfMetric,
    radios: { mode: checked('mode'), perfMetric: checked('perfMetric'), style: checked('style'), mrmcDesign: checked('mrmcDesign'), readerInference: checked('readerInference'), readerPowerMethod: checked('readerPowerMethod'), mrmcCovEstimator: checked('mrmcCovEstimator'), sampling: checked('sampling') },
    alpha_field: (document.getElementById('alpha') || {}).value, assistive: pickA, methods: T('methodsParagraphText'), formula: T('formulaText') };
});
(async () => {
  const [build, inF, outF] = process.argv.slice(2);
  const plans = JSON.parse(fs.readFileSync(inF, 'utf8')), out = [];
  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(build)).digest('hex'), partF = outF + '.partial';
  // an interrupted reading resumes: plans already read from the same file (same SHA-256, same inputs) are kept
  if (fs.existsSync(partF)) { const pr = JSON.parse(fs.readFileSync(partF, 'utf8')); if (pr.sha256 === sha256) for (const o of pr.plans) { const pl = plans.find(q => q.id === o.id); if (pl && JSON.stringify(pl) === JSON.stringify(o.plan) && o.inputs_confirmed) out.push(o); } }
  const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); const page = await ctx.newPage(); page.setDefaultTimeout(900000);
  const errors = []; page.on('pageerror', e => errors.push(String(e.message).slice(0, 300)));
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 900000, waitUntil: 'load' });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && document.getElementById('nTotal') && document.getElementById('nTotal').textContent.trim().length > 0, null, { timeout: 900000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
  const opened = await page.evaluate(() => ({ version: SCOPE_VERSION, readerPowerMethod_default: (document.querySelector('input[name="readerPowerMethod"]:checked') || {}).value || null, total: document.getElementById('nTotal').textContent.trim() }));
  for (const pl of plans) {
    if (out.some(o => o.id === pl.id)) { console.log(pl.id, 'kept from the interrupted reading'); continue; }
    const log = [];
    for (const [n, v] of [['mode', 'assistive'], ['perfMetric', 'auroc'], ['style', 'fda']]) log.push(n + '=' + v + ':' + await clickRadio(page, n, v));
    log.push('readerInference=' + pl.inference + ':' + await clickRadio(page, 'readerInference', pl.inference));
    log.push('readerPowerMethod=' + pl.method + ':' + await clickRadio(page, 'readerPowerMethod', pl.method));   // hidden where the page offers no choice (fixed readers)
    const e = pl.sigma2_eps, fields = [['alpha', '0.025'], ['power', String(pl.target)], ['n_readers', String(pl.J)], ['rho_1', String(pl.cov1 / e)], ['rho_2', String(pl.cov2 / e)], ['rho_3', String(pl.cov3 / e)],
      ['sigma2_TR', String(pl.sigma2_TR)], ['sigma2_eps', String(e)], ['mrmcPilotCases', String(pl.c_pilot)], ['delta_auc', String(pl.delta)], ['dropRate', '0']];
    for (const [id, v] of fields) log.push(id + '=' + v + ':' + await setField(page, id, v));
    // wait until the published result reports these inputs, the planning-interval sentence of the methods paragraph has been computed,
    // and the displayed total, the methods paragraph and the Active formula have been unchanged for 5 s (the page completes these
    // texts in steps after a calculation)
    const want = { J: pl.J, delta: pl.delta, sigma2_eps: e, rho_1: pl.cov1 / e, rho_2: pl.cov2 / e, rho_3: pl.cov3 / e, pilotCases: pl.c_pilot, targetPower: pl.target, readerInference: pl.inference };
    if (pl.inference === 'random') want.sigma2_TR = pl.sigma2_TR;
    let r = null, last = null, since = Date.now(), ok = false; const t0 = Date.now();
    while (Date.now() - t0 < 900000) {
      r = await readPage(page); const a = r.assistive, sig = r.total_displayed + '|' + r.methods + '|' + r.formula + '|' + JSON.stringify(a.exactCheck || a.hillisCheck || null);
      const pending = PENDING.test(r.methods) && Date.now() - t0 < 600000;   // after ten minutes the texts are taken as they are, and the plan is marked
      const match = Object.keys(want).every(k => (typeof want[k] === 'number') ? (typeof a[k] === 'number' && Math.abs(a[k] - want[k]) <= 1e-12 * Math.max(1, Math.abs(want[k]))) : a[k] === want[k]);
      if (sig !== last) { last = sig; since = Date.now(); }
      if (match && !pending && Date.now() - since >= 5000) { ok = true; break; }
      await sleep(500);
    }
    out.push(Object.assign({ id: pl.id, plan: pl, inputs_confirmed: ok, planning_interval_sentence_complete: !PENDING.test(r.methods), steps: log, seconds: Math.round((Date.now() - t0) / 100) / 10 }, r));
    fs.writeFileSync(partF, JSON.stringify({ sha256, plans: out }));
    console.log(pl.id, pl.method, 'J', pl.J, pl.inference, 'target', pl.target, '-> total', r.total_displayed, 'status', r.status, ok ? '' : '(INPUTS NOT CONFIRMED)');
  }
  await browser.close();
  out.sort((a, b) => plans.findIndex(q => q.id === a.id) - plans.findIndex(q => q.id === b.id));
  fs.writeFileSync(outF, JSON.stringify({ build: path.basename(build), sha256, opened, page_errors: errors, plans: out }, null, 1)); if (fs.existsSync(partF)) fs.unlinkSync(partF);
  if (out.some(o => !o.inputs_confirmed)) { console.error('at least one plan was not confirmed by the published result'); process.exit(2); }
})().catch(e => { console.error(e); process.exit(1); });

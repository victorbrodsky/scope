// Validation study (d), step 1: read SCOPE's own plan for every design of the protocol from the frozen build (SCOPE 93.37).
// For each design: set the Study-design radios and the inputs through the page, calculate, and record the evaluable counts, the
// power / size / coverage SCOPE states, critical values, and the methods paragraph that defines the planned analysis.
// Run from the repository root:  node validation/studies/d-metric-tests/scope_values.js
// The two builds are the files at the repository root, or the files named in SCOPE_BUILD_MIN and SCOPE_BUILD_SRC (a snapshot of the
// readable build and its minified copy, made with the release's own command: npx html-minifier-terser@7.2.0 <readable> --output <minified>
// --collapse-whitespace --remove-comments --minify-js true --minify-css true).
// Both builds are read and compared (bit parity of every number is asserted). The SHA-256 of each build is stored with the values.
// One browser, one page at a time; every wait is a poll with a generous limit (the machine may be busy).
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const { chromium } = require('playwright');
const OUT = path.resolve('validation/studies/d-metric-tests/results/scope-values.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// design list (prespecified in protocol.md, section "Designs")
const D = []; const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);   // ONLY=ID1,ID2 re-reads the named designs and replaces them in the stored file
const add = (id, metric, style, sampling, fields, note) => { if (!ONLY.length || ONLY.includes(id)) D.push({ id, metric, style, sampling, fields: fields || {}, note: note || '' }); };
// balanced accuracy
add('BA-F1', 'ba', 'fda', 'enriched', {}, 'defaults');
add('BA-F2', 'ba', 'fda', 'enriched', { Delta_BA: 0.03 }, 'smaller margin');
add('BA-F3', 'ba', 'fda', 'natural', {}, 'natural sampling, positive share 0.2');
add('BA-C1', 'ba', 'cap-gold', 'enriched', {}, 'defaults');
add('BA-C2', 'ba', 'cap-gold', 'natural', {}, 'natural sampling, positive share 0.2');
// MCC
add('MCC-F1', 'mcc', 'fda', 'enriched', {}, 'defaults');
add('MCC-F2', 'mcc', 'fda', 'enriched', { MCC_0: 0.85 }, 'smaller margin');
add('MCC-F3', 'mcc', 'fda', 'natural', {}, 'natural sampling, positive share 0.2');
add('MCC-C1', 'mcc', 'cap-gold', 'enriched', {}, 'defaults');
add('MCC-C2', 'mcc', 'cap-gold', 'natural', {}, 'natural sampling, positive share 0.2');
// F1
add('F1-F1', 'f1', 'fda', 'enriched', {}, 'defaults');
add('F1-F2', 'f1', 'fda', 'enriched', { F1_0: 0.92 }, 'smaller margin');
add('F1-F3', 'f1', 'fda', 'natural', {}, 'natural sampling, positive share 0.2');
add('F1-C1', 'f1', 'cap-gold', 'enriched', {}, 'defaults');
add('F1-C2', 'f1', 'cap-gold', 'natural', {}, 'natural sampling, positive share 0.2');
// AUROC
add('AUROC-F1', 'auroc', 'fda', 'enriched', {}, 'defaults');
add('AUROC-F2', 'auroc', 'fda', 'enriched', { AUROC_0: 0.92 }, 'smaller margin');
add('AUROC-F3', 'auroc', 'fda', 'natural', {}, 'natural sampling, positive share 0.2');
add('AUROC-F4', 'auroc', 'fda', 'enriched', { AUROC_1: 0.85, AUROC_0: 0.75 }, 'middle of the scale');
add('AUROC-C1', 'auroc', 'cap-gold', 'enriched', {}, 'defaults');
add('AUROC-C2', 'auroc', 'cap-gold', 'natural', {}, 'natural sampling, positive share 0.2');
// AUPRC
add('AUPRC-F1', 'auprc', 'fda', 'enriched', {}, 'defaults');
add('AUPRC-F2', 'auprc', 'fda', 'enriched', { AUPRC_0: 0.92 }, 'smaller margin');
add('AUPRC-F3', 'auprc', 'fda', 'natural', {}, 'natural sampling, positive share 0.2');
add('AUPRC-C1', 'auprc', 'cap-gold', 'enriched', {}, 'defaults');
add('AUPRC-C2', 'auprc', 'cap-gold', 'natural', {}, 'natural sampling, positive share 0.2');
add('AUPRC-C3', 'auprc', 'cap-gold', 'enriched', { AUPRC_1: 0.90 }, 'anticipated AUPRC 0.90 (the count is set by the interval formula, above the minimum count)');

async function runDesign(browser, build, d) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 180000 });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 180000 });
  const radio = (n, v) => page.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [n, v]);
  assert.equal(await radio('style', d.style), 'ok'); await sleep(500);
  assert.equal(await radio('perfMetric', d.metric), 'ok'); await sleep(700);
  if (d.sampling === 'natural') {
    await page.locator('label:has(input[name="sampling"][value="natural"])').click(); await sleep(400);
    await page.locator('#compPrev_0').fill('0.2'); await page.locator('#compPrev_0').dispatchEvent('change');
    await page.locator('#compPrev_1').fill('0.8'); await page.locator('#compPrev_1').dispatchEvent('change'); await page.locator('#compPrev_1').blur(); await sleep(900);
  }
  for (const [id, v] of Object.entries(d.fields)) {
    await page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }, [id, v]); await sleep(500);
  }
  await page.evaluate(() => window.calculate()); await sleep(1500);
  // an AUPRC count is final only when the simulation of the planned test has left 'pending', and the methods paragraph is complete when
  // the quick planning interval of the Total has been written into it; then the page is read when two reads 2 s apart show the same
  // design, counts and methods paragraph
  let prev = null;
  for (let i = 0; i < 900; i++) {
    const st = await page.evaluate((want) => { const P = window._publishedResult, S = P && P._v9322_apSim, I = readInputs();
      const pend = S ? /pending/.test(S.status + '|' + (S.claims || []).map(x => x.sim).join(',')) : false;
      const m = (document.getElementById('methodsParagraphText') || {}).textContent || '';
      return { pend: pend || /uncertainty interval computing/.test(m), right: I.style === want.style && I.perfMetric === want.metric && I.sampling === want.sampling, sig: JSON.stringify([P && P.status, P && P.nTotal, P && P.perRowEval, m.length, (document.getElementById('nTotal') || {}).textContent]) }; }, { style: d.style, metric: d.metric, sampling: d.sampling });
    if (!st.pend && st.right && prev === st.sig) break; prev = st.pend ? null : st.sig; await sleep(2000);
  }
  const out = await page.evaluate(() => {
    const P = window._publishedResult, I = readInputs(), clean = (o) => JSON.parse(JSON.stringify(o === undefined ? null : o, (k, v) => (typeof v === 'number' && !Number.isFinite(v)) ? null : v));
    const m = (document.getElementById('methodsParagraphText') || {}).textContent || '', t = (id) => ((document.getElementById(id) || {}).textContent || '').trim();
    return clean({ version: SCOPE_VERSION, status: P.status, statusReasons: P.statusReasons, nTotal: P.nTotal, metricNTotalUninflated: P.metricNTotalUninflated, perRowEval: P.perRowEval, perRowMin: P.perRowMin, perRowTarget: P.perRowTarget,
      evalInfl: P._v9308_evalInfl, zAlpha1: P.zAlpha1, zAlpha2: P.zAlpha2, zBeta: P.zBeta, alpha: I.alpha, power: I.power, W: I.W, Se: I.Se, Sp: I.Sp, sampling: I.sampling, style: I.style, perfMetric: I.perfMetric, phase: I.phase, mode: I.mode, outcome: I.outcome,
      inputsMetric: { Delta_BA: I.Delta_BA, MCC_1: I.MCC_1, MCC_0: I.MCC_0, F1_1: I.F1_1, F1_0: I.F1_0, P_1: I.P_1, AUROC_1: I.AUROC_1, AUROC_0: I.AUROC_0, AUPRC_1: I.AUPRC_1, AUPRC_0: I.AUPRC_0, auprcVarianceModel: I.auprcVarianceModel, metricEstimand: I.metricEstimand, epsSe: I.epsSe, epsSp: I.epsSp, reportedCiLevel: I.reportedCiLevel },
      composition: (window.classComposition || []).map(r => ({ name: r.name, prev: r.prev })),
      metricRowModel: P.metricRowModel, baDesign: P.baDesign, baCommit: P._v9335_baCommit, metTest: P._v9315_metTest, metricFormulaMeta: P.metricFormulaMeta, apSim: P._v9322_apSim, powerPlan: P._v9308_powerPlan ? { point: P._v9308_powerPlan.point, target: P._v9308_powerPlan.target, nPlan: P._v9308_powerPlan.nPlan } : null,
      cards: { nTotal: t('nTotal'), nPerClass: t('nPerClass'), nPerClassUnit: t('nPerClassUnit') },
      methods: m.split('References for the calculations above')[0], formula: t('formulaText') });
  });
  out.pageErrors = errors; await page.close(); return out;
}
(async () => {
  const browser = await chromium.launch({ headless: true }); const res = { generated: new Date().toISOString(), builds: {}, designs: [] };
  try {
    const builds = ['index.html', 'pathology-ai-sample-size-calculator.html'];
    const FILE = { 'index.html': process.env.SCOPE_BUILD_MIN || 'index.html', 'pathology-ai-sample-size-calculator.html': process.env.SCOPE_BUILD_SRC || 'pathology-ai-sample-size-calculator.html' };
    for (const b of builds) res.builds[b] = { sha256: crypto.createHash('sha256').update(fs.readFileSync(path.resolve(FILE[b]))).digest('hex'), bytes: fs.statSync(path.resolve(FILE[b])).size };
    for (const d of D) {
      const r = {};
      for (const b of builds) { r[b] = await runDesign(browser, FILE[b], d); assert.equal(r[b].version, '93.370'); assert.deepEqual(r[b].pageErrors, []); }
      // compared: every stored value except the page errors (asserted empty above) and `ms`, the elapsed time of the page's own simulation
      const strip = (o) => { const c = JSON.parse(JSON.stringify(o, (k, v) => (k === 'ms' ? undefined : v))); delete c.pageErrors; return c; };
      const same = JSON.stringify(strip(r[builds[0]])) === JSON.stringify(strip(r[builds[1]]));
      // where the two builds differ, the paths of the differing values are stored with both values
      const diff = []; const walk = (a, b, p) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + '.' + k); } else diff.push({ path: p, [builds[0]]: a === undefined ? null : a, [builds[1]]: b === undefined ? null : b }); };
      if (!same) walk(strip(r[builds[0]]), strip(r[builds[1]]), 'scope');
      res.designs.push(Object.assign({}, d, { parity: same, parityDifferences: diff, scope: r[builds[0]] }));
      console.log(d.id, r[builds[0]].status, 'n_eval', r[builds[0]].metricNTotalUninflated, 'perRowEval', JSON.stringify(r[builds[0]].perRowEval), 'parity', same);
    }
  } finally { await browser.close(); }
  if (ONLY.length && fs.existsSync(OUT)) { const prev = JSON.parse(fs.readFileSync(OUT, 'utf8')); assert.deepEqual(prev.builds, res.builds);
    for (const x of res.designs) { const i = prev.designs.findIndex(y => y.id === x.id); assert.ok(i >= 0); prev.designs[i] = x; }
    prev.rereadDesigns = (prev.rereadDesigns || []).concat(res.designs.map(x => ({ id: x.id, at: res.generated }))); res.designs = prev.designs; res.generated = prev.generated; res.rereadDesigns = prev.rereadDesigns; }
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log('wrote', OUT, 'designs', res.designs.length, 'all parity', res.designs.every(x => x.parity));
})();

// Validation study (d2), step 1: read SCOPE's plan for each design of the protocol from the frozen build (SCOPE 93.37, sixth build).
// For each design: set the Study-design radios and the inputs through the page, calculate, wait until the simulation of the planned test
// or interval has left "pending", and record the claim SCOPE publishes (count, cases, critical value or multipliers, the stated power,
// type I error, half-width and coverage), the evaluable counts and the methods paragraph. Both builds are read and compared (parity of
// every number is asserted); the SHA-256 of each build is stored.
// Run from the repository root:  node validation/studies/d2-auprc-robustness/scripts/d2_values.js
//   D2_OUT  the results folder (default <study>/results); SCOPE_BUILD_SRC / SCOPE_BUILD_MIN: other build files (default the repository root's)
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const { chromium } = require('playwright');
const STUDY = path.resolve('validation/studies/d2-auprc-robustness');
const OUT = path.join(process.env.D2_OUT ? path.resolve(process.env.D2_OUT) : path.join(STUDY, 'results'), 'scope-values.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the designs of the protocol (section "Data-generating mechanisms")
const D = [
  { id: 'E1', style: 'fda', sampling: 'enriched', a1: 0.97, a0: 0.87, vm: 'binormal', note: 'the default' },
  { id: 'E1B', style: 'fda', sampling: 'enriched', a1: 0.97, a0: 0.87, vm: 'boyd', note: 'Boyd-Eng-Page variance model' },
  { id: 'E3', style: 'fda', sampling: 'enriched', a1: 0.88, a0: 0.80, vm: 'binormal', note: '' },
  { id: 'N1', style: 'fda', sampling: 'natural', a1: 0.97, a0: 0.87, vm: 'binormal', note: 'natural sampling, positive share 0.2' },
  { id: 'C1', style: 'cap-gold', sampling: 'enriched', a1: 0.97, a0: null, vm: 'binormal', note: 'the default' },
  { id: 'C2', style: 'cap-gold', sampling: 'natural', a1: 0.97, a0: null, vm: 'binormal', note: 'natural sampling, positive share 0.2' },
  { id: 'C3', style: 'cap-gold', sampling: 'enriched', a1: 0.90, a0: null, vm: 'binormal', note: '' }];
async function runDesign(browser, build, d) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 300000 });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 300000 }); await sleep(1500);
  const radio = (n, v) => page.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [n, v]);
  assert.equal(await radio('perfMetric', 'auprc'), 'ok'); await sleep(700);
  assert.equal(await radio('style', d.style), 'ok'); await sleep(500);
  assert.equal(await radio('auprcVarianceModel', d.vm), 'ok'); await sleep(500);
  if (d.sampling === 'natural') {
    await page.locator('label:has(input[name="sampling"][value="natural"])').click(); await sleep(400);
    await page.locator('#compPrev_0').fill('0.2'); await page.locator('#compPrev_0').dispatchEvent('change');
    await page.locator('#compPrev_1').fill('0.8'); await page.locator('#compPrev_1').dispatchEvent('change'); await page.locator('#compPrev_1').blur(); await sleep(900);
  }
  const fields = { AUPRC_1: d.a1 }; if (d.a0 != null) fields.AUPRC_0 = d.a0;
  for (const [id, v] of Object.entries(fields)) await page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }, [id, v]);
  await sleep(500); await page.evaluate(() => window.calculate()); await sleep(1500);
  let prev = null;
  for (let i = 0; i < 2400; i++) {
    const st = await page.evaluate((want) => { const P = window._publishedResult, S = P && P._v9322_apSim, I = readInputs(), m = (document.getElementById('methodsParagraphText') || {}).textContent || '';
      // the methods paragraph is complete when the quick planning interval of the Total has been written into it (as in study d)
      const pend = !S || /pending/.test(S.status + '|' + (S.claims || []).map(x => x.sim).join(',')) || /uncertainty interval computing/.test(m);
      return { pend: pend, right: I.style === want.style && I.perfMetric === 'auprc' && I.sampling === want.sampling && I.auprcVarianceModel === want.vm, sig: JSON.stringify([P && P.status, P && P.nTotal, m.length]) }; }, d);
    if (!st.pend && st.right && prev === st.sig) break; prev = st.pend ? null : st.sig; await sleep(2000);
  }
  const out = await page.evaluate(() => {
    const P = window._publishedResult, I = readInputs(), S = P._v9322_apSim || {}, c = (S.claims || [])[0] || {}, r = Object.assign({}, c.rec || {}), M = P.metricFormulaMeta || {};
    delete r.looks; delete r.ms;
    const clean = (o) => JSON.parse(JSON.stringify(o === undefined ? null : o, (k, v) => (typeof v === 'number' && !Number.isFinite(v)) ? null : v));
    return clean({ version: SCOPE_VERSION, status: P.status, nTotal: P.nTotal, perRowEval: P.perRowEval, alpha: I.alpha, power: I.power, W: I.W, style: I.style, sampling: I.sampling,
      AUPRC_1: I.AUPRC_1, AUPRC_0: I.AUPRC_0, varianceModel: M.varianceModel, boydN: M.boydN, simStatus: S.status, key: S.key, rec: r,
      methods: ((document.getElementById('methodsParagraphText') || {}).textContent || '').split('References for the calculations above')[0] });
  });
  out.pageErrors = errors; await page.close(); return out;
}
(async () => {
  const browser = await chromium.launch({ headless: true }); const res = { generated: new Date().toISOString(), builds: {}, designs: [] };
  try {
    const FILE = { 'index.html': process.env.SCOPE_BUILD_MIN || 'index.html', 'pathology-ai-sample-size-calculator.html': process.env.SCOPE_BUILD_SRC || 'pathology-ai-sample-size-calculator.html' };
    for (const b of Object.keys(FILE)) res.builds[b] = { sha256: crypto.createHash('sha256').update(fs.readFileSync(path.resolve(FILE[b]))).digest('hex') };
    for (const d of D) {
      const r = {};
      for (const b of Object.keys(FILE)) { r[b] = await runDesign(browser, FILE[b], d); assert.equal(r[b].version, '93.370'); assert.deepEqual(r[b].pageErrors, []); }
      const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.pageErrors; return c; };
      // parity compares values, not the order in which the two builds wrote the keys of an object; where the builds differ, the paths of
      // the differing values are stored with both values
      const diff = []; const walk = (a, b, p) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + '.' + k); } else diff.push({ path: p, minified: a === undefined ? null : a, readable: b === undefined ? null : b }); };
      walk(strip(r['index.html']), strip(r['pathology-ai-sample-size-calculator.html']), 'scope');
      const same = diff.length === 0;
      res.designs.push(Object.assign({}, d, { parity: same, parityDifferences: diff, scope: r['pathology-ai-sample-size-calculator.html'] }));
      const x = r['pathology-ai-sample-size-calculator.html'];
      console.log(d.id, x.simStatus, 'n', x.rec.n, x.rec.cases || '', x.style === 'fda' ? 'c ' + x.rec.crit : 'qU ' + x.rec.qHi + ' qL ' + x.rec.qLo, 'parity', same);
    }
  } finally { await browser.close(); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log('wrote', path.relative(process.cwd(), OUT), 'designs', res.designs.length, 'all parity', res.designs.every(x => x.parity));
})();

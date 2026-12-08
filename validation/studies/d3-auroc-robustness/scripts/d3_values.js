// Validation study (d3), step 1: read SCOPE's AUROC plans for each design of the protocol from the frozen build (SCOPE 93.37, sixth build).
// For each design: set the Study-design radios and the inputs through the page, calculate, wait until the simulation of the planned
// interval has left "pending" (CAP style), and record what SCOPE publishes: the evaluable counts, the total, and for a CAP-style design the
// claim of the planned interval (count, cases, the multipliers q_U and q_L, the half-width at the anticipated AUROC). Both builds are read and
// compared (parity of every value); the SHA-256 of each build is stored.
// Run from the repository root:  node validation/studies/d3-auroc-robustness/scripts/d3_values.js
//   D3_OUT  the results folder (default <study>/results); SCOPE_BUILD_SRC / SCOPE_BUILD_MIN: other build files (default the repository root's)
//   D3_ONLY a comma-separated list of design ids (a development check of the reader; the registered run reads every design)
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const { chromium } = require('playwright');
const STUDY = path.resolve('validation/studies/d3-auroc-robustness');
const OUT = path.join(process.env.D3_OUT ? path.resolve(process.env.D3_OUT) : path.join(STUDY, 'results'), 'scope-values.json');
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the designs of the protocol (section "Data-generating mechanisms")
const D = [
  { id: 'K1', style: 'cap-gold', sampling: 'enriched', a1: 0.97, W: 0.05, note: 'the default' },
  { id: 'K2', style: 'cap-gold', sampling: 'natural', share: 0.2, a1: 0.97, W: 0.05, note: 'natural sampling, positive share 0.2' },
  { id: 'K3', style: 'cap-gold', sampling: 'enriched', a1: 0.90, W: 0.05, note: '' },
  { id: 'K4', style: 'cap-gold', sampling: 'enriched', a1: 0.80, W: 0.05, note: '' },
  { id: 'K5', style: 'cap-gold', sampling: 'enriched', a1: 0.97, W: 0.03, note: 'a narrower interval' },
  { id: 'K6', style: 'cap-gold', sampling: 'natural', share: 0.1, a1: 0.90, W: 0.05, note: 'natural sampling, positive share 0.1' },
  { id: 'F1', style: 'fda', sampling: 'enriched', a1: 0.97, a0: 0.87, note: 'the default' },
  { id: 'F2', style: 'fda', sampling: 'enriched', a1: 0.97, a0: 0.92, note: 'a smaller margin' },
  { id: 'F3', style: 'fda', sampling: 'natural', share: 0.2, a1: 0.97, a0: 0.87, note: 'natural sampling, positive share 0.2' },
  { id: 'F4', style: 'fda', sampling: 'enriched', a1: 0.85, a0: 0.75, note: 'the middle of the scale' }];
async function runDesign(browser, build, d) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 300000 });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 300000 }); await sleep(1500);
  const radio = (n, v) => page.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [n, v]);
  assert.equal(await radio('style', d.style), 'ok'); await sleep(500);
  assert.equal(await radio('perfMetric', 'auroc'), 'ok'); await sleep(700);
  if (d.sampling === 'natural') {
    await page.locator('label:has(input[name="sampling"][value="natural"])').click(); await sleep(400);
    await page.locator('#compPrev_0').fill(String(d.share)); await page.locator('#compPrev_0').dispatchEvent('change');
    await page.locator('#compPrev_1').fill(String(+(1 - d.share).toFixed(4))); await page.locator('#compPrev_1').dispatchEvent('change'); await page.locator('#compPrev_1').blur(); await sleep(900);
  }
  const fields = { AUROC_1: d.a1 }; if (d.a0 != null) fields.AUROC_0 = d.a0; if (d.W != null) fields.W = d.W;
  for (const [id, v] of Object.entries(fields)) await page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }, [id, v]);
  await sleep(500); await page.evaluate(() => window.calculate()); await sleep(1500);
  let prev = null;
  for (let i = 0; i < 2400; i++) {
    const st = await page.evaluate((want) => { const P = window._publishedResult, S = P && P._v9322_apSim, I = readInputs(), m = (document.getElementById('methodsParagraphText') || {}).textContent || '';
      const pend = (S ? /pending/.test(S.status + '|' + (S.claims || []).map(x => x.sim).join(',')) : false) || /uncertainty interval computing/.test(m);
      return { pend: pend, right: I.style === want.style && I.perfMetric === 'auroc' && I.sampling === want.sampling, sig: JSON.stringify([P && P.status, P && P.nTotal, m.length]) }; }, d);
    if (!st.pend && st.right && prev === st.sig) break; prev = st.pend ? null : st.sig; await sleep(2000);
  }
  const out = await page.evaluate((want) => {
    const P = window._publishedResult, I = readInputs(), S = P._v9322_apSim || {}, c = (S.claims || [])[0] || {}, r = Object.assign({}, c.rec || {});
    delete r.looks; delete r.ms; delete r.qTable;
    const clean = (o) => JSON.parse(JSON.stringify(o === undefined ? null : o, (k, v) => (typeof v === 'number' && !Number.isFinite(v)) ? null : v));
    return clean({ version: SCOPE_VERSION, status: P.status, nTotal: P.nTotal, perRowEval: P.perRowEval, alpha: I.alpha, power: I.power, W: I.W, style: I.style, sampling: I.sampling,
      AUROC_1: I.AUROC_1, AUROC_0: I.AUROC_0, simStatus: (want.style === 'fda') ? null : S.status, key: (want.style === 'fda') ? null : S.key, rec: (want.style === 'fda') ? null : r,
      methods: ((document.getElementById('methodsParagraphText') || {}).textContent || '').split('References for the calculations above')[0] });
  }, d);
  if (d.style !== 'fda') assert.ok(out.simStatus === 'ok' && out.rec && out.rec.status === 'ok' && out.rec.metric === 'auroc', d.id + ': the planned AUROC interval was not simulated (' + out.simStatus + ')');
  out.pageErrors = errors; await page.close(); return out;
}
(async () => {
  const browser = await chromium.launch({ headless: true }); const res = { generated: new Date().toISOString(), builds: {}, designs: [] };
  try {
    const FILE = { 'index.html': process.env.SCOPE_BUILD_MIN || 'index.html', 'pathology-ai-sample-size-calculator.html': process.env.SCOPE_BUILD_SRC || 'pathology-ai-sample-size-calculator.html' };
    for (const b of Object.keys(FILE)) res.builds[b] = { sha256: crypto.createHash('sha256').update(fs.readFileSync(path.resolve(FILE[b]))).digest('hex') };
    const ONLY = (process.env.D3_ONLY || '').split(',').filter(Boolean);
    for (const d of D.filter(x => !ONLY.length || ONLY.includes(x.id))) {
      const r = {};
      for (const b of Object.keys(FILE)) { r[b] = await runDesign(browser, FILE[b], d); assert.equal(r[b].version, '93.370'); assert.deepEqual(r[b].pageErrors, []); }
      const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.pageErrors; return c; };
      // parity compares values, not the order of the keys; where the builds differ, the paths of the differing values are stored with both values
      const diff = []; const walk = (a, b, p) => { if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p + '.' + k); } else diff.push({ path: p, minified: a === undefined ? null : a, readable: b === undefined ? null : b }); };
      walk(strip(r['index.html']), strip(r['pathology-ai-sample-size-calculator.html']), 'scope');
      res.designs.push(Object.assign({}, d, { parity: diff.length === 0, parityDifferences: diff, scope: r['pathology-ai-sample-size-calculator.html'] }));
      const x = r['pathology-ai-sample-size-calculator.html'];
      console.log(d.id, x.status, 'perRowEval', JSON.stringify(x.perRowEval), x.rec ? ('n ' + x.rec.n + ' cases ' + (x.rec.cases || '') + ' qU ' + x.rec.qHi + ' qL ' + x.rec.qLo) : '', 'parity', diff.length === 0);
    }
  } finally { await browser.close(); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log('wrote', path.relative(process.cwd(), OUT), 'designs', res.designs.length, 'all parity', res.designs.every(x => x.parity));
})();

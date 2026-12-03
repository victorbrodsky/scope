// Validation study (d): the interval SCOPE's glossary calculator returns for a CAP-style AUPRC study (the logit interval with the binormal
// variance at the estimate), read from the frozen build for a list of inputs, so that the independent R implementation of the same
// interval (lib_metrics.R, ap_logit_interval) can be checked against it. Also reads the variance per positive case the page computes.
// Run from the repository root:  node validation/studies/d-metric-tests/scope_ap_interval.js
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium } = require('playwright');
const OUT = path.resolve('validation/studies/d-metric-tests/results/scope-ap-interval.json');
// estimate, positives, negatives, prevalence (0 = the study's own share), level
const POINTS = [[0.97, 30, 30, 0, 0.95], [0.95, 30, 30, 0, 0.95], [0.99, 30, 30, 0, 0.95], [0.90, 30, 30, 0, 0.95], [0.90, 90, 90, 0, 0.95], [0.85, 90, 90, 0, 0.95], [0.94, 90, 90, 0, 0.95],
  [0.97, 30, 120, 0.2, 0.95], [0.93, 25, 125, 0.2, 0.95], [0.99, 36, 114, 0.2, 0.95], [0.80, 40, 110, 0.2, 0.95], [0.97, 28, 28, 0, 0.95], [0.60, 50, 50, 0, 0.95], [0.999, 30, 30, 0, 0.95]];
(async () => {
  const browser = await chromium.launch({ headless: true }); const res = { generated: new Date().toISOString(), builds: {} };
  try {
    const FILE = { 'index.html': process.env.SCOPE_BUILD_MIN || 'index.html', 'pathology-ai-sample-size-calculator.html': process.env.SCOPE_BUILD_SRC || 'pathology-ai-sample-size-calculator.html' };
    for (const b of ['index.html', 'pathology-ai-sample-size-calculator.html']) {
      const page = await browser.newPage(); await page.route(/^https?:/, r => r.abort());
      await page.goto('file://' + path.resolve(FILE[b]) + '?liveci=0', { timeout: 300000 });
      await page.waitForFunction(() => typeof _v9335_apLogitInterval === 'function' && typeof SCOPE_VERSION === 'string', null, { timeout: 300000 });
      res.builds[b] = await page.evaluate((P) => ({ version: SCOPE_VERSION, points: P.map(([a, np, nn, pi, lv]) => { const r = _v9335_apLogitInterval(a, np, nn, pi, lv); return { a, nPos: np, nNeg: nn, prevalence: pi, level: lv, lo: r && r.lo, hi: r && r.hi, hw: r && r.hw, V: r && r.V, piUsed: r && r.pi }; }),
        undefinedAt: [[1, 30, 30, 0, 0.95], [0.5, 30, 30, 0, 0.95], [0.2, 30, 120, 0.2, 0.95]].map(([a, np, nn, pi, lv]) => _v9335_apLogitInterval(a, np, nn, pi, lv) === null) }), POINTS);
      assert.equal(res.builds[b].version, '93.360'); await page.close();
      res.sha256 = res.sha256 || {}; res.sha256[b] = require('crypto').createHash('sha256').update(fs.readFileSync(path.resolve(FILE[b]))).digest('hex');
    }
  } finally { await browser.close(); }
  const k = Object.keys(res.builds); res.parity = JSON.stringify(res.builds[k[0]]) === JSON.stringify(res.builds[k[1]]);
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log('wrote', OUT, 'parity', res.parity);
})();

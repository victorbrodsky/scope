// #653: SCOPE 93.37 values for the comparisons of protocol.md, computed with the page's own functions in Chromium on the readable and on
// the compressed build (?liveci=0, network blocked); the two builds must return identical values (asserted).
//   Section 1 (iMRMC): the Hillis approximation (lambda, ddf, power) and the default exact power at the 24 designs, the case counts for
//     3 to 10 readers, and the covariance condition, all at the iMRMC components of the Van Dyke data (results/imrmc-components-for-scope.json).
//   Section 2 (pROC): computeAUROC_FDA against the floor 0.5 on the 20-design grid.
//   Section 3 (documentation examples): the t-test, t-interval and exact binomial functions at the printed designs.
// Run from the repository root:  node validation/scripts/browser653.js   (#715: the package's own folder)
// Playwright is taken from validation/node_modules, or from the folder named in SCOPE_PLAYWRIGHT. Writes results/scope653.json.
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const D = path.resolve('validation');
const pwDir = process.env.SCOPE_PLAYWRIGHT || 'playwright';
const { chromium } = require(pwDir);
const comp = JSON.parse(fs.readFileSync(path.join(D, 'results/imrmc-components-for-scope.json'), 'utf8'));
const T = 180000;
(async () => { const browser = await chromium.launch({ headless: true }); const all = {}; try {
  for (const build of ['pathology-ai-sample-size-calculator.html', 'index.html']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https?:/, r => r.abort());
    await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: T });
    await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && document.getElementById('nTotal').textContent.trim(), null, { timeout: T });
    const out = await page.evaluate((comp) => {
      const clone = x => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'number' && !Number.isFinite(v)) ? String(v) : v));
      const r = { version: typeof SCOPE_VERSION === 'undefined' ? null : SCOPE_VERSION, z975: normInv(0.975) };
      // ---- Section 1: iMRMC ----
      const base = { sigma2_TR: comp.sigma2_TR, sigma2_eps: comp.sigma2_eps, rho_1: comp.Cov1 / comp.sigma2_eps, rho_2: comp.Cov2 / comp.sigma2_eps, rho_3: comp.Cov3 / comp.sigma2_eps,
        alpha2: 0.05, delta: 0.05, power: 0.8, inference: 'random', nested: false, caseNested: null, G: 1 };
      r.imrmcInputs = base;
      r.imrmc = comp.designs.map(d => { const p = Object.assign({}, base, { J: d.J });
        const h = _v9276_orHillisAtN(Object.assign({}, p, { powerMethod: 'hillis' }), comp.c, d.N), e = _v9276_orHillisAtN(Object.assign({}, p, { powerMethod: 'exact' }), comp.c, d.N);
        return { J: d.J, N: d.N, N0: d.N0, N1: d.N1, hillis: { status: h.status, lambda: h.lambda, ddf: h.ddf, Var: h.Var, q: h.q, power: h.power }, exact: { status: e.status, power: e.power, powerMethod: e.powerMethod || null, sizeExact: e.sizeExact == null ? null : e.sizeExact } }; });
      r.imrmcCounts = []; r.imrmcPsd = [];
      for (let J = 3; J <= 10; J++) { const p = Object.assign({}, base, { J });
        const h = _v9276_orHillisSolveN(Object.assign({}, p, { powerMethod: 'hillis' }), comp.c, {}), e = _v9276_orHillisSolveN(Object.assign({}, p, { powerMethod: 'exact' }), comp.c, {});
        r.imrmcCounts.push({ J, hillis: { status: h.status, N: h.status === 'ok' ? h.N_cases : null, achievedPower: h.achievedPower == null ? null : h.achievedPower, best: h.bestPossiblePower == null ? null : h.bestPossiblePower },
          exact: { status: e.status, N: e.status === 'ok' ? e.N_cases : null, achievedPower: e.achievedPower == null ? null : e.achievedPower, best: e.bestPossiblePower == null ? null : e.bestPossiblePower } });
        const m = _v9336_orPsdJ(p); r.imrmcPsd.push({ J, value: m ? m.ev : null, rho3Max: m ? m.max : null }); }
      // ---- Section 2: pROC grid ----
      r.auroc = [];
      for (const [sampling, pPos, kappa] of [['enriched', 0.5, 1], ['natural', 0.2, 4]]) for (const power of [0.8, 0.9]) for (const A of [0.6, 0.7, 0.8, 0.9, 0.95]) {
        const zA = normInv(0.975), zB = normInv(power), o = computeAUROC_FDA(A, 0.5, pPos, zA + zB, sampling, 1, 0, zB);
        r.auroc.push({ A, A0: 0.5, power, sampling, pPos, kappa, nTotal: o.nTotal, nPos: o.nPos, nNeg: o.nNeg, sigma2_null: o.sigma2_null, sigma2_auroc: o.sigma2_auroc, alpha_share: o.alpha_share, twoVariance: o.twoVariance }); }
      // ---- Section 3: documentation examples ----
      const z = normInv(0.975), zb = normInv(0.8);
      r.docs = {
        stataOnemean: { N: _v9324_tDetectN(z, zb, 40, 25), powerAt30: _v9324_tDetectPower(z, 40, 25, 30), detectableAt30: _v9324_tDetectable(z, 40, 30, 0.8) },
        stataOneprop: clone(_v9276_binomOC(30, 0.5, 0.7, 0.05, 'exact')),
        passOneprop: clone(_v9276_binomOC(12, 0.5, 0.833, 0.05, 'exact')),
        passCiMean: [], sasGs: [], sasEx: [] };
      for (const D of [5, 6, 7, 8, 9]) for (const level of [0.95, 0.99]) { const zz = normInv(1 - (1 - level) / 2), N = _v9323_tHalfWidthN(zz, 28, D); r.docs.passCiMean.push({ level, D, N, actual: _v9323_tHalfWidth(zz, 28, N) }); }
      for (const [m, s] of [[8, 40], [5, 30], [5, 50], [10, 30], [10, 50]]) r.docs.sasGs.push({ mean: m, sd: s, n: 150, power: _v9324_tDetectPower(z, s, m, 150) });
      for (let N = 110; N <= 140; N++) { const o = _v9276_binomOC(N, 0.7, 0.8, 0.05, 'exact'); r.docs.sasEx.push({ N, c: o.c, lowerCritVal: N - o.c, alpha: o.size, power: o.power }); }
      return clone(r);
    }, comp);
    assert.equal(out.version, '93.370', 'the build is not SCOPE 93.37');
    out.sha256 = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(build))).digest('hex');
    assert.deepEqual(errors, []); out.errors = errors; all[build] = out; await page.close();
    console.log(build, out.sha256.slice(0, 12), 'iMRMC designs', out.imrmc.length, 'counts', out.imrmcCounts.map(x => x.J + ':' + x.hillis.N + '/' + x.exact.N).join(' '), 'auroc', out.auroc.length);
  }
  const k = Object.keys(all), KEYS = ['z975', 'imrmcInputs', 'imrmc', 'imrmcCounts', 'imrmcPsd', 'auroc', 'docs'];
  for (const key of KEYS) assert.deepEqual(all[k[0]][key], all[k[1]][key], 'the two builds differ on ' + key);
  fs.writeFileSync(path.join(D, 'results/scope653.json'), JSON.stringify(all, null, 1));
  console.log('PASS: the readable and the compressed build return identical values on all ' + KEYS.length + ' families');
} finally { await browser.close(); } })().catch(e => { console.error(e); process.exitCode = 1; });

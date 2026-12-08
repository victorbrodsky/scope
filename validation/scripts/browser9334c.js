// SCOPE 93.37: data for display items of the supplement, computed with SCOPE's own functions in Chromium on the readable and on the
// compressed build; bit parity of the two builds is asserted.
// (1) reader-design curves at the Van Dyke components (Hillis & Schartz 2018 Figure 9 inputs), J = 3..30: random readers (M1), fixed readers
//     (M2) and fixed cases (M3), each for the fully crossed, case-nested-within-reader and case-nested-within-test designs (Hillis 2014 §5.3-5.4),
//     plus M3 with the reader-nested design; for random readers N is the page default (the exact power of the planned analysis, at every
//     number of readers) and N_hillis the Hillis approximation; (1b) the exact power and the model-based false-positive rate of the planned
//     analysis at the Hillis count and at the default count, 2 to 12 readers; (2) Archer et al. 2021: the four criteria across the anticipated R² at the SCOPE defaults, and the
//     paper's worked examples; (3) part-level charts for 25 objects per part (13 per class): the in-control ARL from SCOPE's Markov chains against
//     a seeded simulation of 20,000 in-control runs, for CUSUM, EWMA and the e-detector at three within-part correlations.
// Run from the repository root: node validation/scripts/browser9334c.js
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium } = require('playwright');
const dir = path.resolve('validation');
(async () => { const browser = await chromium.launch({ headless: true }); const all = {}; try {
  const builds = process.argv.slice(2).length ? process.argv.slice(2) : ['pathology-ai-sample-size-calculator.html', 'index.html'];
  for (const build of builds) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https?:/, r => r.abort());
    await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 180000 }); await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && document.getElementById('nTotal').textContent.trim(), null, { timeout: 180000 });
    const out = await page.evaluate(() => {
      const r = { version: SCOPE_VERSION };
      const HA = { sigma2_TR: 0.00020040, sigma2_eps: 0.00080229, rho_1: 0.00034661 / 0.00080229, rho_2: 0.00034407 / 0.00080229, rho_3: 0.00023903 / 0.00080229, alpha2: 0.05, delta: 0.05, power: 0.8, sigma2_R: 0.001535 };
      r.readers = [];
      for (let J = 3; J <= 30; J++) {
        for (const inf of ['random', 'fixed', 'fixed-cases']) for (const cn of [null, 'reader', 'test']) {
          const q = Object.assign({}, HA, { J, inference: inf, caseNested: cn, nested: false, G: 1, rho0: NaN });
          const s = _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'exact' }), 114, {}), h = (inf === 'random') ? _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'hillis' }), 114, {}) : null;
          r.readers.push({ J, inference: inf, design: cn ? 'case-nested-' + cn : 'fully-crossed', status: s.status, N: (s.status === 'ok') ? s.N_cases : null, best: s.bestPossiblePower == null ? null : s.bestPossiblePower, N_hillis: (h && h.status === 'ok') ? h.N_cases : null });
        }
        const sn = _v9276_orHillisSolveN(Object.assign({}, HA, { J, inference: 'fixed-cases', caseNested: null, nested: true, G: 1, rho0: NaN }), 114, {});
        r.readers.push({ J, inference: 'fixed-cases', design: 'reader-nested', status: sn.status, N: (sn.status === 'ok') ? sn.N_cases : null });
      }
      // the Hillis approximation of the fully crossed M1 line (as the published Figure 9), beside the default exact power
      for (let J = 3; J <= 30; J++) { const s = _v9276_orHillisSolveN(Object.assign({}, HA, { J, inference: 'random', caseNested: null, nested: false, G: 1, powerMethod: 'hillis' }), 114, {});
        r.readers.push({ J, inference: 'random-hillis', design: 'fully-crossed', status: s.status, N: (s.status === 'ok') ? s.N_cases : null }); }
      // the exact power check: at the Van Dyke inputs, the Hillis count, the exact power and false-positive rate at it, and the count
      // at which the planned analysis reaches 0.80; then the other designs at four readers and a fixture on the residual scale
      const ex = (q, c, n) => { const h = _v9276_orHillisAtN(Object.assign({}, q, { powerMethod: 'hillis' }), c, n), m = _v9330_orModel(q), P0 = _v9334_orExactPrep(_v9334_orExactSpec(q, c, n, m)); return { exact: _v9334_orExactAt(P0, q.delta), hillis: h.power, size: _v9334_orExactAt(P0, 0) }; };   // the integral over the sampling distributions of the estimated mean square and covariance difference (the page default at every number of random readers)
      r.exactCheck = [];
      for (let J = 2; J <= 12; J++) { const q = Object.assign({}, HA, { J, inference: 'random', caseNested: null, nested: false, G: 1 });
        const h = _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'hillis' }), 114, {}), e = _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'exact' }), 114, {});
        const nH = (h.status === 'ok') ? h.N_cases : null, nE = (e.status === 'ok') ? e.N_cases : null, eh = nH ? ex(Object.assign({}, q, { powerMethod: 'exact' }), 114, nH) : null, ee = nE ? ex(Object.assign({}, q, { powerMethod: 'exact' }), 114, nE) : null;
        r.exactCheck.push({ design: 'fully-crossed', J, N_hillis: nH, statusHillis: h.status, exactAtHillisN: eh && eh.exact, sizeAtHillisN: eh && eh.size, N_exact: nE, statusExact: e.status, exactAtN: ee && ee.exact, hillisAtN: ee && ee.hillis, sizeAtN: ee && ee.size }); }
      const pts = [['fully-crossed', { J: 4 }, 114, 734, HA], ['split-plot G=2', { J: 4, G: 2 }, 114, 600, HA], ['case-nested-test', { J: 4, caseNested: 'test' }, 114, 1305, HA], ['reader-nested', { J: 4, nested: true, sigma2_R: 0.00005 }, 114, 400, HA],
        ['fully-crossed (residual-scale fixture)', { J: 4 }, 50, 141, { sigma2_TR: 0.04, sigma2_eps: 0.25, rho_1: 0, rho_2: 0.36, rho_3: 0, alpha2: 0.05, delta: 1, power: 0.8 }],
        ['fully-crossed (residual-scale fixture)', { J: 6 }, 50, 107, { sigma2_TR: 0.04, sigma2_eps: 0.25, rho_1: 0, rho_2: 0.36, rho_3: 0, alpha2: 0.05, delta: 1, power: 0.8 }],
        ['fully-crossed (residual-scale fixture)', { J: 10 }, 50, 90, { sigma2_TR: 0.04, sigma2_eps: 0.25, rho_1: 0, rho_2: 0.36, rho_3: 0, alpha2: 0.05, delta: 1, power: 0.8 }]];
      r.exactPoints = pts.map(([d, x, c, n, base]) => { const q = Object.assign({}, base, { inference: 'random', caseNested: null, nested: false, G: 1, powerMethod: 'exact' }, x); const v = ex(q, c, n); return Object.assign({ design: d, J: x.J, c, N: n }, v); });
      // Riley 2019 Part I continuous development criteria (SCOPE) for the fixtures compared with pmsampsize 1.1.3
      r.rileyPart1 = [[30, 0.7, 165, 18], [25, 0.2, 1.9, 0.6], [10, 0.15, 20, 20], [15, 0.3, 50, 15], [5, 0.5, 10, 20], [25, 0.2, 0.2, 0.6]].map(([p, R2adj, mean, sd]) => ({ p, R2adj, mean, sd, res: _v9334_contDevCriteria({ enabled: true, sampling: 'natural', p, R2adj, mean, sd }) }));
      // per-reader calibration (CAP-style Assistive), R2_R 0.70 / 0.80 / 0.90 at the defaults, through the page's own helper
      r.readerCalib = [0.7, 0.8, 0.9].map(R2 => { const I = Object.assign({}, readInputs(), { mode: 'assistive', style: 'cap-gold', outcome: 'cont-correlation', correlationEstimand: 'calibration', contR2Reader: R2, timing: 'initial', n_readers: 6 }); const a = _v9334_readerCalibArm(I); return { R2, nEval: a.N_raw, N: a.N_cases, J: a.J, reads: a.N_reads_total, binding: a.criteria && a.criteria.binding }; });
      const t3 = _v9276_orHillisAtN(Object.assign({ J: 7 }, HA, { inference: 'fixed-cases', caseNested: null, nested: false, G: 1, rho0: NaN }), 114, 148);
      r.table3 = { lambda: t3.lambda, ddf: t3.ddf, power: t3.power };
      // (2) Archer criteria
      const D = { s: 0, wR2: 0.05, sdY: 20, wCitl: 2, lam: 1, wLam: 0.10, mmoe: 1.10, rhoRef: 1 };
      r.archer = [];
      for (let k = 10; k <= 95; k++) { const R2 = k / 100, C = _v9333_archerCriteria(Object.assign({ R2 }, D)); r.archer.push({ R2, r2: C.rows[0].n, citl: C.rows[1].n, slope: C.rows[2].n, resid: C.rows[3].n, nEval: C.nEval, binding: C.binding }); }
      const z = _V9333_Z975, w = (se) => se * z;
      r.archerDefault = _v9333_archerCriteria({ R2: 0.8, s: 0.1, wR2: 0.05, sdY: 20, wCitl: 2, lam: 1, wLam: 0.1, mmoe: 1.1, rhoRef: 1 });
      r.archerExamples = [
        { id: 'eq7 R2 0.5', paper: 768.9, scope: _v9333_archerR2N(0.5, w(0.0255)) }, { id: 'eq7 R2 0.3', paper: 905, scope: _v9333_archerR2N(0.3, w(0.0255)) },
        { id: 'eq7 R2 0.8', paper: 197, scope: _v9333_archerR2N(0.8, w(0.0255)) }, { id: 'eq7 R2 0.9', paper: 55.4, scope: _v9333_archerR2N(0.9, w(0.0255)) },
        { id: 'eq10 R2 0.5', paper: 30.76, scope: _v9333_archerCitlN(0.5, 20, w(2.55)) }, { id: 'eq10 R2 0.4', paper: 36.91, scope: _v9333_archerCitlN(0.4, 20, w(2.55)) },
        { id: 'eq10 Hudda 0.9', paper: 22.3, scope: _v9333_archerCitlN(0.9, Math.sqrt(0.089), w(0.02)) }, { id: 'eq10 Hudda 0.8', paper: 45, scope: _v9333_archerCitlN(0.8, Math.sqrt(0.089), w(0.02)) },
        { id: 'eq13 R2 0.5', paper: 385.47, scope: _v9333_archerSlopeN(0.5, 1, w(0.051)) }, { id: 'eq13 Hudda 0.9', paper: 43.72, scope: _v9333_archerSlopeN(0.9, 1, w(0.051)) },
        { id: 'eq14 MMOE 1.1', paper: 234, scope: _v9333_mmoeN(1.1) }, { id: 'eq14 MMOE(176)', paper: 1.12, scope: _v9333_mmoe(176) },
        { id: 'Hudda Table 1 total', paper: 235, scope: _v9333_archerCriteria({ R2: 0.9, s: 0, wR2: w(0.0255), sdY: Math.sqrt(0.089), wCitl: w(0.02), lam: 1, wLam: w(0.051), mmoe: 1.1 }).nEval }];
      // (3) part-level charts vs simulation
      let sd = 20251121 >>> 0; const u = () => { sd = (sd + 0x6D2B79F5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296; };
      const cdf = (q) => { const c = new Float64Array(q.length); let a = 0; for (let i = 0; i < q.length; i++) { a += q[i]; c[i] = a; } return c; };
      const dr = (c) => { const x = u() * c[c.length - 1]; let lo = 0, hi = c.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m] >= x) hi = m; else lo = m + 1; } return lo; };
      r.charts = [];
      for (const rho of [0.02, 0.10, 0.40]) for (const meth of ['cusum', 'ewma', 'eprocess']) {
        const d = _v9310m_chartDesign0({ stat: 'bb', m: 13, rho: rho, p0: 0.95, p1: 0.90 }, meth, 730, 0.10, 0.05, 0.20), B = _v9333_bbScores(13, 0.95, 0.90, rho), c0 = cdf(B.q0), c1 = cdf(B.q1);
        const run = (c) => { const R = 20000; let s1 = 0, s2 = 0; for (let k = 0; k < R; k++) { let n = 0, S = 0, Z = 0.95, E = 0; for (;;) { n++; const x = dr(c);
          if (meth === 'cusum') { S = Math.max(0, S + d.scores[x]); if (S >= d.H) break; } else if (meth === 'ewma') { Z = 0.9 * Z + 0.1 * x / 13; if (Z < d.limit) break; } else { E = (1 + E) * Math.exp(B.llr[x]); if (E >= d.A) break; } if (n > 1e6) break; }
          s1 += n; s2 += n * n; } const mean = s1 / R; return { mean, mcse: Math.sqrt((s2 / R - mean * mean) / R) }; };
        const a0 = run(c0), a1 = run(c1);
        r.charts.push({ rho, method: meth, arl0: d.arl0, arl1: d.arl1, sim0: a0.mean, mcse0: a0.mcse, sim1: a1.mean, mcse1: a1.mcse, limit: d.H != null ? 'H=' + d.H : (d.limit != null ? 'LCL=' + d.limit.toFixed(4) : 'A=' + d.A) });
      }
      const bern = _v9310m_chartDesign0({ stat: 'bern', p0: 0.95, p1: 0.90 }, 'cusum', 730, 0.10, 0.05, 0.20);
      r.chartsUnit = { arl0: bern.arl0, arl1: bern.arl1, note: 'one unit per part (the per-unit chart)' };
      return r; });
    assert.deepEqual(errors, []); assert.equal(out.version, '93.370', 'the build is not SCOPE 93.37'); all[build] = out; console.log(build, out.version, 'readers', out.readers.length, 'charts', out.charts.length); await page.close();
  }
  const k = Object.keys(all); if (k.length === 2) for (const key of ['readers', 'table3', 'archer', 'archerExamples', 'charts', 'exactCheck', 'exactPoints', 'rileyPart1', 'readerCalib']) assert.deepEqual(all[k[0]][key], all[k[1]][key]);
  fs.writeFileSync(path.join(dir, 'results/' + (process.env.SCOPE_PUB_RESULT || 'browser9334c.json')), JSON.stringify(all, null, 2)); console.log('PASS: the readable and the compressed build return identical values on readers, table3, archer, archerExamples, charts, exactCheck, exactPoints, rileyPart1, readerCalib');
} finally { await browser.close(); } })().catch(e => { console.error(e); process.exitCode = 1; });

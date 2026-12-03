// SCOPE 93.36: the values that the comparison scripts read from the calculator, computed with the page's own functions in Chromium on the
// readable and on the compressed build; the two builds must agree to the last bit (asserted).
// Families: Wilson planning, exact binomial designs, reader-study power (Hillis approximation, as RJafroc), prediction-model development,
// t interval and t test for a mean, two one-sided tests, CUSUM and EWMA run lengths, the balanced-accuracy score test (large-sample count
// and enumerated design), and the published examples (Hillis & Schartz 2018 Figures 9, 10, 11, 15, 16 and Table 3; Riley 2019, 2020, 2021;
// Rotondi & Donner 2012 through kappaSize). The reader-study comparisons with a program that implements the Hillis approximation select
// powerMethod = 'hillis' explicitly; the page default (the exact power of the planned analysis, for every number of random readers) is
// recorded beside it.
// Run from the repository root:  node validation/scripts/browser9334.js
// Writes results/browser.json (override the file name with SCOPE_PUB_RESULT).
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const { chromium } = require('playwright');
const dir = path.resolve('validation');
const T = 180000;
const settle = async (page) => {   // the Total has stopped changing (three equal readings 400 ms apart) and no calculation is queued
  await page.evaluate(() => { window.__pubLast = null; window.__pubSame = 0; });
  await page.waitForFunction(() => { const t = document.getElementById('nTotal').textContent.trim(); if (t && t === window.__pubLast) window.__pubSame++; else window.__pubSame = 0; window.__pubLast = t; return window.__pubSame >= 3; }, null, { polling: 400, timeout: T });
};
const state = (page) => page.evaluate(() => ({ inputs: readInputs(), n: document.getElementById('nTotal').textContent, results: document.getElementById('section-04').innerText, methods: document.getElementById('section-05').innerText }));
(async () => { const browser = await chromium.launch({ headless: true }); const all = {}; try {
  const builds = process.argv.slice(2).length ? process.argv.slice(2) : ['pathology-ai-sample-size-calculator.html', 'index.html'];
  for (const build of builds) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https?:/, r => r.abort());
    await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: T });
    await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && document.getElementById('nTotal').textContent.trim(), null, { timeout: T });
    await settle(page);
    const out = await page.evaluate(() => {
      const clone = x => JSON.parse(JSON.stringify(x));
      const r = { inputs: readInputs(), version: typeof SCOPE_VERSION === 'undefined' ? null : SCOPE_VERSION, wilson: [], binomial: [], mrmc: [], riley: [], tprec: [], tdrift: [], tost: [], monitoring: [] };
      // ---- software comparisons ----
      for (const p of [.5, .8, .95, .99]) for (const W of [.025, .05, .1]) { const z = normInv(.975), n = _v9308_wilsonHalfWidthN(p, W, z); r.wilson.push({ p, W, n, nInteger: Math.ceil(n), halfWidth: _v9308_wilsonHalfWidth(p, Math.ceil(n), z) }); }
      for (const p0 of [.7, .9]) for (const delta of [.03, .05]) for (const power of [.8, .9]) { const a = { p0, p1: p0 + delta, alpha: .025, power, test: 'exact' }; r.binomial.push({ ...a, result: clone(_v9276_designOneSampleBinomial(a)) }); }
      const RC = { inference: 'random', nested: false, caseNested: null, G: 1 };   // random readers and cases, fully crossed (explicit, so that no page setting enters)
      for (const J of [3, 6, 10]) for (const n of [50, 100, 300, 1000]) { const p = Object.assign({ J, sigma2_TR: .0002, sigma2_eps: .002, rho_1: .5, rho_2: .3, rho_3: .2, alpha2: .05, delta: .05, power: .8, powerMethod: 'hillis' }, RC); r.mrmc.push({ p, c: 100, n, result: clone(_v9276_orHillisAtN(p, 100, n)) }); }
      for (const p of [5, 10]) for (const R2nag of [.15, .3]) { const a = { enabled: true, sampling: 'natural', p, R2nag, rate: .1, meanFU: 3, T: 5, z: normInv(.975) }; r.riley.push({ a, result: clone(_v9276_rileyDevCriteria(a)) }); }
      for (const sd of [1, 2]) for (const W of [.2, .5, 1]) { r.tprec.push({ sd, W, n: _v9323_tHalfWidthN(normInv(.975), sd, W) }); r.tdrift.push({ sd, D: W, power: .8, n: _v9324_tDetectN(normInv(.975), normInv(.8), sd, W) }); }
      for (const n of [30, 60, 100]) for (const mu of [0, .2]) r.tost.push({ n, mu, D: .5, sd: 1, alpha: .05, power: _v9321_verifPower(n, .5, mu, 1, .05, 0) });
      for (const mu of [0, .5, 1]) { r.monitoring.push({ method: 'CUSUM', mu, arl: _v9310m_cusumNormArl(.5, 4, mu) }); r.monitoring.push({ method: 'EWMA', mu, arl: _v9310m_ewmaNormArl(.2, 2.7, mu) }); }
      // balanced accuracy, FDA-style: the Farrington-Manning score test of sensitivity minus the false-positive rate. nStart is the large-sample
      // (two-variance) count from which the enumeration starts; exact is the enumerated design (the first allocation whose exact power reaches
      // the target, the power there and at the previous allocation, the largest rejection probability on the null boundary)
      r.ba = [[.95, .95, .05, .90, 2], [.95, .95, .05, .80, 2], [.90, .97, .05, .90, 2], [.90, .90, .05, .90, 2], [.85, .95, .04, .80, 2], [.95, .95, .03, .90, 2], [.95, .95, .05, .90, 3]].map(([Se, Sp, Delta, power, K]) => {
        const alpha = 0.025 / (K === 2 ? 1 : K), zA = normInv(1 - alpha), zB = normInv(power);
        const o = (K === 2) ? computeBA_FDA(Se, Sp, 0.5, Delta, zA + zB, 'enriched', 1, 0, zB, {}) : computeBA_FDA(Se, Sp, 1 / K, Delta, zA + zB, 'natural', 1, 0, zB, { fixedShare: true });
        const tv = o.twoVar || {}, ex = tv.exact || {};
        return { Se, Sp, Delta, power, classes: K, alpha, ratio: K - 1, J0: tv.J0, zA: tv.zA, zB: tv.zB, V0: tv.V0, V1: tv.V1, nStart: tv.nStart, nTotal: o.nTotal, methodStatus: o.methodStatus,
          exact: { status: ex.status, n: ex.n, n1: ex.n1, n2: ex.n2, power: ex.power, powerPrev: ex.powerPrev, prevN: ex.prevN, complete: ex.complete, from: ex.from, powerMinNext: ex.powerMinNext, size: ex.size, sizeAt: ex.sizeAt } };
      });
      // ---- published examples ----
      // Hillis & Schartz 2018: set A = Figure 9 (Van Dyke pilot components, 114 pilot cases), set B = Figure 16 (conjectured inputs, 200 pilot cases)
      const HA0 = { sigma2_TR: 0.00020040, sigma2_eps: 0.00080229, rho_1: 0.00034661 / 0.00080229, rho_2: 0.00034407 / 0.00080229, rho_3: 0.00023903 / 0.00080229, alpha2: 0.05, delta: 0.05, power: 0.8 };
      const HB0 = { sigma2_TR: 0.0001, sigma2_eps: 0.000977, rho_1: 0.35, rho_2: 0.20, rho_3: 0.15, alpha2: 0.05, delta: 0.06, power: 0.8 };
      const HA = Object.assign({}, HA0, RC, { powerMethod: 'hillis' }), HB = Object.assign({}, HB0, RC, { powerMethod: 'hillis' });
      r.hs = [];
      for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { const s = _v9276_orHillisSolveN(Object.assign({}, HA, { J }), 114, {}); r.hs.push({ set: 'A', J, res: clone(s) }); }
      for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { const s = _v9276_orHillisSolveN(Object.assign({}, HB, { J }), 200, {}); r.hs.push({ set: 'B', J, res: clone(s) }); }
      // the page default for the same two input sets: the exact power of the planned analysis
      r.hsExact = []; for (const [set, H, c] of [['A', HA, 114], ['B', HB, 200]]) for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { const s = _v9276_orHillisSolveN(Object.assign({}, H, { J, powerMethod: 'exact' }), c, {}); r.hsExact.push({ set, J, res: clone(s) }); }
      // the exact power and the model-based false-positive rate of the planned analysis at each published (Hillis) count
      r.hsAtPublished = [];
      for (const x of r.hs) { if (x.res.status !== 'ok') continue; const H = x.set === 'A' ? HA : HB, c = x.set === 'A' ? 114 : 200, q = Object.assign({}, H, { J: x.J, powerMethod: 'exact' });
        const P0 = _v9334_orExactPrep(_v9334_orExactSpec(q, c, x.res.N_cases, _v9330_orModel(q))); r.hsAtPublished.push({ set: x.set, J: x.J, N: x.res.N_cases, hillisPower: x.res.achievedPower, exactPower: _v9334_orExactAt(P0, q.delta), size: _v9334_orExactAt(P0, 0) }); }
      r.hsT3 = clone(_v9276_orHillisAtN(Object.assign({}, HA, { J: 7 }), 114, 148));
      // Figure 10: fixed readers (model M2). Figure 11 and Table 3: random readers, fixed cases (model M3; within-reader error from their eq 33)
      r.hsFixed = []; for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { const s = _v9276_orHillisSolveN(Object.assign({}, HA0, { J, inference: 'fixed', nested: false, caseNested: null, G: 1 }), 114, {}); r.hsFixed.push({ J, res: clone(s) }); }
      r.hsFixedCases = []; for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { const s = _v9276_orHillisSolveN(Object.assign({}, HA0, { J, inference: 'fixed-cases', nested: false, caseNested: null, G: 1, rho0: NaN }), 114, {}); r.hsFixedCases.push({ J, res: clone(s) }); }
      r.hsT3fc = clone(_v9276_orHillisAtN(Object.assign({}, HA0, { J: 7, inference: 'fixed-cases', nested: false, caseNested: null, G: 1, rho0: NaN }), 114, 148));
      // Figure 15: reader-nested-in-test (different readers for each modality), reader variance 0.001535; J = readers per modality
      r.hsNested = [];
      for (const J of [7, 8, 9, 10, 11, 12, 13, 14, 15, 20]) { const row = { J };
        for (const meth of ['hillis', 'exact']) { const q = Object.assign({}, HA0, { J, inference: 'random', nested: true, caseNested: null, G: 1, sigma2_R: 0.001535, powerMethod: meth }), s = _v9276_orHillisSolveN(q, 114, {});
          row[meth] = { status: s.status, N: s.status === 'ok' ? s.N_cases : null, achievedPower: s.achievedPower == null ? null : s.achievedPower, best: s.bestPossiblePower == null ? null : s.bestPossiblePower, reason: s.reason || null }; }
        const pub = { 7: 749, 8: 261, 9: 172, 10: 135 }[J];
        if (pub) { const a = _v9276_orHillisAtN(Object.assign({}, HA0, { J, inference: 'random', nested: true, caseNested: null, G: 1, sigma2_R: 0.001535, powerMethod: 'hillis' }), 114, pub); row.published = pub; row.atPublished = { status: a.status, power: a.power, lambda: a.lambda, ddf: a.ddf }; }
        r.hsNested.push(row); }
      // the condition under which each reader model's error correlations form a covariance for the readers who share the cases
      // (logs/comparison-protocol.md, section 7): value = 1 - r1 + (J - 1)(r2 - r3), or 1 - r2 + J(r2 - r3) with J readers per modality
      r.psd = [];
      const psdOf = (model, q) => { const m = _v9336_orPsdJ(q); r.psd.push({ model, J: q.J, nested: !!q.nested, value: m ? m.ev : null, rho3Max: m ? m.max : null }); };
      for (const J of [3, 6, 10]) psdOf('RJafroc fixture', Object.assign({ J, rho_1: .5, rho_2: .3, rho_3: .2 }, RC));
      for (const J of [3, 4, 5, 6, 7, 8, 9, 10]) { psdOf('Figure 9 inputs', Object.assign({}, HA, { J })); psdOf('Figure 16 inputs', Object.assign({}, HB, { J })); }
      for (const J of [7, 8, 9, 10, 11, 12, 13, 14, 15, 20]) psdOf('Figure 15 inputs (reader-nested)', Object.assign({}, HA0, { J, inference: 'random', nested: true, caseNested: null, G: 1, sigma2_R: 0.001535 }));
      const maxR2 = (rate, m) => { const e = rate * m; return -Math.expm1(2 * (e * Math.log(e) - e)); };
      r.rileyPub = [[30, 0.051, 0.065, 2.07, 2], [20, 0.051, 0.065, 2.07, 2], [25, 0.051, 0.065, 2.07, 2]].map(([p, R2, rate, m, T]) => ({ p, R2cs: R2, rate, meanFU: m, T, res: clone(_v9276_rileyDevCriteria({ enabled: true, sampling: 'natural', p, R2nag: R2 / maxR2(rate, m), rate, meanFU: m, T, z: normInv(0.975) })) }));
      // O/E ratio (Riley 2021 eq 5). events = the page's value (unrounded standard error of ln(O/E), z = normInv(0.975)); eventsMatched = the same
      // SCOPE function at the standard error the paper prints for the example (0.051, 0.175, 0.051, 0.245; the fifth row is not a paper example)
      r.oe = [[0.5, 0.2, 0.051], [0.1, 0.7, 0.175], [0.1, 0.2, 0.051], [0.018, 1.0, 0.245], [0.1833, 0.2, null]].map(([pi, width, sePaper]) => { const w = width / 2; return { pi, width, events: _v9317_oeEvents(pi, w, normInv(0.975)), seUnrounded: Math.asinh(w) / normInv(0.975), sePaper, eventsMatched: sePaper ? _v9317_oeEvents(pi, w, Math.asinh(w) / sePaper) : null }; });
      // Riley 2021: C statistic (eq 11) and standardized net benefit (eq 13). 'page' = the values the page uses (z = normInv(0.975), unrounded
      // standard error); 'matched' = the same SCOPE functions at the source's rounded values (z = 1.96; for the net benefit a standard error of 0.051)
      r.cstat = [['Riley 2021 §3.3.1', .70, .10, 1154], ['Riley 2021 §3.3.1', .80, .50, 302], ['Riley 2021 §4.3', .80, .018, 4252], ['Riley 2021 §4.3', .75, .018, 5125], ['Riley 2021 §4.3', .85, .018, 3271]].map(([src, C, phi, published]) => ({ src, C, phi, width: 0.1, published, page: _v9330_cstatN(C, phi, 0.05, normInv(0.975)), matched: _v9330_cstatN(C, phi, 0.05, 1.96) }));
      r.nb = [['Riley 2021 §3.4.1', .60, .88, .72, .80, 546], ['Riley 2021 §4.4', .53, .96, .018, .08, 6443]].map(([src, se, sp, phi, pt, published]) => ({ src, se, sp, phi, pt, width: 0.2, published, page: _v9330_nbN(se, sp, phi, pt, 0.1, normInv(0.975)).n, matched: _v9330_nbN(se, sp, phi, pt, 0.051 * 1.96, 1.96).n }));
      r.kappa = [{ kw: .44, k0: .39, J: 3, p: [.11, .70, .19] }, { kw: .44, k0: .34, J: 3, p: [.11, .70, .19] }, { kw: .66, k0: .61, J: 4, p: [.01, .12, .33, .36, .18] }, { kw: .66, k0: .56, J: 4, p: [.01, .12, .33, .36, .18] }, { kw: .6, k0: .4, J: 3, p: [.5, .5] }, { kw: .8, k0: .6, J: 4, p: [1 / 3, 1 / 3, 1 / 3] }].map(c => ({ ...c, res: clone(_v9276_agreementPlan({ kappa_w: c.kw, kappa_0: c.k0, J: c.J, K: c.p.length, p: c.p, alpha: 0.05, power: 0.8, style: 'cap' })) }));
      // ---- curves for the figures ----
      r.mrmcDense = []; for (const J of [3, 4, 6, 10]) for (let n = 20; n <= 1500; n += 10) { const p = Object.assign({ J, sigma2_TR: .0002, sigma2_eps: .002, rho_1: .5, rho_2: .3, rho_3: .2, alpha2: .05, delta: .05, power: .8, powerMethod: 'hillis' }, RC); const o = _v9276_orHillisAtN(p, 100, n); r.mrmcDense.push({ J, n, power: o.power }); }
      r.wilsonDense = []; for (const W of [.05]) for (let k = 50; k <= 99; k++) { const pp = k / 100, z = normInv(.975); r.wilsonDense.push({ p: pp, W, n: Math.ceil(_v9308_wilsonHalfWidthN(pp, W, z)) }); }
      r.ui = { initial: { inputs: readInputs(), n: document.getElementById('nTotal').textContent, results: document.getElementById('section-04').innerText, methods: document.getElementById('section-05').innerText } }; return r;
    });
    assert.equal(out.version, '93.360', 'the build is not SCOPE 93.36');
    out.sha256 = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(build))).digest('hex');
    // the three statistical styles of the page as it opens, then the Assistive default
    await page.locator('label:has(input[name="style"][value="fda"])').click(); await page.waitForFunction(() => readInputs().style === 'fda', null, { timeout: T }); await settle(page);
    out.ui.fda = await state(page);
    await page.locator('label:has(input[name="style"][value="cap-gold"])').click(); await page.waitForFunction(() => readInputs().style === 'cap-gold', null, { timeout: T }); await settle(page);
    out.ui.gold = await state(page);
    await page.locator('label:has(input[name="mode"][value="assistive"])').click(); await page.waitForFunction(() => readInputs().mode === 'assistive', null, { timeout: T }); await settle(page);
    out.modeExample = await page.evaluate(() => ({ inputs: readInputs(), n: document.getElementById('nTotal').textContent, results: document.getElementById('section-04').innerText }));
    assert.deepEqual(errors, []); out.errors = errors; all[build] = out;
    fs.writeFileSync(path.join(dir, 'results/' + (process.env.SCOPE_PUB_RESULT || 'browser.json')), JSON.stringify(all, null, 2));
    console.log(build, JSON.stringify({ version: out.version, sha256: out.sha256, counts: { wilson: out.wilson.length, binomial: out.binomial.length, mrmc: out.mrmc.length, riley: out.riley.length, tprec: out.tprec.length, tdrift: out.tdrift.length, tost: out.tost.length, monitoring: out.monitoring.length, ba: out.ba.length }, errors, initial: out.ui.initial.n, fda: out.ui.fda.n, gold: out.ui.gold.n, assistive: out.modeExample.n }));
    await page.close();
  }
  const KEYS = ['wilson', 'binomial', 'mrmc', 'riley', 'tprec', 'tdrift', 'tost', 'monitoring', 'ba', 'hs', 'hsExact', 'hsAtPublished', 'hsT3', 'hsFixed', 'hsFixedCases', 'hsT3fc', 'hsNested', 'psd', 'rileyPub', 'oe', 'cstat', 'nb', 'kappa', 'mrmcDense', 'wilsonDense'];
  const k = Object.keys(all);
  if (k.length === 2) { for (const key of KEYS) assert.deepEqual(all[k[0]][key], all[k[1]][key], 'the two builds differ on ' + key); console.log('PASS: the readable and the compressed build return identical values on all ' + KEYS.length + ' fixture families (74 software comparisons and the published examples)'); }
} finally { await browser.close(); } })().catch(e => { console.error(e); process.exitCode = 1; });

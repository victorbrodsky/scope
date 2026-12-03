// Validation study (c), descriptive: the default ordinal page of both statistical styles, with SCOPE's default floors.
// Usage (from the repository root):
//   export NODE_PATH=$PWD/validation/node_modules
//   node validation/studies/c-weighted-kappa/scripts/default_floors.js <build.html> > results/default-floors.json
// The study sets every floor to 0 so that the test's own requirement is the published count. This script records what the page plans when
// the floors are left at their defaults (Output type Ordinal, then FDA-style or CAP-style with a gold reference; nothing else is changed).
const path = require('path'); const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const out = {};
  for (const style of ['fda', 'cap-gold']) { const ctx = await b.newContext(); const p = await ctx.newPage();
    await p.goto('file://' + process.argv[2] + '?liveci=0', { timeout: 240000 }); await p.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult, null, { timeout: 240000 }); await p.waitForTimeout(800);
    const set = (n, v) => p.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e && !e.checked) e.click(); return !!e; }, [n, v]);
    await set('outcome', 'ordinal'); await p.waitForTimeout(700); await set('style', style); await p.waitForTimeout(1500); await p.evaluate(() => window.calculate());
    let st = 'pending'; const t0 = Date.now(); while (Date.now() - t0 < 240000) { st = await p.evaluate(() => { const o = window._publishedResult._v9322_ordSim; return o ? o.status : 'none'; }); if (st !== 'pending') break; await p.waitForTimeout(500); }
    await p.waitForTimeout(2500);
    out[style] = await p.evaluate(() => { const pr = window._publishedResult, o = pr._v9322_ordSim || {}, g = id => (document.getElementById(id) || {}).value, rc = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
      return { ordinalFloor: g('ordinalFloor'), diagnosticUnitsFloor: g('diagnosticUnitsFloor'), diagnosticUnitsTotalCohortFloor: g('diagnosticUnitsTotalCohortFloor'), N: g('N'), alpha: g('alpha'), power: g('power'), kappa_w: g('kappa_w'), kappa_0: g('kappa_0'), dropRate: g('dropRate'), pCalib: g('pCalib'), DEFF: g('DEFF'), sampling: rc('sampling'), style: rc('style'), model: rc('ordinalAgreementModel'), weights: rc('kappaWeight'),
        total: (document.getElementById('nTotal') || {}).innerText, nTotal: pr.nTotal, simStatus: o.status, skip: o.skip || null, mode: (o.res && o.res.mode) || (o.spec && o.spec.mode) || null, crit: o.res ? o.res.crit : null, nFloor: o.spec ? o.spec.nFloor : null, n0: o.spec && o.spec.n0, simN: o.res && o.res.n, effectiveFloor: pr.ordinalEffectiveFloor, formulaRequired: pr.ordinalFormulaRequired, formula: String(pr.formula || '').slice(0, 3000) }; });
    await ctx.close(); }
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();

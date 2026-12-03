// Validation study (c): read the weighted-kappa designs SCOPE plans, through the page's own controls.
// Usage (from the repository root):
//   export NODE_PATH=$PWD/validation/node_modules
//   node validation/studies/c-weighted-kappa/scripts/scope_values.js <build.html> <out.json> [label]
// <build.html> is the readable build (pathology-ai-sample-size-calculator.html) or a minified copy of it; [label] names the build in the
// output. Environment: ONLY=F12,C01 reads a subset; RESUME=1 keeps the designs already in <out.json>; SAMPLING=enriched reads the designs
// with Sampling design = Enriched (by default only the six enriched-sensitivity designs of designs.json) and records the per-grade
// collection targets the page publishes.
// No source function is called to size a design: every value is what the page publishes after its controls were set. The script reads the
// controls and the planning specification back and marks a design "mismatch" if they differ from scripts/designs.json.
const path = require('path'); const fs = require('fs'); const os = require('os'); const crypto = require('crypto');
let chromium; try { chromium = require('playwright').chromium; } catch (_e) { chromium = require('playwright').chromium; }
const dir = path.resolve('validation/studies/c-weighted-kappa');
const build = process.argv[2], outFile = process.argv[3], label = process.argv[4] || path.basename(build || '');
if (!build || !outFile) { console.error('usage: node scope_values.js <build.html> <out.json> [label]'); process.exit(2); }
const D = JSON.parse(fs.readFileSync(path.join(dir, 'scripts', 'designs.json'), 'utf8'));
const sha = crypto.createHash('sha256').update(fs.readFileSync(build)).digest('hex');
const SAMPLING = process.env.SAMPLING || 'natural';
const T = 240000;                                   // page-load and wait limit (the machine is shared)
const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-9);
(async () => {
  let out = { build: label, buildFile: path.basename(build), buildSha256: sha, buildBytes: fs.statSync(build).size, started: new Date().toISOString(), designs: [] };
  if (process.env.RESUME && fs.existsSync(outFile)) { const prev = JSON.parse(fs.readFileSync(outFile, 'utf8')); if (prev.buildSha256 === sha) out.designs = prev.designs.filter(x => x.simWait === 'ok' && x.check && x.check.ok); }
  const errs = []; const only = process.env.ONLY ? process.env.ONLY.split(',') : (SAMPLING === 'enriched' ? D.enriched_sensitivity.slice() : null);
  out.sampling = SAMPLING;
  const browser = await chromium.launch();
  for (const d of D.designs) {
    if (only && !only.includes(d.id)) continue;
    if (out.designs.some(x => x.id === d.id)) { console.log(d.id, 'kept from the earlier read'); continue; }
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(d.id + ': ' + String(e).slice(0, 200)));
    const tLoad = Date.now();
    await p.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: T });
    await p.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult, null, { timeout: T });
    const loadMs = Date.now() - tLoad;
    await p.waitForTimeout(600);
    const set = (n, v) => p.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e && !e.checked) e.click(); return !!e; }, [n, v]);
    const field = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) return false; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [id, v]);
    const shares = D.shares[d.shares];
    await set('outcome', 'ordinal'); await p.waitForTimeout(500);
    await set('style', d.style === 'fda' ? 'fda' : 'cap-gold'); await p.waitForTimeout(700);
    await set('sampling', SAMPLING); await p.waitForTimeout(500);
    await field('N', d.K); await p.waitForTimeout(900);
    // composition: switch auto-normalize off when it is on, then write every share
    await p.evaluate(() => { const t = document.getElementById('autoNormalizeToggle'); if (t && t.classList.contains('on')) t.click(); });
    await p.waitForTimeout(300);
    for (let i = 0; i < d.K; i++) { await field('compPrev_' + i, shares[i]); await p.waitForTimeout(350); }
    await set('kappaWeight', d.weights); await set('ordinalAgreementModel', d.model); await p.waitForTimeout(300);
    await field('kappa_w', d.kw); await p.waitForTimeout(350); await field('kappa_0', d.k0); await p.waitForTimeout(350);
    await field('power', d.power); await p.waitForTimeout(350);
    for (const [id, v] of [['ordinalFloor', 0], ['diagnosticUnitsFloor', 0], ['diagnosticUnitsTotalCohortFloor', 0], ['dropRate', 0], ['pCalib', 0], ['DEFF', 1]]) { await field(id, v); await p.waitForTimeout(350); }
    await field('epsGrade', d.eps > 0 ? d.eps : 0); await p.waitForTimeout(350);
    await p.evaluate(() => { if (window.SCOPE) window.SCOPE._v946_ordMinTargetEnforce = false; });
    const load1 = os.loadavg()[0];
    await p.evaluate(() => window.calculate());
    const t0 = Date.now(); let st = 'timeout';
    while (Date.now() - t0 < 900000) { st = await p.evaluate(() => { const o = window._publishedResult._v9322_ordSim; return o ? o.status : 'none'; }); if (st !== 'pending') break; await p.waitForTimeout(250); }
    const simMs = Date.now() - t0;
    const read = () => p.evaluate(() => { const pr = window._publishedResult, o = pr._v9322_ordSim || {}, g = id => (document.getElementById(id) || {}).value, rc = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
      let dl = null; try { const vs = window._v9253_collectValueSet(); const find = (x, depth) => { if (!x || typeof x !== 'object' || depth > 6) return null; if (x.ordinalVarianceModel) return x.ordinalVarianceModel; for (const k of Object.keys(x)) { const r = find(x[k], depth + 1); if (r) return r; } return null; }; dl = find(vs, 0); } catch (e) { dl = { error: String(e).slice(0, 200) }; }
      return { version: window.SCOPE_VERSION || (typeof SCOPE_VERSION !== 'undefined' ? SCOPE_VERSION : null), status: pr.status, reasons: (pr.statusReasons || []).map(x => x.code), nTotal: pr.nTotal, nStat: pr.nPerClass, nEval: pr.ordinalNEval, formulaRequired: pr.ordinalFormulaRequired, effectiveFloor: pr.ordinalEffectiveFloor,
        V0: pr.ordinalV0, V1: pr.ordinalV1, zAlpha: pr.ordinalZAlpha, kw: pr.kappa_w, k0: pr.kappa_0, power: pr.ordinalPowerOrd, epsGrade: pr.ordinalEpsGrade, structure: pr.ordinalStructure,
        simStatus: o.status, simSkip: o.skip || null, spec: o.spec || null, res: o.res || null, download: dl,
        fields: { alpha: g('alpha'), power: g('power'), kappa_w: g('kappa_w'), kappa_0: g('kappa_0'), N: g('N'), epsGrade: g('epsGrade'), ordinalFloor: g('ordinalFloor'), diagnosticUnitsFloor: g('diagnosticUnitsFloor'), diagnosticUnitsTotalCohortFloor: g('diagnosticUnitsTotalCohortFloor'), dropRate: g('dropRate'), pCalib: g('pCalib'), DEFF: g('DEFF'),
          style: rc('style'), sampling: rc('sampling'), weights: rc('kappaWeight'), model: rc('ordinalAgreementModel'), phase: rc('phase'), mode: rc('mode'), outcome: rc('outcome'), timing: rc('timing') },
        comp: (window.classComposition || []).map(x => x.prev), perRowTarget: Array.isArray(pr.perRowTarget) ? pr.perRowTarget.slice() : null, perRowMin: Array.isArray(pr.perRowMin) ? pr.perRowMin.slice() : null,
        perGradeCard: (document.getElementById('perOrdinalUniformCount') || {}).innerText || null, total: (document.getElementById('nTotal') || {}).innerText, sticky: (document.getElementById('stickyTotalValue') || {}).innerText,
        methods: (document.getElementById('methodsParagraphText') || {}).innerText || '', formula: String(pr.formula || ''), row: (document.getElementById('ordinalSimRow') || {}).innerText || '' }; });
    // wait until two successive reads agree (the page repaints after the simulation result arrives)
    let r = null, prevKey = null;
    for (let k = 0; k < 40; k++) { await p.waitForTimeout(1500); r = await read(); const key = JSON.stringify([r.simStatus, r.res && r.res.n, r.res && r.res.crit, r.total, r.methods.length, r.row.length]); if (key === prevKey && r.simStatus !== 'pending') break; prevKey = key; }
    // the controls and the published specification must be the design
    const f = r.fields, sp = r.spec || {}, bad = [];
    const want = { style: d.style === 'fda' ? 'fda' : 'cap-gold', sampling: SAMPLING, weights: d.weights, model: d.model, outcome: 'ordinal', mode: 'autonomous', phase: 'validation' };
    for (const k of Object.keys(want)) if (f[k] !== want[k]) bad.push(k + '=' + f[k]);
    for (const [k, v] of [['kappa_w', d.kw], ['kappa_0', d.k0], ['power', d.power], ['N', d.K], ['epsGrade', d.eps], ['ordinalFloor', 0], ['diagnosticUnitsFloor', 0], ['diagnosticUnitsTotalCohortFloor', 0], ['dropRate', 0], ['pCalib', 0], ['DEFF', 1], ['alpha', d.style === 'fda' ? 0.025 : 0.05]]) if (!near(f[k], v)) bad.push(k + '=' + f[k]);
    if (!(Array.isArray(sp.p) && sp.p.length === d.K && sp.p.every((v, i) => near(v, shares[i], 1e-9)))) bad.push('spec.p=' + JSON.stringify(sp.p));
    if (!near(sp.kH0, d.k0) || !near(sp.kH1, d.kw) || sp.scheme !== d.weights || sp.st !== d.model || !near(sp.eG, d.eps) || !near(sp.target, d.power) || !near(sp.za, 1.959963984540054, 1e-6)) bad.push('spec=' + JSON.stringify({ kH0: sp.kH0, kH1: sp.kH1, scheme: sp.scheme, st: sp.st, eG: sp.eG, target: sp.target, za: sp.za }));
    if (r.version !== '93.360') bad.push('version=' + r.version);
    const dl = r.download && r.download.simulation && r.download.simulation.analysis;
    // the Download record of the planned test (#654: the Wald test of ln(1 - kappa_w), its reference tables and their critical values) equals the published result
    const dlSame = !!(dl && r.res && dl.criticalValue === r.res.crit && r.download.simulation.n === r.res.n && r.download.plannedTest === 'ord-sim-3' && dl.algorithm === r.res.alg
      && JSON.stringify(dl.referenceTables) === JSON.stringify(r.res.refTables) && JSON.stringify(dl.criticalValues) === JSON.stringify(r.res.critEach) && dl.mode === r.res.mode && /ln\(1 - nullKappa\)/.test(String(dl.statistic)));
    out.designs.push(Object.assign({ id: d.id, design: d, shares: shares, simWait: st, simWaitMs: simMs, pageLoadMs: loadMs, loadAverage1min: load1, readAt: new Date().toISOString(), check: { ok: bad.length === 0, mismatches: bad, downloadRecordEqualsPublished: dlSame } }, r));
    console.log(d.id, st, 'wall ' + simMs + ' ms', r.res && r.res.n ? ('planner ' + r.res.ms + ' ms n=' + r.res.n + ' power=' + r.res.power + ' size=' + r.res.size + ' crit=' + r.res.crit.toFixed(4) + ' k=' + r.res.critIndex + ' tables=' + (r.res.refTables || []).join('/') + ' mode=' + r.res.mode + ' looks=' + r.res.powerLooks + ' accepted=' + r.res.acceptedLook + ' n0=' + r.res.n0.toFixed(2)) : JSON.stringify({ skip: r.simSkip, st: r.simStatus, reason: r.res && r.res.reason }), 'Total=' + r.total, bad.length ? 'MISMATCH ' + bad.join('; ') : 'controls ok', 'download ' + dlSame, 'load ' + load1.toFixed(0));
    fs.writeFileSync(outFile, JSON.stringify(Object.assign({}, out, { pageErrors: errs }), null, 1));
    await ctx.close();
  }
  out.pageErrors = errs; out.finished = new Date().toISOString();
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log('errors', errs.length, 'written', outFile);
  await browser.close();
})();

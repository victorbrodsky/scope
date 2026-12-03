// Validation study (c2), secondary aim: read the drift check (Detect) that SCOPE plans for each of the 22 designs of study c, through the
// page's own controls. Usage (from the repository root):
//   export NODE_PATH=$PWD/validation/node_modules
//   node validation/studies/c2-kappa-robustness/scripts/drift_values.js <build.html> <out.json> [ONLY=F01,F12]
// Each design is set as study c's reader sets it (Autonomous, Ordinal output, the design's style, weights, shares, planning table, kappa_w,
// kappa_0, power and reference error; floors, dropout and calibration reservation 0, design effect 1), then Timing = Periodic ongoing
// performance monitoring and the check objective Detect a drift (its default drift margin). The page then plans the test of a drop of
// kappa_w below the validated value: the count n of a periodic check and the critical value c of the planned statistic for a drop, both set
// by its seeded simulation. The script records the published specification and result; it calls no source function to size anything.
const path = require('path'); const fs = require('fs'); const os = require('os'); const crypto = require('crypto');
let chromium; try { chromium = require('playwright').chromium; } catch (_e) { chromium = require('playwright').chromium; }
const cdir = path.resolve('validation/studies/c-weighted-kappa');
const build = process.argv[2], outFile = process.argv[3];
if (!build || !outFile) { console.error('usage: node drift_values.js <build.html> <out.json>'); process.exit(2); }
const D = JSON.parse(fs.readFileSync(path.join(cdir, 'scripts', 'designs.json'), 'utf8'));
const sha = crypto.createHash('sha256').update(fs.readFileSync(build)).digest('hex');
const T = 240000; const near = (a, b, tol) => Math.abs(Number(a) - Number(b)) <= (tol || 1e-9);
(async () => {
  const out = { build: path.basename(build), buildSha256: sha, started: new Date().toISOString(), designs: [] };
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null; const errs = [];
  const browser = await chromium.launch();
  for (const d of D.designs) {
    if (only && !only.includes(d.id)) continue;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(d.id + ': ' + String(e).slice(0, 200)));
    await p.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: T });
    await p.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult, null, { timeout: T }); await p.waitForTimeout(600);
    const set = (n, v) => p.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e && !e.checked) e.click(); return !!e; }, [n, v]);
    const field = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) return false; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [id, v]);
    const shares = D.shares[d.shares];
    await set('outcome', 'ordinal'); await p.waitForTimeout(500);
    await set('style', d.style === 'fda' ? 'fda' : 'cap-gold'); await p.waitForTimeout(700);
    await set('sampling', 'natural'); await p.waitForTimeout(500);
    await field('N', d.K); await p.waitForTimeout(900);
    await p.evaluate(() => { const t = document.getElementById('autoNormalizeToggle'); if (t && t.classList.contains('on')) t.click(); }); await p.waitForTimeout(300);
    for (let i = 0; i < d.K; i++) { await field('compPrev_' + i, shares[i]); await p.waitForTimeout(350); }
    await set('kappaWeight', d.weights); await set('ordinalAgreementModel', d.model); await p.waitForTimeout(300);
    await field('kappa_w', d.kw); await p.waitForTimeout(350); await field('kappa_0', d.k0); await p.waitForTimeout(350);
    await field('power', d.power); await p.waitForTimeout(350);
    for (const [id, v] of [['ordinalFloor', 0], ['diagnosticUnitsFloor', 0], ['diagnosticUnitsTotalCohortFloor', 0], ['dropRate', 0], ['pCalib', 0], ['DEFF', 1]]) { await field(id, v); await p.waitForTimeout(350); }
    await field('epsGrade', d.eps > 0 ? d.eps : 0); await p.waitForTimeout(350);
    await set('timing', 'periodic'); await p.waitForTimeout(900); await set('periodicObjective', 'detect'); await p.waitForTimeout(700);
    for (const [id, v] of [['ordinalFloor', 0], ['diagnosticUnitsFloor', 0], ['diagnosticUnitsTotalCohortFloor', 0], ['dropRate', 0], ['pCalib', 0], ['DEFF', 1]]) { await field(id, v); await p.waitForTimeout(300); }
    await p.evaluate(() => { if (window.SCOPE) window.SCOPE._v946_ordMinTargetEnforce = false; });
    await p.evaluate(() => window.calculate());
    const t0 = Date.now(); let st = 'timeout';
    while (Date.now() - t0 < 900000) { st = await p.evaluate(() => { const o = window._publishedResult._v9322_ordSim; return o ? o.status : 'none'; }); if (st !== 'pending') break; await p.waitForTimeout(250); }
    let r = null, prev = null;
    for (let k = 0; k < 40; k++) { await p.waitForTimeout(1500);
      r = await p.evaluate(() => { const pr = window._publishedResult, o = pr._v9322_ordSim || {}, g = id => (document.getElementById(id) || {}).value, rc = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value;
        return { version: window.SCOPE_VERSION || null, status: pr.status, nTotal: pr.nTotal, simStatus: o.status, simSkip: o.skip || null, spec: o.spec || null, res: o.res || null,
          fields: { timing: rc('timing'), objective: rc('periodicObjective'), driftDelta: g('driftDelta'), style: rc('style'), sampling: rc('sampling'), weights: rc('kappaWeight'), model: rc('ordinalAgreementModel'),
            kappa_w: g('kappa_w'), kappa_0: g('kappa_0'), power: g('power'), N: g('N'), epsGrade: g('epsGrade'), alpha: g('alpha'), ordinalFloor: g('ordinalFloor'), diagnosticUnitsFloor: g('diagnosticUnitsFloor'), diagnosticUnitsTotalCohortFloor: g('diagnosticUnitsTotalCohortFloor'), DEFF: g('DEFF') },
          total: (document.getElementById('nTotal') || {}).innerText, methods: (document.getElementById('methodsParagraphText') || {}).innerText || '' }; });
      const key = JSON.stringify([r.simStatus, r.res && r.res.n, r.res && r.res.crit, r.total]); if (key === prev && r.simStatus !== 'pending') break; prev = key; }
    const f = r.fields, sp = r.spec || {}, bad = [];
    const want = { timing: 'periodic', objective: 'detect', style: d.style === 'fda' ? 'fda' : 'cap-gold', sampling: 'natural', weights: d.weights, model: d.model };
    for (const k of Object.keys(want)) if (f[k] !== want[k]) bad.push(k + '=' + f[k]);
    for (const [k, v] of [['kappa_w', d.kw], ['N', d.K], ['epsGrade', d.eps], ['ordinalFloor', 0], ['diagnosticUnitsFloor', 0], ['diagnosticUnitsTotalCohortFloor', 0], ['DEFF', 1]]) if (!near(f[k], v)) bad.push(k + '=' + f[k]);
    if (!(Array.isArray(sp.p) && sp.p.length === d.K && sp.p.every((v, i) => near(v, shares[i], 1e-9)))) bad.push('spec.p=' + JSON.stringify(sp.p));
    // the drift check tests a drop from the validated kappa_w (the design's planned value) by the drift margin
    if (!near(sp.kH0, d.kw) || !near(sp.kH1, d.kw - Number(f.driftDelta), 1e-9) || sp.scheme !== d.weights || sp.st !== d.model || !near(sp.eG, d.eps)) bad.push('spec=' + JSON.stringify({ kH0: sp.kH0, kH1: sp.kH1, scheme: sp.scheme, st: sp.st, eG: sp.eG }));
    if (r.simStatus !== 'ok') bad.push('simStatus=' + r.simStatus);
    out.designs.push({ id: d.id, design: d, shares: shares, simWait: st, readAt: new Date().toISOString(), loadAverage1min: os.loadavg()[0], check: { ok: bad.length === 0, mismatches: bad }, version: r.version, simStatus: r.simStatus,
      spec: r.spec, res: r.res, fields: r.fields, total: r.total, nTotal: r.nTotal, methods: r.methods });
    console.log(d.id, st, r.res && r.res.n ? ('n=' + r.res.n + ' crit=' + r.res.crit.toFixed(4) + ' tables=' + (r.res.refTables || []).join('/') + ' mode=' + r.res.mode + ' kH0=' + sp.kH0 + ' kH1=' + sp.kH1 + ' power=' + r.res.power + ' size=' + r.res.size) : JSON.stringify({ st: r.simStatus, skip: r.simSkip }), bad.length ? 'MISMATCH ' + bad.join('; ') : 'ok');
    fs.writeFileSync(outFile, JSON.stringify(Object.assign({}, out, { pageErrors: errs }), null, 1));
    await ctx.close();
  }
  out.pageErrors = errs; out.finished = new Date().toISOString();
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); console.log('errors', errs.length, 'written', outFile);
  await browser.close();
})();

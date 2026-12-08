// Validation study (b): SCOPE's own predictions for the fully crossed reader study at a stated case count, taken from the frozen build
// (SCOPE 93.37) through Playwright by calling the functions the page itself uses.
// Input:  a JSON file with an array of rows {id, J, sigma2_TR, sigma2_eps, cov1, cov2, cov3, c_pilot, N, delta, inference: 'random'|'fixed'}.
// Output: the same rows with
//   random readers: the page's default power (the method its radio "Power of the planned reader test" has checked when the page opens:
//                   the exact power of the planned Obuchowski-Rockette / Hillis analysis), the false-positive rate of that analysis,
//                   the Hillis approximation (powerMethod 'hillis'), the Hillis degrees of freedom and noncentrality, and the same
//                   exact power and false-positive rate taken directly from the page's integral (_v9334_orExactSpec / _v9334_orExactPrep /
//                   _v9334_orExactAt), which must equal the default;
//   fixed readers:  the chi-square(1) power (inference 'fixed').
// With {solve: {target, nMin, nMax, step}} on a row it also returns the smallest N on the grid nMin, nMin + step, ... whose power reaches
// the target, by a scan of every grid count, once with the default power and once with the Hillis approximation, and the count the
// page's own solver (_v9276_orHillisSolveN on the same grid) returns for each method. A design that does not reach the target by nMax is
// marked capped and evaluated at nMax.
// Usage (repository root): node .../b_scope_predict.js <build.html> <in.json> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
(async () => {
  const [build, inF, outF] = process.argv.slice(2);
  const rows = JSON.parse(fs.readFileSync(inF, 'utf8'));
  const browser = await chromium.launch(); const page = await browser.newPage();
  await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 240000 });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof _v9276_orHillisAtN === 'function' && typeof _v9334_orExactPrep === 'function' && typeof _v9276_orHillisSolveN === 'function', null, { timeout: 240000 });
  const out = await page.evaluate((rows) => {
    const ver = (typeof SCOPE_VERSION !== 'undefined') ? SCOPE_VERSION : null;
    const radio = document.querySelector('input[name="readerPowerMethod"]:checked'), dfltMethod = radio ? radio.value : null;
    const base = (r, target) => ({ J: r.J, G: 1, sigma2_TR: r.sigma2_TR, sigma2_eps: r.sigma2_eps, rho_1: r.cov1 / r.sigma2_eps, rho_2: r.cov2 / r.sigma2_eps, rho_3: r.cov3 / r.sigma2_eps,
      alpha2: 0.05, delta: r.delta, power: target || 0.8, inference: r.inference, nested: false, caseNested: null });
    const evalRow = (r, N) => {
      const p = base(r);
      if (r.inference === 'fixed') { const f = _v9276_orHillisAtN(p, r.c_pilot, N); return { status: f.status, power_fixed: f.power, lambda: f.lambda, scope_default: f.power, scope_default_method: 'chi-square (fixed readers)' }; }
      const h = _v9276_orHillisAtN(Object.assign({}, p, { powerMethod: 'hillis' }), r.c_pilot, N);
      const d = _v9276_orHillisAtN(Object.assign({}, p, { powerMethod: dfltMethod, _v9334_withSize: true }), r.c_pilot, N);
      const m = _v9330_orModel(p), P0 = _v9334_orExactPrep(_v9334_orExactSpec(p, r.c_pilot, N, m));
      return { status: d.status, power_hillis: h.power, ddf_hillis: h.ddf, lambda: h.lambda, power_exact: _v9334_orExactAt(P0, p.delta), size_exact: _v9334_orExactAt(P0, 0),
        scope_default: d.power, scope_default_method: d.powerMethod || 'hillis', scope_default_size: (typeof d.sizeExact === 'number') ? d.sizeExact : null, scope_default_power_hillis: (typeof d.powerHillis === 'number') ? d.powerHillis : null };
    };
    const solveRow = (r) => {
      const s = r.solve, o = {};
      const scan = (key) => { for (let N = s.nMin; N <= s.nMax; N += s.step) { const e = evalRow(r, N); if (e[key] >= s.target) return N; } return null; };
      const solver = (method) => { const p = Object.assign(base(r, s.target), method ? { powerMethod: method } : {}); const q = _v9276_orHillisSolveN(p, r.c_pilot, { nMin: s.nMin, nMax: s.nMax, step: s.step });
        return { status: q.status, N: (q.status === 'ok') ? q.N_cases : null, reason: q.reason || null, exactCheck: q.exactCheck || null, hillisCheck: q.hillisCheck || null }; };
      o.N_scan_default = scan('scope_default'); o.solver_default = solver(r.inference === 'fixed' ? null : dfltMethod);
      if (r.inference !== 'fixed') { o.N_scan_hillis = scan('power_hillis'); o.solver_hillis = solver('hillis'); }
      return o;
    };
    return { version: ver, default_method_radio: dfltMethod, rows: rows.map(r => {
      const o = Object.assign({}, r);
      if (r.solve) { Object.assign(o, solveRow(r)); o.capped = (o.N_scan_default == null); o.N = o.capped ? r.solve.nMax : o.N_scan_default; }
      return Object.assign(o, evalRow(r, o.N));
    }) };
  }, rows);
  await browser.close();
  if (out.default_method_radio !== 'exact') { console.error('the page opens with readerPowerMethod = ' + out.default_method_radio + ', not exact'); process.exit(2); }
  out.build = path.basename(build); out.sha256 = crypto.createHash('sha256').update(fs.readFileSync(build)).digest('hex');   // the file that was read
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('SCOPE_VERSION', out.version, 'default method', out.default_method_radio, 'rows', out.rows.length);
})().catch(e => { console.error(e); process.exit(1); });

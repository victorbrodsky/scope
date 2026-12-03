// Study (q): SCOPE 93.36 values that the page does not print for a design of the protocol.
//  q3a: the correlated-correlations formula for ONE reader (the page's own function computeAssistiveContCorrelation with J = 1 and no
//       reader-benefit spread), and its power at the whole-number count (the page's Fisher-z power model).
//  q4:  the page's own exact one-sample binomial design of the covered-case accuracy rule at a fixed covered count.
//  q3b, q3c: the page's reader-study functions for the Assistive claim on the correlation with the reference (six random readers), at the
//       inter-reader correlation measured for the simulation's generator (results/reader-corr-calibration.json, three decimals):
//       q3b the count set by the exact power of the planned test (the page default), q3c the count of the Hillis approximation.
//       Two checks that these calls are what the page computes: at the page default (0.50) they must return the counts the page prints
//       (results/scope-values.json), and with the measured value typed into the page field the page must print the same counts.
// Run from the repository root:  node validation/studies/q-remaining-pathways/scope_functions.js [build]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.resolve('validation/studies/q-remaining-pathways');
const build = (process.argv[2] && process.argv[2] !== '-') ? process.argv[2] : 'pathology-ai-sample-size-calculator.html';
const SHA = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(build))).digest('hex');
(async () => {
  const browser = await chromium.launch({ headless: true }); const out = { build: path.basename(build), build_sha256: SHA };
  const outFile = path.join(HERE, 'results', 'scope-functions.json');
  const open = async () => { const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); await page.route(/^https?:/, r => r.abort());
    await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 600000 }); await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 600000 }); return page; };
  try {
    { const page = await open();
      out.q3a = await page.evaluate(() => {
        const r = computeAssistiveContCorrelation({ alpha: 0.025, alpha2: 0.05, power: 0.90, r_unaided: 0.85, delta_r: 0.05, rho_prior: 0.80, J: 1, rho_reader: 0.5, dropout: 0, k: 2 });
        const h = _v9308_mrrH(0.85, 0.90, 0.80), vf = _v9308_mrrVarFactor(0.85, 0.90, 0.80), n = Math.ceil(r.N_raw - 1e-9);
        const pw = _v9291_mrmcAchievablePower({ kind: 'fisherZ', z_alpha: normInv(1 - 0.05 / 2), variance_factor: vf, mrmc_mult: 1, r_unaided: 0.85 }, n, 0.05);
        return { version: SCOPE_VERSION, status: r.status, N_formula: r.N_raw, N_cases: r.N_cases, n: n, power_at_n: pw, h: h, variance_factor: vf }; });
      console.log('q3a', JSON.stringify(out.q3a));
      // q4: the page's own exact one-sample binomial design for the covered-case accuracy rule at a fixed covered count
      out.q4 = await page.evaluate(() => { const f = (a, pw) => { const d = _v9276_designOneSampleBinomial({ p0: 0.975, p1: 0.99, alpha: a, power: pw, test: 'exact' }); return { status: d.status, n: d.n, c: d.c, size: d.size, power: d.power }; };
        return { version: SCOPE_VERSION, one_row_power80: f(0.05, 0.80), two_rows_power80: f(0.025, 0.80), two_rows_power90: f(0.025, 0.90) }; });
      console.log('q4', JSON.stringify(out.q4)); await page.close(); fs.writeFileSync(outFile, JSON.stringify(out, null, 1)); }
    const calFile = path.join(HERE, 'results', 'reader-corr-calibration.json');
    if (fs.existsSync(calFile)) {
      const cal = JSON.parse(fs.readFileSync(calFile, 'utf8')); const SVv = JSON.parse(fs.readFileSync(path.join(HERE, 'results', 'scope-values.json'), 'utf8'));
      const rho = Math.round(cal.rho_reader * 1000) / 1000;
      const page = await open();
      const r = await page.evaluate((rr) => {
        const solve = (rho, method) => { const q = _v9316_corrOrParams(0.85, 0.90, 0.80, rho, 0.40, 6, 0.05, 0.90), p = Object.assign({}, q.p, { inference: 'random', nested: false, caseNested: null, powerMethod: method });
          const s = _v9276_orHillisSolveN(p, q.c, {}); const ex = s.exactCheck || null;
          // at the solved count: the exact power of the planned test, the power of the Hillis approximation and the model-based false-positive rate, from the page's own
          // evaluator of the planned analysis (the values the methods paragraph prints for either power method)
          const at = _v9276_orHillisAtN(Object.assign({}, p, { powerMethod: 'exact', _v9334_withSize: true }), q.c, s.N_cases);
          return { status: s.status, N_eval: s.N_cases, power_method: method, power_exact_at_n: at.power, power_hillis_at_n: at.powerHillis, size_at_n: at.sizeExact, solver_power_at_n: s.achievedPower,
            solver_exact_check: ex ? { powerExactAtN: ex.powerExactAtN, powerHillisAtN: ex.powerHillisAtN, sizeAtN: ex.sizeAtN } : null,
            power_exact_one_case_fewer: ex ? ex.powerExactBelow : null, N_hillis: ex ? ex.N_hillis : s.N_cases, ddf: s.ddf, sigma2_TR: q.p.sigma2_TR, sigma2_eps: q.p.sigma2_eps, rho_1: q.p.rho_1, rho_2: q.p.rho_2, rho_3: q.p.rho_3, c: q.c, delta_z: q.p.delta, rho_reader: rho }; };
        return { version: SCOPE_VERSION, q3b: solve(rr, 'exact'), q3c: solve(rr, 'hillis'), default_exact: solve(0.5, 'exact'), default_hillis: solve(0.5, 'hillis') }; }, rho);
      // the same value typed into the page field: the evaluable count the page prints under each power method
      const click = async (n, v) => { await page.evaluate(([n, v]) => { const e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (e && !e.disabled && !e.checked) e.click(); }, [n, v]); await page.waitForTimeout(900); };
      const settle = async () => { await page.evaluate(() => window.calculate()); let sig = '', same = 0; const t0 = Date.now();
        while (Date.now() - t0 < 240000 && same < 3) { await page.waitForTimeout(700); const s = await page.evaluate(() => { const P = window._publishedResult; return String(P.nTotal) + '|' + P.status + '|' + P.N_raw; }); if (s === sig) same++; else { sig = s; same = 0; } }
        return page.evaluate(() => { const P = window._publishedResult; const t = ((document.getElementById('methodsParagraphText') || {}).textContent || ''); const m = t.match(/(The Hillis approximation gives [^.]*\.[^.]*\.[^;]*?reach [0-9.]+\.|gives a power of [0-9.]+ at [0-9,]+ evaluable cases \(the approximation states [0-9.]+\) and a model-based probability of [0-9.]+)/);
          return { N_eval: P.N_raw, total: P.nTotal, status: P.status, rho_reader_field: document.getElementById('rho_reader').value, method: (document.querySelector('input[name=readerPowerMethod]:checked') || {}).value, text: m ? m[0] : null,
            exactCheck: JSON.parse(JSON.stringify(_v9334_bindingExact(P) || null)), hillisCheck: JSON.parse(JSON.stringify(_v9335_bindingHillis(P) || null)) }; }); };
      await click('outcome', 'cont-correlation'); await click('mode', 'assistive'); await click('style', 'fda');
      await page.evaluate((v) => { const e = document.getElementById('rho_reader'); e.value = String(v); ['input', 'change', 'blur'].forEach(t => e.dispatchEvent(new Event(t, { bubbles: true }))); }, rho); await page.waitForTimeout(900);
      const typedExact = await settle(); await click('readerPowerMethod', 'hillis'); const typedHillis = await settle();
      await page.close();
      const pe = SVv['q3-reader-corr-random-default'], ph = SVv['q3-reader-corr-random-hillis'];
      const chk = { rho_reader_measured: cal.rho_reader, rho_reader_used: rho, default_exact: r.default_exact, default_hillis: r.default_hillis, page_default_exact_N: pe ? pe.scalars.N_raw : null, page_default_hillis_N: ph ? ph.scalars.N_raw : null, page_typed_exact: typedExact, page_typed_hillis: typedHillis };
      chk.functions_equal_page_at_default = (r.default_exact.N_eval === chk.page_default_exact_N) && (r.default_hillis.N_eval === chk.page_default_hillis_N);
      chk.functions_equal_page_at_measured_value = (r.q3b.N_eval === typedExact.N_eval) && (r.q3c.N_eval === typedHillis.N_eval) && (Number(typedExact.rho_reader_field) === rho);
      // the powers the page prints in its methods paragraph at the typed value (three decimals), for comparison with the function values
      chk.page_typed_exact_text = typedExact.text; chk.page_typed_hillis_text = typedHillis.text;
      // the values the page publishes for the power check of the reader claim at the typed value: these are the stated values of the simulation rows
      const eP = typedExact.exactCheck, hP = typedHillis.hillisCheck;
      chk.page_equals_functions_power = !!(eP && hP) && Math.abs(eP.powerExactAtN - r.q3b.power_exact_at_n) < 1e-9 && Math.abs(hP.powerIntegratedAtN - r.q3c.power_exact_at_n) < 1e-9 && Math.abs(eP.sizeAtN - r.q3b.size_at_n) < 1e-9 && Math.abs(hP.sizeAtN - r.q3c.size_at_n) < 1e-9;
      if (eP) Object.assign(r.q3b, { N_eval: eP.N_exact, power_exact_at_n: eP.powerExactAtN, power_hillis_at_n: eP.powerHillisAtN, size_at_n: eP.sizeAtN, power_exact_one_case_fewer: eP.powerExactBelow, N_hillis: eP.N_hillis, power_exact_at_hillis_n: eP.powerExactAtHillisN, source: 'page (published power check at the typed inter-reader correlation)' });
      if (hP) Object.assign(r.q3c, { N_eval: hP.N, power_exact_at_n: hP.powerIntegratedAtN, power_hillis_at_n: hP.powerHillisAtN, size_at_n: hP.sizeAtN, source: 'page (published power check at the typed inter-reader correlation)' });
      out.q3b = Object.assign(r.q3b, { rho_reader_measured: cal.rho_reader }); out.q3c = Object.assign(r.q3c, { rho_reader_measured: cal.rho_reader }); out.q3_checks = chk;
      console.log('q3b', JSON.stringify(out.q3b)); console.log('q3c', JSON.stringify(out.q3c)); console.log('checks', JSON.stringify(chk));
      fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
    } else console.log('no calibration file yet: q3b, q3c skipped');
  } finally { await browser.close(); }
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });

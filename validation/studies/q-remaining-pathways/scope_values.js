// Study (q): read SCOPE 93.36's own values for every design of the protocol, through the page.
// Each design is set the way a user sets it (radio clicks, typed fields), on a fresh page, with Live CI off.
// Output: results/scope-values.json (full record per design, with the SHA-256 of the build that was read) and a compact line per design on stdout.
// Run from the repository root:
//   node validation/studies/q-remaining-pathways/scope_values.js [build] [idFilter] [outputName]
// build: path of the calculator file (default: the readable build pathology-ai-sample-size-calculator.html); '-' keeps the default.
// outputName: file name inside results/ (default scope-values.json); used to keep the reading of a second build beside the first.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.resolve('validation/studies/q-remaining-pathways');
const build = (process.argv[2] && process.argv[2] !== '-') ? process.argv[2] : 'pathology-ai-sample-size-calculator.html';
const filter = (process.argv[3] && process.argv[3] !== '-') ? new RegExp(process.argv[3]) : null;
const outName = process.argv[4] || 'scope-values.json';
const SHA = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(build))).digest('hex');

// step forms: ['radioName', 'value'] | ['#fieldId', value] | ['cp', rowIndex, 'c_cov'|'A_target'|'lbci'|'W_cov', value] | ['comp', rowIndex, 'compBinSigma'|'compPrev', value]
const SP = ['_v9335_sp', '_v9325_cp', 'per_row_cp_by_idx', 'cp_row_shares', 'metricRowModel'];
const RD = ['assistiveMRMC', 'assistiveContCorrelation', 'readerPowerCheck', 'readerBias'];
const cov = (rows, extra) => { const s = []; rows.forEach(i => { s.push(['cp', i, 'c_cov', 0.8]); (extra || []).forEach(e => s.push(['cp', i, e[0], e[1]])); }); return s; };
const D = [
  // 1. Pearson correlation, Autonomous (Fisher z test)
  { id: 'q1a-corr-fda-default', family: 'Pearson correlation (Fisher z)', steps: [['outcome', 'cont-correlation'], ['style', 'fda']] },
  { id: 'q1b-corr-fda-0.90-vs-0.80', family: 'Pearson correlation (Fisher z)', steps: [['outcome', 'cont-correlation'], ['style', 'fda'], ['#rhoTarget', 0.90], ['#rhoThreshold', 0.80], ['#power', 0.80]] },
  { id: 'q1c-corr-cap-default', family: 'Pearson correlation (Fisher z)', steps: [['outcome', 'cont-correlation'], ['style', 'cap-gold']] },
  { id: 'q1d-corr-fda-rhoref-0.90', family: 'Pearson correlation (Fisher z)', steps: [['outcome', 'cont-correlation'], ['style', 'fda'], ['#rhoRef', 0.90]] },
  // 2. Continuous binned, Autonomous: exact limits of agreement (FDA) and the mean-bias t interval (CAP)
  { id: 'q2a-loa-fda-default', family: 'Limits of agreement (exact)', steps: [['outcome', 'cont-segmented'], ['style', 'fda']], objKeys: ['perBinBreakdown'] },
  { id: 'q2b-loa-fda-sigma4-power80', family: 'Limits of agreement (exact)', steps: [['outcome', 'cont-segmented'], ['style', 'fda'], ['comp', 0, 'compBinSigma', 4], ['comp', 1, 'compBinSigma', 4], ['#power', 0.80]], objKeys: ['perBinBreakdown'] },
  { id: 'q2c-loa-fda-mu0-tol8', family: 'Limits of agreement (exact)', steps: [['outcome', 'cont-segmented'], ['style', 'fda'], ['#mu_d', 0], ['#Delta', 8]], objKeys: ['perBinBreakdown'] },
  { id: 'q2d-bias-cap-default', family: 'Mean bias t interval', steps: [['outcome', 'cont-segmented'], ['style', 'cap-gold']], objKeys: ['perBinBreakdown'] },
  { id: 'q2e-bias-cap-sigma5-W1.5', family: 'Mean bias t interval', steps: [['outcome', 'cont-segmented'], ['style', 'cap-gold'], ['comp', 0, 'compBinSigma', 5], ['comp', 1, 'compBinSigma', 5], ['#delta', 1.5]], objKeys: ['perBinBreakdown'] },
  // 3. Reader study of a continuous output, claim on the Pearson correlation (two correlated correlations; random readers, both power methods)
  { id: 'q3-reader-corr-random-default', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda']], objKeys: RD },
  { id: 'q3-reader-corr-random-hillis', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['readerPowerMethod', 'hillis']], objKeys: RD },
  { id: 'q3-reader-corr-random-cap', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'cap-gold']], objKeys: RD },
  { id: 'q3-reader-corr-random-cap-hillis', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'cap-gold'], ['readerPowerMethod', 'hillis']], objKeys: RD },
  { id: 'q3-hybrid-corr-fda', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'hybrid'], ['style', 'fda']], objKeys: RD },
  { id: 'q3-hybrid-corr-fda-hillis', family: 'Reader study, correlation', steps: [['outcome', 'cont-correlation'], ['mode', 'hybrid'], ['style', 'fda'], ['readerPowerMethod', 'hillis']], objKeys: RD },
  // 4. Selective prediction: claims on the cases the AI answers, sized for the whole design
  { id: 'q4a-sp-one-row', family: 'Selective prediction', steps: [['style', 'cap-gold']].concat(cov([0])), objKeys: SP },
  { id: 'q4b-sp-two-rows', family: 'Selective prediction', steps: [['style', 'cap-gold']].concat(cov([0, 1])), objKeys: SP },
  { id: 'q4c-sp-two-rows-fda-power90', family: 'Selective prediction', steps: [['style', 'fda']].concat(cov([0, 1])), objKeys: SP.concat(['seSpDesign']) },
  { id: 'q4d-sp-natural-cap-0.1-0.9', family: 'Selective prediction', steps: [['style', 'cap-gold'], ['sampling', 'natural'], ['comp', 0, 'compPrev', 0.1], ['comp', 1, 'compPrev', 0.9]].concat(cov([0, 1])), objKeys: SP },
  { id: 'q4e-sp-natural-fda-0.3-0.7', family: 'Selective prediction', steps: [['style', 'fda'], ['sampling', 'natural'], ['comp', 0, 'compPrev', 0.3], ['comp', 1, 'compPrev', 0.7]].concat(cov([0, 1])), objKeys: SP.concat(['seSpDesign']) },
  { id: 'q4f-sp-fda-margin-0.02', family: 'Selective prediction', steps: [['style', 'fda'], ['#delta', 0.02]].concat(cov([0, 1])), objKeys: SP.concat(['seSpDesign']) },
  { id: 'q4g-sp-cap-lower-limit', family: 'Selective prediction', steps: [['style', 'cap-gold'], ['estimationTarget', 'lowerbound'], ['seSpAnalysisInterval', 'exact'], ['#seSpMinAcceptable', 0.90]].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['lowerBoundDesign']) },
  { id: 'q4h-sp-binned-tolerance', family: 'Selective prediction', steps: [['outcome', 'cont-segmented'], ['style', 'cap-gold']].concat(cov([0, 1], [['W_cov', 0.05]])), objKeys: SP.concat(['perBinBreakdown']) },
  { id: 'q4i-sp-binned-default-precision', family: 'Selective prediction', steps: [['outcome', 'cont-segmented'], ['style', 'cap-gold']].concat(cov([0, 1])), objKeys: SP.concat(['perBinBreakdown']) },
  // 4 (continued). The FDA-style metric tests (balanced accuracy, MCC, F1) and the per-range test of a binned output, sized for the whole design:
  // designs in which that primary claim sets the cohort
  { id: 'q4j-sp-metric-ba-fda', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'ba']].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['baDesign', '_v9335_baEnum', 'metricDesign']) },
  { id: 'q4l-sp-metric-mcc-fda', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'mcc']].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['metricDesign']) },
  { id: 'q4m-sp-metric-f1-fda', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'f1']].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['metricDesign']) },
  { id: 'q4p-sp-metric-ba-fda-natural', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'ba'], ['sampling', 'natural'], ['comp', 0, 'compPrev', 0.3], ['comp', 1, 'compPrev', 0.7]].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['baDesign', 'metricDesign']) },
  { id: 'q4k-sp-bin-loa-fda', family: 'Selective prediction', steps: [['outcome', 'cont-segmented'], ['style', 'fda']].concat(cov([0, 1], [['A_target', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['perBinBreakdown', '_v9320_binPow']) },
  // 4 (continued). Primary claims that stay planned at the expected covered count, at whole numbers: designs in which such a claim sets the cohort
  { id: 'q4n-sp-expected-auroc-fda', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'auroc'], ['#AUROC_0', 0.92]].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['metricDesign', 'aurocDesign']) },
  { id: 'q4q-sp-expected-auroc-fda-natural', family: 'Selective prediction', steps: [['style', 'fda'], ['perfMetric', 'auroc'], ['#AUROC_0', 0.92], ['sampling', 'natural'], ['comp', 0, 'compPrev', 0.3], ['comp', 1, 'compPrev', 0.7]].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['metricDesign', 'aurocDesign']) },
  // 4 (continued). The periodic drift check of sensitivity and specificity (a binomial rule on the misses), sized for the whole design
  { id: 'q4o-sp-expected-drift-sesp-fda', family: 'Selective prediction', steps: [['style', 'fda'], ['timing', 'periodic']].concat(cov([0, 1], [['lbci', 0.90], ['W_cov', 0.10]])), objKeys: SP.concat(['seSpDesign', 'driftCheckDesign', '_v9309_cadence', '_v9309_driftCheck']) },
  // 5. CAP-style lower-bound target
  { id: 'q5a-lb-wilson', family: 'Lower-bound target', steps: [['style', 'cap-gold'], ['estimationTarget', 'lowerbound'], ['seSpAnalysisInterval', 'wilson'], ['#seSpMinAcceptable', 0.90]], objKeys: ['lowerBoundDesign'] },
  { id: 'q5b-lb-exact', family: 'Lower-bound target', steps: [['style', 'cap-gold'], ['estimationTarget', 'lowerbound'], ['seSpAnalysisInterval', 'exact'], ['#seSpMinAcceptable', 0.90]], objKeys: ['lowerBoundDesign'] },
  { id: 'q5c-lb-exact-0.85-power90', family: 'Lower-bound target', steps: [['style', 'cap-gold'], ['estimationTarget', 'lowerbound'], ['seSpAnalysisInterval', 'exact'], ['#seSpMinAcceptable', 0.85], ['#Se', 0.92], ['#Sp', 0.92], ['#power', 0.90]], objKeys: ['lowerBoundDesign'] },
  // 6. Management decision (McNemar)
  { id: 'q6a-mcnemar-default', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'mgmt-decision'], ['style', 'fda']], objKeys: ['assistiveUno'] },
  { id: 'q6b-mcnemar-pdisc0.10-d0.25-power80', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'mgmt-decision'], ['style', 'fda'], ['#p_discordant', 0.10], ['#delta_discordant', 0.25], ['#power', 0.80]], objKeys: ['assistiveUno'] },
  { id: 'q6c-mcnemar-pdisc0.30-d0.30', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'mgmt-decision'], ['style', 'fda'], ['#p_discordant', 0.30], ['#delta_discordant', 0.30]], objKeys: ['assistiveUno'] },
  // 6 (continued). Hybrid workflow with the management-decision endpoint: one pooled McNemar claim on the patients routed to readers, in one Bonferroni
  // family with the autonomous claim
  { id: 'q6d-hybrid-mcnemar-fda', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['prognosticEndpoint', 'mgmt-decision'], ['style', 'fda']], objKeys: ['hybridPrognostic'], strata: true },
  { id: 'q6e-hybrid-mcnemar-cap', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['prognosticEndpoint', 'mgmt-decision'], ['style', 'cap-gold']], objKeys: ['hybridPrognostic'], strata: true },
  // 6 (continued). The same two plans with Holm selected at the default endpoint before the endpoint is switched to the management decision,
  // where the Multiple-testing correction card is hidden: the stored selection has no effect, so every number equals the plan above
  { id: 'q6f-hybrid-mcnemar-fda-holm-stored', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'fda'], ['multTest', 'holm'], ['prognosticEndpoint', 'mgmt-decision']], objKeys: ['hybridPrognostic'], strata: true },
  { id: 'q6g-hybrid-mcnemar-cap-holm-stored', family: 'Management decision (McNemar)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'cap-gold'], ['multTest', 'holm'], ['prognosticEndpoint', 'mgmt-decision']], objKeys: ['hybridPrognostic'], strata: true },
  // 7. Risk reclassification (IDI, NRI), one stratum so the pooled claim sets the cohort
  { id: 'q7a-idi-one-stratum', family: 'Risk reclassification (IDI)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'delta-idi'], ['style', 'fda'], ['#G_strata', 1]], objKeys: ['assistiveUno'], strata: true },
  { id: 'q7b-idi-one-stratum-d0.03-power80', family: 'Risk reclassification (IDI)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'delta-idi'], ['style', 'fda'], ['#G_strata', 1], ['#delta_idi', 0.03], ['#power', 0.80]], objKeys: ['assistiveUno'], strata: true },
  { id: 'q7c-nri-one-stratum', family: 'Risk reclassification (NRI)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'delta-nri'], ['style', 'fda'], ['#G_strata', 1]], objKeys: ['assistiveUno'], strata: true },
  { id: 'q7d-nri-one-stratum-d0.15-power80', family: 'Risk reclassification (NRI)', steps: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['prognosticEndpoint', 'delta-nri'], ['style', 'fda'], ['#G_strata', 1], ['#delta_nri', 0.15], ['#power', 0.80]], objKeys: ['assistiveUno'], strata: true },
  // 8. Three classes, one-vs-rest Se/Sp, Bonferroni
  { id: 'q8a-three-class-fda', family: 'Three classes (one-vs-rest)', steps: [['style', 'fda'], ['#N', 3]], objKeys: ['seSpDesign', 'multiplicity'] },
  // 10. Reader study of a continuous output, claim on the difference in mean signed error, and its periodic drift check
  { id: 'q10a-rb-random-6', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias']], objKeys: RD },
  { id: 'q10b-rb-random-6-hillis', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias'], ['readerPowerMethod', 'hillis']], objKeys: RD },
  { id: 'q10c-rb-random-5', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias'], ['#n_readers', 5]], objKeys: RD },
  { id: 'q10d-rb-random-4', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias'], ['#n_readers', 4]], objKeys: RD },
  { id: 'q10e-rb-fixed-6', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias'], ['readerInference', 'fixed']], objKeys: RD },
  { id: 'q10f-rb-random-6-cap', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'cap-gold'], ['correlationEstimand', 'reader-bias']], objKeys: RD },
  { id: 'q10g-rb-periodic-drift', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'fda'], ['correlationEstimand', 'reader-bias'], ['timing', 'periodic']], objKeys: RD.concat(['_v9309_cadence']) },
  { id: 'q10h-rb-periodic-drift-cap', family: 'Reader study, mean signed error', steps: [['outcome', 'cont-correlation'], ['mode', 'assistive'], ['style', 'cap-gold'], ['correlationEstimand', 'reader-bias'], ['timing', 'periodic']], objKeys: RD.concat(['_v9309_cadence']) },
];

(async () => {
  const browser = await chromium.launch({ headless: true }); const all = {};
  const outFile = path.join(HERE, 'results', outName);
  if (filter && fs.existsSync(outFile)) Object.assign(all, JSON.parse(fs.readFileSync(outFile, 'utf8')));
  try {
    for (const d of D) {
      if (filter && !filter.test(d.id)) continue;
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
      await page.route(/^https?:/, r => r.abort());
      await page.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 600000 });
      await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 600000 });
      const stepErrors = [];
      for (const st of d.steps) {
        try {
          await page.evaluate((st) => {
            const fire = (e, v) => { e.value = String(v); ['input', 'change', 'blur'].forEach(t => e.dispatchEvent(new Event(t, { bubbles: true }))); };
            if (st[0] === 'cp') { const row = document.querySelectorAll('#compositionRows .composition-row')[st[1]]; const cell = row && row.querySelector('.comp-cp-cell[data-field="' + st[2] + '"] input, input[data-field="' + st[2] + '"]'); if (!cell) throw new Error('no coverage cell ' + st[2] + ' in row ' + st[1]); fire(cell, st[3]); }
            else if (st[0] === 'comp') { const e = document.getElementById(st[2] + '_' + st[1]); if (!e) throw new Error('no composition field ' + st[2] + '_' + st[1]); fire(e, st[3]); }
            else if (st[0][0] === '#') { const e = document.getElementById(st[0].slice(1)); if (!e) throw new Error('no field ' + st[0]); fire(e, st[1]); }
            else { const e = document.querySelector('input[name="' + st[0] + '"][value="' + st[1] + '"]'); if (!e) throw new Error('no radio ' + st[0] + '=' + st[1]); if (e.disabled) throw new Error('disabled radio ' + st[0] + '=' + st[1]); if (!e.checked) e.click(); }
          }, st);
        } catch (e) { stepErrors.push(String(e).slice(0, 160)); }
        await page.waitForTimeout(700);
      }
      // calculate, then poll until two consecutive readings of the published total and status agree (no fixed wait is trusted)
      await page.evaluate(() => window.calculate());
      let sig = '', same = 0; const t0 = Date.now();
      while (Date.now() - t0 < 240000 && same < 3) { await page.waitForTimeout(700); const s = await page.evaluate(() => { const P = window._publishedResult; return String(P.nTotal) + '|' + P.status + '|' + ((document.getElementById('nTotal') || {}).textContent || '').trim(); }); if (s === sig) same++; else { sig = s; same = 0; } }
      const rec = await page.evaluate((d) => {
        const vis = e => { const r = e.getBoundingClientRect(); return r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
        const P = window._publishedResult, o = { id: d.id, family: d.family, version: SCOPE_VERSION, nTotal: P.nTotal, status: P.status, reasons: (P.statusReasons || []).map(x => x.code), reasonText: (P.statusReasons || []).map(x => String(x.message || '').slice(0, 400)) };
        o.radios = {}; document.querySelectorAll('input[type=radio]:checked').forEach(e => { const l = e.closest('label'); if (l && vis(l)) o.radios[e.name] = e.value; });
        o.inputs = {}; document.querySelectorAll('#section-02 input[type=number], #section-02 input[type=text]').forEach(e => { if (e.id && vis(e) && !e.id.startsWith('cicfg')) o.inputs[e.id] = e.value; });
        o.methods = ((document.getElementById('methodsParagraphText') || {}).textContent || '').split('References for the calculations')[0];
        o.formula = (document.getElementById('formulaText') || {}).textContent || '';
        o.scalars = {}; for (const k of Object.keys(P)) { const v = P[k]; if (v != null && typeof v !== 'object' && typeof v !== 'function' && !/^formula|^_calcGen/.test(k)) o.scalars[k] = v; }
        o.obj = {}; for (const k of (d.objKeys || [])) { try { o.obj[k] = JSON.parse(JSON.stringify(P[k] === undefined ? null : P[k])); } catch (e) { o.obj[k] = String(e); } }
        // the power check of the reader claim that sets the count (the exact power of the planned test, or the report of a count set by the Hillis approximation), as the page publishes it
        try { o.readerPowerCheck = { exact: JSON.parse(JSON.stringify(_v9334_bindingExact(P) || null)), hillis: JSON.parse(JSON.stringify(_v9335_bindingHillis(P) || null)) }; } catch (e) { o.readerPowerCheck = { error: String(e) }; }
        o.composition = JSON.parse(JSON.stringify(window.classComposition || []));
        if (d.strata) o.strata = JSON.parse(JSON.stringify((window.SCOPE && window.SCOPE.strataState) || null));
        // the stored Multiple-testing correction (checked radio, visible or not) and the correction the calculation uses
        o.multTestStored = (document.querySelector('input[name="multTest"]:checked') || {}).value || null;
        try { o.multTestUsed = readInputs().multTest; } catch (e) { o.multTestUsed = String(e).slice(0, 80); }
        o.cards = {}; ['nTotal', 'nPerClass', 'nTotalSub', 'stickyTotalValue'].forEach(id => { const e = document.getElementById(id); if (e) o.cards[id] = e.textContent.trim().slice(0, 200); });
        return o; }, d);
      rec.stepErrors = stepErrors; rec.pageErrors = errors; rec.build = path.basename(build); rec.build_sha256 = SHA;
      all[d.id] = rec;
      console.log(d.id + ' | total ' + rec.nTotal + ' | card ' + rec.cards.nTotal + ' | ' + rec.status + (rec.reasons.length ? ' [' + rec.reasons.join(' ') + ']' : '') + (stepErrors.length ? ' | STEP ERRORS ' + stepErrors.join('; ') : '') + (errors.length ? ' | PAGE ERRORS ' + errors.join('; ') : ''));
      await page.close();
      fs.writeFileSync(outFile, JSON.stringify(all, null, 1));
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });

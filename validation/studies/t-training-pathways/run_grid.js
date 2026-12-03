// Aim 2: SCOPE's side of the independent numerical check. For every design of the grid it records the inputs the page read
// (readInputs()) and the Total the page published and displayed; independent_training.R then recomputes each row from the formula.
// Usage: node run_grid.js [build] [blocks]
//   build: pathology-ai-sample-size-calculator.html (default, the readable build) | index.html ; blocks: A,B,C,D,E,F,G (default all)
// Each block is written to results/grid-scope-<X>.csv as soon as it is complete; after every run all block files present are merged,
// in the order A to G and with consecutive ids, into results/grid-scope.csv (the file independent_training.R and simulate_observed_events.R read).
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, setField, READABLE, buildKind, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const ALL = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const blocks = (process.argv[3] || ALL.join(',')).split(',');
const rec = recordBuild('run_grid.js ' + blocks.join(','), build);
const PHASES = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
const rows = []; let id = 0;
const RES = path.join(__dirname, 'results'), suffix = buildKind(build) === 'minified' ? '-minified' : '';
const esc = v => (v == null) ? '' : (/[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
const colsOf = () => Object.keys(rows[0]).filter(k => k !== 'id' && k !== 'block' && k !== 'note' && k !== 'blockKey');
// write one finished block to its own file
function writeBlock(b) {
  const rb = rows.filter(r => r.blockKey === b); if (!rb.length) return;
  const cols = colsOf();
  fs.writeFileSync(path.join(RES, 'grid-scope-' + b + suffix + '.csv'), ['block,note,' + cols.join(',')].concat(rb.map(r => [esc(r.block), esc(r.note)].concat(cols.map(c => esc(r[c]))).join(','))).join('\n') + '\n');
  console.log('wrote results/grid-scope-' + b + suffix + '.csv', rb.length, 'rows');
}

// set fields as a user edit (input + change events), run one calculation, read what the page read and published
async function calc(page, sets, meta) {
  const r = await page.evaluate(async (sets) => {
    for (const [fid, v] of sets) { const e = document.getElementById(fid); if (!e) throw new Error('no field ' + fid); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
    window.calculate();
    await new Promise(res => setTimeout(res, 400));
    window.calculate();
    await new Promise(res => setTimeout(res, 250));
    // poll until the Total card has stopped changing (two equal reads 150 ms apart)
    { let prev = null, same = 0; for (let i = 0; i < 200 && same < 2; i++) { const t = (document.getElementById('nTotal') || {}).textContent; if (t === prev) same++; else { same = 0; prev = t; } await new Promise(res => setTimeout(res, 150)); } }
    const P = window._publishedResult || {}, I = readInputs(), S = (window.SCOPE && window.SCOPE.strataState) || {};
    const card = (document.getElementById('nTotal') || {}).textContent || '';
    const G = Array.isArray(S.weights) ? S.weights.length : 0;
    return {
      phase: I.phase, outcome: I.outcome, sampling: I.sampling, trainingLabels: (P._v9319_tile && P._v9319_tile.labels) || I.trainingLabels,
      nClasses: Array.isArray(I.classComposition) ? I.classComposition.length : 0, prevs: (I.classComposition || []).map(r => r.prev).join(';'),
      Atarget: I.Atarget, kappa_w: I.kappa_w, C_target: I.C_target, lc_alpha: I.lc_alpha, lc_beta: I.lc_beta, pretrainMult: I.pretrainMult, augFactor: I.augFactor,
      modelCapacity: I.modelCapacity, lcFloor: P.lcFloorApplied != null ? P.lcFloorApplied : I.lcFloor, DEFF: I.DEFF, rhoPatch: I.rhoPatch, tilesPerPart: I.tilesPerPart, diagnosticUnitsFloor: I.diagnosticUnitsFloor,
      labelsPerPart: I.labelsPerPart, p_neval: I.p_neval, nNevalCategories: I.n_neval_categories, nNevalPerCat: Number((document.getElementById('nNevalPerCat') || {}).value),
      K_predictors: I.K_predictors, EPV_min: I.EPV_min, prognosticLCScale: I.prognosticLCScale,
      strataW: G ? S.weights.join(';') : '', strataPi: G ? S.piTPerStratum.join(';') : '', eventsEnforce: I.perStratumEventsEnforceToggle === true, eventsTarget: I.perStratumEventsTarget,
      // the censoring the page read: the Censoring field, whether censoring is entered per stratum, and the per-stratum entries
      C_censor: I.C_censor, censoringPerStratum: (G && S.cMode === 'per-stratum') ? true : false, strataC: (G && Array.isArray(S.cPerStratum)) ? S.cPerStratum.join(';') : '',
      // the published prognostic training plan (aim 5 simulates the events these patients observe): whole patients per stratum, the
      // censoring each stratum was planned with, the event-weighted censoring, the event fraction of the training set
      planPatients: (P._prognosticTraining && P._prognosticTraining.strataPlan && Array.isArray(P._prognosticTraining.strataPlan.patients)) ? P._prognosticTraining.strataPlan.patients.join(';') : '',
      planObsRaw: (P._prognosticTraining && P._prognosticTraining.strataPlan) ? P._prognosticTraining.strataPlan.obsRaw : '',
      planC: (P._prognosticTraining && Array.isArray(P._prognosticTraining.censUsed)) ? P._prognosticTraining.censUsed.join(';') : '',
      cBar: P._prognosticTraining ? P._prognosticTraining.cBar_used : '', piT_train: P._prognosticTraining ? P._prognosticTraining.piT_used : '', nTrainSet: P._prognosticTraining ? P._prognosticTraining.nTrain : '', setBy: P.n_train_binding || '',
      perStratumLift: !!(P._prognosticTraining && P._prognosticTraining.perStratumInflation && P._prognosticTraining.perStratumInflation.applied),   // the per-stratum events target raised the events floor
      rileyDevModel: I.rileyDevModel === true, rileyDevR2nag: I.rileyDevR2nag, rileyDevRate: I.rileyDevRate, rileyDevMeanFU: I.rileyDevMeanFU, T_horizon: I.T_horizon,
      contDevModel: I.contDevModel === true, contDevR2adj: I.contDevR2adj, contOutcomeSD: I.contOutcomeSD, contDevMean: I.contDevMean,
      status: P.status, nTotal: P.nTotal, nTotalCard: Number(String(card).replace(/[^0-9.]/g, '')), nPerClass: P.nPerClass, bindingCriterion: P.bindingCriterion || ''
    };
  }, sets);
  r.id = ++id; r.block = meta.block; r.note = meta.note || ''; r.build = rec.build; r.buildSha256 = rec.sha256; r.blockKey = meta.key; rows.push(r);
  return r;
}
async function check(page, id_) { return page.evaluate((i) => { const e = document.getElementById(i); if (e && !e.checked) e.click(); return !!e && e.checked; }, id_); }

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    if (blocks.includes('A')) {
      // A. single-label, enriched: 4 phases x 2 class counts x part / patch labels x 10 target accuracies
      const AT = [0.55, 0.70, 0.80, 0.85, 0.90, 0.93, 0.95, 0.97, 0.98, 0.99];
      for (const phase of PHASES) for (const K of [2, 4]) {
        const page = await openPage(browser, build);
        await setRadio(page, 'phase', phase);
        if (K !== 2) await setField(page, 'N', K);
        for (const labels of ['part', 'tile']) {
          await setRadio(page, 'trainingLabels', labels);
          for (const A of AT) await calc(page, [['Atarget', A]], { key: 'A', block: 'A single-label grid', note: 'K=' + K });
        }
        console.log('A', phase, K, rows.length); await page.close();
      }
    }
    if (blocks.includes('A')) writeBlock('A');
    if (blocks.includes('B')) {
      // B. multi-label, ordinal and binned: enriched and natural (unequal shares), part and patch labels, two targets
      for (const phase of PHASES) for (const outcome of ['multi', 'ordinal', 'cont-segmented']) {
        const page = await openPage(browser, build);
        await setRadio(page, 'outcome', outcome); await setRadio(page, 'phase', phase);
        for (const sampling of ['enriched', 'natural']) {
          await setRadio(page, 'sampling', sampling);
          if (sampling === 'natural') await setField(page, 'compPrev_0', 0.2);
          for (const labels of ['part', 'tile']) {
            await setRadio(page, 'trainingLabels', labels);
            const tf = (outcome === 'ordinal') ? 'kappa_w' : 'Atarget';
            for (const T of (outcome === 'ordinal' ? [0.80, 0.90] : [0.95, 0.90])) await calc(page, [[tf, T]], { key: 'B', block: 'B multi-label, ordinal, binned', note: sampling });
          }
        }
        console.log('B', phase, outcome, rows.length); await page.close();
      }
    }
    if (blocks.includes('B')) writeBlock('B');
    if (blocks.includes('C')) {
      // C. prognostic and continuous (whole range): defaults, one variation each, natural sampling, and the opt-in Riley criteria
      for (const phase of PHASES) {
        let page = await openPage(browser, build);
        await setRadio(page, 'outcome', 'prognostic-time-to-event'); await setRadio(page, 'phase', phase);
        await calc(page, [], { key: 'C', block: 'C prognostic', note: 'defaults' });
        await calc(page, [['C_target', 0.80]], { key: 'C', block: 'C prognostic', note: 'C target 0.80' });
        await calc(page, [['C_target', 0.75], ['K_predictors', 20]], { key: 'C', block: 'C prognostic', note: '20 predictor parameters' });
        await setRadio(page, 'sampling', 'natural');
        await calc(page, [['K_predictors', 10]], { key: 'C', block: 'C prognostic', note: 'natural sampling' });
        await check(page, 'rileyDevModel'); await page.waitForTimeout(500);
        await calc(page, [], { key: 'C', block: 'C prognostic', note: 'natural sampling, Riley 2019 Part II criteria on' });
        await calc(page, [['rileyDevR2nag', 0.30], ['K_predictors', 30]], { key: 'C', block: 'C prognostic', note: 'natural, Riley on, R2_Nag 0.30, 30 parameters' });
        await page.close();
        page = await openPage(browser, build);
        await setRadio(page, 'outcome', 'cont-correlation'); await setRadio(page, 'phase', phase);
        await calc(page, [], { key: 'C', block: 'C continuous', note: 'defaults' });
        await calc(page, [['Atarget', 0.90]], { key: 'C', block: 'C continuous', note: 'target 0.90' });
        await calc(page, [['Atarget', 0.98]], { key: 'C', block: 'C continuous', note: 'target 0.98' });
        await setRadio(page, 'sampling', 'natural');
        await calc(page, [['Atarget', 0.95]], { key: 'C', block: 'C continuous', note: 'natural sampling' });
        await check(page, 'contDevModel'); await page.waitForTimeout(500);
        await calc(page, [], { key: 'C', block: 'C continuous', note: 'natural sampling, Riley 2019 Part I criteria on' });
        await calc(page, [['contDevR2adj', 0.50], ['contDevMean', 10], ['K_predictors', 5]], { key: 'C', block: 'C continuous', note: 'natural, Riley on, R2_adj 0.50, mean 10, 5 parameters' });
        console.log('C', phase, rows.length); await page.close();
      }
    }
    if (blocks.includes('C')) writeBlock('C');
    if (blocks.includes('D')) {
      // D. labeled non-evaluable examples in the training set (p_neval > 0)
      for (const phase of PHASES) {
        const page = await openPage(browser, build);
        await setRadio(page, 'phase', phase);
        await calc(page, [['p_neval', 0.05]], { key: 'D', block: 'D non-evaluable examples', note: 'p_neval 0.05, one failure mode' });
        await calc(page, [['n_neval_categories', 6]], { key: 'D', block: 'D non-evaluable examples', note: 'p_neval 0.05, six failure modes' });
        await calc(page, [['Atarget', 0.80]], { key: 'D', block: 'D non-evaluable examples', note: 'p_neval 0.05, six failure modes, target 0.80' });
        console.log('D', phase, rows.length); await page.close();
      }
    }
    if (blocks.includes('D')) writeBlock('D');
    if (blocks.includes('E')) {
      // E. designs in which the opt-in Riley 2019 Part II criteria set the prognostic training set (a low events-per-parameter floor),
      //    the per-stratum events target, and binned / ordinal designs with four bins or levels
      for (const phase of PHASES) {
        let page = await openPage(browser, build);
        await setRadio(page, 'outcome', 'prognostic-time-to-event'); await setRadio(page, 'phase', phase); await setRadio(page, 'sampling', 'natural');
        await check(page, 'rileyDevModel'); await page.waitForTimeout(500);
        await calc(page, [['EPV_min', 1]], { key: 'E', block: 'E prognostic, Riley criteria binding', note: 'natural, Riley on, EPV 1' });
        await calc(page, [['EPV_min', 1], ['rileyDevR2nag', 0.30], ['K_predictors', 30]], { key: 'E', block: 'E prognostic, Riley criteria binding', note: 'natural, Riley on, EPV 1, R2_Nag 0.30, 30 parameters' });
        await calc(page, [['rileyDevR2nag', 0.10], ['K_predictors', 5], ['rileyDevRate', 0.05], ['rileyDevMeanFU', 5]], { key: 'E', block: 'E prognostic, Riley criteria binding', note: 'natural, Riley on, EPV 1, R2_Nag 0.10, 5 parameters, rate 0.05, follow-up 5 y' });
        await page.close();
        for (const outcome of ['cont-segmented', 'ordinal']) {
          page = await openPage(browser, build);
          await setRadio(page, 'outcome', outcome); await setRadio(page, 'phase', phase); await setField(page, 'N', 4);
          const tf = (outcome === 'ordinal') ? 'kappa_w' : 'Atarget';
          await calc(page, [[tf, outcome === 'ordinal' ? 0.90 : 0.95]], { key: 'E', block: 'E four bins or levels', note: 'enriched' });
          await calc(page, [[tf, 0.97]], { key: 'E', block: 'E four bins or levels', note: 'enriched, target 0.97' });
          await page.close();
        }
        console.log('E', phase, rows.length);
      }
    }
    if (blocks.includes('E')) writeBlock('E');
    if (blocks.includes('F')) {
      // F. prognostic training over the entered range of the events-per-predictor minimum (the field accepts 1 to 1,000): 20, 100, 200,
      //    400 and 1,000 events per predictor parameter at 10 parameters, under enriched and under natural sampling
      for (const phase of PHASES) {
        const page = await openPage(browser, build);
        await setRadio(page, 'outcome', 'prognostic-time-to-event'); await setRadio(page, 'phase', phase);
        for (const sampling of ['enriched', 'natural']) {
          await setRadio(page, 'sampling', sampling);
          for (const epv of [20, 100, 200, 400, 1000]) await calc(page, [['EPV_min', epv]], { key: 'F', block: 'F prognostic, events per predictor 20 to 1,000', note: sampling + ', ' + epv + ' events per predictor parameter' });
        }
        console.log('F', phase, rows.length); await page.close();
      }
    }
    if (blocks.includes('F')) writeBlock('F');
    if (blocks.includes('G')) {
      // G. censoring in prognostic training (the events floor counts the events observed after censoring): the Censoring field at 0 and at
      //    0.30, censoring entered per stratum (0.05, 0.10, 0.30: the toggle, then the three cells of the strata table, as a user edits
      //    them), and the per-stratum events target switched on at 100 events; under enriched and under natural sampling
      const tog = (page, id) => page.evaluate((i) => { const e = document.getElementById(i); if (!e) return 'missing'; e.click(); return 'ok'; }, id);
      for (const phase of PHASES) for (const sampling of ['enriched', 'natural']) {
        const page = await openPage(browser, build);
        await setRadio(page, 'outcome', 'prognostic-time-to-event'); await setRadio(page, 'phase', phase); await setRadio(page, 'sampling', sampling);
        const blk = 'G prognostic, censoring';
        await calc(page, [['C_censor', 0]], { key: 'G', block: blk, note: sampling + ', censoring 0' });
        await calc(page, [['C_censor', 0.30]], { key: 'G', block: blk, note: sampling + ', censoring 0.30' });
        await setField(page, 'C_censor', 0.10);
        if (await page.evaluate(() => window.SCOPE.strataState.cMode) !== 'per-stratum') await tog(page, 'cModeToggle');
        await page.waitForTimeout(700);
        for (const [i, v] of [[0, 0.05], [1, 0.10], [2, 0.30]]) {
          await page.evaluate(([i, v]) => { const e = document.querySelector('#strataTableBody input[data-field="c"][data-idx="' + i + '"]'); if (!e) throw new Error('no censoring cell ' + i); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [i, v]);
          await page.waitForTimeout(600);
        }
        const r3 = await calc(page, [], { key: 'G', block: blk, note: sampling + ', censoring per stratum 0.05 / 0.10 / 0.30' });
        if (!r3.censoringPerStratum || r3.strataC !== '0.05;0.1;0.3') throw new Error('per-stratum censoring not applied: ' + r3.strataC);
        await tog(page, 'cModeToggle'); await page.waitForTimeout(700);
        await setField(page, 'perStratumEventsTarget', 100);
        if (await page.evaluate(() => document.getElementById('perStratumEventsEnforceToggle').getAttribute('aria-pressed')) !== 'true') await tog(page, 'perStratumEventsEnforceToggle');
        await page.waitForTimeout(700);
        const r4 = await calc(page, [], { key: 'G', block: blk, note: sampling + ', per-stratum events target 100 switched on' });
        if (!r4.eventsEnforce || r4.censoringPerStratum) throw new Error('per-stratum events target not applied');
        console.log('G', phase, sampling, rows.length); await page.close();
      }
    }
    if (blocks.includes('G')) writeBlock('G');
  } finally { await browser.close(); }
  // merge: every block file present, in order, with consecutive ids
  let header = null, n = 0; const lines = [];
  for (const b of ALL) {
    const f = path.join(RES, 'grid-scope-' + b + suffix + '.csv'); if (!fs.existsSync(f)) continue;
    const L = fs.readFileSync(f, 'utf8').split('\n').filter(x => x.length);
    if (!header) header = 'id,' + L[0]; else if ('id,' + L[0] !== header) throw new Error('block ' + b + ' has other columns than the blocks before it');
    for (const x of L.slice(1)) lines.push((++n) + ',' + x);
  }
  fs.writeFileSync(path.join(RES, 'grid-scope' + suffix + '.csv'), [header].concat(lines).join('\n') + '\n');
  console.log('merged results/grid-scope' + suffix + '.csv', n, 'rows');
})();

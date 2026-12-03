// Aim 3: sensitivity of the training Total to the illustrative constants and modifiers, single-label design at the page defaults, and
// the planning interval SCOPE reports (500 draws, the page's seed 42 and 0.025 tails).
// Usage: node run_sensitivity.js [build]
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, READABLE, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const rec = recordBuild('run_sensitivity.js', build);
const PHASES = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
const rows = [], fig = [], priors = [];

async function calc(page, sets) {
  return page.evaluate(async (sets) => {
    for (const [fid, v] of sets) { const e = document.getElementById(fid); if (!e) throw new Error('no field ' + fid); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
    window.calculate(); await new Promise(res => setTimeout(res, 400)); window.calculate(); await new Promise(res => setTimeout(res, 250));
    // poll until the Total card has stopped changing (two equal reads 150 ms apart)
    { let prev = null, same = 0; for (let i = 0; i < 200 && same < 2; i++) { const t = (document.getElementById('nTotal') || {}).textContent; if (t === prev) same++; else { same = 0; prev = t; } await new Promise(res => setTimeout(res, 150)); } }
    const P = window._publishedResult || {}, I = readInputs();
    return { total: Number(String((document.getElementById('nTotal') || {}).textContent || '').replace(/[^0-9.]/g, '')), nTotal: P.nTotal, perClass: P.nPerClass, status: P.status,
      Atarget: I.Atarget, lc_alpha: I.lc_alpha, lc_beta: I.lc_beta, pretrainMult: I.pretrainMult, augFactor: I.augFactor, modelCapacity: I.modelCapacity, rhoPatch: I.rhoPatch, tilesPerPart: I.tilesPerPart,
      labels: (P._v9319_tile && P._v9319_tile.labels) || '', fPatch: P._v9319_tile ? P._v9319_tile.factor : null, lcFloor: P.lcFloorApplied, DEFF: I.DEFF };
  }, sets);
}
// the page's own Monte-Carlo engine with the page's own arguments (K from the draws field, seed 42, tail 0.025), run on the page thread
async function mc(page) {
  return page.evaluate(() => {
    const I = readInputs(), prior = _v9307_designPriorSpec(I), extras = _v9307_designExtras(I), K = _v9296_mcIterations();
    const r = _v9307_mcLoop(I, prior, K, 42, 0.025, extras, true);
    return { K: K, lo: r.lo, median: r.median, hi: r.hi, status: r.status, counts: r.counts || null,
      prior: Object.keys(prior).map(k => ({ field: k, distribution: prior[k].distribution, cv: prior[k].cv, scale: prior[k].scale, pilotN: prior[k].pilotN || null, clampLo: prior[k].clampLo, clampHi: prior[k].clampHi })) };
  });
}
// the interval as the page shows it: press the Total marker (Live CI off, so the run is on the page) and poll until the Monte-Carlo lands
async function shownInterval(page) {
  await page.evaluate(() => { window.calculate(); });
  await page.waitForFunction(() => { const b = document.getElementById('scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous); return !!b && !b.disabled; }, null, { timeout: 240000 }).catch(() => {});
  const clicked = await page.evaluate(() => { const b = document.getElementById('scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous); if (!b || b.disabled) return false; b.click(); return true; });
  if (!clicked) return { clicked: false };
  await page.waitForFunction(() => { const p = window._publishedResult && window._publishedResult._v9307_planningInterval; return p && p.kind === 'monte-carlo'; }, null, { timeout: 600000 });
  return page.evaluate(() => { const p = window._publishedResult._v9307_planningInterval; return { clicked: true, lo: p.lo, median: p.median, hi: p.hi, status: p.status, K: p.K, seed: p.seed, counts: p.counts, priorFields: p.priorFields,
    text: (document.getElementById('nTotalCIValue') || {}).textContent || '', sticky: (document.getElementById('stickyTotalCIValue') || {}).textContent || '' }; });
}
const add = (phase, group, what, value, r, base) => rows.push({ phase, group, varied: what, value, total: r.total, per_class_unrounded: r.perClass, base_total: base, change_pct: base ? +(100 * (r.total / base - 1)).toFixed(2) : '', status: r.status,
  Atarget: r.Atarget, lc_alpha: r.lc_alpha, lc_beta: r.lc_beta, tau: r.pretrainMult, f_aug: r.augFactor, M_cap: r.modelCapacity, labels: r.labels, rho_patch: r.rhoPatch, patches_per_part: r.tilesPerPart, f_patch: r.fPatch, lc_min: r.lcFloor, DEFF: r.DEFF });

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const phase of PHASES) {
      const page = await openPage(browser, build);
      await setRadio(page, 'phase', phase);
      const b = await calc(page, []); const base = b.total, a0 = b.lc_alpha, b0 = b.lc_beta, tau0 = b.pretrainMult, f0 = b.augFactor, lab0 = b.labels;
      add(phase, 'defaults', 'none', '', b, base);
      // the interval the page shows at the defaults, and the same engine called directly
      const shown = await shownInterval(page); const direct = await mc(page);
      priors.push({ phase, total: base, shown, direct });
      console.log(phase, 'base', base, 'shown', JSON.stringify(shown).slice(0, 200), 'direct', direct.lo, direct.hi);
      // (a) the learning-curve constants, each by -20% and +20%
      for (const m of [0.8, 1.2]) { add(phase, 'a: learning-curve constants', 'alpha_LC x ' + m, +(a0 * m).toFixed(6), await calc(page, [['lc_alpha', +(a0 * m).toFixed(6)]]), base); }
      await calc(page, [['lc_alpha', a0]]);
      for (const m of [0.8, 1.2]) { add(phase, 'a: learning-curve constants', 'beta_LC x ' + m, +(b0 * m).toFixed(6), await calc(page, [['lc_beta', +(b0 * m).toFixed(6)]]), base); }
      await calc(page, [['lc_beta', b0]]);
      // (b) the target accuracy, with the planning interval at each value (figure data)
      for (const A of [0.80, 0.85, 0.90, 0.92, 0.94, 0.95, 0.96, 0.97, 0.98, 0.99]) {
        const r = await calc(page, [['Atarget', A]]); if (A >= 0.90) add(phase, 'b: target accuracy', 'A_target', A, r, base);
        const m = await mc(page); fig.push({ phase, target_accuracy: A, total: r.total, interval_lower: m.lo, interval_median: m.median, interval_upper: m.hi, interval_status: m.status, draws: m.K, seed: 42, drawn_inputs: m.prior.map(p => p.field).join(';'), binding: (r.perClass <= r.lcFloor * r.DEFF * (r.fPatch || 1) + 1e-6) ? 'learning-curve minimum' : 'learning curve' });
      }
      await calc(page, [['Atarget', 0.95]]);
      // (c) labels on patches instead of one label per part, at three patch correlations (100 annotated patches per part)
      await setRadio(page, 'trainingLabels', 'part'); add(phase, 'c: training labels', 'one label per part', '', await calc(page, []), base);
      await setRadio(page, 'trainingLabels', 'tile');
      for (const rho of [0.1, 0.5, 0.84, 0.9]) add(phase, 'c: training labels', 'labels on patches, rho_patch', rho, await calc(page, [['rhoPatch', rho]]), base);
      for (const mm of [10, 1000]) add(phase, 'c: training labels', 'labels on patches, rho_patch 0.5, patches per part', mm, await calc(page, [['rhoPatch', 0.5], ['tilesPerPart', mm]]), base);
      await calc(page, [['rhoPatch', 0.84], ['tilesPerPart', 100]]); await setRadio(page, 'trainingLabels', lab0);
      // (d) the augmentation factor over its range, and the pretraining multiplier (read in the fine-tuning phases only)
      for (const f of [1, 2, 4, 8, 20]) add(phase, 'd: augmentation factor', 'f_aug', f, await calc(page, [['augFactor', f]]), base);
      await calc(page, [['augFactor', f0]]);
      for (const t of [0.01, 0.25, 0.5, 0.75, 1.0]) add(phase, 'd: pretraining multiplier', 'tau', t, await calc(page, [['pretrainMult', t]]), base);
      await calc(page, [['pretrainMult', tau0]]);
      for (const mc_ of [1.0, 1.5, 3.0]) add(phase, 'e: model capacity (a design choice)', 'M_cap', mc_, await calc(page, [['modelCapacity', mc_]]), base);
      console.log(phase, 'rows', rows.length); await page.close();
    }
  } finally { await browser.close(); }
  const esc = v => (v == null) ? '' : (/[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  const csv = (arr) => { const c = Object.keys(arr[0]); return [c.join(',')].concat(arr.map(r => c.map(k => esc(r[k])).join(','))).join('\n') + '\n'; };
  fs.writeFileSync(path.join(__dirname, 'sensitivity.csv'), csv(rows));
  fs.writeFileSync(path.join(__dirname, 'figure-data.csv'), csv(fig));
  priors.forEach(x => { x.build = rec.build; x.buildSha256 = rec.sha256; });
  fs.writeFileSync(path.join(__dirname, 'results', 'planning-interval-defaults.json'), JSON.stringify(priors, null, 1));
  console.log('wrote sensitivity.csv', rows.length, 'figure-data.csv', fig.length);
})();

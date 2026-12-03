// Aim 1, prognostic training: what the Results cards of a prognostic training design show, and whether they agree with each other.
// Four designs per phase (16), each on a fresh page: the page defaults (enriched sampling; the events floor sets the training set);
// natural sampling with the Riley 2019 Part II criteria on and 1 event per predictor parameter (the Riley criteria set it); natural
// sampling with 1 event per predictor parameter and a target concordance index of 0.90 (the learning curve sets it where its term is the
// largest); the page defaults with censoring entered per stratum (0.05, 0.10, 0.30). Recorded: every Results card shown (label, value,
// unit line, the interval text), the per-stratum table, the published plan (Total, the term that sets the training set, the patients,
// events and observed events of each stratum), then the same cards after the marker of the Total has been pressed (the page's Monte
// Carlo planning interval: 500 draws, seed 42), and the 500 draws reproduced by calling the page's own draw functions in a loop with the
// page's seed and prior (per draw: state, Total, training events, non-events, training-set size, EPV achieved), beside a direct call of
// the page's engine (protocol.md, amendment of 2026-11-26).
// Usage: node run_prog_cards.js [build]   (default: the readable build)            -> results/prognostic-training-cards.json
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, setField, READABLE, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const rec = recordBuild('run_prog_cards.js', build);
const PHASES = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
const DESIGNS = [
  { key: 'defaults', note: 'page defaults (enriched sampling, 10 parameters, 20 events per parameter)', sampling: null, riley: false, fields: [] },
  { key: 'riley', note: 'natural sampling, Riley 2019 Part II criteria on, 1 event per parameter', sampling: 'natural', riley: true, fields: [['EPV_min', 1]] },
  { key: 'curve', note: 'natural sampling, 1 event per parameter, target concordance index 0.90', sampling: 'natural', riley: false, fields: [['EPV_min', 1], ['C_target', 0.90]] },
  { key: 'cper', note: 'page defaults with censoring entered per stratum (0.05, 0.10, 0.30)', sampling: null, riley: false, fields: [], cPer: [0.05, 0.10, 0.30] }];

// every Results card shown, the Total's planning interval, the per-stratum table and the published plan
const readAll = (page) => page.evaluate(async () => {
  window.calculate(); await new Promise(r => setTimeout(r, 400));
  { let prev = null, same = 0; for (let i = 0; i < 300 && same < 2; i++) { const t = Array.from(document.querySelectorAll('#section-04 .number-card')).map(c => (c.innerText || '').length).join(',') + '|' + ((document.getElementById('methodsParagraphText') || {}).textContent || '').length; if (t === prev) same++; else { same = 0; prev = t; } await new Promise(r => setTimeout(r, 200)); } }
  const shown = e => !!e && e.getBoundingClientRect().height > 0;
  const T = e => e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '';
  const cards = [];
  document.querySelectorAll('#section-04 .number-card').forEach(c => {
    if (!shown(c)) return;
    const ciE = Array.from(c.querySelectorAll('[id$="CIValue"], [id$="CiValue"], .ci-value')).filter(e => shown(e) && e.tagName !== 'BUTTON' && !/^scopeMc/.test(e.id || ''))[0]; const ci = ciE ? T(ciE) : null; const mk = ciE ? c.querySelector('button[data-target-ci-id="' + ciE.id + '"], #scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous) : null;
    cards.push({ id: c.id || null, label: T(c.querySelector('.label')).replace(/\?/g, '').trim(), value: T(c.querySelector('.value')), unit: T(c.querySelector('.unit')), sub: T(c.querySelector('.sub')), interval: ci, marker: mk ? T(mk) : null, text: T(c).slice(0, 700) });
  });
  const P = window._publishedResult || {}, pt = P._prognosticTraining || {}, pi = P._v9307_planningInterval || null;
  const tb = document.getElementById('perStratumEventsBreakdownBody'); let table = null;
  if (tb && shown(tb)) { const t = tb.querySelector('table'); if (t) table = { head: Array.from(t.querySelectorAll('thead th')).map(T), rows: Array.from(t.querySelectorAll('tbody tr')).map(tr => Array.from(tr.querySelectorAll('td, th')).map(T)) }; }
  const I = readInputs();
  return { status: P.status, nTotal: P.nTotal, n_train_binding: P.n_train_binding || null, n_train_raw: P.n_train_raw, n_events_min: P.n_events_min, totalDeliveredEvents: P._totalDeliveredEvents,
    prog: { nLC: pt.nLC, nEPV: pt.nEPV, nTrain: pt.nTrain, nTrain_sumCeils: pt.nTrain_sumCeils, nTrainPre: pt.nTrainPre, binding: pt.binding, piT_used: pt.piT_used, K_used: pt.K_used, EPV_used: pt.EPV_used, deffUsed: pt.deffUsed, riley: pt.riley ? { nRiley: pt.riley.nRiley != null ? pt.riley.nRiley : pt.riley.n, binding: pt.riley.binding || null } : null,
      strataPlan: pt.strataPlan ? { events: pt.strataPlan.events, nEvents: pt.strataPlan.nEvents, patients: pt.strataPlan.patients || pt.strataPlan.n || null, piT: pt.strataPlan.piT || null } : null },
    split: (typeof window._v9336_trainSplit === 'function' && P._prognosticTraining) ? (function () { const s = window._v9336_trainSplit(pt, P.nTotal, Number(pt.piT_used) || Number(P.piT_used)); return { T: s.T, E: s.E, N: s.N }; })() : null,
    interval: pi ? { kind: pi.kind || null, lo: pi.lo, hi: pi.hi, status: pi.status || null, K: pi.K || null, seed: pi.seed != null ? pi.seed : null } : null,
    inputs: { sampling: I.sampling, EPV_min: I.EPV_min, K_predictors: I.K_predictors, C_target: I.C_target, rileyDevModel: I.rileyDevModel === true, DEFF: I.DEFF, C_censor: I.C_censor },
    strata: (function () { const S = (window.SCOPE && window.SCOPE.strataState) || {}; return { w: (S.weights || []).map(Number), pi: (S.piTPerStratum || []).map(Number), cMode: S.cMode || null, cPer: (S.cPerStratum || []).map(Number) }; })(),
    plan: { cBar: pt.cBar_used, piObs: pt.piObs_used, censUsed: pt.censUsed || null, nEventsPre: pt.nEventsPre, obs: pt.strataPlan ? pt.strataPlan.obs : null, obsRaw: pt.strataPlan ? pt.strataPlan.obsRaw : null, events: pt.strataPlan ? pt.strataPlan.events : null, patients: pt.strataPlan ? pt.strataPlan.patients : null,
      alloc: (pt.samplingAllocation && Array.isArray(pt.samplingAllocation.perStratum)) ? pt.samplingAllocation.perStratum.map(g => ({ a: g.allocation_frac, e: g.events_frac_of_total, c: g.c, pi: g.piT })) : null },
    cards, table };
});

(async () => {
  const browser = await chromium.launch({ headless: true }); const out = [];
  try {
    for (const phase of PHASES) for (const d of DESIGNS) {
      const page = await openPage(browser, build);
      const set = { outcome: await setRadio(page, 'outcome', 'prognostic-time-to-event'), phase: await setRadio(page, 'phase', phase) };
      if (d.sampling) set.sampling = await setRadio(page, 'sampling', d.sampling);
      if (d.riley) { set.riley = await page.evaluate(() => { const e = document.getElementById('rileyDevModel'); if (e && !e.checked) e.click(); return !!e && e.checked; }); await page.waitForTimeout(500); }
      if (d.cPer) {   // censoring entered per stratum: the toggle, then the three cells of the strata table, as a user edits them
        set.cMode = await page.evaluate(() => { const e = document.getElementById('cModeToggle'); if (!e) return 'missing'; if (window.SCOPE.strataState.cMode !== 'per-stratum') e.click(); return window.SCOPE.strataState.cMode; });
        await page.waitForTimeout(700);
        for (let i = 0; i < d.cPer.length; i++) { set['c' + i] = await page.evaluate(([i, v]) => { const e = document.querySelector('#strataTableBody input[data-field="c"][data-idx="' + i + '"]'); if (!e || e.disabled) return 'missing'; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'ok'; }, [i, d.cPer[i]]); await page.waitForTimeout(600); }
      }
      for (const [id, v] of d.fields) set[id] = await setField(page, id, v);
      const before = await readAll(page);
      // press the marker of the Total (Live CI off, so the Monte Carlo runs on the page) and poll until it lands
      await page.waitForFunction(() => { const b = document.getElementById('scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous); return !!b && !b.disabled; }, null, { timeout: 240000 }).catch(() => {});
      const clicked = await page.evaluate(() => { const b = document.getElementById('scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous); if (!b || b.disabled) return false; b.click(); return true; });
      let after = null, draws = null;
      if (clicked) {
        await page.waitForFunction(() => { const p = window._publishedResult && window._publishedResult._v9307_planningInterval; return p && p.kind === 'monte-carlo'; }, null, { timeout: 900000 }).catch(() => {});
        await page.waitForTimeout(1500);
        after = await page.evaluate(() => {
          const shown = e => !!e && e.getBoundingClientRect().height > 0; const T = e => e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '';
          const cards = []; document.querySelectorAll('#section-04 .number-card').forEach(c => { if (!shown(c)) return; const ciE = Array.from(c.querySelectorAll('[id$="CIValue"], [id$="CiValue"], .ci-value')).filter(e => shown(e) && e.tagName !== 'BUTTON' && !/^scopeMc/.test(e.id || ''))[0]; const ci = ciE ? T(ciE) : null; const mk = ciE ? c.querySelector('button[data-target-ci-id="' + ciE.id + '"], #scopeMcRefineBtn_' + _V9307_TOTAL_KEYS.autonomous) : null; cards.push({ id: c.id || null, label: T(c.querySelector('.label')).replace(/\?/g, '').trim(), value: T(c.querySelector('.value')), interval: ci, marker: mk ? T(mk) : null, sub: T(c.querySelector('.sub')) }); });
          const pi = window._publishedResult._v9307_planningInterval || {};
          return { interval: { kind: pi.kind || null, lo: pi.lo, hi: pi.hi, status: pi.status || null, K: pi.K || null, seed: pi.seed != null ? pi.seed : null }, cards, sticky: T(document.getElementById('stickyTotalCIValue')),
            stickyEvents: T(document.getElementById('stickyPerClassMinCIValue')), stickyEpv: T(document.getElementById('stickyPatientsCIValue')) };
        });
        // the 500 draws reproduced: the page's own perturbation and draw functions in the loop of its engine, with its seed (42), prior and
        // number of draws; per draw the state, the Total, and the training events, non-events and set size (the function every training
        // card reads) and EPV achieved. Beside it a direct call of the page's engine, whose quantiles the reproduction must equal.
        draws = await page.evaluate(() => {
          const I = readInputs(), prior = _v9307_designPriorSpec(I), extras = _v9307_designExtras(I), K = _v9296_mcIterations(), seed = 42, alpha = 0.025;
          const eng = _v9307_mcLoop(readInputs(), prior, K, seed, alpha, extras, true);
          let s = seed >>> 0; const rng = function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s >>> 0) / 4294967296; };
          let sA = ((seed ^ 0x9E3779B9) >>> 0) || 1; const rngAttr = function () { sA ^= sA << 13; sA >>>= 0; sA ^= sA >>> 17; sA ^= sA << 5; sA >>>= 0; return (sA >>> 0) / 4294967296; };
          const base = readInputs(), rows = [];
          for (let i = 0; i < K; i++) {
            let ds, kr = null;
            try { const p = _v9307_perturb(base, prior, rng, rngAttr); const ev = _v9308_evalDraw(p, true); ds = ev.ds; kr = ev.kr; } catch (e) { ds = { state: 'error', n: NaN }; }
            let E = null, N = null, Tn = null, epv = null;
            try { const res = kr.result, pt = res._prognosticTraining; const sp = _v9336_trainSplit(pt, Number(res.nTotal), Number(pt.piT_used) || Number(res.piT_used)); E = sp.E; N = sp.N; Tn = sp.T; epv = Number(res.epv_achieved); } catch (e) { /* recorded as null */ }
            rows.push([ds.state, Number.isFinite(ds.n) ? ds.n : null, E, N, Tn, Number.isFinite(epv) ? epv : null]);
          }
          const ex = {}; Object.keys(eng.extras || {}).forEach(k => { const v = eng.extras[k]; ex[k] = { lo: v.lo, hi: v.hi, status: v.status }; });
          return { K, seed, alpha, columns: ['state', 'total_unrounded', 'events', 'non_events', 'training_set', 'epv_achieved'], rows, engine: { lo: eng.lo, hi: eng.hi, median: eng.median, status: eng.status, extras: ex } };
        });
      }
      const r = { phase, design: d.key, note: d.note, set, before, markerPressed: clicked, after, draws, errors: page._errors.slice(0, 3), build: rec.build, buildSha256: rec.sha256 };
      out.push(r);
      const cv = (rr, re) => ((rr && rr.cards || []).find(c => re.test(c.label)) || {});
      console.log(phase, d.key, JSON.stringify(set), before.status, before.nTotal, before.n_train_binding, '| min events', cv(before, /^MIN TOTAL EVENTS/i).value, '|', cv(before, /^MIN TOTAL EVENTS/i).unit,
        '| events', cv(before, /^TRAINING EVENTS \(POSITIVES\)/i).value, '| non-events', cv(after || before, /^TRAINING NON-EVENTS/i).value, cv(after || before, /^TRAINING NON-EVENTS/i).interval, '| total CI', cv(after || before, /^TRAINING PATIENTS/i).interval, r.errors.length ? 'ERRORS ' + JSON.stringify(r.errors) : '');
      await page.close();
    }
  } finally { await browser.close(); }
  const f = path.join(__dirname, 'results', 'prognostic-training-cards.json');
  fs.writeFileSync(f, JSON.stringify(out, null, 1)); console.log('wrote', f, out.length);
})();

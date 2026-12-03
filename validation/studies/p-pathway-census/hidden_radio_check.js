// Hidden-radio check: a radio group that a design hides is not a choice in that design, so the value the group holds must not
// change the result. For each case page A first selects a non-default value while the group is shown and then moves to a design
// that hides the group; page B reaches the same design on another fresh page without the detour. A and B must display the same
// design and agree in status, Total (full double precision), card, labels, sticky Total, the visible Results cards, the complete
// Active formula, the complete methods paragraph, the timing identifiers of the published result and the options offered.
// Each page is read once its complete view is stable (deferred cards written, planning-interval clause of the methods settled).
// The cases cover every output in every training and fine-tuning phase after Continuous and after Periodic timing (a training
// design has no timing), and the other groups a design can hide (mode, style, sampling, chart method, metric, endpoint, correction).
// Run: node hidden_radio_check.js [--build <html>] [--only training|other|exploratory]
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const ONLY = arg('only', null);
const OUTPUTS = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'];
const TRAIN = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
// each case: first = clicks both pages make first; detour = clicks only page A makes; design = clicks that lead to the design under test
const CASES = [];
for (const o of OUTPUTS) for (const p of TRAIN) for (const t of ['continuous', 'periodic'])
  CASES.push({ set: 'training', id: `timing=${t}, then phase=${p}, output=${o}`, first: o === 'single' ? [] : [['outcome', o]], detour: [['timing', t]], design: [['phase', p]], hidden: 'timing' });
CASES.push(
  { set: 'other', id: 'mode=assistive, then a training phase', first: [], detour: [['mode', 'assistive']], design: [['phase', 'training-wsi']], hidden: 'mode' },
  { set: 'other', id: 'mode=hybrid, then a fine-tuning phase, multi-label', first: [['outcome', 'multi']], detour: [['mode', 'hybrid']], design: [['phase', 'fine-tuning-foundation']], hidden: 'mode' },
  { set: 'other', id: 'mode=hybrid, then a training phase, prognostic output', first: [['outcome', 'prognostic-time-to-event']], detour: [['mode', 'hybrid']], design: [['phase', 'training-cnn']], hidden: 'mode' },
  { set: 'other', id: 'style=fda, then a training phase', first: [], detour: [['style', 'fda']], design: [['phase', 'training-wsi']], hidden: 'style' },
  { set: 'other', id: 'style=cap-gold, then a fine-tuning phase', first: [], detour: [['style', 'cap-gold']], design: [['phase', 'fine-tuning-foundation']], hidden: 'style' },
  { set: 'other', id: 'sampling=natural, then the continuous (whole range) output', first: [], detour: [['sampling', 'natural']], design: [['outcome', 'cont-correlation']], hidden: 'sampling' },
  { set: 'other', id: 'continuous timing with EWMA, then initial timing', first: [], detour: [['timing', 'continuous'], ['continuousMethod', 'ewma']], design: [['timing', 'initial']], hidden: 'continuousMethod' },
  { set: 'other', id: 'continuous timing with the e-process, then periodic timing, FDA-style', first: [['style', 'fda']], detour: [['timing', 'continuous'], ['continuousMethod', 'eprocess']], design: [['timing', 'periodic']], hidden: 'continuousMethod' },
  { set: 'other', id: 'metric=MCC, then the ordinal output', first: [], detour: [['perfMetric', 'mcc']], design: [['outcome', 'ordinal']], hidden: 'perfMetric' },
  { set: 'other', id: 'metric=balanced accuracy, then the continuous (binned) output', first: [], detour: [['perfMetric', 'ba']], design: [['outcome', 'cont-segmented']], hidden: 'perfMetric' },
  { set: 'other', id: 'metric=F1, then the prognostic output', first: [], detour: [['perfMetric', 'f1']], design: [['outcome', 'prognostic-time-to-event']], hidden: 'perfMetric' },
  { set: 'other', id: 'metric=AUPRC, then a training phase', first: [['style', 'cap-gold']], detour: [['perfMetric', 'auprc']], design: [['phase', 'training-wsi']], hidden: 'perfMetric' },
  { set: 'other', id: 'metric=MCC, then a training phase', first: [], detour: [['perfMetric', 'mcc']], design: [['phase', 'training-wsi']], hidden: 'perfMetric' },
  { set: 'other', id: 'Assistive prognostic with the IDI endpoint, then Assistive single-label', first: [['mode', 'assistive']], detour: [['outcome', 'prognostic-time-to-event'], ['prognosticEndpoint', 'delta-idi']], design: [['outcome', 'single']], hidden: 'prognosticEndpoint' },
  { set: 'other', id: 'Hybrid prognostic with the NRI endpoint, then Autonomous prognostic', first: [['outcome', 'prognostic-time-to-event']], detour: [['mode', 'hybrid'], ['prognosticEndpoint', 'delta-nri']], design: [['mode', 'autonomous']], hidden: 'prognosticEndpoint' },
  { set: 'other', id: 'multi-label with Benjamini-Hochberg, then the ordinal output', first: [['style', 'fda']], detour: [['outcome', 'multi'], ['multTest', 'bh-fdr']], design: [['outcome', 'ordinal']], hidden: 'multTest' },
  { set: 'other', id: 'multi-label with Benjamini-Yekutieli, then verification of a SaMD', first: [['style', 'fda'], ['outcome', 'multi']], detour: [['multTest', 'by-fdr']], design: [['phase', 'verification-samd']], hidden: 'multTest' },
  { set: 'other', id: 'single-label with Holm, then Assistive mode', first: [['style', 'fda']], detour: [['multTest', 'holm']], design: [['mode', 'assistive']], hidden: 'multTest' },
  { set: 'other', id: 'single-label with Holm, then a training phase', first: [], detour: [['multTest', 'holm']], design: [['phase', 'training-cnn']], hidden: 'multTest' }
);
// designed after the results of a walk were seen (exploratory; protocol.md): the management-decision endpoint hides the correction card; the correction held from
// another endpoint of the same prognostic reader design must not change it
CASES.push(
  { set: 'exploratory', id: 'Hybrid prognostic, FDA-style, concordance endpoint with Holm, then the management-decision endpoint', first: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'fda']], detour: [['multTest', 'holm']], design: [['prognosticEndpoint', 'mgmt-decision']], hidden: 'multTest' },
  { set: 'exploratory', id: 'Hybrid prognostic, FDA-style, natural sampling, concordance endpoint with Holm, then the management-decision endpoint', first: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'fda'], ['sampling', 'natural']], detour: [['multTest', 'holm']], design: [['prognosticEndpoint', 'mgmt-decision']], hidden: 'multTest' },
  { set: 'exploratory', id: 'Hybrid prognostic, CAP-style, concordance endpoint with Holm, then the management-decision endpoint', first: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'cap-gold']], detour: [['multTest', 'holm']], design: [['prognosticEndpoint', 'mgmt-decision']], hidden: 'multTest' },
  { set: 'exploratory', id: 'Assistive prognostic, FDA-style, concordance endpoint with Holm, then the management-decision endpoint', first: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['style', 'fda']], detour: [['multTest', 'holm']], design: [['prognosticEndpoint', 'mgmt-decision']], hidden: 'multTest' }
);
const doClicks = async (page, list) => { const res = []; for (const [n, v] of list) { const r = await L.click(page, n, v); res.push({ click: n + '=' + v, ok: !!r.ok, why: r.ok ? (r.noop ? 'already selected' : 'clicked') : r.why }); await L.sleep(450); } return res; };
const view = (page) => page.evaluate(() => {
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.width > 0)) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const T = (e) => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  const id = (x) => document.getElementById(x);
  const P = window._publishedResult || {};
  const bar = id('stickyResultsBar');
  let vsTiming = null; try { vsTiming = window._v9253_collectValueSet().inputs.studyDesign.timing.value; } catch (e) {}
  return { nTotal: (typeof P.nTotal === 'number' && !Number.isFinite(P.nTotal)) ? String(P.nTotal) : P.nTotal, status: P.status || null, card: T(id('nTotal')), label: T(id('nTotalLabel')), unit: T(id('nTotalUnit')), sticky: T(id('stickyTotalValue')),
    stickyTiles: bar ? Array.from(bar.querySelectorAll('.sticky-tile')).filter(shown).map(t => T(t.querySelector('.sticky-tile-label')) + ': ' + T(t.querySelector('.sticky-tile-value'))) : [],
    cards: Array.from(document.querySelectorAll('#section-04 .number-card')).filter(shown).map(c => T(c.querySelector('.label')) + ': ' + T(c.querySelector('.value')).slice(0, 60)),
    formula: T(id('formulaText')), methods: T(id('methodsParagraphText')),
    published: { periodicMode: P.periodicMode === undefined ? null : P.periodicMode, windowDrift: P.windowDrift === undefined ? null : P.windowDrift, driftSized: P.driftSized === undefined ? null : P.driftSized, checkObjective: P.checkObjective === undefined ? null : P.checkObjective },
    timingChecked: (document.querySelector('input[name="timing"]:checked') || {}).value || null, timingCardShown: shown(id('selTiming')), chartCardShown: shown(id('selContinuousMethod')), savedPlanTiming: vsTiming };
});
(async () => {
  const b = await L.chromium.launch(); const out = []; const errs = [];
  const q = CASES.filter(c => !ONLY || c.set === ONLY);
  const directCache = {};
  const run = async (list) => { const { ctx, page } = await L.openPage(b, BUILD); const pe = []; page.on('pageerror', e => pe.push(String(e.message).slice(0, 200)));
    try { const clicks = await doClicks(page, list); await L.settle(page, 150000);
      // some Results cards and the planning-interval clause of the methods paragraph are written by deferred tasks: wait until three
      // consecutive complete views, 1.5 s apart, are identical and the methods paragraph no longer says that the interval is being computed
      let v = null, prev = null, same = 0; const t0 = Date.now();
      while (Date.now() - t0 < 150000) { await L.sleep(1500); v = await view(page); const k = JSON.stringify(v); if (k === prev && !/computing…|computing\.\.\./.test(v.methods)) { same++; if (same >= 2) break; } else same = 0; prev = k; }
      const st = await L.readState(page); return { clicks, v, st, pe, stableAfterMs: Date.now() - t0 }; } finally { await ctx.close(); } };
  const work = async () => { while (q.length) { const c = q.shift();
    try {
      const A = await run(c.first.concat(c.detour, c.design));
      const key = JSON.stringify(c.first.concat(c.design));
      const B = directCache[key] || (directCache[key] = await run(c.first.concat(c.design)));
      const offered = (st) => JSON.stringify(L.GROUPS.filter(k => st[k].vis).map(k => [k, st[k].opts.filter(x => x.vis && x.en).map(x => x.v).join(',')]));
      const detourAccepted = A.clicks.slice(c.first.length, c.first.length + c.detour.length).every(x => x.ok);
      const designAccepted = A.clicks.slice(c.first.length + c.detour.length).every(x => x.ok) && B.clicks.every(x => x.ok);
      const cmp = { status: A.v.status === B.v.status, total: A.v.nTotal === B.v.nTotal, card: A.v.card === B.v.card, label: A.v.label === B.v.label, unit: A.v.unit === B.v.unit, sticky: A.v.sticky === B.v.sticky,
        stickyTiles: JSON.stringify(A.v.stickyTiles) === JSON.stringify(B.v.stickyTiles), cards: JSON.stringify(A.v.cards) === JSON.stringify(B.v.cards), formula: A.v.formula === B.v.formula, methods: A.v.methods === B.v.methods,
        published: JSON.stringify(A.v.published) === JSON.stringify(B.v.published), options: offered(A.st) === offered(B.st), design: L.sig(A.st) === L.sig(B.st) };
      const same = Object.values(cmp).every(Boolean);
      const firstDiff = (x, y) => { let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++; return i >= x.length && i >= y.length ? null : { at: i, A: x.slice(Math.max(0, i - 40), i + 120), B: y.slice(Math.max(0, i - 40), i + 120) }; };
      const rec = { set: c.set, case: c.id, hiddenGroup: c.hidden, detourAccepted, designAccepted, groupHiddenInDesign: !A.st[c.hidden].vis, valueHeldWhileHidden_afterDetour: A.st[c.hidden].val, valueHeldWhileHidden_direct: B.st[c.hidden].val,
        counted: detourAccepted && designAccepted && !A.st[c.hidden].vis, same, compared: cmp, signature: L.sig(B.st), total: B.v.nTotal, card: B.v.card, label: B.v.label, status: B.v.status,
        timingCardShown: A.v.timingCardShown, chartCardShown: A.v.chartCardShown, savedPlanTiming_afterDetour: A.v.savedPlanTiming, savedPlanTiming_direct: B.v.savedPlanTiming, clicksA: A.clicks, clicksB: B.clicks, pageErrors: A.pe.concat(B.pe) };
      if (!same) { rec.A = { nTotal: A.v.nTotal, card: A.v.card, label: A.v.label, unit: A.v.unit, sticky: A.v.sticky, stickyTiles: A.v.stickyTiles, cards: A.v.cards, published: A.v.published, signature: L.sig(A.st) }; rec.B = { nTotal: B.v.nTotal, card: B.v.card, label: B.v.label, unit: B.v.unit, sticky: B.v.sticky, stickyTiles: B.v.stickyTiles, cards: B.v.cards, published: B.v.published, signature: L.sig(B.st) }; rec.formulaFirstDifference = firstDiff(A.v.formula, B.v.formula); rec.methodsFirstDifference = firstDiff(A.v.methods, B.v.methods); }
      out.push(rec);
      console.log((!rec.counted ? 'n/a  ' : (same ? 'same ' : 'DIFF ')) + c.id + ' | ' + c.hidden + ' hidden: ' + rec.groupHiddenInDesign + ', held ' + rec.valueHeldWhileHidden_afterDetour + ' | ' + A.v.card + ' vs ' + B.v.card + ' | ' + A.v.label + (rec.counted ? '' : ' | not counted: ' + (!detourAccepted ? 'the page does not offer the detour (' + A.clicks.filter(x => !x.ok).map(x => x.click + ' ' + x.why).join(', ') + ')' : !designAccepted ? 'the page does not offer the move' : 'the group is shown in the design')));
    } catch (e) { errs.push({ case: c.id, error: String(e && e.message || e).slice(0, 300) }); console.log('ERROR ' + c.id + ' ' + String(e && e.message || e).slice(0, 200)); }
  } };
  await Promise.all([work(), work()]);   // two cases at a time in one browser; each case opens its pages in turn
  await b.close();
  const order = Object.fromEntries(CASES.map((c, i) => [c.id, i])); out.sort((x, y) => order[x.case] - order[y.case]);
  const name = 'hidden-radio-check-' + path.basename(BUILD, '.html') + (ONLY ? '-' + ONLY : '') + '.json';
  fs.writeFileSync(path.join(__dirname, 'raw', name), JSON.stringify({ build: path.basename(BUILD), cases: out, errors: errs }, null, 1));
  const cnt = out.filter(o => o.counted);
  console.log(`hidden-radio check: ${cnt.filter(o => o.same).length} of ${cnt.length} counted cases unchanged by the hidden value; ${out.length - cnt.length} cases not counted; ${errs.length} errors`);
  const tr = cnt.filter(o => o.set === 'training');
  console.log(`training and fine-tuning after Continuous or Periodic timing: ${tr.filter(o => o.same).length} of ${tr.length} unchanged; Timing card shown in ${tr.filter(o => o.timingCardShown).length}; chart card shown in ${tr.filter(o => o.chartCardShown).length}; saved plan carries a timing other than initial in ${tr.filter(o => o.savedPlanTiming_afterDetour !== 'initial').length}`);
})();

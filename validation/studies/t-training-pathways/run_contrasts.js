// Aim 4: what changes between validation, verification of a SaMD, verification of an IVD, a periodic check and continuous monitoring.
// For each scenario a fresh page is set by radio clicks; everything is read from the page: the checked radios, every visible input with
// its value, the published result, the notes, the Active formula and the methods paragraph.
// Scenarios: Autonomous AI, three designs x two styles x five phases or timings (30); reader designs, the single-label design with the
// AI assisting a reader (Assistive) and in a Hybrid workflow x two styles x five phases or timings (20), at the page's default
// reader-power method.
// Usage: node run_contrasts.js [build] [autonomous|reader|all]   (default: the readable build, all scenarios)
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, READABLE, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const which = process.argv[3] || 'all';
const rec = recordBuild('run_contrasts.js ' + which, build);
const SC = [];
const five = (o) => [
  Object.assign({ phase: 'validation', timing: 'initial', label: 'validation' }, o),
  Object.assign({ phase: 'verification-samd', timing: 'initial', label: 'verification of a SaMD' }, o),
  Object.assign({ phase: 'verification-ivd', timing: 'initial', label: 'verification of an IVD' }, o),
  Object.assign({ phase: 'validation', timing: 'periodic', label: 'periodic check' }, o),
  Object.assign({ phase: 'validation', timing: 'continuous', label: 'continuous monitoring' }, o)];
if (which !== 'reader') for (const [design, outcome] of [['single-label Se/Sp', 'single'], ['continuous, binned', 'cont-segmented'], ['prognostic', 'prognostic-time-to-event']])
  for (const style of ['cap-imperfect', 'fda']) SC.push(...five({ mode: 'autonomous', design, outcome, style }));
if (which !== 'autonomous') for (const mode of ['assistive', 'hybrid'])
  for (const style of ['cap-imperfect', 'fda']) SC.push(...five({ mode, design: 'single-label Se/Sp', outcome: 'single', style }));

(async () => {
  const browser = await chromium.launch({ headless: true }); const out = [];
  try {
    for (const s of SC) {
      const page = await openPage(browser, build);
      const set = {};
      if (s.mode !== 'autonomous') set.mode = await setRadio(page, 'mode', s.mode);
      set.outcome = await setRadio(page, 'outcome', s.outcome);
      set.style = await setRadio(page, 'style', s.style);
      set.phase = await setRadio(page, 'phase', s.phase);
      set.timing = await setRadio(page, 'timing', s.timing);
      // a simulated count (ordinal, AUPRC) is not part of these designs; poll until the calculation has settled on the requested design
      await page.waitForFunction(() => { const P = window._publishedResult; return P && P.status; }, null, { timeout: 240000 });
      const r = await page.evaluate(async () => {
        window.calculate(); await new Promise(res => setTimeout(res, 700));
        // poll until the Total card and the methods paragraph have stopped changing (two equal reads 200 ms apart)
        { let prev = null, same = 0; for (let i = 0; i < 300 && same < 2; i++) { const t = (document.getElementById('nTotal') || {}).textContent + '|' + ((document.getElementById('methodsParagraphText') || {}).textContent || '').length; if (t === prev) same++; else { same = 0; prev = t; } await new Promise(res => setTimeout(res, 200)); } }
        const P = window._publishedResult || {}, I = readInputs();
        const txt = id => { const e = document.getElementById(id); return e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
        const shown = e => !!e && e.getBoundingClientRect().height > 0;
        const radios = {}; document.querySelectorAll('#section-01 input[type=radio]:checked, #section-02 input[type=radio]:checked').forEach(e => { if (shown(e.closest('.input-group') || e.parentElement)) radios[e.name] = e.value; });
        const disabled = {}; document.querySelectorAll('#section-01 input[type=radio]:disabled').forEach(e => { (disabled[e.name] = disabled[e.name] || []).push(e.value); });
        const fields = {}; document.querySelectorAll('#section-02 input[type=number], #section-02 select').forEach(e => { if (e.id && shown(e) && !/^comp|^strata|^cicfg_/.test(e.id)) fields[e.id] = e.value; });
        const checks = {}; document.querySelectorAll('#section-02 input[type=checkbox]').forEach(e => { if (e.id && shown(e.closest('.input-group') || e.parentElement)) checks[e.id] = e.checked; });
        const cards = {}; document.querySelectorAll('#section-04 .number-card').forEach(c => { if (shown(c)) { const l = c.querySelector('.label'), v = c.querySelector('.value'); if (l && v) cards[(l.textContent || '').replace(/\s+/g, ' ').replace(/\?/g, '').trim().slice(0, 70)] = (v.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60); } });
        const pick = {}; ['status', 'nTotal', 'nPerClass', 'nTpPerClass', 'bindingCriterion', 'binding_level', 'methodId', 'driftSized', 'windowDrift', 'floorApplied', 'floorRule', 'verifFloorRule', 'n_events_min', 'epv_achieved', 'n_events_oe_ratio', 'n_events_ni', 'inflationFactor'].forEach(k => { if (P[k] != null && typeof P[k] !== 'object') pick[k] = P[k]; });
        return { requested: null, phase: I.phase, outcome: I.outcome, style: I.style, timing: I.timing, mode: I.mode, sampling: I.sampling, readerPowerMethod: I.readerPowerMethod || null, radios, disabled, fields, checks, cards, result: pick,
          reasons: (P.statusReasons || []).map(x => (x && (x.code || x.type || x.message)) || String(x)).slice(0, 5),
          criteria: Array.isArray(P._criteria) ? P._criteria.map(c => ({ name: c.name, value: c.value, unit: c.unit })) : null,
          progStrata: P._v9310_progStrata ? { floorApplied: P._v9310_progStrata.floorApplied, floorRule: P._v9310_progStrata.floorRule } : null,
          cadence: P._v9319_cadence ? { n_event: P._v9319_cadence.n_event, interval: P._v9319_cadence.I, K: P._v9319_cadence.K } : null,
          total: txt('nTotal'), sticky: txt('stickyTotalValue'), unit: txt('nTotalSub'), notes: txt('notesList').slice(0, 2500), formula: txt('formulaText').slice(0, 2400), methods: txt('methodsParagraphText').slice(0, 20000) };
      });
      r.requested = s; r.set = set; r.errors = page._errors.slice(0, 2); r.build = rec.build; r.buildSha256 = rec.sha256; out.push(r);
      console.log(s.mode, '|', s.design, '|', s.style, '|', s.label, '->', JSON.stringify(set), r.mode, r.phase, r.style, r.timing, r.result.status, r.total, r.errors.length ? 'ERRORS ' + JSON.stringify(r.errors) : '');
      await page.close();
    }
  } finally { await browser.close(); }
  // merge with scenarios read in an earlier call of this script (autonomous and reader scenarios can be run separately)
  const f = path.join(__dirname, 'results', 'phase-contrasts.json');
  let prev = []; if (which !== 'all') { try { prev = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { prev = []; } }
  const key = x => [x.requested.mode, x.requested.design, x.requested.style, x.requested.label].join('|');
  const have = new Set(out.map(key)); const all = prev.filter(x => !have.has(key(x))).concat(out);
  const order = x => (x.requested.mode === 'autonomous' ? 0 : x.requested.mode === 'assistive' ? 1 : 2);
  all.sort((a, b) => order(a) - order(b));
  fs.writeFileSync(f, JSON.stringify(all, null, 1)); console.log('wrote results/phase-contrasts.json', all.length);
})();

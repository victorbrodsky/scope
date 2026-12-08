// Validation study (g): stability and status accounting of the Total-cohort planning interval ("95% UI") of SCOPE 93.37.
// Protocol: ../protocol.md (written before the runs). Run from the repository root:
//   export SCOPE_G_BUILDS=<folder that holds index.html (compressed build) and pathology-ai-sample-size-calculator.html (readable build)>
//   node validation/studies/g-interval-stability/scripts/interval_stability.js pilot [id ...]    40-draw timing pilot
//   node validation/studies/g-interval-stability/scripts/interval_stability.js run500 [id ...]   stage 1: the page's own run, then draws 1 to 500 of both sequences
//   node validation/studies/g-interval-stability/scripts/interval_stability.js extend [id ...]   stage 2: draws 501 to 5,000 of both sequences
//   node validation/studies/g-interval-stability/scripts/interval_stability.js reread [id ...]   stage 1 read again on another build of the release: the page's own run, its texts and cards, and draws 1 to 500 of the page's sequence compared with the stored draws (which are kept only if identical)
//   node validation/studies/g-interval-stability/scripts/interval_stability.js parity [id ...]   readable build and worker path
//   node validation/studies/g-interval-stability/scripts/interval_stability.js recheck [id ...]  stored Totals and draws 1 to 500 against another copy of the build
//   node validation/studies/g-interval-stability/scripts/analyze.js                              tables
// Without SCOPE_G_BUILDS the two calculator files at the repository root are used. The SHA-256 of both files is written into every output.
// The page is served over http from a local static server (so that the page's own workers start); every other request is blocked.
// One browser, one page at a time. The calculator is not modified: the page's own engine is called through its own functions.
//   _v9307_perturb(baseInputs, priorSpec, rng, rngAttr)  one draw of the planning inputs
//   _v9308_evalDraw(inputs, true)                         compute_n_kernel on that draw, and the state of the draw
//   _v9276_mcSummarize(values, states, 0.025, meta)       the summary (inverse empirical distribution; counts of the four states)
// The loop below repeats the loop of _v9308_mcRunner with its two xorshift32 generators so that every draw's Total, state and reason can
// be kept; on draws 1 to 500 it also keeps the quantities the page records beside each draw's Total for its cards (_v9307_extraValues on
// the draw's result, for the list _v9307_designExtras of the design; no random number is taken). For every design the script asserts that draws 1 to 500 of the page's sequence give exactly the interval, the status and the
// four counts that the page itself publishes.
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.resolve('.');
const OUT = process.env.SCOPE_G_OUT ? path.resolve(process.env.SCOPE_G_OUT) : path.resolve('validation/studies/g-interval-stability');   // SCOPE_G_OUT: another output folder (a trial of the scripts)
const BUILDS = process.env.SCOPE_G_BUILDS ? path.resolve(process.env.SCOPE_G_BUILDS) : ROOT;
const MINIFIED = 'index.html', READABLE = 'pathology-ai-sample-size-calculator.html';
const SEEDS = [42, 20261122];          // 42 is the page's fixed seed; 20261122 starts the second sequence of this study
const K_BIG = 5000, K_DEFAULT = 500, CHUNK = 50, CHECKPOINT = 500;
const UNIT = (rho) => [['radio', 'style', 'fda'], ['select', 'diagnosticUnit', 'object'], ['num', 'unitsPerPart', 25], ['num', 'unitICC', rho]];
const DESIGNS = [
  { id: 'default-cap-imperfect', family: 'Se/Sp, estimation, imperfect reference', label: 'Default page: sensitivity and specificity, CAP-style with an imperfect reference', setup: [] },
  { id: 'fda-sesp', family: 'Se/Sp, exact test', label: 'Sensitivity and specificity, FDA-style', setup: [['radio', 'style', 'fda']] },
  { id: 'fda-mcc', family: 'metric test', label: 'Matthews correlation coefficient, FDA-style', setup: [['radio', 'style', 'fda'], ['radio', 'perfMetric', 'mcc']] },
  { id: 'cap-auroc', family: 'metric interval', label: 'AUROC, CAP-style with a gold reference', setup: [['radio', 'style', 'cap-gold'], ['radio', 'perfMetric', 'auroc']] },
  { id: 'multi-label', family: 'multi-label', label: 'Multi-label sensitivity and specificity (page defaults)', setup: [['radio', 'outcome', 'multi']] },
  { id: 'ordinal-gleason', family: 'ordinal', label: 'Ordinal weighted kappa (preset: Gleason grading, Autonomous validation)', preset: 'autonomous-gleason-validation' },
  { id: 'binned-ki67', family: 'continuous binned', label: 'Continuous binned agreement (preset: Ki-67 breast, Autonomous validation)', preset: 'autonomous-ihc-ki67-breast-validation' },
  { id: 'corr-pearson', family: 'continuous correlation', label: 'Continuous output, Pearson correlation (page defaults)', setup: [['radio', 'outcome', 'cont-correlation']] },
  { id: 'corr-calibration', family: 'continuous calibration and R2', label: 'Continuous output, calibration and R-squared (page defaults)', setup: [['radio', 'outcome', 'cont-correlation'], ['radio', 'correlationEstimand', 'calibration']] },
  { id: 'prognostic-prostate', family: 'prognostic validation', label: 'Prognostic time-to-event validation (preset: prostate, Autonomous)', preset: 'autonomous-lab-ai-fda-clearance-prostate-prognostic-validation' },
  { id: 'assistive-reader', family: 'reader study', label: 'Assistive reader study, sensitivity and specificity (page defaults, six readers)', setup: [['radio', 'mode', 'assistive']] },
  { id: 'hybrid', family: 'hybrid workflow', label: 'Hybrid workflow, sensitivity and specificity (page defaults)', setup: [['radio', 'mode', 'hybrid']] },
  { id: 'training-foundation', family: 'training', label: 'Fine-tuning of a pathology foundation model (page defaults)', setup: [['radio', 'phase', 'fine-tuning-foundation']] },
  { id: 'prognostic-training', family: 'prognostic training', label: 'Prognostic training set (page defaults; output prognostic time-to-event; phase training on whole-slide images)', setup: [['radio', 'outcome', 'prognostic-time-to-event'], ['radio', 'phase', 'training-wsi']] },
  { id: 'periodic-er', family: 'periodic monitoring', label: 'Periodic monitoring check (preset: ER immunohistochemistry, Autonomous)', preset: 'autonomous-ihc-er-periodic' },
  { id: 'periodic-prostate01', family: 'periodic monitoring', label: 'Periodic monitoring check (preset: prostate cancer detection, Autonomous)', preset: 'autonomous-lab-ai-fda-clearance-prostate-01-periodic' },
  { id: 'units-in-part', family: 'units inside a part', label: 'Claim on objects inside a part: FDA-style Se/Sp, 25 objects per part, within-part correlation 0.10, class clustering at its default', setup: UNIT(0.10) },
  { id: 'units-in-part-040', family: 'units inside a part', label: 'Claim on objects inside a part: FDA-style Se/Sp, 25 objects per part, within-part correlation 0.40, class clustering at its default', setup: UNIT(0.40) },
  { id: 'units-in-part-040-parts', family: 'units inside a part', label: 'Claim on objects inside a part: FDA-style Se/Sp, 25 objects per part, within-part correlation 0.40, two parts per patient with a part-level design effect of 1.5', setup: UNIT(0.40).concat([['num', 'partsPerPatient', 2], ['num', 'DEFF', 1.5]]) },
];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const BUILD_SHA = { [MINIFIED]: sha256(path.join(BUILDS, MINIFIED)), [READABLE]: sha256(path.join(BUILDS, READABLE)) };
function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/' + MINIFIED;
      const base = (p === '/' + MINIFIED || p === '/' + READABLE) ? BUILDS : ROOT;   // the two calculator files come from the build folder
      const f = path.join(base, p);
      if (!f.startsWith(base) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, base: 'http://127.0.0.1:' + srv.address().port }));
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOAD_MS = 900000;   // the machine is shared: a page load can take minutes
async function openPage(browser, base, build, live) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(0);
  page._errs = []; page.on('pageerror', e => page._errs.push(String(e.message).slice(0, 200)));
  await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base) || u.startsWith('blob:') || u.startsWith('data:')) r.continue(); else r.abort(); });
  await page.goto(base + '/' + build + (live ? '' : '?liveci=0'), { timeout: LOAD_MS, waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof window.calculate === 'function', null, { timeout: LOAD_MS });
  await sleep(1500);
  return page;
}
async function setupDesign(page, d) {
  await page.evaluate(async (d) => {
    const W = ms => new Promise(r => setTimeout(r, ms));
    if (d.preset) { window.applyPreset(d.preset); await W(3000); }
    for (const [kind, a, b] of (d.setup || [])) {
      if (kind === 'radio') { const e = document.querySelector('input[name="' + a + '"][value="' + b + '"]'); if (!e) throw new Error('no radio ' + a + '=' + b); if (e.disabled) throw new Error('disabled radio ' + a + '=' + b); if (!e.checked) e.click(); }
      else if (kind === 'select') { const e = document.getElementById(a); if (!e) throw new Error('no select ' + a); e.value = b; if (e.value !== b) throw new Error('no option ' + b); e.dispatchEvent(new Event('change', { bubbles: true })); }
      else if (kind === 'num') { const e = document.getElementById(a); if (!e) throw new Error('no field ' + a); e.value = String(b); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
      await W(1200);
    }
    window.calculate(); await W(1500);
  }, d);
  // poll until the published design is stable (a preset can run a second calculation; a seeded sizing simulation must leave 'pending')
  let prev = null, same = 0; const t0 = Date.now();
  while (Date.now() - t0 < 1800000) {
    const s = await page.evaluate(() => { const P = window._publishedResult || {}; const sim = k => (P[k] && P[k].status) || null; return JSON.stringify([P.nTotal, P.status, sim('_v9322_ordSim'), sim('_v9322_apSim')]); });
    const pend = /pending/.test(s);
    if (s === prev && !pend) { same++; if (same >= 4) break; } else same = 0;
    prev = s; await sleep(1500);
  }
  return page.evaluate(() => {
    const P = window._publishedResult || {}, I = readInputs();
    const ck = (n) => { const e = document.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : null; };
    const val = id => { const e = document.getElementById(id); return e ? e.value : null; };
    const U = I._v9332_unit || null;
    const shift = (typeof _v9335_totalShift === 'function') ? _v9335_totalShift(P) : 0, shownN = (typeof _v9335_totalShown === 'function') ? _v9335_totalShown(P, P.nTotal) : Math.ceil(P.nTotal - 1e-9);
    return { version: SCOPE_VERSION, nTotal: P.nTotal, status: P.status, totalShownNumber: shownN, shift: shift, methodId: P.methodId || null, mode: I.mode, outcome: I.outcome, style: I.style, phase: ck('phase'), timing: ck('timing'), sampling: ck('sampling'), perfMetric: ck('perfMetric'),
      readerPowerMethod: ck('readerPowerMethod'), totalShown: (document.getElementById('nTotal') || {}).textContent || '',
      ordSim: P._v9322_ordSim ? P._v9322_ordSim.status : null, apSim: P._v9322_apSim ? P._v9322_apSim.status : null, quick: P._v9307_planningInterval || null, K: _v9296_mcIterations(), live: _v9302_liveCiOnDom(),
      unit: (U && U.active) ? { diagnosticUnit: val('diagnosticUnit'), unitsPerPart: Number(val('unitsPerPart')), unitICC: Number(val('unitICC')), unitClassICC: Number(val('unitClassICC')), unitsPerPartCV: Number(val('unitsPerPartCV')), deffPartEntered: Number(val('DEFF')), deffPart: I.DEFF_part, unitEffect: U.D, deffCombined: I.DEFF, partsShown: (document.getElementById('nPartsSub') || {}).textContent || '' } : null };
  });
}
// the request the page itself dispatches for the displayed design (as _v9307_injectTotalRefine builds it), without the extras that only
// record additional quantities per draw (they consume no random numbers, so the Total's draws are the same)
async function buildRequest(page) {
  return page.evaluate(() => {
    const pr0 = window._publishedResult || {}, I = window.readInputs();
    if (Number.isFinite(pr0._v9321_cpRatio) && pr0._v9321_cpRatio > 0) I._v9321_cpRatio = pr0._v9321_cpRatio;
    if (Number.isFinite(pr0._v9321_waRatio) && pr0._v9321_waRatio > 0) I._v9321_waRatio = pr0._v9321_waRatio;
    const base = _v9204_scrubFns(I), prior = _v9307_designPriorSpec(I);
    // the per-draw quantities of the cards (the engine's cohort extras: neither '=' power requests nor '~' value records)
    const exCohort = (typeof _v9307_designExtras === 'function' ? _v9307_designExtras(I) : []).filter(e => !/^[=~]/.test(String(e)));
    window.__g = { base: base, prior: prior, runs: {}, unit: !!(I._v9332_unit && I._v9332_unit.active), exCohort: exCohort };
    return { priorFields: prior ? Object.keys(prior) : null, prior: prior, extras: exCohort };
  });
}
// n more draws of the sequence that starts at `seed`; the generator state is kept on the page between calls
async function drawChunk(page, seed, n) {
  return page.evaluate(([seed, n]) => {
    const G = window.__g; let R = G.runs[seed];
    if (!R) { R = G.runs[seed] = { s: (seed >>> 0), sA: (((seed ^ 0x9E3779B9) >>> 0) || 1), vals: [], states: [], nonFinite: {}, ms: 0, unit: G.unit ? { deffPart: [], unitEffect: [], deff: [] } : null, ex: [] }; }
    const enc = v => (v === Infinity ? 'Inf' : (Number.isFinite(v) ? v : 'NaN'));
    const rng = function () { R.s ^= R.s << 13; R.s >>>= 0; R.s ^= R.s >>> 17; R.s ^= R.s << 5; R.s >>>= 0; return (R.s >>> 0) / 4294967296; };
    const rngAttr = function () { R.sA ^= R.sA << 13; R.sA >>>= 0; R.sA ^= R.sA >>> 17; R.sA ^= R.sA << 5; R.sA >>>= 0; return (R.sA >>> 0) / 4294967296; };
    const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      let ds, kr = null, p = null;
      try { p = _v9307_perturb(G.base, G.prior, rng, rngAttr); const ev = _v9308_evalDraw(p, true); ds = ev.ds; kr = ev.kr; } catch (e) { ds = { state: 'error', n: NaN, reason: String((e && e.message) || e) }; }
      R.vals.push(ds.n); R.states.push(ds.state);
      if (G.exCohort.length && R.vals.length <= 500) {   // as _v9308_mcRunner: the draw's own result, or no values when the kernel did not run
        const xv = (kr && kr.result) ? _v9307_extraValues(kr.result, G.exCohort) : {}, o = {}; Object.keys(xv).forEach(k => { o[k] = enc(xv[k]); }); R.ex.push(o);
      }
      if (R.unit) { const u = p && p._v9332_unit; R.unit.deffPart.push(p ? p.DEFF_part : null); R.unit.unitEffect.push(u ? u.D : null); R.unit.deff.push(p ? p.DEFF : null); }
      if (ds.state !== 'finite') {   // the kernel's status and reason codes of every draw that is not a finite Total
        const res = kr && kr.result, codes = res ? (res.statusReasons || []).map(x => (x && x.code) || '').filter(Boolean) : [];
        const key = [ds.state, res ? res.status : 'no-kernel-run', (codes.join('+') || (res ? 'no-code' : (/^reader attrition/.test(String(ds.reason || '')) ? 'reader-attrition' : 'exception'))) + ((res && res._v9276_divergence) ? '+divergence-flag' : '') + ((res && /^reader attrition/.test(String(ds.reason || ''))) ? '+reader-attrition' : '')].join('|');
        const e = R.nonFinite[key] || (R.nonFinite[key] = { count: 0, firstDraw: R.vals.length, example: String(ds.reason || '').slice(0, 400), draws: [] });
        e.count++; if (e.draws.length < 2000) e.draws.push(R.vals.length);
      }
    }
    R.ms += performance.now() - t0;
    return { done: R.vals.length, ms: R.ms };
  }, [seed, n]);
}
async function summarize(page, seed, K) {   // the engine's own summary of draws 1 to K of the sequence
  return page.evaluate(([seed, K]) => { const R = window.__g.runs[seed]; const s = _v9276_mcSummarize(R.vals.slice(0, K), R.states.slice(0, K), 0.025, {}); const f = v => (v === Infinity ? 'Infinity' : (Number.isNaN(v) ? 'NaN' : v));
    return { status: s.status, lo: f(s.lo), median: f(s.median), hi: f(s.hi), counts: s.counts, resolved: s.resolved ? { n: s.resolved.n, lo: f(s.resolved.lo), median: f(s.resolved.median), hi: f(s.resolved.hi) } : null, conditional: s.conditional ? { n: s.conditional.n, lo: f(s.conditional.lo), hi: f(s.conditional.hi) } : null }; }, [seed, K]);
}
async function exportRun(page, seed) {
  return page.evaluate((seed) => { const R = window.__g.runs[seed]; const f = v => (v === Infinity ? 'Inf' : (Number.isFinite(v) ? v : 'NaN'));
    return { vals: R.vals.map(f), states: R.states.map(s => s === 'finite' ? 'f' : s === 'unattainable' ? 'u' : s === 'unresolved' ? 'r' : 'e'), stateNames: R.states.filter(s => !/^(finite|unattainable|unresolved)$/.test(s)), nonFinite: R.nonFinite, ms: R.ms, rngState: { s: R.s, sA: R.sA }, unit: R.unit, extras: R.ex || [] }; }, seed);
}
async function importRun(page, seed, r) {   // put a stored sequence back on a fresh page so that it can be continued
  await page.evaluate(([seed, r]) => { const num = v => (v === 'Inf' ? Infinity : (v === 'NaN' ? NaN : v)); const nm = { f: 'finite', u: 'unattainable', r: 'unresolved', e: 'error' };
    window.__g.runs[seed] = { s: r.rngState.s >>> 0, sA: r.rngState.sA >>> 0, vals: r.vals.map(num), states: r.states.map(s => nm[s]), nonFinite: r.nonFinite || {}, ms: r.seconds * 1000, unit: r.unit || (window.__g.unit ? { deffPart: [], unitEffect: [], deff: [] } : null), ex: r.extras || [] }; }, [seed, r]);
}
// what the page publishes and displays for its own Monte Carlo interval
function readPageInterval(page) {
  return page.evaluate(() => {
    const P = window._publishedResult || {}, pi = P._v9307_planningInterval; if (!pi || pi.kind !== 'monte-carlo') return null;
    const f = v => (v === Infinity ? 'Infinity' : ((typeof v === 'number' && Number.isNaN(v)) ? 'NaN' : v));
    const rec = (P.simulationRuns || []).filter(r => r.family === 'input-perturbation-mc').pop() || null;
    const mode = (document.querySelector('input[name="mode"]:checked') || {}).value, key = (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous), b = document.getElementById('scopeMcRefineBtn_' + key), ci = document.getElementById('nTotalCIValue'), st = document.getElementById('stickyTotalCIValue');
    const U = P._v946_totalUnifiedCI || null, rs = rec && rec.results && rec.results.resolved, sm = document.getElementById('scopeStickyCiMarker_stickyTotalCIValue');
    const shift = (typeof _v9335_totalShift === 'function') ? _v9335_totalShift(P) : 0;   // the card's rounding overhead, added to both printed limits
    const mt = ((document.getElementById('methodsParagraphText') || {}).textContent || '').replace(/\s+/g, ' ');
    // the methods paragraph: the clause that states the interval of this design, and the general sentence on how draws are counted
    const sents = mt.split(/(?<=\.)\s+(?=[A-Z\[])/).filter(x => x.indexOf('uncertainty interval') !== -1);
    let clause = null;
    for (const x of sents) { const mm = x.match(/the 95% uncertainty interval (?:around|has)|no unconditional 95% uncertainty interval|approximation to the 95% uncertainty interval|95% uncertainty interval computing/); if (mm) { const a0 = x.lastIndexOf(';', mm.index); clause = x.slice(a0 + 1).trim(); break; } }
    const general = sents.find(x => /uses every attempted Monte-Carlo draw/.test(x)) || null;
    return { lo: f(pi.lo), median: f(pi.median), hi: f(pi.hi), status: pi.status, counts: pi.counts, K: pi.K, seed: pi.seed, source: rec && rec.source, requested: rec && rec.iterationsRequested,
      resolved: rs ? { n: rs.n, lo: f(rs.lo), median: f(rs.median), hi: f(rs.hi) } : null,
      shown: ci ? ci.textContent : '', shownTitle: ci ? (ci.getAttribute('title') || '') : '', sticky: st ? st.textContent : '', marker: b ? { text: b.textContent, title: b.title, state: b.getAttribute('data-state') } : null,
      unified: U ? { status: U.status, lo: f(U.lo), hi: f(U.hi), counts: U.counts || null, resolved: U.resolved ? { n: U.resolved.n, lo: f(U.resolved.lo), hi: f(U.resolved.hi) } : null, conditional: U.conditional ? { n: U.conditional.n, lo: f(U.conditional.lo), hi: f(U.conditional.hi) } : null } : null,
      stickyMarker: sm ? { text: sm.textContent, tip: sm.getAttribute('data-basetip') || sm.getAttribute('data-tip') || sm.title || '', fullTip: sm.getAttribute('data-tip') || sm.title || '' } : null, shift: shift,
      methodsClause: clause, methodsGeneral: general, mcK: _v9296_mcIterations(),
      reqExtras: rec && rec.request ? rec.request.extras : null, reqPriorFields: rec && rec.request && rec.request.priorSpec ? Object.keys(rec.request.priorSpec) : null };
  });
}
// the intervals printed beside the other counts after the page's own run: every displayed '...CIValue' element other than the Total's,
// the number of its card (read as the page reads it), the rule the page applies (_v9336_onTotal, _v9336_ownDraws), the record of the
// card's quantity in the published result (confidenceIntervals.sampleSize) and the rows of the per-stratum table
function readDerivedCards(page) {
  return page.evaluate(() => {
    const P = window._publishedResult || {};
    const f = v => (v === Infinity ? 'Infinity' : ((typeof v === 'number' && !Number.isFinite(v)) ? 'NaN' : v));
    const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
    const txt = el => String((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
    // the card's number as _v935_parseVal reads it (commas, the approximation sign and spaces removed, then parseFloat)
    // (and as _v9325_tileNumber reads it: the last number of a tile with '⇝', else the first; the painter beside an unbounded Total and the
    // patient-years card read it this way)
    const num = id => { const e = document.getElementById(id); if (!e) return null; const n = parseFloat(String(e.textContent).replace(/[,≈\s]/g, '')), tn = (typeof _v9325_tileNumber === 'function') ? _v9325_tileNumber(e.textContent) : NaN;
      return { id, text: txt(e), n: (Number.isFinite(n) && n > 0) ? n : null, tile: (Number.isFinite(tn) && tn > 0) ? tn : null }; };
    // the element whose number each count card's interval scales (as passed to _v935_applyScaledCI), and the record each card's writer keeps
    const SRC = { stickyCollectionCIValue: 'nCollectionTarget', perClassCollectionCIValue: 'nCollectionTarget', stickyPatientsCIValue: 'stickyPatientsValue', nPatientsCIValue: 'nPatients', stickyPerClassMinCIValue: 'nPerClass', nPerClassCIValue: 'nPerClass',
      minEventsCIValue: 'minEventsValue', calibSlopeCIValue: 'calibSlopeValue', trainingNonEventsCIValue: 'trainingNonEventsValue', epvAchievedCIValue: 'epvAchievedValue', nOERatioCIValue: 'nOERatioValue', nEventsNiCIValue: 'nEventsNiValue',
      nNevalValidationCIValue: 'nNevalValidationValue', nNevalTrainingCIValue: 'nNevalTrainingValue', followUpCommitmentCIValue: 'followUpCommitmentValue', nLCCIValue: 'nLCValue' };
    const WRITER = { stickyCollectionCIValue: 'perClassCollectionTarget', stickyPatientsCIValue: 'nPatients', nPerClassCIValue: 'nPerClass', minEventsCIValue: 'minEvents', calibSlopeCIValue: 'calibSlope', trainingNonEventsCIValue: 'trainingNonEvents',
      epvAchievedCIValue: 'epvAchieved', nOERatioCIValue: 'nOERatio', nEventsNiCIValue: 'nEventsNi', nNevalValidationCIValue: 'nNevalValidation', nNevalTrainingCIValue: 'nNevalTraining', followUpCommitmentCIValue: 'followUpCommitment', nLCCIValue: 'nLC' };
    const S = (P.confidenceIntervals && P.confidenceIntervals.sampleSize) || {};
    const ownList = (typeof _v9336_ownDraws === 'function') ? _v9336_ownDraws(P) : [];
    const cards = Array.prototype.filter.call(document.querySelectorAll('[id$="CIValue"]'), e => e.id !== 'nTotalCIValue' && e.id !== 'stickyTotalCIValue' && vis(e) && /\d/.test(e.textContent)).map(e => {
      const id = e.id, own = ownList.filter(m => m[0] === id)[0] || null, rk = own ? own[2] : (WRITER[id] || null), r = rk ? S[rk] : null;
      return { id, text: txt(e), onTotal: (typeof _v9336_onTotal === 'function') ? _v9336_onTotal(id, P) : null, own: own ? { key: own[1], record: own[2], decimals: own[3], card: own[4] } : null,
        source: SRC[id] ? num(SRC[id]) : null, recordKey: rk, record: r ? { lo: f(r.lo), hi: f(r.hi), point: f(r.point), method: r.method || null } : null };
    });
    const body = document.getElementById('perStratumEventsBreakdownBody'), strata = [];
    if (body) Array.prototype.forEach.call(body.querySelectorAll('td[data-label="Patients"]'), (cell, i) => {
      if (cell.parentElement && cell.parentElement.classList && cell.parentElement.classList.contains('per-stratum-total-row')) return;
      let t = ''; for (let n = cell.firstChild; n && n.nodeType === 3; n = n.nextSibling) t += n.textContent;
      const ci = cell.querySelector('.per-stratum-ci'); strata.push({ i, patientsText: t.trim(), patients: parseFloat(t.replace(/,/g, '').trim()), ci: ci ? txt(ci) : null, visible: vis(cell) });
    });
    const psArr = Array.isArray(P.perStratum) ? P.perStratum : (P.perStratum && typeof P.perStratum === 'object' ? Object.keys(P.perStratum).sort().map(k => P.perStratum[k]) : []);
    const hyb = (P.hybridPrognostic && Array.isArray(P.hybridPrognostic.perStratum)) ? P.hybridPrognostic.perStratum : [];
    const pi = P._v9307_planningInterval || {}, ex = pi.extras || null;
    return { nTotal: P.nTotal, shownNumber: _v9335_totalShown(P, P.nTotal), shift: _v9335_totalShift(P), sampling: P.sampling || null, outcome: P.outcome || null, mode: P.mode || null, phase: P.phase || null,
      n_events_min: f(Number(P.n_events_min)), epv_achieved: f(Number(P.epv_achieved)), n_LC: f(Number(P.n_LC)), totalText: txt(document.getElementById('nTotalCIValue')),
      cards, strata, perStratumN: psArr.map(x => (x ? f(Number(x.N_stratum)) : null)), hybridN: hyb.map(x => (x ? f(Number(x.N_workflow)) : null)),
      engineExtras: ex ? Object.fromEntries(Object.entries(ex).map(([k, v]) => [k, { lo: f(v.lo), median: f(v.median), hi: f(v.hi), status: v.status }])) : null };
  });
}
// the cards are painted after the interval (some after a 60 ms timer or an observer of the Total's text): read until two reads agree
async function settledDerivedCards(page) {
  let prev = null, cur = null; const t0 = Date.now();
  while (Date.now() - t0 < 120000) { await sleep(2000); cur = await readDerivedCards(page); const k = JSON.stringify(cur); if (k === prev) break; prev = k; }
  return cur;
}
// the page's own run of its own request at the default number of draws: Live CI is off, so the marker beside the Total starts the
// Monte Carlo on the page. Neither configuration field is touched. Timed from the press to the published interval.
async function pageOwnInterval(page, mode) {
  const before = await page.evaluate((mode) => { const key = (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous); const b = document.getElementById('scopeMcRefineBtn_' + key), pi = (window._publishedResult || {})._v9307_planningInterval; return { state: b ? b.getAttribute('data-state') : null, disabled: b ? b.disabled : null, kind: pi ? pi.kind : null, K: _v9296_mcIterations(), quickShown: (document.getElementById('nTotalCIValue') || {}).textContent || '' }; }, mode);
  // the marker is enabled once the quick estimate has been painted
  let t = Date.now(); while (Date.now() - t < 600000) { const ok = await page.evaluate((mode) => { const key = (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous); const b = document.getElementById('scopeMcRefineBtn_' + key); return !!b && !b.disabled; }, mode); if (ok) break; await sleep(1000); }
  const t0 = Date.now();
  const clicked = await page.evaluate((mode) => { const key = (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous); const b = document.getElementById('scopeMcRefineBtn_' + key); if (!b) return 'no-button'; if (b.disabled) return 'disabled:' + b.getAttribute('data-state'); b.click(); return 'clicked:' + b.getAttribute('data-state'); }, mode);
  if (!/^clicked:/.test(clicked)) throw new Error('the marker beside the Total could not be pressed: ' + clicked + ' ' + JSON.stringify(before));
  let res = null;
  while (Date.now() - t0 < 7200000) { res = await readPageInterval(page); if (res) break; await sleep(500); }
  const seconds = (Date.now() - t0) / 1000;
  await sleep(1500); const settled = await readPageInterval(page);   // the methods paragraph is re-rendered after the interval lands
  return { before, clicked, seconds, res: settled || res };
}
function drawFile(id) { return path.join(OUT, 'results', 'draws', id + '.json'); }
function sameInterval(a, b) {   // engine summary of the replica against what the page published: endpoints (of the resolved draws when incomplete), status, counts
  if (!a || !b) return false;
  const ea = a.status === 'ok' ? a : (a.resolved || {}), eb = b.status === 'ok' ? b : (b.resolved || {});
  return a.status === b.status && String(ea.lo) === String(eb.lo) && String(ea.hi) === String(eb.hi) && JSON.stringify(a.counts) === JSON.stringify(b.counts);
}
async function collect(page, d, out, seed, upTo, log) {
  let done = out.seeds[seed] ? out.seeds[seed].vals.length : 0, st = null;
  while (done < upTo) {
    st = await drawChunk(page, seed, Math.min(CHUNK, upTo - done)); done = st.done;
    if (done % CHECKPOINT === 0 || done === upTo) {
      const ex = await exportRun(page, seed), s500 = await summarize(page, seed, K_DEFAULT);
      out.seeds[seed] = { engine500: s500, engineAll: await summarize(page, seed, done), vals: ex.vals, states: ex.states, otherStates: ex.stateNames, nonFinite: ex.nonFinite, seconds: ex.ms / 1000, rngState: ex.rngState, unit: ex.unit, extras: ex.extras };
      out.updatedAt = new Date().toISOString(); fs.writeFileSync(drawFile(d.id), JSON.stringify(out));
      log(d.id + ' sequence ' + seed + ': ' + done + ' draws, ' + (st.ms / 1000).toFixed(1) + ' s');
    }
  }
}
async function stage1(browser, base, d, log) {
  const page = await openPage(browser, base, MINIFIED, false);
  try {
    const info = await setupDesign(page, d);
    log(d.id + ' set up: Total ' + info.nTotal + ' status ' + info.status + ' (' + [info.mode, info.outcome, info.style, info.phase, info.timing].join(', ') + ')' + (info.unit ? ' unit ' + JSON.stringify(info.unit) : ''));
    if (info.version !== '93.370') throw new Error('unexpected SCOPE_VERSION ' + info.version);
    if (!(info.nTotal > 0) || !Number.isFinite(info.nTotal)) throw new Error('no finite Total for ' + d.id + ': ' + JSON.stringify(info));
    if (info.K !== K_DEFAULT) throw new Error('the draws field is not at its default: ' + info.K);
    const own = await pageOwnInterval(page, info.mode);     // what the user sees at the default 500 draws and the page's seed
    log(d.id + ' page interval (500 draws): ' + JSON.stringify(own.res && [own.res.lo, own.res.hi, own.res.status, own.res.source, own.res.counts, own.res.shown]) + ' in ' + own.seconds.toFixed(1) + ' s (' + own.clicked + ')');
    const derived = await settledDerivedCards(page);   // the intervals beside the other counts, after the page's own run
    log(d.id + ' cards beside the Total: ' + derived.cards.map(c => c.id + ' ' + c.text).join('; ') + (derived.strata.length ? ' | strata ' + derived.strata.map(x => x.patientsText + ': ' + x.ci).join('; ') : ''));
    const info2 = await page.evaluate(() => ({ nTotal: window._publishedResult.nTotal, status: window._publishedResult.status }));
    if (Math.abs(info2.nTotal - info.nTotal) > 1e-9) throw new Error('the Total moved during the page run: ' + info.nTotal + ' -> ' + info2.nTotal);
    const req = await buildRequest(page);
    const out = { id: d.id, family: d.family, label: d.label, preset: d.preset || null, setup: d.setup || [], build: MINIFIED, buildSha256: BUILD_SHA[MINIFIED], info, pageOwn: own, derived, priorFields: req.priorFields, prior: req.prior, extrasRecorded: req.extras, seeds: {}, startedAt: new Date().toISOString() };
    for (const seed of SEEDS) await collect(page, d, out, seed, K_DEFAULT, log);
    // identity check: draws 1 to 500 of the page's sequence are the interval, the status and the counts the page publishes
    out.identity500 = sameInterval(out.seeds[42].engine500, own.res);
    out.pageErrors = page._errs; out.finishedStage1At = new Date().toISOString();
    fs.writeFileSync(drawFile(d.id), JSON.stringify(out));
    log(d.id + ' stage 1 done; identity of draws 1 to 500 with the page interval: ' + out.identity500 + (page._errs.length ? ' pageErrors ' + page._errs.length : ''));
  } finally { await page.close(); }
}
async function stage2(browser, base, d, log) {
  const out = JSON.parse(fs.readFileSync(drawFile(d.id), 'utf8'));
  if (SEEDS.every(s => out.seeds[s] && out.seeds[s].vals.length >= K_BIG)) { log(d.id + ' already has ' + K_BIG + ' draws per sequence'); return; }
  const page = await openPage(browser, base, MINIFIED, false);
  try {
    const info = await setupDesign(page, d);
    if (Math.abs(info.nTotal - out.info.nTotal) > 1e-9) throw new Error('the Total differs from stage 1: ' + out.info.nTotal + ' -> ' + info.nTotal);
    const req = await buildRequest(page);
    if (JSON.stringify(req.prior) !== JSON.stringify(out.prior)) throw new Error('the planning distributions differ from stage 1');
    if (JSON.stringify(req.extras) !== JSON.stringify(out.extrasRecorded)) throw new Error('the recorded card quantities differ from stage 1');
    for (const seed of SEEDS) {
      // the continued sequence must be the stored one: draws 1 to 20 are repeated from the seed and compared with the stored draws
      const chk = await page.evaluate(([seed]) => { const G = window.__g; let s = (seed >>> 0), sA = (((seed ^ 0x9E3779B9) >>> 0) || 1);
        const rng = function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s >>> 0) / 4294967296; }, rngAttr = function () { sA ^= sA << 13; sA >>>= 0; sA ^= sA >>> 17; sA ^= sA << 5; sA >>>= 0; return (sA >>> 0) / 4294967296; };
        const v = []; for (let i = 0; i < 20; i++) { const ds = _v9308_evalDraw(_v9307_perturb(G.base, G.prior, rng, rngAttr), true).ds; v.push(ds.n === Infinity ? 'Inf' : (Number.isFinite(ds.n) ? ds.n : 'NaN')); } return v; }, [seed]);
      if (JSON.stringify(chk) !== JSON.stringify(out.seeds[seed].vals.slice(0, 20))) throw new Error('sequence ' + seed + ' does not repeat on a fresh page');
      await importRun(page, seed, out.seeds[seed]);
      out.continuation = Object.assign(out.continuation || {}, { [seed]: { first20RepeatedOnAFreshPage: true, continuedFromDraw: out.seeds[seed].vals.length } });
      await collect(page, d, out, seed, K_BIG, log);
    }
    out.pageErrors = (out.pageErrors || []).concat(page._errs); out.finishedStage2At = new Date().toISOString();
    fs.writeFileSync(drawFile(d.id), JSON.stringify(out));
    log(d.id + ' stage 2 done');
  } finally { await page.close(); }
}
// stage 1 again on another build of the release whose draws compute the same quantities (second amendment of 2026-11-26): the page's own
// 500-draw run, its printed texts and the intervals beside the other counts are read again, and draws 1 to 500 of the page's sequence are
// repeated by the loop and compared value by value (Total, state, the card quantities) with the stored ones. The stored draws (draws 501 to
// 5,000 of the page's sequence and the whole second sequence) are kept only when every comparison is identical; otherwise the script stops
// for that design and writes nothing. The build of the stored draws is kept in drawsSha256.
async function reread(browser, base, d, log) {
  const prev = JSON.parse(fs.readFileSync(drawFile(d.id), 'utf8'));
  const page = await openPage(browser, base, MINIFIED, false);
  try {
    const info = await setupDesign(page, d);
    log(d.id + ' set up: Total ' + info.nTotal + ' status ' + info.status + ' (' + [info.mode, info.outcome, info.style, info.phase, info.timing].join(', ') + ')');
    if (info.version !== '93.370') throw new Error('unexpected SCOPE_VERSION ' + info.version);
    if (info.K !== K_DEFAULT) throw new Error('the draws field is not at its default: ' + info.K);
    if (info.nTotal !== prev.info.nTotal) throw new Error('STOP: the Total differs from the stored one: ' + prev.info.nTotal + ' -> ' + info.nTotal);
    const own = await pageOwnInterval(page, info.mode);
    log(d.id + ' page interval (500 draws): ' + JSON.stringify(own.res && [own.res.lo, own.res.hi, own.res.status, own.res.source, own.res.counts, own.res.shown]) + ' in ' + own.seconds.toFixed(1) + ' s (' + own.clicked + ')');
    const derived = await settledDerivedCards(page);
    log(d.id + ' cards beside the Total: ' + derived.cards.map(c => c.id + ' ' + c.text).join('; ') + (derived.strata.length ? ' | strata ' + derived.strata.map(x => x.patientsText + ': ' + x.ci).join('; ') : ''));
    derived.totalRecord = await page.evaluate(() => { const S = ((window._publishedResult || {}).confidenceIntervals || {}).sampleSize || {}, r = S.nTotal, f = v => (v === Infinity ? 'Infinity' : ((typeof v === 'number' && !Number.isFinite(v)) ? 'NaN' : v)); return r ? { lo: f(r.lo), hi: f(r.hi), method: r.method || null, unbounded: r.unbounded === undefined ? null : r.unbounded } : null; });
    const info2 = await page.evaluate(() => ({ nTotal: window._publishedResult.nTotal }));
    if (info2.nTotal !== info.nTotal) throw new Error('the Total moved during the page run: ' + info.nTotal + ' -> ' + info2.nTotal);
    const req = await buildRequest(page);
    const priorSame = JSON.stringify(req.prior) === JSON.stringify(prev.prior), extrasListSame = JSON.stringify(req.extras) === JSON.stringify(prev.extrasRecorded);
    let done = 0; while (done < K_DEFAULT) done = (await drawChunk(page, 42, CHUNK)).done;
    const ex = await exportRun(page, 42), s500 = await summarize(page, 42, K_DEFAULT), st = prev.seeds[42];
    const cmp = { totalIdentical: info.nTotal === prev.info.nTotal, priorIdentical: priorSame, extrasListIdentical: extrasListSame,
      valuesIdentical: JSON.stringify(ex.vals) === JSON.stringify(st.vals.slice(0, K_DEFAULT)), statesIdentical: JSON.stringify(ex.states) === JSON.stringify(st.states.slice(0, K_DEFAULT)),
      cardQuantitiesIdentical: JSON.stringify(ex.extras) === JSON.stringify((st.extras || []).slice(0, K_DEFAULT)), engineSummaryIdentical: JSON.stringify(s500) === JSON.stringify(st.engine500) };
    const allSame = Object.keys(cmp).every(k => cmp[k]);
    log(d.id + ' draws 1 to 500 of the page\'s sequence against the stored ones: ' + JSON.stringify(cmp));
    if (!allSame) throw new Error('STOP: the repeated draws differ from the stored ones: ' + JSON.stringify(cmp));
    const out = Object.assign({}, prev, { build: MINIFIED, buildSha256: BUILD_SHA[MINIFIED], drawsSha256: prev.drawsSha256 || prev.buildSha256, info, pageOwn: own, derived,
      reread: Object.assign({ at: new Date().toISOString(), buildSha256: BUILD_SHA[MINIFIED], storedDrawsSha256: prev.drawsSha256 || prev.buildSha256 }, cmp),
      identity500: sameInterval(s500, own.res) && sameInterval(st.engine500, own.res), pageErrors: page._errs, finishedStage1At: new Date().toISOString() });
    fs.writeFileSync(drawFile(d.id), JSON.stringify(out));
    log(d.id + ' stage 1 read again; identity of draws 1 to 500 with the page interval: ' + out.identity500 + (page._errs.length ? ' pageErrors ' + page._errs.length : ''));
  } finally { await page.close(); }
}
(async () => {
  const cmd = process.argv[2] || 'pilot', ids = process.argv.slice(3);
  const { srv, base } = await serve(); const browser = await chromium.launch({ headless: true });
  const log = m => console.log(new Date().toISOString().slice(11, 19) + ' ' + m);
  log('builds from ' + BUILDS + ' ' + JSON.stringify(BUILD_SHA));
  fs.mkdirSync(path.join(OUT, 'results', 'draws'), { recursive: true });
  if (cmd !== 'recheck') fs.writeFileSync(path.join(OUT, 'results', 'builds.json'), JSON.stringify({ note: 'SHA-256 of the two calculator files that were measured', files: BUILD_SHA, version: '93.370' }, null, 1));
  const pickDesigns = () => (ids.length ? ids.map(id => { const d = DESIGNS.find(x => x.id === id); if (!d) throw new Error('unknown design ' + id); return d; }) : DESIGNS);
  try {
    if (cmd === 'pilot') {   // feasibility only: set each design up and time 40 draws; no interval is computed
      const f = path.join(OUT, 'results', 'pilot-timing.json'); let rows = []; try { rows = ids.length ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; } catch (e) { rows = []; }
      for (const d of pickDesigns()) {
        const page = await openPage(browser, base, MINIFIED, false);
        try { const t0 = Date.now(), info = await setupDesign(page, d); const req = await buildRequest(page); const st = await drawChunk(page, 7, 40);
          const row = { id: d.id, nTotal: info.nTotal, status: info.status, mode: info.mode, outcome: info.outcome, style: info.style, phase: info.phase, timing: info.timing, perfMetric: info.perfMetric, readerPowerMethod: info.readerPowerMethod, ordSim: info.ordSim, apSim: info.apSim, unit: info.unit, priorFields: req.priorFields, msPerDraw: +(st.ms / 40).toFixed(1), setupSeconds: +((Date.now() - t0) / 1000).toFixed(1), errs: page._errs.length };
          rows = rows.filter(r => r.id !== d.id).concat([row]); log(JSON.stringify(row)); }
        catch (e) { log(d.id + ' PILOT FAILED: ' + String(e && e.message || e).slice(0, 300)); rows = rows.filter(r => r.id !== d.id).concat([{ id: d.id, error: String(e && e.message || e).slice(0, 300) }]); }
        finally { await page.close(); }
        fs.writeFileSync(f, JSON.stringify(rows, null, 1));
      }
    } else if (cmd === 'run500') {
      for (const d of pickDesigns()) { if (!ids.length && fs.existsSync(drawFile(d.id))) continue; try { await stage1(browser, base, d, log); } catch (e) { log(d.id + ' FAILED: ' + String(e && e.stack || e).slice(0, 600)); } }
    } else if (cmd === 'reread') {
      for (const d of pickDesigns()) { if (!fs.existsSync(drawFile(d.id))) { log(d.id + ' has no stored draws file'); continue; } try { await reread(browser, base, d, log); } catch (e) { log(d.id + ' FAILED: ' + String(e && e.stack || e).slice(0, 600)); } }
    } else if (cmd === 'extend') {
      for (const d of pickDesigns()) { if (!fs.existsSync(drawFile(d.id))) { log(d.id + ' has no stage 1 file'); continue; } try { await stage2(browser, base, d, log); } catch (e) { log(d.id + ' FAILED: ' + String(e && e.stack || e).slice(0, 600)); } }
    } else if (cmd === 'parity') {
      // (1) readable build: draws 1 to 500 of the page's sequence are the draws of the compressed build;
      // (2) worker path at the default 500 draws (Live CI on): the interval, the status and the counts the worker publishes are those of the page's own run;
      // (3) worker path with the draws field at 5,000 (designs named after the word "worker5000"): the endpoints of draws 1 to 5,000
      const f = path.join(OUT, 'results', 'parity.json'); let res = { builds: BUILD_SHA, readable: [], worker500: [], worker5000: [] }; try { res = Object.assign(res, JSON.parse(fs.readFileSync(f, 'utf8'))); res.builds = BUILD_SHA; } catch (e) { /* first run */ }
      const split = ids.indexOf('worker5000'), ids500 = split < 0 ? ids : ids.slice(0, split), ids5000 = split < 0 ? [] : ids.slice(split + 1);
      const save = () => fs.writeFileSync(f, JSON.stringify(res, null, 1));
      const readWorker = (pw, K) => pw.evaluate((K) => { const P = window._publishedResult || {}, pi = P._v9307_planningInterval; if (!pi || pi.kind !== 'monte-carlo' || pi.K !== K) return null; return true; }, K);
      for (const id of ids500) {
        const d = DESIGNS.find(x => x.id === id), ref = JSON.parse(fs.readFileSync(drawFile(id), 'utf8'));
        const page = await openPage(browser, base, READABLE, false);
        try { const info = await setupDesign(page, d); await buildRequest(page); let done = 0; while (done < K_DEFAULT) done = (await drawChunk(page, 42, CHUNK)).done;
          const s = await summarize(page, 42, K_DEFAULT), ex = await exportRun(page, 42);
          const same = JSON.stringify(ex.vals) === JSON.stringify(ref.seeds[42].vals.slice(0, K_DEFAULT)) && JSON.stringify(ex.states) === JSON.stringify(ref.seeds[42].states.slice(0, K_DEFAULT));
          res.readable = res.readable.filter(r => r.id !== id).concat([{ id, version: info.version, nTotalReadable: info.nTotal, nTotalMinified: ref.info.nTotal, readable: s, minified: ref.seeds[42].engine500, drawsIdentical: same, totalsIdentical: info.nTotal === ref.info.nTotal }]); log('readable ' + id + ': draws identical ' + same + ', Total identical ' + (info.nTotal === ref.info.nTotal)); save();
        } finally { await page.close(); }
        const pw = await openPage(browser, base, MINIFIED, true);   // Live CI on: the background worker computes the interval at the default 500 draws
        try {
          const t0 = Date.now(), info = await setupDesign(pw, d); let r = null, first = null;
          const setField = (fid, v) => pw.evaluate(([fid, v]) => { const e = document.getElementById(fid); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }, [fid, v]);
          const stopped = () => pw.evaluate(() => /time limit/i.test((document.getElementById('nTotalCIValue') || {}).textContent || ''));
          // (a) the automatic run with every field at its default (time limit 180 s): finished, or stopped at the limit
          while (Date.now() - t0 < 900000) { if (await readWorker(pw, K_DEFAULT)) { await sleep(1500); r = await readPageInterval(pw); first = { finished: true, seconds: (Date.now() - t0) / 1000 }; break; } if (await stopped()) { first = { finished: false, stoppedAtTimeLimit: true, seconds: (Date.now() - t0) / 1000, printed: await pw.evaluate(() => (document.getElementById('nTotalCIValue') || {}).textContent || '') }; break; } await sleep(1000); }
          // (b) if the shared machine did not finish the run inside the default limit: the limit is raised to its maximum and the run is
          // requested again at 500 draws (the draws field is moved to 5 and back to 500, which starts a new request each time)
          if (!r) {
            await setField('cicfg_mcTimeoutSec', 3600); await setField('cicfg_mcIterations', 5);
            let t1 = Date.now(); while (Date.now() - t1 < 900000) { if (await readWorker(pw, 5)) break; await sleep(1000); }
            await setField('cicfg_mcIterations', K_DEFAULT);
            t1 = Date.now(); while (Date.now() - t1 < 7200000) { if (await readWorker(pw, K_DEFAULT)) { await sleep(1500); r = await readPageInterval(pw); break; } await sleep(1000); }
          }
          const own = ref.pageOwn.res;
          res.worker500 = res.worker500.filter(x => x.id !== id).concat([{ id, live: info.live, nTotal: info.nTotal, automaticRunAtDefaultLimit: first, worker: r, page: { lo: own.lo, hi: own.hi, status: own.status, counts: own.counts, resolved: own.resolved, shown: own.shown, source: own.source }, seconds: (Date.now() - t0) / 1000,
            identical: !!r && r.source === 'worker' && sameInterval(r, own) && r.shown === own.shown }]);
          log('worker 500 ' + id + ': ' + JSON.stringify(res.worker500[res.worker500.length - 1]).slice(0, 700)); save();
        } finally { await pw.close(); }
      }
      for (const id of ids5000) {
        const d = DESIGNS.find(x => x.id === id), ref = JSON.parse(fs.readFileSync(drawFile(id), 'utf8'));
        if (ref.seeds[42].vals.length < K_BIG) { log('worker 5000 ' + id + ': the replica has fewer than 5,000 draws'); continue; }
        const pw = await openPage(browser, base, MINIFIED, true);
        try {
          const info = await setupDesign(pw, d);   // a preset resets the draws field, so the field is set after the design
          await pw.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }; set('cicfg_mcTimeoutSec', 3600); set('cicfg_mcIterations', 5000); });
          const t0 = Date.now(); let r = null;
          while (Date.now() - t0 < 7200000) { if (await readWorker(pw, K_BIG)) { await sleep(1500); r = await readPageInterval(pw); break; } await sleep(1000); }
          const stored = ref.seeds[42], n = v => (v === 'Inf' ? Infinity : (v === 'NaN' ? NaN : v)), nm = { f: 'finite', u: 'unattainable', r: 'unresolved', e: 'error' };
          const e = await pw.evaluate(([vals, states]) => { const s = _v9276_mcSummarize(vals.map(v => (v === 'Inf' ? Infinity : (v === 'NaN' ? NaN : v))), states, 0.025, {}); const f = v => (v === Infinity ? 'Infinity' : (Number.isNaN(v) ? 'NaN' : v)); return { status: s.status, lo: f(s.lo), hi: f(s.hi), counts: s.counts, resolved: s.resolved ? { n: s.resolved.n, lo: f(s.resolved.lo), hi: f(s.resolved.hi) } : null }; }, [stored.vals.slice(0, K_BIG), stored.states.slice(0, K_BIG).map(s => nm[s])]);
          res.worker5000 = res.worker5000.filter(x => x.id !== id).concat([{ id, live: info.live, nTotal: info.nTotal, worker: r, replica: e, secondsAfterSetup: (Date.now() - t0) / 1000, identical: !!r && r.source === 'worker' && sameInterval(e, r) }]);
          log('worker 5000 ' + id + ': ' + JSON.stringify(res.worker5000[res.worker5000.length - 1]).slice(0, 600)); save();
        } finally { await pw.close(); }
      }
    } else if (cmd === 'recheck') {
      // a re-read of the stored results on another copy of the build (SCOPE_G_BUILDS): for each design, the Total and draws 1 to 500 of the
      // page's sequence on that copy are compared with the stored ones. Nothing stored is changed; the outcome is written to results/recheck.json.
      const rows = [];
      for (const d of pickDesigns()) {
        const ref = JSON.parse(fs.readFileSync(drawFile(d.id), 'utf8'));
        const page = await openPage(browser, base, MINIFIED, false);
        try { const info = await setupDesign(page, d); await buildRequest(page); let done = 0; while (done < K_DEFAULT) done = (await drawChunk(page, 42, CHUNK)).done;
          const ex = await exportRun(page, 42);
          const row = { id: d.id, storedBuildSha256: ref.buildSha256, thisBuildSha256: BUILD_SHA[MINIFIED], storedTotal: ref.info.nTotal, thisTotal: info.nTotal, totalIdentical: info.nTotal === ref.info.nTotal,
            drawsIdentical: JSON.stringify(ex.vals) === JSON.stringify(ref.seeds[42].vals.slice(0, K_DEFAULT)) && JSON.stringify(ex.states) === JSON.stringify(ref.seeds[42].states.slice(0, K_DEFAULT)) };
          rows.push(row); log('recheck ' + JSON.stringify(row));
        } catch (e) { rows.push({ id: d.id, error: String(e && e.message || e).slice(0, 300) }); log('recheck ' + d.id + ' FAILED: ' + String(e && e.message || e).slice(0, 300)); }
        finally { await page.close(); }
        fs.writeFileSync(path.join(OUT, 'results', 'recheck.json'), JSON.stringify({ builds: BUILD_SHA, designs: rows }, null, 1));
      }
    } else throw new Error('unknown command ' + cmd);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

// Validation study (g), exploratory check (no criterion; stated in the protocol before the run): the unresolved branch of the status
// accounting. A run may contain no unresolved draw, so this check shows what SCOPE does with one. Run from the repository root:
//   export SCOPE_G_BUILDS=<folder that holds index.html>   (default: the repository root)
//   node validation/studies/g-interval-stability/scripts/unresolved_branch_check.js
// Part 0 regenerates, with the page's own _v9307_perturb, the planning inputs of draw 4,598 of the second sequence (seed 20261122) of the
// default Hybrid design and compares them with the inputs written out below. Part 1 evaluates the kernel once at those inputs and reports the
// kernel's status, Total and reason code and the state that the draw classifier gives it; the state is compared with that of the same draw in
// stage 2 of this run (results/draws/hybrid.json). Part 2 passes a kernel result with each search-limit reason code of interest to the page's
// own classifier (_v9276_mcDrawState). Part 3 gives the page's own summary (_v9276_mcSummarize) and the page's own text
// (_v9276_incompleteDisplayText, _v9294_incompleteMarkerTitle) for 500 draws of which one is unresolved, and for 500 draws of which 2 are
// unattainable and one is unresolved. No Monte Carlo run is started.
// Writes results/unresolved-branch-check.json.
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const { chromium } = require('playwright');
const OUT = path.resolve('validation/studies/g-interval-stability');
const BUILDS = process.env.SCOPE_G_BUILDS ? path.resolve(process.env.SCOPE_G_BUILDS) : path.resolve('.');
// one draw of the default Hybrid design's planning inputs (two classes; reference error; reader variance components; reader effect)
const DRAW = { prev: [0.5249441656696054, 0.47505583433039456], epsSe: 0.03717521594092937, epsSp: 0.03717521594092937, rho_1: 0.4349145115966096, rho_2: 0.44038898797926346, rho_3: 0.2959210952588924,
  sigma2_TR: 0.00030654013147876305, sigma2_eps: 0.003220607098152851, delta_se: 0.045296922926006025, Se: 0.9582769898297012, Sp: 0.9692664161151336, dropRate: 0.04315914495866545 };
(async () => {
  const file = path.join(BUILDS, 'index.html'), sha = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const srv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); fs.createReadStream(file).pipe(res); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); page.setDefaultTimeout(0);
    await page.route('**/*', r => { const u = r.request().url(); if (u.startsWith(base) || u.startsWith('blob:') || u.startsWith('data:')) r.continue(); else r.abort(); });
    await page.goto(base + '/index.html?liveci=0', { timeout: 900000, waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof window.calculate === 'function', null, { timeout: 900000 });
    await page.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)); document.querySelector('input[name="mode"][value="hybrid"]').click(); await W(1500); window.calculate(); await W(1500); });
    let prev = null, same = 0; const t0 = Date.now();
    while (Date.now() - t0 < 900000) { const s = await page.evaluate(() => JSON.stringify([window._publishedResult.nTotal, window._publishedResult.status])); if (s === prev) { same++; if (same >= 4) break; } else same = 0; prev = s; await new Promise(r => setTimeout(r, 1500)); }
    const out = await page.evaluate((D) => {
      const f = v => (v === Infinity ? 'Infinity' : ((typeof v === 'number' && Number.isNaN(v)) ? 'NaN' : v));
      // part 0: the planning inputs of draw 4,598 of the sequence that starts at seed 20261122 (no kernel run: the inputs only)
      const base0 = _v9204_scrubFns(window.readInputs()), prior0 = _v9307_designPriorSpec(base0); let s0 = (20261122 >>> 0), sA0 = (((20261122 ^ 0x9E3779B9) >>> 0) || 1);
      const rng0 = function () { s0 ^= s0 << 13; s0 >>>= 0; s0 ^= s0 >>> 17; s0 ^= s0 << 5; s0 >>>= 0; return (s0 >>> 0) / 4294967296; }, rngA0 = function () { sA0 ^= sA0 << 13; sA0 >>>= 0; sA0 ^= sA0 >>> 17; sA0 ^= sA0 << 5; sA0 >>>= 0; return (sA0 >>> 0) / 4294967296; };
      let p0 = null; for (let i = 0; i < 4598; i++) p0 = _v9307_perturb(base0, prior0, rng0, rngA0);
      const got0 = { prev: [p0.classComposition[0].prev, p0.classComposition[1].prev] }; ['epsSe', 'epsSp', 'rho_1', 'rho_2', 'rho_3', 'sigma2_TR', 'sigma2_eps', 'delta_se', 'Se', 'Sp', 'dropRate'].forEach(k => { got0[k] = p0[k]; });
      let maxDiff0 = Math.max(Math.abs(got0.prev[0] - D.prev[0]), Math.abs(got0.prev[1] - D.prev[1])); ['epsSe', 'epsSp', 'rho_1', 'rho_2', 'rho_3', 'sigma2_TR', 'sigma2_eps', 'delta_se', 'Se', 'Sp', 'dropRate'].forEach(k => { maxDiff0 = Math.max(maxDiff0, Math.abs(got0[k] - D[k])); });
      const part0 = { sequenceSeed: 20261122, draw: 4598, inputsOfThatDraw: got0, largestAbsoluteDifferenceFromTheListedInputs: maxDiff0 };
      // part 1: the kernel at the listed inputs
      const I = _v9204_scrubFns(window.readInputs());
      I.classComposition[0].prev = D.prev[0]; I.classComposition[1].prev = D.prev[1];
      ['epsSe', 'epsSp', 'rho_1', 'rho_2', 'rho_3', 'sigma2_TR', 'sigma2_eps', 'delta_se', 'Se', 'Sp', 'dropRate'].forEach(k => { I[k] = D[k]; });
      const ev = _v9308_evalDraw(I, true), R = ev.kr && ev.kr.result;
      const part1 = { baseTotal: window._publishedResult.nTotal, mode: I.mode, kernelStatus: R ? R.status : null, kernelTotal: R ? f(R.nTotal) : null, reasonCodes: R ? (R.statusReasons || []).map(x => x && x.code) : null, reasonMessage: R && R.statusReasons && R.statusReasons[0] ? String(R.statusReasons[0].message).slice(0, 400) : null, drawState: ev.ds.state, drawTotal: f(ev.ds.n) };
      // part 2: the classifier on a result that carries a search-limit reason code, and on one without a declared reason
      const cls = (status, n, code) => _v9276_mcDrawState({ result: { status: status, nTotal: n, statusReasons: code ? [{ code: code, message: code + ': the search stopped at its budget; not proven unattainable' }] : [] } }).state;
      const part2 = ['assistive-arm-search-limit', 'mrmc-search-limit', 'mrmc-floor-search-limit', 'sesp-search-limit', 'ba-search-limit', 'wk-search-limit'].map(c => ({ kernelStatus: 'incomplete', reasonCode: c, state: cls('incomplete', NaN, c) }))
        .concat([{ kernelStatus: 'unattainable', reasonCode: 'assistive-arm-unattainable', state: cls('unattainable', Infinity, 'assistive-arm-unattainable') }, { kernelStatus: 'incomplete', reasonCode: null, state: cls('incomplete', NaN, null) }]);
      const armCode = [_v9335_armReasonCode('mrmc-search-limit', ''), _v9335_armReasonCode('', 'search-limit: not proven unattainable'), _v9335_armReasonCode('mrmc-unattainable', 'no case count reaches the target power')];
      // part 3: 500 draws of which one is unresolved (499 finite Totals 1,001 to 1,499) and what the page prints for them
      const vals = [], states = []; for (let i = 0; i < 499; i++) { vals.push(1001 + i); states.push('finite'); } vals.push(NaN); states.push('unresolved');
      const s = _v9276_mcSummarize(vals, states, 0.025, { K: 500, seed: 42 });
      const part3 = { status: s.status, lo: f(s.lo), hi: f(s.hi), counts: s.counts, resolved: s.resolved ? { n: s.resolved.n, lo: f(s.resolved.lo), hi: f(s.resolved.hi) } : null, printed: _v9276_incompleteDisplayText(s, '95% UI: '), markerTitle: _v9294_incompleteMarkerTitle(s) };
      // part 3, second case: 497 finite Totals (1,001 to 1,497), 2 unattainable and 1 unresolved
      const v2 = [], s2 = []; for (let i = 0; i < 497; i++) { v2.push(1001 + i); s2.push('finite'); } v2.push(Infinity, Infinity, NaN); s2.push('unattainable', 'unattainable', 'unresolved');
      const t2 = _v9276_mcSummarize(v2, s2, 0.025, { K: 500, seed: 42 });
      const part3b = { status: t2.status, counts: t2.counts, resolved: t2.resolved ? { n: t2.resolved.n, lo: f(t2.resolved.lo), hi: f(t2.resolved.hi) } : null, printed: _v9276_incompleteDisplayText(t2, '95% UI: '), markerTitle: _v9294_incompleteMarkerTitle(t2) };
      return { version: SCOPE_VERSION, part0, part1, part2, armReasonCode: armCode, part3, part3b };
    }, DRAW);
    out.build = 'index.html'; out.buildSha256 = sha; out.draw = DRAW;
    // the same draw in stage 2 of this run
    let stage2 = null; try { const H = JSON.parse(fs.readFileSync(path.join(OUT, 'results', 'draws', 'hybrid.json'), 'utf8')), r = H.seeds && H.seeds[20261122];
      if (r && r.vals.length >= 4598) { const nm = { f: 'finite', u: 'unattainable', r: 'unresolved', e: 'error' }; stage2 = { buildSha256: H.drawsSha256 || H.buildSha256, state: nm[r.states[4597]], total: r.vals[4597] }; } } catch (e) { stage2 = null; }
    out.stage2Draw4598 = stage2;   // buildSha256: the build on which the stored draw was computed (it can be another build of the release; see the protocol)
    out.checks = { listed_inputs_are_draw_4598_of_the_second_sequence: out.part0.largestAbsoluteDifferenceFromTheListedInputs < 1e-12,
      kernel_state_at_the_listed_inputs_equals_stage2: !!stage2 && stage2.state === out.part1.drawState && String(stage2.total) === String(out.part1.drawTotal === 'Infinity' ? 'Inf' : out.part1.drawTotal), classifier_counts_search_limit_as_unresolved: out.part2.slice(0, 6).every(x => x.state === 'unresolved'), unattainable_stays_unattainable: out.part2[6].state === 'unattainable', undeclared_reason_is_failed: out.part2[7].state === 'error',
      hybrid_arm_code_keeps_search_limit: out.armReasonCode[0] === 'assistive-arm-search-limit' && out.armReasonCode[1] === 'assistive-arm-search-limit' && out.armReasonCode[2] === 'assistive-arm-unattainable',
      one_unresolved_draw_makes_the_run_incomplete: out.part3.status === 'incomplete' && out.part3.counts.unresolved === 1 && out.part3.resolved.n === 499,
      printed_text_is_conditional_with_the_count: /conditional on the 499 of 500 draws that resolved; 1 stopped at the search budget \(unresolved\)/.test(out.part3.printed),
      second_case_incomplete_with_499_resolved: out.part3b.status === 'incomplete' && out.part3b.counts.unresolved === 1 && out.part3b.counts.unattainable === 2 && out.part3b.resolved.n === 499,
      second_case_text_and_title_give_the_unattainable_draws: /2 of the resolved draws required an unattainable design/.test(out.part3b.printed) && /1 stopped at the search budget/.test(out.part3b.printed) && /2 of the resolved draws required an unattainable design/.test(out.part3b.markerTitle) };
    fs.writeFileSync(path.join(OUT, 'results', 'unresolved-branch-check.json'), JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out, null, 1));
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

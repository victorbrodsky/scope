// Study (q), family 9: the two Hybrid identities of SCOPE 93.37, for the Total and for its planning interval.
// For each output type and style, at the page defaults and with unequal shares (SHARES below, fixed before the run), and for the two-class output also
// with the Hybrid arms pre-assigned (the enriched, arm-stratified routing; page defaults and unequal shares): the Autonomous design, the
// Assistive design, and the Hybrid workflow with every case routed to the AI (Q = 0 on every row or stratum) and with every case routed to readers
// (Q = 1). For each of the four: the published Total, the Total Cohort card, the status, and the Monte Carlo planning interval of the Total that the
// page publishes when the marker beside the Total is pressed (the page's own run of its own request at the page's defaults: 500 draws, seed 42), and
// the pooled rows that the Limited-sample section reads (published record pooledRows: kind, raw count, target; one pooled cohort).
// A fresh page per output type, style and share setting; the page is served over http (so the simulation worker of the ordinal design runs) by a
// local static server started by this script; a total is read only after any simulated count has left its pending state. Q is written to the
// page's state with the user-set flag, as a user's edit sets it. Live CI is off, so an interval runs only when its marker is pressed.
// Run from the repository root:
//   node validation/studies/q-remaining-pathways/hybrid_identities.js [build] [outputName] [noIntervals] [filter]
// build: path of the calculator file (default: the readable build pathology-ai-sample-size-calculator.html); '-' keeps the default.
// outputName: file name inside results/ (default hybrid-identities.csv); '-' keeps the default.
// noIntervals: 'totals' reads the Totals only (used for the second build); '-' reads the intervals too.
// filter: a regular expression on 'style outcome shares' (rows already in the output file are kept).
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.resolve('validation/studies/q-remaining-pathways');
const arg = (i) => (process.argv[i] && process.argv[i] !== '-') ? process.argv[i] : null;
const buildPath = path.resolve(arg(2) || 'pathology-ai-sample-size-calculator.html');
const ROOT = path.dirname(buildPath), build = path.basename(buildPath);
const outName = arg(3) || 'hybrid-identities.csv';
const INTERVALS = arg(4) !== 'totals';
const FILTER = arg(5) ? new RegExp(arg(5)) : null;
const SHA = crypto.createHash('sha256').update(fs.readFileSync(buildPath)).digest('hex');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
const OUTCOMES = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'];
const STYLES = ['fda', 'cap-gold'];
// unequal shares, entered row by row as a user types them (the last row of a composition that sums to 1 follows by the page's normalization):
// classes, grades and ranges: the share of each row; labels: the prevalence of each label; risk strata: the deployment weight of each stratum
const SHARES = { single: [0.6, 0.4], multi: [0.3, 0.15], ordinal: [0.4, 0.3, 0.2, 0.1], 'cont-segmented': [0.6, 0.4], 'prognostic-time-to-event': [0.5, 0.3, 0.2] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const csvCell = v => { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const outFile = path.join(HERE, 'results', outName);
  let rows = [];
  const keep = FILTER && fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : null;
  const browser = await chromium.launch({ headless: true });
  try {
    for (const style of STYLES) for (const outcome of OUTCOMES) for (const shares of ['page defaults', 'unequal shares', 'pre-assigned arms, page defaults', 'pre-assigned arms, unequal shares']) {
      if (/unequal shares/.test(shares) && !SHARES[outcome]) continue;
      if (/^pre-assigned/.test(shares) && outcome !== 'single') continue;
      const tag = style + ' ' + outcome + ' ' + shares;
      if (FILTER && !FILTER.test(tag)) continue;
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); page.setDefaultTimeout(0); const errors = []; page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await page.goto('http://127.0.0.1:' + port + '/' + build + '?liveci=0', { timeout: 900000 });
      await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 900000 });
      await sleep(1500);
      const click = async (n, v) => { const st = await page.evaluate(([n, v]) => { const e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [n, v]); await sleep(900); return st; };
      const typeIn = async (sel, v) => { const ok = await page.evaluate(([sel, v]) => { const e = document.querySelector(sel); if (!e) return false; e.value = String(v); ['input', 'change', 'blur'].forEach(t => e.dispatchEvent(new Event(t, { bubbles: true }))); return true; }, [sel, v]); await sleep(900); return ok; };
      // calculate; wait until no simulated count is pending; calculate again; then poll until three consecutive readings of the published total, status and card agree
      const settle = async () => { await page.evaluate(() => window.calculate()); const t0 = Date.now(); let st = 'none';
        while (Date.now() - t0 < 900000) { st = await page.evaluate(() => { const P = window._publishedResult, a = P._v9322_ordSim, b = P._v9322_apSim; return (a && a.status === 'pending') || (b && b.status === 'pending') ? 'pending' : ((a && a.status) || 'none'); }); if (st !== 'pending') break; await sleep(700); }
        await sleep(1500); await page.evaluate(() => window.calculate());
        let sig = '', same = 0; const t1 = Date.now();
        while (Date.now() - t1 < 240000 && same < 3) { await sleep(700); const s = await page.evaluate(() => { const P = window._publishedResult, a = P._v9322_ordSim; return String(P.nTotal) + '|' + P.status + '|' + ((document.getElementById('nTotal') || {}).textContent || '').trim() + '|' + ((a && a.status) || ''); }); if (s === sig && !/\|pending$/.test(s)) same++; else { sig = s; same = 0; } }
        return page.evaluate((sim) => { const P = window._publishedResult; const tx = id => ((document.getElementById(id) || {}).textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60); const rc = (n) => (document.querySelector('input[name=' + n + ']:checked') || {}).value;
          const S = window.SCOPE && window.SCOPE.strataState;
          const sh = (P.outcome === 'prognostic-time-to-event' || rc('outcome') === 'prognostic-time-to-event') ? (S ? S.weights.map(x => Number(x).toFixed(3)).join('/') : '') : (window.classComposition || []).map(r => Number(r.prev).toFixed(3)).join('/');
          const q = (rc('outcome') === 'prognostic-time-to-event') ? (S && S.qaQuotaPerStratum ? S.qaQuotaPerStratum.join('/') : '') : (window.classComposition || []).map(r => r.qa_quota).join('/');
          return { n: P.nTotal, card: tx('nTotal'), sticky: tx('stickyTotalValue'), status: P.status, reasons: (P.statusReasons || []).map(x => x.code).join(' '), sim: (P._v9322_ordSim && P._v9322_ordSim.status) || sim, style: rc('style'), mode: rc('mode'), sampling: rc('sampling'),
            mult: rc('multTest'), pm: rc('readerPowerMethod'), shares: sh, q: q, routing: rc('assistiveSamplingDesign'),
            pooled: P.pooledRows ? JSON.stringify({ kind: P.pooledRows.kind, raw: P.pooledRows.raw, target: P.pooledRows.target }) : '' }; }, st); };
      // the page's own Monte Carlo planning interval of the Total: press the marker beside the Total and wait for the published interval
      const interval = async (mode) => {
        if (!INTERVALS) return null;
        const t0 = Date.now(); let ready = null;
        while (Date.now() - t0 < 300000) { ready = await page.evaluate((mode) => { const P = window._publishedResult || {}, pi = P._v9307_planningInterval; if (pi && pi.kind === 'monte-carlo') return 'done';
            const b = document.getElementById('scopeMcRefineBtn_' + (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous)); return (b && !b.disabled) ? 'ready' : null; }, mode); if (ready) break; await sleep(1000); }
        if (ready === 'ready') await page.evaluate((mode) => { document.getElementById('scopeMcRefineBtn_' + (_V9307_TOTAL_KEYS[mode] || _V9307_TOTAL_KEYS.autonomous)).click(); }, mode);
        else if (ready !== 'done') return { status: 'not run (the marker was not ready; design status ' + (await page.evaluate(() => (window._publishedResult || {}).status)) + ')' };
        let res = null; const t1 = Date.now();
        while (Date.now() - t1 < 7200000) { res = await page.evaluate(() => { const P = window._publishedResult || {}, pi = P._v9307_planningInterval; if (!pi || pi.kind !== 'monte-carlo') return null; const f = v => (v === Infinity ? 'Infinity' : ((typeof v === 'number' && Number.isNaN(v)) ? 'NaN' : v));
            return { lo: f(pi.lo), hi: f(pi.hi), median: f(pi.median), status: pi.status, counts: JSON.stringify(pi.counts || null), K: pi.K, seed: pi.seed, shown: ((document.getElementById('nTotalCIValue') || {}).textContent || '').trim().replace(/\s+/g, ' ') }; }); if (res) break; await sleep(1000); }
        await sleep(1500);
        return res || { status: 'no interval within the time limit' }; };
      const setQ = (q) => page.evaluate((q) => { (window.classComposition || []).forEach(r => { r.qa_quota = q; r.qaQuotaUserSet = true; });
        const s = window.SCOPE && window.SCOPE.strataState; if (s && Array.isArray(s.weights)) { s.qaQuotaPerStratum = s.weights.map(() => q); s.qaQuotaUserSet = s.weights.map(() => true); } }, q);
      const st1 = await click('outcome', outcome), st2 = await click('style', style);
      let shareSteps = '';
      if (/unequal shares/.test(shares)) {
        const v = SHARES[outcome];
        if (outcome === 'prognostic-time-to-event') { for (let i = 0; i < v.length - 1; i++) shareSteps += (await typeIn('input.strata-cell-input[data-field="weight"][data-idx="' + i + '"]', v[i])) ? 'w' + i + '=' + v[i] + ' ' : 'missing w' + i + ' '; }
        else { const nrow = await page.evaluate(() => (window.classComposition || []).length); const m = (outcome === 'multi') ? v.length : Math.min(v.length, nrow) - 1;
          for (let i = 0; i < m; i++) shareSteps += (await typeIn('#compPrev_' + i, v[i])) ? 'row' + i + '=' + v[i] + ' ' : 'missing row' + i + ' '; }
      }
      const R = {};
      for (const [k, mode, q] of [['A', 'autonomous', null], ['S', 'assistive', null], ['H0', 'hybrid', 0], ['H1', 'hybrid', 1]]) {
        await click('mode', mode); await click('style', style); if (mode === 'hybrid') await click('assistiveSamplingDesign', /^pre-assigned/.test(shares) ? 'enriched' : 'natural'); if (q !== null) await setQ(q);
        R[k] = await settle(); R[k].ci = await interval(mode);
        console.log(tag, k, JSON.stringify(R[k]));
      }
      const ci = (x) => x.ci || {};
      const row = { style, outcome, shares, share_steps: shareSteps.trim(), clicks: st1 + '/' + st2,
        autonomous: R.A.n, hybrid_q0: R.H0.n, assistive: R.S.n, hybrid_q1: R.H1.n, card_autonomous: R.A.card, card_hybrid_q0: R.H0.card, card_assistive: R.S.card, card_hybrid_q1: R.H1.card,
        sticky_autonomous: R.A.sticky, sticky_hybrid_q0: R.H0.sticky, sticky_assistive: R.S.sticky, sticky_hybrid_q1: R.H1.sticky, status_autonomous: R.A.status, status_hybrid_q0: R.H0.status, status_assistive: R.S.status, status_hybrid_q1: R.H1.status };
      for (const [k, nm] of [['A', 'autonomous'], ['H0', 'hybrid_q0'], ['S', 'assistive'], ['H1', 'hybrid_q1']]) {
        row['ci_lo_' + nm] = ci(R[k]).lo; row['ci_hi_' + nm] = ci(R[k]).hi; row['ci_status_' + nm] = ci(R[k]).status; row['ci_counts_' + nm] = ci(R[k]).counts; row['ci_shown_' + nm] = ci(R[k]).shown; row['ci_draws_' + nm] = ci(R[k]).K; row['ci_seed_' + nm] = ci(R[k]).seed; }
      Object.assign(row, { shares_read: [R.A.shares, R.S.shares, R.H0.shares, R.H1.shares].join(' | '), q_read: [R.H0.q, R.H1.q].join(' | '), sampling_used: [R.A.sampling, R.S.sampling, R.H0.sampling, R.H1.sampling].join('/'),
        style_used: [R.A.style, R.S.style, R.H0.style, R.H1.style].join('/'), correction_used: [R.A.mult, R.S.mult, R.H0.mult, R.H1.mult].join('/'), reader_power_method: [R.S.pm, R.H1.pm].join('/'), sim: [R.A.sim, R.H0.sim].join('/'),
        reasons: [R.A.reasons, R.S.reasons, R.H0.reasons, R.H1.reasons].filter(Boolean).join(' | '), page_errors: errors.join('; '), version: await page.evaluate(() => SCOPE_VERSION), build: build, build_sha256: SHA });
      const up = x => isFinite(x) ? Math.ceil(x - 1e-9) : x, num = t => Number(String(t).replace(/[^0-9.]/g, ''));
      row.q0_total_identical = (R.A.status === R.H0.status) && (R.A.n === R.H0.n); row.q1_total_identical = (R.S.status === R.H1.status) && (R.S.n === R.H1.n);
      row.q0_total_rounded_up = (R.A.status === R.H0.status) && (up(R.A.n) === up(R.H0.n)); row.q1_total_rounded_up = (R.S.status === R.H1.status) && (up(R.S.n) === up(R.H1.n));
      row.q0_card = num(R.A.card) === num(R.H0.card); row.q1_card = num(R.S.card) === num(R.H1.card);
      const sameCi = (a, b) => !!(a && b && a.lo !== undefined && String(a.lo) === String(b.lo) && String(a.hi) === String(b.hi) && a.counts === b.counts && a.status === b.status);
      row.q0_interval_identical = INTERVALS ? sameCi(R.A.ci, R.H0.ci) : ''; row.q1_interval_identical = INTERVALS ? sameCi(R.S.ci, R.H1.ci) : '';
      Object.assign(row, { routing_hybrid: [R.H0.routing, R.H1.routing].join('/'), pooled_autonomous: R.A.pooled, pooled_hybrid_q0: R.H0.pooled, pooled_assistive: R.S.pooled, pooled_hybrid_q1: R.H1.pooled,
        q0_pooled_identical: R.A.pooled === R.H0.pooled, q1_pooled_identical: R.S.pooled === R.H1.pooled });
      rows.push(row); console.log(JSON.stringify(row));
      await page.close();
      // the file is rewritten after every design: rows of this run, then (for a filtered run) the earlier rows it did not read again
      const cols = Object.keys(rows[0]); let lines = rows.map(r => cols.map(c => csvCell(r[c] === undefined ? '' : r[c])).join(','));
      if (keep) { const [h, ...ls] = keep.trim().split('\n'); const seen = new Set(rows.map(r => r.style + ' ' + r.outcome + ' ' + r.shares)); const cells = l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
        lines = lines.concat(ls.filter(l => { const c = cells(l); return !seen.has(c[0] + ' ' + c[1] + ' ' + c[2]); })); }
      fs.writeFileSync(outFile, cols.join(',') + '\n' + lines.join('\n') + '\n');
    }
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(String(e && e.stack || e)); server.close(); process.exit(1); });

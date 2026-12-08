// SCOPE 93.37: the reader study planned from the Van Dyke pilot data when the pilot components come from different covariance estimators
// (results/estimator-components.csv, written by scripts/estimator_components.R). For 3 to 10 readers the case count is read with the page
// default (the exact power of the planned analysis) and with the Hillis approximation; AUC difference 0.05, two-sided alpha 0.05,
// power 0.80, 114 pilot cases, random readers and cases, fully crossed. Both builds; bit parity is asserted.
// Run from the repository root:  node validation/scripts/estimator.js   (writes results/browser-estimator.json)
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const pw = require('playwright');
const dir = path.resolve('validation');
const csv = fs.readFileSync(path.join(dir, 'results/estimator-components.csv'), 'utf8').trim().split('\n').map(l => l.match(/("([^"]|"")*"|[^,]+)/g).map(x => x.replace(/^"|"$/g, '')));
const H = csv[0], sets = csv.slice(1).map(r => Object.fromEntries(H.map((h, i) => [h, (h === 'set' || h === 'source') ? r[i] : Number(r[i])])));
(async () => { const b = await pw.chromium.launch(); const out = {}; try {
  for (const f of ['pathology-ai-sample-size-calculator.html', 'index.html']) {
    const p = await b.newPage(); await p.route(/^https?:/, r => r.abort());
    await p.goto('file://' + path.resolve(f) + '?liveci=0', { timeout: 180000 }); await p.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && document.getElementById('nTotal').textContent.trim(), null, { timeout: 180000 });
    out[f] = await p.evaluate((sets) => { const r = { version: SCOPE_VERSION, sets: [] };
      for (const s of sets) { const row = { set: s.set, source: s.source, sigma2_TR: s.sigma2_TR, sigma2_eps: s.sigma2_eps, Cov1: s.Cov1, Cov2: s.Cov2, Cov3: s.Cov3, readers: [] };
        for (let J = 3; J <= 10; J++) { const q = { J, sigma2_TR: s.sigma2_TR, sigma2_eps: s.sigma2_eps, rho_1: s.Cov1 / s.sigma2_eps, rho_2: s.Cov2 / s.sigma2_eps, rho_3: s.Cov3 / s.sigma2_eps, alpha2: 0.05, delta: 0.05, power: 0.8, inference: 'random', nested: false, caseNested: null, G: 1 };
          const e = _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'exact' }), 114, {}), h = _v9276_orHillisSolveN(Object.assign({}, q, { powerMethod: 'hillis' }), 114, {});
          const psd = _v9336_orPsdJ(q);   // the covariance condition for these readers (logs/comparison-protocol.md, section 7)
          row.readers.push({ J, exact: e.status === 'ok' ? e.N_cases : null, statusExact: e.status, hillis: h.status === 'ok' ? h.N_cases : null, statusHillis: h.status, best: e.bestPossiblePower == null ? null : e.bestPossiblePower,
            exactCheck: e.exactCheck ? JSON.parse(JSON.stringify(e.exactCheck)) : null, psdValue: psd ? psd.ev : null }); }
        r.sets.push(row); }
      return r; }, sets);
    assert.equal(out[f].version, '93.370'); await p.close();
  }
  const k = Object.keys(out); assert.deepEqual(out[k[0]], out[k[1]], 'the two builds differ');
  fs.writeFileSync(path.join(dir, 'results/browser-estimator.json'), JSON.stringify(out, null, 2));
  for (const s of out[k[0]].sets) console.log(s.set.padEnd(24), s.readers.map(x => 'J' + x.J + ': ' + (x.exact == null ? x.statusExact + (x.best == null ? '' : ' (best ' + x.best.toFixed(3) + ')') : x.exact + (x.hillis !== x.exact ? ' (' + x.hillis + ')' : ''))).join('  '));
  console.log('PASS: the readable and the compressed build return identical counts (default: exact power; Hillis approximation in parentheses where it differs)');
} finally { await b.close(); } })().catch(e => { console.error(e); process.exitCode = 1; });

// Study (q), family 9: the prognostic Hybrid identities under each multiplicity correction across risk strata.
// For each style, a fresh page per reading: the Autonomous design, the Hybrid workflow with Q = 0 in every stratum, the Assistive design and the
// Hybrid workflow with Q = 1 in every stratum, each with the correction the page opens on and with Holm selected. The correction that is checked
// when the total is read is stored with the total, beside the correction the calculation uses (readInputs().multTest: where the Multiple-testing
// correction card is hidden the stored selection has no effect). Then the Hybrid management decision (the page's routing, Q = 0.5 in every
// stratum) as the page opens it and with Holm selected at the default endpoint before the endpoint is switched (the card is hidden there).
// Output: results/hybrid-prognostic-corrections.csv
// Run from the repository root:
//   node validation/studies/q-remaining-pathways/hybrid_prognostic_corrections.js [build] [outputName]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.resolve('validation/studies/q-remaining-pathways');
const build = (process.argv[2] && process.argv[2] !== '-') ? process.argv[2] : 'pathology-ai-sample-size-calculator.html';
const outName = (process.argv[3] && process.argv[3] !== '-') ? process.argv[3] : 'hybrid-prognostic-corrections.csv';
const SHA = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(build))).digest('hex');
(async () => { const b = await chromium.launch({ headless: true }); const rows = []; try {
  const plan = [];
  for (const style of ['fda', 'cap-gold']) for (const [mode, q] of [['autonomous', null], ['hybrid', 0], ['assistive', null], ['hybrid', 1]]) for (const corr of [null, 'holm']) plan.push([style, mode, q, corr, null]);
  for (const style of ['fda', 'cap-gold']) for (const corr of [null, 'holm']) plan.push([style, 'hybrid', null, corr, 'mgmt-decision']);
  for (const [style, mode, q, corr, endpoint] of plan) {
    const p = await b.newPage({ viewport: { width: 1440, height: 1000 } }); p.setDefaultTimeout(0); await p.route(/^https?:/, r => r.abort()); const errors = []; p.on('pageerror', e => errors.push(e.message.slice(0, 160)));
    await p.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 900000 }); await p.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult, null, { timeout: 900000 });
    const click = async (n, v) => { const st = await p.evaluate(([n, v]) => { const e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [n, v]); await p.waitForTimeout(900); return st; };
    const setQ = (q) => p.evaluate((q) => { const s = window.SCOPE.strataState; s.qaQuotaPerStratum = s.weights.map(() => q); s.qaQuotaUserSet = s.weights.map(() => true); }, q);
    const steps = [await click('outcome', 'prognostic-time-to-event'), await click('style', style), await click('mode', mode), await click('style', style)];
    if (q !== null) await setQ(q);
    if (corr) { steps.push(await click('multTest', corr)); if (q !== null) await setQ(q); }
    if (endpoint) steps.push(await click('prognosticEndpoint', endpoint));
    await p.evaluate(() => window.calculate());
    let sig = '', same = 0; const t0 = Date.now();
    while (Date.now() - t0 < 240000 && same < 3) { await p.waitForTimeout(700); const s = await p.evaluate(() => { const P = window._publishedResult; return String(P.nTotal) + '|' + P.status + '|' + ((document.getElementById('nTotal') || {}).textContent || '').trim(); }); if (s === sig) same++; else { sig = s; same = 0; } }
    const o = await p.evaluate(() => { const P = window._publishedResult, h = P.hybridPrognostic || {}, mt = document.querySelector('input[name=multTest]:checked');
      return { total_published: P.nTotal, total_card: (document.getElementById('nTotal') || {}).textContent.trim(), status: P.status, correction: mt ? mt.value : '', correction_used: (function () { try { return readInputs().multTest; } catch (e) { return 'error'; } })(), endpoint: (document.querySelector('input[name=prognosticEndpoint]:checked') || {}).value || '', mode: document.querySelector('input[name=mode]:checked').value, style: document.querySelector('input[name=style]:checked').value,
        hybrid_claims: h.K_active == null ? '' : h.K_active, hybrid_correction: h.stratification_method || '', reader_claim_level: h.mcnemar ? h.mcnemar.level : '', reader_claim_N: h.mcnemar ? h.mcnemar.N_eval : '', autonomous_part: h.mcnemar ? h.mcnemar.N_auto_part : '', strata: window.SCOPE.strataState.names.length, Q: (window.SCOPE.strataState.qaQuotaPerStratum || []).join(' '), version: SCOPE_VERSION }; });
    const row = Object.assign({ style_requested: style, design: endpoint === 'mgmt-decision' ? 'Hybrid management decision' : (mode === 'hybrid' ? 'Hybrid Q = ' + q : (mode === 'autonomous' ? 'Autonomous' : 'Assistive')), correction_requested: corr || 'as the page opens', steps: steps.join('/') }, o, { page_errors: errors.join('; '), build_sha256: SHA });
    rows.push(row); console.log(JSON.stringify(row)); await p.close();
  }
  const cols = Object.keys(rows[0]); fs.writeFileSync(path.join(HERE, 'results', outName), cols.join(',') + '\n' + rows.map(r => cols.map(c => { const v = String(r[c]); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n') + '\n');
} finally { await b.close(); } })().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });

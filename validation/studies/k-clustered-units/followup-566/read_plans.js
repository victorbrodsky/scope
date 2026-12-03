// #566 follow-up: SCOPE's plans for claims on units inside a part whose plan was the design effect alone (an imperfect reference, balanced
// accuracy, MCC, F1, the drift test of a Hybrid periodic check with Q = 0, and the Autonomous drift test beside it), read from one build.
// FDA-style, two classes, Se = Sp = 0.95, delta 0.05, alpha 0.025, power 0.80, no dropout or calibration reservation, object, 25 per part,
// one class per part (rho_mix 1), the Wilson score rule; rho_u 0.02 / 0.10 / 0.40, CV_u 0 / 0.5.
//   node read_plans.js <build.html> <out.json> [kind ...]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const build = path.resolve(process.argv[2]), OUT = process.argv[3], ONLY = process.argv.slice(4);   // optional: kinds to read
const W = ms => new Promise(r => setTimeout(r, ms));
const KINDS = {
  imp: [['field', 'epsSe', 0.05], ['field', 'epsSp', 0.05]], ba: [['radio', 'perfMetric', 'ba']], mcc: [['radio', 'perfMetric', 'mcc']], f1: [['radio', 'perfMetric', 'f1']],
  'hybq0-drift': [['radio', 'mode', 'hybrid'], ['radio', 'timing', 'periodic'], ['q', 0]], 'aut-drift': [['radio', 'timing', 'periodic']] };
const D = [];
for (const k of Object.keys(KINDS)) for (const cv of [0, 0.5]) for (const rho of [0.02, 0.10, 0.40]) D.push({ id: k + '-cv' + cv + '-' + rho, kind: k, cv, rho });
(async () => {
  const b = await chromium.launch(), out = [];
  for (const d of D.filter(x => !ONLY.length || ONLY.includes(x.kind))) {
    const p = await b.newPage(); p.setDefaultTimeout(300000); await p.route(/^https?:/, r => r.abort());
    await p.goto('file://' + build + '?liveci=0'); await p.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof window.calculate === 'function');
    const r = await p.evaluate(async ([d, extra]) => {
      const W = ms => new Promise(r => setTimeout(r, ms)), miss = [];
      const act = async (s) => {
        if (s[0] === 'radio') { const e = document.querySelector(`input[name="${s[1]}"][value="${s[2]}"]`); if (!e || e.disabled) miss.push(s.join(' ')); else if (!e.checked) e.click(); }
        else if (s[0] === 'field') { const e = document.getElementById(s[1]); if (!e) { miss.push(s.join(' ')); return; } e.value = String(s[2]); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (s[0] === 'unit') { const e = document.getElementById('diagnosticUnit'); e.value = s[1]; e.dispatchEvent(new Event('change', { bubbles: true })); }
        else if (s[0] === 'q') (window.classComposition || []).forEach(r => { r.qa_quota = s[1]; r.qaQuotaUserSet = true; });
        await W(300); };
      const pre = extra.filter(s => s[0] === 'radio' && (s[1] === 'mode' || s[1] === 'timing'));
      for (const s of [['radio', 'style', 'fda']].concat(pre, [['field', 'power', 0.8], ['field', 'pCalib', 0], ['field', 'dropRate', 0], ['field', 'DEFF', 1], ['field', 'partsPerPatient', 1],
        ['unit', 'object'], ['field', 'Se', 0.95], ['field', 'Sp', 0.95], ['field', 'delta', 0.05], ['field', 'unitsPerPart', 25], ['radio', 'seSpAnalysisInterval', 'wilson'],
        ['field', 'unitsPerPartCV', d.cv], ['field', 'unitICC', d.rho], ['field', 'unitClassICC', 1]], extra.filter(s => !pre.includes(s)))) await act(s);
      await W(800); window.calculate(); await W(3000); window.calculate(); await W(3000);
      const I = readInputs(), P = window._publishedResult || {}, u = I._v9332_unit || {}, ex = u.exact || {}, t = id => ((document.getElementById(id) || {}).textContent || '').replace(/\s+/g, ' ').trim();
      return { miss, status: P.status, nTotal: P.nTotal, perRowEval: P.perRowEval, perRowTarget: P.perRowTarget, D: u.D, Dmodel: u.Dmodel, Du: u.Du, check: ex.status || null, reason: ex.reason || null,
        checkParts: ex.P || null, alpha: ex.alpha || (ex.largeSample && ex.largeSample.alpha) || null, n0check: ex.R0 || null, ls: ex.largeSample ? { n0: ex.largeSample.n0, nLS: ex.largeSample.nLS } : null,
        total: t('nTotal'), parts: t('nParts'), version: window.SCOPE_VERSION || null };
    }, [d, KINDS[d.kind]]);
    out.push(Object.assign({ id: d.id, kind: d.kind, cv: d.cv, rho: d.rho }, r));
    console.log(JSON.stringify(out[out.length - 1]).slice(0, 300));
    fs.writeFileSync(OUT, JSON.stringify({ build: path.basename(build), sha256: require('crypto').createHash('sha256').update(fs.readFileSync(build)).digest('hex'), plans: out }, null, 1));
    await p.close();
  }
  await b.close();
})();

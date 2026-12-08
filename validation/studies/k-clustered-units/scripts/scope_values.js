// Validation study (k), step 1: SCOPE's plans for a claim on units inside a part, read from the two SCOPE 93.37 builds (readable and minified) in Chromium.
// One page per build; Autonomous, single-label, two classes, FDA-style, sensitivity / specificity, enriched sampling, validation, initial timing;
// one-sided alpha 0.025, power 0.80; no dropout, no calibration reservation, DEFF 1, one part per patient, error-free reference;
// Diagnostic unit = object; 25 units per part.
// Block A (one class per part: Class clustering within parts, unitClassICC, set to 1): for each claim (0.95 against 0.90; 0.85 against 0.75), rule
//   (score, exact), CV_u (0, 0.5) and rho_u (0.02, 0.10, 0.40), and for the primary claim with the exact rule also rho_u 0 and 1, it records the
//   per-class independent-unit requirement n0, each endpoint's design effect, the Total and the Parts card.
// Block B (classes mixed within parts: unitClassICC 0, 0.20 and the default 0.25): the primary claim, both rules, CV_u 0, rho_u 0, 0.02, 0.10, 0.40.
// Block C: the function-level exact clustered test of one claim with 25 eligible units per part (the single-claim illustration).
// Block D: the methods paragraph of four designs (the analysis SCOPE names).
// Run from the repository root:
//   node validation/studies/k-clustered-units/scripts/scope_values.js [readable build] [minified build]
// Defaults: the two calculator files at the repository root. The SHA-256 of each file read is written into the result.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const { chromium } = require('playwright');
const dir = path.resolve('validation/studies/k-clustered-units');
const builds = [path.resolve(process.argv[2] || 'pathology-ai-sample-size-calculator.html'), path.resolve(process.argv[3] || 'index.html')];
const T = 240000, sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
(async () => {
  const browser = await chromium.launch({ headless: true }); const all = [], shas = builds.map(sha);
  try {
    for (const build of builds) {
      const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); const errors = []; p.on('pageerror', e => errors.push(e.message));
      p.setDefaultTimeout(T); await p.route(/^https?:/, r => r.abort());
      await p.goto('file://' + build + '?liveci=0', { timeout: T, waitUntil: 'load' });
      await p.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof window.calculate === 'function', null, { timeout: T });
      const W = ms => new Promise(r => setTimeout(r, ms));
      const radio = (n, v) => p.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (e && !e.checked) e.click(); return !!e && e.checked && !e.disabled; }, [n, v]);
      const setv = (id, v) => p.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return Number(e.value); }, [id, v]);
      const mixDefault = await p.evaluate(() => Number(document.getElementById('unitClassICC').value));
      assert.equal(await radio('style', 'fda'), true); await W(1500);
      for (const [id, v] of [['power', 0.8], ['pCalib', 0], ['dropRate', 0], ['DEFF', 1], ['partsPerPatient', 1]]) assert.equal(await setv(id, v), v);
      assert.equal(await p.evaluate(() => { const s = document.getElementById('diagnosticUnit'); s.value = 'object'; s.dispatchEvent(new Event('change', { bubbles: true })); return s.value; }), 'object'); await W(1500);
      // one design: set the inputs, calculate, then poll until the cards show the published result of exactly these inputs
      const read = async (claim, rule, cv, rho, mix, wantMethods) => {
        for (const [id, v] of [['Se', claim.p1], ['Sp', claim.p1], ['delta', claim.delta]]) assert.equal(await setv(id, v), v);
        assert.equal(await radio('seSpAnalysisInterval', rule), true);
        for (const [id, v] of [['unitsPerPart', 25], ['unitsPerPartCV', cv], ['unitICC', rho], ['unitClassICC', mix]]) assert.equal(await setv(id, v), v);
        await W(600);
        const snap = (wantMethods) => p.evaluate((wantMethods) => {
          const I = readInputs(), P = window._publishedResult, t = id => ((document.getElementById(id) || {}).textContent || '').replace(/\s+/g, ' ').trim(), d = P.seSpDesign || {}, f = d.final || null;
          const ep = x => x ? { n: x.n, c: x.c, size: x.size, power: x.power, status: x.status } : null;
          return { version: SCOPE_VERSION, style: I.style, mode: I.mode, outcome: I.outcome, sampling: I.sampling, phase: I.phase, timing: I.timing, alpha: I.alpha, power: I.power, Se: I.Se, Sp: I.Sp, delta: I.delta,
            rule: I.seSpAnalysisInterval, epsSe: I.epsSe, epsSp: I.epsSp, dropRate: I.dropRate, pCalib: I.pCalib, DEFF: I.DEFF, DEFF_part: I.DEFF_part, classes: (I.classComposition || []).length,
            unit: JSON.parse(JSON.stringify(I._v9332_unit)), unitCls: P.unitCls || null, status: P.status, nTotal: P.nTotal, nPerClass: P.nPerClass, evalInfl: P._v9308_evalInfl, test: d.test,
            sens: ep(d.sensitivity), spec: ep(d.specificity),
            final: f ? { nPos: f.nPos, cPos: f.cPos, sizePos: f.sizePos, powerPos: f.powerPos, nNeg: f.nNeg, cNeg: f.cNeg, sizeNeg: f.sizeNeg, powerNeg: f.powerNeg, unit: f.unit, allocation: f.allocation } : null,
            card: { total: t('nTotal'), totalLabel: t('nTotalLabel'), parts: t('nParts'), partsUnit: t('nPartsUnit'), partsSub: t('nPartsSub') }, methods: wantMethods ? t('methodsParagraphText') : null };
        }, !!wantMethods);
        const num = s => Number(String(s).replace(/,/g, ''));
        // settled: the published result and the cards are those of exactly these inputs (the Total card may be the sum of the per-class ceilings)
        const settled = r => r.status === 'ok' && r.unit && r.unit.active && r.unit.mu === 25 && r.unit.cv === cv && r.unit.rho === rho && r.unit.mix === mix && r.rule === rule && r.Se === claim.p1 && r.Sp === claim.p1 && r.delta === claim.delta
          && r.test === ((rule === 'wilson') ? 'score' : 'exact') && r.sens && r.sens.status === 'ok' && Math.abs(r.nTotal - 2 * r.sens.n * r.unit.D) < 1e-6 * r.nTotal + 2.5
          && num(r.card.total) >= Math.ceil(r.nTotal - 1e-9) && num(r.card.total) <= Math.ceil(r.nTotal - 1e-9) + 2 && num(r.card.parts) === Math.ceil(num(r.card.total) / 25 - 1e-9)
          && r.card.partsSub.includes('ρ_u = ' + rho.toFixed(2)) && r.card.partsSub.includes(r.unit.D.toFixed(2))
          && (!wantMethods || (!/computing/i.test(r.methods) && r.methods.includes('ρ_u = ' + rho.toFixed(2)) && r.methods.includes('ρ_mix = ' + mix.toFixed(2)) && r.methods.includes(num(r.card.total).toLocaleString('en-US') + ' objects from')));
        const t0 = Date.now(); let r = null, last = null, same = 0;
        await p.evaluate(() => { window.calculate(); });
        for (;;) {
          await W(1200); r = await snap(wantMethods);
          const key = JSON.stringify([r.nTotal, r.card, r.unit, r.methods]);
          if (settled(r)) { same = (key === last) ? same + 1 : 1; if (same >= 2) break; } else same = 0;
          last = key;
          if (Date.now() - t0 > T) throw new Error('design not settled: ' + JSON.stringify({ claim, rule, cv, rho, mix, status: r.status, card: r.card, nTotal: r.nTotal, unit: r.unit }));
          if (!settled(r) && (Date.now() - t0) % 60000 < 1300) await p.evaluate(() => { window.calculate(); });
        }
        assert.equal(r.version, '93.370'); assert.equal(r.mode, 'autonomous'); assert.equal(r.outcome, 'single'); assert.equal(r.style, 'fda'); assert.equal(r.sampling, 'enriched'); assert.equal(r.classes, 2);
        assert.equal(r.dropRate, 0); assert.equal(r.pCalib, 0); assert.equal(r.DEFF_part, 1); assert.equal(r.power, 0.8); assert.equal(r.alpha, 0.025);
        assert.ok(!(r.epsSe > 0) && !(r.epsSp > 0)); assert.ok(r.unit.cls && r.unit.cls.on && r.unit.cls.K === 2);
        const u = r.unit, n0 = r.sens.n, ex = u.exact || {};
        return { claim: claim.id, p0: +(claim.p1 - claim.delta).toFixed(2), p1: claim.p1, rule: (rule === 'wilson') ? 'score' : 'exact', test: r.test, m_u: 25, cv_u: cv, rho_u: rho, rho_mix: mix, n0: n0, crit0: r.sens.c, size0: r.sens.size, power0: r.sens.power,
          n0Sp: r.spec.n, Du: u.Du, D: u.D, Dmodel: u.Dmodel, shares: u.cls.shares, dSe: u.cls.dPos, dSp: u.cls.dNeg, Dk: u.cls.Dk, bind: u.cls.bind,
          exactCheck: (ex.status === 'ok') ? (ex.raised ? 'raised' : 'not-raised') : (ex.reason || ex.status || 'na'),
          nLargeSample: (ex.largeSample && ex.largeSample.status === 'ok') ? ex.largeSample.nLS : null,   // #566: the large-sample count of the score rule where the check does not run
          unitsPerClassModel: n0 * u.D, partsOneClass: Math.ceil(n0 * u.D / 25 - 1e-9), nPerClass: r.nPerClass, nTotalUnits: r.nTotal, totalCard: num(r.card.total), partsTotalPage: num(r.card.parts),
          final: r.final, card: r.card, alpha: r.alpha, power: r.power, methods: r.methods };
      };
      const primary = { id: 'primary', p1: 0.95, delta: 0.05 }, secondary = { id: 'secondary', p1: 0.85, delta: 0.10 };
      const oneClass = [], mixed = [], methods = [];
      // Block A: one class per part (unitClassICC = 1)
      for (const claim of [primary, secondary]) for (const rule of ['wilson', 'exact']) for (const cv of [0, 0.5]) for (const rho of [0.02, 0.10, 0.40]) oneClass.push(await read(claim, rule, cv, rho, 1, false));
      for (const rho of [0, 1]) oneClass.push(await read(primary, 'exact', 0, rho, 1, false));
      console.log(path.basename(build), 'block A', oneClass.length);
      // Block B: classes mixed within parts
      for (const rule of ['wilson', 'exact']) for (const mix of [0.25, 0.20, 0]) for (const rho of [0, 0.02, 0.10, 0.40]) mixed.push(await read(primary, rule, 0, rho, mix, false));
      console.log(path.basename(build), 'block B', mixed.length);
      // Block D: the methods paragraph (the analysis SCOPE names) of four designs at rho_u 0.40
      for (const [rule, mix] of [['exact', 1], ['exact', 0.25], ['exact', 0], ['wilson', 0.25]]) { const m = await read(primary, rule, 0, 0.40, mix, true); methods.push({ rule: m.rule, rho_u: 0.40, rho_mix: mix, total: m.totalCard, parts: m.partsTotalPage, card: m.card, text: m.methods }); }
      // Block C: function-level values of the single-claim illustration (25 eligible units of one class per part, known rho_u), and the independent-unit designs
      const fn = await p.evaluate(() => ({
        n0: ['exact', 'score'].map(test => { const d = _v9276_designOneSampleBinomial({ p0: 0.90, p1: 0.95, alpha: 0.025, power: 0.80, test: test }); return { test: test, n: d.n, c: d.c, size: d.size, power: d.power }; }),
        exact: [0, 0.02, 0.10, 0.40, 1].map(rho => { const x = _v9332_bbExact(25, 0.90, 0.95, rho, 0.025, 0.80, 1, 1e9); return { rho: rho, parts: x.C, units: x.units, critical: x.critical, size: x.size, power: x.power, status: x.status }; }) }));
      assert.deepEqual(errors, []); all.push({ mixDefault, oneClass, mixed, methods, singleClaim: fn }); await p.close();
      console.log(path.basename(build), 'done; default of Class clustering within parts', mixDefault);
    }
    // the readable and the minified build must give identical values and identical methods text
    const strip = a => JSON.parse(JSON.stringify(a, (k, v) => (k === 'text' || k === 'methods') ? undefined : v));
    assert.deepEqual(strip(all[0]), strip(all[1]));
    all[0].methods.forEach((m, i) => { const a = m.text, b = all[1].methods[i].text; if (a !== b) { let k = 0; while (k < a.length && a[k] === b[k]) k++;
      throw new Error('methods text differs between the builds (design ' + i + ') at character ' + k + ':\n  readable: ' + JSON.stringify(a.slice(Math.max(0, k - 80), k + 120)) + '\n  minified: ' + JSON.stringify(b.slice(Math.max(0, k - 80), k + 120))); } });
    const A = all[0]; assert.equal(A.mixDefault, 0.25);
    fs.writeFileSync(path.join(dir, 'results/scope-values.json'), JSON.stringify({ scopeVersion: '93.370', read: new Date().toISOString().slice(0, 10),
      builds: builds.map((b, i) => ({ file: path.basename(b), kind: i ? 'minified' : 'readable', sha256: shas[i] })), parity: 'identical', classClusteringDefault: A.mixDefault,
      rows: A.oneClass.map(r => { const o = Object.assign({}, r); delete o.methods; return o; }), mixed: A.mixed.map(r => { const o = Object.assign({}, r); delete o.methods; return o; }), singleClaim: A.singleClaim, methods: A.methods }, null, 1));
    const line = r => [r.claim, r.p0, r.p1, r.rule, r.m_u, r.cv_u, r.rho_u, r.rho_mix, r.n0, r.crit0, r.Du, r.dSe[0], r.dSp[0], r.D, r.exactCheck, r.unitsPerClassModel, r.partsOneClass, r.nPerClass, r.nTotalUnits, r.totalCard, r.partsTotalPage, r.Dmodel, (r.nLargeSample == null ? '' : r.nLargeSample)].join(',');
    const csv = ['claim,p0,p1,rule,m_u,cv_u,rho_u,rho_mix,n0,crit0,Du,D_sensitivity,D_specificity,D_applied,exact_check,units_per_class_model,parts_one_class,units_per_class_page,total_units,total_card,parts_total_page,D_model,n_large_sample'].concat(A.oneClass.map(line), A.mixed.map(line));
    fs.writeFileSync(path.join(dir, 'results/scope-values.csv'), csv.join('\n') + '\n');
    const mt = ['SCOPE 93.37 (runtime 93.370), readable build (sha256 ' + shas[0] + '); the minified build (sha256 ' + shas[1] + ') gave the same text.',
      'FDA-style, Autonomous, single-label, two classes, enriched sampling, sensitivity = specificity = 0.95 against 0.90, one-sided alpha 0.025, power 0.80,',
      'Diagnostic unit = object, 25 units per part, rho_u 0.40, no dropout, no calibration reservation.', ''];
    for (const m of A.methods) mt.push('=== rule: ' + m.rule + '; Class clustering within parts (rho_mix) = ' + m.rho_mix + ' ===', 'Total cohort: ' + m.card.total + ' (' + m.card.totalLabel + ')', 'Parts card: ' + m.card.parts + ' (' + m.card.partsUnit + '; ' + m.card.partsSub + ')', '', 'Methods paragraph:', m.text, '');
    fs.writeFileSync(path.join(dir, 'results/methods-text.txt'), mt.join('\n'));
    console.log(csv.join('\n')); console.log('PASS: readable / minified parity;', shas.join(' '));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

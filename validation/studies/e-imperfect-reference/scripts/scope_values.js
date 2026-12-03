// Validation study (e): read SCOPE's own values for every imperfect-reference design of the protocol (release 93.36).
// Run from the repository root:  node validation/studies/e-imperfect-reference/scripts/scope_values.js [build.html]
// Writes results/scope-values.json (minified build) or results/scope-values-source.json (readable build).
const path = require('path'); const fs = require('fs'); const crypto = require('crypto');
const { chromium } = require('playwright');
const OUT = path.resolve('validation/studies/e-imperfect-reference/results');
const BUILD = process.argv[2] || 'index.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The designs of protocol.md (section D). Every design: Autonomous, validation, single-label, Se/Sp, initial timing.
const DESIGNS = [
  { id: 'E1', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, desc: 'default page: two classes, enriched, reference error 0.05, Target prevalence blank' },
  { id: 'E2', style: 'cap-imperfect', sampling: 'enriched', eps: 0.02, desc: 'reference error 0.02' },
  { id: 'E3', style: 'cap-imperfect', sampling: 'enriched', eps: 0.10, desc: 'reference error 0.10' },
  { id: 'E4', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, targetPrev: 0.10, desc: 'reference error 0.05, Target prevalence 0.10' },
  { id: 'E5', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, targetPrev: 0.30, desc: 'reference error 0.05, Target prevalence 0.30' },
  { id: 'E6', style: 'cap-imperfect', sampling: 'natural', eps: 0.05, prevs: [0.2, 0.8], desc: 'natural sampling, class shares 0.2 / 0.8, reference error 0.05' },
  { id: 'E7', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, desc: 'three classes, enriched, Se 0.90, Sp 0.95, reference error 0.05 (uniform confusion), Population prevalence blank (1/3 each)' },
  { id: 'E9', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, popPrevs: [0.6, 0.3, 0.1], desc: 'three classes, enriched, Se 0.90, Sp 0.95, reference error 0.05, Population prevalence 0.6 / 0.3 / 0.1' },
  { id: 'E10', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, N: 4, Se: 0.90, Sp: 0.9666667, popPrevs: [0.4, 0.3, 0.2, 0.1], desc: 'four classes, enriched, Se 0.90, Sp 0.967, reference error 0.05, Population prevalence 0.4 / 0.3 / 0.2 / 0.1' },
  { id: 'E11', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, N: 5, Se: 0.90, Sp: 0.975, popPrevs: [0.3, 0.25, 0.2, 0.15, 0.1], desc: 'five classes, enriched, Se 0.90, Sp 0.975, reference error 0.05, Population prevalence 0.3 / 0.25 / 0.2 / 0.15 / 0.1' },
  { id: 'E8', style: 'cap-imperfect', sampling: 'enriched', eps: 0.05, widthObj: 'assurance', desc: 'default page with the width-assurance objective (0.80)' },
  { id: 'F1', style: 'fda', sampling: 'enriched', eps: 0.05, rule: 'wilson', desc: 'FDA-style, enriched, reference error 0.05, Wilson (score) rule' },
  { id: 'F2', style: 'fda', sampling: 'enriched', eps: 0.05, rule: 'exact', desc: 'FDA-style, enriched, reference error 0.05, exact (Clopper-Pearson) rule' },
  { id: 'F3', style: 'fda', sampling: 'natural', eps: 0.03, prevs: [0.3, 0.7], rule: 'wilson', desc: 'FDA-style, natural sampling 0.3 / 0.7, reference error 0.03, Wilson (score) rule' },
  { id: 'F4', style: 'fda', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, popPrevs: [0.6, 0.3, 0.1], rule: 'wilson', desc: 'FDA-style, three classes, enriched, Se 0.90, Sp 0.95, reference error 0.05, Population prevalence 0.6 / 0.3 / 0.1' },
  { id: 'F5', style: 'fda', sampling: 'enriched', eps: 0.05, N: 4, Se: 0.90, Sp: 0.9666667, popPrevs: [0.4, 0.3, 0.2, 0.1], rule: 'wilson', desc: 'FDA-style, four classes, enriched, Se 0.90, Sp 0.967, reference error 0.05, Population prevalence 0.4 / 0.3 / 0.2 / 0.1' },
  { id: 'F6', style: 'fda', sampling: 'enriched', eps: 0.05, N: 5, Se: 0.90, Sp: 0.975, popPrevs: [0.3, 0.25, 0.2, 0.15, 0.1], rule: 'wilson', desc: 'FDA-style, five classes, enriched, Se 0.90, Sp 0.975, reference error 0.05, Population prevalence 0.3 / 0.25 / 0.2 / 0.15 / 0.1' },
  // the same three test designs with the exact (Clopper-Pearson) rule
  { id: 'F7', style: 'fda', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, popPrevs: [0.6, 0.3, 0.1], rule: 'exact', desc: 'FDA-style, three classes, enriched, Se 0.90, Sp 0.95, reference error 0.05, Population prevalence 0.6 / 0.3 / 0.1, exact (Clopper-Pearson) rule' },
  { id: 'F8', style: 'fda', sampling: 'enriched', eps: 0.05, N: 4, Se: 0.90, Sp: 0.9666667, popPrevs: [0.4, 0.3, 0.2, 0.1], rule: 'exact', desc: 'FDA-style, four classes, enriched, Se 0.90, Sp 0.967, reference error 0.05, Population prevalence 0.4 / 0.3 / 0.2 / 0.1, exact (Clopper-Pearson) rule' },
  { id: 'F9', style: 'fda', sampling: 'enriched', eps: 0.05, N: 5, Se: 0.90, Sp: 0.975, popPrevs: [0.3, 0.25, 0.2, 0.15, 0.1], rule: 'exact', desc: 'FDA-style, five classes, enriched, Se 0.90, Sp 0.975, reference error 0.05, Population prevalence 0.3 / 0.25 / 0.2 / 0.15 / 0.1, exact (Clopper-Pearson) rule' },
  // Limited-sample scenario (section 06) of the three-class test designs: unequal evaluable counts per reference class entered as Available
  // in the per-class minimum view; every row evaluates its class's two tests at these counts
  { id: 'LS1', style: 'fda', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, popPrevs: [0.6, 0.3, 0.1], rule: 'wilson', limited: [444, 250, 900], desc: 'Limited-sample rows of the three-class FDA-style design (Wilson rule) at evaluable counts 444 / 250 / 900' },
  { id: 'LS2', style: 'fda', sampling: 'enriched', eps: 0.05, N: 3, Se: 0.90, Sp: 0.95, popPrevs: [0.6, 0.3, 0.1], rule: 'exact', limited: [444, 250, 900], desc: 'Limited-sample rows of the three-class FDA-style design (exact rule) at evaluable counts 444 / 250 / 900' },
  // error-free reference (reference error 0): the same pages, as anchors
  { id: 'G1', style: 'cap-gold', sampling: 'enriched', eps: 0, desc: 'CAP-style, gold reference (anchor)' },
  { id: 'G2', style: 'fda', sampling: 'enriched', eps: 0, rule: 'wilson', desc: 'FDA-style, reference error 0 (anchor)' },
  { id: 'G3', style: 'cap-gold', sampling: 'natural', eps: 0, prevs: [0.2, 0.8], desc: 'CAP-style, gold reference, natural sampling 0.2 / 0.8 (anchor for the natural design)' }
];

(async () => {
  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(BUILD))).digest('hex');
  const browser = await chromium.launch(); const res = { build: BUILD, sha256: sha256, generated: new Date().toISOString(), designs: {} };
  for (const D of DESIGNS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); const errs = [];
    page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
    await page.goto('file://' + path.resolve(BUILD) + '?liveci=0', { timeout: 180000 });
    await page.waitForFunction(() => window._publishedResult && typeof window.calculate === 'function', null, { timeout: 180000 });
    await sleep(1200);
    const radio = async (n, v) => { await page.evaluate(([n, v]) => { const e = document.querySelector(`input[name="${n}"][value="${v}"]`); if (!e) throw new Error('no radio ' + n + '=' + v); if (e.disabled) throw new Error('disabled radio ' + n + '=' + v); if (!e.checked) e.click(); }, [n, v]); await sleep(700); };
    const setv = async (id, v) => { await page.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) throw new Error('no field ' + id); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.dispatchEvent(new Event('blur', { bubbles: true })); }, [id, v]); await sleep(600); };
    await radio('style', D.style);
    if (D.N) { await setv('N', D.N); await sleep(800); }
    if (D.Se != null) await setv('Se', D.Se);
    if (D.Sp != null) await setv('Sp', D.Sp);
    await radio('sampling', D.sampling);
    if (D.prevs) { for (let k = 0; k < D.prevs.length; k++) await setv('compPrev_' + k, D.prevs[k]); await sleep(800); }
    if (D.style !== 'cap-gold') { await setv('epsSe', D.eps); await setv('epsSp', D.eps); }
    if (D.targetPrev != null) await setv('targetPrevalence', D.targetPrev);
    if (D.popPrevs) { for (let k = 0; k < D.popPrevs.length; k++) await setv('compPopPrev_' + k, D.popPrevs[k]); await sleep(800); }
    if (D.rule) await radio('seSpAnalysisInterval', D.rule);
    if (D.widthObj) await radio('capWidthObjective', D.widthObj);
    // settle: recalculate, then poll until the published result is stable, any deferred natural-reference sums have returned
    // (the provisional flag clears when the exact sums arrive) and the methods paragraph shows no pending planning interval
    let snap = null, prev = null, stable = 0;
    for (let i = 0; i < 900; i++) {
      snap = await page.evaluate(() => { if (!window.__e_called) { window.calculate(); window.__e_called = 1; } const P = window._publishedResult; const m = (document.getElementById('methodsParagraphText') || {}).textContent || '';
        return { n: P.nTotal, st: P.status, pend: !!P._v9327_natPending, card: (document.getElementById('nTotal') || {}).textContent, computing: m.indexOf('computing') >= 0, len: m.length }; });
      const key = JSON.stringify(snap); stable = (key === prev) ? stable + 1 : 0; prev = key;
      if (!snap.pend && !snap.computing && stable >= 3) break; await sleep(1000);
    }
    const got = await page.evaluate(() => {
      const P = window._publishedResult, I = readInputs(), J = x => { try { return JSON.parse(JSON.stringify(x === undefined ? null : x)); } catch (e) { return String(x); } };
      const txt = id => { const e = document.getElementById(id); return e ? e.textContent : null; };
      const sd = P.seSpDesign || null;
      return { version: (typeof SCOPE_VERSION !== 'undefined') ? SCOPE_VERSION : null, status: P.status, statusReasons: J(P.statusReasons), pending: !!P._v9327_natPending,
        inputs: { style: I.style, sampling: I.sampling, Se: I.Se, Sp: I.Sp, W: I.W, delta: I.delta, alpha: I.alpha, power: I.power, epsSe: I.epsSe, epsSp: I.epsSp, targetPrevalence: I.targetPrevalence, N: (I.classComposition || []).length,
          comp: (I.classComposition || []).map(r => ({ prev: r.prev, popPrev: r.popPrev })), dropout: I.dropout, pCalib: I.pCalib, DEFF: I.DEFF, rule: I.seSpAnalysisInterval, widthObj: I.capWidthObjective, widthAssur: I.capWidthAssurance, reportedCiLevel: I.reportedCiLevel, estimationTarget: I.estimationTarget, multTest: I.multTest },
        nTotal: P.nTotal, nPerClass: P.nPerClass, nTpPerClass: P.nTpPerClass, perRowEval: J(P.perRowEval), perRowMin: J(P.perRowMin), perRowTarget: J(P.perRowTarget), evalInfl: P._v9308_evalInfl,
        capSizingRule: P.capSizingRule, hw: J(P._v9314_hw), natCohort: J(P._v9314_natCohort), widthAssurance: J(P.widthAssurance), widthAssur: J(P._v9321_widthAssur), refPi: J(P._v9323_refPi),
        referenceModel: J(P.referenceModel), seSpDesign: J(sd), multiplicity: J(P.multiplicity), alphaEff: P.alphaEff, alphaEffCi: P.alphaEff_ci, powerCard: txt('power'),
        cards: { nTotal: txt('nTotal'), nPerClass: txt('nPerClass'), sticky: txt('stickyTotalValue') },
        methods: txt('methodsParagraphText'), formula: txt('formulaText') };
    });
    if (D.limited) {
      // section 06 in the per-class minimum view (Available = evaluable cases), the counts typed into the Available fields as a user would
      const tog = () => page.evaluate(() => (document.getElementById('shortageModeToggle') || {}).textContent || '');
      if (/SWITCH TO PER-CLASS MINIMUM/i.test(await tog())) { await page.click('#shortageModeToggle'); await sleep(2500); }
      for (let k = 0; k < D.limited.length; k++) { await page.fill('#shortageAvail_' + k, String(D.limited[k])); await page.press('#shortageAvail_' + k, 'Tab'); await sleep(1500); }
      let lprev = null, lst = 0;
      for (let i = 0; i < 300; i++) {
        const s = await page.evaluate((n) => JSON.stringify([n.map((_, k) => (document.getElementById('shortageAvail_' + k) || {}).value), Array.from(document.querySelectorAll('#shortageCards .shortage-card')).map(c => c.textContent.length)]), D.limited);
        lst = (s === lprev) ? lst + 1 : 0; lprev = s; if (lst >= 3) break; await sleep(1000);
      }
      got.limited = await page.evaluate((counts) => {
        const last = window._lastResult, mode = (document.getElementById('shortageModeToggle') || {}).textContent || '';
        const cards = Array.from(document.querySelectorAll('#shortageCards .shortage-card')).map(c => c.textContent.replace(/\s+/g, ' ').trim());
        const rows = counts.map((_, idx) => { const a = _v9300_seSpRowArgs(last, counts, idx, 'min'), b = _v9294_binomialAtAvailable(a);
          return { idx: idx, nPos: a.nPos, nNeg: a.nNeg, strata: a.ref316 ? a.ref316.nStrata : null, alpha: a.alpha, test: a.test, power: b.power, margin: b.margin,
                   pos: { size: b.pos.size, power: b.pos.power }, neg: { size: b.neg.size, power: b.neg.power } }; });
        return { counts: counts, view: mode, entered: counts.map((_, k) => (document.getElementById('shortageAvail_' + k) || {}).value), cards: cards, rows: rows };
      }, D.limited);
    }
    got.errors = errs; got.design = D; res.designs[D.id] = got;
    console.log(D.id, got.version, got.status, 'nTotal', got.nTotal, 'card', got.cards.nTotal, 'nPerClass', got.nPerClass, 'pend', got.pending, 'WA', got.widthAssurance && got.widthAssurance.value, 'errs', errs.length);
    await page.close();
  }
  await browser.close();
  const f = path.join(OUT, 'scope-values' + (BUILD === 'index.html' ? '' : '-source') + '.json');
  fs.writeFileSync(f, JSON.stringify(res, null, 1)); console.log('wrote', f, 'sha256', sha256);
})().catch(e => { console.error(e); process.exit(1); });

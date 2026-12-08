// Shared Playwright helpers for the training-pathway study (SCOPE 93.37, runtime 93.370).
// One browser page at a time; every wait is a poll on the page's own state, never a fixed sleep for a result.
// The build is read from the repository root, or from the folder named in the environment variable SCOPE_BUILD_DIR (a copy of the
// build taken for the run). Every script records the SHA-256 of the file it loaded (results/builds-read.json).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const BUILD_DIR = process.env.SCOPE_BUILD_DIR ? path.resolve(process.env.SCOPE_BUILD_DIR) : ROOT;
const READABLE = 'pathology-ai-sample-size-calculator.html', MINIFIED = 'index.html';
const { chromium } = require(path.join(ROOT, 'test-suite', 'node_modules', 'playwright'));
const buildFile = (build) => path.isAbsolute(build) ? build : path.join(BUILD_DIR, build);
const buildKind = (build) => (path.basename(build) === MINIFIED ? 'minified' : 'readable');
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
// append one line per script run to results/builds-read.json: which file was read, its SHA-256 and its size
function recordBuild(script, build) {
  const f = buildFile(build), out = path.join(__dirname, 'results', 'builds-read.json');
  let a = []; try { a = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { a = []; }
  const rec = { script, build: path.basename(f), kind: buildKind(f), sha256: sha256(f), bytes: fs.statSync(f).size, read_at: new Date().toISOString() };
  a.push(rec); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(a, null, 1)); return rec;
}

async function openPage(browser, build) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e.message).slice(0, 200)));
  await page.route(/^https?:/, r => r.abort());
  page.setDefaultTimeout(240000);
  await page.goto('file://' + buildFile(build) + '?liveci=0', { timeout: 600000 });
  await page.waitForFunction(() => typeof readInputs === 'function' && window._publishedResult && typeof window.calculate === 'function', null, { timeout: 600000 });
  const v = await page.evaluate(() => SCOPE_VERSION);
  if (v !== '93.370') throw new Error('unexpected SCOPE_VERSION ' + v);
  page._errors = errors;
  return page;
}

// click a radio the way a user does, then poll until readInputs() reports it
async function setRadio(page, name, value) {
  const ok = await page.evaluate(([n, v]) => { const e = document.querySelector('input[name="' + n + '"][value="' + v + '"]'); if (!e) return 'missing'; if (e.disabled) return 'disabled'; if (!e.checked) e.click(); return 'ok'; }, [name, value]);
  if (ok !== 'ok') return ok;
  await page.waitForFunction(([n, v]) => { const e = document.querySelector('input[name="' + n + '"]:checked'); return e && e.value === v; }, [name, value], { timeout: 240000 });
  await page.waitForTimeout(450);   // the page's own 300 ms input debounce
  return 'ok';
}

// type a number into a field as a user edit (input + change), then let the debounce pass
async function setField(page, id, value) {
  const ok = await page.evaluate(([id, v]) => { const e = document.getElementById(id); if (!e) return 'missing'; e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return 'ok'; }, [id, value]);
  await page.waitForTimeout(450);
  return ok;
}

// run one calculation and read the published result (plain numbers and the texts the page shows)
async function readResult(page, extra) {
  return page.evaluate(async (extra) => {
    window.calculate();
    await new Promise(r => setTimeout(r, 350));
    // poll until the Total card and the methods paragraph have stopped changing (two equal reads 150 ms apart)
    { let prev = null, same = 0; for (let i = 0; i < 200 && same < 2; i++) { const t = (document.getElementById('nTotal') || {}).textContent + '|' + ((document.getElementById('methodsParagraphText') || {}).textContent || '').length; if (t === prev) same++; else { same = 0; prev = t; } await new Promise(r => setTimeout(r, 150)); } }
    const P = window._publishedResult || {}, I = readInputs();
    const txt = id => { const e = document.getElementById(id); return e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
    const vis = id => { const e = document.getElementById(id); return !!e && e.getBoundingClientRect().height > 0; };
    const val = id => { const e = document.getElementById(id); return e ? e.value : null; };
    const o = {
      status: P.status, statusReasons: (P.statusReasons || []).map(r => (r && (r.code || r.type)) || String(r)).slice(0, 4),
      nTotal: P.nTotal, nPerClass: P.nPerClass, n_LC: P.n_LC, bindingCriterion: P.bindingCriterion || null,
      card: txt('nTotal'), cardUnit: txt('nTotalSub').slice(0, 220), sticky: txt('stickyTotalValue'),
      phase: I.phase, outcome: I.outcome, sampling: I.sampling, mode: I.mode, style: I.style, timing: I.timing,
      Atarget: I.Atarget, lc_alpha: I.lc_alpha, lc_beta: I.lc_beta, pretrainMult: I.pretrainMult, augFactor: I.augFactor, modelCapacity: I.modelCapacity,
      lcFloor: I.lcFloor, DEFF: I.DEFF, partsPerPatient: I.partsPerPatient, rhoPatch: I.rhoPatch, tilesPerPart: I.tilesPerPart, trainingLabels: I.trainingLabels,
      diagnosticUnitsFloor: I.diagnosticUnitsFloor, labelsPerPart: I.labelsPerPart, kappa_w: I.kappa_w, dropRate: I.dropRate, pCalib: I.pCalib, p_neval: I.p_neval,
      C_target: I.C_target, K_predictors: I.K_predictors, EPV_min: I.EPV_min, C_censor: I.C_censor, piT_train_input: I.piT_train_input, prognosticLCScale: I.prognosticLCScale,
      nClasses: Array.isArray(I.classComposition) ? I.classComposition.length : null, prevs: Array.isArray(I.classComposition) ? I.classComposition.map(r => r.prev) : null,
      tile: P._v9319_tile || null, lcFloorApplied: P.lcFloorApplied, fTile: P.rhoPatch,
      formula: extra && extra.texts ? txt('formulaText') : undefined, methods: extra && extra.texts ? txt('methodsParagraphText') : undefined,
      visible: extra && extra.texts ? ['grp_Atarget', 'grp_pretrainMult', 'grp_augFactor', 'grp_modelCapacity', 'grp_lcFloor', 'grp_lc_alpha', 'grp_lc_beta', 'grp_trainingLabels', 'grp_tilesPerPart', 'grp_rhoPatch', 'grp_C_target', 'grp_K_predictors', 'grp_EPV_min', 'grp_prognosticLCScale', 'grp_kappa_w', 'grp_rileyDevModel', 'grp_contDevModel', 'grp_DEFF', 'grp_partsPerPatient', 'grp_dropRate', 'grp_pCalib', 'grp_diagnosticUnitsFloor', 'grp_nNevalPerCat'].filter(vis) : undefined,
      // what the page shows about a training design: the learning-curve card with its unit line, the label and explainer of the target
      // field, and whether a Timing choice and the Margin unit field are displayed
      lcCard: extra && extra.texts ? { shown: vis('nLCCard'), value: txt('nLCValue'), text: txt('nLCCard').slice(0, 400) } : undefined,
      target: extra && extra.texts ? (function () { const g = document.getElementById('grp_Atrain'); if (!g || !(g.getBoundingClientRect().height > 0)) return { shown: false };
        const l = g.querySelector('label'), ex = g.querySelector('.explain'); return { shown: true, label: l ? (l.textContent || '').replace(/\s+/g, ' ').replace(/\?/g, '').trim().slice(0, 120) : '', explain: ex ? (ex.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 600) : '' }; })() : undefined,
      timingShown: (function () { const e = document.querySelector('input[name="timing"]'); const l = e && e.closest('label'); return !!l && l.getBoundingClientRect().height > 0; })(),
      marginUnitShown: vis('grp_marginUnit'),
      patients: txt('nPatients'), prog: P._prognosticTraining ? { nLC: P._prognosticTraining.nLC, nEPV: P._prognosticTraining.nEPV, nTrain: P._prognosticTraining.nTrain, piT: P._prognosticTraining.piT_used, cBar: P._prognosticTraining.cBar_used, binding: P._prognosticTraining.binding, setBy: P.n_train_binding || null } : null,
      contDev: P._contDevelopment || null
    };
    return o;
  }, extra || {});
}

module.exports = { ROOT, READABLE, MINIFIED, chromium, openPage, setRadio, setField, readResult, buildFile, buildKind, recordBuild };

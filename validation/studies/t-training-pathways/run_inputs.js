// Aim 1 (inputs): for each training phase x output, the inputs the page shows (label, field ids, values, the start of each explainer).
// One page per phase; the output radio is switched in turn (no field is edited, so every value is the page default for that design).
// Usage: node run_inputs.js [build]
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, READABLE, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const rec = recordBuild('run_inputs.js', build);
const PHASES = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
const OUTCOMES = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'];
(async () => {
  const browser = await chromium.launch({ headless: true }); const out = [];
  try {
    for (const phase of PHASES) {
      const page = await openPage(browser, build);
      await setRadio(page, 'phase', phase);
      for (const outcome of OUTCOMES) {
        await setRadio(page, 'outcome', outcome);
        const r = await page.evaluate(async () => {
          window.calculate(); await new Promise(res => setTimeout(res, 500));
          const I = readInputs(), P = window._publishedResult || {};
          const shown = e => !!e && e.getBoundingClientRect().height > 0;
          const groups = [];
          document.querySelectorAll('#section-02 [id^="grp_"]').forEach(g => {
            if (!shown(g)) return;
            const lab = g.querySelector('label'); const ex = g.querySelector('.explain');
            const fields = []; g.querySelectorAll('input, select').forEach(e => { if (e.type === 'radio') { if (e.checked) fields.push({ name: e.name, value: e.value, type: 'radio', options: Array.from(g.querySelectorAll('input[name="' + e.name + '"]')).map(x => x.value + (x.disabled ? ' (disabled)' : '')).join(' | ') }); }
              else if (e.type === 'checkbox') fields.push({ id: e.id, value: e.checked, type: 'checkbox' }); else if (e.id) fields.push({ id: e.id, value: e.value, type: e.type, min: e.getAttribute('data-min'), max: e.getAttribute('data-max'), disabled: e.disabled || undefined }); });
            groups.push({ group: g.id, label: lab ? (lab.textContent || '').replace(/\s+/g, ' ').replace(/\?/g, '').trim().slice(0, 110) : '', fields, explain: ex && shown(ex) ? (ex.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 600) : '' });
          });
          const sd = {}; document.querySelectorAll('#section-01 input[type=radio]:checked').forEach(e => { sd[e.name] = e.value; });
          return { phase: I.phase, outcome: I.outcome, timing: I.timing, studyDesign: sd, groups,
            timingShown: (function () { const e = document.querySelector('input[name="timing"]'); const l = e && e.closest('label'); return !!l && shown(l); })(), total: (document.getElementById('nTotal') || {}).textContent, nTotal: P.nTotal, status: P.status,
            nLCcard: (function () { const c = document.getElementById('nLCCard'); return (c && shown(c)) ? (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300) : null; })(),
            ciDials: Array.from(document.querySelectorAll('#ciConfigGrid [id^="cicfg_"]')).filter(e => shown(e) && e.tagName === 'INPUT').map(e => e.id + '=' + e.value) };
        });
        r.buildSha256 = rec.sha256; out.push(r); console.log(phase, outcome, r.status, r.total, r.groups.length, 'groups');
      }
      await page.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(__dirname, 'results', 'inputs-shown.json'), JSON.stringify(out, null, 1)); console.log('wrote results/inputs-shown.json');
})();

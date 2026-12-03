// Aim 1: the Total at the page defaults for every training phase x output, with the texts the page shows (Active formula, methods,
// the learning-curve card, the label of the target field).
// Usage: node run_defaults.js [build] [pathways]
//   build: pathology-ai-sample-size-calculator.html (default, the readable build) | index.html (a minified build; with SCOPE_BUILD_DIR
//   pointing at the folder that holds the minified copy); pathways: a comma-separated list "phase|output" (default: all 24)
const fs = require('fs'), path = require('path');
const { chromium, openPage, setRadio, readResult, READABLE, buildKind, recordBuild } = require('./scope_lib.js');
const build = process.argv[2] || READABLE;
const only = process.argv[3] ? process.argv[3].split(',') : null;
const rec = recordBuild('run_defaults.js', build);
const PHASES = ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation'];
const OUTCOMES = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'];
(async () => {
  const browser = await chromium.launch({ headless: true }); const rows = [];
  try {
    for (const phase of PHASES) for (const outcome of OUTCOMES) {
      if (only && !only.includes(phase + '|' + outcome)) continue;
      const page = await openPage(browser, build);   // fresh page per pathway: no carried radio state
      const a = await setRadio(page, 'outcome', outcome); const b = await setRadio(page, 'phase', phase);
      const r = await readResult(page, { texts: true }); r.setOutcome = a; r.setPhase = b; r.build = rec.build; r.buildKind = rec.kind; r.buildSha256 = rec.sha256; r.errors = page._errors.slice(0, 3);
      rows.push(r); console.log(phase, outcome, r.status, r.nTotal, r.card, '|', (r.formula || '').slice(0, 140));
      await page.close();
    }
  } finally { await browser.close(); }
  const out = path.join(__dirname, 'results', 'defaults-' + buildKind(build) + (only ? '-partial' : '') + '.json');
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(rows, null, 1)); console.log('wrote', out);
})();

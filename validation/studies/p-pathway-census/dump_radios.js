// Dump every radio group of the page: which section it lives in, its options, labels and default state.
// Run: node dump_radios.js [build.html]
const path = require('path');
const REPO = path.resolve(__dirname, '..', '..', '..');
const { chromium } = require(path.join(REPO, 'validation/node_modules/playwright'));
const BUILD = path.resolve(process.argv[2] || path.join(REPO, 'index.html'));
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 1400 } });
  await p.goto('file://' + BUILD + '?liveci=0', { timeout: 120000 });
  await p.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult, null, { timeout: 120000 });
  await p.waitForTimeout(1200);
  const out = await p.evaluate(() => {
    const secOf = (el) => { const s = el.closest('[id^="section-"]'); return s ? s.id : null; };
    const groups = {};
    document.querySelectorAll('input[type=radio]').forEach(r => {
      const n = r.name; if (!n) return;
      const lab = r.closest('label');
      const vis = !!(r.offsetParent !== null || (lab && lab.offsetParent !== null));
      const g = groups[n] = groups[n] || { name: n, section: secOf(r), grp: (r.closest('.input-group,[id^="grp_"]') || {}).id || null, title: null, options: [] };
      if (!g.title) { const ig = r.closest('.input-group,.selector-group,fieldset,[id^="grp_"]'); if (ig) { const t = ig.querySelector(':scope > label, legend, .group-title, h3, h4'); if (t) g.title = t.textContent.replace(/\s+/g, ' ').trim().slice(0, 120); } }
      // the option's own label without the help tooltip and without the small description under it
      let main = '', desc = '';
      if (lab) { const lt = (lab.querySelector('.label-text') || lab).cloneNode(true); const sm = lt.querySelector('small'); if (sm) { const smc = sm.cloneNode(true); smc.querySelectorAll('.help-icon, .help-tooltip').forEach(e => e.remove()); desc = smc.textContent.replace(/\s+/g, ' ').trim().slice(0, 200); }
        lt.querySelectorAll('small, .help-icon, .help-tooltip').forEach(e => e.remove()); main = lt.textContent.replace(/\s+/g, ' ').trim(); }
      g.options.push({ value: r.value, label: main, description: desc, checked: r.checked, disabled: r.disabled || !!(lab && lab.classList.contains('disabled-radio')), visible: vis });
    });
    return { version: window.SCOPE_VERSION || (typeof SCOPE_VERSION !== 'undefined' ? SCOPE_VERSION : null), groups: Object.values(groups) };
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();

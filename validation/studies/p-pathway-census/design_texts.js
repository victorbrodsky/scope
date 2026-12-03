// Complete texts and default inputs of the designs that the tables of summary.md describe: for each design the visible input fields
// of section 02 (id, label, value), the Results cards, the complete Active formula and the complete methods paragraph. The rows of
// the phase table and of the role table are written and checked against this file (raw/design-texts-<build>.json).
// One page per mode x output; inside it the phases, timings and styles are reached by real clicks, and each design is read once its
// complete view is stable (deferred cards written, planning-interval clause of the methods settled).
// Run: node design_texts.js [--build <html>]
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const OUTPUTS = ['single', 'multi', 'ordinal', 'cont-segmented', 'cont-correlation', 'prognostic-time-to-event'];
const ORDER = ['outcome', 'phase', 'mode', 'timing', 'perfMetric', 'prognosticEndpoint', 'sampling', 'style', 'continuousMethod', 'multTest'];
const view = (page) => page.evaluate(() => {
  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (!(r.height > 0 && r.width > 0)) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const T = (e) => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  const id = (x) => document.getElementById(x);
  const P = window._publishedResult || {};
  const inputs = {};
  document.querySelectorAll('#section-02 input[type=number], #section-02 input[type=text], #section-02 select').forEach(el => { if (!el.id || !shown(el)) return; const g = el.closest('.input-group,[id^="grp_"]'); let lab = ''; if (g) { const l = g.querySelector('label'); if (l) { const c = l.cloneNode(true); c.querySelectorAll('.help-icon, .help-tooltip, small').forEach(e => e.remove()); lab = c.textContent.replace(/\s+/g, ' ').trim().slice(0, 90); } } inputs[el.id] = { label: lab, value: el.value }; });
  const radios = {};
  document.querySelectorAll('#section-02 input[type=radio]:checked').forEach(r => { const lab = r.closest('label'); if (lab && shown(lab)) radios[r.name] = r.value; });
  return { nTotal: (typeof P.nTotal === 'number' && !Number.isFinite(P.nTotal)) ? String(P.nTotal) : P.nTotal, status: P.status || null, reasons: (P.statusReasons || []).map(r => String((r && (r.code || r.id || r.reason || r.message)) || r)), card: T(id('nTotal')), label: T(id('nTotalLabel')), unit: T(id('nTotalUnit')), sticky: T(id('stickyTotalValue')),
    cards: Array.from(document.querySelectorAll('#section-04 .number-card')).filter(shown).map(c => T(c.querySelector('.label')) + ': ' + T(c.querySelector('.value')).slice(0, 60)),
    formula: T(id('formulaText')), methods: T(id('methodsParagraphText')), inputs, inputRadios: radios };
});
const stable = async (page) => { let v = null, prev = null, same = 0; const t0 = Date.now(); while (Date.now() - t0 < 150000) { await L.sleep(1500); v = await view(page); const k = JSON.stringify(v); if (k === prev && !/computing…|computing\.\.\./.test(v.methods)) { same++; if (same >= 2) break; } else same = 0; prev = k; } return v; };
// the designs: every phase and timing for the Autonomous designs (the phase table), validation at initial timing for the three modes (the role table)
const DESIGNS = [];
for (const o of OUTPUTS) {
  for (const p of ['training-wsi', 'training-cnn', 'fine-tuning-imagenet', 'fine-tuning-foundation']) DESIGNS.push({ page: 'autonomous|' + o, t: { outcome: o, phase: p } });
  for (const [p, tm] of [['validation', 'initial'], ['verification-samd', 'initial'], ['verification-ivd', 'initial'], ['validation', 'periodic'], ['verification-samd', 'periodic'], ['validation', 'continuous'], ['verification-samd', 'continuous']])
    for (const s of ['fda', 'cap-imperfect', 'cap-gold']) DESIGNS.push({ page: 'autonomous|' + o, t: { outcome: o, phase: p, mode: 'autonomous', timing: tm, style: s } });
  for (const m of ['assistive', 'hybrid']) for (const s of ['fda', 'cap-imperfect', 'cap-gold']) DESIGNS.push({ page: m + '|' + o, t: { outcome: o, phase: 'validation', mode: m, timing: 'initial', style: s } });
}
// reader designs in verification and under periodic timing (the level across labels; the label of the Total of a periodic reader check)
for (const m of ['assistive', 'hybrid']) for (const [o, p, tm] of [['multi', 'verification-samd', 'initial'], ['single', 'verification-samd', 'initial'], ['single', 'validation', 'periodic'], ['single', 'validation', 'continuous']]) DESIGNS.push({ page: m + '|' + o, t: { outcome: o, phase: p, mode: m, timing: tm, style: 'fda' } });
(async () => {
  const b = await L.chromium.launch(); const out = [];
  const pages = [...new Set(DESIGNS.map(d => d.page))];
  const work = async () => { while (pages.length) { const pg = pages.shift(); const { ctx, page } = await L.openPage(b, BUILD); const seen = new Set();
    try { for (const d of DESIGNS.filter(x => x.page === pg)) {
      const r = await L.fastReach(page, d.t, ORDER.filter(k => k in d.t));
      if (!r.reached) { out.push({ target: d.t, reached: false, why: r.blocked }); continue; }
      await L.settle(page, 150000); const v = await stable(page); const st = await L.readState(page); const sg = L.sig(st);
      if (seen.has(sg)) continue; seen.add(sg);
      out.push(Object.assign({ target: d.t, reached: true, signature: sg }, v)); console.log(sg + ' | ' + v.card + ' | ' + v.label);
    } } catch (e) { console.log('ERROR ' + pg + ' ' + String(e && e.message || e).slice(0, 200)); out.push({ page: pg, error: String(e && e.message || e).slice(0, 300) }); }
    finally { await ctx.close(); } } };
  await Promise.all([work(), work()]);
  await b.close();
  out.sort((x, y) => String(x.signature || '') < String(y.signature || '') ? -1 : 1);
  fs.writeFileSync(path.join(__dirname, 'raw', 'design-texts-' + path.basename(BUILD, '.html') + '.json'), JSON.stringify(out, null, 1));
  console.log(`design texts: ${out.filter(o => o.reached).length} designs read, ${out.filter(o => o.reached === false).length} targets not offered, ${out.filter(o => o.error).length} errors`);
})();

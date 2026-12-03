// The note under the Multiple-testing correction card: the card follows the Study design, and a design that makes one claim at the
// default inputs says so in a note. For one design per mode x output that shows the card (validation, initial timing, FDA-style,
// and the default CAP-style of the page) and one verification design, this script records whether the note is shown, its text, and the Total under each of the
// four procedures. Writes raw/correction-note-<build>.json.   Run: node correction_note_check.js [--build <html>]
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const DESIGNS = [
  { name: 'Autonomous single-label, default page', clicks: [] },
  { name: 'Autonomous single-label, FDA-style', clicks: [['style', 'fda']] },
  { name: 'Autonomous multi-label, FDA-style', clicks: [['outcome', 'multi'], ['style', 'fda']] },
  { name: 'Autonomous continuous (binned), FDA-style', clicks: [['outcome', 'cont-segmented'], ['style', 'fda']] },
  { name: 'Autonomous prognostic, FDA-style', clicks: [['outcome', 'prognostic-time-to-event'], ['style', 'fda']] },
  { name: 'Assistive prognostic, concordance endpoint, FDA-style', clicks: [['outcome', 'prognostic-time-to-event'], ['mode', 'assistive'], ['style', 'fda']] },
  { name: 'Hybrid prognostic, concordance endpoint, FDA-style', clicks: [['outcome', 'prognostic-time-to-event'], ['mode', 'hybrid'], ['style', 'fda']] },
  { name: 'Autonomous multi-label, verification of a SaMD, FDA-style', clicks: [['outcome', 'multi'], ['phase', 'verification-samd'], ['style', 'fda']] },
];
const note = (page) => page.evaluate(() => { const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.height > 0 && r.width > 0; };
  const n = document.getElementById('multTestApplicabilityNote'); return { cardShown: shown(document.getElementById('selMultTest')), noteShown: shown(n), noteText: n && shown(n) ? n.textContent.replace(/\s+/g, ' ').trim() : '' }; });
(async () => {
  const b = await L.chromium.launch(); const out = [];
  for (const d of DESIGNS) {
    const { ctx, page } = await L.openPage(b, BUILD);
    try {
      for (const [n, v] of d.clicks) { await L.click(page, n, v); await L.sleep(450); }
      const totals = {}; let nt = null;
      for (const m of ['bonferroni', 'bh-fdr', 'holm', 'by-fdr']) { const c = await L.click(page, 'multTest', m); const s = await L.settle(page, 150000); totals[m] = c.ok ? { nTotal: s.nTotal, card: s.card, status: s.status } : { notOffered: c.why }; if (m === 'bonferroni') nt = await note(page); }
      const st = await L.readState(page);
      const distinct = new Set(Object.values(totals).map(t => JSON.stringify([t.nTotal, t.status]))).size;
      out.push(Object.assign({ design: d.name, signature_at_the_last_procedure: L.sig(st), totals, distinctTotals: distinct }, nt));
      console.log(d.name + ' | card shown ' + nt.cardShown + ' | note shown ' + nt.noteShown + ' | ' + Object.entries(totals).map(([k, v]) => k + ' ' + (v.card || v.notOffered)).join(', '));
    } finally { await ctx.close(); }
  }
  await b.close();
  fs.writeFileSync(path.join(__dirname, 'raw', 'correction-note-' + path.basename(BUILD, '.html') + '.json'), JSON.stringify(out, null, 1));
  console.log(`correction note: shown in ${out.filter(o => o.noteShown).length} of ${out.length} designs; in every one of them the four procedures give one Total: ${out.filter(o => o.noteShown).every(o => o.distinctTotals === 1)}; shown in a design whose Totals differ: ${out.filter(o => o.noteShown && o.distinctTotals > 1).length}; not shown in a design whose four Totals are equal: ${out.filter(o => !o.noteShown && o.distinctTotals === 1).length}`);
})();

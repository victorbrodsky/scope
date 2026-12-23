// #767: the words of the formulas left in English on a language page. For each design, the <mtext> elements of the English page and
// of the language page are paired in document order (the language page has the same formulas); an element whose English text holds
// words a person reads (two words or more, or a word with spaces or brackets around it, outside a subscript or superscript) and whose
// text is the same on the language page is reported. A bare word (cohort, power, logit) and any script are symbol names: never
// reported. Also reports any page error, a design whose two pages differ in their number of <mtext> elements, and any difference of
// the machine view (lib749 MACHINE / compareMachine: every number and state of the Download, SCOPE_API, the budget and the Total).
//   NODE_PATH=<repo>/test-suite/node_modules node tests/formula-words-left.cjs <english.html> <language.html> <out.json> [--only a,b] [--conc 2]
'use strict';
const fs = require('fs'); const path = require('path');
const L = require('./lib749.cjs');
const argv = process.argv.slice(2);
const [EN, LG, OUT] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const CONC = Math.min(2, +opt('conc', '2'));
let designs = JSON.parse(fs.readFileSync(path.join(__dirname, 'designs-749.json'), 'utf8'));
if (opt('only')) { const s = new Set(opt('only').split(',')); designs = designs.filter((d) => s.has(d.name)); }
const GRAB = `(() => Array.from(document.querySelectorAll('#section-04 mtext')).map((e) => {
  let scr = false; for (let x = e; x && x.parentElement; x = x.parentElement) { const p = x.parentElement; if (/^(msub|msup|msubsup|munder|mover|munderover)$/i.test(p.tagName)) { scr = true; break; } if (/^(math|div)$/i.test(p.tagName)) break; }
  return { t: e.textContent, scr };
}))()`;
const SYMBOL = new Set(['max', 'min', 'logit', 'expit', 'exp', 'log', 'ln', 'var', 'cov', 'sd', 'sup', 'inf', 'lim', 'det', 'se', 'sp', 'ceil', 'round']);
const words = (t) => String(t).replace(/\u00a0/g, ' ').split(/[\s()[\]{},;:.=+\u00b7\u00d7/|\u2264\u2265<>\u2212-]+/).filter((w) => /^[A-Za-z][a-z'\u2019]{2,}$/.test(w) && !SYMBOL.has(w.toLowerCase()));   // words, not identifiers (n_per_class, dropRate)
const isWords = (t) => { const w = words(t); if (w.length >= 2) return true; if (w.length !== 1) return false; const s = String(t).replace(/ /g, ' '); return s !== w[0] && /^[\s()[\]:;,.]*$/.test(s.replace(w[0], '')) && /[\s()[\]:]/.test(s.replace(w[0], '')); };
(async () => {
  const browser = await L.playwright.chromium.launch();
  const rep = { english: path.basename(EN), language: path.basename(LG), designs: [] }; let next = 0; const left = new Map();
  async function one(d) {
    const row = { name: d.name }; const g = {};
    for (const [k, f] of [['en', EN], ['lg', LG]]) {
      let o;
      try { o = await L.openDesign(browser, path.resolve(f), d, { liveci: '0', intervals: false }); g[k] = await o.p.evaluate(GRAB); g[k + 'M'] = await o.p.evaluate(L.MACHINE); row[k + 'Errors'] = o.errs.slice(); }
      catch (e) { row.failed = String(e && e.message || e).slice(0, 200); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    if (!row.failed) {
      row.counts = [g.en.length, g.lg.length]; row.wordy = 0; row.translated = 0; row.left = []; row.machine = L.compareMachine(g.enM, g.lgM).slice(0, 5);
      if (g.en.length === g.lg.length) for (let i = 0; i < g.en.length; i++) { const a = g.en[i]; if (a.scr || !isWords(a.t)) continue; row.wordy++; if (g.lg[i].t === a.t) { row.left.push(a.t); left.set(a.t, (left.get(a.t) || 0) + 1); } else row.translated++; }
    }
    rep.designs.push(row);
    console.log(`${d.name}: ${row.failed ? 'FAILED ' + row.failed : `mtext ${row.counts.join('/')} with words ${row.wordy}, translated ${row.translated}, left ${row.left.length}${row.machine.length ? ' MACHINE ' + JSON.stringify(row.machine[0]).slice(0, 160) : ' machine same'}${row.left.length ? ' ' + JSON.stringify(row.left.slice(0, 3)) : ''}${row.lgErrors.length ? ' errors ' + row.lgErrors[0] : ''}`}`);
  }
  await Promise.all(Array.from({ length: Math.min(CONC, designs.length) }, async () => { while (next < designs.length) await one(designs[next++]); }));
  await browser.close();
  rep.summary = { designs: designs.length, wordy: rep.designs.reduce((s, r) => s + (r.wordy || 0), 0), translated: rep.designs.reduce((s, r) => s + (r.translated || 0), 0), left: rep.designs.reduce((s, r) => s + (r.left ? r.left.length : 0), 0), countMismatch: rep.designs.filter((r) => r.counts && r.counts[0] !== r.counts[1]).map((r) => r.name), machineDiff: rep.designs.filter((r) => r.machine && r.machine.length).map((r) => r.name), errors: rep.designs.filter((r) => r.lgErrors && r.lgErrors.length).map((r) => r.name), failed: rep.designs.filter((r) => r.failed).map((r) => r.name) };
  rep.leftTexts = [...left].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ t, n }));
  fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
  console.log(JSON.stringify(rep.summary));
})();

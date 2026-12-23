// A language build against the English page, design by design: the machine view must be identical, and every visible text should be in
// the language. It reuses the #749 harness (lib749.cjs: open a design, settle it, the MACHINE snapshot, compareMachine) and its 60
// designs (designs-749.json: every pathway family and 14 presets).
//
//   NODE_PATH=<repo>/test-suite/node_modules node tests/parity-lang.cjs <english.html> <language.html> <out-dir>
//        [--lang es] [--liveci 0|1] [--conc 3] [--only default,fda,...] [--designs <file>]
//
// For each design it records:
//   - the differences of compareMachine (every number and state of the Download's outputs and SCOPE_API.results(), the budget total and
//     the published Total): a translation must never change one;
//   - the tab title's numbers (they must equal the English title's);
//   - page errors on either page;
//   - leftover English on the language page: visible text nodes (outside references, formulas, code and translate="no") in which English
//     function words outnumber the language's own (a pseudo build: text without its accented letters);
//   - register sets (termbase "registers"): the forbidden forms left in the methods paragraph, and window._v9339_registerStats (the run-time
//     register variants of build.mjs: replacements, misses, errors); a miss or an error fails the design.
// Exit code 0 when every design is identical and error-free; the leftovers are a list for review, not a gate.
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib749.cjs');

const argv = process.argv.slice(2);
const [EN, LG, OUT] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
if (!EN || !LG || !OUT) { console.error('usage: node parity-lang.cjs <english.html> <language.html> <out-dir> [--lang es] [--liveci 0|1] [--conc 3] [--only a,b]'); process.exit(2); }
const LANG = opt('lang', 'es'), LIVECI = opt('liveci', '0'), CONC = +opt('conc', '3');
const REGS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'termbase', LANG + '.json'), 'utf8')).registers || {}; } catch (e) { return {}; } })();
const FORBID = REGS.methods && REGS.methods.forbid ? REGS.methods.forbid : null;
let designs = JSON.parse(fs.readFileSync(opt('designs', path.join(__dirname, 'designs-749.json')), 'utf8'));
if (opt('only')) { const only = new Set(opt('only').split(',')); designs = designs.filter((d) => only.has(d.name)); }
fs.mkdirSync(OUT, { recursive: true });

// function words: English against the language's own (Latin-script languages); a non-Latin script only needs the English count
const EN_W = /\b(the|of|and|is|to|for|with|that|are|this|from|by|be|an|as|on|or|at|it|which|each|when|not|its|than|per)\b/gi;
const OWN_W = {
  es: /\b(el|la|los|las|de|del|que|y|para|con|por|una|un|es|en|se|al|lo|su|sus|cada|no|más)\b/gi,
  it: /\b(il|lo|la|i|gli|le|di|del|della|dei|delle|che|e|per|con|un|una|è|in|si|al|alla|non|più|ogni)\b/gi,
  fr: /\b(le|la|les|de|des|du|que|et|pour|avec|par|une|un|est|en|se|au|aux|dans|sur|ne|pas|plus|chaque)\b/gi,
  pt: /\b(o|a|os|as|de|do|da|dos|das|que|e|para|com|por|um|uma|é|em|se|ao|não|mais|cada)\b/gi,
  de: /\b(der|die|das|des|dem|den|und|ist|für|mit|von|zu|ein|eine|nicht|auf|im|bei|jede|wird)\b/gi,
};
// the numbers a person sees on the language page, in its number format (SCOPE_NUM_FORMAT): a number still grouped with commas, a decimal
// point on a native decimal-comma page, a group separated by a breakable ASCII space; samples for review (a list, not a gate)
const NUMSCAN = `(() => {
  const nf = window._SCOPE_NF || { mode: 'en' }; if (nf.mode === 'en') return { mode: 'en' };
  const shown = (n) => (window._scopeNumText && window._scopeNumText.on) ? window._scopeNumText.shown(n) : n.nodeValue;
  const vis = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
  const out = { mode: nf.mode, texts: 0, grouped: 0, commaGrouped: [], pointDecimal: [], breakable: [] };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) {
    const t = shown(n); if (!t || !/\\d/.test(t)) continue;
    const par = n.parentElement; if (!par || par.closest('script,style,noscript,code,pre,textarea,[translate="no"],#section-09,.ref-list,.gloss-ref')) continue;
    if (!vis(par)) continue;
    out.texts++;
    const where = (par.closest('[id]') || {}).id || par.tagName;
    const g = (nf.mode === 'native' && nf.dec === ',') ? null : t.match(/(?<![\\w.,\\/])\\d{1,3}(?:,\\d{3})+(?![\\d]|,\\d)/g); if (g) out.commaGrouped.push({ t: t.trim().slice(0, 120), m: g.slice(0, 3), where });
    out.grouped += (t.match(/\\d[\\u202F\\u00A0]\\d{3}/g) || []).length;
    const b = t.match(/\\d \\d{3}(?!\\d)/g); if (b) out.breakable.push({ t: t.trim().slice(0, 120), m: b.slice(0, 3), where });
    if (nf.mode === 'native' && nf.dec === ',') { const d = (t.match(/(?<![\\w.,\\/])\\d+\\.\\d+(?![\\w\\/]|\\.\\d)/g) || []).filter((x) => !(nf.grp === '.' && /^\\d{1,3}(\\.\\d{3})+$/.test(x))); if (d.length) out.pointDecimal.push({ t: t.trim().slice(0, 120), m: d.slice(0, 3), where }); }
  }
  return out;
})()`;
const LEFTOVER = `((lang, own, pseudo) => {
  const EN_W = ${EN_W};
  const OWN_W = own ? new RegExp(own.source, own.flags) : null;
  const out = []; const seen = new Set();
  const vis = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n, total = 0;
  while ((n = w.nextNode())) {
    const t = n.nodeValue.replace(/\\s+/g, ' ').trim(); if (!t) continue;
    const par = n.parentElement; if (!par || par.closest('script,style,noscript,math,svg,code,pre,[translate="no"],#section-09,.ref-list,.gloss-ref')) continue;
    if (!vis(par)) continue;
    if ((t.match(/[A-Za-z]{3,}/g) || []).length < 2) continue;
    total++;
    const en = (t.match(EN_W) || []).length, own = OWN_W ? (t.match(OWN_W) || []).length : 0;
    const english = pseudo ? !/[áéíóúÁÉÍÓÚçñýšž⁅⁆]/.test(t) : (en >= 2 && en > own);
    if (english && !seen.has(t)) { seen.add(t); out.push({ text: t.slice(0, 160), where: (par.closest('[id]') || {}).id || par.tagName }); }
  }
  return { total, samples: out };
})`;

(async () => {
  const t0 = Date.now();
  const browser = await L.playwright.chromium.launch();
  const report = { english: path.basename(EN), language: path.basename(LG), lang: LANG, liveci: LIVECI, designs: [] };
  const leftovers = new Map();
  const numLeft = new Map();   // numbers not in the page's number format (NUMSCAN), by kind and text
  let next = 0;
  const pseudo = /data-pseudo="1"/.test(fs.readFileSync(LG, 'utf8').slice(0, 4000));
  async function one(d) {
    const row = { name: d.name };
    const snap = {};
    for (const [k, file] of [['en', EN], ['lg', LG]]) {
      let o;
      try {
        o = await L.openDesign(browser, path.resolve(file), d, { liveci: LIVECI, intervals: LIVECI !== '0' });
        snap[k] = await o.p.evaluate(L.SNAP ? L.MACHINE : L.MACHINE);
        snap[k].errors = o.errs.slice();
        if (k === 'lg') {
          const lo = await o.p.evaluate(`${LEFTOVER}(${JSON.stringify(LANG)}, ${OWN_W[LANG] ? OWN_W[LANG].toString() : 'null'}, ${pseudo})`);
          row.visibleTexts = lo.total;
          for (const s of lo.samples) if (!leftovers.has(s.text)) leftovers.set(s.text, { text: s.text, where: s.where, firstDesign: d.name });
          row.leftovers = lo.samples.length;
          const ns = await o.p.evaluate(NUMSCAN);
          if (ns && ns.mode !== 'en') { row.numbers = { mode: ns.mode, texts: ns.texts, grouped: ns.grouped, commaGrouped: ns.commaGrouped.length, pointDecimal: ns.pointDecimal.length, breakable: ns.breakable.length };
            for (const k of ['commaGrouped', 'pointDecimal', 'breakable']) for (const x of ns[k]) { const key = k + '|' + x.t; if (!numLeft.has(key)) numLeft.set(key, Object.assign({ kind: k, firstDesign: d.name }, x)); } }
          if (FORBID) row.register = await o.p.evaluate((re) => { const e = document.getElementById('methodsParagraphText'); const t = e ? e.innerText : ''; return { forbidden: (t.match(new RegExp(re, 'gu')) || []).length, stats: window._v9339_registerStats || null }; }, FORBID);
        }
      } catch (e) { snap[k] = { failed: String(e && e.message || e).slice(0, 300), errors: [] }; }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    if (snap.en.failed || snap.lg.failed) { row.ok = false; row.failed = snap.en.failed || snap.lg.failed; }
    else {
      row.diffs = L.compareMachine(snap.en, snap.lg).slice(0, 20);
      // every number of each segment after the name (a translated segment may put words after its number); a page with a number format
      // (point-space or fr native) groups with U+202F or U+00A0: read as the English comma (the native text layer gives the code, and so
      // document.title, the English text already)
      const tnum = (t) => String(t).split(' | ').slice(1).map((seg) => (seg.replace(/(\d)[\u202F\u00A0](?=\d{3}(?!\d))/g, '$1,').match(/\d[\d,]*/g) || []).map((x) => Number(x.replace(/,/g, ''))));
      const te = tnum(snap.en.title), tl = tnum(snap.lg.title);
      row.titleSame = JSON.stringify(te) === JSON.stringify(tl);
      row.title = { en: snap.en.title, lg: snap.lg.title };
      row.errors = { en: snap.en.errors, lg: snap.lg.errors };
      row.published = { en: snap.en.published, lg: snap.lg.published };
      row.ok = !row.diffs.length && row.titleSame && !snap.lg.errors.length && !(row.register && row.register.stats && (row.register.stats.misses || row.register.stats.errors));
    }
    report.designs.push(row);
    console.log(`${row.ok ? 'same' : 'DIFF'} ${d.name}${row.failed ? ' FAILED ' + row.failed : ''}${row.diffs && row.diffs.length ? ' ' + JSON.stringify(row.diffs[0]).slice(0, 200) : ''}${row.titleSame === false ? ' title ' + JSON.stringify(row.title) : ''}${row.errors && row.errors.lg.length ? ' errors ' + row.errors.lg[0] : ''}  leftovers ${row.leftovers}${row.register ? ` register: forbidden ${row.register.forbidden}, replacements ${row.register.stats ? row.register.stats.replacements + ' in ' + row.register.stats.calls + ' renders (last ' + row.register.stats.last.replacements + '), misses ' + row.register.stats.misses + ', errors ' + row.register.stats.errors : 'none (no variant printed)'}` : ''}`);
  }
  await Promise.all(Array.from({ length: Math.min(CONC, designs.length) }, async () => { while (next < designs.length) await one(designs[next++]); }));
  await browser.close();
  report.designs.sort((a, b) => designs.findIndex((d) => d.name === a.name) - designs.findIndex((d) => d.name === b.name));
  report.summary = { designs: designs.length, identical: report.designs.filter((r) => r.ok).length, leftoverTexts: leftovers.size, seconds: Math.round((Date.now() - t0) / 1000) };
  if (FORBID) { const rg = report.designs.filter((r) => r.register); report.summary.register = { checked: rg.length, forbidden: rg.reduce((a, r) => a + r.register.forbidden, 0), designsWithReplacements: rg.filter((r) => r.register.stats && r.register.stats.last && r.register.stats.last.replacements).length, misses: rg.reduce((a, r) => a + ((r.register.stats || {}).misses || 0), 0), errors: rg.reduce((a, r) => a + ((r.register.stats || {}).errors || 0), 0) }; }
  report.leftovers = [...leftovers.values()];
  report.numberLeftovers = [...numLeft.values()];
  report.summary.numberLeftovers = report.numberLeftovers.length;
  fs.writeFileSync(path.join(OUT, 'parity-report.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, 'number-leftovers.txt'), report.numberLeftovers.map((x) => `${x.kind} [${x.firstDesign} #${x.where}] ${JSON.stringify(x.m)} ${x.t}`).join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'leftovers.txt'), report.leftovers.map((x) => `[${x.firstDesign} #${x.where}] ${x.text}`).join('\n') + '\n');
  console.log(JSON.stringify(report.summary));
  process.exit(report.summary.identical === designs.length ? 0 : 1);
})();

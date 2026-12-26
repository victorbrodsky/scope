// Verify a language build against the English page, over http, the way the site serves them (make-site.sh).
//   NODE_PATH=<dir with playwright> node verify-build.cjs <base url, e.g. http://localhost:8765/scope/> <lang> <out-dir> [--quick]
// Checks:
//   (1) every design gives the same numbers in both languages (the published Total and status, and the Results cards as printed):
//       a translation never changes a calculation;
//   (2) no script error and <html lang> stays the language after load;
//   (3) leftover English: visible text that was not translated (in a pseudo build any text without its accented letters), with samples;
//   (4) no horizontal overflow at desktop and phone width, in Standard and Readability mode; screenshots of the top and of the Results;
//   (5) the switcher: English -> the language -> English keeps the design (the plan travels as a share link), and the offer line appears
//       for a browser whose first language is the build's language;
//   (6) the tab title still carries the Results numbers (#745's sync reads the English card labels: a known hazard).
const pw = require('playwright');
const fs = require('fs');
const path = require('path');
const [BASE, LANG, OUT, ...rest] = process.argv.slice(2);
const QUICK = rest.includes('--quick');
fs.mkdirSync(OUT, { recursive: true });
const LURL = BASE.replace(/\/?$/, '/') + LANG + '/';
// the page's <html lang> and its menu link carry the language table's htmlLang (lib/langs.mjs), which need not start with the folder
// code (yue: zh-Hant-HK); read in the async main below (langs.mjs is an ES module); the folder code until then
let HL = String(LANG).toLowerCase();
const report = { lang: LANG, base: BASE, checks: [], designs: [], leftovers: null, overflow: [], switcher: null, titles: {} };
const rec = (id, ok, detail) => { report.checks.push({ id, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${detail ? ' — ' + detail : ''}`); };
const DESIGNS = [
  ['default', []], ['Assistive', [['mode', 'assistive']]], ['Hybrid', [['mode', 'hybrid']]], ['FDA-style', [['style', 'fda']]],
  ['multi-label', [['outcome', 'multi']]], ['ordinal', [['outcome', 'ordinal']]], ['binned continuous', [['outcome', 'cont-segmented']]],
  ['correlation', [['outcome', 'cont-correlation']]], ['prognostic', [['outcome', 'prognostic-time-to-event']]],
  ['training', [['phase', 'training-cnn']]], ['verification IVD', [['phase', 'verification-ivd']]], ['periodic monitoring', [['timing', 'periodic']]],
];
async function settle(p) {
  for (let i = 0; i < 40; i++) {
    await p.evaluate(() => window.SCOPE_API && window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 })).catch(() => null);
    const pend = await p.evaluate(() => { const r = window._publishedResult || {}; return [r._v9322_ordSim, r._v9322_apSim].some((s) => s && s.status === 'pending'); });
    if (!pend) break; await p.waitForTimeout(1500);
  }
  await p.waitForTimeout(1500);
}
async function click(p, list) {
  for (const [n, v] of list) {
    await p.evaluate(([n, v]) => { const r = document.querySelector('#section-01 input[name="' + n + '"][value="' + v + '"]'); if (r && !r.checked && !r.disabled) r.click(); }, [n, v]);
    await p.waitForTimeout(500);
  }
}
const readNums = (p) => p.evaluate(() => {
  const tx = (id) => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  const r = window._publishedResult || {};
  return { nTotal: r.nTotal, status: r.status, total: tx('nTotal'), perClass: tx('nPerClass'), collection: tx('nCollectionTarget'), sticky: tx('stickyTotalValue'), lang: document.documentElement.lang, title: document.title };
});
async function openPage(browser, url, ctxOpts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, ctxOpts));
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
  await p.goto(url, { timeout: 180000 });
  await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
  await p.waitForTimeout(800);
  return { ctx, p, errs };
}
(async () => {
  try { const { LANGS } = await import(require('url').pathToFileURL(path.join(__dirname, 'lib', 'langs.mjs')).href); HL = String((LANGS[LANG] && LANGS[LANG].htmlLang) || LANG).toLowerCase(); } catch (e) { console.log('note: lib/langs.mjs not read (' + e.message + '); <html lang> is compared with ' + HL); }
  const t0 = Date.now();
  const browser = await pw.chromium.launch();
  try {
    // (1) + (2) + (6): the designs in both languages
    const designs = QUICK ? DESIGNS.slice(0, 4) : DESIGNS;
    let same = 0, titleNums = 0;
    for (const [name, clicks] of designs) {
      const row = { name };
      for (const [k, url] of [['en', BASE + '?liveci=0'], [LANG, LURL + '?liveci=0']]) {
        const { ctx, p, errs } = await openPage(browser, url);
        await click(p, clicks); await settle(p);
        row[k] = await readNums(p); row[k].errors = errs;
        await ctx.close();
      }
      const a = row.en, b = row[LANG];
      // the number a card starts with; a page with a number format (point-space) groups with U+202F: read it as the English comma
      const lead = (t) => (t == null ? null : (String(t).match(/^[\s~≈≥≤<>]*[\d.,\u00a0\u202f ]+/) || [''])[0].replace(/(\d)[\u00a0\u202f ](?=\d{3}(?!\d))/g, '$1,').replace(/\s/g, ''));
      row.same = a.nTotal === b.nTotal && a.status === b.status && ['total', 'perClass', 'collection', 'sticky'].every((k) => lead(a[k]) === lead(b[k]));
      if (row.same) same++;
      if (/\d/.test(b.title.split(' | ').slice(1).join(''))) titleNums++;
      report.designs.push(row);
      console.log(`  ${row.same ? 'same' : 'DIFF'} ${name}: en ${a.total} / ${LANG} ${b.total}  status ${a.status}/${b.status}  errors ${a.errors.length}/${b.errors.length}  lang ${b.lang}`);
    }
    rec('(1) the same numbers in every design', same === designs.length, `${same}/${designs.length}`);
    const errCount = report.designs.reduce((s, r) => s + r[LANG].errors.length, 0);
    rec('(2) no script error on the language page', errCount === 0, errCount ? report.designs.map((r) => r[LANG].errors[0]).filter(Boolean)[0] : '');
    rec('(2) <html lang> stays the language after load', report.designs.every((r) => r[LANG].lang.toLowerCase().startsWith(HL)), report.designs[0][LANG].lang);
    rec('(6) the tab title carries the Results numbers', titleNums === designs.length, `${titleNums}/${designs.length} (example: ${report.designs[0][LANG].title.slice(0, 140)})`);

    // (3) leftover English, (4) overflow and screenshots
    for (const [view, ctxo] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['phone', Object.assign({}, pw.devices['iPhone 13'], { defaultBrowserType: undefined })]]) {
      const engine = view === 'phone' ? pw.webkit : pw.chromium;
      const b2 = view === 'phone' ? await engine.launch() : browser;
      for (const [k, url] of [['en', BASE + '?liveci=0'], [LANG, LURL + '?liveci=0']]) {
        const { ctx, p, errs } = await openPage(b2, url, ctxo);
        await settle(p);
        for (const mode of ['standard', 'readability']) {
          const isRead = await p.evaluate(() => document.body.classList.contains('readability-mode'));
          if ((mode === 'readability') !== isRead) { await p.evaluate(() => { const t = document.getElementById('readabilityToggle'); if (t) t.click(); }); await p.waitForTimeout(1200); }
          const ov = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
          report.overflow.push({ view, lang: k, mode, scrollWidth: ov.sw, innerWidth: ov.iw, ok: ov.sw <= ov.iw + 1 });
          await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); });
          const btn = await p.$('html[data-scope-langs="on"] #langBtn'); if (btn) { await btn.click(); await p.waitForTimeout(300); }   // shown only once the reachable languages are known
          await p.screenshot({ path: path.join(OUT, `${view}-${k}-${mode}-top.png`) });
          if (btn) { await btn.click(); await p.waitForTimeout(200); }
          await p.evaluate(() => { const s = document.getElementById('section-04'); if (s) window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 70); });
          await p.waitForTimeout(500);
          await p.screenshot({ path: path.join(OUT, `${view}-${k}-${mode}-results.png`) });
        }
        if (k === LANG && view === 'desktop') {
          report.leftovers = await p.evaluate((pseudoMode) => {
            const out = []; const seen = new Set();
            const vis = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; if (e.id === 'section-09' || e.closest('#section-09')) return false; } return true; };
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let n, total = 0;
            while ((n = w.nextNode())) {
              const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t) continue;
              const par = n.parentElement; if (!par || /^(SCRIPT|STYLE|NOSCRIPT|MATH|SVG|CODE|PRE)$/i.test(par.tagName) || par.closest('math,svg,code,pre,[translate="no"]')) continue;
              if (!vis(par)) continue;
              const words = (t.match(/[A-Za-z]{3,}/g) || []);
              if (words.length < 2) continue;
              total++;
              // pseudo build: translated text carries accents or the ⁅ ⁆ markers; real build: English function words outnumber the target's
              const EN = /\b(the|of|and|is|to|for|with|that|are|this|from|by|be|an|as|on|or|at|it|which|each)\b/gi;
              const TG = /\b(el|la|los|las|de|del|que|y|para|con|por|una|un|es|en|se|al|lo|su|sus|cada)\b/gi;
              const english = pseudoMode ? !/[áéíóúÁÉÍÓÚçñýšž⁅⁆]/.test(t) : ((t.match(EN) || []).length >= 2 && (t.match(EN) || []).length > (t.match(TG) || []).length);
              if (english && !seen.has(t)) { seen.add(t); out.push({ text: t.slice(0, 140), where: (par.closest('[id]') || {}).id || par.tagName }); }
            }
            return { textNodesWithWords: total, untranslated: out.length, samples: out.slice(0, 80) };
          }, await p.evaluate(() => document.documentElement.getAttribute('data-pseudo') === '1'));
        }
        await ctx.close();
      }
      if (view === 'phone') await b2.close();
    }
    const lo = report.leftovers;
    rec('(3) leftover English text nodes (pseudo: unaccented; real: English function words prevail)', !!lo, lo ? `${lo.untranslated} of ${lo.textNodesWithWords} visible text nodes` : 'n/a');
    const badOv = report.overflow.filter((o) => !o.ok);
    rec('(4) no horizontal overflow', !badOv.length, badOv.map((o) => `${o.view}/${o.lang}/${o.mode} ${o.scrollWidth}>${o.innerWidth}`).join('; '));

    // (5) the switcher, both ways, keeping the design; and the offer line
    {
      const { ctx, p } = await openPage(browser, BASE + '?liveci=0');
      await click(p, [['mode', 'assistive'], ['outcome', 'multi']]); await settle(p);
      const before = await readNums(p);
      // the selector appears once the page knows the languages it can reach (languages.json, read after the release-notes probe)
      await p.waitForSelector('html[data-scope-langs="on"] #langBtn', { state: 'visible', timeout: 30000 });
      await p.click('#langBtn'); await p.waitForTimeout(300);
      const panelVisible = await p.evaluate(() => !document.getElementById('langPanel').hidden);
      await Promise.all([p.waitForURL(new RegExp('/' + LANG + '/'), { timeout: 60000 }), p.click(`#langList a[lang="${LANG}"], #langList a[lang^="${LANG}-"], #langList a[lang="${HL}" i]`)]);
      await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 }); await settle(p);
      const there = await readNums(p);
      const modeThere = await p.evaluate(() => ({ mode: (document.querySelector('input[name="mode"]:checked') || {}).value, outcome: (document.querySelector('input[name="outcome"]:checked') || {}).value, url: location.href.slice(0, 120) }));
      await p.screenshot({ path: path.join(OUT, `switch-arrived-${LANG}.png`) });
      await p.waitForSelector('html[data-scope-langs="on"] #langBtn', { state: 'visible', timeout: 30000 });   // at once: this tab's cache
      await p.click('#langBtn'); await p.waitForTimeout(300);
      await Promise.all([p.waitForURL((u) => !new RegExp('/' + LANG + '/').test(String(u)), { timeout: 60000 }), p.click('#langList a[lang="en"]')]);
      await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 }); await settle(p);
      const back = await readNums(p);
      const modeBack = await p.evaluate(() => ({ mode: (document.querySelector('input[name="mode"]:checked') || {}).value, outcome: (document.querySelector('input[name="outcome"]:checked') || {}).value, url: location.href.slice(0, 120) }));
      report.switcher = { before, there, modeThere, back, modeBack, panelVisible };
      rec('(5) switcher: panel opens', panelVisible);
      rec('(5) switcher: English -> ' + LANG + ' keeps the design and its numbers', modeThere.mode === 'assistive' && modeThere.outcome === 'multi' && there.total === before.total && there.lang.toLowerCase().startsWith(HL), `${before.total} -> ${there.total}, ${modeThere.mode}/${modeThere.outcome}, ${modeThere.url}`);
      rec('(5) switcher: ' + LANG + ' -> English keeps it too', modeBack.mode === 'assistive' && modeBack.outcome === 'multi' && back.total === before.total && back.lang === 'en', `${back.total}, ${modeBack.url}`);
      await ctx.close();
      // the offer, for a browser whose first language is the build's language (navigator.webdriver hidden, as for a person)
      const c2 = await browser.newContext({ locale: LANG, viewport: { width: 1280, height: 900 } });
      await c2.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
      await c2.addInitScript(() => { window.__SCOPE_LANG_OFFER_MS = 120000; });   // the suggester closes by itself after 2 s: held for the check and its screenshot
      const p2 = await c2.newPage(); await p2.goto(BASE + '?liveci=0&nvc'); await p2.waitForFunction(() => window._publishedResult, null, { timeout: 180000 });
      await p2.waitForFunction(() => { const b = document.getElementById('langOffer'); return b && !b.hidden; }, null, { timeout: 30000 }).catch(() => null);   // the suggester arrives with the selector
      const offer = await p2.evaluate(() => { const b = document.getElementById('langOffer'); return b && !b.hidden ? b.textContent : null; });
      await p2.screenshot({ path: path.join(OUT, `offer-on-english-page-${LANG}-browser.png`) });
      rec('(5) the offer line appears for a ' + LANG + ' browser on the English page (no redirect)', !!offer && new URL(p2.url()).pathname.endsWith('/scope/'), offer || 'none');
      await c2.close();
    }
  } catch (e) { rec('verify completed without throwing', false, String(e && e.stack || e).slice(0, 400)); }
  finally { await browser.close(); }
  report.seconds = (Date.now() - t0) / 1000;
  fs.writeFileSync(path.join(OUT, 'verify-report.json'), JSON.stringify(report, null, 1));
  const failed = report.checks.filter((c) => !c.ok).length;
  console.log(`\n${report.checks.length - failed} passed, ${failed} failed (${report.seconds.toFixed(0)} s)`);
  process.exit(failed ? 1 : 0);
})();

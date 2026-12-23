// Screenshots of the language selector and the suggester on a built tree, served over http:
//   node screens.cjs <tree served as /scope/> <out dir>
// Calculator and manual; desktop (Chromium 1440 x 900) and phone (WebKit, iPhone 13); Standard and Readability (the calculator; a phone in
// portrait opens in Readability); light and dark; the selector closed and open, and the suggester for a Spanish browser. It also records,
// for each view, where the first content under the top line is before and after the selector and the suggester arrive (no shift).
const path = require('path'), fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(__dirname, '..', '..', '..', 'test-suite', 'node_modules', 'playwright')); }
const { serve } = require('./serve.cjs');
const [TREE, OUT] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(OUT, { recursive: true });
const Q = '?liveci=0&nvc';
const out = [];
(async () => {
  const s = await serve(TREE);
  try {
    for (const [view, engine, ctxo] of [['desktop', 'chromium', { viewport: { width: 1440, height: 900 } }], ['phone', 'webkit', pw.devices['iPhone 13']]]) {
      const b = await pw[engine].launch();
      for (const scheme of ['light', 'dark']) {
        for (const [page, u0, anchor] of [['calculator', Q, '.lede'], ['manual', 'manual/', 'p.lead'], ['calculator-ja', 'ja/' + Q, '.lede'], ['manual-ja', 'ja/manual/', 'p.lead']]) {
          if (scheme === 'dark' && /-ja$/.test(page)) continue;
          const modes = page.startsWith('calculator') ? ['standard', 'readability'] : ['standard'];
          for (const mode of modes) {
            const ctx = await b.newContext(Object.assign({}, ctxo, { locale: page.endsWith('-ja') ? 'en-US' : 'es-ES', colorScheme: scheme }));
            await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
            await ctx.addInitScript(() => { window.__SCOPE_LANG_OFFER_MS = 120000; });   // the bubble closes by itself after 2 s: held for the pictures
            await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const a = document.querySelector('.lede') || document.querySelector('p.lead'); window.__top0 = a ? Math.round(a.getBoundingClientRect().top + scrollY) : null; }); });
            const p = await ctx.newPage();
            await p.goto(s.url + u0, { waitUntil: 'domcontentloaded', timeout: 180000 });
            await p.waitForFunction(() => { const st = window._scopeLangState; return st && (st.revealedAt || st.ended); }, null, { timeout: 60000 }).catch(() => null);
            await p.waitForTimeout(1500);
            if (page.startsWith('calculator')) {
              const isRead = await p.evaluate(() => document.body.classList.contains('readability-mode'));
              if ((mode === 'readability') !== isRead) { await p.evaluate(() => { const t = document.getElementById('readabilityToggle'); if (t) t.click(); }); await p.waitForTimeout(1200); }
            }
            await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); });
            const geo = await p.evaluate((sel) => { const a = document.querySelector(sel), o = document.getElementById('langOffer'), bt = document.getElementById('langBtn'); return { top0: window.__top0, top1: a ? Math.round(a.getBoundingClientRect().top + scrollY) : null, offer: !!(o && !o.hidden), btn: bt ? (() => { const r = bt.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })() : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; }, anchor);
            const tag = `${view}-${page}-${mode}-${scheme}`;
            await p.screenshot({ path: path.join(OUT, `${tag}-offer.png`) });
            // the selector open (the suggester closes when the selector opens)
            if (await p.$('html[data-scope-langs="on"] #langBtn')) { await p.click('#langBtn'); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${tag}-open.png`) }); }
            out.push(Object.assign({ tag }, geo, { noOverflow: geo.sw <= geo.iw + 1 }));
            console.log(tag, JSON.stringify(geo));
            await ctx.close();
          }
        }
      }
      await b.close();
    }
  } finally { await s.close(); }
  fs.writeFileSync(path.join(OUT, 'screens.json'), JSON.stringify(out, null, 1));
})();

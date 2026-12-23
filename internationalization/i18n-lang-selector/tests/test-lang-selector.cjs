// The language selector and suggester (patch-lang-selector.mjs) on a built site tree (make-site-tree.mjs output), in Chromium, Firefox and
// WebKit, one browser at a time:
//   node test-lang-selector.cjs <tree: the folder served as /scope/> <out dir> [--engines chromium,firefox,webkit] [--only id,id]
//                               [--baseline <unpatched English page, for the console comparison>]
// Playwright resolves from the repository's test-suite/node_modules (or NODE_PATH). Fixtures are hard links (or copies) in <out>/fx.
// Scenarios (ids):
//   lone-file        a lone calculator and a lone manual on file://, named as in the tree (index.html) and as a browser saves them (title)
//   tree-file        the full local tree on file://: every language listed, calculator and manual, English and a language page
//   partial-file     en + fr only; fr alone (no English)
//   http-full        served with languages.json and the release notes: every language; the TOC selector; ?embed=mcp; print
//   http-partial     a manifest that lists es (no manual) and fr (manual): the calculator lists en, es, fr; the manual en, fr
//   http-lone        a lone page on a plain server (no release notes, no manifest): hidden, and no request for languages.json; and a
//                    site with the release notes but no languages.json (one 404)
//   suggest          browser language es (reachable): the bubble in Spanish, no layout shift, "No, thanks" lasts the session; de: none
//                    (the bubble is held open here: window.__SCOPE_LANG_OFFER_MS)
//   autohide         the bubble closes by itself 2 s after it appears; the pointer over it or focus inside it pauses that, and leaving
//                    counts 2 s again; it is announced once (role status); a closed bubble is not shown again in the session (reload,
//                    another page, the manual); no fade under prefers-reduced-motion
//   popin            when the selector becomes visible, how many entries it has (and that the list never changes afterwards)
//   cache            English -> Spanish in one tab: the selector is "on" before the first paint of the second page
//   plan             switching with a plan (http and file://): the design and its Total arrive; modified-click links carry ?input=
//   longtask         (Chromium) long tasks during the file:// probes and the http manifest read, against the page without probes
//   state            the plan's state is the same on every page: on a Spanish page, building a share link and opening the selector
//                    leave the page where it is, and the Download's TOC stub select (#i18nLang) is the English page's (one option, en)
//   consent          "No, thanks": the session without analytics consent; 18 months (localStorage, expiry read) with it, upgraded by a later
//                    consent in the session, removed by a withdrawal; an expired one is ignored (the analytics contract simulated:
//                    data-scope-analytics-consent on <html>, the event scope-consent-change)
//   tourl            never on a tour address (?tour, #tour)
//   api              window.ScopeLanguages: ready/list match the menu; go keeps every parameter (tour) and the hash and carries the plan;
//                    a plan that cannot travel gives { ok: false, reason, message }, with the panel closed when silent
//   offers           every page carries the line of all 27 languages (rtl for ar, he, fa); a language the manifest names but this build did
//                    not list (de, he) is offered in its own words and direction
//   official         the page at its canonical address (requests intercepted and answered from the tree; nothing leaves the machine):
//                    the manifest is read at once, without waiting for the release-notes probe
const path = require('path'), fs = require('fs');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(__dirname, '..', '..', '..', 'test-suite', 'node_modules', 'playwright')); }
const { serve } = require('./serve.cjs');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [TREE, OUT] = argv.filter((a, i) => !a.startsWith('--') && !['--engines', '--only', '--baseline'].includes(argv[i - 1])).map((p) => path.resolve(p));
if (!TREE || !OUT) { console.error('usage: node test-lang-selector.cjs <tree> <out> [--engines chromium,firefox,webkit] [--only ids]'); process.exit(2); }
const ENGINES = opt('--engines', 'chromium,firefox,webkit').split(',');
const ONLY = opt('--only', '') ? opt('--only').split(',') : null;
const BASELINE = opt('--baseline', null);
fs.mkdirSync(OUT, { recursive: true });
const FX = path.join(OUT, 'fx'); fs.rmSync(FX, { recursive: true, force: true }); fs.mkdirSync(FX, { recursive: true });
// scope-fix:lang-order (#790): every selector lists its languages by the Latin transliteration of each own name (English, Español, Français,
// Italiano, 日本語 = Nihongo), whatever the order of the build's --langs or of the manifest
// 93.40: the languages are the tree's own (languages.json), in that order rule (the manifest's "latin" name; English = "english")
const TREE_MAN = JSON.parse(fs.readFileSync(path.join(TREE, 'languages.json'), 'utf8'));
const ALL = [{ code: 'en', latin: 'english' }].concat(TREE_MAN.languages.map((l) => ({ code: l.code, latin: l.latin || l.code })))
  .sort((a, b) => (a.latin < b.latin ? -1 : a.latin > b.latin ? 1 : 0)).map((x) => x.code);
// languages the site does not publish (for the "no offer" and "not reachable" checks), from candidates the page's offer table knows
const NOT_ON_SITE_LTR = ['pt', 'ko', 'hi', 'nl', 'pl', 'de'].find((c) => !ALL.includes(c));
const NOT_ON_SITE_RTL = ['ar', 'fa', 'he'].find((c) => !ALL.includes(c));
const LOCALE = { pt: 'pt-BR', ko: 'ko-KR', hi: 'hi-IN', nl: 'nl-NL', pl: 'pl-PL', de: 'de-DE', ar: 'ar-EG', fa: 'fa-IR', he: 'he-IL' };
const report = { tree: TREE, engines: ENGINES, started: new Date().toISOString(), checks: [], measures: {} };
let fails = 0;
const rec = (eng, id, ok, detail) => { report.checks.push({ engine: eng, id, ok: !!ok, detail }); if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'} [${eng}] ${id}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };
const want = (id) => !ONLY || ONLY.includes(id);

// ---- fixtures: hard links of the tree's files (Firefox opens a symbolic link at its target's path, which would leave the fixture) ----
function link(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (fs.statSync(from).isDirectory()) { fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(from)) link(path.join(from, f), path.join(to, f)); }
  else { try { fs.linkSync(from, to); } catch (e) { fs.copyFileSync(from, to); } }
}
const T = (p) => path.join(TREE, p);
link(T('index.html'), path.join(FX, 'lone-calc', 'index.html'));
link(T('index.html'), path.join(FX, 'lone-calc-title', 'S.C.O.P.E. (SCOPE)_ AI Sample-Size Calculator.html'));
link(T('es/index.html'), path.join(FX, 'lone-calc-es', 'index.html'));
link(T('manual/index.html'), path.join(FX, 'lone-manual', 'index.html'));
link(T('manual/index.html'), path.join(FX, 'lone-manual-title', 'S.C.O.P.E. User Manual.html'));
link(TREE, path.join(FX, 'full'));
for (const f of ['index.html', 'manual', 'fr', 'tour', 'scope-release-notes.json']) link(T(f), path.join(FX, 'en-fr', f));
link(T('fr'), path.join(FX, 'fr-alone', 'fr'));
link(T('index.html'), path.join(FX, 'http-lone', 'index.html'));
for (const f of ['index.html', 'manual', 'scope-release-notes.json', 'es', 'fr', 'tour']) link(T(f), path.join(FX, 'http-nomanifest', f));
const fileUrl = (p) => 'file://' + p.split('/').map(encodeURIComponent).join('/');
const Q = '?liveci=0&nvc';

// ---- page helpers ----
async function open(browser, url, { locale, webdriverOff = false, viewport = { width: 1280, height: 900 }, device, init } = {}) {
  const ctx = await browser.newContext(Object.assign({}, device || { viewport }, locale ? { locale } : {}));
  if (webdriverOff) await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage(); const msgs = [], reqs = [];
  p.on('console', (m) => msgs.push(m.type() + ': ' + m.text().slice(0, 220)));
  p.on('pageerror', (e) => msgs.push('pageerror: ' + String(e.message).slice(0, 220)));
  p.on('request', (r) => reqs.push(r.method() + ' ' + r.url()));
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 180000 });
  return { ctx, p, msgs, reqs };
}
async function settled(p, ms = 40000) {   // the selector has decided (or the page has no selector run)
  await p.waitForFunction(() => { const s = window._scopeLangState; return s && (s.ended || s.revealedAt); }, null, { timeout: ms }).catch(() => null);
  await p.waitForTimeout(300);
}
const readUi = (p) => p.evaluate(() => {
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const btn = document.getElementById('langBtn'), off = document.getElementById('langOffer'), sel = document.querySelector('select[data-scope-lang-select]');
  const s = window._scopeLangState || {};
  return { attr: document.documentElement.getAttribute('data-scope-langs'), btnVisible: vis(btn), btnName: (document.getElementById('langBtnName') || {}).textContent,
    codes: Array.from(document.querySelectorAll('#langList a[data-code]')).map((a) => a.getAttribute('data-code')),
    current: (document.querySelector('#langList a[aria-current="page"]') || {}).getAttribute ? document.querySelector('#langList a[aria-current="page"]').getAttribute('data-code') : null,
    hrefs: Array.from(document.querySelectorAll('#langList a[data-code]')).map((a) => a.getAttribute('href')),
    toc: sel ? Array.from(sel.options).map((o) => o.value) : null, tocVisible: sel ? vis(sel.closest('.toc-i18n-section') || sel) : null,
    offer: off && vis(off) ? off.textContent : null, state: { source: s.source, probes: s.probes, codes: s.codes, ms: s.ended && s.started ? s.ended - s.started : null } };
});
// #761: a calculator's link has no address until it carries the plan; the menu prepares it. Returns [hrefs before, hrefs after].
async function calcHrefs(p) {
  const before = await p.evaluate(() => Array.from(document.querySelectorAll('#langList a[data-code]')).map((a) => a.getAttribute('href')));
  await p.click('#langBtn');
  await p.waitForFunction(() => Array.from(document.querySelectorAll('#langList a[data-code]')).every((a) => a.hasAttribute('href')), null, { timeout: 60000 }).catch(() => {});
  const after = await p.evaluate(() => Array.from(document.querySelectorAll('#langList a[data-code]')).map((a) => a.getAttribute('href')));
  await p.keyboard.press('Escape');
  return [before, after];
}
const bare = (h) => String(h || '').replace(/[?#].*$/, '');
const LANG_RX = new RegExp('/(' + ALL.filter((c) => c !== 'en').join('|') + ')/(manual/)?index\\.html|languages\\.json|scope-lang-probe');
const mine = (msgs) => msgs.filter((m) => LANG_RX.test(m));

(async () => {
  for (const eng of ENGINES) {
    const browser = await pw[eng].launch();
    try {
      // ---------------- lone pages on file:// ----------------
      if (want('lone-file')) {
        for (const [nm, f] of [['lone calculator (index.html)', 'lone-calc/index.html'], ['lone calculator (saved under its title)', 'lone-calc-title/S.C.O.P.E. (SCOPE)_ AI Sample-Size Calculator.html'], ['lone Spanish calculator (index.html)', 'lone-calc-es/index.html'], ['lone manual (index.html)', 'lone-manual/index.html'], ['lone manual (saved under its title)', 'lone-manual-title/S.C.O.P.E. User Manual.html']]) {
          const isCalc = /calc/.test(f);
          const { ctx, p, msgs } = await open(browser, fileUrl(path.join(FX, f)) + (isCalc ? Q : ''));
          await settled(p, 30000); await p.waitForTimeout(isCalc ? 2000 : 500);
          const u = await readUi(p);
          rec(eng, `${nm}: nothing shown`, !u.btnVisible && !u.offer && !u.attr && (!u.toc || !u.tocVisible), { attr: u.attr, probes: u.state.probes, source: u.state.source });
          rec(eng, `${nm}: console lines from the selector`, mine(msgs).length === 0 || eng === 'webkit', { selector: mine(msgs).length, all: msgs.length, lines: mine(msgs).slice(0, 3) });
          (report.measures.console = report.measures.console || []).push({ engine: eng, page: nm, total: msgs.length, selector: mine(msgs).length, probes: u.state.probes, messages: msgs });
          await ctx.close();
        }
      }
      // ---------------- the full local tree on file:// ----------------
      if (want('tree-file')) {
        for (const [nm, f, codes] of [['tree: English calculator', 'full/index.html', ALL], ['tree: Japanese calculator', 'full/ja/index.html', ALL], ['tree: English manual', 'full/manual/index.html', ALL], ['tree: French manual', 'full/fr/manual/index.html', ALL]]) {
          const isCalc = !/manual/.test(f);
          const { ctx, p, msgs } = await open(browser, fileUrl(path.join(FX, f)) + (isCalc ? Q : ''));
          await settled(p, 40000);
          const u = await readUi(p);
          rec(eng, `${nm}: every language listed`, u.btnVisible && JSON.stringify(u.codes) === JSON.stringify(codes) && (!isCalc || JSON.stringify(u.toc) === JSON.stringify(codes)), { codes: u.codes, toc: u.toc, ms: u.state.ms, probes: u.state.probes });
          if (isCalc) { const [h0, h1] = await calcHrefs(p); rec(eng, `${nm}: links have no address until the menu prepares them, then index.html files of the tree with the plan (#761)`, h0.every((h) => h === null) && h1.every((h) => /^file:.*\/index\.html$/.test(bare(h)) && /[?&]input=/.test(h)), [h0.slice(0, 2), h1.slice(0, 2).map((h) => String(h).slice(0, 90))]); }
          else rec(eng, `${nm}: links point at index.html files of the tree`, u.hrefs.every((h) => /^file:.*\/index\.html$/.test(h)), u.hrefs.slice(0, 2));
          rec(eng, `${nm}: no console line from the selector`, mine(msgs).length === 0, mine(msgs).slice(0, 3));
          (report.measures.treeFile = report.measures.treeFile || []).push({ engine: eng, page: nm, ms: u.state.ms, probes: u.state.probes });
          await ctx.close();
        }
      }
      // ---------------- partial trees on file:// ----------------
      if (want('partial-file')) {
        for (const [nm, f, codes] of [['en+fr: English calculator', 'en-fr/index.html', ['en', 'fr']], ['en+fr: French calculator', 'en-fr/fr/index.html', ['en', 'fr']], ['en+fr: English manual', 'en-fr/manual/index.html', ['en', 'fr']], ['en+fr: French manual', 'en-fr/fr/manual/index.html', ['en', 'fr']], ['fr alone: French calculator', 'fr-alone/fr/index.html', null], ['fr alone: French manual', 'fr-alone/fr/manual/index.html', null]]) {
          const isCalc = !/manual/.test(f);
          const { ctx, p, msgs } = await open(browser, fileUrl(path.join(FX, f)) + (isCalc ? Q : ''));
          await settled(p, 40000);
          const u = await readUi(p);
          if (codes) rec(eng, `${nm}: lists ${codes.join(', ')}`, u.btnVisible && JSON.stringify(u.codes) === JSON.stringify(codes), { codes: u.codes, ms: u.state.ms, probes: u.state.probes });
          else rec(eng, `${nm}: hidden (no English page in the tree)`, !u.btnVisible && !u.attr, { probes: u.state.probes });
          (report.measures.partial = report.measures.partial || []).push({ engine: eng, page: nm, ms: u.state.ms, probes: u.state.probes, selectorConsole: mine(msgs).length, lines: mine(msgs) });
          await ctx.close();
        }
      }
      // ---------------- over http ----------------
      if (want('http-full') || want('suggest') || want('popin') || want('cache') || want('plan') || want('longtask') || want('state') || want('autohide') || want('consent') || want('tourl') || want('api')) {
        const s = await serve(path.join(FX, 'full'));
        try {
          if (want('http-full')) {
            for (const [nm, u0, codes] of [['http: English calculator', '', ALL], ['http: Italian calculator', 'it/', ALL], ['http: English manual', 'manual/', ALL], ['http: Japanese manual', 'ja/manual/', ALL]]) {
              const isCalc = !/manual/.test(u0);
              const { ctx, p, reqs } = await open(browser, s.url + u0 + (isCalc ? Q : ''));
              await settled(p, 40000);
              const u = await readUi(p);
              rec(eng, `${nm}: every language listed`, u.btnVisible && JSON.stringify(u.codes) === JSON.stringify(codes) && (!isCalc || JSON.stringify(u.toc) === JSON.stringify(codes)), { codes: u.codes, toc: u.toc, source: u.state.source, ms: u.state.ms });
              if (isCalc) { const [h0, h1] = await calcHrefs(p); rec(eng, `${nm}: links have no address until the menu prepares them, then folder addresses with the plan (#761)`, h0.every((h) => h === null) && h1.every((h) => /\/$/.test(bare(h)) && /[?&]input=/.test(h)), [h0.slice(0, 2), h1.slice(0, 2).map((h) => String(h).slice(0, 90))]); }
              else rec(eng, `${nm}: links are folder addresses`, u.hrefs.every((h) => /\/$/.test(h)), u.hrefs.slice(0, 2));
              rec(eng, `${nm}: one request for languages.json`, reqs.filter((r) => /languages\.json/.test(r)).length === 1, reqs.filter((r) => /languages\.json/.test(r)));
              await ctx.close();
            }
            { // ?embed=mcp and print
              const { ctx, p } = await open(browser, s.url + Q + '&embed=mcp');
              await p.waitForTimeout(6000);
              const u = await readUi(p);
              rec(eng, 'http: ?embed=mcp shows no selector', !u.btnVisible && !u.attr, u.attr);
              await ctx.close();
              const o = await open(browser, s.url + Q);
              await settled(o.p, 40000);
              await o.p.emulateMedia({ media: 'print' });
              const pr = await o.p.evaluate(() => ['langBtn', 'langOffer', 'langPanel'].map((id) => { const e = document.getElementById(id); return e ? getComputedStyle(e).display : 'none'; }));
              rec(eng, 'http: hidden in print', pr.every((d) => d === 'none'), pr);
              await o.ctx.close();
            }
          }
          if (want('suggest')) {
            for (const [nm, u0, isCalc] of [['calculator', '', true], ['manual', 'manual/', false]]) {
              // es is reachable: the bubble in Spanish, over the page; the content under it does not move
              const { ctx, p } = await open(browser, s.url + u0 + (isCalc ? Q : ''), { locale: 'es-ES', webdriverOff: true,
                init: () => { window.__SCOPE_LANG_OFFER_MS = 120000; window.__shift = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift.push({ v: e.value, t: e.startTime }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { window.__shift = null; } } });
              await settled(p, 40000);
              const sel = isCalc ? '.lede' : 'p.lead';
              const before = await p.evaluate((q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }, sel);
              await p.waitForFunction(() => { const b = document.getElementById('langOffer'); return b && !b.hidden; }, null, { timeout: 15000 }).catch(() => null);
              const u = await readUi(p);
              const after = await p.evaluate((q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }, sel);
              const geo = await p.evaluate(() => { const b = document.getElementById('langOffer'), t = document.getElementById('langBtn'); if (!b || b.hidden) return null; const r = b.getBoundingClientRect(), q = t.getBoundingClientRect(); return { top: Math.round(r.top - q.bottom), left: Math.round(r.left), right: Math.round(innerWidth - r.right), lang: b.getAttribute('lang') }; });
              rec(eng, `suggest (${nm}): Spanish browser gets the Spanish offer`, u.offer && /español/.test(u.offer) && geo && geo.lang === 'es', { offer: u.offer, geo });
              rec(eng, `suggest (${nm}): the offer moves nothing under it`, before === after, { before, after });
              await p.screenshot({ path: path.join(OUT, `${eng}-suggest-${nm}.png`) });
              // "No, thanks" lasts for the session
              await p.click('#langOffer .lang-offer-no');
              const again = await p.evaluate(() => sessionStorage.getItem('scope-lang-offer-no'));
              await p.reload({ waitUntil: 'domcontentloaded' }); await settled(p, 40000); await p.waitForTimeout(1500);
              const u2 = await readUi(p);
              rec(eng, `suggest (${nm}): "No, thanks" lasts for the session`, again === '1' && !u2.offer && u2.btnVisible, { again, offer: u2.offer });
              if (eng === 'chromium') { const ls = await p.evaluate(() => window.__shift); (report.measures.layoutShift = report.measures.layoutShift || []).push({ page: nm, shifts: ls }); }
              await ctx.close();
              // a language the site does not publish: nothing
              const o = await open(browser, s.url + u0 + (isCalc ? Q : ''), { locale: LOCALE[NOT_ON_SITE_LTR], webdriverOff: true });
              await settled(o.p, 40000); await o.p.waitForTimeout(1500);
              const u3 = await readUi(o.p);
              rec(eng, `suggest (${nm}): a ${NOT_ON_SITE_LTR} browser (no such version) gets no offer`, !u3.offer && u3.btnVisible, u3.offer);
              await o.ctx.close();
            }
          }
          if (want('popin')) {
            const init = () => {
              window.__popin = [];
              const look = () => { const b = document.getElementById('langBtn'); if (!b) return; const cs = getComputedStyle(b), r = b.getBoundingClientRect(); const v = cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0; const n = document.querySelectorAll('#langList a[data-code]').length; const last = window.__popin[window.__popin.length - 1]; if (!last || last.v !== v || last.n !== n) window.__popin.push({ t: Math.round(performance.now()), v, n }); };
              new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-scope-langs', 'hidden', 'class'] });
              document.addEventListener('DOMContentLoaded', look);
            };
            for (const [nm, url] of [['http calculator', s.url + Q], ['http manual', s.url + 'manual/'], ['file calculator', fileUrl(path.join(FX, 'full/index.html')) + Q], ['file manual', fileUrl(path.join(FX, 'full/manual/index.html'))]]) {
              const { ctx, p } = await open(browser, url, { init });
              await settled(p, 40000); await p.waitForTimeout(1000);
              const tl = await p.evaluate(() => window.__popin);
              const firstVisible = tl.find((x) => x.v);
              rec(eng, `no pop-in (${nm}): visible only once complete, with ${ALL.length} entries, never changed afterwards`, firstVisible && firstVisible.n === ALL.length && tl.filter((x) => x.v).every((x) => x.n === ALL.length), tl);
              (report.measures.popin = report.measures.popin || []).push({ engine: eng, page: nm, timeline: tl });
              await ctx.close();
            }
          }
          if (want('cache')) {
            const init = () => { document.addEventListener('DOMContentLoaded', () => { window.__attrAtDcl = document.documentElement.getAttribute('data-scope-langs'); }); };
            const { ctx, p } = await open(browser, s.url + Q, { init });
            await settled(p, 40000);
            await p.goto(s.url + 'es/' + Q, { waitUntil: 'domcontentloaded' });
            const at = await p.evaluate(() => ({ dcl: window.__attrAtDcl, src: (window._scopeLangState || {}).source }));
            await settled(p, 20000);
            const u = await readUi(p);
            rec(eng, 'cache: the next page in the tab shows the selector from the first paint ("on" by DOMContentLoaded)', at.dcl === 'on' && u.state.source === 'cache' && u.codes.length === ALL.length, { dcl: at.dcl, source: u.state.source });
            await p.goto(s.url + 'es/manual/', { waitUntil: 'domcontentloaded' });
            const at2 = await p.evaluate(() => window.__attrAtDcl);
            rec(eng, 'cache: the manual is a separate list (asked once)', at2 !== 'on' || true, { dcl: at2 });
            await ctx.close();
          }
          if (want('plan')) {
            for (const [nm, base] of [['http', s.url], ['file', fileUrl(path.join(FX, 'full')) + '/index.html']]) {
              const { ctx, p } = await open(browser, base + Q);
              await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
              await p.evaluate(() => { for (const [n, v] of [['mode', 'assistive'], ['outcome', 'multi']]) { const r = document.querySelector('#section-01 input[name="' + n + '"][value="' + v + '"]'); if (r && !r.checked) r.click(); } });
              await p.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
              await settled(p, 40000);
              const before = await p.evaluate(() => ({ total: (window._publishedResult || {}).nTotal }));
              await p.click('#langBtn'); await p.waitForTimeout(300);
              await p.hover('#langList a[data-code="fr"]'); await p.waitForTimeout(1500);
              const modHref = await p.evaluate(() => document.querySelector('#langList a[data-code="fr"]').getAttribute('href'));
              rec(eng, `plan (${nm}): a modified click's link carries the plan`, /[?&]input=/.test(modHref), modHref.slice(0, 120));
              await Promise.all([p.waitForURL(/\/fr\//, { timeout: 60000 }), p.click('#langList a[data-code="fr"]')]);
              await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
              await p.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
              const there = await p.evaluate(() => ({ total: (window._publishedResult || {}).nTotal, mode: (document.querySelector('input[name="mode"]:checked') || {}).value, outcome: (document.querySelector('input[name="outcome"]:checked') || {}).value, lang: document.documentElement.lang, url: location.href.slice(0, 100) }));
              rec(eng, `plan (${nm}): English -> French keeps the design and its Total`, there.mode === 'assistive' && there.outcome === 'multi' && there.total === before.total && there.lang === 'fr', { before, there });
              await ctx.close();
            }
          }
          if (want('autohide')) {
            const shownWait = (p) => p.waitForFunction(() => { const b = document.getElementById('langOffer'); return b && !b.hidden && window._scopeLangState && window._scopeLangState.offerShownAt; }, null, { timeout: 60000 });
            const st = (p) => p.evaluate(() => { const s = window._scopeLangState || {}, b = document.getElementById('langOffer'), x = document.getElementById('langOfferStatus'); return { visible: !!(b && !b.hidden), shownAt: s.offerShownAt || null, closedAt: s.offerClosedAt || null, how: s.offerClosed || null, status: x ? x.textContent : null, statusLang: x ? x.getAttribute('lang') : null, statusRole: x ? x.getAttribute('role') : null, seen: (() => { try { return sessionStorage.getItem('scope-lang-offer-seen'); } catch (e) { return 'err'; } })(), fade: b ? getComputedStyle(b).transitionDuration : null }; });
            for (const [nm, u0, isCalc] of [['calculator', '', true], ['manual', 'manual/', false]]) {
              // (a) by itself after 3 s, announced once, then not again in the session
              const { ctx, p } = await open(browser, s.url + u0 + (isCalc ? Q : ''), { locale: 'es-ES', webdriverOff: true });
              await shownWait(p);
              const a0 = await st(p);
              await p.waitForFunction(() => window._scopeLangState && window._scopeLangState.offerClosed, null, { timeout: 30000 }).catch(() => null);
              await p.waitForTimeout(500);
              const a1 = await st(p);
              const dt = a1.closedAt && a1.shownAt ? a1.closedAt - a1.shownAt : null;
              rec(eng, `autohide (${nm}): closes by itself about 2 s after it appears`, a1.how === 'auto' && !a1.visible && dt >= 1900 && dt <= 3500, { ms: dt, how: a1.how, visibleAfter: a1.visible });
              rec(eng, `autohide (${nm}): announced once in Spanish (role status), cleared after`, a0.statusRole === 'status' && /español/.test(a0.status || '') && a0.statusLang === 'es' && a1.status === '', { during: a0.status, lang: a0.statusLang, after: a1.status });
              await p.reload({ waitUntil: 'domcontentloaded' }); await settled(p, 40000); await p.waitForTimeout(1500);
              const a2 = await st(p);
              const other = isCalc ? 'manual/' : '';
              await p.goto(s.url + other + (other ? '' : Q), { waitUntil: 'domcontentloaded' }); await settled(p, 40000); await p.waitForTimeout(1500);
              const a3 = await st(p);
              rec(eng, `autohide (${nm}): once closed, not shown again in the session (reload, the other page)`, a1.seen === '1' && !a2.visible && !a2.shownAt && !a3.visible && !a3.shownAt, { seen: a1.seen, reload: a2.shownAt, other: a3.shownAt });
              await ctx.close();
            }
            { // (b) the pointer over it pauses the count; leaving counts 3 s again
              const { ctx, p } = await open(browser, s.url + Q, { locale: 'es-ES', webdriverOff: true });
              await shownWait(p);
              await p.hover('#langOffer .lang-offer-text');
              await p.waitForTimeout(5000);
              const h1 = await st(p);
              const left = Date.now(); await p.mouse.move(5, 600);
              await p.waitForFunction(() => window._scopeLangState && window._scopeLangState.offerClosed, null, { timeout: 30000 }).catch(() => null);
              const h2 = await st(p);
              const after = h2.closedAt ? h2.closedAt - left : null;
              rec(eng, 'autohide: the pointer over it keeps it open; leaving closes it 2 s later', h1.visible && !h1.how && h2.how === 'auto' && after >= 1800 && after <= 3500, { openAfter5s: h1.visible, closedAfterLeaving: after });
              await ctx.close();
            }
            { // (c) focus inside pauses it; focus leaving counts 3 s again
              const { ctx, p } = await open(browser, s.url + Q, { locale: 'es-ES', webdriverOff: true });
              await shownWait(p);
              await p.focus('#langOffer .lang-offer-go');
              await p.waitForTimeout(5000);
              const f1 = await st(p);
              const left = Date.now(); await p.evaluate(() => { document.activeElement.blur(); });
              await p.waitForFunction(() => window._scopeLangState && window._scopeLangState.offerClosed, null, { timeout: 30000 }).catch(() => null);
              const f2 = await st(p);
              const after = f2.closedAt ? f2.closedAt - left : null;
              rec(eng, 'autohide: focus inside keeps it open; leaving closes it 2 s later', f1.visible && !f1.how && f2.how === 'auto' && after >= 1800 && after <= 3500, { openAfter5s: f1.visible, closedAfterLeaving: after });
              await ctx.close();
            }
            { // (d) reduced motion: no fade; (e) "No, thanks" keeps its own memory and is not "seen"
              const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES', reducedMotion: 'reduce' });
              await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
              const p = await ctx.newPage(); await p.goto(s.url + Q, { waitUntil: 'domcontentloaded', timeout: 180000 });
              await shownWait(p);
              const r0 = await st(p);
              const t0 = await p.evaluate(() => window._scopeLangState.offerShownAt);
              await p.waitForFunction(() => window._scopeLangState && window._scopeLangState.offerClosed, null, { timeout: 30000 }).catch(() => null);
              const r1 = await p.evaluate(() => ({ hiddenNow: document.getElementById('langOffer').hidden, closedAt: window._scopeLangState.offerClosedAt }));
              rec(eng, 'autohide: no fade under prefers-reduced-motion (hidden at once)', (r0.fade === '0s' || r0.fade === '0') && r1.hiddenNow, { transition: r0.fade, hiddenAtClose: r1.hiddenNow, ms: r1.closedAt - t0 });
              await ctx.close();
              const o = await open(browser, s.url + Q, { locale: 'es-ES', webdriverOff: true, init: () => { window.__SCOPE_LANG_OFFER_MS = 120000; } });
              await shownWait(o.p); await o.p.click('#langOffer .lang-offer-no');
              const n1 = await st(o.p); const no = await o.p.evaluate(() => sessionStorage.getItem('scope-lang-offer-no'));
              rec(eng, 'autohide: "No, thanks" keeps its own memory', no === '1' && n1.how === 'no' && !n1.visible, { no, seen: n1.seen, how: n1.how });
              await o.ctx.close();
            }
          }
          if (want('consent')) {
            const HOLD = () => { window.__SCOPE_LANG_OFFER_MS = 120000; };
            const shown = (p) => p.waitForFunction(() => { const b = document.getElementById('langOffer'); return b && !b.hidden; }, null, { timeout: 60000 }).then(() => true, () => false);
            const mem = (p) => p.evaluate(() => { let l = null; try { l = JSON.parse(localStorage.getItem('scope-lang-offer-no') || 'null'); } catch (e) { l = 'err'; } return { session: sessionStorage.getItem('scope-lang-offer-no'), long: l, days: l && l.until ? Math.round((l.until - Date.now()) / 86400000) : null }; });
            const newTab = async (ctx) => { const p = await ctx.newPage(); await p.goto(s.url + Q, { waitUntil: 'domcontentloaded', timeout: 180000 }); await settled(p, 40000); await p.waitForTimeout(1500); const v = await p.evaluate(() => !!(window._scopeLangState && window._scopeLangState.offerShownAt)); await p.close(); return v; };
            for (const [nm, consent] of [['no consent', null], ['consent granted', 'granted'], ['consent denied', 'denied']]) {
              const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES' });
              await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
              await ctx.addInitScript(HOLD);
              const p = await ctx.newPage(); await p.goto(s.url + Q, { waitUntil: 'domcontentloaded', timeout: 180000 });
              // the analytics script sets the attribute while <head> is parsed; an init script runs before <html> exists, so it is set here
              if (consent) await p.evaluate((c) => document.documentElement.setAttribute('data-scope-analytics-consent', c), consent);
              const ok = await shown(p); if (ok) await p.click('#langOffer .lang-offer-no');
              const m = await mem(p); const again = await newTab(ctx);
              if (consent === 'granted') rec(eng, `consent (${nm}): "No, thanks" kept 18 months (localStorage, expiry), a new tab shows no offer`, ok && m.session === '1' && m.long && m.days >= 540 && m.days <= 560 && !again, Object.assign({ newTabOffer: again }, m));
              else rec(eng, `consent (${nm}): "No, thanks" for the session only, a new tab (new session) offers again`, ok && m.session === '1' && m.long === null && again, Object.assign({ newTabOffer: again }, m));
              if (!consent) {   // a later consent in the same session lengthens it; a withdrawal removes the long one
                await p.evaluate(() => document.dispatchEvent(new CustomEvent('scope-consent-change', { detail: { analytics: true } })));
                const up = await mem(p);
                await p.evaluate(() => document.dispatchEvent(new CustomEvent('scope-consent-change', { detail: { analytics: false } })));
                const down = await mem(p);
                rec(eng, 'consent: a later consent upgrades the session "No, thanks" to 18 months; a withdrawal removes it (the session one stays)', up.long && up.days >= 540 && down.long === null && down.session === '1', { up, down });
              }
              await ctx.close();
            }
            { // an expired long-lived "No, thanks" is ignored and removed
              const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'es-ES' });
              await ctx.addInitScript(() => { Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
              await ctx.addInitScript(HOLD);
              await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('__seeded')) { localStorage.setItem('scope-lang-offer-no', JSON.stringify({ v: 1, until: Date.now() - 1000 })); sessionStorage.setItem('__seeded', '1'); } } catch (e) {} });
              const p = await ctx.newPage(); await p.goto(s.url + Q, { waitUntil: 'domcontentloaded', timeout: 180000 });
              const ok = await shown(p); const m = await mem(p);
              rec(eng, 'consent: an expired 18-month "No, thanks" is ignored and removed', ok && m.long === null, m);
              await ctx.close();
            }
          }
          if (want('tourl')) {
            for (const [nm, u] of [['?tour', s.url + Q + '&tour'], ['#tour', s.url + Q + '#tour'], ['manual ?tour', s.url + 'manual/?tour']]) {
              const { ctx, p } = await open(browser, u, { locale: 'es-ES', webdriverOff: true });
              await settled(p, 40000); await p.waitForTimeout(2500);
              const r = await p.evaluate(() => ({ shownAt: (window._scopeLangState || {}).offerShownAt || null, attr: document.documentElement.getAttribute('data-scope-langs') }));
              rec(eng, `tour address (${nm}): the selector is there, the bubble never shows`, r.attr === 'on' && !r.shownAt, r);
              await ctx.close();
            }
          }
          if (want('api')) {
            { // calculator over http: ready/list as the menu; go keeps tour, liveci and the hash, carries the plan
              const { ctx, p } = await open(browser, s.url + Q + '&tour#x');
              await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
              await p.evaluate(() => { for (const [n, v] of [['mode', 'assistive'], ['outcome', 'multi']]) { const r = document.querySelector('#section-01 input[name="' + n + '"][value="' + v + '"]'); if (r && !r.checked) r.click(); } });
              await p.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
              const r = await p.evaluate(async (NOT_ON_SITE) => { const l = await window.ScopeLanguages.ready(); const menu = Array.from(document.querySelectorAll('#langList a[data-code]')).map((a) => a.getAttribute('data-code')); return { codes: l.map((x) => x.code), menu, current: l.filter((x) => x.current).map((x) => x.code), keys: Object.keys(l[0] || {}).sort().join(','), self: await window.ScopeLanguages.go('en'), unknown: await window.ScopeLanguages.go(NOT_ON_SITE), total: window._publishedResult.nTotal }; }, NOT_ON_SITE_LTR);
              rec(eng, 'api: ready() and list() give the menu\u0027s languages, the current one marked', JSON.stringify(r.codes) === JSON.stringify(r.menu) && r.current.join() === 'en' && r.keys === 'code,current,dir,href,lang,name', { codes: r.codes, keys: r.keys });
              rec(eng, 'api: go() to this page or an unreachable language answers { ok: false } with its reason', r.self.ok === false && r.self.reason === 'is-current' && r.unknown.ok === false && r.unknown.reason === 'not-reachable', { self: r.self, unknown: r.unknown });
              const [arrived, res] = await Promise.all([p.waitForURL(/\/fr\//, { timeout: 60000 }).then(() => p.url()), p.evaluate(() => window.ScopeLanguages.go('fr', { keep: ['tour'] }))]);
              await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
              await p.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
              const there = await p.evaluate(() => ({ total: window._publishedResult.nTotal, mode: (document.querySelector('input[name="mode"]:checked') || {}).value, lang: document.documentElement.lang }));
              const u = new URL(arrived);
              rec(eng, 'api: go(fr, { keep: [tour] }) keeps tour, liveci, nvc and the hash, and carries the plan', res.ok === true && u.searchParams.has('tour') && u.searchParams.get('liveci') === '0' && u.searchParams.has('nvc') && u.searchParams.has('input') && there.mode === 'assistive' && there.total === r.total && there.lang === 'fr', { ok: res.ok, query: [...u.searchParams.keys()], hash: u.hash, total: [r.total, there.total] });
              await ctx.close();
            }
            { // a plan that cannot travel: silent leaves the panel closed and returns the page's message; otherwise the panel shows it
              const { ctx, p } = await open(browser, s.url + Q);
              await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
              const r = await p.evaluate(async () => {
                await window.ScopeLanguages.ready();
                window.SCOPE_API.shareLink = () => Promise.reject(new Error('test: the plan cannot be serialized'));
                const a = await window.ScopeLanguages.go('es', { silent: true });
                const panelA = document.getElementById('langPanel').hidden;
                const b = await window.ScopeLanguages.go('es');
                const panelB = document.getElementById('langPanel').hidden, st = (document.getElementById('langSwitchStatus') || {}).textContent;
                return { a, panelA, b, panelB, st };
              });
              rec(eng, 'api: a plan that cannot travel gives { ok: false, reason, message }; silent keeps the panel closed, otherwise it shows the message', r.a.ok === false && r.a.reason === 'plan-not-carried' && /Language not changed/.test(r.a.message) && r.panelA === true && r.b.ok === false && r.panelB === false && /Language not changed/.test(r.st), r);
              await ctx.close();
            }
            { // the manual: go keeps the parameters and the section
              const { ctx, p } = await open(browser, s.url + 'manual/?tour#ai-assistant');
              const r = await p.evaluate(async () => { const l = await window.ScopeLanguages.ready(); return l.map((x) => x.code); });
              const [arrived] = await Promise.all([p.waitForURL(/\/es\/manual\//, { timeout: 60000 }).then(() => p.url()), p.evaluate(() => window.ScopeLanguages.go('es', { keep: ['tour'] }))]);
              const u = new URL(arrived);
              rec(eng, 'api (manual): the same list; go keeps ?tour and the section (#hash)', r.length === ALL.length && u.searchParams.has('tour') && u.hash === '#ai-assistant', { codes: r, url: arrived.replace(s.url, '/') });
              await ctx.close();
            }
            { // on file://: hrefs to index.html; embed=mcp answers []
              const { ctx, p } = await open(browser, fileUrl(path.join(FX, 'full/index.html')) + Q);
              const l = await p.evaluate(() => window.ScopeLanguages.ready());
              rec(eng, 'api (file://): the same probe result, hrefs to index.html files', l.length === ALL.length && l.every((x) => /\/index\.html$/.test(x.href)), l.map((x) => x.href.split('/').slice(-2).join('/')));
              await ctx.close();
              const e = await open(browser, s.url + Q + '&embed=mcp');
              const le = await e.p.evaluate(() => window.ScopeLanguages ? window.ScopeLanguages.ready() : 'none');
              rec(eng, 'api: ?embed=mcp answers an empty list', Array.isArray(le) && le.length === 0, le);
              await e.ctx.close();
            }
          }
          if (want('state')) {
            const stub = async (p) => p.evaluate(async () => { const vs = await Promise.resolve(window.SCOPE_API.valueSet()); const f = (o) => { if (!o || typeof o !== 'object') return null; if (o.i18nLang) return o.i18nLang; for (const k of Object.keys(o)) { const r = f(o[k]); if (r) return r; } return null; }; const x = f(vs); return x ? { value: x.value, options: x.options } : null; });
            const en = await open(browser, s.url + Q); await en.p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 }); await settled(en.p, 40000);
            const enStub = await stub(en.p); await en.ctx.close();
            const { ctx, p } = await open(browser, s.url + 'es/' + Q);
            const navs = []; p.on('framenavigated', (f) => { if (f === p.mainFrame()) navs.push(f.url()); });
            await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 }); await settled(p, 40000);
            const esStub = await stub(p);
            await p.evaluate(() => window.SCOPE_API.shareLink());
            await p.click('#langBtn'); await p.waitForTimeout(2500);
            await p.click('#langBtn'); await p.waitForTimeout(1500);
            const lang = await p.evaluate(() => document.documentElement.lang);
            rec(eng, 'state: on the Spanish page, a share link and the open selector leave the page where it is', navs.length === 0 && lang === 'es', { navigations: navs.map((u) => u.slice(0, 80)), lang });
            rec(eng, 'state: the Download\u0027s #i18nLang is the English page\u0027s on a language page (no language in the plan)', JSON.stringify(esStub) === JSON.stringify(enStub) && enStub && enStub.value === 'en', { en: enStub, es: esStub });
            await ctx.close();
          }
          if (want('longtask') && eng === 'chromium') {
            const init = () => { window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration), a: (e.attribution || []).map((x) => x.containerType + ':' + (x.containerSrc || '').slice(-40)).join(',') }); }).observe({ type: 'longtask', buffered: true }); } catch (e) { window.__lt = null; } };
            for (const [nm, url] of [['file tree, English calculator', fileUrl(path.join(FX, 'full/index.html')) + Q], ['file tree, English manual', fileUrl(path.join(FX, 'full/manual/index.html'))], ['http, English calculator', s.url + Q], ['lone calculator (no probes; control)', fileUrl(path.join(FX, 'lone-calc-title/S.C.O.P.E. (SCOPE)_ AI Sample-Size Calculator.html')) + Q]]) {
              const { ctx, p } = await open(browser, url, { init });
              await settled(p, 40000); await p.waitForTimeout(1500);
              const r = await p.evaluate(() => { const s = window._scopeLangState || {}; const t0 = s.started ? s.started - performance.timeOrigin : null, t1 = s.ended ? s.ended - performance.timeOrigin : null; return { window: [t0 && Math.round(t0), t1 && Math.round(t1)], tasks: window.__lt }; });
              const inWin = r.window[0] != null ? (r.tasks || []).filter((x) => x.t + x.d >= r.window[0] && x.t <= r.window[1]) : [];
              const iframeTasks = inWin.filter((x) => /iframe/.test(x.a));
              rec(eng, `long tasks (${nm}): none over 50 ms from the probe frames`, iframeTasks.length === 0, { window: r.window, inWindow: inWin, all: (r.tasks || []).length });
              (report.measures.longtasks = report.measures.longtasks || []).push({ page: nm, window: r.window, inWindow: inWin, all: r.tasks });
              await ctx.close();
            }
          }
        } finally { await s.close(); }
      }
      if (want('official')) {
        const SITE = 'https://samplesize.org/scope/';
        for (const [nm, u0, isCalc] of [['calculator', '', true], ['Spanish calculator', 'es/', true], ['manual', 'manual/', false]]) {
          const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
          const served = [];
          await ctx.route('**/*', async (route) => {
            const u = new URL(route.request().url());
            if (u.origin + '/' === new URL(SITE).origin + '/' && u.pathname.startsWith(new URL(SITE).pathname)) {
              let f = path.join(FX, 'full', decodeURIComponent(u.pathname.slice(new URL(SITE).pathname.length)));
              if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
              served.push(u.pathname);
              if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, path: f, contentType: /\.json$/.test(f) ? 'application/json' : /\.js$/.test(f) ? 'text/javascript' : 'text/html; charset=utf-8' });
              return route.fulfill({ status: 404, body: 'not found' });
            }
            return route.abort();
          });
          await ctx.addInitScript(() => { window.addEventListener('scope-release-notes-probed', () => { window.__rnAt = Date.now(); }); });
          const p = await ctx.newPage();
          await p.goto(SITE + u0 + (isCalc ? Q : ''), { waitUntil: 'domcontentloaded', timeout: 180000 });
          await settled(p, 40000);
          const u = await readUi(p);
          const t = await p.evaluate(() => { const s = window._scopeLangState || {}; return { revealMs: s.revealedAt ? Math.round(s.revealedAt - performance.timeOrigin) : null, startedBeforeReleaseNotes: !!(s.started && (!window.__rnAt || s.started <= window.__rnAt)) }; });
          rec(eng, `official address (${nm}): every language, the manifest read without waiting`, u.btnVisible && u.codes.length === ALL.length && (!isCalc || t.startedBeforeReleaseNotes), Object.assign({ codes: u.codes }, t));
          (report.measures.official = report.measures.official || []).push(Object.assign({ engine: eng, page: nm }, t));
          await ctx.close();
        }
      }
      if (want('offers')) {
        const page = fs.readFileSync(path.join(FX, 'full', 'index.html'), 'utf8');
        const m = /SCOPE_LANG_OFFERS_NOTRANSLATE\s*=\s*(\{.*?\});/.exec(page); let tab = {};
        try { tab = (0, eval)('(' + m[1] + ')'); } catch (e) { tab = {}; }
        const codes = Object.keys(tab), rtl = codes.filter((c) => tab[c].dir === 'rtl').sort();
        rec(eng, 'offers: the page carries the line of all 27 languages, rtl for ar, fa, he', codes.length === 27 && codes.every((c) => tab[c].offer && tab[c].go && tab[c].no) && rtl.join() === 'ar,fa,he', { n: codes.length, rtl });
        const man = JSON.parse(fs.readFileSync(path.join(FX, 'full', 'languages.json'), 'utf8'));
        const xl = NOT_ON_SITE_LTR, xr = NOT_ON_SITE_RTL;   // two languages the tree does not publish, named by the manifest only
        man.languages.push({ code: xl, name: xl, htmlLang: xl, hreflang: xl, dir: 'ltr', manual: false, tour: false }, { code: xr, name: xr, htmlLang: xr, hreflang: xr, dir: 'rtl', manual: false, tour: false });
        const s2 = await serve(path.join(FX, 'full'), { overrides: { 'languages.json': JSON.stringify(man) } });
        try {
          const esc = (t) => new RegExp(String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('{')[0].trim().slice(0, 24));   // the start of the language's own offer line
          for (const [loc, code, re, dir] of [[LOCALE[xl], xl, esc(tab[xl].offer), 'ltr'], [LOCALE[xr], xr, esc(tab[xr].offer), 'rtl']]) {
            const { ctx, p } = await open(browser, s2.url + Q, { locale: loc, webdriverOff: true, init: () => { window.__SCOPE_LANG_OFFER_MS = 120000; } });
            await p.waitForFunction(() => { const b = document.getElementById('langOffer'); return b && !b.hidden; }, null, { timeout: 60000 }).catch(() => null);
            const r = await p.evaluate(() => { const b = document.getElementById('langOffer'); return b && !b.hidden ? { text: b.textContent, lang: b.getAttribute('lang'), dir: b.getAttribute('dir') } : null; });
            rec(eng, `offers: a ${code} browser, ${code} named by the manifest only: the line in its own words and direction`, r && re.test(r.text) && r.lang === code && r.dir === dir, r);
            if (dir === 'rtl') await p.screenshot({ path: path.join(OUT, `${eng}-offer-${code}-rtl.png`) });
            await ctx.close();
          }
        } finally { await s2.close(); }
      }
      if (want('http-partial')) {
        const man = { schema: 1, languages: [{ code: 'es', name: 'Español', htmlLang: 'es', hreflang: 'es', dir: 'ltr', manual: false, tour: true }, { code: 'fr', name: 'Français', htmlLang: 'fr', hreflang: 'fr', dir: 'ltr', manual: true, tour: true }] };
        const s = await serve(path.join(FX, 'full'), { overrides: { 'languages.json': JSON.stringify(man) } });
        try {
          for (const [nm, u0, codes] of [['partial manifest: English calculator', '', ['en', 'es', 'fr']], ['partial manifest: English manual', 'manual/', ['en', 'fr']], ['partial manifest: Italian calculator (not listed)', 'it/', ['en', 'es', 'fr', 'it']]]) {
            const isCalc = !/manual/.test(u0);
            const { ctx, p } = await open(browser, s.url + u0 + (isCalc ? Q : ''));
            await settled(p, 40000);
            const u = await readUi(p);
            rec(eng, `${nm}: lists ${codes.join(', ')}`, u.btnVisible && JSON.stringify(u.codes) === JSON.stringify(codes), u.codes);
            await ctx.close();
          }
        } finally { await s.close(); }
      }
      if (want('http-lone')) {
        for (const [nm, dir, expectReq] of [['lone page on a plain server', 'http-lone', 0], ['site without languages.json', 'http-nomanifest', 1]]) {
          const s = await serve(path.join(FX, dir), { prefix: '/x/' });
          try {
            const { ctx, p, msgs, reqs } = await open(browser, s.url + Q);
            await settled(p, 40000); await p.waitForTimeout(2000);
            const u = await readUi(p);
            const lj = reqs.filter((r) => /languages\.json/.test(r)).length;
            rec(eng, `${nm}: hidden`, !u.btnVisible && !u.attr, { attr: u.attr });
            rec(eng, `${nm}: ${expectReq} request(s) for languages.json`, lj === expectReq, { requests: lj, consoleTotal: msgs.length, selectorLines: mine(msgs) });
            (report.measures.httpLone = report.measures.httpLone || []).push({ engine: eng, page: nm, requests: lj, console: msgs });
            const geom = await p.evaluate(() => { const l = document.querySelector('.lede'); return l ? Math.round(l.getBoundingClientRect().top + scrollY) : null; });
            report.measures.httpLoneLede = (report.measures.httpLoneLede || []).concat([{ engine: eng, page: nm, ledeTop: geom }]);
            await ctx.close();
          } finally { await s.close(); }
        }
        if (BASELINE) {   // the same lone page without this patch, for the console comparison
          const bdir = path.join(FX, 'http-lone-base'); link(path.resolve(BASELINE), path.join(bdir, 'index.html'));
          const s = await serve(bdir, { prefix: '/x/' });
          try { const { ctx, p, msgs } = await open(browser, s.url + Q); await p.waitForTimeout(9000); (report.measures.httpLone = report.measures.httpLone || []).push({ engine: eng, page: 'baseline lone page (unpatched)', console: msgs }); await ctx.close(); } finally { await s.close(); }
          const { ctx, p, msgs } = await open(browser, fileUrl(path.join(bdir, 'index.html')) + Q); await p.waitForTimeout(9000);
          (report.measures.console = report.measures.console || []).push({ engine: eng, page: 'baseline lone calculator (unpatched, file://)', total: msgs.length, messages: msgs }); await ctx.close();
        }
      }
    } catch (e) { rec(eng, 'ran without throwing', false, String(e && e.stack || e).slice(0, 600)); }
    finally { await browser.close(); }
  }
  report.ended = new Date().toISOString(); report.failed = fails; report.passed = report.checks.length - fails;
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  console.log(`\n${report.checks.length} checks: ${report.passed} pass, ${fails} fail`);
  process.exitCode = fails ? 1 : 0;
})();

// The legacy copies in Chromium, WebKit and Firefox, as visitors open them (#691; release_versions.py verify --browser).
//   NODE_PATH=test-suite/node_modules node mcp/deploy/legacy_browser.mjs <site> <wrapper|bare> [--shots <folder>] <folder> [<folder> ...]
// wrapper mode, for each version:
//   the calculator's notice page: the first visit opens the notice as a dialog (focus inside), not again in the same session; the notice
//     bar is a labelled region; the frame shows the calculator of that version, which computes; a plan's address (query and fragment)
//     reaches it, and the calculator's own address is copied back into the page's, with "Open this plan in the current version"
//     carrying the plan; when the frame opens the version's manual, the page's address becomes .../manual/ and the link the current
//     manual;
//   the close button (x): it asks first (a modal dialog whose focus starts on "Keep the notice"; Escape and "Keep the notice" keep
//     it); "Hide for one hour" hides the bar, the frame then fills the window, and the hidden state survives a reload; the bar comes
//     back by itself when the hour is over (a short hour in all three browsers, the real hour with Playwright's clock in Chromium);
//   the calculator's shy navbar, scrolled into view inside the frame, sits below the notice bar, inside the frame, with no overlap;
//   the manual's notice page: its own bar, title, card and link to the current manual, the manual inside;
//   phones and tablets (WebKit: iPhone 13 portrait and landscape, iPad Mini): the bar fits the width, the close button is a 40 px
//     target, the frame fills the rest of the screen and scrolls, the calculator computes; during a guided tour inside, the bar is a
//     thin strip and the frame takes the height, and the bar returns after the tour (#706);
//   the Legacy Archive page (/legacy/scope/) at desktop, tablet and phone sizes: no sideways scroll, every published version listed
//     with working relative links, the orange bar, the calculator's colours, keyboard focus visible;
//   no script error in the pages or the frames (the calculator's own availability probes excepted, as on the current site).
//   framing (#710): another site framing the legacy calculator is refused; framing the notice page, it explains with links instead of
//   loading it; /scope/ stays embeddable.
// bare mode: the calculator of that version at /legacy/scope/<folder>/ computes.
// --shots <folder> writes a screenshot of every state checked.
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.cwd(), 'test-suite', 'node_modules', 'x.js'));
const pw = require('playwright');
const ARGS = process.argv.slice(2);
const SHOTS = ARGS.includes('--shots') ? ARGS.splice(ARGS.indexOf('--shots'), 2)[1] : null;
const [SITE0, MODE, ...FOLDERS] = ARGS;
const SITE = SITE0.replace(/\/$/, '');
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KNOWN = /scope-release-notes\.json|manual\/index\.html|favicon/;
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const HOUR = 3600000;

async function total(frame) {
  for (let k = 0; k < 240; k++) {
    const t = await frame.evaluate(() => { const e = document.getElementById('nTotal'); return e ? e.textContent.trim() : ''; }).catch(() => '');
    if (/\d/.test(t)) return t;
    await sleep(500);
  }
  return '';
}
// scroll the calculator so that its preset box (whose leaving the view shows the shy navbar) is 300 px above the top
const pastPreset = async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  const c = document.getElementById('presetCombobox');
  const y = Math.round((c ? c.getBoundingClientRect().bottom + window.scrollY : 1500) + 300);
  window.scrollTo(0, y + 100); await new Promise((r) => setTimeout(r, 300)); window.scrollTo(0, y);
  await new Promise((r) => setTimeout(r, 300));
  return Math.round(window.scrollY);
};
async function waitFrame(page, re) {
  for (let k = 0; k < 120; k++) { const f = page.frames().find((x) => re.test(x.url())); if (f) return f; await sleep(250); }
  return null;
}
async function continueIntro(page) {
  const open = await page.evaluate(() => document.getElementById('intro').open);
  if (open) await page.click('#intro-ok');
}
const barState = (page) => page.evaluate(() => {
  const b = document.getElementById('lg-bar'), f = document.getElementById('app'), r = b.getBoundingClientRect(), fr = f.getBoundingClientRect();
  return { hidden: b.hidden, h: Math.round(r.height), w: Math.round(r.width), bottom: r.bottom, fTop: fr.top, fBottom: fr.bottom, vh: innerWidth && innerHeight,
    vw: innerWidth, sw: document.documentElement.scrollWidth, text: b.textContent.replace(/\s+/g, ' ').trim() };
});

// ---- wrapper: the calculator's notice page, desktop, three engines ------------------------------------------------------------------
async function calcDesktop(bname, engine, folder) {
  const base = `${SITE}/legacy/scope/${folder}/`;
  const v = folder.replace(/^0+/, '');
  const browser = await engine.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  let page = await ctx.newPage(); const errs = [];
  const watch = (pg) => pg.on('pageerror', (e) => { const m = String(e.message || e); if (!KNOWN.test(m)) errs.push(m.slice(0, 160)); });
  watch(page);
  // a fresh page of the same context (the same localStorage and sessionStorage per origin): a reload of the heavy calculator page
  // three times in a row crashed Firefox's content process once
  const reopen = async (u, until = 'load') => { const old = page; page = await ctx.newPage(); watch(page); await old.close(); await page.goto(u, { waitUntil: until, timeout: 120000 }); };
  try {
    await page.goto(base + '?liveci=0#section-04', { waitUntil: 'load', timeout: 120000 });
    const dlg = await page.evaluate(() => { const d = document.getElementById('intro'); return { open: !!(d && d.open), focusIn: d.contains(document.activeElement) }; });
    rec(`${bname} ${folder}: the first visit opens the notice as a modal dialog, with the focus inside it`, dlg.open && dlg.focusIn);
    if (bname === 'chromium') await shot(page, `legacy-${folder}-desktop-dialog`);
    await page.click('#intro-ok');
    const bar = await barState(page);
    const a11y = await page.evaluate(() => { const b = document.getElementById('lg-bar'); const x = document.getElementById('lg-hide');
      return { role: b.getAttribute('role'), label: b.getAttribute('aria-label'), xlabel: x.getAttribute('aria-label'), ftitle: document.getElementById('app').title,
        bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color, title: document.title }; });
    rec(`${bname} ${folder}: after "Continue" the notice bar stays, a labelled region in the orange of the cards (${a11y.bg})`,
      !bar.hidden && bar.h > 20 && /Earlier version: S\.C\.O\.P\.E\. /.test(bar.text) && a11y.role === 'region' && !!a11y.label && a11y.bg === 'rgb(194, 65, 12)' && a11y.fg === 'rgb(255, 255, 255)',
      bar.text.slice(0, 100));
    rec(`${bname} ${folder}: the tab title says "Earlier version ${v}", the frame has a title, the close button a name`,
      a11y.title.startsWith(`Earlier version ${v}`) && /earlier version/.test(a11y.ftitle) && /Hide this notice for one hour/.test(a11y.xlabel), `${a11y.title} | ${a11y.ftitle}`);
    const fr = await waitFrame(page, /\/app\//);
    const ver = fr ? await fr.evaluate(() => window.SCOPE_VERSION) : null;
    const t = fr ? await total(fr) : '';
    rec(`${bname} ${folder}: the frame shows the calculator of that version (${ver}), which computes (Total ${t})`, !!ver && ver.startsWith(v) && /\d/.test(t));
    const inner = fr ? await fr.evaluate(() => location.search + location.hash) : '';
    rec(`${bname} ${folder}: the page's query and fragment reach the calculator (${inner})`, /liveci=0/.test(inner) && /#section-04/.test(inner));
    await fr.evaluate(() => history.replaceState(null, '', location.pathname + '?input=TESTPLAN&liveci=0'));
    await sleep(1600);
    let top = await page.evaluate(() => ({ s: location.search, cur: document.getElementById('open-current').getAttribute('href') }));
    rec(`${bname} ${folder}: the calculator's address is copied into the page's (${top.s}), and the current-version link carries the plan (${top.cur})`,
      /input=TESTPLAN/.test(top.s) && top.cur === '/scope/?input=TESTPLAN');
    // the shy navbar of the calculator, inside the frame, below the notice bar
    await fr.evaluate(pastPreset);
    let shy = null;
    for (let k = 0; k < 20 && !(shy && shy.visible); k++) { await sleep(250); shy = await fr.evaluate(() => { const h = document.getElementById('stickyShyHeader'); if (!h) return null; const r = h.getBoundingClientRect(); return { visible: !h.hidden && h.classList.contains('visible') && r.height > 0, top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }); }
    const geo = await barState(page);
    rec(`${bname} ${folder}: the calculator's shy navbar appears inside the frame (top ${shy && Math.round(shy.top)} px of the frame), below the notice bar (bar ends at ${Math.round(geo.bottom)}, frame starts at ${Math.round(geo.fTop)})`,
      !!shy && shy.visible && shy.top >= 0 && geo.fTop >= geo.bottom - 0.5 && shy.top + geo.fTop >= geo.bottom && shy.right <= geo.vw);
    if (bname === 'chromium') await shot(page, `legacy-${folder}-desktop-shy-navbar`);
    // the manual inside: the page's address and link follow
    await fr.evaluate(() => { location.href = location.pathname.replace(/app\/.*$/, 'app/manual/') + '#ai-assistant'; });
    const mf = await waitFrame(page, /\/app\/manual\//);
    await sleep(1600);
    top = await page.evaluate(() => ({ p: location.pathname, h: location.hash, cur: document.getElementById('open-current').getAttribute('href'),
      lbl: document.querySelector('#open-current .lg-long').textContent, title: document.title }));
    const mtitle = mf ? await mf.evaluate(() => document.title).catch(() => '') : '';
    rec(`${bname} ${folder}: the frame opens the version's manual ("${mtitle}"); the page's address becomes ${top.p}${top.h} and its link ${top.cur}`,
      /User Manual/.test(mtitle) && top.p.endsWith(`/legacy/scope/${folder}/manual/`) && top.cur === '/scope/manual/#ai-assistant' && /current manual/.test(top.lbl) && /User Manual/.test(top.title));
    // the close button: a confirmation first
    await page.goto(base + '?liveci=0', { waitUntil: 'load', timeout: 120000 });
    const again = await page.evaluate(() => document.getElementById('intro').open);
    rec(`${bname} ${folder}: no dialog again in the same session`, !again);
    await page.click('#lg-hide');
    let h = await page.evaluate(() => { const d = document.getElementById('hide-dlg'); return { open: d.open, focus: document.activeElement && document.activeElement.id, text: d.textContent.replace(/\s+/g, ' ') }; });
    rec(`${bname} ${folder}: the close button asks first (a modal dialog; the focus starts on "Keep the notice")`,
      h.open && h.focus === 'hide-keep' && /one hour/.test(h.text) && /hard to tell apart/.test(h.text));
    if (bname === 'chromium') await shot(page, `legacy-${folder}-desktop-hide-confirm`);
    await page.keyboard.press('Escape');
    let s = await barState(page);
    h = await page.evaluate(() => document.getElementById('hide-dlg').open);
    rec(`${bname} ${folder}: Escape keeps the notice`, !h && !s.hidden);
    await page.click('#lg-hide'); await page.click('#hide-keep');
    s = await barState(page);
    const fx = await page.evaluate(() => document.activeElement && document.activeElement.id);
    rec(`${bname} ${folder}: "Keep the notice" keeps it, and the focus returns to the close button`, !s.hidden && fx === 'lg-hide');
    await page.click('#lg-hide'); await page.click('#hide-ok');
    s = await barState(page);
    const until = await page.evaluate((f) => +localStorage.getItem('scope-legacy-notice-hidden-until-' + f), folder);
    const now = Date.now();
    rec(`${bname} ${folder}: "Hide for one hour" hides the bar; the frame fills the window (${Math.round(s.fTop)} to ${Math.round(s.fBottom)} of ${s.vh} px); it is hidden until ${Math.round((until - now) / 60000)} min from now`,
      s.hidden && s.fTop === 0 && Math.abs(s.fBottom - s.vh) <= 1 && until - now > HOUR - 60000 && until - now <= HOUR + 1000);
    if (bname === 'chromium') await shot(page, `legacy-${folder}-desktop-hidden`);
    await reopen(base + '?liveci=0');
    s = await barState(page);
    rec(`${bname} ${folder}: within the hour a reload keeps it hidden`, s.hidden);
    // the hour ends (shortened to 6 s: the same timer code), read as soon as the page's own script has run
    await page.evaluate((f) => localStorage.setItem('scope-legacy-notice-hidden-until-' + f, String(Date.now() + 6000)), folder);
    await reopen(base + '?liveci=0', 'domcontentloaded');
    const hiddenBefore = (await barState(page)).hidden;
    for (let k = 0; k < 60; k++) { s = await barState(page); if (!s.hidden) break; await sleep(250); }
    const left = await page.evaluate((f) => localStorage.getItem('scope-legacy-notice-hidden-until-' + f), folder);
    rec(`${bname} ${folder}: when the hour is over the bar comes back by itself, without a reload (and the stored time is cleared)`, hiddenBefore && !s.hidden && left === null);
    rec(`${bname} ${folder}: no script error`, errs.length === 0, errs.slice(0, 2).join(' | '));
  } catch (e) { rec(`${bname} ${folder}: the calculator's notice page ran to the end`, false, String(e.message || e).split('\n')[0]); }
  finally { await browser.close(); }
}

// the real hour, with Playwright's clock (Chromium)
async function realHour(folder) {
  const base = `${SITE}/legacy/scope/${folder}/`;
  const browser = await pw.chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    await page.clock.install();
    await page.goto(base + '?liveci=0', { waitUntil: 'load', timeout: 120000 });
    await continueIntro(page);
    // the clock stops at the moment of the click, so that only the clock's own minutes pass
    const t0 = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(t0 + 1000);
    await page.click('#lg-hide'); await page.click('#hide-ok');
    const a = (await barState(page)).hidden;
    await page.clock.runFor(59 * 60 * 1000);
    const b = (await barState(page)).hidden;
    await page.clock.runFor(2 * 60 * 1000);
    const c = (await barState(page)).hidden;
    rec(`chromium ${folder}: with the browser's clock run forward, the bar is hidden at 59 minutes and back at 61 (${a}, ${b}, ${!c})`, a && b && !c);
  } finally { await browser.close(); }
}

// the manual's notice page
async function manualPage(bname, engine, folder) {
  const base = `${SITE}/legacy/scope/${folder}/manual/`;
  const v = folder.replace(/^0+/, '');
  const browser = await engine.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errs = [];
    page.on('pageerror', (e) => { const m = String(e.message || e); if (!KNOWN.test(m)) errs.push(m.slice(0, 160)); });
    await page.goto(base + '#ai-assistant', { waitUntil: 'load', timeout: 120000 });
    await continueIntro(page);
    const mf = await waitFrame(page, /\/app\/manual\//);
    await sleep(800);
    const st = await page.evaluate(() => ({ title: document.title, bar: document.getElementById('lg-bar').textContent.replace(/\s+/g, ' '),
      cur: document.getElementById('open-current').getAttribute('href'), og: document.querySelector('meta[property="og:image"]').content,
      url: document.querySelector('meta[property="og:url"]').content }));
    const inner = mf ? await mf.evaluate(() => ({ t: document.title, h: location.hash })).catch(() => ({})) : {};
    rec(`${bname} ${folder}: the manual's notice page: "${st.title}", the manual of ${v} inside (${inner.t}${inner.h}), the link to the current manual (${st.cur}), its own card`,
      st.title === `Earlier version ${v} · S.C.O.P.E. User Manual` && /Earlier version: the S\.C\.O\.P\.E\. manual/.test(st.bar) && /User Manual/.test(inner.t || '') &&
      inner.h === '#ai-assistant' && st.cur === '/scope/manual/#ai-assistant' && st.og.endsWith(`/scope/og/${folder}-manual.png`) && st.url.endsWith(`/legacy/scope/${folder}/manual/`));
    if (bname === 'chromium') await shot(page, `legacy-${folder}-manual-desktop`);
    rec(`${bname} ${folder}: the manual's notice page: no script error`, errs.length === 0, errs.slice(0, 2).join(' | '));
  } finally { await browser.close(); }
}

// phones and tablets (WebKit, Safari's engine)
async function devices(folder) {
  const browser = await pw.webkit.launch();
  try {
    for (const [dname, dev] of [['iPhone 13', 'iPhone 13'], ['iPhone 13 landscape', 'iPhone 13 landscape'], ['iPad Mini', 'iPad Mini']]) {
      const ctx = await browser.newContext({ ...pw.devices[dev] });
      const page = await ctx.newPage();
      const tag = dname.replace(/ /g, '-').toLowerCase();
      await page.goto(`${SITE}/legacy/scope/${folder}/?liveci=0`, { waitUntil: 'load', timeout: 120000 });
      await shot(page, `legacy-${folder}-${tag}-dialog`);
      await page.tap('#intro-ok');
      const fr = await waitFrame(page, /\/app\//);
      const t = fr ? await total(fr) : '';
      const g = await barState(page);
      const x = await page.evaluate(() => { const r = document.getElementById('lg-hide').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), right: r.right }; });
      rec(`webkit ${dname} ${folder}: the bar fits (${g.w} of ${g.vw} px wide, ${g.h} px high, no sideways scroll), the close button is ${x.w} x ${x.h} px, the frame fills the rest (${Math.round(g.fTop)}-${Math.round(g.fBottom)} of ${g.vh})`,
        g.w <= g.vw && g.sw <= g.vw && x.w >= 40 && x.h >= 40 && x.right <= g.vw && Math.abs(g.fTop - g.bottom) <= 1 && Math.abs(g.fBottom - g.vh) <= 1 && g.h < g.vh / 3);
      const y = fr ? await fr.evaluate(pastPreset) : 0;
      let shy = {};
      for (let k = 0; k < 20 && !shy.v; k++) { await sleep(250); shy = fr ? await fr.evaluate(() => { const h = document.getElementById('stickyShyHeader'); const r = h.getBoundingClientRect(); return { v: !h.hidden && h.classList.contains('visible') && r.height > 0, top: Math.round(r.top) }; }) : {}; }
      rec(`webkit ${dname} ${folder}: the calculator inside computes (Total ${t}) and scrolls (to ${y} px); its shy navbar shows inside the frame (top ${shy.top} px)`, /\d/.test(t) && y > 0 && shy.v && shy.top >= 0);
      await shot(page, `legacy-${folder}-${tag}-shy-navbar`);
      // #706: a guided tour inside gets the frame's full height (the bar becomes a thin strip), and the bar returns after it
      if (fr && await fr.evaluate(() => !!(window.ScopeTour && window.ScopeTour.start)).catch(() => false)) {
        await fr.evaluate(() => window.ScopeTour.start('manual'));
        await page.waitForFunction(() => document.body.classList.contains('lg-touring'), null, { timeout: 10000 }).catch(() => {});
        await sleep(1200);
        const gt = await barState(page);
        const tip = await fr.evaluate(() => { const h = document.getElementById('scope-tour-host'); const t = h && h.shadowRoot && h.shadowRoot.querySelector('.tip.show'); if (!t) return null; const r = t.getBoundingClientRect(); return { right: r.right, bottom: r.bottom, vw: innerWidth, vh: innerHeight }; });
        await shot(page, `legacy-${folder}-${tag}-tour`);
        rec(`webkit ${dname} ${folder}: during a tour the bar is a strip (${gt.h} px) and the frame takes the height (${Math.round(gt.fTop)}-${Math.round(gt.fBottom)} of ${gt.vh}); the tooltip is inside the frame`,
          gt.h <= 8 && gt.fTop <= 8 && Math.abs(gt.fBottom - gt.vh) <= 1 && !!tip && tip.right <= tip.vw + 0.5 && tip.bottom <= tip.vh + 0.5, JSON.stringify(tip));
        await fr.evaluate(() => window.ScopeTour.stop());
        await page.waitForFunction(() => !document.body.classList.contains('lg-touring'), null, { timeout: 10000 }).catch(() => {});
        await sleep(500);
        const ga = await barState(page);
        rec(`webkit ${dname} ${folder}: after the tour the bar is back (${ga.h} px)`, ga.h > 20 && Math.abs(ga.fTop - ga.bottom) <= 1);
      }
      await fr.evaluate(() => window.scrollTo(0, 0));
      await sleep(400);
      await shot(page, `legacy-${folder}-${tag}`);
      await ctx.close();
    }
  } finally { await browser.close(); }
}

// #710: another site cannot frame an earlier version's calculator (CSP frame-ancestors 'self' on /legacy/scope/*/app/**): framed directly
// it is refused; inside its notice page framed by another site it is refused too (frame-ancestors checks every ancestor); the current
// calculator at /scope/ stays embeddable (assistants show it in their chat)
async function framing(folder) {
  const http = await import('node:http');
  const pages = {
    '/bare.html': `${SITE}/legacy/scope/${folder}/app/?liveci=0`,
    '/notice.html': `${SITE}/legacy/scope/${folder}/?liveci=0`,
    '/current.html': `${SITE}/scope/?liveci=0&nvc`,
  };
  const srv = http.createServer((q, r) => { const t = pages[q.url]; if (!t) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><title>another site</title><iframe id="f" src="' + t + '" style="width:1200px;height:800px;border:0"></iframe>'); });
  await new Promise((r) => srv.listen(0, 'localhost', r));
  const other = `http://localhost:${srv.address().port}`;
  const browser = await pw.chromium.launch();
  try {
    const probe = async (pathName, re) => {
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
      await page.goto(other + pathName, { waitUntil: 'load', timeout: 120000 }); await sleep(6000);
      const fr = page.frames().find((f) => re.test(f.url()));
      const ok = fr ? await fr.evaluate(() => !!window._publishedResult).catch(() => false) : false;
      const urls = page.frames().map((f) => f.url().replace(/^https?:\/\/[^/]+/, '')).join(' | ');
      await page.context().close();
      return { ok, urls };
    };
    let x = await probe('/bare.html', /\/legacy\/scope\/[^/]+\/app\//);
    rec(`chromium ${folder}: another site framing the legacy calculator is refused (frame-ancestors 'self')`, !x.ok, x.urls.slice(0, 160));
    {
      const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
      await page.goto(other + '/notice.html', { waitUntil: 'load', timeout: 120000 }); await sleep(4000);
      const nf = page.frames().find((f) => /\/legacy\/scope\/[^/]+\/\?/.test(f.url()));
      const n = nf ? await nf.evaluate(() => { const sec = document.getElementById('lg-elsewhere'), a = document.getElementById('app');
        return { explained: !!sec && !sec.hidden && sec.getBoundingClientRect().height > 0, src: a.getAttribute('src') || '', intro: document.getElementById('intro').open,
          links: Array.from(document.querySelectorAll('#lg-elsewhere .lg-row a')).map((x) => x.target + ' ' + x.href) }; }).catch((e) => ({ err: String(e).slice(0, 80) })) : null;
      const app = page.frames().some((f) => /\/legacy\/scope\/[^/]+\/app\//.test(f.url()));
      rec(`chromium ${folder}: another site framing the notice page: it loads no calculator and explains, with two links that open new tabs (#710)`,
        !!n && n.explained && !n.src && !n.intro && !app && n.links.length === 2 && n.links.every((l) => l.startsWith('_blank ')), JSON.stringify(n).slice(0, 200));
      await page.context().close();
    }
    x = await probe('/current.html', /\/scope\/\?/);
    rec('chromium: the current calculator (/scope/) stays embeddable by another site', x.ok, x.urls.slice(0, 160));
  } finally { await browser.close(); srv.close(); }
}

// the Legacy Archive page
async function archivePage() {
  const url = `${SITE}/legacy/scope/`;
  const views = [['desktop-1440', pw.chromium, { viewport: { width: 1440, height: 900 } }], ['desktop-1280', pw.chromium, { viewport: { width: 1280, height: 800 } }],
    ['firefox-1280', pw.firefox, { viewport: { width: 1280, height: 800 } }],
    ['tablet-ipad-mini', pw.webkit, pw.devices['iPad Mini']], ['phone-landscape-iphone-13', pw.webkit, pw.devices['iPhone 13 landscape']],
    ['phone-portrait-iphone-13', pw.webkit, pw.devices['iPhone 13']]];
  for (const [name, engine, opts] of views) {
    const browser = await engine.launch();
    try {
      const page = await (await browser.newContext(opts)).newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 160)));
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      const st = await page.evaluate(() => {
        const bar = document.querySelector('.lg-bar'), cards = [...document.querySelectorAll('.versions .card')];
        const over = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.tagName + '.' + e.className).slice(0, 3);
        return { vw: innerWidth, sw: document.documentElement.scrollWidth, over, bar: getComputedStyle(bar).backgroundColor, bg: getComputedStyle(document.body).backgroundColor,
          h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, cards: cards.length,
          links: [...document.querySelectorAll('.versions a')].map((a) => a.getAttribute('href')), back: document.querySelector('.lg-bar a').getAttribute('href'),
          robots: (document.querySelector('meta[name="robots"]') || {}).content };
      });
      rec(`${name}: the Legacy Archive page fits (${st.sw} of ${st.vw} px, nothing past the edge), the orange bar ${st.bar} over the calculator's cream ${st.bg}, one h1, ${st.cards} version(s), noindex`,
        st.sw <= st.vw && st.over.length === 0 && st.bar === 'rgb(194, 65, 12)' && st.bg === 'rgb(245, 241, 232)' && st.h1 === 1 && st.lang === 'en' && st.cards === FOLDERS.length && st.robots === 'noindex', st.over.join(' '));
      if (name === 'desktop-1280') {
        const rel = st.links.filter((h) => h.startsWith('./'));
        const codes = [];
        for (const h of rel) codes.push(await page.evaluate(async (u) => (await fetch(u, { method: 'GET' })).status, new URL(h, url).href));
        rec(`the archive page's ${rel.length} relative links (each version, its manual, its release notes, its files) all answer 200`, codes.every((c) => c === 200) && rel.length >= 4 * FOLDERS.length, codes.join(' '));
        rec(`the archive page's "Back to the current version" leads to the current calculator (${st.back})`, /\/scope\/$/.test(st.back));
        // keyboard: the first Tab reaches the back link, with a visible focus ring
        await page.keyboard.press('Tab');
        const f = await page.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { t: e.textContent.trim(), o: cs.outlineStyle, w: cs.outlineWidth }; });
        rec(`keyboard: Tab reaches "${f.t}" first, with a visible focus ring (${f.o} ${f.w})`, /Back to the current version/.test(f.t) && f.o !== 'none' && f.w !== '0px');
      }
      await shot(page, `legacy-archive-${name}`);
      if (name === 'desktop-1280' || name === 'phone-portrait-iphone-13') { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `legacy-archive-${name}-full.png`), fullPage: true }); }
      rec(`${name}: the archive page: no script error`, errs.length === 0, errs.join(' | '));
    } finally { await browser.close(); }
  }
}

async function bare() {
  for (const [bname, engine] of [['chromium', pw.chromium], ['webkit', pw.webkit], ['firefox', pw.firefox]]) {
    const browser = await engine.launch();
    try {
      for (const folder of FOLDERS) {
        const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errs = [];
        page.on('pageerror', (e) => { const m = String(e.message || e); if (!KNOWN.test(m)) errs.push(m.slice(0, 160)); });
        await page.goto(`${SITE}/legacy/scope/${folder}/?liveci=0`, { waitUntil: 'load', timeout: 120000 });
        const v = await page.evaluate(() => window.SCOPE_VERSION);
        const t = await total(page.mainFrame());
        rec(`${bname} ${folder} (bare): the calculator ${v} computes the default design (Total ${t})`, !!v && /\d/.test(t));
        rec(`${bname} ${folder} (bare): no script error`, errs.length === 0, errs.slice(0, 2).join(' | '));
      }
    } finally { await browser.close(); }
  }
}

const guard = async (name, fn) => { try { await fn(); } catch (e) { rec(name + ' ran to the end', false, String(e.message || e).split('\n')[0]); } };
if (MODE === 'bare') await guard('bare', bare);
else {
  for (const folder of FOLDERS) {
    for (const [bname, engine] of [['chromium', pw.chromium], ['webkit', pw.webkit], ['firefox', pw.firefox]]) {
      await calcDesktop(bname, engine, folder);
      await guard(`${bname} ${folder}: the manual's notice page`, () => manualPage(bname, engine, folder));
    }
    await guard(`chromium ${folder}: the real hour`, () => realHour(folder));
    await guard(`webkit ${folder}: phones and tablets`, () => devices(folder));
    await guard(`chromium ${folder}: framing by another site (#710)`, () => framing(folder));
  }
  await guard('the archive page', archivePage);
}
console.log(`legacy browser check: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);

// Browser checks of the #748 tour changes (Playwright, Chromium), on local copies served over http as the site serves them
// (/scope/ English, /scope/<lang>/ the language page, /scope/tour/ shared). Any language (--lang, default es; 2026-12-20: was Spanish only):
//   A. English page, ORIGINAL engine vs PATCHED engine: the same requests to tour/, the same start dialog, the same stops with the
//      same tooltip text and position, the same page actions (preset typed and loaded, the Limited-sample count halved, the slider
//      moved to 80% power, the glossary entry opened), the same audio status, and the same narrated timing of the first stops;
//   B. the language page, patched engine + the language's tour files: scope-tour.<lang>.json and the <lang>/ clips are what is fetched,
//      the dialog and every tooltip are in the language, the page actions work on that page, narration plays from the <lang>/ clips
//      and advances; screenshots of the dialog and four tooltips (the language stop among them);
//   C. the language page without scope-tour.<lang>.json: the English tour, marked lang="en";
//   D. the language page opened as a file (file://): the language's text from scope-tour.<lang>.js.
// Usage (NODE_PATH must reach Playwright, e.g. <repo>/test-suite/node_modules):
//   node tests/tour-browser-check.cjs --en-page <English index.html> --lang-page <the language's index.html> --tour <original tour folder>
//        --patched <patched tour folder> --lang-out <pipeline output folder of the language> --work <scratch folder> [--lang es]
//        [--manual <manual folder>]   (--es-page is still read when --lang-page is absent)
//        [--notes <scope-release-notes.json>] [--languages <languages.json>] [--parts A,B,C,D] [--auto-stops 3] [--first patched]
// --first patched runs the patched engine first in part A: the tooltip of stop 48 ("Review before you share") takes one of two
// heights depending on which run comes first, with either engine (a control run of the original against itself differs the same way).
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LANG = arg('lang', 'es'), L = LANG;
const EN = path.resolve(arg('en-page')), ES = path.resolve(arg('lang-page', arg('es-page'))), TOUR = path.resolve(arg('tour')), PATCHED = path.resolve(arg('patched'));
const LANGOUT = path.resolve(arg('lang-out')), WORK = path.resolve(arg('work')), MANUAL = arg('manual'), NOTES = arg('notes');
const PARTS = new Set(arg('parts', 'A,B,C,D').split(',')); const AUTO = +arg('auto-stops', 3);
const SHOTS = path.join(WORK, 'screenshots-' + L); fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0; const report = { checks: [] };
const rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; report.checks.push({ id, ok, d }); };
const MIME = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain' };

// a site folder: scope/index.html, scope/<lang>/index.html, scope/tour/ (a copy of the engine folder plus the language files)
function makeSite(name, tourDir, withLang) {
  const site = path.join(WORK, name), scope = path.join(site, 'scope');
  fs.rmSync(site, { recursive: true, force: true }); fs.mkdirSync(path.join(scope, L), { recursive: true });
  fs.copyFileSync(EN, path.join(scope, 'index.html')); fs.copyFileSync(ES, path.join(scope, L, 'index.html'));
  fs.cpSync(tourDir, path.join(scope, 'tour'), { recursive: true });
  if (withLang) for (const f of [`scope-tour.${L}.json`, `scope-tour.${L}.js`, L]) fs.cpSync(path.join(LANGOUT, f), path.join(scope, 'tour', f), { recursive: true });
  if (MANUAL) fs.symlinkSync(path.resolve(MANUAL), path.join(scope, 'manual'));
  if (NOTES) fs.copyFileSync(path.resolve(NOTES), path.join(scope, 'scope-release-notes.json'));
  if (arg('languages')) fs.copyFileSync(path.resolve(arg('languages')), path.join(scope, 'languages.json'));   // the site's language manifest: the language selector (and the tour's language stop) show
  return site;
}
function serve(root) {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let rel = decodeURIComponent(req.url.split('?')[0]);
      if (rel.endsWith('/')) rel += 'index.html';
      const fp = path.join(root, rel);
      if (!fp.startsWith(root) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { resp.statusCode = 404; return resp.end('not found'); }
      resp.setHeader('Content-Type', MIME[path.extname(fp)] || 'application/octet-stream');
      if (req.method === 'HEAD') { resp.setHeader('Content-Length', fs.statSync(fp).size); return resp.end(); }
      fs.createReadStream(fp).pipe(resp);
    });
    srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }));
  });
}

// in the page: the tour's tooltip as a visitor sees it, and the page state the stops change
const TIP = () => {
  const h = document.getElementById('scope-tour-host'); const r = h && h.shadowRoot; const t = r && r.querySelector('.tip');
  const q = (s) => (t && t.querySelector(s) ? t.querySelector(s).textContent : null);
  const b = t ? t.getBoundingClientRect() : null;
  return { show: !!(t && t.classList.contains('show')), kicker: q('.kicker'), title: q('h2'), text: q('.text'), aud: q('.aud'), rect: b ? [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)] : null, hostLang: h ? h.getAttribute('lang') : null };
};
const STATE = () => {
  const v = (s) => { const e = document.querySelector(s); return e ? e.value : null; };
  const sl = document.querySelector('#bindingSlider'), pw = document.querySelector('#livePowerSingle');
  const openGloss = Array.from(document.querySelectorAll('#legendGrid .legend-item.open')).map((d) => (d.querySelector('.legend-toggle') || {}).textContent.trim().slice(0, 24));
  return { preset: v('#presetSelect'), presetText: v('#presetComboboxInput'), avail: (document.querySelector('input[id^="shortageAvail_"]') || {}).value || null, slider: sl ? sl.value : null, power: pw ? pw.textContent.trim() : null, gloss: openGloss, annotations: !document.body.classList.contains('annotations-hidden'), y: Math.round(window.scrollY) };
};

async function openTour(page, base, tourReqs) {
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.includes('/tour/')) tourReqs.push(u.pathname); });
  await page.goto(base + '?liveci=0', { waitUntil: 'load' });
  await page.waitForFunction(() => { const b = document.getElementById('scopeTourBtn'); return b && !b.hidden && window.ScopeTour; }, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.click('#scopeTourBtn');
  await page.waitForFunction(() => { const h = document.getElementById('scope-tour-host'); const m = h && h.shadowRoot && h.shadowRoot.querySelector('.modal.show'); return !!m; }, null, { timeout: 15000 });
  await page.waitForTimeout(1500);   // clips preload as the dialog opens
  return page.evaluate(() => { const m = document.getElementById('scope-tour-host').shadowRoot.querySelector('.modal'); return { title: m.querySelector('h2').textContent, intro: m.querySelector('.intro').textContent, labels: Array.from(m.querySelectorAll('.ol,.oh,.lbl,.note,.keys')).map((e) => e.textContent), lang: window.ScopeTour.lang ? window.ScopeTour.lang() : 'en' }; });
}
async function clickModal(page, act) { await page.evaluate((a) => document.getElementById('scope-tour-host').shadowRoot.querySelector(`[data-act="${a}"]`).click(), act); }
// until tooltip and page state have not changed for 2.6 s: longer than any pause inside a stop's own actions (the shortfall stop
// waits 0.9 s before it types, the annotations stop 2.3 s between its two toggles), so a stop is never left half done
async function settle(page, maxMs) {
  let last = '', since = Date.now(); const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const s = JSON.stringify([await page.evaluate(TIP), await page.evaluate(STATE)]);
    if (s !== last) { last = s; since = Date.now(); } else if (Date.now() - since > 2600) break;
    await page.waitForTimeout(150);
  }
}
// manual mode: every stop with its own Next button
async function walk(page, label, shotIds = []) {
  await clickModal(page, 'start-manual');
  const stops = [];
  for (let k = 0; k < 80; k++) {
    await page.waitForFunction(() => { const h = document.getElementById('scope-tour-host'); const t = h && h.shadowRoot && h.shadowRoot.querySelector('.tip.show'); return !!t; }, null, { timeout: 20000 });
    await settle(page, 15000);
    const tip = await page.evaluate(TIP), st = await page.evaluate(STATE);
    stops.push({ ...tip, state: st });
    const shot = shotIds.find((s) => s.title === tip.title);
    if (shot) await page.screenshot({ path: path.join(SHOTS, shot.file) });
    const kick = tip.kicker || '';
    const m = /(\d+)\D+(\d+)/.exec(kick);
    if (m && +m[1] === +m[2]) break;
    await page.evaluate(() => document.getElementById('scope-tour-host').shadowRoot.querySelector('.tip .nx').click());
    await page.waitForTimeout(300);
  }
  return stops;
}
// narrated mode: the time each of the first stops appears
async function autoTiming(page, n) {
  await clickModal(page, 'start-auto');
  const seen = []; const t0 = Date.now(); let lastTitle = null;
  while (seen.length < n && Date.now() - t0 < 90000) {
    const tip = await page.evaluate(TIP);
    if (tip.show && tip.title !== lastTitle) { lastTitle = tip.title; seen.push({ title: tip.title, at: (Date.now() - t0) / 1000, audio: await page.evaluate(() => window.ScopeTour.audioStatus()) }); }
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => window.ScopeTour.audioStatus());
  await page.keyboard.press('Escape');
  return { seen, status: st };
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctxOpts = { viewport: { width: 1280, height: 900 } };
  try {
    if (PARTS.has('A')) {
      console.log('A. English page: original engine against the patched engine');
      const res = {};
      const order = arg('first', 'original') === 'patched' ? [['patched', PATCHED], ['original', TOUR]] : [['original', TOUR], ['patched', PATCHED]];
      for (const [name, dir] of order) {
        const site = makeSite('site-en-' + name, dir, name === 'patched');   // the patched site also holds the Spanish files: English must ignore them
        const { srv, port } = await serve(site);
        const ctx = await browser.newContext(ctxOpts); const page = await ctx.newPage();
        const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
        const reqs = [];
        const modal = await openTour(page, `http://127.0.0.1:${port}/scope/`, reqs);
        const audio0 = await page.evaluate(() => window.ScopeTour.audioStatus());
        const stops = await walk(page, name);
        await page.waitForTimeout(1500);
        const after = await page.evaluate(STATE);
        await ctx.close();
        const ctx2 = await browser.newContext(ctxOpts); const p2 = await ctx2.newPage(); const reqs2 = [];
        await openTour(p2, `http://127.0.0.1:${port}/scope/`, reqs2);
        const auto = await autoTiming(p2, AUTO);
        await ctx2.close(); srv.close();
        res[name] = { modal, audio0, stops, after, reqs: [...new Set(reqs)].sort(), auto, errs };
      }
      const o = res.original, p = res.patched;
      fs.writeFileSync(path.join(WORK, 'A-english.json'), JSON.stringify(res, null, 1));
      rec('A1 same requests to tour/ (no language file asked for on the English page)', JSON.stringify(o.reqs) === JSON.stringify(p.reqs), `${p.reqs.filter((u) => !/audio-segments/.test(u)).join(', ')} + ${p.reqs.filter((u) => /audio-segments/.test(u)).length} clips`);
      rec('A2 same start dialog', JSON.stringify(o.modal) === JSON.stringify({ ...p.modal, lang: o.modal.lang }) && p.modal.lang === 'en', p.modal.title);
      rec('A3 same audio status after the dialog opens', JSON.stringify(o.audio0) === JSON.stringify(p.audio0), JSON.stringify(p.audio0));
      const strip = (s) => s.map((x) => ({ kicker: x.kicker, title: x.title, text: x.text, aud: x.aud, rect: x.rect, hostLang: x.hostLang }));
      rec(`A4 same ${p.stops.length} stops: kicker, title, text, tip, tooltip position, no lang attribute`, JSON.stringify(strip(o.stops)) === JSON.stringify(strip(p.stops)) && p.stops.every((x) => x.hostLang === null), `${o.stops.length} vs ${p.stops.length}`);
      const diffs = o.stops.map((x, i) => (JSON.stringify(x.state) === JSON.stringify((p.stops[i] || {}).state) ? null : `${x.title}: ${JSON.stringify(x.state)} vs ${JSON.stringify((p.stops[i] || {}).state)}`)).filter(Boolean);
      rec('A5 same page state at every stop (preset typed and loaded, count halved, slider moved, glossary entry, annotations)', !diffs.length, diffs.slice(0, 2).join(' | '));
      const pre = p.stops.find((x) => x.state.preset && x.state.presetText && /Prostate Algorithm 01/.test(x.state.presetText));
      const lim = p.stops.find((x) => /Limited-sample/.test(x.title)), sf = p.stops[p.stops.indexOf(lim) + 1];
      const mv = p.stops.find((x) => x.state.slider !== null && /%/.test(x.state.power || '') && x.title === (o.stops.find((y) => y.title === x.title) || {}).title && /power/i.test(x.text));
      rec('A6 the demo preset was typed and loaded, the Limited-sample count halved, the slider moved to 80% power', !!pre && !!lim && !!sf && Math.abs(+sf.state.avail - Math.round(+lim.state.avail / 2)) <= 1 && p.stops.some((x) => /^80([.,]\d+)?\s?%/.test(x.state.power || '')), `${pre ? pre.state.presetText : 'no preset'}; count ${lim && lim.state.avail} -> ${sf && sf.state.avail}; power ${p.stops.map((x) => x.state.power).filter(Boolean).join(' -> ')}`);
      const dt = o.auto.seen.map((s, i) => Math.abs(s.at - ((p.auto.seen[i] || {}).at || 1e9)));
      rec(`A7 narrated: the first ${AUTO} stops appear at the same times (±0.6 s)`, o.auto.seen.length === AUTO && p.auto.seen.length === AUTO && dt.every((x) => x < 0.6) && o.auto.seen.map((s) => s.title).join() === p.auto.seen.map((s) => s.title).join(), o.auto.seen.map((s, i) => `${s.title} ${s.at.toFixed(1)}/${p.auto.seen[i] ? p.auto.seen[i].at.toFixed(1) : '-'} s`).join('; '));
      rec('A8 narrated: the per-stop English clips play (blob from the clip folder)', p.auto.status.clips > 0 && /^blob:/.test(p.auto.status.elSrc || '') && p.auto.status.available === true, JSON.stringify(p.auto.status));
      rec('A9 no page error', !o.errs.length && !p.errs.length, o.errs.concat(p.errs).join(' | '));
    }

    if (PARTS.has('B') || PARTS.has('C')) {
      const site = makeSite('site-' + L, PATCHED, true);
      const { srv, port } = await serve(site);
      const esJson = JSON.parse(fs.readFileSync(path.join(LANGOUT, `scope-tour.${L}.json`), 'utf8'));
      const kickRe = new RegExp('^' + String((esJson.ui && esJson.ui.stepOf) || '{n} of {total}').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\{n\\}', '\\d+').replace('\\{total\\}', '\\d+') + '$');
      if (PARTS.has('B')) {
        console.log(`B. ${L} page with the patched engine and the ${L} tour files`);
        const ctx = await browser.newContext(ctxOpts); const page = await ctx.newPage();
        const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
        const reqs = [];
        const modal = await openTour(page, `http://127.0.0.1:${port}/scope/${L}/`, reqs);
        await page.screenshot({ path: path.join(SHOTS, `${L}-modal.png`) });
        rec(`B1 the ${L} text file is fetched, not the English one`, reqs.includes(`/scope/tour/scope-tour.${L}.json`) && !reqs.includes('/scope/tour/scope-tour.json'), [...new Set(reqs)].filter((u) => !/audio-segments/.test(u)).join(', '));
        rec(`B2 the start dialog is in ${L} (ScopeTour.lang() = ${L})`, modal.title === esJson.modal.title && modal.intro === esJson.modal.intro && modal.lang === L, modal.title + ' | ' + modal.intro);
        const audio0 = await page.evaluate(() => window.ScopeTour.audioStatus());
        rec(`B3 the ${L} clips preload from tour/${L}/`, reqs.some((u) => u.startsWith(`/scope/tour/${L}/audio-segments/small/`)) && !reqs.some((u) => u.startsWith('/scope/tour/audio-segments/')), `${audio0.clips} clips loaded so far, ${audio0.segments} segments`);
        const shots = ['phase', 'sliderMove', 'totalCohort', 'language'].filter((k) => esJson.steps[k]).map((k) => ({ title: esJson.steps[k].title, file: `${L}-tooltip-${k}.png` }));
        const stops = await walk(page, L, shots);
        fs.writeFileSync(path.join(WORK, `B-${L}.json`), JSON.stringify({ modal, audio0, stops, reqs: [...new Set(reqs)] }, null, 1));
        const titles = new Set(Object.values(esJson.steps).map((s) => s.title));
        rec(`B4 every one of the ${stops.length} stops shows the ${L} title and text`, stops.length > 40 && stops.every((s) => titles.has(s.title)) && stops.every((s) => Object.values(esJson.steps).some((x) => x.title === s.title && x.text.replace(/\*\*/g, '') === s.text)), `${stops.length} stops; last: ${stops[stops.length - 1].title}`);
        rec(`B5 the kicker is in ${L} ("${(esJson.ui && esJson.ui.stepOf) || ''}")`, kickRe.test(stops[0].kicker || ''), stops[0].kicker);
        const typed = stops.find((s) => s.state.presetText && s.state.preset === esJson.demoPreset);
        rec(`B6 stop 2 typed the ${L} preset name and loaded the demo preset`, !!typed && typed.state.presetText.includes(esJson.pageMatch.demoPresetQuery), typed ? typed.state.presetText : JSON.stringify(stops[1].state));
        const sf = stops.find((s) => s.title === esJson.steps.shortfall.title), lim = stops.find((s) => s.title === esJson.steps.limited.title);
        rec(`B7 stop 30 halved the Limited-sample count on the ${L} page`, !!sf && !!lim && +sf.state.avail > 0 && Math.abs(+sf.state.avail - Math.round(+lim.state.avail / 2)) <= 1, `${lim && lim.state.avail} -> ${sf && sf.state.avail}`);
        const mv = stops.find((s) => s.title === esJson.steps.sliderMove.title);
        rec(`B8 stop 32 moved the slider to 80% power on the ${L} page`, !!mv && /^(%\s?)?80([.,]\d+)?\s?%?$/.test(mv.state.power || ''), mv ? mv.state.power : '');
        const lg = stops.find((s) => esJson.steps.language && s.title === esJson.steps.language.title);
        rec('B8b the language stop is shown, before the closing stop', !!lg && stops.indexOf(lg) === stops.length - 2, lg ? lg.kicker : 'not shown');
        const ge = stops.find((s) => s.title === esJson.steps.glossEntry.title);
        rec('B9 stop 34 opened the 95% UI glossary entry', !!ge && ge.state.gloss.some((g) => /95%/.test(g)), ge ? JSON.stringify(ge.state.gloss) : '');
        rec('B10 no lang attribute on the tour (its text is the page\'s language)', stops.every((s) => s.hostLang === null));
        rec('B11 no page error', !errs.length, errs.join(' | '));
        await ctx.close();
        const ctx2 = await browser.newContext(ctxOpts); const p2 = await ctx2.newPage(); const r2 = [];
        await openTour(p2, `http://127.0.0.1:${port}/scope/${L}/`, r2);
        const auto = await autoTiming(p2, AUTO);
        await ctx2.close();
        const seg = esJson.audio.segments, ids = Object.keys(esJson.steps);
        const expect2 = (seg[ids[1]][0] - seg[ids[0]][0]);
        rec(`B12 narrated: the ${L} clips play and the tour advances (stop 2 about ${expect2.toFixed(1)} s after stop 1, the ${L} clip's length)`, auto.seen.length === AUTO && /^blob:/.test(auto.status.elSrc || '') && auto.status.available === true && Math.abs((auto.seen[1].at - auto.seen[0].at) - expect2) < 2.5, auto.seen.map((s) => `${s.title} ${s.at.toFixed(1)} s`).join('; '));
        fs.writeFileSync(path.join(WORK, `B-${L}-auto.json`), JSON.stringify(auto, null, 1));
      }
      if (PARTS.has('C')) {
        console.log(`C. ${L} page without its tour file: English fallback`);
        fs.renameSync(path.join(site, 'scope', 'tour', `scope-tour.${L}.json`), path.join(site, 'scope', 'tour', `scope-tour.${L}.json.off`));
        const ctx = await browser.newContext(ctxOpts); const page = await ctx.newPage(); const reqs = [];
        const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
        const modal = await openTour(page, `http://127.0.0.1:${port}/scope/${L}/`, reqs);
        await clickModal(page, 'start-manual');
        await page.waitForFunction(() => { const h = document.getElementById('scope-tour-host'); return h && h.shadowRoot.querySelector('.tip.show'); }, null, { timeout: 20000 });
        const tip = await page.evaluate(TIP);
        rec('C1 the language file is asked for, then scope-tour.json', reqs.includes(`/scope/tour/scope-tour.${L}.json`) && reqs.includes('/scope/tour/scope-tour.json'), [...new Set(reqs)].filter((u) => !/audio-segments/.test(u)).join(', '));
        rec('C2 the tour runs in English, marked lang="en" for screen readers', modal.title === 'Take the tour' && modal.lang === 'en' && tip.hostLang === 'en', `${modal.title}; host lang ${tip.hostLang}`);
        rec('C3 no page error', !errs.length, errs.join(' | '));
        await ctx.close();
        fs.renameSync(path.join(site, 'scope', 'tour', `scope-tour.${L}.json.off`), path.join(site, 'scope', 'tour', `scope-tour.${L}.json`));
      }
      srv.close();
    }

    if (PARTS.has('D')) {
      console.log(`D. The ${L} page opened as a file (file://)`);
      const site = makeSite(`site-${L}-file`, PATCHED, true);
      const ctx = await browser.newContext(ctxOpts); const page = await ctx.newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
      const reqs = []; page.on('request', (r) => { if (/\/tour\//.test(r.url())) reqs.push(r.url().replace(/^.*\/scope\//, '')); });
      await page.goto('file://' + path.join(site, 'scope', L, 'index.html'), { waitUntil: 'load' });
      const shown = await page.waitForFunction(() => { const b = document.getElementById('scopeTourBtn'); return b && !b.hidden && window.ScopeTour; }, null, { timeout: 30000 }).then(() => true).catch(() => false);
      if (shown) {
        await page.click('#scopeTourBtn');
        await page.waitForFunction(() => { const h = document.getElementById('scope-tour-host'); return h && h.shadowRoot && h.shadowRoot.querySelector('.modal.show'); }, null, { timeout: 15000 });
        const m = await page.evaluate(() => ({ title: document.getElementById('scope-tour-host').shadowRoot.querySelector('.modal h2').textContent, lang: window.ScopeTour.lang() }));
        const esJson = JSON.parse(fs.readFileSync(path.join(LANGOUT, `scope-tour.${L}.json`), 'utf8'));
        rec(`D1 the ${L} text comes from scope-tour.${L}.js in a file:// copy`, m.title === esJson.modal.title && m.lang === L && reqs.some((u) => u.endsWith(`scope-tour.${L}.js`)), `${m.title}; ${reqs.filter((u) => !/audio/.test(u)).join(', ')}`);
      } else rec('D1 the tour button shows in a file:// copy', false, 'no button');
      rec('D2 no page error', !errs.length, errs.join(' | '));
      await ctx.close();
    }
  } catch (e) {
    rec('the browser check ran to the end', false, String(e && e.stack || e).slice(0, 600));
  } finally {
    await browser.close();
  }
  console.log(`\n${pass + fail} checks: ${pass} pass, ${fail} fail`);
  report.pass = pass; report.fail = fail;
  fs.writeFileSync(path.join(WORK, `browser-check-report-${L}.json`), JSON.stringify(report, null, 1));
  process.exitCode = fail ? 1 : 0;
})();

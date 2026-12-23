// A language with tour text but no narration yet (tour-i18n.mjs writes a text-only scope-tour.<lang>.json): over http, the language
// page's tour must show the language's text, grey out the sound, fetch no audio at all (no English narration under the language's
// text), and advance through its first stops timed and silent.
//   NODE_PATH=<repo>/test-suite/node_modules node tests/text-only-tour-check.cjs <site folder holding scope/> <lang> [<out dir>]
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const [ROOT, LANG, OUT = path.join(ROOT, 'text-only-check')] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.js': 'application/javascript', '.json': 'application/json', '.html': 'text/html; charset=utf-8', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain' };
let pass = 0, fail = 0; const rec = (id, ok, d = '') => { console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const st = fs.statSync(f), range = req.headers.range;
  const h = { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  if (range) { const m = /bytes=(\d+)-(\d*)/.exec(range); const a = +m[1], b = m[2] ? +m[2] : st.size - 1; res.writeHead(206, Object.assign(h, { 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 })); if (req.method === 'HEAD') return res.end(); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
  res.writeHead(200, Object.assign(h, { 'Content-Length': st.size })); if (req.method === 'HEAD') return res.end(); fs.createReadStream(f).pipe(res);
});
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port, base = `http://127.0.0.1:${port}/scope/`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage(); const audioReq = [], tourReq = [], errs = [];
    p.on('request', (r) => { const u = r.url(); if (/\.(m4a|mp3)(\?|$)/.test(u)) audioReq.push(u); if (/\/tour\//.test(u)) tourReq.push(u.replace(base, '')); });
    p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    await p.goto(base + LANG + '/?liveci=0&tour', { timeout: 180000 });
    await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 });
    await p.waitForFunction(() => { const h = document.getElementById('scope-tour-host'); return h && h.shadowRoot && h.shadowRoot.querySelector('.modal, [role="dialog"]'); }, null, { timeout: 60000 }).catch(() => null);
    await p.waitForTimeout(2500);
    const tj = JSON.parse(fs.readFileSync(path.join(ROOT, 'scope', 'tour', `scope-tour.${LANG}.json`), 'utf8'));
    const modal = await p.evaluate(() => { const h = document.getElementById('scope-tour-host'); const r = h && h.shadowRoot; if (!r) return null; const row = r.querySelector('.soundrow'); const t = r.querySelector('.modal, [role="dialog"]'); return { text: t ? t.textContent.replace(/\s+/g, ' ').slice(0, 400) : '', soundGrey: !!(row && row.classList.contains('snd-unavailable')) }; });
    await p.screenshot({ path: path.join(OUT, `modal-${LANG}.png`) });
    rec('the tour fetched the language file', tourReq.some((u) => u.includes(`scope-tour.${LANG}.json`)), tourReq.filter((u) => /json/.test(u)).join(', '));
    rec('the start dialog is in the language', !!modal && modal.text.includes(String(tj.modal.title || '').slice(0, 20)), modal ? modal.text.slice(0, 120) : 'no dialog');
    rec('the sound is greyed (no narration yet)', !!modal && modal.soundGrey);
    // the audio notice (ui.audioUnavailable, in the language): recorded from the start, each time it shows and hides
    const engineHasNotice = fs.readFileSync(path.join(ROOT, 'scope', 'tour', 'scope-tour.js'), 'utf8').includes('audioUnavailable');
    await p.evaluate(() => { window.__notice = []; const t0 = performance.now(); const iv = setInterval(() => { const h = document.getElementById('scope-tour-host'); const n = h && h.shadowRoot && h.shadowRoot.querySelector('.toast.show'); const last = window.__notice[window.__notice.length - 1]; if (n && (!last || last.end)) window.__notice.push({ text: n.textContent, start: Math.round(performance.now() - t0) }); if (!n && last && !last.end) last.end = Math.round(performance.now() - t0); }, 50); setTimeout(() => clearInterval(iv), 20000); });
    // start the timed tour (the dialog's start button) and let two stops pass
    const started = await p.evaluate(() => { const r = document.getElementById('scope-tour-host').shadowRoot; const b = [...r.querySelectorAll('button')].find((x) => /start|begin|inizia|commencer|démarrer|開始|comenzar|empezar/i.test(x.textContent) || x.classList.contains('primary')); if (b) { b.click(); return b.textContent.trim(); } return null; });
    await p.waitForTimeout(9000);
    const tip = await p.evaluate(() => { const r = document.getElementById('scope-tour-host').shadowRoot; const t = r.querySelector('.tip, .tooltip, [role="tooltip"], .card'); return t ? t.textContent.replace(/\s+/g, ' ').slice(0, 200) : null; });
    await p.screenshot({ path: path.join(OUT, `stop-${LANG}.png`) });
    const firstTitles = Object.values(tj.steps).slice(0, 4).map((s) => s.title);
    rec('a stop of the language tour is shown', !!tip && firstTitles.some((t) => tip.includes(String(t).slice(0, 12))), `${started || 'no start button'} | ${tip}`);
    const notice = await p.evaluate(() => window.__notice), want = (tj.ui && tj.ui.audioUnavailable) || 'Audio content is not available.';
    if (engineHasNotice) rec('the audio notice shows once, in the language, for about two seconds', notice.length === 1 && notice[0].text === want && notice[0].end > 0 && notice[0].end - notice[0].start >= 1700 && notice[0].end - notice[0].start <= 2700, JSON.stringify(notice));
    else console.log('SKIP the audio notice: this engine has none (tour-audio-toast not applied)');
    rec('no audio was requested (no English narration under the language text)', audioReq.length === 0, audioReq.slice(0, 3).join(', '));
    rec('no page error', errs.length === 0, errs[0] || '');
    await ctx.close();
  } catch (e) { rec('completed', false, String(e && e.stack || e).slice(0, 300)); }
  finally { await browser.close(); srv.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); }
});

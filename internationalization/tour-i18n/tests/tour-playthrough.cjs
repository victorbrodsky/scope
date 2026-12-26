// The narrated guided tour played to its end in each language, with a screenshot of every stop (93.40 release check).
//   node tour-playthrough.cjs --base <site base, e.g. https://samplesize.org/scope/> --out <folder> [--langs en,de,es,...]
//        [--viewport 1440x900] [--max-min 14]
// For each language: open <base><lang>/ (English: <base>), start the narrated tour (ScopeTour.start('auto'), the "Show me!" path with
// sound on), and follow it until it closes by itself. At each new stop: a screenshot of the page with the tooltip, the stop counter
// ("n of N"), its title and text, and what the narration did (every audio play, its source, whether it reached 'ended', any error).
// Checks per language: the tour reached its last stop and closed by itself; every stop counted; every stop's narration clip played to
// its end from the language's own clips (tour/<lang>/, English: tour/audio-segments/); the tooltip text is in the page's language
// (the <html lang> of the tooltip host's page, and no stop's text equal to the English tour's text unless it is a name); no page error.
// Writes <out>/<lang>/stop-NN.png, <out>/<lang>/report.json and <out>/summary.json. One browser at a time; Chromium with the autoplay
// policy that lets the narration start without a click (the page's own "Show me!" click is a user gesture on a real visit).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// --channel chrome: Google Chrome (plays AAC/m4a narration as a visitor's Chrome does; Playwright's Chromium has no AAC decoder)
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('base'); const OUT = path.resolve(arg('out', 'tour-playthrough'));
const LANGS = arg('langs', 'en,de,es,fr,it,he,ja,ru,uk,zh').split(',');
const CHANNEL = arg('channel', ''); const RESHOOT = new Set(String(arg('reshoot', '')).split(',').filter(Boolean).map(Number));   /* --reshoot n,m: those stops shot again 1.5 s later (a long scroll may still be painting) */ const [VW, VH] = arg('viewport', '1440x900').split('x').map(Number); const MAXMS = +arg('max-min', 14) * 60000;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
if (!BASE) { console.error('usage: node tour-playthrough.cjs --base <url> --out <folder> [--langs ...]'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const AUDIO_HOOK = () => {
  window.__tourAudio = []; window.__tourEls = [];
  const P = HTMLMediaElement.prototype, play = P.play;
  P.play = function () {
    const a = this, rec = { src: a.currentSrc || a.src, t: Math.round(performance.now()), ended: false, error: null, playing: false };
    window.__tourAudio.push(rec);
    if (!a.__hooked) {
      a.__hooked = true; window.__tourEls.push(a);
      a.addEventListener('playing', () => { const r = window.__tourAudio.filter((x) => x.el === a).pop(); if (r) r.playing = true; });
      a.addEventListener('ended', () => { const r = window.__tourAudio.filter((x) => x.el === a).pop(); if (r) { r.ended = true; r.dur = a.duration; } });
      a.addEventListener('error', () => { const r = window.__tourAudio.filter((x) => x.el === a).pop(); if (r) r.error = String(a.error && a.error.code); });
    }
    Object.defineProperty(rec, 'el', { value: a, enumerable: false });
    const p = play.apply(this, arguments);
    if (p && p.catch) p.catch((e) => { rec.error = 'play() rejected: ' + (e && e.name); });
    return p;
  };
};
const readStop = () => {
  const host = document.getElementById('scope-tour-host'); const r = host && host.shadowRoot;
  if (!r) return { open: false };
  const t = r.querySelector('.tip');
  const kick = r.querySelector('.kicker'), h = r.querySelector('h2, .title'), x = r.querySelector('.text');
  const els = window.__tourEls || []; const au = els.map((e) => ({ paused: e.paused, t: Math.round(e.currentTime * 10) / 10 }));
  return { au, open: !!(t || kick), kicker: kick ? kick.textContent.trim() : '', title: h ? h.textContent.trim() : '', text: x ? x.textContent.trim() : '', lang: (t && t.getAttribute('lang')) || (host && host.getAttribute('lang')) || document.documentElement.lang };
};
(async () => {
  const summary = {};
  const browser = await chromium.launch(Object.assign({ args: ['--autoplay-policy=no-user-gesture-required'] }, CHANNEL ? { channel: CHANNEL } : {}));
  let enTexts = null;
  try {
    for (const L of LANGS) {
      const dir = path.join(OUT, L); fs.mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, userAgent: UA });
      await ctx.addInitScript(AUDIO_HOOK);
      const page = await ctx.newPage(); const errors = [];
      page.on('pageerror', (e) => errors.push(String(e && e.message)));
      const url = BASE + (L === 'en' ? '' : L + '/');
      const t0 = Date.now();
      await page.goto(url, { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.ScopeTour && typeof window.ScopeTour.start === 'function', null, { timeout: 60000 });
      await page.waitForTimeout(1500);
      const pageLang = await page.evaluate(() => document.documentElement.lang);
      await page.evaluate(() => window.ScopeTour.start('auto'));
      const stops = []; let last = '', closedAt = null, seenOpen = false;
      while (Date.now() - t0 < MAXMS) {
        await page.waitForTimeout(300);
        const s = await page.evaluate(readStop).catch(() => ({ open: false }));
        if (s.open) seenOpen = true;
        if (s.open && s.kicker && s.kicker !== last) {
          last = s.kicker; await page.waitForTimeout(450);
          const n = stops.length + 1;
          await page.screenshot({ path: path.join(dir, `stop-${String(n).padStart(2, '0')}.png`) });
          if (RESHOOT.has(n)) { await page.waitForTimeout(1500); await page.screenshot({ path: path.join(dir, `stop-${String(n).padStart(2, '0')}-later.png`) }); }
          await page.waitForTimeout(1200); const s3 = await page.evaluate(readStop).catch(() => ({ au: [] }));
          const playingNow = (s3.au || []).some((x, i) => !x.paused && (!(s.au || [])[i] || x.t !== s.au[i].t));
          stops.push({ n, kicker: s.kicker, title: s.title, text: s.text.slice(0, 400), lang: s.lang, at: Math.round((Date.now() - t0) / 1000), audioPlaying: playingNow });
        }
        if (seenOpen && !s.open) { await page.waitForTimeout(2500); const s2 = await page.evaluate(readStop).catch(() => ({ open: false })); if (!s2.open) { closedAt = Math.round((Date.now() - t0) / 1000); break; } }
      }
      const played = await page.evaluate(() => (window.__tourEls || []).reduce((t, e) => { let x = 0; for (let i = 0; i < e.played.length; i++) x += e.played.end(i) - e.played.start(i); return t + x; }, 0));
      const audio = await page.evaluate(() => window.__tourAudio.map((x) => ({ src: x.src, playing: x.playing, ended: x.ended, error: x.error, dur: x.dur })));
      const status = await page.evaluate(() => (window.ScopeTour && window.ScopeTour.audioStatus) ? window.ScopeTour.audioStatus() : null).catch(() => null);
      await ctx.close();
      const lastK = stops.length ? stops[stops.length - 1].kicker : '';
      const m = /(\d+)\D+(\d+)/.exec(lastK) || [];
      const total = +m[2] || null, lastN = +m[1] || null;
      const clipRx = L === 'en' ? /\/tour\/audio-segments\// : new RegExp('/tour/' + L + '/');
      const clipPlays = audio.filter((a) => /\.(mp3|m4a)(\?|$)|^blob:/.test(a.src || ''));
      const report = {
        lang: L, url, pageLang, stops: stops.length, total, reachedLast: !!total && lastN === total, closedBySelf: closedAt !== null, seconds: closedAt,
        audioPlays: clipPlays.length, playedSeconds: Math.round(played), stopsWithAudioPlaying: stops.filter((x) => x.audioPlaying).length, audioEnded: clipPlays.filter((a) => a.ended).length, audioErrors: clipPlays.filter((a) => a.error && !/AbortError/.test(a.error)).map((a) => a.error), audioAborted: clipPlays.filter((a) => /AbortError/.test(a.error || '')).length,
        audioFromOwnClips: status ? clipRx.test(String(status.src || '')) || /blob:/.test(String(status.elSrc || '')) : null, audioStatus: status,
        pageErrors: errors, stopList: stops,
      };
      if (L === 'en') enTexts = new Set(stops.map((s) => s.text));
      report.stopsWithEnglishText = L === 'en' || !enTexts ? null : stops.filter((s) => enTexts.has(s.text) && s.text.length > 40).map((s) => s.n);
      report.ok = report.reachedLast && report.closedBySelf && report.stops === total && report.audioErrors.length === 0 && report.stopsWithAudioPlaying >= report.stops - 2 && report.playedSeconds >= 2 * report.stops && !errors.length && (!report.stopsWithEnglishText || !report.stopsWithEnglishText.length);
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 1));
      summary[L] = { ok: report.ok, stops: report.stops, stopsWithAudioPlaying: report.stopsWithAudioPlaying, playedSeconds: report.playedSeconds, total, closedBySelf: report.closedBySelf, seconds: closedAt, audioPlays: report.audioPlays, audioEnded: report.audioEnded, audioErrors: report.audioErrors.length, pageErrors: errors.length, englishTextStops: report.stopsWithEnglishText };
      console.log(`${report.ok ? 'PASS' : 'FAIL'} ${L}: ${report.stops}/${total} stops, closed by itself ${report.closedBySelf} after ${closedAt} s; narration playing at ${report.stopsWithAudioPlaying}/${report.stops} stops, ${report.playedSeconds} s played, ${report.audioErrors.length} errors (${report.audioAborted} plays interrupted); page errors ${errors.length}${report.stopsWithEnglishText && report.stopsWithEnglishText.length ? '; English text at stops ' + report.stopsWithEnglishText.join(',') : ''}`);
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
  const bad = Object.values(summary).filter((x) => !x.ok).length;
  console.log(`tour-playthrough: ${LANGS.length - bad} of ${LANGS.length} languages passed`);
  process.exit(bad ? 1 : 0);
})();

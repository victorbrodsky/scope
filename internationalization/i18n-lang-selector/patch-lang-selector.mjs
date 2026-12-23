#!/usr/bin/env node
// The language selector and the language suggester of the calculator and of the manual, shown only for the languages this page can
// really reach (a new ticket of #748). It patches a WORKING COPY of an English page; every language build is built from it.
//
//   node patch-lang-selector.mjs --calculator <in.html> <out.html> [--langs en,es,it,fr,ja] [--termbase-dir <dir>]
//   node patch-lang-selector.mjs --manual     <in.html> <out.html> [--langs en,es,it,fr,ja] [--termbase-dir <dir>]
//
//   --calculator  the English calculator after the i18n readiness patch (and the number-format patch); it replaces add-switcher.mjs
//   --manual      the English manual (manual/index.html of the release)
//   --langs       the language table written into the page (default: en, so the patched English source alone shows nothing); the
//                 builders (scripts-v2/build.mjs and build-manual.mjs) rewrite the table and the offer lines for each build anyway
//   --termbase-dir  where <lang>.json termbases are (default ../scripts-v2/termbase): their resources.offer/go/no are the offer lines
//
// What it adds (the browser code is lang-selector-client.mjs):
//   1. First in <head>, right after <meta charset> (<script id="scope-lang-probe">): answers the probe of another page of the same tree
//      (a hidden sandboxed frame with #scope-lang-probe=<nonce>: it posts its kind and language and stops loading, so nothing else of the
//      page runs), and otherwise sets data-scope-langs on <html> from this tab's cached result before the first paint.
//   2. The selector, hidden until it knows: in the calculator the top-line button and its in-flow panel (as #748 decided) and the
//      table-of-contents language selector; in the manual a small button at the top right of the masthead with a menu of links.
//   3. The suggester: a bubble under the selector button, in the offered language, when the browser prefers a language this page can
//      reach ("Esta página también está disponible en español. Ver en español · No, gracias"). It overlays the page, so its late arrival
//      moves nothing; never a redirect; never on a tour address (?tour, #tour). It closes by itself 2 s after it appears (paused while the
//      pointer is over it or focus is inside it; no fade under prefers-reduced-motion), and a session shows it once. A hidden status line
//      (role status) announces it once. "No, thanks" lasts for the session, or 18 months where the reader has consented to analytics (the
//      analytics script's contract: data-scope-analytics-consent on <html>, the event scope-consent-change). The line of each of the 27
//      languages is written in that language (scripts-v2/lib/lang-offers.json; a termbase's resources win).
//   3b. window.ScopeLanguages (version 1): ready(), list() and go(code, { keep, silent }) for other scripts, the guided tour's language
//      menu first; the same result and cache as the top-line menu (README).
//   4. The last script of <body> finds the reachable languages once, after load, at idle time: this tab's cache; over http(s) the tree's
//      languages.json, read only after the page's release-notes probe found the release notes at the same root (so a page copied alone to
//      another server asks for nothing more); on file:// each candidate page in a hidden sandboxed frame (part 1 answers). The selector is
//      revealed once with every reachable language, or never.
//   5. Calculator only: the release-notes probe reports its result (window.__scopeRelNotes and the event scope-release-notes-probed); the
//      v27 stub's applyTranslations('en') at load and its #i18nLang wiring are retired (as add-switcher.mjs did). The stub <select id="i18nLang">
//      itself stays as it is (one option, English) and hidden: every select with an id is part of the plan's state (Download, share link,
//      reset), so a language list there would put the page's language into every plan (a Spanish plan reopened on a page without Spanish
//      fails its check) and the share link's reset would fire its change event (the page switched to English when a link was built). The
//      selector the reader uses is a new select without an id beside it, which no plan reads.
//   6. Manual only: its release-notes probe makes no request on file:// (where no engine can read the file: Chromium and WebKit printed
//      errors for it), as the calculator's has done since #703, unless the manual already has that guard (the 93.39 fix bundle's base fix,
//      marker scope-fix:manual-rn-file): then that edit is skipped. The probe's result is exposed as window._scopeRelNotesProbe.
// Hidden in the assistant view (?embed=mcp) and in print. Language names are translate="no"; the offer table ends in _NOTRANSLATE.
// Exact, counted anchors (refuses on any mismatch); the marker makes a second run a no-op; every inline script must still compile; the
// output is written atomically.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { headClient, bodyClient, calculatorUi, manualUi } from './lang-selector-client.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const MARK = 'i18n language selector (patch-lang-selector.mjs)';
// D1 (owner, 2026-12-20): the language panel says that the English page is the reference and that the translations were generated by AI,
// with "feedback" linking the public issue tracker (a page text: every language's memory translates it; no word about errors)
const FEEDBACK = 'https://github.com/victorbrodsky/scope/issues';
const argv = process.argv.slice(2);
const kind = argv.includes('--calculator') ? 'calculator' : argv.includes('--manual') ? 'manual' : null;
const pos = argv.filter((a, i) => !a.startsWith('--') && !['--langs', '--termbase-dir'].includes(argv[i - 1]));
const [inp, outp] = pos;
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
if (!kind || !inp || !outp) { console.error('usage: node patch-lang-selector.mjs --calculator|--manual <in.html> <out.html> [--langs en,es] [--termbase-dir <dir>]'); process.exit(2); }

// the language table (the 27 of the plan; scripts-v2/lib/langs.mjs is the source of the names)
const langsLib = path.join(HERE, '..', 'scripts-v2', 'lib', 'langs.mjs');
const { LANGS } = await import(fs.existsSync(langsLib) ? langsLib : path.join(HERE, 'langs.mjs'));
// scope-fix:lang-order: by each name's Latin transliteration (LANGS[c].latin), else the code
const orderLangs = (codes) => [...codes].sort((a, b) => { const x = (LANGS[a] && LANGS[a].latin) || a, y = (LANGS[b] && LANGS[b].latin) || b; return x < y ? -1 : x > y ? 1 : 0; });
const langs = [...new Set(String(opt('--langs', 'en')).split(','))];
if (langs[0] !== 'en' || langs.some((c) => !LANGS[c])) { console.error('--langs must start with en and list known codes'); process.exit(2); }
const tbDir = opt('--termbase-dir', path.join(HERE, '..', 'scripts-v2', 'termbase'));
// scope-fix:lang-order (#790): the table in the order every selector shows (lib/langs.mjs orderLangs), each row with its sort key
export const tableOf = (codes) => orderLangs(codes).map((c) => ({ code: c, name: LANGS[c].name, lang: LANGS[c].htmlLang, hreflang: LANGS[c].hreflang, dir: LANGS[c].dir, latin: LANGS[c].latin }));
// the suggester's lines: all 27 languages from scripts-v2/lib/lang-offers.json (a termbase's resources win) when the pipeline has it, else
// English and the termbases of --langs; the builders write the whole table again for each build
let offers = null;
const offersLib = path.join(HERE, '..', 'scripts-v2', 'lib', 'lang-offers.mjs');
if (fs.existsSync(offersLib)) { try { offers = (await import(offersLib)).offersTable(tbDir); } catch (e) { offers = null; } }
if (!offers) {
  offers = { en: { offer: 'This page is also available in English.', go: 'View in English', no: 'No, thanks' } };
  for (const c of langs.slice(1)) {
    try { const r = JSON.parse(fs.readFileSync(path.join(tbDir, c + '.json'), 'utf8')).resources || {}; if (r.offer && r.go && r.no) offers[c] = { offer: r.offer, go: r.go, no: r.no }; } catch (e) { /* the builder reports a missing offer line */ }
  }
}

let s = fs.readFileSync(inp, 'utf8');
if (s.includes(MARK)) { console.log(JSON.stringify({ kind, already: true })); if (path.resolve(inp) !== path.resolve(outp)) atomicWrite(outp, s); process.exit(0); }
if (s.includes('id="langBtn"') || s.includes('var SCOPE_LANGS')) throw new Error('the input already has another language switcher (add-switcher.mjs): patch the page before it');
const done = [];
function rep(find, to, label) {
  const n = s.split(find).length - 1;
  if (n !== 1) throw new Error(`patch-lang-selector (${kind}): "${label}" expected once, found ${n}`);
  s = s.replace(find, () => to); done.push(label);
}
function scripts(html) {   // the executable inline scripts (no src, no type or a JavaScript type)
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1]; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$|^module$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html) { const sc = scripts(html); sc.forEach((code, i) => { try { new vm.Script(code); } catch (e) { throw new Error(`inline script ${i + 1} does not compile: ${e.message}`); } }); return sc.length; }
function atomicWrite(f, text) { const tmp = f + '.tmp-' + process.pid; fs.writeFileSync(tmp, text); fs.renameSync(tmp, f); }
const before = compileAll(s);
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const head = `<script id="scope-lang-probe">/* ${MARK}, part 1 (first in head, see lang-selector-client.mjs) */(${headClient.toString()})('${kind}', ${langs.length > 1 ? 1 : 0});</script>`;
const body = `<script id="scope-lang-selector">
/* ${MARK}, part 2: SCOPE_LANGS and the offer lines are rewritten by the builders for each build (scripts-v2/build.mjs, build-manual.mjs). */
var SCOPE_LANGS = ${json(tableOf(langs))};
var SCOPE_LANG_OFFERS_NOTRANSLATE = ${json(offers)};
(${bodyClient.toString()})('${kind}', ${(kind === 'calculator' ? calculatorUi : manualUi).toString()});
</script>
</body>`;
const globe = (cls) => `<svg class="${cls}" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>`;

if (kind === 'calculator') {
  rep('<meta charset="UTF-8">\n', '<meta charset="UTF-8">\n' + head + '\n', 'probe responder (first in head)');
  // CSS after the "Add to my AI" rules (tokens only); the button and panel rules are add-switcher.mjs's, unchanged
  rep('@media print { .eyebrow-ai-btn, .ai-add-panel { display: none !important; } }', `@media print { .eyebrow-ai-btn, .ai-add-panel { display: none !important; } }
/* i18n: the language selector (the top-line button and its in-flow panel, as "Add to my AI assistant"), the suggester and the table-of-contents
   selector. Hidden until the page knows which languages it can reach (data-scope-langs on <html>, ${MARK}): "pending" keeps the button's
   place without showing it (a page served over http), "on" shows it. Language names keep their own case and spacing (no capitals or tracking:
   tracking breaks Arabic joining). */
html:not([data-scope-langs="on"]):not([data-scope-langs="pending"]) .eyebrow-lang-sep,
html:not([data-scope-langs="on"]):not([data-scope-langs="pending"]) .eyebrow-lang-btn { display: none !important; }
html[data-scope-langs="pending"] .eyebrow-lang-sep, html[data-scope-langs="pending"] .eyebrow-lang-btn { visibility: hidden; }
html[data-scope-langs="on"] .toc-i18n-section { display: block; }
.eyebrow-lang-btn { padding-block: 5px; margin-block: -5px; }
.eyebrow-lang-btn .eyebrow-lang-name { text-transform: none; letter-spacing: 0.02em; font-family: var(--sans); font-size: 12px; font-weight: 600; }
.eyebrow-lang-btn[aria-expanded="true"] .eyebrow-ai-chev { transform: rotate(180deg); }
.eyebrow-lang-btn[aria-expanded="true"] .eyebrow-print-tooltip { display: none; }
.lang-panel[hidden], .lang-offer[hidden] { display: none; }
.lang-list { list-style: none; margin: 4px 0 6px; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(9.5em, 1fr)); gap: 0 16px; }
.lang-list a { display: inline-block; min-height: 24px; padding: 3px 0; color: var(--link); text-decoration: underline; text-underline-offset: 2px; }
.lang-list a:hover { color: var(--accent); }
.lang-list a[aria-current="page"] { color: var(--ink); font-weight: 600; text-decoration: none; }
.lang-list a[aria-current="page"]::after { content: " \\2713"; }
.lang-list a:focus-visible, .lang-offer button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 2px; }
@media (pointer: coarse) { .lang-list a { padding-block: 10px; } }
/* the suggester: a bubble under the language button, over the page (it never moves the content under the reader), at the top of the page
   and away from the bottom (the sticky Results bar, the consent banner) */
.lang-offer { position: absolute; z-index: 60; top: 0; left: 0; box-sizing: border-box; width: max-content; max-width: min(34rem, calc(100vw - 32px));
  padding: 10px 14px 8px; background: var(--surface-2); color: var(--ink); border: 1px solid var(--border); border-top: 3px solid var(--accent);
  border-radius: 8px; box-shadow: 0 8px 24px rgba(var(--shadow-rgb), 0.18); font-family: var(--sans); font-size: 14px; line-height: 1.45;
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 14px; }
.lang-offer::before { content: ""; position: absolute; top: -9px; left: var(--lang-offer-arrow, 14px); width: 12px; height: 12px; background: var(--accent);
  transform: rotate(45deg); z-index: -1; }
.lang-offer-text { flex: 1 1 auto; }
.lang-offer { transition: opacity 0.3s ease; }
.lang-offer.lang-offer-out { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .lang-offer { transition: none; } }
.lang-offer-acts { display: inline-flex; flex-wrap: wrap; gap: 0 14px; }
.lang-offer button { font: inherit; background: none; border: 0; padding: 3px 0; margin: 0; min-height: 24px; cursor: pointer; color: var(--link); text-decoration: underline; text-underline-offset: 2px; }
.lang-offer button:hover { color: var(--accent); }
.lang-offer .lang-offer-go { font-weight: 600; }
@media (pointer: coarse) { .lang-offer button { padding-block: 10px; } }
@media print { .eyebrow-lang-btn, .eyebrow-lang-sep, .lang-panel, .lang-offer { display: none !important; } }`, 'css');
  // the top-line button, after the "Add to my AI assistant" button (the markup of add-switcher.mjs, so the translation memories keep it)
  const e0 = s.indexOf('<div class="eyebrow">'), e1 = s.indexOf('</div>', e0);
  if (e0 < 0 || e1 < 0 || s.split('<div class="eyebrow">').length !== 2) throw new Error('the top line (<div class="eyebrow">) not found once');
  s = s.slice(0, e1) + `<span class="eyebrow-lang-sep" aria-hidden="true"> · </span><button type="button" class="eyebrow-print-btn eyebrow-lang-btn" id="langBtn" aria-expanded="false" aria-controls="langPanel">${globe('eyebrow-printer-icon inline-baseline-shift')} <span class="eyebrow-lang-name" id="langBtnName" translate="no" lang="en">English</span><span class="eyebrow-ai-chev" aria-hidden="true">▾</span><span class="eyebrow-print-tooltip" role="tooltip">Choose the language of this page</span></button>` + s.slice(e1);
  done.push('top-line button');
  const ai = s.indexOf('<div id="addToAiPanel"');
  if (ai < 0 || s.split('<div id="addToAiPanel"').length !== 2) throw new Error('addToAiPanel not found once');
  const aiEnd = s.indexOf('\n', ai);
  s = s.slice(0, aiEnd) + `
  <div id="langPanel" class="ai-add-panel lang-panel" role="region" aria-labelledby="langPanelTitle" hidden><p class="ai-add-title" id="langPanelTitle">Language</p><ul class="lang-list" id="langList" translate="no"></ul><p class="ai-add-foot">Your plan comes with you: the other language opens with the same inputs. The English page is the reference version. The translations were generated by AI; <a href="${FEEDBACK}" target="_blank" rel="noopener">feedback</a> and recommendations for refinement are welcome.</p></div>
  <div id="langOffer" class="lang-offer" role="region" aria-label="Language" hidden></div><div id="langOfferStatus" class="scope-sr-only" role="status"></div>` + s.slice(aiEnd);
  done.push('panel and suggester');
  rep('    <select id="i18nLang" aria-label="Select interface language" class="form-input-inline-full">\n', '    <select id="i18nLang" aria-label="Select interface language" class="form-input-inline-full" hidden>\n', 'TOC: the v27 stub select stays, hidden');
  {
    const a = s.indexOf('<select id="i18nLang"'), b = s.indexOf('</select>', a);
    if (a < 0 || b < 0) throw new Error('the stub select #i18nLang not found');
    s = s.slice(0, b + 9) + '\n    <select class="form-input-inline-full" name="scopeLangSelect" data-scope-lang-select aria-label="Select interface language"></select>' + s.slice(b + 9); done.push('TOC: the language select (no id)');
  }
  rep("  applyTranslations('en');\n", "  // i18n: the v27 stub's applyTranslations('en') is retired; a translated build is translated at build time (internationalization/scripts-v2)\n", 'retire applyTranslations');
  rep(`  const i18nSelect = document.getElementById('i18nLang');
  if (i18nSelect) {
    i18nSelect.addEventListener('change', (evt) => {
      applyTranslations(evt.target.value);
    });
  }
`, '  // i18n: #i18nLang is wired by the language selector script at the end of the page\n', 'retire stub select wiring');
  rep('_releaseNotesAvailable = !!probe.ok;', "_releaseNotesAvailable = !!probe.ok;\n      try { window.__scopeRelNotes = { ok: _releaseNotesAvailable }; window.dispatchEvent(new Event('scope-release-notes-probed')); } catch (e) { /* the language selector waits for its time limit */ }", 'release-notes probe reports');
  rep('</body>', body, 'selector script');
} else {
  rep('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + head + '\n', 'probe responder (first in head)');
  rep('  footer{margin-top:3em;border-top:1px solid var(--line);padding-top:1em;color:var(--muted);font-size:.9rem;}\n', `  footer{margin-top:3em;border-top:1px solid var(--line);padding-top:1em;color:var(--muted);font-size:.9rem;}
  /* i18n (${MARK}): the language selector at the top right of the masthead, above the title, and the suggester under it. Both are
     placed over the page, so their late arrival moves nothing; hidden until the page knows which languages it can reach. */
  header.masthead{position:relative;}
  .lang-corner{display:none;position:absolute;top:-26px;right:0;z-index:20;}
  html[data-scope-langs="on"] .lang-corner{display:block;}
  .lang-btn{display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:2px 2px 2px 6px;margin:0;border:0;border-radius:6px;background:none;
    color:var(--ink-2);font:inherit;font-size:.88rem;line-height:1.2;cursor:pointer;}
  .lang-btn svg{flex:none;}
  .lang-btn:hover{color:var(--accent-2);}
  .lang-btn:focus-visible,.lang-menu a:focus-visible,.lang-offer button:focus-visible{outline:2px solid var(--accent-2);outline-offset:2px;}
  .lang-btn-chev{font-size:.8em;transition:transform .15s ease;}
  .lang-btn[aria-expanded="true"] .lang-btn-chev{transform:rotate(180deg);}
  .lang-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;}
  .lang-menu{position:absolute;top:calc(100% + 6px);right:0;min-width:12.5rem;max-width:calc(100vw - 40px);box-sizing:border-box;background:var(--panel);
    border:1px solid var(--line);border-radius:9px;box-shadow:0 10px 28px rgba(0,0,0,.16);padding:6px 0 8px;font-size:.95rem;}
  .lang-menu[hidden]{display:none;}
  .lang-menu ul{list-style:none;margin:0;padding:0;}
  .lang-menu li{margin:0;}
  .lang-menu a{display:block;padding:6px 16px;min-height:24px;color:var(--accent-2);}
  .lang-menu a:hover{background:var(--tablestripe);text-decoration:none;}
  .lang-menu a[aria-current="page"]{color:var(--ink);font-weight:700;}
  .lang-menu a[aria-current="page"]::after{content:" \\2713";}
  .lang-menu-foot{margin:6px 16px 0;padding-top:6px;border-top:1px solid var(--line);font-size:.8rem;line-height:1.4;color:var(--muted);}
  .lang-menu .lang-menu-foot a{display:inline;padding:0;min-height:0;color:var(--accent-2);text-decoration:underline;text-underline-offset:2px;}
  .lang-menu .lang-menu-foot a:hover{background:none;}
  .lang-offer{position:absolute;z-index:20;top:0;left:0;box-sizing:border-box;width:max-content;max-width:min(30rem,calc(100vw - 32px));padding:10px 14px 8px;
    background:var(--panel);color:var(--ink);border:1px solid var(--line);border-top:3px solid var(--accent-2);border-radius:8px;
    box-shadow:0 10px 28px rgba(0,0,0,.16);font-size:.95rem;line-height:1.45;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;}
  .lang-offer[hidden]{display:none;}
  .lang-offer::before{content:"";position:absolute;top:-9px;left:var(--lang-offer-arrow,14px);width:12px;height:12px;background:var(--accent-2);
    transform:rotate(45deg);z-index:-1;}
  .lang-offer-text{flex:1 1 auto;}
  .lang-offer{transition:opacity .3s ease;}
  .lang-offer.lang-offer-out{opacity:0;}
  @media (prefers-reduced-motion:reduce){.lang-offer{transition:none;}}
  .lang-offer-acts{display:inline-flex;flex-wrap:wrap;gap:0 14px;}
  .lang-offer button{font:inherit;background:none;border:0;padding:3px 0;margin:0;min-height:24px;cursor:pointer;color:var(--accent-2);text-decoration:underline;text-underline-offset:2px;}
  .lang-offer .lang-offer-go{font-weight:700;}
  @media (pointer:coarse){.lang-btn{min-height:32px;}.lang-corner{top:-28px;}.lang-menu a{padding-block:10px;}.lang-offer button{padding-block:10px;}}
  @media print{.lang-corner,.lang-offer{display:none !important;}}
`, 'css');
  rep('<header class="masthead" id="top">\n', `<header class="masthead" id="top">
  <div class="lang-corner"><button type="button" class="lang-btn" id="langBtn" aria-expanded="false" aria-controls="langMenu">${globe('lang-btn-globe')}<span class="lang-sr">Language: </span><span class="lang-btn-name" id="langBtnName" translate="no" lang="en">English</span><span class="lang-btn-chev" aria-hidden="true">▾</span></button><div class="lang-menu" id="langMenu" hidden><ul id="langList" translate="no" aria-label="Language"></ul><p class="lang-menu-foot">The English manual is the reference version. The translations were generated by AI; <a href="${FEEDBACK}" target="_blank" rel="noopener">feedback</a> and recommendations for refinement are welcome.</p></div></div>
`, 'selector (masthead corner)');
  rep('</header>\n', `</header>
<div id="langOffer" class="lang-offer" role="region" aria-label="Language" hidden></div><div id="langOfferStatus" class="lang-sr" role="status"></div>
`, 'suggester');
  // the release-notes probe of the manual: no request on file:// (no engine reads a local file there; as the calculator since #703). The
  // 93.39 fix bundle carries this guard as a base fix (marker scope-fix:manual-rn-file): on a manual that has it, or any file:// test in
  // the probe's own script, this edit is skipped and every other anchor stays the same
  {
    const a = s.indexOf("var PATH = "), b = a < 0 ? -1 : s.indexOf('</script>', a);
    if (a < 0 || b < 0) throw new Error('patch-lang-selector (manual): the release-notes probe (var PATH = ...) not found');
    const probeCode = s.slice(a, b);
    if (/scope-fix:manual-rn-file/.test(s) || /location\.protocol\s*===?\s*['"]file:['"]/.test(probeCode)) done.push('release-notes probe: none on file:// (already there, kept)');
    else rep("  if (!sentence || typeof fetch !== 'function') return;\n", "  if (!sentence || typeof fetch !== 'function') return;\n  if (location.protocol === 'file:') return;   // i18n (" + MARK + "): no engine reads a local file here (as the calculator since #703)\n", 'release-notes probe: none on file://');
  }
  rep('probe().then(function (ok) { if (ok) reveal(); })', '(window._scopeRelNotesProbe = probe().then(function (ok) { if (ok) reveal(); return !!ok; }))', 'release-notes probe result (read by the language selector)');
  rep('</body>', body, 'selector script');
}
const after = compileAll(s);
if (after !== before + 2) throw new Error(`expected ${before + 2} inline scripts after the patch, found ${after}`);
atomicWrite(outp, s);
console.log(JSON.stringify({ kind, patched: done, langs, scripts: [before, after] }));

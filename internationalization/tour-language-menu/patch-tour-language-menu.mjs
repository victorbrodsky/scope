#!/usr/bin/env node
// The guided tour's start dialog gets a language menu: a globe and the page's language ("English", "Italiano") at the bottom of the
// dialog, listing the languages the calculator can reach; choosing one opens the calculator in that language with the same dialog open.
//
//   node patch-tour-language-menu.mjs <in scope-tour.src.js> <out scope-tour.src.js> [options]
//     --json <in scope-tour.json> <out scope-tour.json>   also add the menu's label (modal.language, "Language") to the English tour
//                                                         file (the built-in copy must equal it, EA645; the tour pipeline translates it)
//     --minify <out scope-tour.js>                        re-minify with terser 5.51.2 (-c -m --comments '/^!/')
//     --ticket N                                          name the ticket in the code comments ("#N:"); default "Language menu:"
//     --dry-run                                           check every anchor, write nothing
//   Input: the tour engine with or without the #748 language changes (patch-tour-engine.mjs, either order) and with or without the
//   audio notice (#755: patch-tour-audio-toast.mjs or the 93.39 fix bundle, marker scope-fix:tour-notice; the run says which).
//   Every anchor must occur exactly once (refused otherwise, nothing written); a second run is a no-op; the output must parse; atomic
//   writes. Byte-identical by check: placeTooltip, buildTooltip, fillTooltip, the stops (STEPS).
//
// What it adds:
//   1. Where the list comes from: only the calculator's own list of the languages it can reach, the language selector's public API
//      window.ScopeLanguages, version 1 (ready([cb]) -> Promise of the list, list() -> [{code, name, lang, dir, current, href}],
//      go(code, { keep, silent }) -> Promise of { ok: true } or { ok: false, reason, message }). The tour never
//      probes for a language itself. No API, or fewer than two languages, or a list without the page's language: no menu (so never
//      on a page saved on its own, which reaches only itself).
//   2. Which language is current: the page's own <html lang> (never the address).
//   3. The control: a button at the bottom of the start dialog (on a short screen, a phone held sideways, at the end of the sound
//      toggle's row, so it shows without scrolling), a globe and the current language's own name and a caret ("English ▾"),
//      named "Language: English" (modal.language, translated in each language's tour file). It opens the list of the languages,
//      each in its own name and lang (translate="no"), the current one marked (aria-current). Version 2: the list shows every name
//      at once wherever the screen allows. Under the menu when the dialog can show both and the list has six rows at most; otherwise
//      in the language view, which takes the dialog's place (up to 680 px wide; the menu above the list, the close button kept). Its
//      columns follow the longest name; a list still too tall takes more, narrower columns (a long name wraps between its words, never
//      inside one). On a screen too small even for that (a small phone), the list scrolls under the menu, which stays in view: it is
//      cut through a row so that partly shown names say there are more, with a round arrow on its bottom edge (half outside the list, so it covers no name) until its end is reached (a
//      phone shows a scroll bar only while a finger moves the list; desktop browsers that allow it keep a styled one visible). A name
//      written in the other direction (Hebrew, Arabic, Persian on a left-to-right page) ends where its column's longest name ends.
//      Laid out again when the phone turns. Targets 34 px, 44 px on touch screens. The tour's own shadow-DOM styles; names 14 px,
//      16 px in Readability mode (the calculator's default on a phone held upright).
//      An engine patched with version 1 (an in-flow list of at most 264 px that scrolled inside a dialog that could scroll too) is
//      upgraded: version 1's changes are removed exactly, then version 2 is applied; the result equals version 2 on the original.
//   4. Keyboard: Tab reaches it (the dialog's focus trap now skips a disabled button, the greyed sound toggle, which used to stop Tab
//      there), Enter or Space opens it and puts focus on the first other language, the arrow keys, Home and End move through the
//      list, Escape closes the list (a second Escape closes the dialog, as before).
//   5. Choosing: ScopeLanguages.go(code, { keep: ['tour'], silent: true }) (the calculator carries the plan as a share link and keeps
//      every parameter), the dialog's ?tour flag set first, so the other language's page opens on
//      the start dialog, in its language. When go() answers { ok: false, message }, the message shows under the menu (role alert)
//      and the dialog stays; the current language closes the list.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const flag = (k) => argv.indexOf('--' + k) >= 0;
const val = (k, n = 1) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv.slice(i + 1, i + 1 + n) : null; };
const positional = []; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--json') { i += 2; continue; } if (a === '--minify' || a === '--ticket') { i += 1; continue; } if (a.startsWith('--')) continue; positional.push(a); }
const [inSrc, outSrc] = positional;
const dry = flag('dry-run');
const jsonArgs = val('json', 2), minOut = (val('minify') || [])[0], ticket = (val('ticket') || [])[0];
if (!inSrc || (!outSrc && !dry) || (jsonArgs && jsonArgs.length !== 2) || (ticket && !/^\d+$/.test(ticket))) {
  console.error('usage: node patch-tour-language-menu.mjs <in scope-tour.src.js> <out scope-tour.src.js> [--json <in.json> <out.json>] [--minify <out scope-tour.js>] [--ticket N] [--dry-run]');
  process.exit(2);
}
let TAG = ticket ? `#${ticket}` : 'Language menu';
const LABEL_EN = 'Language';
const MARK = 'function addLangMenu(';   // version 1 and 2
const MARK_V2 = 'function layLangList(';
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
const count = (s, a) => s.split(a).length - 1;
const fill = (s) => s.split('@TAG@').join(TAG);
const GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>';

// Version 1, kept byte for byte: an engine patched with it is upgraded by removing exactly these changes
const EDITS_V1 = [
  ['header',
    " * The tour never changes the calculator's code paths: it uses the page's own controls and its\n",
    " *   @TAG@: the start dialog lists the languages the calculator reaches (window.ScopeLanguages, from the language\n" +
    " *          selector; none without it) and opens the chosen one on the same dialog (?tour kept).\n" +
    " *\n" +
    " * The tour never changes the calculator's code paths: it uses the page's own controls and its\n"],
  ['the built-in English copy: modal.language',
    '  "loadingAudio": "Loading narration…"\n },\n',
    '  "loadingAudio": "Loading narration…",\n  "language": "' + LABEL_EN + '"\n },\n'],
  ['the globe icon',
    "  const ICON = {\n",
    "  const ICON = {\n    globe: '" + GLOBE + "',\n"],
  ['the style',
    "@media print{.layer{display:none}}\n`;\n",
    "/* @TAG@: the start dialog's language menu (two or more reachable languages only) */\n" +
    ".langrow{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--border,#D4C9B3)}\n" +
    ".langbtn{display:inline-flex;align-items:center;gap:7px;min-height:34px;max-width:100%;padding:6px 10px;border:1px solid var(--border-strong,#A89A7E);border-radius:3px;background:transparent;color:var(--ink,#1C1B17);font:inherit;font-size:13px;line-height:1.3;cursor:pointer}\n" +
    "@media (hover:hover){.langbtn:hover{border-color:var(--accent,#6B1E2A);color:var(--accent,#6B1E2A)}.langopt:hover{background:rgba(var(--tan-lt-rgb,217,167,122),.2)}}\n" +
    ".langbtn svg{width:15px;height:15px;flex:none}.langbtn .ln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n" +
    ".langbtn .cv{font-size:.8em;transition:transform .15s ease}.langbtn[aria-expanded=\"true\"] .cv{transform:rotate(180deg)}\n" +
    ".langlist{list-style:none;margin:8px 0 0;padding:4px;border:1px solid var(--border,#D4C9B3);border-radius:5px;background:var(--surface-2,#FBF8F1);display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:2px;max-height:min(264px,calc(100vh - 120px));max-height:min(264px,calc(100dvh - 120px));overflow-y:auto;overscroll-behavior:contain}\n" +
    ".langopt{display:block;width:100%;min-height:34px;padding:7px 10px;border:0;border-radius:3px;background:transparent;color:var(--accent,#6B1E2A);font:inherit;font-size:14px;line-height:1.3;text-align:start;cursor:pointer}\n" +
    ".langopt[aria-current=\"true\"]{color:var(--ink,#1C1B17);font-weight:700}.langopt[disabled]{opacity:.5;cursor:default}\n" +
    ".langmsg{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--accent,#6B1E2A)}.langmsg:empty{display:none}\n" +
    ".rm .langbtn{font-size:15px}.rm .langopt{font-size:16px}.rm .langmsg{font-size:14.5px}\n" +
    "@media (max-height:520px){.langrow{margin-top:8px;padding-top:8px}}\n" +
    ".langrow.split{margin:0;padding:0;border:0}.soundrow .langbtn.inline{margin-left:auto}\n" +
    "@media (pointer:coarse){.langbtn,.langopt{min-height:44px}}\n" +
    "@media (prefers-reduced-motion: reduce){.langbtn .cv{transition:none}}\n" +
    "@media print{.layer{display:none}}\n`;\n"],
  ['the menu: build, open, choose, keys',
    "  /* ============================================================================================\n   * 8. Engine\n",
    "  /* ---------- @TAG@: the start dialog's language menu ---------- */\n" +
    "  // The list is the calculator's own (window.ScopeLanguages, the language selector's API): the tour never probes for a language. No\n" +
    "  // API, fewer than two languages, or a list without the page's own language (<html lang>, never the address): no menu.\n" +
    "  function langApi() { try { const a = window.ScopeLanguages; return a && typeof a.list === 'function' && typeof a.go === 'function' ? a : null; } catch (e) { return null; } }\n" +
    "  function langList() {\n" +
    "    const a = langApi(); if (!a) return null;\n" +
    "    let l; try { l = a.list(); } catch (e) { return null; }\n" +
    "    if (!Array.isArray(l)) return null;\n" +
    "    l = l.filter(x => x && /^[a-z]{2,3}$/.test(x.code) && typeof x.name === 'string' && x.name.trim());\n" +
    "    const pl = String(doc.documentElement.getAttribute('lang') || 'en').trim().toLowerCase();\n" +
    "    const cur = l.find(x => pl === x.code || pl.indexOf(x.code + '-') === 0 || pl === String(x.lang || '').toLowerCase());\n" +
    "    return l.length > 1 && cur ? { list: l, cur } : null;\n" +
    "  }\n" +
    "  const langLabel = () => ((CONTENT.modal && CONTENT.modal.language) || DEFAULT_CONTENT.modal.language || 'Language');\n" +
    "  function addLangMenu(md) {\n" +
    "    const a = langApi(); if (!a || !md) return;\n" +
    "    const build = () => {\n" +
    "      if (modalEl !== md || md._langRow) return;\n" +
    "      const L = langList(); if (!L) return;\n" +
    "      const row = doc.createElement('div'); row.className = 'langrow';\n" +
    "      const b = button('langbtn', 'lang-menu', langLabel() + ': ' + L.cur.name, ICON.globe);\n" +
    "      b.title = b.getAttribute('aria-label'); b.setAttribute('aria-expanded', 'false');\n" +
    "      const nm = doc.createElement('span'); nm.className = 'ln'; nm.textContent = L.cur.name; nm.setAttribute('lang', L.cur.lang || L.cur.code); nm.setAttribute('translate', 'no');\n" +
    "      const cv = doc.createElement('span'); cv.className = 'cv'; cv.setAttribute('aria-hidden', 'true'); cv.textContent = '\\u25BE';\n" +
    "      b.appendChild(nm); b.appendChild(cv);\n" +
    "      const msg = doc.createElement('p'); msg.className = 'langmsg'; msg.setAttribute('role', 'alert');\n" +
    "      // a short screen (a phone held sideways): the button joins the sound toggle's row, so it shows without scrolling the dialog;\n" +
    "      // its list and message still open in flow under that row\n" +
    "      const sound = $('.soundrow', md); let short = false; try { short = window.matchMedia('(max-height: 520px)').matches; } catch (e) { /* tall */ }\n" +
    "      if (short && sound) { row.classList.add('split'); b.classList.add('inline'); sound.appendChild(b); row.appendChild(msg); sound.after(row); }\n" +
    "      else { row.appendChild(b); row.appendChild(msg); md.appendChild(row); }\n" +
    "      row._btn = b; row._langs = L; md._langRow = row;\n" +
    "    };\n" +
    "    // ready(cb) calls back and resolves once the calculator knows its reachable languages (at once from the tab's cache): build is\n" +
    "    // idempotent, so either answer builds the menu once\n" +
    "    try { if (typeof a.ready === 'function') { const p = a.ready(build); if (p && typeof p.then === 'function') p.then(build, () => {}); } else build(); } catch (e) { /* no menu */ }\n" +
    "  }\n" +
    "  // An in-flow list under the button (the dialog scrolls when it is taller than the screen); built when opened, so the dialog's\n" +
    "  // focus trap sees only buttons that are there\n" +
    "  function toggleLangMenu(open) {\n" +
    "    const r = modalEl && modalEl._langRow; if (!r) return;\n" +
    "    const b = r._btn; if (open === undefined) open = b.getAttribute('aria-expanded') !== 'true';\n" +
    "    b.setAttribute('aria-expanded', open ? 'true' : 'false');\n" +
    "    const old = $('.langlist', r); if (old) old.remove();\n" +
    "    if (!open) return;\n" +
    "    const ul = doc.createElement('ul'); ul.className = 'langlist'; ul.setAttribute('translate', 'no'); ul.setAttribute('aria-label', langLabel());\n" +
    "    r._langs.list.forEach(l => {\n" +
    "      const li = doc.createElement('li'), o = button('langopt', 'lang:' + l.code, null);\n" +
    "      o.textContent = l.name; o.setAttribute('lang', l.lang || l.code); o.dir = l.dir === 'rtl' ? 'rtl' : 'auto';\n" +
    "      if (l.code === r._langs.cur.code) o.setAttribute('aria-current', 'true');\n" +
    "      li.appendChild(o); ul.appendChild(li);\n" +
    "    });\n" +
    "    if (b.parentElement === r) b.after(ul); else r.prepend(ul);\n" +
    "    const md = modalEl, over = ul.getBoundingClientRect().bottom - md.getBoundingClientRect().bottom;\n" +
    "    if (over > 0) md.scrollTop += over + 12;   // the dialog's own scroll; the page does not move\n" +
    "    const first = $('.langopt:not([aria-current])', ul) || $('.langopt', ul);\n" +
    "    try { first.focus({ preventScroll: true }); } catch (e) { /* focus stays */ }\n" +
    "  }\n" +
    "  function pickLang(code) {\n" +
    "    const r = modalEl && modalEl._langRow, a = langApi(); if (!r || !a) return;\n" +
    "    const b = r._btn, msg = $('.langmsg', r);\n" +
    "    if (code === r._langs.cur.code) { toggleLangMenu(false); try { b.focus(); } catch (e) {} return; }\n" +
    "    if (!r._langs.list.some(l => l.code === code) || r._going) return;\n" +
    "    if (!/(^|[?&])tour(=|&|$)/.test(location.search)) setTourFlag(true);   // the other language's page opens on this dialog\n" +
    "    msg.textContent = ''; r._going = true;\n" +
    "    $$('.langopt', r).forEach(o => { o.disabled = true; });\n" +
    "    const done = res => {\n" +
    "      if (res && res.ok === false) {   // the page stays (the plan could not travel): say why, here\n" +
    "        r._going = false; $$('.langopt', r).forEach(o => { o.disabled = false; });\n" +
    "        msg.textContent = String(res.message || ''); toggleLangMenu(false); try { b.focus(); } catch (e) {}\n" +
    "      }\n" +
    "    };\n" +
    "    // silent: the calculator does not open its own panel for a refusal (it would sit behind this dialog): the dialog shows the message\n" +
    "    let p; try { p = a.go(code, { keep: ['tour'], silent: true }); } catch (e) { p = { ok: false }; }\n" +
    "    if (p && typeof p.then === 'function') p.then(done, () => done({ ok: false })); else done(p);\n" +
    "  }\n" +
    "  // Escape closes the list (focus back on its button); the arrow keys, Home and End move through it. True when the key was handled.\n" +
    "  function langKey(e) {\n" +
    "    const r = modalEl && modalEl._langRow, ul = r && $('.langlist', r); if (!ul) return false;\n" +
    "    const items = $$('.langopt', ul).filter(o => !o.disabled), b = r._btn, act = root.activeElement, i = items.indexOf(act);\n" +
    "    const to = n => { e.stopPropagation(); e.preventDefault(); if (items[n]) items[n].focus(); return true; };\n" +
    "    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); toggleLangMenu(false); try { b.focus(); } catch (x) {} return true; }\n" +
    "    if (!items.length || (i < 0 && act !== b)) return false;\n" +
    "    if (e.key === 'ArrowDown') return to(i < 0 ? 0 : (i + 1) % items.length);\n" +
    "    if (e.key === 'ArrowUp') return to(i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length);\n" +
    "    if (e.key === 'Home' && i >= 0) return to(0);\n" +
    "    if (e.key === 'End' && i >= 0) return to(items.length - 1);\n" +
    "    return false;\n" +
    "  }\n" +
    "\n" +
    "  /* ============================================================================================\n   * 8. Engine\n"],
  ['the dialog asks for its menu',
    "      layer.appendChild(backdropEl); layer.appendChild(modalEl);\n",
    "      layer.appendChild(backdropEl); layer.appendChild(modalEl);\n" +
    "      addLangMenu(modalEl);   // @TAG@: now, or once the calculator knows its languages\n"],
  ['the clicks: a language',
    "  function handleAct(act) {\n    switch (act) {\n",
    "  function handleAct(act) {\n" +
    "    if (/^lang:[a-z]{2,3}$/.test(act)) { pickLang(act.slice(5)); return; }   // @TAG@\n" +
    "    switch (act) {\n"],
  ['the clicks: the menu button',
    "      case 'modal-close': closeModal(); break;\n",
    "      case 'modal-close': closeModal(); break;\n" +
    "      case 'lang-menu': toggleLangMenu(); break;   // @TAG@\n"],
  ['the keys in the dialog',
    "    if (modalEl) {\n      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeModal(); return; }\n",
    "    if (modalEl) {\n" +
    "      if (langKey(e)) return;   // @TAG@: the language menu first (Escape closes the list, not the dialog)\n" +
    "      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeModal(); return; }\n"],
  ['the focus trap skips a disabled button',
    "        const f = $$('button', modalEl); if (!f.length) return;\n",
    "        const f = $$('button', modalEl).filter(b => !b.disabled); if (!f.length) return;   // @TAG@: a disabled button (the greyed sound) takes no focus\n"]
];
// Version 2 (2026-12-18): every language at once. Version 1 opened a list of at most 264 px that scrolled inside a dialog that could
// scroll too: with 27 languages a phone showed about ten names at a time. Version 2 opens the list under the menu when the dialog can
// show both; otherwise the list takes the dialog's place (the language view). Its columns follow the longest name, and in the view a
// list still taller than the screen takes more, narrower columns, so every name shows at once wherever the screen allows; the list
// never scrolls on its own. Right-to-left names line up with the others. An engine with version 1 is upgraded: version 1's changes
// are removed exactly (each must be found once), then version 2 is applied.
const V2 = {};
V2['the style'] = String.raw`/* @TAG@: the start dialog's language menu (two or more reachable languages only) */
.langrow{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--border,#D4C9B3)}
.langbtn{display:inline-flex;align-items:center;gap:7px;min-height:34px;max-width:100%;padding:6px 10px;border:1px solid var(--border-strong,#A89A7E);border-radius:3px;background:transparent;color:var(--ink,#1C1B17);font:inherit;font-size:13px;line-height:1.3;cursor:pointer}
@media (hover:hover){.langbtn:hover{border-color:var(--accent,#6B1E2A);color:var(--accent,#6B1E2A)}.langopt:hover{background:rgba(var(--tan-lt-rgb,217,167,122),.2)}}
.langbtn svg{width:15px;height:15px;flex:none}.langbtn .ln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.langbtn .cv{font-size:.8em;transition:transform .15s ease}.langbtn[aria-expanded="true"] .cv{transform:rotate(180deg)}
.langlist{list-style:none;margin:8px 0 0;padding:4px;border:1px solid var(--border,#D4C9B3);border-radius:5px;background:var(--surface-2,#FBF8F1);display:grid;grid-template-columns:repeat(var(--lang-cols,2),minmax(0,1fr));gap:2px;box-sizing:border-box}
.langlist li{display:flex;min-width:0}
.langlist.scrolls{overflow-y:auto;overscroll-behavior:contain}
.langlist.scrolls::-webkit-scrollbar{width:9px}.langlist.scrolls::-webkit-scrollbar-track{background:transparent}.langlist.scrolls::-webkit-scrollbar-thumb{background:var(--border-strong,#A89A7E);border:2px solid var(--surface-2,#FBF8F1);border-radius:5px}
.langmore{position:relative;height:0;pointer-events:none;display:none}.langmore.on{display:block}
.langmore::before{content:'';position:absolute;left:1px;right:1px;bottom:1px;height:10px;border-radius:0 0 4px 4px;background:linear-gradient(to bottom,transparent,var(--surface-2,#FBF8F1))}
.langmore svg{position:absolute;left:50%;bottom:-11px;width:24px;height:24px;margin-left:-12px;padding:3px;box-sizing:border-box;border-radius:50%;background:var(--surface,#fff);border:1px solid var(--border-strong,#A89A7E);box-shadow:0 1px 4px rgba(0,0,0,.18);color:var(--accent,#6B1E2A);animation:langbob 1.5s ease-in-out 3}
@keyframes langbob{50%{transform:translateY(3px)}}
.langopt{display:block;flex:1 1 auto;min-width:0;width:100%;min-height:34px;padding:7px 10px;border:0;border-radius:3px;background:transparent;color:var(--accent,#6B1E2A);font:inherit;font-size:14px;line-height:1.3;text-align:start;cursor:pointer}
.langlist.measure{display:block}.langlist.measure li{display:block}.langlist.measure .langopt{width:max-content}.langlist.measure.min .langopt{width:min-content}
.langopt.opp{text-align:end}
.langopt[aria-current="true"]{color:var(--ink,#1C1B17);font-weight:700}.langopt[disabled]{opacity:.5;cursor:default}
.langmsg{margin:8px 0 0;font-size:13px;line-height:1.45;color:var(--accent,#6B1E2A)}.langmsg:empty{display:none}
.rm .langbtn{font-size:15px}.rm .langopt{font-size:16px}.rm .langmsg{font-size:14.5px}
@media (max-height:520px){.langrow{margin-top:8px;padding-top:8px}}
.langrow.split{margin:0;padding:0;border:0}.soundrow .langbtn.inline{margin-left:auto}
.modal.langview>:not(.x):not(.langrow){display:none}
.modal.langview{width:min(680px,calc(100vw - 24px))}
.modal.langview .langrow{margin:0;padding:0;border:0}.modal.langview .langbtn{max-width:calc(100% - 52px)}.modal.langview .langlist{margin-top:10px}
@media (pointer:coarse){.langbtn,.langopt{min-height:44px}}
@media (prefers-reduced-motion: reduce){.langbtn .cv{transition:none}.langmore svg{animation:none}}
@media print{.layer{display:none}}
` + '`;\n';
V2['the menu: build, open, choose, keys'] = String.raw`  /* ---------- @TAG@: the start dialog's language menu ---------- */
  // The list is the calculator's own (window.ScopeLanguages, the language selector's API): the tour never probes for a language. No
  // API, fewer than two languages, or a list without the page's own language (<html lang>, never the address): no menu.
  function langApi() { try { const a = window.ScopeLanguages; return a && typeof a.list === 'function' && typeof a.go === 'function' ? a : null; } catch (e) { return null; } }
  function langList() {
    const a = langApi(); if (!a) return null;
    let l; try { l = a.list(); } catch (e) { return null; }
    if (!Array.isArray(l)) return null;
    l = l.filter(x => x && /^[a-z]{2,3}$/.test(x.code) && typeof x.name === 'string' && x.name.trim());
    const pl = String(doc.documentElement.getAttribute('lang') || 'en').trim().toLowerCase();
    const cur = l.find(x => pl === x.code || pl.indexOf(x.code + '-') === 0 || pl === String(x.lang || '').toLowerCase());
    return l.length > 1 && cur ? { list: l, cur } : null;
  }
  const langLabel = () => ((CONTENT.modal && CONTENT.modal.language) || DEFAULT_CONTENT.modal.language || 'Language');
  // Where the menu sits: the dialog's last row; on a short screen (a phone held sideways) the end of the sound toggle's row, so that it
  // shows without scrolling the dialog; in the language view, above the list. Placed again after a rotation.
  function placeLangBtn(md) {
    const r = md && md._langRow; if (!r) return;
    const b = r._btn, sound = $('.soundrow', md), view = md.classList.contains('langview');
    let short = false; try { short = window.matchMedia('(max-height: 520px)').matches; } catch (e) { /* tall */ }
    const split = short && !!sound && !view;
    r.classList.toggle('split', split); b.classList.toggle('inline', split);
    if (split) { if (b.parentElement !== sound) sound.appendChild(b); if (r.previousElementSibling !== sound) sound.after(r); }
    else { if (b.parentElement !== r) r.prepend(b); if (!view && md.lastElementChild !== r) md.appendChild(r); }
    const ul = $('.langlist', r); if (ul) { if (b.parentElement === r) b.after(ul); else r.prepend(ul); if (r._more) ul.after(r._more); }
  }
  function addLangMenu(md) {
    const a = langApi(); if (!a || !md) return;
    const build = () => {
      if (modalEl !== md || md._langRow) return;
      const L = langList(); if (!L) return;
      const row = doc.createElement('div'); row.className = 'langrow';
      const b = button('langbtn', 'lang-menu', langLabel() + ': ' + L.cur.name, ICON.globe);
      b.title = b.getAttribute('aria-label'); b.setAttribute('aria-expanded', 'false');
      const nm = doc.createElement('span'); nm.className = 'ln'; nm.textContent = L.cur.name; nm.setAttribute('lang', L.cur.lang || L.cur.code); nm.setAttribute('translate', 'no');
      const cv = doc.createElement('span'); cv.className = 'cv'; cv.setAttribute('aria-hidden', 'true'); cv.textContent = '▾';
      b.appendChild(nm); b.appendChild(cv);
      const msg = doc.createElement('p'); msg.className = 'langmsg'; msg.setAttribute('role', 'alert');
      row.appendChild(b); row.appendChild(msg); md.appendChild(row);
      row._btn = b; row._langs = L; row._vp = innerWidth + 'x' + innerHeight; md._langRow = row;
      placeLangBtn(md);
    };
    // ready(cb) calls back and resolves once the calculator knows its reachable languages (at once from the tab's cache): build is
    // idempotent, so either answer builds the menu once
    try { if (typeof a.ready === 'function') { const p = a.ready(build); if (p && typeof p.then === 'function') p.then(build, () => {}); } else build(); } catch (e) { /* no menu */ }
  }
  // The list opens under the menu when the dialog can show both and the list is short (six rows at most). Otherwise it takes the
  // dialog's place (the language view, as wide as the screen allows up to 680 px: the menu above it, the close button kept) until a
  // language is chosen or the menu closes. Its columns follow the longest name; in the view, a
  // list still taller than the screen takes more, narrower columns (a long name wraps between its words, never inside one), so every
  // name shows at once wherever the screen allows. Where even that is too tall (a small phone), the list scrolls under the menu, which
  // stays in view: it is cut through a row, so that partly shown names say there are more, and a fade with an arrow at its
  // foot says so too until its end is reached (a phone shows a scroll bar only while a finger moves the list).
  function layLangList() {
    const md = modalEl, r = md && md._langRow, ul = r && $('.langlist', r); if (!ul) return;
    const wasView = md.classList.contains('langview');
    r._vp = innerWidth + 'x' + innerHeight;
    md.classList.remove('langview'); ul.classList.remove('scrolls'); ul.style.removeProperty('max-height'); placeLangBtn(md);
    const items = $$('.langopt', ul), n = items.length;
    items.forEach(o => { o.classList.remove('opp'); o.style.removeProperty('padding-inline-end'); });
    const widest = min => { ul.classList.add('measure'); ul.classList.toggle('min', min); const w = Math.max.apply(null, items.map(o => o.getBoundingClientRect().width)); ul.classList.remove('measure', 'min'); return Math.ceil(w) + 1; };
    const wide = widest(false), word = widest(true);
    const cols = w => { const cs = getComputedStyle(ul), g = parseFloat(cs.columnGap) || 0, inner = ul.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); return Math.max(1, Math.min(n, Math.floor((inner + g) / (w + g)))); };
    const even = c => { while (c > 1 && Math.ceil(n / (c - 1)) === Math.ceil(n / c)) c--; return c; };   // as many rows in fewer, wider columns
    const set = c => { ul.style.setProperty('--lang-cols', String(c)); return c; };
    const over = () => md.scrollHeight > md.clientHeight + 1;
    const c0 = set(even(cols(wide)));
    if (!over() && Math.ceil(n / c0) <= 6) { alignOpp(ul, items); return; }   // short enough to read under the menu
    md.classList.add('langview'); placeLangBtn(md);
    let c = set(even(cols(wide)));
    const most = cols(word);
    while (over() && c < most) c = set(c + 1);
    if (!wasView) md.scrollTop = 0;
    if (over()) {
      const room = ul.getBoundingClientRect().height - (md.scrollHeight - md.clientHeight);
      // scrolling first, so that a scroll bar that takes width (desktop browsers) has narrowed the columns before the cut is measured
      ul.classList.add('scrolls'); ul.style.maxHeight = Math.floor(room) + 'px'; ul.scrollTop = 0;
      const u = ul.getBoundingClientRect();
      let h = 0; items.forEach(o => { const a = o.getBoundingClientRect(), cut = a.top - u.top + a.height * 0.7; if (cut <= room && cut > h) h = cut; });
      ul.style.maxHeight = Math.max(Math.floor(h), 60) + 'px'; md.scrollTop = 0;
    }
    alignOpp(ul, items);
    langMore(r);
  }
  // A name written in the other direction (Hebrew, Arabic or Persian on a left-to-right page; a left-to-right name on a right-to-left
  // page) ends where the longest name of its column ends: it begins, on its own side, at that name's edge, not at the cell's far edge
  function alignOpp(ul, items) {
    const pdir = getComputedStyle(ul).direction === 'rtl' ? 'rtl' : 'ltr';
    const opp = items.filter(o => { const t = o.firstElementChild; return t && (t.dir === 'rtl' || t.dir === 'ltr') && t.dir !== pdir; });
    if (!opp.length) return;
    const colw = {};
    items.forEach(o => { const k = Math.round(o.getBoundingClientRect().left), t = o.firstElementChild, w = t ? t.getBoundingClientRect().width : 0; colw[k] = Math.max(colw[k] || 0, w); });
    opp.forEach(o => {
      const a = o.getBoundingClientRect(), cs = getComputedStyle(o), ps = parseFloat(pdir === 'rtl' ? cs.paddingRight : cs.paddingLeft) || 0, pe = parseFloat(pdir === 'rtl' ? cs.paddingLeft : cs.paddingRight) || 0;
      o.classList.add('opp'); o.style.setProperty('padding-inline-end', Math.max(pe, a.width - ps - colw[Math.round(a.left)]).toFixed(2) + 'px');
    });
  }
  // the cue at the list's foot: shown while names are below its visible part
  function langMore(r) { const ul = r && $('.langlist', r); if (r && r._more) r._more.classList.toggle('on', !!ul && ul.scrollTop + ul.clientHeight < ul.scrollHeight - 2); }
  // Built when opened, so the dialog's focus trap sees only buttons that are there; closing returns the dialog as it was
  function toggleLangMenu(open) {
    const md = modalEl, r = md && md._langRow; if (!r) return;
    const b = r._btn; if (open === undefined) open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    const old = $('.langlist', r); if (old) old.remove();
    if (r._more) { r._more.remove(); r._more = null; }
    if (!open) { if (md.classList.contains('langview')) { md.classList.remove('langview'); placeLangBtn(md); md.scrollTop = r._back || 0; } return; }
    if (!old) r._back = md.scrollTop;
    const ul = doc.createElement('ul'); ul.className = 'langlist'; ul.setAttribute('translate', 'no'); ul.setAttribute('aria-label', langLabel());
    r._langs.list.forEach(l => {
      const li = doc.createElement('li'), o = button('langopt', 'lang:' + l.code, null), s = doc.createElement('span');
      // each name in its own language and direction; the cell itself follows the page, so every name starts on the same side
      s.textContent = l.name; s.setAttribute('lang', l.lang || l.code); s.dir = l.dir === 'rtl' ? 'rtl' : (l.dir === 'ltr' ? 'ltr' : 'auto');
      o.setAttribute('lang', l.lang || l.code); o.appendChild(s);
      if (l.code === r._langs.cur.code) o.setAttribute('aria-current', 'true');
      li.appendChild(o); ul.appendChild(li);
    });
    const more = doc.createElement('div'); more.className = 'langmore'; more.setAttribute('aria-hidden', 'true');
    more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    r._more = more; ul.addEventListener('scroll', () => langMore(r), { passive: true });
    if (b.parentElement === r) b.after(ul); else r.prepend(ul);
    ul.after(more);
    layLangList();
    const first = $('.langopt:not([aria-current])', ul) || $('.langopt', ul);
    try { first.focus({ preventScroll: true }); } catch (e) { /* focus stays */ }
  }
  function pickLang(code) {
    const r = modalEl && modalEl._langRow, a = langApi(); if (!r || !a) return;
    const b = r._btn, msg = $('.langmsg', r);
    if (code === r._langs.cur.code) { toggleLangMenu(false); try { b.focus(); } catch (e) {} return; }
    if (!r._langs.list.some(l => l.code === code) || r._going) return;
    if (!/(^|[?&])tour(=|&|$)/.test(location.search)) setTourFlag(true);   // the other language's page opens on this dialog
    msg.textContent = ''; r._going = true;
    $$('.langopt', r).forEach(o => { o.disabled = true; });
    const done = res => {
      if (res && res.ok === false) {   // the page stays (the plan could not travel): say why, here
        r._going = false; $$('.langopt', r).forEach(o => { o.disabled = false; });
        msg.textContent = String(res.message || ''); toggleLangMenu(false); try { b.focus(); } catch (e) {}
      }
    };
    // silent: the calculator does not open its own panel for a refusal (it would sit behind this dialog): the dialog shows the message
    let p; try { p = a.go(code, { keep: ['tour'], silent: true }); } catch (e) { p = { ok: false }; }
    if (p && typeof p.then === 'function') p.then(done, () => done({ ok: false })); else done(p);
  }
  // Escape closes the list (focus back on its button); the arrow keys, Home and End move through it. True when the key was handled.
  function langKey(e) {
    const r = modalEl && modalEl._langRow, ul = r && $('.langlist', r); if (!ul) return false;
    const items = $$('.langopt', ul).filter(o => !o.disabled), b = r._btn, act = root.activeElement, i = items.indexOf(act);
    const to = n => { e.stopPropagation(); e.preventDefault(); if (items[n]) items[n].focus(); return true; };
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); toggleLangMenu(false); try { b.focus(); } catch (x) {} return true; }
    if (!items.length || (i < 0 && act !== b)) return false;
    if (e.key === 'ArrowDown') return to(i < 0 ? 0 : (i + 1) % items.length);
    if (e.key === 'ArrowUp') return to(i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length);
    if (e.key === 'Home' && i >= 0) return to(0);
    if (e.key === 'End' && i >= 0) return to(items.length - 1);
    return false;
  }

  /* ============================================================================================
   * 8. Engine
`;
V2['the focus trap skips a disabled button'] = "        const f = $$('button', modalEl).filter(b => !b.disabled && b.getClientRects().length); if (!f.length) return;   // @TAG@: a disabled or hidden button (the greyed sound; the dialog behind the language view) takes no focus\n";
const EDITS = EDITS_V1.map(([what, a, b]) => [what, a, V2[what] !== undefined ? V2[what] : b]).concat([
  ['the menu follows a rotation',
    '  function onResize() {\n    syncLayerClasses();\n',
    '  function onResize() {\n    syncLayerClasses();\n' +
    "    if (modalEl && modalEl._langRow && modalEl._langRow._vp !== innerWidth + 'x' + innerHeight) { if ($('.langlist', modalEl)) layLangList(); else { modalEl._langRow._vp = innerWidth + 'x' + innerHeight; placeLangBtn(modalEl); } }   // @TAG@: the menu and its list follow a rotation\n"]
]);
const KEEP = [['  function placeTooltip', '\n  }\n'], ['  function buildTooltip', '\n  }\n'], ['  function fillTooltip', '\n  }\n'], ['  const STEPS = {', '\n  };\n']];
const block = (s, a, b) => { const i = s.indexOf(a), j = i >= 0 ? s.indexOf(b, i) : -1; return i >= 0 && j > i ? s.slice(i, j) : null; };

// Version 1's changes out again, each exactly once, with the tag it was applied with (read from the source)
function removeV1(input) {
  const m = /addLangMenu\(modalEl\);   \/\/ (.+?): now, or once the calculator knows its languages\n/.exec(input);
  if (!m) return { problems: ['version 1: its tag was not found'] };
  const tag = m[1]; let s = input; const problems = [];
  for (const [what, a, b] of EDITS_V1.slice().reverse()) {
    const v = b.split('@TAG@').join(tag), n = count(s, v);
    if (n !== 1) { problems.push(`version 1, ${what}: its text occurs ${n} times (1 expected)`); continue; }
    s = s.replace(v, () => a);
  }
  if (!problems.length && /addLangMenu|langbtn|lang-menu|langlist/.test(s)) problems.push('version 1: traces remain after its changes were removed');
  return problems.length ? { problems } : { src: s, tag };
}
function patchEngine(input) {
  if (input.includes(MARK_V2)) return { already: true };
  let src0 = input, upgraded = null;
  if (input.includes(MARK)) {   // version 1: removed exactly, then version 2 on the engine as it was before it
    const r = removeV1(input); if (r.problems) return { problems: r.problems };
    src0 = r.src; upgraded = r.tag; if (!ticket) TAG = r.tag;
  }
  let src = src0; const problems = [];
  for (const [what, a, b] of EDITS) {
    const n = count(src, a);
    if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; }
    src = src.replace(a, () => fill(b));
  }
  if (problems.length) return { problems };
  for (const [a, b] of KEEP) { const x = block(src0, a, b), y = block(src, a, b); if (x === null || x !== y) problems.push(`internal check: ${a.trim()} changed or not found`); }
  const dc = s => block(s, '  const DEFAULT_CONTENT = ', '\n};\n');
  const d0 = dc(src0), d1 = dc(src);
  if (!d0 || !d1 || d1 !== d0.replace('  "loadingAudio": "Loading narration…"\n },\n', '  "loadingAudio": "Loading narration…",\n  "language": "' + LABEL_EN + '"\n },\n')) problems.push('internal check: the built-in copy changed beyond modal.language');
  const chk = spawnSync(process.execPath, ['--check', '-'], { input: src, encoding: 'utf8' });
  if (chk.status !== 0) problems.push('the patched source does not parse:\n' + chk.stderr);
  return problems.length ? { problems } : { src, upgraded };
}
// The English tour file: modal.language after modal.loadingAudio (as in the built-in copy) and one more _readme line, at the end of
// the _readme list whatever its last line is (the audio notice's script adds one there too)
function patchJson(s0) {
  let j0; try { j0 = JSON.parse(s0); } catch (e) { return { problems: ['the English tour file is not JSON: ' + e.message] }; }
  if (j0.modal && typeof j0.modal.language === 'string') return { already: true };
  let s = s0; const problems = [];
  const E = [
    ['modal.language', '    "loadingAudio": "Loading narration…"\n  },\n', '    "loadingAudio": "Loading narration…",\n    "language": "' + LABEL_EN + '"\n  },\n'],
    ['_readme', '"\n  ],\n  "version": 1,\n', '",\n    "modal.language is the name of the start dialog\'s language menu (a globe and the page\'s language), shown only when the calculator reaches two or more languages."\n  ],\n  "version": 1,\n']
  ];
  for (const [what, a, b] of E) { const n = count(s, a); if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; } s = s.replace(a, () => b); }
  if (problems.length) return { problems };
  const j1 = JSON.parse(s);
  const strip = j => { const c = JSON.parse(JSON.stringify(j)); delete c.modal.language; c._readme = c._readme.slice(0, -1); return JSON.stringify(c); };
  if (strip(j1) !== JSON.stringify(j0) || j1.modal.language !== LABEL_EN || Object.keys(j1.modal).pop() !== 'language') return { problems: ['internal check: the English tour file changed beyond the new label'] };
  return { src: s };
}

const src0 = fs.readFileSync(inSrc, 'utf8');
const base = src0.includes('function audioNotice(') || src0.includes('scope-fix:tour-notice');
console.log(`${inSrc}: ${base ? 'carries' : 'does not carry'} the audio notice (#755${src0.includes('scope-fix:tour-notice') ? ', fix-bundle marker' : ''}); ${src0.includes("TOUR_LANG") ? 'carries' : 'does not carry'} the #748 language changes`);
const e = patchEngine(src0);
let engineOut = null;
if (e.upgraded) console.log(`${inSrc}: carries version 1 of the language menu (tag "${e.upgraded}"): its changes removed exactly, version 2 applied`);
if (e.already) console.log(`${inSrc}: already carries version 2 of the language menu: nothing to do`);
else if (e.problems) { console.error(`${inSrc} is not the expected version; nothing written:\n  ` + e.problems.join('\n  ')); process.exit(1); }
else engineOut = e.src;
let jsonOut = null;
if (jsonArgs) {
  const j = patchJson(fs.readFileSync(jsonArgs[0], 'utf8'));
  if (j.already) console.log(`${jsonArgs[0]}: already carries modal.language: nothing to do`);
  else if (j.problems) { console.error(`${jsonArgs[0]} is not the expected version; nothing written:\n  ` + j.problems.join('\n  ')); process.exit(1); }
  else jsonOut = j.src;
  const engine = engineOut || src0, json = JSON.parse(jsonOut || fs.readFileSync(jsonArgs[0], 'utf8'));
  const a = engine.indexOf('  const DEFAULT_CONTENT = '), st = engine.indexOf('{', a); let d = 0, i = st; for (; i < engine.length; i++) { if (engine[i] === '{') d++; else if (engine[i] === '}') { d--; if (!d) break; } }
  const D = JSON.parse(engine.slice(st, i + 1));
  if (JSON.stringify(D.ui) !== JSON.stringify(json.ui) || JSON.stringify(D.modal) !== JSON.stringify(json.modal)) { console.error('the built-in copy and the English tour file disagree on modal or ui: nothing written'); process.exit(1); }
}
if (dry) { console.log(`dry run: ${engineOut ? EDITS.length + ' engine changes apply cleanly (' + (engineOut.length - src0.length) + ' characters added)' : 'engine unchanged'}${jsonArgs ? (jsonOut ? '; the English tour file: 2 changes apply cleanly' : '; English tour file unchanged') : ''}; nothing written`); process.exit(0); }
if (engineOut) { atomicWrite(outSrc, engineOut); console.log(`${outSrc}: patched (${EDITS.length} changes, ${engineOut.length - src0.length} characters added)`); }
else if (path.resolve(outSrc) !== path.resolve(inSrc)) atomicWrite(outSrc, src0);
if (jsonArgs) { if (jsonOut) { atomicWrite(jsonArgs[1], jsonOut); console.log(`${jsonArgs[1]}: modal.language added`); } else if (path.resolve(jsonArgs[1]) !== path.resolve(jsonArgs[0])) atomicWrite(jsonArgs[1], fs.readFileSync(jsonArgs[0])); }
if (minOut) {
  const tmp = path.resolve(minOut) + '.tmp-' + process.pid;
  const t = spawnSync('npx', ['--yes', 'terser@5.51.2', path.resolve(outSrc), '-c', '-m', '--comments', '/^!/', '-o', tmp], { cwd: path.dirname(path.resolve(outSrc)), encoding: 'utf8' });
  if (t.status !== 0) { console.error('terser failed:\n' + (t.stderr || t.stdout)); try { fs.unlinkSync(tmp); } catch (x) {} process.exit(1); }
  const min = fs.readFileSync(tmp, 'utf8');
  const need = ['ScopeLanguages', 'langbtn', 'langview', 'lang-menu', 'keep:["tour"],silent:!0', 'scope-tour.json', 'clipVersions'];
  const miss = need.filter(x => !min.includes(x));
  const c2 = spawnSync(process.execPath, ['--check', '-'], { input: min, encoding: 'utf8' });
  if (miss.length || c2.status !== 0) { console.error('the minified file is incomplete or does not parse: ' + miss.join(', ') + ' ' + (c2.stderr || '')); fs.unlinkSync(tmp); process.exit(1); }
  fs.renameSync(tmp, minOut);
  console.log(`${minOut}: re-minified with terser 5.51.2 (${min.length} bytes)`);
}

#!/usr/bin/env node
// #748: the guided-tour engine (tour/scope-tour.src.js, minified to tour/scope-tour.js) learns to read a language's own tour files,
// and to find on a translated page the few things it used to find by their English text. English pages behave exactly as before.
//
//   node patch-tour-engine.mjs --tour <tour folder> --out <new folder>     copy the folder, patch the copy, re-minify the copy
//   node patch-tour-engine.mjs --tour <tour folder> --in-place             patch that folder itself (on a release branch only)
//   options: --no-minify (skip terser)   --dry-run (check the anchors, write nothing)
//
// What changes (every change is in the engine's own code; none is in the tooltip-positioning code: placeTooltip, buildTooltip and
// the target specs of the stops (el / extra / pulse / keep) are untouched; the built-in English copy DEFAULT_CONTENT is untouched):
//   1. TOUR_LANG: a data-tour-lang attribute on the script element, else the primary subtag of <html lang> (zh-Hans -> zh,
//      yue-Hant-HK -> yue, nb/nn -> no); anything else, or no attribute, is English.
//   2. loadContent(): English fetches scope-tour.json exactly as before; another language fetches scope-tour.<lang>.json and falls
//      back to scope-tour.json if it is missing or not valid. A calculator opened as a file (file://) cannot fetch: it loads
//      scope-tour.<lang>.js (a script that sets window.ScopeTourContent[<lang>]) and keeps the built-in English copy without it.
//      The language file names its own audio (audio.sources, audio.clipDir under <lang>/), so the narration follows by itself.
//   3. The shadow host gets lang="<text's language>" when the text is not the page's language (a language page that fell back to
//      English, read by screen readers in English). Nothing is set on an English page reading English.
//   4. pageMatch(): the words the tour types or looks for on the page come from the language file when it has them:
//      the demo preset's search text (stop 2 types "Prostate Algorithm 01"), the label of the glossary entry it opens (stop 34,
//      "95% UI"). The English text is tried first, so English pages behave as before.
//   5. The Required count of the Limited-sample card (stop 30 halves it): read after the English label as before, else from the
//      cell that follows the Available field (any language), as a whole count in any digit grouping.
//   6. parsePct(): the power the slider stop reads (stop 32) in any language's number format (decimal comma, native digits,
//      percent sign first); English text reads exactly as before.
//   7. words(): Chinese, Japanese and Thai characters count as fractions of a word, so the timed (silent) tour gives them reading
//      time; text with spaces counts as before.
//   8. window.ScopeTour.lang() reports the language of the text in use; version 1.1.0.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : null; };
const tourIn = opt('tour'), out = opt('out'), inPlace = !!opt('in-place'), dry = !!opt('dry-run'), noMin = !!opt('no-minify');
if (!tourIn || (!dry && !out && !inPlace) || (out && inPlace)) {
  console.error('usage: node patch-tour-engine.mjs --tour <tour folder> (--out <new folder> | --in-place) [--no-minify] [--dry-run]');
  process.exit(2);
}
const src0 = fs.readFileSync(path.join(tourIn, 'scope-tour.src.js'), 'utf8');
const MARK = "#748: the tour's language";
if (src0.includes(MARK)) { console.error('scope-tour.src.js already carries the #748 changes: nothing to do'); process.exit(0); }

// [description, exact anchor (must occur once), replacement]
const EDITS = [
  ['header: the language files',
    " * Public API: window.ScopeTour.open() (show the start dialog), .start('auto'|'manual'), .stop().",
    " *   Languages (#748): on a page whose <html lang> names another language (or with data-tour-lang on this\n" +
    " *          script element) the text is scope-tour.<lang>.json (scope-tour.<lang>.js in a calculator opened as\n" +
    " *          a file), which names its own audio under <lang>/; scope-tour.json (English) is the fallback.\n" +
    " *\n" +
    " * Public API: window.ScopeTour.open() (show the start dialog), .start('auto'|'manual'), .stop(), .lang()."],
  ['1. TOUR_LANG',
    "  const LOCAL = (function () { try { return location.protocol === 'file:'; } catch (e) { return false; } })();\n",
    "  const LOCAL = (function () { try { return location.protocol === 'file:'; } catch (e) { return false; } })();\n" +
    "  // #748: the tour's language. A data-tour-lang attribute on this script element wins; otherwise the page's <html lang> (its first\n" +
    "  // subtag: es; zh for zh-Hans; yue for yue-Hant-HK; nb and nn read as no). English reads scope-tour.json exactly as before.\n" +
    "  const TOUR_LANG = (function () {\n" +
    "    try {\n" +
    "      const s = document.currentScript;\n" +
    "      let v = (s && s.getAttribute && s.getAttribute('data-tour-lang')) || document.documentElement.getAttribute('lang') || 'en';\n" +
    "      v = String(v).trim().toLowerCase().split(/[-_]/)[0];\n" +
    "      if (v === 'nb' || v === 'nn') v = 'no';\n" +
    "      return /^[a-z]{2,3}$/.test(v) ? v : 'en';\n" +
    "    } catch (e) { return 'en'; }\n" +
    "  })();\n"],
  ['2. loadContent: the language file, English as the fallback; the file:// script copy',
    "    if (LOCAL) return (contentPromise = Promise.resolve(CONTENT));   // #700: the built-in copy\n" +
    "    contentPromise = fetch(ASSET('scope-tour.json'), { cache: 'no-cache' })\n" +
    "      .then(r => (r.ok ? r.json() : null))\n" +
    "      .then(j => { if (j && j.steps && typeof j.steps === 'object') { CONTENT = mergeContent(DEFAULT_CONTENT, j); jsonOk = true; } return CONTENT; })\n" +
    "      .catch(() => CONTENT);\n" +
    "    return contentPromise;\n" +
    "  }\n",
    "    if (LOCAL) return (contentPromise = TOUR_LANG === 'en' ? Promise.resolve(CONTENT) : loadLocalLang());   // #700: the built-in copy\n" +
    "    const getJson = name => fetch(ASSET(name), { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null));\n" +
    "    const valid = j => !!(j && j.steps && typeof j.steps === 'object');\n" +
    "    // #748: another language's file first; scope-tour.json (English) when that file is missing or not valid\n" +
    "    const first = TOUR_LANG === 'en' ? getJson('scope-tour.json')\n" +
    "      : getJson('scope-tour.' + TOUR_LANG + '.json').catch(() => null).then(j => (valid(j) ? j : getJson('scope-tour.json')));\n" +
    "    contentPromise = first\n" +
    "      .then(j => { if (valid(j)) { CONTENT = mergeContent(DEFAULT_CONTENT, j); jsonOk = true; } return CONTENT; })\n" +
    "      .catch(() => CONTENT);\n" +
    "    return contentPromise;\n" +
    "  }\n" +
    "  // #748: a calculator opened as a file cannot fetch JSON: a language's text comes as a script, scope-tour.<lang>.js, which sets\n" +
    "  // window.ScopeTourContent[<lang>]; without it the built-in English copy is used, as before\n" +
    "  function loadLocalLang() {\n" +
    "    return new Promise(res => {\n" +
    "      let done = false;\n" +
    "      const fin = () => {\n" +
    "        if (done) return; done = true;\n" +
    "        const j = window.ScopeTourContent && window.ScopeTourContent[TOUR_LANG];\n" +
    "        if (j && j.steps && typeof j.steps === 'object') CONTENT = mergeContent(DEFAULT_CONTENT, j);\n" +
    "        res(CONTENT);\n" +
    "      };\n" +
    "      try {\n" +
    "        const s = doc.createElement('script'); s.src = ASSET('scope-tour.' + TOUR_LANG + '.js'); s.async = true;\n" +
    "        s.onload = fin; s.onerror = fin; (doc.head || doc.body).appendChild(s); setTimeout(fin, 8000);\n" +
    "      } catch (e) { fin(); }\n" +
    "    });\n" +
    "  }\n"],
  ['4. pageMatch()',
    "  const T = (k) => (CONTENT.ui && CONTENT.ui[k]) || (DEFAULT_CONTENT.ui[k]) || k;\n",
    "  const T = (k) => (CONTENT.ui && CONTENT.ui[k]) || (DEFAULT_CONTENT.ui[k]) || k;\n" +
    "  // #748: words the tour types or looks for on the page; a language file gives the translated page's own (its pageMatch)\n" +
    "  const pageMatch = (k, dflt) => { const m = CONTENT.pageMatch; return (m && typeof m[k] === 'string' && m[k]) || dflt; };\n"],
  ['7. words(): reading time for scripts without spaces',
    "  const words = s => String(s || '').replace(/\\[[^\\]]*\\]/g, ' ').split(/\\s+/).filter(Boolean).length;\n",
    "  // #748: Chinese, Japanese and Thai write no spaces between words: their characters count as fractions of a word (0.6, 0.2), so the\n" +
    "  // timed (silent) tour gives them reading time; text with spaces counts as before\n" +
    "  const words = s => {\n" +
    "    const t = String(s || '').replace(/\\[[^\\]]*\\]/g, ' ');\n" +
    "    const n = t.split(/\\s+/).filter(Boolean).length;\n" +
    "    const cjk = (t.match(/[\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff]/g) || []).length, th = (t.match(/[\\u0e00-\\u0e7f]/g) || []).length;\n" +
    "    return n + Math.round(cjk * 0.6 + th * 0.2);\n" +
    "  };\n"],
  ['3. the host speaks its text\'s language',
    "    host.setAttribute('data-scope-tour', '');\n",
    "    host.setAttribute('data-scope-tour', '');\n" +
    "    // #748: the text's language, where it is not the page's (a language page that fell back to English); nothing on an English page\n" +
    "    try {\n" +
    "      const pl = String(doc.documentElement.getAttribute('lang') || '').toLowerCase(), cl = String(CONTENT.htmlLang || CONTENT.lang || 'en');\n" +
    "      if ((CONTENT.lang || (pl && pl.split('-')[0] !== 'en')) && cl.toLowerCase() !== pl) host.setAttribute('lang', cl);\n" +
    "    } catch (e) { /* the attribute is optional */ }\n"],
  ['4. demo preset search text',
    "        const word = 'Prostate Algorithm 01';\n",
    "        const word = pageMatch('demoPresetQuery', 'Prostate Algorithm 01');   // #748: the translated page's own preset name\n"],
  ['4. the glossary entry of stop 34',
    "  const uiLegendItem = () => $$('#legendGrid .legend-item').find(d => /^\\s*95%\\s*UI/.test(($('.legend-toggle', d) || {}).textContent || '')) || $('#legendGrid .legend-item');\n",
    "  const uiLegendItem = () => $$('#legendGrid .legend-item').find(d => /^\\s*95%\\s*UI/.test(($('.legend-toggle', d) || {}).textContent || '')) || legendByLabel(pageMatch('glossEntryLabel', '')) || $('#legendGrid .legend-item');\n" +
    "  // #748: the same entry on a page that translates its label (the language file's pageMatch.glossEntryLabel)\n" +
    "  const legendByLabel = l => (l ? $$('#legendGrid .legend-item').find(d => String(($('.legend-toggle', d) || {}).textContent || '').trim().indexOf(l) === 0) : null);\n"],
  ['6. parsePct in any number format',
    "  const parsePct = el => { const m = el && /(-?\\d+(?:\\.\\d+)?)\\s*%/.exec(el.textContent || ''); return m ? parseFloat(m[1]) : NaN; };\n",
    "  // #748: numbers as any language prints them: native digits (Arabic-Indic, Persian, Devanagari, Bengali, Thai) read as Latin, the\n" +
    "  // Arabic decimal and percent signs as '.' and '%'; a percentage with a decimal point or comma, its sign after or before the number\n" +
    "  // (Turkish %80). English text reads exactly as before.\n" +
    "  const DIGIT0 = [0x0660, 0x06F0, 0x0966, 0x09E6, 0x0E50];\n" +
    "  const normDigits = s => String(s || '').replace(/[\\u0660-\\u0669\\u06F0-\\u06F9\\u0966-\\u096F\\u09E6-\\u09EF\\u0E50-\\u0E59]/g, c => { const k = c.charCodeAt(0); return String(k - DIGIT0.find(b => k >= b && k <= b + 9)); }).replace(/\\u066B/g, '.').replace(/\\u066A/g, '%');\n" +
    "  const parsePct = el => {\n" +
    "    const s = normDigits(el && el.textContent);\n" +
    "    const m = /(-?\\d+(?:[.,]\\d+)?)\\s*%/.exec(s) || /%\\s*(-?\\d+(?:[.,]\\d+)?)/.exec(s);\n" +
    "    return m ? parseFloat(m[1].replace(',', '.')) : NaN;\n" +
    "  };\n"],
  ['5. the Required count, helpers',
    "  const shortageCard = () => $('#shortageCards .shortage-card[data-bin-idx=\"0\"]') || $('#shortageCards .shortage-card');\n",
    "  const shortageCard = () => $('#shortageCards .shortage-card[data-bin-idx=\"0\"]') || $('#shortageCards .shortage-card');\n" +
    "  // #748: a card's Required count in any language: the cell after the one holding the Available field (the English label is still\n" +
    "  // read first), as a whole count whatever the digit grouping of the page's language\n" +
    "  const requiredCell = c => {\n" +
    "    let n = c && $('input[id^=\"shortageAvail_\"]', c);\n" +
    "    while (n && n.parentElement && !n.parentElement.classList.contains('shortage-card-grid')) n = n.parentElement;\n" +
    "    const nx = n && n.parentElement ? n.nextElementSibling : null;\n" +
    "    return nx ? $('strong', nx) : null;\n" +
    "  };\n" +
    "  const countOf = t => { const d = normDigits(t).replace(/\\D/g, ''); return d ? parseFloat(d) : NaN; };\n"],
  ['8. window.ScopeTour.lang()',
    "stop: () => stop(false), version: '1.0.0', _steps: STEPS };",
    "stop: () => stop(false), lang: () => CONTENT.lang || 'en', version: '1.1.0', _steps: STEPS };"],
];
// the Required count is read in two places (typeShortageSlowly, halveFirstShortage), the same two lines each
const REQ_OLD = "    const reqEl = $$('strong', c).find(s => /Required/i.test((s.parentElement || {}).textContent || ''));\n" +
  "    const req = reqEl ? parseFloat(String(reqEl.textContent).replace(/[^\\d.]/g, '')) : NaN;\n";
const REQ_NEW = "    const reqEl = $$('strong', c).find(s => /Required/i.test((s.parentElement || {}).textContent || '')) || requiredCell(c);   // #748\n" +
  "    const req = reqEl ? countOf(reqEl.textContent) : NaN;\n";

let src = src0;
const problems = [];
for (const [what, oldS, newS] of EDITS) {
  const n = src.split(oldS).length - 1;
  if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; }
  src = src.replace(oldS, () => newS);
}
const nReq = src.split(REQ_OLD).length - 1;
if (nReq !== 2) problems.push(`5. the Required count: the two-line anchor occurs ${nReq} times (2 expected)`);
else src = src.split(REQ_OLD).join(REQ_NEW);
if (problems.length) { console.error('scope-tour.src.js is not the expected version; nothing written:\n  ' + problems.join('\n  ')); process.exit(1); }

// the built-in English copy and the positioning code must be byte-identical
const block = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i >= 0 && j > i ? s.slice(i, j) : null; };
for (const [a, b] of [['  const DEFAULT_CONTENT = ', '\n};\n'], ['  function placeTooltip', '\n  }\n'], ['  function buildTooltip', '\n  }\n']]) {
  const x = block(src0, a, b), y = block(src, a, b);
  if (x === null || x !== y) { console.error(`internal check failed: ${a.trim()} changed or not found`); process.exit(1); }
}
const chk = spawnSync(process.execPath, ['--check', '-'], { input: src, encoding: 'utf8' });
if (chk.status !== 0) { console.error('the patched source does not parse:\n' + chk.stderr); process.exit(1); }
if (dry) { console.log(`dry run: all ${EDITS.length + 1} changes apply cleanly (${src.length - src0.length} characters added); nothing written`); process.exit(0); }

const target = inPlace ? path.resolve(tourIn) : path.resolve(out);
if (!inPlace) {
  if (fs.existsSync(target) && fs.readdirSync(target).length) { console.error(`--out ${target} exists and is not empty: choose a new folder`); process.exit(2); }
  fs.cpSync(path.resolve(tourIn), target, { recursive: true });
}
fs.writeFileSync(path.join(target, 'scope-tour.src.js'), src);
console.log(`scope-tour.src.js patched (${EDITS.length + 1} changes) in ${target}`);
if (!noMin) {
  const t = spawnSync('npx', ['--yes', 'terser@5.51.2', 'scope-tour.src.js', '-c', '-m', '--comments', '/^!/', '-o', 'scope-tour.js'], { cwd: target, encoding: 'utf8' });
  if (t.status !== 0) { console.error('terser failed:\n' + (t.stderr || t.stdout)); process.exit(1); }
  const min = fs.readFileSync(path.join(target, 'scope-tour.js'), 'utf8');
  const need = ['data-tour-lang', 'ScopeTourContent', 'scope-tour.json', 'demoPresetQuery', 'glossEntryLabel', 'clipVersions', '1.1.0'];
  const miss = need.filter((x) => !min.includes(x));
  if (miss.length) { console.error('scope-tour.js lacks: ' + miss.join(', ')); process.exit(1); }
  const c2 = spawnSync(process.execPath, ['--check', path.join(target, 'scope-tour.js')], { encoding: 'utf8' });
  if (c2.status !== 0) { console.error('scope-tour.js does not parse:\n' + c2.stderr); process.exit(1); }
  console.log(`scope-tour.js re-minified with terser 5.51.2 (${min.length} bytes)`);
}

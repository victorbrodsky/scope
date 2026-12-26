#!/usr/bin/env node
// Build one language version of the calculator from the English source and that language's translation memory (TM).
//
//   node build.mjs --source <english.html> --lang es --tm <es.tm.json> --out <dir> [--langs en,es] [--base https://samplesize.org/scope/]
//                  [--pseudo] [--draft] [--no-minify] [--num-locale es-MX] [--number-format point-space|native|en] [--number-input parser|browser]
//                  [--replace] [--noindex] [--own-manual]
//                  [--tms "<path with {lang}>"] [--termbase-dir <dir>] [--pseudo --tag-keys] [--pseudo --pseudo-rtl] [--fonts-dir <release>/fonts]
//   --replace       an existing --out is moved aside (<out>.prev-<time>) instead of refusing (the new build is still staged first)
//   --noindex       a preview: <meta name="robots" content="noindex, nofollow"> (never for a release)
//   --own-manual    the language has its own manual (build-manual.mjs) at <lang>/manual/: keep the page's manual links relative
//   --tms           where every listed language's TM is, for the language resources each build carries for all of them (the translated
//                   pilot-provenance default, #749); --termbase-dir the termbases (their "resources": the offer line, the unit words)
//   --draft         build even with missing or invalid translations (they stay English); never for a release
//
// Output: <dir>/pathology-ai-sample-size-calculator.<lang>.html (readable) and <dir>/index.html (minified exactly as the project
// minifies index.html), plus <dir>/build-report.json. The page is served at <base><lang>/; English stays at <base> (x-default).
//
// What it changes, and nothing else:
//   - every unit the TM holds a valid translation for (keyed by the hash of its English text; a changed English text is untranslated
//     until translated again, so a stale translation can never be built in);
//   - <html lang/dir>, og:locale, the canonical and og:url addresses, JSON-LD inLanguage/url, hreflang alternates for every language;
//   - the relative addresses of shared files (manual, release notes, tour, llms.txt), which live one folder up;
//   - SCOPE_NUM_LOCALE (the locale of every number the page writes), when the source defines it (patch-number-locale.mjs);
//   - SCOPE_NUM_FORMAT (the language's number format and the reader of its number fields, i18n-number-format/patch-number-format.mjs),
//     from the termbase's resources.numberFormat / numberInput (or --number-format / --number-input), and the grouped numbers of the
//     translated texts in that format (lib/numfmt.mjs).
// --pseudo builds a pseudo-localized page (accented letters between ⁅ ⁆, about 30% longer) without any TM: it shows, at no cost,
// which visible texts escape extraction, which layouts break with longer text, and whether any extracted string was really code.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { minify } from 'html-minifier-terser';
import { extractUnits, renderSource, norm, keyOf, ctxKeyOf, expandTags } from './lib/units.mjs';
import { parsePlural, formatPlural, requiredKeys } from './lib/plural.mjs';
import { validateUnit } from './lib/validate.mjs';
import { typography } from './lib/typography.mjs';
import { numberFormatConfig, staticNumbers } from './lib/numfmt.mjs';
import { LANGS, orderLangs } from './lib/langs.mjs';
import { pseudoRtl } from './lib/pseudo-rtl.mjs';   // scope-fix:rtl: --pseudo --pseudo-rtl
import { SET_CONFIG } from './lib/register-sets.mjs';
import { offersTable } from './lib/lang-offers.mjs';
import { parse as parseHTML } from 'parse5';
import * as acorn from 'acorn';
function syntaxCheck(html) {
 const doc=parseHTML(html); let n=0;
 function visit(el) { if(el.nodeName==='script') {
  const type=(el.attrs||[]).find(a=>a.name==='type')?.value||'';
  if(!type || ['text/javascript','application/javascript','module'].includes(type)) {
   const code=(el.childNodes||[]).map(x=>x.value||'').join('');
   if(code.trim()) {acorn.parse(code,{ecmaVersion:'latest',sourceType:type==='module'?'module':'script'});n++;}
  }
 } for(const c of el.childNodes||[]) visit(c); } visit(doc);return n;
}

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const lang = args.lang, srcPath = args.source, outDir = args.out;
if (!lang || !srcPath || !outDir) { console.error('usage: node build.mjs --source <english.html> --lang <code> --tm <tm.json> --out <dir> [--langs en,es] [--pseudo]'); process.exit(2); }
const base = String(args.base || 'https://samplesize.org/scope/').replace(/\/?$/, '/');
const langs = [...new Set(String(args.langs || 'en,' + lang).split(','))];
if(langs.some(c=>!LANGS[c]) || !langs.includes(lang)) throw new Error('Invalid or incomplete language list');
if(fs.existsSync(outDir) && !args.replace) throw new Error('Build destination must be new; never overwrite a qualified build (or pass --replace)');
const L = LANGS[lang]; if (!L) { console.error('unknown language ' + lang); process.exit(2); }
// Numbers: #749 made every machine read independent of the printed format. SCOPE_NUM_LOCALE (the locale of the page's own
// toLocaleString calls) may only print exactly as en-US does (es-MX, ja-JP, zh, ko, he, th, ...); a language whose readers would misread
// it (a decimal comma: fr, it, de, ...) sets resources.numberFormat instead (lib/numfmt.mjs, ../i18n-number-format/): the page then
// prints point-space or the native format, and its number fields read a decimal comma (the browsers' own number fields do not: Chrome
// with an English interface reads "0,05" as 5).
const sameAsEnUS = (loc) => { try { const f = (l) => new Intl.NumberFormat(l, { maximumFractionDigits: 3 }).format(-12345.678) + '|' + new Intl.NumberFormat(l, { maximumFractionDigits: 3 }).format(1234567.891) + '|' + new Intl.NumberFormat(l).format(0.05) + '|' + (0.5).toLocaleString(l, { style: 'percent' }); return f(loc) === f('en-US'); } catch (e) { return false; } };
const numLocale = args['num-locale'] || (sameAsEnUS(L.numLocale) ? L.numLocale : 'en-US');
if (!sameAsEnUS(numLocale)) throw new Error(`Number locale ${numLocale} prints numbers differently from en-US; the code formats in English: set the language's format with resources.numberFormat (point-space or native) instead`);
// the language's number format (lib/numfmt.mjs): null keeps the English format; it needs the English source patched by patch-number-format.mjs
const numFmt = (() => { const d = args['termbase-dir'] || path.join(path.dirname(new URL(import.meta.url).pathname), 'termbase'); let r = {};
  try { r = JSON.parse(fs.readFileSync(path.join(d, lang + '.json'), 'utf8')).resources || {}; } catch (e) { r = {}; }
  return numberFormatConfig(lang, L, r, args); })();
// point-space: the page's own locale constant is a tag of its own that prints exactly like en-US, so the formatter (a wrapper of
// toLocaleString keyed on SCOPE_NUM_LOCALE) changes the page's calls and nothing that passes 'en-US' itself
const numLocaleOut = (numFmt && numFmt.mode === 'point-space') ? 'en-US-u-nu-latn' : numLocale;
if (!sameAsEnUS(numLocaleOut)) throw new Error(`Number locale ${numLocaleOut} prints numbers differently from en-US`);
const t0 = Date.now();
const src = fs.readFileSync(srcPath, 'utf8');
const originalScripts = syntaxCheck(src);
const { units } = extractUnits(src);
const tm = args.tm && fs.existsSync(args.tm) ? JSON.parse(fs.readFileSync(args.tm, 'utf8')).units || {} : {};

// --- pseudo-localization ------------------------------------------------------------------------------------------------
const ACC = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', c: 'ç', n: 'ñ', y: 'ý', s: 'š', z: 'ž' };
// --pseudo --tag-keys: each unit shows its key before its English text (⟪key⟫text), so a test can tell which units a region of the page
// renders (tools that pick the units of a register set, such as the methods paragraph, check their static list against it)
const tagKey = (key, text) => '\u27ea' + key + '\u27eb' + text;
function pseudo(text) {
  if (args['pseudo-rtl']) return pseudoRtl(text, args['pseudo-script'] || 'hebr');
  // letters outside codes, tags and entities; then about 30% longer
  const parts = text.split(/(<\/?g\d+>|<x\d+\/>|⟦\d+⟧|<[^>]+>|&#?\w+;)/);
  let words = 0;
  const out = parts.map((p, i) => (i % 2 ? p : p.replace(/[A-Za-z]/g, (ch) => ACC[ch] || ch).replace(/\S+/g, (w) => { words++; return words % 3 === 0 ? w + '·' + w.slice(0, Math.ceil(w.length / 2)) : w; }))).join('');
  return '⁅' + out + '⁆';
}

// --- apply the TM ---------------------------------------------------------------------------------------------------------
const pseudoKeys = args['pseudo-keys'] ? new Set(JSON.parse(fs.readFileSync(args['pseudo-keys'], 'utf8'))) : null;
// #752: the page's plural table, { key: { category: form } } (a form's {k} is the site's value k), from every plural unit built in
const pluralTable = {};
const pluralBuilt = (u, forms) => {
  const t = {};
  for (const [k, f] of Object.entries(forms)) t[k] = expandTags(f, u.codes || {}).replace(/⟦(\d+)⟧/g, '{$1}');
  pluralTable[u.tableKey || u.key] = t;   // a reviewer's context variant for one place gets an entry of its own
  return formatPlural(forms);
};
// a pseudo plural: every category this language needs, each the English form it stands for with the category in front ("⁅[few] ⟦0⟧
// cases⁆"), so a test reads which form the page chose for a count
const pseudoPlural = (u) => {
  const src = parsePlural(u.text).forms, forms = {};
  for (const k of requiredKeys(u, lang)) { const f = (k === '=1' ? src['=1'] : (k === 'one' && src.one != null ? src.one : src.other)); forms[k] = args['pseudo-rtl'] ? pseudoRtl(f, args['pseudo-script'] || 'hebr') : '⁅[' + k + '] ' + f + '⁆'; }
  return pluralBuilt(u, forms);
};
const stats = { units: units.length, translated: 0, missing: 0, stale: 0, invalid: 0 };
const missing = [], invalid = [];
const get = (u) => {
  if (lang === 'en') return null;
  if (args.pseudo) {
    if (pseudoKeys && !pseudoKeys.has(u.key)) return null;   // --pseudo-keys: pseudo-localize only these units (bisecting a breakage)
    stats.translated++; if (u.kind === 'plural') return pseudoPlural(u); return args['tag-keys'] ? tagKey(u.key, u.text) : staticNumbers(numFmt, pseudo(u.text), 'page');
  }
  const e = tm[ctxKeyOf(u)] || tm[u.key];   // a context variant first (a reviewer's choice for one place), then the shared translation
  if (!e) { stats.missing++; missing.push(u.key); return null; }
  if (norm(e.en) !== norm(u.text)) { stats.stale++; missing.push(u.key); return null; }
  const errs = validateUnit(u, e.tr, { lang });
  if (errs.length) { stats.invalid++; invalid.push({ key: u.key, errs }); return null; }
  stats.translated++;
  if (e.review_blocked) { stats.review_blocked = (stats.review_blocked || 0) + 1; } else if (!e.reviewed_at) { stats.unreviewed = (stats.unreviewed || 0) + 1; }   // qualification evidence (not a build gate)
  if (u.kind === 'plural') {   // #752: typography form by form, and the forms into the page's plural table
    if (tm[ctxKeyOf(u)]) u.tableKey = ctxKeyOf(u);
    const P = parsePlural(e.tr).forms, src = parsePlural(u.text).forms, forms = {};
    for (const [k, f] of Object.entries(P)) forms[k] = staticNumbers(numFmt, typography(lang, f, k === '=1' ? src['=1'] : src.other), 'page');
    return pluralBuilt(u, forms);
  }
  return staticNumbers(numFmt, typography(lang, e.tr, u.text), 'page');
};
let out = renderSource(src, units, get);
if(!args.draft && !args.pseudo && (stats.missing || stats.stale || stats.invalid)) throw new Error('Incomplete translation: ' + JSON.stringify(stats));

// --- page-level changes ---------------------------------------------------------------------------------------------------
const changes = [];
function rep(re, to, label, { optional = false } = {}) {
  const before = out; let n = 0;
  out = out.replace(re, (...m) => { n++; return typeof to === 'function' ? to(...m) : to.replace(/\$(\d)/g, (_, d) => (m[+d] == null ? '' : m[+d])); });   // $1 as in String.replace
  changes.push({ label, count: n });
  if (!n && !optional) throw new Error('builder: expected to change ' + label + ' but found nothing');
  return before !== out;
}
const pageUrl = lang === 'en' ? base : base + L.path;
rep(/<html lang="en">/, `<html lang="${L.htmlLang}"${L.dir === 'rtl' ? ' dir="rtl"' : ''}${args.pseudo ? ' data-pseudo="1"' : ''}>`, 'html lang');
// #790 (zh agent N2): a language whose <html lang> names another language's subtag (yue: zh-Hant-HK) marks the page's tour loader with
// data-tour-lang, which the tour engine reads before <html lang>; both script elements the loader creates (http and file://)
if (L.tourLang && L.tourLang !== String(L.htmlLang).toLowerCase().split('-')[0]) {
  rep(/\b([fs])\.src = SRC; \1\.async = true;/g, (m, v) => `${v}.src = SRC; ${v}.setAttribute('data-tour-lang', ${JSON.stringify(L.tourLang)}); ${v}.async = true;`, 'the tour loader\'s language (data-tour-lang)');
}
// scope-fix:rtl (#790, fonts): the page embeds the Latin, Latin Extended, Greek and Vietnamese subsets of its three fonts (#726); a Cyrillic
// language (ru, uk) also gets their Cyrillic subsets (fonts/scope-fonts.css, the same files Google Fonts served: about 100 KB, base64 about
// 133 KB), embedded in its own page only, so its text keeps the page's fonts instead of a system fallback. --fonts-dir: the release's fonts/
// (default: fonts/ beside --source). Hebrew and Chinese take the system font stacks of the source's scope-i18n-layout sheet.
if (L.script === 'Cyrl' && /<style id="scope-fonts">/.test(out)) {
  const fdir = args['fonts-dir'] || path.join(path.dirname(path.resolve(srcPath)), 'fonts');
  const cssFile = path.join(fdir, 'scope-fonts.css');
  if (!fs.existsSync(cssFile)) throw new Error(`a Cyrillic page needs the release's fonts: ${cssFile} not found (pass --fonts-dir <release>/fonts)`);
  const faces = (fs.readFileSync(cssFile, 'utf8').match(/@font-face\s*\{[^}]*\}/g) || []).filter((r) => /url\([^)]*-cyrillic(-ext)?\.[0-9a-f]+\.woff2\)/.test(r));
  if (faces.length !== 8) throw new Error(`expected the 8 Cyrillic faces in ${cssFile}, found ${faces.length}`);
  const inl = faces.map((r) => r.replace(/url\(([^)]+\.woff2)\)/, (m, f) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(fdir, f)).toString('base64') + ')').replace(/\s*\n\s*/g, ''));
  rep(/(<style id="scope-fonts">[\s\S]*?)(<\/style>)/, (m, a, z) => a + '/* scope-fix:rtl: the Cyrillic subsets (language build) */\n' + inl.join('\n') + '\n' + z, 'the Cyrillic font subsets');
}
rep(/<meta property="og:locale" content="en_US">/, `<meta property="og:locale" content="${L.ogLocale}">`, 'og:locale');
rep(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${pageUrl}">`, 'canonical');
rep(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${pageUrl}">`, 'og:url');
rep(/("inLanguage":\s*)"en"/, `$1"${L.htmlLang}"`, 'json-ld inLanguage');
rep(/("url":\s*)"https:\/\/samplesize\.org\/scope\/"/, `$1"${pageUrl}"`, 'json-ld url');
// hreflang: every version lists itself and all the others, plus x-default (the English page at the base)
const alt = langs.map((c) => `<link rel="alternate" hreflang="${LANGS[c].hreflang}" href="${c === 'en' ? base : base + LANGS[c].path}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${base}">`;
out = out.replace(/\n<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
rep(/(<link rel="canonical" href="[^"]*">)/, `$1\n${alt}`, 'hreflang alternates');
if (lang !== 'en') {
  // shared files one folder up; the manual too, unless the language has its own (build-manual.mjs, at <lang>/manual/)
  if (!args['own-manual']) {
    rep(/href="manual\//g, 'href="../manual/', 'manual links');
    rep(/'\.\/manual\/index\.html'/g, "'../manual/index.html'", 'manual probe');
  }
  rep(/href="llms\.txt"/g, 'href="../llms.txt"', 'llms.txt links');
  // the legacy archive sits at the site root: a source with scope-fix:legacy-probe (93.40) names it by its root path, the same from every
  // folder, and needs no rewrite; an older source named it relative to /scope/, one more folder up from /scope/<lang>/
  rep(/'\.\.\/legacy\/scope\/index\.html'/g, "'../../legacy/scope/index.html'", 'legacy archive probe', { optional: true });
  rep(/href="\.\.\/legacy\/scope\/"/g, 'href="../../legacy/scope/"', 'legacy archive link', { optional: true });
  if (!/'(?:\.\.\/\.\.\/|\/)legacy\/scope\/index\.html'/.test(out)) throw new Error('builder: the legacy archive probe names neither the root path nor ../../');
  rep(/'\.\/scope-release-notes\.json'/g, "'../scope-release-notes.json'", 'release notes');
  rep(/var SRC = '\.\/tour\/scope-tour\.js'/g, "var SRC = '../tour/scope-tour.js'", 'tour loader');
}
// the version check (#691, #727): the language folders are the calculator's official address too (silent when up to date), on the site
// and on the mirror; without this a page at /scope/es/ counted as "elsewhere" and asked the reader before checking
{
  const codes = langs.filter((c) => c !== 'en').map((c) => LANGS[c].path.replace(/\/$/, ''));
  const alt = codes.length ? '|\\/(?:' + codes.join('|') + ')(?:\\/|\\/index\\.html)?' : '';
  // the pattern as released, or as an English source that already lists the language folders writes it (D3, english-languages.mjs): both
  // become this build's own form, so a build of the English page from such a source is a fixpoint
  rep(/\/\^\\\/scope\(\\\/\|\\\/index\\\.html(?:\|\\\/\(\?:[a-z|-]+\)\(\?:\\\/\|\\\/index\\\.html\)\?)?\)\?\$\/\.test\(p\)/g, () => '/^\\/scope(\\/|\\/index\\.html' + alt + ')?$/.test(p)', 'version check: language folders are official');
}
// a preview (--preview-prefix /some/path/): no version check at all there (the preview is not a release)
if (args['preview-prefix']) {
  const pre = String(args['preview-prefix']).replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
  rep(/(if \(q\.get\('embed'\) === 'mcp'\) return 'bypass';)/, `$1\n    if (/^${pre}/.test(location.pathname || '')) return 'bypass';   // a preview copy (build.mjs --preview-prefix)`, 'version check: preview bypass');
  // the legacy archive is the site's own (/legacy/scope/), not a folder beside the preview: a relative probe would ask for a file that
  // is not there (a 404 line in the console of every preview page)
  rep(/'(?:\.\.\/)+legacy\/scope\/index\.html'/g, "'/legacy/scope/index.html'", 'legacy archive probe (preview: the site root)', { optional: true });
  rep(/href="(?:\.\.\/)+legacy\/scope\/"/g, 'href="/legacy/scope/"', 'legacy archive link (preview: the site root)', { optional: true });
}
// the one locale of the page's numbers (only when the source has been given SCOPE_NUM_LOCALE)
rep(/var SCOPE_NUM_LOCALE = '[^']*';/, `var SCOPE_NUM_LOCALE = '${numLocaleOut}';`, 'number locale');
// the number format and the field reader (only when the language sets one; the English source must carry the hook)
if (numFmt) {
  if (!/var SCOPE_NUM_FORMAT = \{ mode: 'en' \};/.test(out)) throw new Error(`Number format ${numFmt.mode} needs the English source patched by i18n-number-format/patch-number-format.mjs (SCOPE_NUM_FORMAT not found)`);
  rep(/var SCOPE_NUM_FORMAT = \{ mode: 'en' \};/, () => 'var SCOPE_NUM_FORMAT = ' + JSON.stringify(numFmt) + ';', 'number format ' + numFmt.mode);
}
// #752: the language's plural forms, in its CLDR categories, and the locale whose rules choose among them (the page's html lang); a source
// without the plural helper has nothing to fill. Written for every language, even with no plural form: the list helper (_i18n_andList,
// patch-joiners.mjs) reads its locale.
if (lang !== 'en') rep(/var _I18N_PLURALS = null;/, () => 'var _I18N_PLURALS = ' + JSON.stringify({ lang: L.htmlLang, forms: pluralTable }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + ';', 'plural forms', { optional: true });
// the language table of the selector (i18n-lang-selector/patch-lang-selector.mjs; or of the retired add-switcher.mjs): every language of
// this build, of which the page shows only those it can reach (the site's languages.json over http, the pages themselves on file://);
// the button carries the page's own language name from the first paint
{
  const sel = /<script id="scope-lang-selector">/.test(out);
  rep(/var SCOPE_LANGS = \[[^\]]*\];/, () => 'var SCOPE_LANGS = ' + JSON.stringify(orderLangs(langs).map((c) => (sel ? { code: c, name: LANGS[c].name, lang: LANGS[c].htmlLang, hreflang: LANGS[c].hreflang, dir: LANGS[c].dir, latin: LANGS[c].latin } : { code: c, name: LANGS[c].name, path: c === 'en' ? '' : LANGS[c].path, hreflang: LANGS[c].hreflang, dir: LANGS[c].dir, latin: LANGS[c].latin }))).replace(/</g, '\\u003c') + ';', 'selector languages', { optional: !sel });
  if (sel) rep(/\)\('calculator', [01]\);<\/script>/, () => `)('calculator', ${langs.length > 1 ? 1 : 0});</script>`, 'selector head: built with other languages');
  if (sel) rep(/(id="langBtnName" translate="no" lang=")en(">)English(<\/span>)/, () => `id="langBtnName" translate="no" lang="${L.htmlLang}">${LANGS[lang].name}</span>`, 'selector button: the page\u0027s language');
}

// --- language resources (#749): every build knows every listed language's words for the few inputs the code reads -------------
// (1) the pilot-provenance default: a plan saved in any listed language opens as illustrative in every other one;
// (2) the margin-unit words that mean percentage points; (3) the offer line of each language (in that language).
const tbDir = args['termbase-dir'] || path.join(path.dirname(new URL(import.meta.url).pathname), 'termbase');
const tbOf = (c) => { try { return JSON.parse(fs.readFileSync(path.join(tbDir, c + '.json'), 'utf8')); } catch (e) { return null; } };
const tmOf = (c) => { if (c === lang) return tm; if (!args.tms) return {}; const f = String(args.tms).replace(/\{lang\}/g, c); try { return JSON.parse(fs.readFileSync(f, 'utf8')).units || {}; } catch (e) { return {}; } };
const PILOT_EN = 'Illustrative default set; not pilot data';
const resources = { pilot: [], pct: [], offers: {}, missing: [] };
for (const c of langs) {
  if (c === 'en') continue;
  const e = tmOf(c)[keyOf(PILOT_EN)];
  if (args.pseudo && c === lang) resources.pilot.push(args['tag-keys'] ? tagKey(keyOf(PILOT_EN), PILOT_EN) : pseudo(PILOT_EN));   // the pseudo page shows its pseudo default: it must count as illustrative too
  // the list must hold the text exactly as that language's page shows it, after its typography (French: U+202F before ;), or the
  // code no longer recognises its own default (the French lead's parity run: 8 reader-study designs lost the illustrative flag)
  else if (e && norm(e.en) === norm(PILOT_EN) && e.tr) resources.pilot.push(typography(c, e.tr, PILOT_EN)); else resources.missing.push(c + ': pilot default');
  const tb = tbOf(c), r = (tb && tb.resources) || {};
  if (Array.isArray(r.pctUnitWords) && r.pctUnitWords.length) resources.pct.push(...r.pctUnitWords); else resources.missing.push(c + ': percentage-point words');
  if (r.offer && r.go && r.no) resources.offers[c] = { offer: r.offer, go: r.go, no: r.no };   // else lib/lang-offers.json has it (below)
}
// an English source that already carries the listed languages' defaults (D3) has the extended form: both forms become this build's own
const PILOT_RE = /var _V9339_PILOT_ILLUS_TEXTS = \[_V9276_PILOT_ILLUS_TEXT\](?:\.concat\(\[(?:"(?:[^"\\\n]|\\.)*",?)*\]\))?;/;
if (resources.pilot.length) rep(PILOT_RE, () => 'var _V9339_PILOT_ILLUS_TEXTS = [_V9276_PILOT_ILLUS_TEXT].concat(' + JSON.stringify(resources.pilot).replace(/</g, '\\x3c') + ');', 'pilot-provenance defaults');
else rep(PILOT_RE, 'var _V9339_PILOT_ILLUS_TEXTS = [_V9276_PILOT_ILLUS_TEXT];', 'pilot-provenance defaults (none listed)', { optional: true });
const reEsc = (w) => String(w).replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const PCT_RE = /var _V9339_PCT_UNIT_RE = \/percentage point(?:\|[^\n]*?)?\/i;/;   // as released, or extended by an English source (D3)
if (resources.pct.length) rep(PCT_RE, () => 'var _V9339_PCT_UNIT_RE = /percentage point|' + resources.pct.map(reEsc).join('|') + '/i;', 'percentage-point words');
else rep(PCT_RE, 'var _V9339_PCT_UNIT_RE = /percentage point/i;', 'percentage-point words (none listed)', { optional: true });
{
  const m = /var SCOPE_LANG_OFFERS_NOTRANSLATE = (\{.*?\});\n/.exec(out);
  // the suggester's lines of all 27 languages (lib/lang-offers.json; a termbase's resources win), whatever this build lists: a page shows the
  // line of any language it can reach
  if (m) { const o = offersTable(tbDir); for (const c of langs) if (!o[c]) resources.missing.push(c + ': offer line'); rep(/var SCOPE_LANG_OFFERS_NOTRANSLATE = \{.*?\};\n/, () => 'var SCOPE_LANG_OFFERS_NOTRANSLATE = ' + JSON.stringify(o).replace(/</g, '\\x3c') + ';\n', 'offer lines'); }
}
// (5) register variants (lib/register-sets.mjs): a text that a register set's paragraph takes from code which also writes the interface (one
// line of code serves both places) prints the interface wording; its TM entry "<key>@register:<set>" holds the set's wording, which the
// page applies to the set's finished HTML at run time: the interface wording becomes a pattern (its holes and codes, kept in the same order
// by the variant, match anything), rebuilt with the set's wording around the same values. Applied before the labels below, which then
// rewrite pattern and page alike. Main thread only: the set's root function is wrapped, nothing in compute_n_kernel changes.
{
  const tbR = (tbOf(lang) || {}).registers || {};
  const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&amp;/g, '&(?:amp;)?').replace(/"/g, '(?:"|&quot;)');
  const TOK = /(⟦\d+⟧|<\/?g\d+>|<x\d+\/>)/;
  const unitOf = new Map(units.map((u) => [u.key, u]));
  const bySet = {}, skipped = [];
  for (const [k, e] of Object.entries(lang === 'en' || args.pseudo ? {} : tm)) {
    const m = /^([0-9a-f]{12})@register:([\w-]+)$/.exec(k); if (!m || !tbR[m[2]] || !SET_CONFIG[m[2]]) continue;
    const base = tm[m[1]], u = unitOf.get(m[1]);
    if (!u || !base || !e || norm(base.en) !== norm(u.text) || norm(e.en) !== norm(u.text) || !e.tr || e.tr === base.tr) continue;
    const errs = validateUnit(u, e.tr, { lang }); if (tbR[m[2]].forbid && new RegExp(tbR[m[2]].forbid, 'u').test(e.tr)) errs.push('forbidden form');
    if (errs.length) { skipped.push({ key: k, why: errs.join('; ') }); continue; }
    const a = typography(lang, base.tr, u.text).split(TOK), b = typography(lang, e.tr, u.text).split(TOK);
    if (a.filter((x, i) => i % 2).join('|') !== b.filter((x, i) => i % 2).join('|')) { skipped.push({ key: k, why: 'holes or codes in another order than the interface wording' }); continue; }
    let lo = 0, hi = a.length - 1;
    while (lo < hi && a[lo] === '' && b[lo] === '') lo += 2;
    while (hi > lo && a[hi] === '' && b[hi] === '') hi -= 2;
    if (a[lo] === '' || a[hi] === '') { skipped.push({ key: k, why: 'the set wording adds text before the first or after the last hole' }); continue; }
    let re = '', parts = [], g = 0, anchor = '';
    for (let i = lo; i <= hi; i++) { if (i % 2) { re += '([\\s\\S]{0,800}?)'; parts.push(++g); } else { re += reEsc(a[i]); if (b[i]) parts.push(b[i]); for (const run of a[i].split(/&amp;|[&"<>]/)) if (run.length > anchor.length) anchor = run; } }
    // anchor: the longest run of literal text in the interface wording; found more often in the paragraph than the pattern matched = a miss
    if (anchor.length < 8) { skipped.push({ key: k, why: 'no literal run of 8 characters to detect a miss with' }); continue; }
    (bySet[m[2]] = bySet[m[2]] || []).push([re, parts, anchor]);
  }
  for (const [set, list] of Object.entries(bySet)) {
    list.sort((x, y) => y[0].length - x[0].length);   // the longest wording first
    for (const root of SET_CONFIG[set].roots) {
      const head = new RegExp('function ' + root + '\\(([^)]*)\\)\\s*\\{', 'g');
      if ((out.match(head) || []).length !== 1) throw new Error('builder: register set ' + set + ': expected one definition of ' + root);
      const data = JSON.stringify(list).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
      rep(head, (all, params) => `var _V9339_REGISTER_${set} = ${data};   // build.mjs: register variants of the set "${set}"
// all or nothing: a wording printed but not rewritten (its anchor found more often than its pattern matched), or an error, returns the
// paragraph unchanged; window._v9339_registerStats counts calls, replacements, misses, errors and unchanged paragraphs (tests read it)
function _v9339_registerApply(html, list) {
  var src = String(html == null ? '' : html), out = src, n = 0, miss = 0, err = 0;
  try { for (var i = 0; i < list.length; i++) { var parts = list[i][1], anchor = list[i][2], hits = 0;
    out = out.replace(new RegExp(list[i][0], 'g'), function () { var a = arguments, o = ''; hits++; for (var j = 0; j < parts.length; j++) o += (typeof parts[j] === 'number') ? a[parts[j]] : parts[j]; return o; });
    if (anchor) { var present = src.split(anchor).length - 1; if (present > hits) miss += present - hits; }
    n += hits; } } catch (e) { err = 1; }
  try { var st = window._v9339_registerStats || (window._v9339_registerStats = { calls: 0, replacements: 0, misses: 0, errors: 0, unchanged: 0, last: null });
    st.calls++; st.misses += miss; st.errors += err; if (miss || err) st.unchanged++; else st.replacements += n; st.last = { replacements: (miss || err) ? 0 : n, misses: miss, error: !!err }; } catch (e2) { /* no window */ }
  return (miss || err) ? src : out;
}
function ${root}(${params}) { return _v9339_registerApply(_v9339_reg${root}(${params}), _V9339_REGISTER_${set}); }
function _v9339_reg${root}(${params}) {`, 'register variants ' + set + ' (' + list.length + ')');
    }
  }
  if (skipped.length) changes.push({ label: 'register variants skipped', count: skipped.length, skipped });
}
// (4) the language's fixed labels that code writes as program text (the extractor leaves them: they carry no words), e.g. "95% UI";
// a map in the termbase's resources.labels, applied to the whole page (no code reads these labels back since #749; verified per label)
{
  const r = ((tbOf(lang) || {}).resources || {}).labels || {};
  // never inside the references (section 09 and the methods' reference table, whose titles are quoted as published)
  const guard = (o, f) => { const keep = []; const masked = o.replace(/id="section-09"[\s\S]*?id="section-10"|window\._v9231_REFS = \{[^\n]*/g, (m) => { keep.push(m); return '\u0000REF' + (keep.length - 1) + '\u0000'; }); return f(masked).replace(/\u0000REF(\d+)\u0000/g, (m, i) => keep[+i]); };
  for (const [from, to] of Object.entries(r)) { if (!from || !to || from === to) continue; let n = 0; out = guard(out, (o) => { n = o.split(from).length - 1; return o.split(from).join(to); }); changes.push({ label: 'label ' + from + ' -> ' + to, count: n }); }
}
{
  const lab = (((tbOf(lang) || {}).resources || {}).labels || {})['95% UI'];
  const HTML_EN = "return lead + num + '% <span class=\"scope-ui-abbr\" data-tip=\"Uncertainty interval\">UI</span>' + trail;";
  const PLAIN_EN = "return (lead + num + '% UI' + trail);";
  if (lab && lab !== '95% UI' && lang !== 'en') {
    if (!/95/.test(lab)) throw new Error('resources.labels["95% UI"] must contain 95');
    const plainT = lab.replace('95', '{num}'), abbr = lab.replace(/95\s*%/, '').trim();
    const tipE = tm[keyOf('Uncertainty interval')], tip = (tipE && tipE.tr) || 'Uncertainty interval';
    const htmlT = abbr ? plainT.replace(abbr, '<span class="scope-ui-abbr" data-tip="' + tip.replace(/"/g, '&quot;') + '">' + abbr + '</span>') : plainT;
    const q = (t) => "'" + t.replace(/\\/g, '\\\\').replace(/'/g, '\\u0027').replace(/</g, '\\x3c') + "'";
    const js = (t) => { const [a, b] = t.split('{num}'); return [a ? q(a) : null, 'num', b ? q(b) : null].filter(Boolean).join(' + '); };
    rep(HTML_EN, () => 'return lead + ' + js(htmlT) + ' + trail;', 'interval label (lifted, html)');
    rep(PLAIN_EN, () => 'return (lead + ' + js(plainT) + ' + trail);', 'interval label (lifted, plain)');
  }
}
// scripts without spaces (the Japanese lead's screenshots): keep phrases whole at a line end (Chrome's auto-phrase, Japanese only) and
// lining figures, so a 1 inside Japanese text no longer reads as "ı" in the serif's old-style figures; English pages are untouched
if (['Jpan', 'Hans', 'Hant', 'Kore'].includes(L.script)) {
  const css = '<style id="scope-i18n-cjk">' + (L.script === 'Jpan' ? 'html:lang(ja) body{word-break:auto-phrase}' : '') + 'html:lang(' + L.htmlLang + ') body{font-variant-numeric:lining-nums}</style>';
  rep(/<\/head>/, () => css + '\n</head>', 'CJK line breaking and figures');
}
if (args.noindex) {   // the page's own robots meta (index,follow) becomes noindex, nofollow; one is added if the page has none
  if (/<meta name="robots" content="[^"]*">/.test(out)) rep(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, nofollow">', 'noindex (preview)');
  else rep(/(<meta charset="[^"]*">)/i, '$1\n<meta name="robots" content="noindex, nofollow">', 'noindex (preview)');
}
// the head must still be sound: one canonical, the hreflang set, valid JSON-LD, no stray replacement text
{
  const head = out.slice(0, out.indexOf('</head>'));
  const canon = (head.match(/<link rel="canonical" href="([^"]*)">/g) || []).length;
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head);
  let ldOk = false; try { const j = JSON.parse(ld[1]); ldOk = j.inLanguage === L.htmlLang; } catch (e) { ldOk = false; }
  if (canon !== 1 || !ldOk || /(^|>)\s*\$\d/.test(head)) throw new Error(`builder: head check failed (canonical ${canon}, JSON-LD ${ldOk ? 'ok' : 'invalid or wrong inLanguage'})`);
}
if(syntaxCheck(out) !== originalScripts) throw new Error('Executable script count changed');
let minBytes = null, min = null;
if (!args['no-minify']) {
  min = await minify(out, { collapseWhitespace: true, removeComments: true, minifyJS: true, minifyCSS: true });
  if(syntaxCheck(min) !== originalScripts) throw new Error('Minified executable script count changed');
  minBytes = Buffer.byteLength(min);
}
const report = {
  lang, pseudo: !!args.pseudo, source: path.basename(srcPath), source_sha256: crypto.createHash('sha256').update(src).digest('hex'),
  num_locale: numLocaleOut, number_format: numFmt, resources: { pilot: resources.pilot.length, pct_words: resources.pct.length, offers: Object.keys(resources.offers), missing: resources.missing },
  stats, plural_units: Object.keys(pluralTable).length, changes, missing_sample: missing.slice(0, 40), invalid: invalid.slice(0, 40),
  bytes: { readable: Buffer.byteLength(out), minified: minBytes }, seconds: (Date.now() - t0) / 1000,
};
report.qualification = 'mechanical-checks-only; semantic and human translation review still required';
fs.mkdirSync(path.dirname(path.resolve(outDir)),{recursive:true});
if (fs.existsSync(outDir) && args.replace) {   // keep one previous build beside the new one
  const parent = path.dirname(path.resolve(outDir)), nm = path.basename(path.resolve(outDir));
  for (const f of fs.readdirSync(parent)) if (f.startsWith(nm + '.prev-')) fs.rmSync(path.join(parent, f), { recursive: true, force: true });
  fs.renameSync(outDir, path.join(parent, nm + '.prev-' + new Date().toISOString().replace(/[:.]/g, '-')));
}
const stage=fs.mkdtempSync(path.join(path.dirname(path.resolve(outDir)),'.locale-stage-'));
try {
 fs.writeFileSync(path.join(stage,`pathology-ai-sample-size-calculator.${lang}.html`),out);
 if(min !== null) fs.writeFileSync(path.join(stage,'index.html'),min);
 fs.writeFileSync(path.join(stage,'build-report.json'),JSON.stringify(report,null,1));
 fs.renameSync(stage,outDir);
} catch(e) { fs.rmSync(stage,{recursive:true,force:true}); throw e; }
console.log(JSON.stringify({ lang, pseudo: !!args.pseudo, stats, bytes: report.bytes, seconds: report.seconds }));

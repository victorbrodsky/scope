#!/usr/bin/env node
// Build one language version of the user manual (manual/index.html) from the English manual and that language's manual TM.
//
//   node build-manual.mjs --source <manual/index.html> --lang es --tm <es.manual.tm.json> --out <dir> [--langs en,es]
//                         [--base https://samplesize.org/scope/] [--termbase-dir <dir>] [--noindex] [--draft] [--replace]
//
// Output: <dir>/index.html (the manual has no minified form) and <dir>/build-report.json. A language manual is served at
// <base><lang>/manual/, beside its calculator at <base><lang>/; English stays at <base>manual/.
//
// What it changes, and nothing else:
//   - every unit the TM holds a valid translation for (the same extraction, keys and checks as the calculator);
//   - <html lang/dir>, og:locale, the canonical and og:url addresses, JSON-LD inLanguage and url, hreflang alternates for every language;
//   - the addresses that are not the manual's own: LICENSE.txt and the release-notes probe live in the English manual's folder and at
//     the site root (two folders up), while "../" (the calculator, its ?tour and #release-notes) is the language's own calculator;
//   - the language selector of i18n-lang-selector/patch-lang-selector.mjs (when the English manual carries it): its table lists every
//     language of --langs (the page shows only those whose manual it can reach), its offer lines come from each termbase's resources
//     (offer, go, no; --termbase-dir), and its button names the manual's own language from the first paint;
//   - --noindex: a preview (the robots meta says noindex, nofollow).
// English (--lang en) is built too: it gains only the selector's table and the hreflang alternates.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse as parseHTML } from 'parse5';
import * as acorn from 'acorn';
import { extractUnits, renderSource, norm, keyOf, ctxKeyOf } from './lib/units.mjs';
import { validateUnit } from './lib/validate.mjs';
import { typography } from './lib/typography.mjs';
import { numberFormatConfig, staticNumbers } from './lib/numfmt.mjs';
import { offersTable } from './lib/lang-offers.mjs';
import { LANGS, orderLangs } from './lib/langs.mjs';
import { pseudoRtl } from './lib/pseudo-rtl.mjs';   // scope-fix:rtl: --pseudo-rtl (a layout review without a TM)

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const lang = args.lang, srcPath = args.source, outDir = args.out;
if (!lang || !srcPath || !outDir) { console.error('usage: node build-manual.mjs --source <manual/index.html> --lang <code> --tm <tm.json> --out <dir> [--langs en,es]'); process.exit(2); }
const L = LANGS[lang]; if (!L) { console.error('unknown language ' + lang); process.exit(2); }
// the language's number format (lib/numfmt.mjs, from the termbase's resources.numberFormat or --number-format): the manual has no runtime,
// so its numbers are converted here in either format
const numFmt = (() => { const d = args['termbase-dir'] || path.join(path.dirname(new URL(import.meta.url).pathname), 'termbase'); let r = {};
  try { r = JSON.parse(fs.readFileSync(path.join(d, lang + '.json'), 'utf8')).resources || {}; } catch (e) { r = {}; }
  return numberFormatConfig(lang, L, r, args); })();
const base = String(args.base || 'https://samplesize.org/scope/').replace(/\/?$/, '/');
const langs = [...new Set(String(args.langs || 'en,' + lang).split(','))];
if (langs.some((c) => !LANGS[c]) || !langs.includes(lang)) throw new Error('Invalid or incomplete language list');
if (fs.existsSync(outDir) && !args.replace) throw new Error('Build destination must be new (or pass --replace)');
const t0 = Date.now();
const src = fs.readFileSync(srcPath, 'utf8');
function scriptCount(html) {
  let n = 0;
  (function visit(el) {
    if (el.nodeName === 'script') {
      const type = (el.attrs || []).find((a) => a.name === 'type')?.value || '';
      const code = (el.childNodes || []).map((x) => x.value || '').join('');
      if (type === 'application/ld+json') { JSON.parse(code); n++; }
      else if (!type || /javascript|module/.test(type)) { if (code.trim()) { acorn.parse(code, { ecmaVersion: 'latest' }); n++; } }
    }
    for (const c of el.childNodes || []) visit(c);
  })(parseHTML(html));
  return n;
}
const scripts0 = scriptCount(src);
const { units } = extractUnits(src);
const tm = args.tm && fs.existsSync(args.tm) ? JSON.parse(fs.readFileSync(args.tm, 'utf8')).units || {} : {};
// --page-tm (the page's TM) is no longer read: the static language line that used its word "Language" is replaced by the selector

const stats = { units: units.length, translated: 0, missing: 0, stale: 0, invalid: 0 };
const missing = [], invalid = [];
const get = (u) => {
  if (args['pseudo-rtl'] && lang !== 'en') { stats.translated++; return pseudoRtl(u.text, args['pseudo-script'] || 'hebr'); }   // scope-fix:rtl
  if (lang === 'en') return null;
  const e = tm[ctxKeyOf(u)] || tm[u.key];
  if (!e) { stats.missing++; missing.push(u.key); return null; }
  if (norm(e.en) !== norm(u.text)) { stats.stale++; missing.push(u.key); return null; }
  const errs = validateUnit(u, e.tr, { lang });
  if (errs.length) { stats.invalid++; invalid.push({ key: u.key, errs }); return null; }
  stats.translated++;
  if (e.review_blocked) { stats.review_blocked = (stats.review_blocked || 0) + 1; } else if (!e.reviewed_at) { stats.unreviewed = (stats.unreviewed || 0) + 1; }   // qualification evidence (not a build gate)
  return staticNumbers(numFmt, typography(lang, e.tr, u.text), 'manual');
};
let out = renderSource(src, units, get);
if (!args.draft && (stats.missing || stats.stale || stats.invalid)) throw new Error('Incomplete translation: ' + JSON.stringify(stats) + ' (first missing: ' + missing.slice(0, 5).join(', ') + ')');

const changes = [], missingOffers = [];
function rep(re, to, label, { optional = false } = {}) {
  let n = 0;
  out = out.replace(re, (...m) => { n++; return typeof to === 'function' ? to(...m) : to.replace(/\$(\d)/g, (_, d) => (m[+d] == null ? '' : m[+d])); });
  changes.push({ label, count: n });
  if (!n && !optional) throw new Error('build-manual: expected to change ' + label + ' but found nothing');
}
const pageOf = (c) => (c === 'en' ? base : base + LANGS[c].path);
const manualOf = (c) => pageOf(c) + 'manual/';
rep(/<html lang="en">/, `<html lang="${L.htmlLang}"${L.dir === 'rtl' ? ' dir="rtl"' : ''}>`, 'html lang');
rep(/<meta property="og:locale" content="en_US">/, `<meta property="og:locale" content="${L.ogLocale}">`, 'og:locale');
rep(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${manualOf(lang)}">`, 'canonical');
rep(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${manualOf(lang)}">`, 'og:url');
rep(/("inLanguage":\s*)"en"/, `$1"${L.htmlLang}"`, 'json-ld inLanguage');
rep(/("url":\s*)"https:\/\/samplesize\.org\/scope\/manual\/"/, `$1"${manualOf(lang)}"`, 'json-ld url');
rep(/("about":\s*\{[^}]*?"url":\s*)"https:\/\/samplesize\.org\/scope\/"/, `$1"${pageOf(lang)}"`, 'json-ld about.url');
const alt = langs.map((c) => `<link rel="alternate" hreflang="${LANGS[c].hreflang}" href="${manualOf(c)}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${manualOf('en')}">`;
out = out.replace(/\n<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
rep(/(<link rel="canonical" href="[^"]*">)/, `$1\n${alt}`, 'hreflang alternates');
if (args.noindex) rep(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, nofollow">', 'noindex (preview)');
if (lang !== 'en') {
  rep(/href="LICENSE\.txt"/g, 'href="../../manual/LICENSE.txt"', 'license link (the English manual folder)');
  rep(/var PATH = '\.\.\/scope-release-notes\.json';/, "var PATH = '../../scope-release-notes.json';", 'release-notes probe (site root)');
}
// the language selector (patch-lang-selector.mjs --manual): every language of this build in its table, each language's offer line in its own
// language (the termbases' resources), and the manual's own language on the button from the first paint
{
  const sel = /<script id="scope-lang-selector">/.test(out);
  if (sel) {
    const tbDir = args['termbase-dir'] || path.join(path.dirname(new URL(import.meta.url).pathname), 'termbase');
    rep(/var SCOPE_LANGS = \[[^\]]*\];/, () => 'var SCOPE_LANGS = ' + JSON.stringify(orderLangs(langs).map((c) => ({ code: c, name: LANGS[c].name, lang: LANGS[c].htmlLang, hreflang: LANGS[c].hreflang, dir: LANGS[c].dir, latin: LANGS[c].latin }))).replace(/</g, '\\u003c') + ';', 'selector languages');
    // the suggester's lines of all 27 languages (lib/lang-offers.json; a termbase's resources win), whatever this build lists
    const o = offersTable(tbDir);
    for (const c of langs) if (!o[c]) missingOffers.push(c);
    rep(/var SCOPE_LANG_OFFERS_NOTRANSLATE = \{.*?\};\n/, () => 'var SCOPE_LANG_OFFERS_NOTRANSLATE = ' + JSON.stringify(o).replace(/</g, '\\u003c') + ';\n', 'selector offer lines');
    rep(/\)\('manual', [01]\);<\/script>/, () => `)('manual', ${langs.length > 1 ? 1 : 0});</script>`, 'selector head: built with other languages');
    rep(/id="langBtnName" translate="no" lang="en">English<\/span>/, () => `id="langBtnName" translate="no" lang="${L.htmlLang}">${LANGS[lang].name}</span>`, 'selector button: the manual\u0027s language');
  }
}
{
  const head = out.slice(0, out.indexOf('</head>'));
  const canon = (head.match(/<link rel="canonical" href="([^"]*)">/g) || []).length;
  if (canon !== 1 || /(^|>)\s*\$\d/.test(head)) throw new Error('build-manual: head check failed');
}
if (scriptCount(out) !== scripts0) throw new Error('Script count changed');
const report = { lang, source: path.basename(srcPath), source_sha256: crypto.createHash('sha256').update(src).digest('hex'), number_format: numFmt, stats, changes, offers_missing: missingOffers,
  missing_sample: missing.slice(0, 40), invalid: invalid.slice(0, 40), bytes: Buffer.byteLength(out), seconds: (Date.now() - t0) / 1000,
  qualification: 'mechanical-checks-only; semantic and human translation review still required' };
const parent = path.dirname(path.resolve(outDir)); fs.mkdirSync(parent, { recursive: true });
const stage = fs.mkdtempSync(path.join(parent, '.manual-stage-'));
try {
  fs.writeFileSync(path.join(stage, 'index.html'), out);
  fs.writeFileSync(path.join(stage, 'build-report.json'), JSON.stringify(report, null, 1));
  if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  fs.renameSync(stage, outDir);
} catch (e) { fs.rmSync(stage, { recursive: true, force: true }); throw e; }
console.log(JSON.stringify({ lang, stats, bytes: report.bytes, seconds: report.seconds }));

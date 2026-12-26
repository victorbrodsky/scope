#!/usr/bin/env node
// The site's page for an address it does not serve (#NNN). Firebase Hosting answers any address that no file, redirect or rewrite
// matches with the 404.html at the root of the hosting folder, with status 404 (without one, it shows its own page, which names
// Firebase and tells the visitor to add one). deploy/deploy-gcloud.sh runs scripts/site_index.mjs, which writes this page there at each
// deployment with robots.txt and sitemap.xml, and checks it after the deployment.
//   node scripts/site_404.mjs --pub <hosting public folder> [--base /scope] [--seconds 10]
//   node scripts/site_404.mjs --live https://<domain> --pub <the same staged folder>      (after the deployment)
//
// The page (deploy/site/404.html, a template):
// - English, with links to the calculator and the manual. A page whose table carries the site's languages (the template's line 2 names
//   them: languages=en, or all, or a list) takes the language from the address (<base>/<code>/... or /<code>/...) in <head> before the
//   first paint, so no English text shows first, and links to that language's calculator and manual when <base>/languages.json lists
//   it, else to the English ones; English by default and without JavaScript.
// - A visible countdown (SCOPE_404_SECONDS or --seconds, default 10; 0 = no countdown) then opens the calculator, with a
//   "Stay on this page" button (WCAG 2.2.1); never for a crawler, in a frame, towards the same address or twice within 15 s.
// - The status stays 404 (no search engine indexes the address; Google does not render a non-200 page, so the countdown is not a
//   redirect for it), and the page carries a robots noindex as well. No request leaves the site: the fonts are the site's own
//   (<base>/fonts/, #726; their @font-face rules are copied into the page, with the size-matched fallbacks).
// - Analytics: none. The line <!-- scope-404:analytics --> in <head> is where #725's snippet goes when the owner turns it on; the page
//   offers it window.__scope404 and the events scope404:ready, scope404:stay and scope404:open (deploy/README.md).
// --live: three missing addresses (at the root, under the base path, under a language folder) must answer 404 with the staged page.
// Exit status 1 on a problem. Import: { renderNotFoundPage, writeNotFoundPage, checkNotFoundLive, pageLanguages }.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { minifyHtml, docProblems } from './minify_docs.mjs';   // 93.40: the page served minified, as the calculator and the manuals

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const TEMPLATE = path.resolve(HERE, '..', 'deploy', 'site', '404.html');
const NOT_FOUND_SLOT_TEXT = '<!-- scope-404:analytics -->';   // = site_analytics.mjs NOT_FOUND_SLOT
const BASE_RE = /^(\/[A-Za-z0-9._~-]+)*$/;

/** The @font-face rules of the site's fonts (<site>/fonts/scope-fonts.css and scope-font-fallbacks.css), with addresses from the
 *  site root, or '' when the site has no fonts folder (the page then uses its fallback stacks). */
export function fontFaces(siteDir, base) {
  const out = [];
  for (const f of ['scope-fonts.css', 'scope-font-fallbacks.css']) {
    const p = path.join(siteDir, 'fonts', f);
    if (!fs.existsSync(p)) continue;
    let css = fs.readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => (/^(data:|https?:|\/)/.test(u) ? m : `url(${base}/fonts/${u})`));
    out.push(css.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim());
  }
  return out.join('\n');
}

/** The page from the template: the base path, the font rules and the countdown's seconds. */
export function renderNotFoundPage({ template = fs.readFileSync(TEMPLATE, 'utf8'), base = '', fonts = '', seconds = 10 }) {
  base = String(base || '').replace(/\/+$/, '');
  if (!BASE_RE.test(base)) throw new Error(`site_404: the base path ${base} is not a plain path such as /scope`);
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 120) throw new Error(`site_404: the countdown takes 0 to 120 whole seconds (got ${seconds})`);
  if (/<\/style/i.test(fonts)) throw new Error('site_404: the font rules hold a </style>');
  for (const t of ['{{BASE}}', '{{FONTS}}', '{{SECONDS}}']) if (!template.includes(t)) throw new Error(`site_404: the template lacks ${t}`);
  template = template.replace(/^<!-- scope-404-template [^\n]*-->\n/m, '');   // the template's own line (its languages and checksum)
  const html = template.split('{{BASE}}').join(base).split('{{FONTS}}').join(fonts).split('{{SECONDS}}').join(String(seconds));
  if (/\{\{[A-Z]+\}\}/.test(html)) throw new Error('site_404: a placeholder is left in the page');
  // every inline script must compile
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1], { filename: '404.html' });
  return html;
}

/** The languages a page carries: { code: { htmlLang, dir, texts } }, read from its table in <head>. */
export function pageLanguages(html) {
  const m = /var K = (\[[^\]]*\]);\s*var T = (\{[\s\S]*?\n {2}\});/.exec(html);
  if (!m) throw new Error('site_404: the page has no language table');
  const ctx = {}; vm.runInNewContext(`K = ${m[1]}; T = ${m[2]};`, ctx);
  const out = {};
  for (const [code, L] of Object.entries(ctx.T)) out[code] = { htmlLang: L.h, dir: L.d || 'ltr', locale: L.n, texts: Object.fromEntries(ctx.K.map((k, i) => [k, L.s[i]])) };
  return out;
}

/** Writes <pub>/404.html; checks the page against <pub><base>/languages.json when the deployment stages one. */
export function writeNotFoundPage({ pub, base = '', seconds = null, template = null, log = (m) => process.stderr.write(m + '\n') }) {
  pub = path.resolve(pub); base = String(base || '').replace(/\/+$/, '');
  if (seconds === null) seconds = process.env.SCOPE_404_SECONDS !== undefined && process.env.SCOPE_404_SECONDS !== '' ? Number(process.env.SCOPE_404_SECONDS) : 10;
  const site = path.join(pub, base);
  const fonts = fontFaces(site, base);
  const html = renderNotFoundPage({ template: template ?? fs.readFileSync(TEMPLATE, 'utf8'), base, fonts, seconds });
  const langs = pageLanguages(html);
  for (const [code, L] of Object.entries(langs)) {
    for (const [k, v] of Object.entries(L.texts)) if (typeof v !== 'string' || !v.trim()) throw new Error(`site_404: ${code} has no text for ${k}`);
    if (!L.texts.count.includes('{s}')) throw new Error(`site_404: the countdown text of ${code} lacks {s}`);
  }
  const lj = path.join(site, 'languages.json'), missing = [];
  if (fs.existsSync(lj)) {
    const j = JSON.parse(fs.readFileSync(lj, 'utf8'));
    for (const L of (j.languages || [])) {
      const mine = langs[L.code];
      if (!mine) { missing.push(L.code); continue; }   // its addresses get the English page, with English links
      if (L.htmlLang && L.htmlLang.toLowerCase() !== mine.htmlLang.toLowerCase()) throw new Error(`site_404: ${L.code} is <html lang="${L.htmlLang}"> in languages.json, "${mine.htmlLang}" in the 404 page`);
      if (L.dir && L.dir !== mine.dir) throw new Error(`site_404: ${L.code} is ${L.dir} in languages.json, ${mine.dir} in the 404 page`);
    }
  }
  // 93.40 (owner, 2026-12-21): served minified with the calculator's options and without development comments, as the manuals
  // (scripts/minify_docs.mjs); the analytics slot (#725) is kept for site_analytics.mjs. SCOPE_404_READABLE=1 writes the readable page.
  let served = html;
  if (!process.env.SCOPE_404_READABLE) {
    const KEEP = '<!--!scope-404-slot-->', withKeep = html.split(NOT_FOUND_SLOT_TEXT).join(KEEP);
    const min = minifyHtml(withKeep), problems = docProblems(withKeep, min);
    if (problems.length) throw new Error('site_404: the minified page is not sound: ' + problems.join('; '));
    served = min.split(KEEP).join(NOT_FOUND_SLOT_TEXT);
    pageLanguages(html);   // the table was read from the readable page above
  }
  fs.writeFileSync(path.join(pub, '404.html'), served);
  const bytes = Buffer.byteLength(served), gz = zlib.gzipSync(served, { level: 9 }).length;
  if (missing.length) log(`site_404: warning: languages.json lists ${missing.join(', ')}, which the 404 page does not speak (its missing addresses get the English page): give deploy/site/404.html those languages`);
  log(`site_404: 404.html written (${bytes} bytes, ${gz} gzipped; ${Object.keys(langs).length} languages; countdown ${seconds ? seconds + ' s' : 'off'}; fonts ${fonts ? 'the site\'s own' : 'fallbacks only (no ' + path.join(base, 'fonts') + ')'})`);
  return { file: path.join(pub, '404.html'), bytes, gzip: gz, languages: Object.keys(langs), seconds, missing };
}

/** After deploying: missing addresses answer 404 with the staged page (not the host's own page, not a redirect, not a 200). */
export async function checkNotFoundLive({ site, pub, log = (m) => process.stderr.write(m + '\n') }) {
  site = String(site).replace(/\/+$/, ''); pub = path.resolve(pub);
  const staged = fs.readFileSync(path.join(pub, '404.html'), 'utf8');
  const base = (/\bid=["']?go["']?[^>]*?\shref=["']?([^"'\s>]*?)\/["'\s>]/.exec(staged) || [])[1] ?? '';   // the calculator link ({{BASE}}/), readable or minified page
  const nonce = 'no-such-page-' + crypto.randomBytes(5).toString('hex');
  const problems = [];
  for (const p of [`/${nonce}`, `${base}/${nonce}`, `${base}/es/${nonce}/`]) {
    const url = site + p;
    let r, body;
    try { r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'scope-site-404-check' } }); body = await r.text(); }
    catch (e) { problems.push(`${url}: ${e.message}`); continue; }
    if (r.status !== 404) problems.push(`${url}: status ${r.status}${r.headers.get('location') ? ' -> ' + r.headers.get('location') : ''} (a missing address must answer 404)`);
    else if (!/text\/html/.test(r.headers.get('content-type') || '')) problems.push(`${url}: content type ${r.headers.get('content-type')}`);
    else if (body !== staged) problems.push(`${url}: the 404 page differs from the staged 404.html (the host's own page?)`);
  }
  log(`site_404 --live: 3 missing addresses on ${site}: ${problems.length} problem(s)`);
  for (const p of problems) log('  ' + p);
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (n, d = null) => { const i = process.argv.indexOf(n); return i > 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
  try {
    if (arg('--live')) process.exit((await checkNotFoundLive({ site: arg('--live'), pub: arg('--pub') || '.' })).length ? 1 : 0);
    writeNotFoundPage({ pub: arg('--pub') || '.', base: arg('--base', ''), seconds: arg('--seconds') === null ? null : Number(arg('--seconds')) });
  } catch (e) { process.stderr.write('site_404 failed: ' + e.message + '\n'); process.exit(1); }
}

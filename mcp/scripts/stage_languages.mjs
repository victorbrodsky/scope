// Stages the language versions of the calculator beside the English one (#748), for scripts/prepare_static.mjs:
//   <out>/<code>/index.html                     the language page (required), and its readable copy
//                                               pathology-ai-sample-size-calculator.<code>.html when the build has one
//   <out>/<code>/manual/                        its manual, when the manifest says manual: true
//   <out>/<code>/privacy.html, terms.html       its privacy policy and terms of use (#725), when the manifest says privacy: true
//   <out>/tour/scope-tour.<code>.json and .js   its guided tour, when the manifest says tour: true (the audio in tour/<code>/)
//   <out>/languages.json                        the manifest of what was staged, which the MCP server reads (src/languages.mjs)
// The source is a folder laid out as the site (the language builds, or the tree that --repo names when it holds them) with a
// languages.json of schema 1: { "schema": 1, "languages": [ { "code": "es", "name": "Español", "englishName": "Spanish",
// "htmlLang": "es", "hreflang": "es", "dir": "ltr", "manual": true, "tour": true, "view": { ...the view's strings, optional },
// "numberFormat": "point-space" (optional; #753: must be the page's own SCOPE_NUM_FORMAT, which the staged manifest records),
// "machineTranslated": true, "reviewed": false (optional; recorded as given) } ] }.
// The manifest is the owner's list of the languages to publish (the qualified ones): a folder that it does not list is not staged.
// Every listed language is checked, and staging stops on the first build with a problem:
//   - its page declares the manifest's <html lang> (and does not reset it to "en" when it loads), has the page interface
//     (window.SCOPE_API) and the English page's calculator version (a language never serves an older engine), and names its own
//     address as canonical (<site><code>/);
//   - every address of its own site that the page names by a relative link or a script path (../manual/, ../tour/scope-tour.js,
//     ../scope-release-notes.json, manual/, ../../legacy/scope/, ...) is a staged file, as site_refs.mjs checks the head's addresses;
//   - its manual (manual: true) declares the same <html lang> and keeps every anchor of the English manual's headings (the MCP server
//     links manual sections by those anchors);
//   - its tour (tour: true) has both files; a missing audio folder is only reported (the tour then runs without sound).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LANGUAGES_FILE, CODE_RX, TAG_RX, NUMBER_FORMATS, pageFacts, viewTextProblems } from '../src/languages.mjs';

const SKIP = (src) => { const b = path.basename(src); return b.startsWith('.') || b === '__pycache__' || src.endsWith('.pyc'); };
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const copyDir = (from, to) => { fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true, filter: (s) => !SKIP(s) }); };

/** The site address of the English page (its og:url, else its canonical link). */
export function siteOf(html) {
  const head = html.slice(0, Math.max(0, html.search(/<\/head>/i)) || html.length);
  return (/<meta\s+property="og:url"\s+content="([^"]+)"/i.exec(head) || /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(head) || [])[1] || null;
}
const canonicalOf = (html) => (/<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(html.slice(0, Math.max(0, html.search(/<\/head>/i)) || html.length)) || [])[1] || null;

/** The ids of the headings (h2, h3) of a manual, which the MCP server's manual links use as anchors. */
export function headingIds(html) { return new Set([...html.matchAll(/<h[23]\b[^>]*?\sid="([^"]+)"/gi)].map((m) => m[1])); }
const allIds = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/gi)].map((m) => m[1]));

/** The addresses of its own site that a page names by a relative link or a relative script path: href/src attributes that are a path
 *  (not a scheme, a fragment, a query or a template), and quoted script strings that start with ./ or ../ */
export function relativeRefs(html) {
  const out = new Set();
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/gi)) {
    const v = m[1];
    if (!v || /^(?:[a-z][a-z0-9+.-]*:|#|\?|\/\/)/i.test(v) || /[${}'+<>\s\\]/.test(v)) continue;
    if (!/^(?:\.\.?\/|[A-Za-z0-9_-][\w.-]*(?:\/|\.(?:html?|json|txt|js|css|png|svg|ico|webmanifest|pdf|mp3|m4a)(?:[?#]|$)))/.test(v)) continue;
    out.add(v);
  }
  for (const m of html.matchAll(/(["'])(\.\.?\/[\w.\/-]*)\1/g)) out.add(m[2]);
  return [...out];
}

/**
 * Stages the languages of `src` (a folder with languages.json) into `out`, whose English page is already staged. Returns
 * { staged, warnings } and writes out/languages.json; throws with every problem when a listed language cannot be staged. Without a
 * languages.json in `src` it stages nothing and writes nothing (unless `required`, for an explicit --languages).
 */
export function stageLanguages({ src, out, required = false, log = () => {} }) {
  src = path.resolve(src); out = path.resolve(out);
  const mf = path.join(src, LANGUAGES_FILE);
  if (!fs.existsSync(mf)) {
    if (required) throw new Error(`${src} has no ${LANGUAGES_FILE} (the list of the languages to publish)`);
    if (fs.existsSync(path.join(out, LANGUAGES_FILE))) { fs.rmSync(path.join(out, LANGUAGES_FILE)); log(`removed ${LANGUAGES_FILE} of an earlier staging: no language is published now`); }
    return { staged: [], warnings: [] };
  }
  let m;
  try { m = JSON.parse(fs.readFileSync(mf, 'utf8')); } catch (e) { throw new Error(`${mf} is not valid JSON: ${e.message}`); }
  if (!m || m.schema !== 1 || !Array.isArray(m.languages)) throw new Error(`${mf}: expected { "schema": 1, "languages": [...] }`);
  const enFile = path.join(out, 'index.html');
  const enHtml = fs.readFileSync(enFile, 'utf8'), en = pageFacts(enFile);
  const site = siteOf(enHtml);
  if (!site) throw new Error('the English index.html names no og:url or canonical address, so the language addresses cannot be checked');
  const base = new URL(site); if (!base.pathname.endsWith('/')) base.pathname += '/';
  const enManual = path.join(out, 'manual', 'index.html');
  const enAnchors = fs.existsSync(enManual) ? headingIds(fs.readFileSync(enManual, 'utf8')) : new Set();
  const problems = [], warnings = [], staged = [], seen = new Set(['en']);
  const stagedFile = (u) => {   // the staged file an address of the site names (a folder: its index.html), or null outside the folder
    const url = new URL(u);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
    let f = path.join(out, decodeURIComponent(url.pathname.slice(base.pathname.length)));
    if (url.pathname.endsWith('/') || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, 'index.html');
    return f;
  };
  // links are checked after every listed language is staged: a page or manual may link to a language listed after it (the language
  // line of each manual names every other manual)
  const deferred = [];
  const checkLinks = (html, pageUrl, where) => deferred.push(() => {
    for (const r of relativeRefs(html)) {
      const f = stagedFile(new URL(r, pageUrl).href);
      if (f && !fs.existsSync(f)) problems.push(`${where} names ${r} (${new URL(r, pageUrl).pathname}), which is not staged`);
    }
  });
  for (const x of m.languages) {
    const code = x && x.code, p = (w) => problems.push(`${CODE_RX.test(String(code)) ? code : JSON.stringify(code)}: ${w}`);
    if (!CODE_RX.test(String(code)) || code === 'en') { p('the code must be 2 or 3 lowercase letters, other than en'); continue; }
    if (seen.has(code)) { p('listed twice'); continue; }
    seen.add(code);
    if (typeof x.name !== 'string' || !x.name.trim()) p('no name (the name of the language in itself, as the switcher shows it)');
    if (!TAG_RX.test(String(x.htmlLang))) p(`htmlLang ${JSON.stringify(x.htmlLang)} is not a language tag`);
    if (x.hreflang != null && !TAG_RX.test(String(x.hreflang))) p(`hreflang ${JSON.stringify(x.hreflang)} is not a language tag`);
    if (x.dir != null && x.dir !== 'ltr' && x.dir !== 'rtl') p('dir must be ltr or rtl');
    for (const vp of viewTextProblems(x.view)) p(vp);
    const page = path.join(src, code, 'index.html');
    if (!fs.existsSync(page)) { p(`its page ${path.join(src, code, 'index.html')} is missing`); continue; }
    const dst = path.join(out, code);
    fs.rmSync(dst, { recursive: true, force: true }); fs.mkdirSync(dst, { recursive: true });
    fs.copyFileSync(page, path.join(dst, 'index.html'));
    // the language's own link-preview card (og-per-language.mjs; owner, 2026-12-27): staged when its page names it
    { const og = `scope-homepage-og.${code}.png`, from = path.join(src, code, og);
      if (fs.existsSync(from)) fs.copyFileSync(from, path.join(dst, og));
      else if (fs.readFileSync(page, 'utf8').includes(og)) p(`its page names ${og}, which is missing from ${path.join(src, code)}`); }
    // 93.40: the readable copy (pathology-ai-sample-size-calculator.<code>.html, about 11 MB with development comments) is not served: no page
    // links it, and the site serves each language as its minified page
    const f = pageFacts(path.join(dst, 'index.html')), html = fs.readFileSync(path.join(dst, 'index.html'), 'utf8');
    if (String(f.htmlLang).toLowerCase() !== String(x.htmlLang).toLowerCase()) p(`its page declares <html lang="${f.htmlLang}">, the manifest says ${x.htmlLang}`);
    if (!f.api) p('its page has no window.SCOPE_API (build it from an English source that has the page interface)');
    if (f.resetsLang) p('its page resets <html lang> to "en" when it loads (the v27 stub\u0027s applyTranslations("en")): build it from a source whose language switcher retired the call');
    if (x.numberFormat != null && !NUMBER_FORMATS.includes(x.numberFormat)) p(`numberFormat ${JSON.stringify(x.numberFormat)} is not one of ${NUMBER_FORMATS.join(', ')}`);
    else if (x.numberFormat != null && x.numberFormat !== f.numberFormat) p(`the manifest says numberFormat ${x.numberFormat}, its page prints ${f.numberFormat} (SCOPE_NUM_FORMAT): rebuild the page or correct the manifest`);
    if (!f.scopeVersion || f.scopeVersion !== en.scopeVersion) p(`its page is calculator version ${f.scopeVersion}, the English page ${en.scopeVersion}: rebuild the language from this release`);
    const pageUrl = new URL(code + '/', base).href;
    if (canonicalOf(html) !== pageUrl) p(`its page names ${canonicalOf(html)} as canonical, not its own address ${pageUrl}`);
    let manual = false;
    if (x.manual === true) {
      const mdir = path.join(src, code, 'manual');
      if (!fs.existsSync(path.join(mdir, 'index.html'))) p(`manual: true, and ${path.join(mdir, 'index.html')} is missing`);
      else {
        copyDir(mdir, path.join(dst, 'manual'));
        const mh = fs.readFileSync(path.join(dst, 'manual', 'index.html'), 'utf8');
        const ml = (/<html\b[^>]*?\slang\s*=\s*["']([^"']+)["']/i.exec(mh.slice(0, 4096)) || [])[1] || null;
        if (String(ml).toLowerCase() !== String(x.htmlLang).toLowerCase()) p(`its manual declares <html lang="${ml}">, the manifest says ${x.htmlLang}`);
        const ids = allIds(mh), lost = [...enAnchors].filter((a) => !ids.has(a));
        if (lost.length) p(`its manual lacks ${lost.length} anchor(s) of the English manual's headings (the manual links use them): ${lost.slice(0, 8).join(', ')}${lost.length > 8 ? ', ...' : ''}`);
        checkLinks(mh, new URL('manual/', pageUrl).href, `${code}/manual/index.html`);
        manual = true;
      }
    }
    // #725: the language's privacy policy and terms of use (build-privacy.mjs), which its consent banner links; site_analytics.mjs
    // checks that the policy describes the deployed choices
    let privacy = false;
    if (x.privacy === true) {
      for (const pf of ['privacy.html', 'terms.html']) {
        const from = path.join(src, code, pf);
        if (!fs.existsSync(from)) { p(`privacy: true, and ${from} is missing`); continue; }
        fs.copyFileSync(from, path.join(dst, pf));
        const ph = fs.readFileSync(path.join(dst, pf), 'utf8');
        const pl = (/<html\b[^>]*?\slang\s*=\s*["']([^"']+)["']/i.exec(ph.slice(0, 4096)) || [])[1] || null;
        if (String(pl).toLowerCase() !== String(x.htmlLang).toLowerCase()) p(`its ${pf} declares <html lang="${pl}">, the manifest says ${x.htmlLang}`);
      }
      privacy = fs.existsSync(path.join(dst, 'privacy.html')) && fs.existsSync(path.join(dst, 'terms.html'));
    }
    let tour = false;
    if (x.tour === true) {
      fs.mkdirSync(path.join(out, 'tour'), { recursive: true });
      for (const t of [`scope-tour.${code}.json`, `scope-tour.${code}.js`]) {
        if (fs.existsSync(path.join(src, 'tour', t))) fs.copyFileSync(path.join(src, 'tour', t), path.join(out, 'tour', t));
        if (!fs.existsSync(path.join(out, 'tour', t))) p(`tour: true, and tour/${t} is neither in ${src} nor already staged`);
      }
      if (fs.existsSync(path.join(src, 'tour', code))) copyDir(path.join(src, 'tour', code), path.join(out, 'tour', code));
      if (!fs.existsSync(path.join(out, 'tour', code))) warnings.push(`${code}: no tour/${code}/ audio folder; its tour runs without sound`);
      tour = true;
    }
    checkLinks(html, pageUrl, `${code}/index.html`);
    staged.push({ code, name: String(x.name || '').trim(), ...(x.englishName ? { englishName: String(x.englishName) } : {}), ...(typeof x.latin === 'string' && x.latin ? { latin: x.latin } : {}), htmlLang: x.htmlLang,
      hreflang: x.hreflang || x.htmlLang, dir: x.dir === 'rtl' ? 'rtl' : 'ltr', manual, tour, privacy, ...(x.view ? { view: x.view } : {}),
      numberFormat: f.numberFormat, ...(typeof x.machineTranslated === 'boolean' ? { machineTranslated: x.machineTranslated } : {}),
      ...(typeof x.reviewed === 'boolean' ? { reviewed: x.reviewed } : {}),
      scopeVersion: f.scopeVersion, sha256: sha(path.join(dst, 'index.html')) });
  }
  // 93.40: a language tour needs the engine with the language loader (#748) and the tour's language menu (#757), which the site build
  // applies to the English tour of the language tree; the repository's tour/ (staged above) carries neither, so a staged language tour
  // would play in English. Take the tree's English engine and text when a language tour is staged and the tree's tour has this release's stops.
  if (staged.some((x) => x.tour)) {
    const tj = path.join(src, 'tour', 'scope-tour.json'), tjs = path.join(src, 'tour', 'scope-tour.js'), oj = path.join(out, 'tour', 'scope-tour.json');
    if (!fs.existsSync(tj) || !fs.existsSync(tjs) || !fs.existsSync(oj)) warnings.push('tour: the language tree has no English tour engine (tour/scope-tour.js and .json; make-site-tree writes them): the staged language tours play with this release\'s engine, in English');
    else {
      const stepsOf = (f) => JSON.stringify(Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).steps || {}));
      if (stepsOf(tj) !== stepsOf(oj)) problems.push("tour: the language tree's English tour has other stops than this release's tour: rebuild the tree from this release");
      else if (!/ScopeTourContent/.test(fs.readFileSync(tjs, 'utf8'))) problems.push("tour: the language tree's tour engine lacks the language loader (#748)");
      else {
        fs.copyFileSync(tjs, path.join(out, 'tour', 'scope-tour.js')); fs.copyFileSync(tj, oj);
        log('tour: the language engine (#748, #757) and English tour text of the language tree staged');
      }
    }
  }
  // a language folder that the manifest does not list is not published (the server never links it): say so
  for (const d of fs.readdirSync(out)) {
    if (CODE_RX.test(d) && !seen.has(d) && fs.existsSync(path.join(out, d, 'index.html'))) warnings.push(`${d}/ is staged but not listed in ${LANGUAGES_FILE}: it is not published to the assistants`);
  }
  for (const check of deferred) check();
  if (problems.length) throw new Error('a language cannot be staged:\n  ' + problems.join('\n  '));
  // scope-fix:lang-order (#790): the languages in the order every selector shows them (the Latin transliteration of each name, else the code)
  staged.sort((a, b) => { const x = String(a.latin || a.code), y = String(b.latin || b.code); return x < y ? -1 : x > y ? 1 : 0; });
  fs.writeFileSync(path.join(out, LANGUAGES_FILE), JSON.stringify({ schema: 1, scopeVersion: en.scopeVersion, languages: staged }, null, 2) + '\n');
  for (const w of warnings) log('warning: ' + w);
  log(`languages staged: ${staged.length ? staged.map((s) => `${s.code} (${s.name}${s.manual ? ', manual' : ''}${s.tour ? ', tour' : ''})`).join(', ') : 'none'}`);
  return { staged, warnings };
}

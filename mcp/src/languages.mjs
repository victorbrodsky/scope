// The languages of the calculator (#748). English is the page at PUBLIC_BASE_URL; every other language is its own page at
// <base><code>/ (for example /scope/es/), built from the English source, with its manual at <base><code>/manual/ when one is published
// and its tour files beside the English ones (tour/scope-tour.<code>.json and .js, the audio in tour/<code>/).
// The list is the site's manifest, languages.json, that scripts/prepare_static.mjs writes beside index.html in STATIC_DIR once it has
// staged and checked each language (scripts/stage_languages.mjs). The server reads it once and keeps a language only when its page is in
// STATIC_DIR with the declared <html lang>, the page interface and the English page's calculator version (never an older engine).
// A language changes only the addresses that a tool returns (shareUrl, sectionUrls, the view, the manual and section links): every
// tool computes and reads on the English page, so its numbers and texts are those of the reference version, and the language page shows
// the same plan with the same numbers. A language that is not published answers with the English page and a note that says so.
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

export const LANGUAGES_FILE = 'languages.json';
export const CODE_RX = /^[a-z]{2,3}$/;                            // the folder under the base address: es, zh, yue, no
export const TAG_RX = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/;      // a BCP 47 tag as <html lang> writes it: es, zh-Hans, yue-Hant-HK

// The view's own words (src/view.html) in English. A language's manifest entry may carry them translated, as "view", reviewed with the
// rest of that language's build; {link} in `loading` stands for the `loadingLink` link and {total} in `total` for the Total's value.
export const VIEW_TEXT_EN = {
  title: 'S.C.O.P.E. calculator',
  fullScreen: 'Full screen',
  exitFullScreen: 'Exit full screen',
  openTab: 'Open in a new tab',
  loading: 'Loading the calculator… If it does not appear, {link}.',
  loadingLink: 'open it in a new tab',
  fallback: 'The calculator cannot be shown inside this chat. Open it in your browser: the link carries the whole plan, so the page opens with the same design, inputs and results.',
  openCalculator: 'Open the calculator',
  linkLabel: 'Plan link (select and copy it)',
  frameTitle: 'S.C.O.P.E. sample-size calculator',
  total: 'Total {total}',
};
export const VIEW_TEXT_KEYS = Object.keys(VIEW_TEXT_EN);
// #753: how a language page prints its numbers (SCOPE_NUM_FORMAT of the build): 'en' (1,775 and 0.95, as the English page),
// 'point-space' (decimal point, groups of three separated by U+202F: 1 775) or 'native' (the locale's own format). The page is the truth:
// the server and the staging read it from the page; a manifest value that differs is reported.
export const NUMBER_FORMATS = ['en', 'point-space', 'native'];
const VIEW_PLACEHOLDERS = { loading: '{link}', total: '{total}' };

/** The problems of a manifest's "view" strings (an empty list when they are sound). */
export function viewTextProblems(view) {
  if (view == null) return [];
  if (typeof view !== 'object' || Array.isArray(view)) return ['"view" must be an object of strings'];
  const out = [];
  for (const [k, v] of Object.entries(view)) {
    if (!VIEW_TEXT_KEYS.includes(k)) { out.push(`"view" has an unknown key ${k} (known: ${VIEW_TEXT_KEYS.join(', ')})`); continue; }
    if (typeof v !== 'string' || !v.trim() || v.length > 600) { out.push(`"view".${k} must be a string of 1 to 600 characters`); continue; }
    if (/[<>]/.test(v)) out.push(`"view".${k} must be plain text (no < or >)`);
    const ph = VIEW_PLACEHOLDERS[k];
    if (ph && v.split(ph).length !== 2) out.push(`"view".${k} must hold ${ph} exactly once`);
  }
  return out;
}

/** What a page file declares: its <html lang>, its calculator version and whether it has the page interface (window.SCOPE_API). */
export function pageFacts(file) {
  const t = fs.readFileSync(file, 'utf8');
  const lang = (/<html\b[^>]*?\slang\s*=\s*["']([^"']+)["']/i.exec(t.slice(0, 4096)) || [])[1] || null;
  const version = (/\bSCOPE_VERSION\s*=\s*["'](\d+\.\d+)["']/.exec(t) || [])[1] || null;
  // the v27 stub's load-time applyTranslations('en') resets <html lang> to "en" on any page that keeps it (the language switcher
  // retires the call): a comment line that names it is not a call
  const resetsLang = t.split('\n').some((line) => { const s = line.trim(); return !/^(\/\/|\/\*|\*)/.test(s) && /\bapplyTranslations\(\s*["']en["']\s*\)/.test(line); });
  const nf = (/\bSCOPE_NUM_FORMAT\s*=\s*\{\s*mode\s*:\s*["']([a-z-]+)["']/.exec(t) || [])[1] || 'en';   // #753
  return { htmlLang: lang, scopeVersion: version, api: t.includes('SCOPE_API'), resetsLang, numberFormat: nf };
}

const ENGLISH = Object.freeze({ code: 'en', name: 'English', englishName: 'English', htmlLang: 'en', hreflang: 'en', dir: 'ltr', manual: true, tour: true, view: null, numberFormat: 'en', machineTranslated: false });
const lower = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/_/g, '-');
const fold = (s) => lower(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const clip = (s, n = 40) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const MANUAL_TOOLS = new Set(['scope_about', 'scope_manual']);

/** Reads and checks STATIC_DIR/languages.json: { entries (English first), dropped: [why] }. A missing file gives English only. */
export function readLanguages(staticDir) {
  const dropped = [];
  const file = path.join(staticDir, LANGUAGES_FILE);
  if (!fs.existsSync(file)) return { entries: [ENGLISH], dropped, manifest: false };
  let m;
  try { m = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { entries: [ENGLISH], dropped: [`${LANGUAGES_FILE} is not valid JSON`], manifest: true }; }
  if (!m || m.schema !== 1 || !Array.isArray(m.languages)) return { entries: [ENGLISH], dropped: [`${LANGUAGES_FILE} is not schema 1 with a languages list`], manifest: true };
  let en = null;
  try { en = pageFacts(path.join(staticDir, 'index.html')); } catch { /* reported below */ }
  const entries = [ENGLISH], seen = new Set(['en']);
  for (const x of m.languages) {
    const code = x && x.code;
    const why = (w) => dropped.push(`${CODE_RX.test(String(code)) ? code : JSON.stringify(code)}: ${w}`);
    if (!CODE_RX.test(String(code))) { why('the code must be 2 or 3 lowercase letters'); continue; }
    if (seen.has(code)) { why('listed twice (or "en", which is the base page)'); continue; }
    if (typeof x.name !== 'string' || !x.name.trim() || x.name.length > 60) { why('no name'); continue; }
    if (!TAG_RX.test(String(x.htmlLang))) { why('htmlLang is not a language tag'); continue; }
    const page = path.join(staticDir, code, 'index.html');
    if (!fs.existsSync(page)) { why(`its page ${code}/index.html is not staged`); continue; }
    const f = pageFacts(page);
    if (lower(f.htmlLang) !== lower(x.htmlLang)) { why(`its page declares <html lang="${f.htmlLang}">, the manifest ${x.htmlLang}`); continue; }
    if (!f.api) { why('its page has no window.SCOPE_API'); continue; }
    if (f.resetsLang) { why('its page resets <html lang> to "en" when it loads (applyTranslations("en"))'); continue; }
    if (!en || !f.scopeVersion || f.scopeVersion !== en.scopeVersion) { why(`its page is calculator version ${f.scopeVersion}, the English page ${en && en.scopeVersion}`); continue; }
    const vp = viewTextProblems(x.view);
    const manual = x.manual === true && fs.existsSync(path.join(staticDir, code, 'manual', 'index.html'));
    if (x.manual === true && !manual) dropped.push(`${code}: its manual is not staged (${code}/manual/index.html); the English manual is linked instead`);
    if (vp.length) dropped.push(`${code}: its view strings are not used (${vp.join('; ')})`);
    if (x.numberFormat != null && x.numberFormat !== f.numberFormat) dropped.push(`${code}: the manifest says numberFormat ${JSON.stringify(x.numberFormat)}, its page prints ${f.numberFormat}; the page's format is used`);
    seen.add(code);
    entries.push(Object.freeze({ code, name: x.name.trim(), englishName: typeof x.englishName === 'string' && x.englishName.trim() ? x.englishName.trim() : null,
      htmlLang: x.htmlLang, hreflang: typeof x.hreflang === 'string' && TAG_RX.test(x.hreflang) ? x.hreflang : x.htmlLang, dir: x.dir === 'rtl' ? 'rtl' : 'ltr',
      manual, tour: x.tour === true, view: x.view && !vp.length ? Object.freeze({ ...x.view }) : null,
      numberFormat: NUMBER_FORMATS.includes(f.numberFormat) ? f.numberFormat : 'en', machineTranslated: x.machineTranslated === true }));
  }
  return { entries, dropped, manifest: true };
}

export class LanguageSet {
  constructor(base, entries) {
    this.base = base;
    this.entries = entries && entries.length ? entries : [ENGLISH];
    this.byCode = new Map(this.entries.map((e) => [e.code, e]));
  }

  /** The languages other than English. */
  get published() { return this.entries.filter((e) => e.code !== 'en'); }

  urlOf(e) { return e.code === 'en' ? this.base : new URL(e.code + '/', this.base).toString(); }
  manualUrlOf(e) { return new URL('manual/', e.code === 'en' || e.manual ? this.urlOf(e) : this.base).toString(); }

  /** "en (English), es (Español)" */
  codesText() { return this.entries.map((e) => `${e.code} (${e.name})`).join(', '); }

  /** The entry a requested language names: its code, its tag, its name (in English or in itself), or its primary language. */
  resolve(requested) {
    const q = lower(requested);
    if (!q) return null;
    for (const e of this.entries) if (q === e.code) return { entry: e, how: 'code' };
    for (const e of this.entries) if (q === lower(e.htmlLang) || q === lower(e.hreflang)) return { entry: e, how: 'tag' };
    const f = fold(requested);
    for (const e of this.entries) if (f === fold(e.name) || (e.englishName && f === fold(e.englishName))) return { entry: e, how: 'name' };
    const m = /^([a-z]{2,3})((?:-[a-z0-9]{1,8})*)$/.exec(q);
    if (!m) return null;
    let p = m[1];
    const rest = m[2] || '';
    if (p === 'nb' || p === 'nn') p = this.byCode.has('no') ? 'no' : p;
    if (p === 'zh' && /-(hk|mo)\b/.test(rest) && this.byCode.has('yue')) p = 'yue';
    else if (p === 'zh' && /-(hant|tw)\b/.test(rest)) return null;   // Traditional Mandarin: Simplified Chinese is not offered in its place
    for (const e of this.entries) if (e.code === p || lower(e.htmlLang).split('-')[0] === p) return { entry: e, how: 'primary' };
    return null;
  }

  /** A published language whose page a link points to (a share link the person pasted), or null. */
  fromLink(link) {
    if (typeof link !== 'string' || !/^https?:\/\//i.test(link.trim())) return null;
    let u; try { u = new URL(link.trim()); } catch { return null; }
    for (const e of this.published) {
      const b = new URL(this.urlOf(e));
      if (u.origin === b.origin && (u.pathname === b.pathname.replace(/\/$/, '') || u.pathname.startsWith(b.pathname))) return e;
    }
    return null;
  }

  /** The language of one call (null when none is asked for): the `language` argument, else the page of a share link it was given. */
  pick(requested, link) {
    if (requested != null && String(requested).trim() !== '') {
      const r = this.resolve(requested);
      return r ? this.info(r.entry, String(requested), r.how) : this.unavailable(String(requested));
    }
    const e = this.fromLink(link);
    return e ? this.info(e, null, 'link') : null;
  }

  info(e, requested, how) {
    const url = this.urlOf(e), manualUrl = this.manualUrlOf(e);
    let note = null, manualNote = null;
    if (e.code !== 'en') {
      note = (how === 'primary' ? `${e.name} (${e.code}) is the published version closest to "${clip(requested)}". ` : '') +
        (how === 'link' ? `The plan link given is on the ${e.name} page (${e.code}), so the` : 'The') +
        ` links in this result open the calculator in ${e.name}, with the same plan and the same numbers. The texts of this result (cards,` +
        ` call-outs, the methods paragraph, glossary and manual entries) are SCOPE's English reference text; the page shows them in ${e.name}.`
        + (e.machineTranslated ? ` The ${e.name} page was translated by AI; the English page is the reference.` : '');
      if (!e.manual) manualNote = `The manual is not published in ${e.name}: the manual links open the English manual.`;
    }
    return { requested: requested == null ? null : clip(requested), code: e.code, name: e.name, htmlLang: e.htmlLang, dir: e.dir, available: true,
      matchedBy: how, url, manualUrl, manualLanguage: e.code === 'en' || e.manual ? e.code : 'en', textLanguage: 'en', numberFormat: e.numberFormat || 'en', note, manualNote, viewText: e.view };
  }

  unavailable(requested) {
    const others = this.published.length ? `Published languages: ${this.codesText()}.` : 'It is published in English only.';
    return { requested: clip(requested), code: 'en', name: 'English', htmlLang: 'en', dir: 'ltr', available: false, matchedBy: null,
      url: this.base, manualUrl: this.manualUrlOf(ENGLISH), manualLanguage: 'en', textLanguage: 'en', numberFormat: 'en',
      note: `The calculator is not published in "${clip(requested)}" on this site, so the links in this result open the English page. ${others}`, manualNote: null, viewText: null };
  }

  /** The published languages with their addresses (scope_about). */
  list() {
    return this.entries.map((e) => ({ code: e.code, name: e.name, englishName: e.englishName, htmlLang: e.htmlLang, url: this.urlOf(e),
      manualUrl: this.manualUrlOf(e), manualLanguage: e.code === 'en' || e.manual ? e.code : 'en', tour: e.tour, numberFormat: e.numberFormat || 'en',
      machineTranslated: e.machineTranslated === true }));
  }

  /** The `language` parameter every tool takes. */
  param(tool) {
    const full = tool === 'scope_show_calculator' || tool === 'scope_about';
    const pub = this.published.length;
    const d = !pub
      ? 'The language of the SCOPE page that the links in the result open, as a code such as "es". This site publishes the calculator in English only, so another language opens the English page, and the result says so.'
      : full
        ? `The language of the SCOPE page that the links in the result open${tool === 'scope_show_calculator' ? ' and the view shows' : ''}, as a code: ${this.codesText()}. Default English. Use the language the person writes in when it is published; another language opens the English page, and the result says so. The numbers never change with the language, and the texts of the result stay in English (SCOPE's reference text).`
        : `The language of the page that the result's links open, as a code (${this.entries.map((e) => e.code).join(', ')}; see scope_about). Default English. Numbers and texts do not change.`;
    return z.string().min(1).max(40).optional().describe(d);
  }

  /** Adds the language of a call to its result: `language` in the data and the note in the text. Unchanged without a language. */
  decorate(tool, L, r) {
    if (!L || !r || r.isError || !r.structuredContent) return r;
    const { viewText, manualNote, ...pub } = L;
    const note = [L.note, MANUAL_TOOLS.has(tool) ? manualNote : null].filter(Boolean).join(' ') || null;
    const language = { ...pub, note };
    if (tool === 'scope_show_calculator' && viewText) language.viewText = viewText;
    const out = { ...r, structuredContent: { ...r.structuredContent, language } };
    if (note && Array.isArray(r.content)) out.content = r.content.map((c, i) => (i === 0 && c.type === 'text') ? { ...c, text: c.text + '\n\nLanguage: ' + note } : c);
    return out;
  }

  /** One paragraph of the server's instructions (empty when English is the only language). */
  instructions() {
    if (!this.published.length) return '';
    return `The calculator is also published in other languages: ${this.codesText()}. When the person writes in one of them, or asks for one, pass its code as \`language\` to every SCOPE tool: the links and the calculator view then open the page in that language, with the same plan and the same numbers. The texts that the tools return stay in English (SCOPE's reference text): talk to the person in their language, report the numbers as returned, and say that any translation of a SCOPE text you give is yours (the page in their language shows SCOPE's own).`;
  }
}

const sets = new Map();
/** The languages of this server's calculator (read once per STATIC_DIR and address; the problems are logged once). */
export function siteLanguages(cfg, log) {
  const key = cfg.staticDir + '\n' + cfg.publicBaseUrl;
  if (!sets.has(key)) {
    const r = readLanguages(cfg.staticDir);
    for (const d of r.dropped) if (log) log.warn('language not offered', { why: d });
    const set = new LanguageSet(cfg.publicBaseUrl, r.entries);
    if (log && r.manifest) log.info('languages', { published: set.entries.map((e) => e.code).join(',') });
    sets.set(key, set);
  }
  return sets.get(key);
}

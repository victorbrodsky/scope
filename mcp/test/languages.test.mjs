// #748: the languages of the calculator.
// - Without a browser: the manifest the server reads (src/languages.mjs), how a requested language is resolved, the result's language
//   and its note (and nothing without a language), the staging and its checks (scripts/stage_languages.mjs), and the hreflang checks
//   of site_refs.mjs and the sitemap of site_index.mjs, on small fixture pages.
// - End to end, on a server whose STATIC_DIR is a staged site with a language: every tool takes `language`; the links, the manual and
//   the view open the language's page; a language that is not published answers with English and a note; a share link on a language
//   page keeps its language; and the language page opened at a returned link shows the same plan and the same numbers as the English
//   page (read through window.SCOPE_API and the page itself, waiting for the share link by the class of its toast, not its words).
//   The site is SCOPE_LANG_STATIC_DIR when it is set (a site staged with real language builds), or STATIC_DIR when it holds language
//   pages (staged from the public repository, #829); otherwise one staged here from STATIC_DIR, whose "es" page is the English
//   page declared as Spanish (it proves the server's addresses and the staging, not a translation).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { startServer, mcpClient, call, freePort, launchBrowser, staticDir } from './helpers.mjs';
import { readLanguages, LanguageSet, VIEW_TEXT_EN, viewTextProblems, pageFacts } from '../src/languages.mjs';
import { fileURLToPath } from 'node:url';
import { stageLanguages, relativeRefs } from '../scripts/stage_languages.mjs';
import { checkStaged } from '../scripts/site_refs.mjs';
import { writeSiteIndex } from '../scripts/site_index.mjs';

const tmps = [];
const tmp = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), p)); tmps.push(d); return d; };
after(() => { for (const d of tmps) fs.rmSync(d, { recursive: true, force: true }); });
const w = (root, rel, text) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
const quiet = () => {};

// The test's own Spanish strings for the view (a fixture; a real build carries its reviewed strings in languages.json)
const VIEW_ES = { title: 'Calculadora S.C.O.P.E.', fullScreen: 'Pantalla completa', exitFullScreen: 'Salir de pantalla completa',
  openTab: 'Abrir en una pestaña nueva', loading: 'Cargando la calculadora… Si no aparece, {link}.', loadingLink: 'ábrala en una pestaña nueva',
  fallback: 'La calculadora no puede mostrarse en este chat. Ábrala en su navegador: el enlace lleva el plan completo, así que la página se abre con el mismo diseño, los mismos datos y los mismos resultados.',
  openCalculator: 'Abrir la calculadora', linkLabel: 'Enlace del plan (selecciónelo y cópielo)', frameTitle: 'Calculadora de tamaño muestral S.C.O.P.E.', total: 'Total {total}' };

// ---- small fixture pages ------------------------------------------------------------------------------------------------------------
const SITE = 'https://example.org/scope/';
const page = ({ lang = 'en', canonical = SITE, version = '93.390', api = true, alternates = [], body = '' } = {}) =>
  `<!doctype html><html lang="${lang}"><head><meta property="og:url" content="${canonical}"><link rel="canonical" href="${canonical}">` +
  alternates.map(([h, u]) => `<link rel="alternate" hreflang="${h}" href="${u}">`).join('') +
  `</head><body>${body}<script>var SCOPE_VERSION = "${version}";${api ? ' window.SCOPE_API = {};' : ''}</script></body></html>`;
const manual = ({ lang = 'en', canonical = SITE + 'manual/', ids = ['intro', 'saveshare'], body = '' } = {}) =>
  `<!doctype html><html lang="${lang}"><head><link rel="canonical" href="${canonical}"></head><body>${ids.map((i) => `<h2 id="${i}">${i}</h2><p>x</p>`).join('')}${body}</body></html>`;

/** An English site and a language source with Spanish; `edit` changes the source before staging. */
function fixture(edit = () => {}) {
  const out = path.join(tmp('scope-lang-pub-'), 'scope'), src = tmp('scope-lang-src-');   // out is served at https://example.org/scope/
  w(out, 'index.html', page({ alternates: [['en', SITE], ['es', SITE + 'es/'], ['x-default', SITE]], body: '<a href="manual/">m</a>' }));
  w(out, 'manual/index.html', manual());
  w(out, 'tour/scope-tour.js', '/* tour */');
  w(out, 'scope-release-notes.json', '{}');
  const es = { code: 'es', name: 'Español', englishName: 'Spanish', htmlLang: 'es', hreflang: 'es', dir: 'ltr', manual: true, tour: true, view: VIEW_ES };
  const m = { schema: 1, languages: [es] };
  const files = {
    'es/index.html': page({ lang: 'es', canonical: SITE + 'es/', alternates: [['en', SITE], ['es', SITE + 'es/'], ['x-default', SITE]],
      body: '<a href="manual/">m</a><a href="../../legacy/scope/">l</a><script>var S = "../tour/scope-tour.js", R = \'../scope-release-notes.json\';</script>' }),
    'es/manual/index.html': manual({ lang: 'es', canonical: SITE + 'es/manual/', body: '<a href="../">calc</a><script>var r = "../../scope-release-notes.json";</script>' }),
    'tour/scope-tour.es.json': '{}', 'tour/scope-tour.es.js': '/* es */', 'tour/es/01.mp3': 'x',
  };
  edit(m, files);
  w(src, 'languages.json', JSON.stringify(m));
  for (const [k, v] of Object.entries(files)) if (v != null) w(src, k, v);
  return { out, src };
}

describe('languages: the manifest and the resolution (src/languages.mjs)', () => {
  it('reads the staged manifest, keeping only languages whose page is staged as declared', () => {
    const { out, src } = fixture();
    stageLanguages({ src, out, log: quiet });
    w(out, 'de/index.html', page({ lang: 'de', canonical: SITE + 'de/' }));
    w(out, 'fr/index.html', page({ lang: 'es', canonical: SITE + 'fr/' }));
    w(out, 'it/index.html', page({ lang: 'it', canonical: SITE + 'it/', version: '93.380' }));
    w(out, 'pt/index.html', page({ lang: 'pt', canonical: SITE + 'pt/', api: false }));
    const m = JSON.parse(fs.readFileSync(path.join(out, 'languages.json'), 'utf8'));
    m.languages.push({ code: 'de', name: 'Deutsch', htmlLang: 'de', view: { nope: 'x' } }, { code: 'fr', name: 'Français', htmlLang: 'fr' },
      { code: 'it', name: 'Italiano', htmlLang: 'it' }, { code: 'pt', name: 'Português', htmlLang: 'pt-BR' }, { code: 'nl', name: 'Nederlands', htmlLang: 'nl' },
      { code: 'es', name: 'again', htmlLang: 'es' }, { code: 'EN', name: 'x', htmlLang: 'en' });
    fs.writeFileSync(path.join(out, 'languages.json'), JSON.stringify(m));
    const r = readLanguages(out);
    assert.deepEqual(r.entries.map((e) => e.code), ['en', 'es', 'de']);
    assert.equal(r.entries[1].manual, true); assert.equal(r.entries[1].tour, true); assert.deepEqual(r.entries[1].view, VIEW_ES);
    assert.equal(r.entries[2].view, null);   // unknown view key: the view's strings are not used, the language is
    for (const re of [/de: its view strings are not used/, /fr: its page declares <html lang="es">/, /it: its page is calculator version 93\.380/, /pt: its page declares/, /nl: its page nl\/index\.html is not staged/, /es: listed twice/, /"EN": the code/]) {
      assert.ok(r.dropped.some((d) => re.test(d)), re + ' in ' + JSON.stringify(r.dropped));
    }
    assert.deepEqual(readLanguages(tmp('scope-lang-none-')).entries.map((e) => e.code), ['en']);
  });

  it('resolves codes, tags, names and primary languages; a share link names its language', () => {
    const { out, src } = fixture((m, f) => { m.languages.push({ code: 'no', name: 'Norsk', englishName: 'Norwegian', htmlLang: 'nb', manual: false },
      { code: 'zh', name: '简体中文', englishName: 'Chinese (Simplified)', htmlLang: 'zh-Hans', manual: false });
      f['no/index.html'] = page({ lang: 'nb', canonical: SITE + 'no/' }); f['zh/index.html'] = page({ lang: 'zh-Hans', canonical: SITE + 'zh/' }); });
    stageLanguages({ src, out, log: quiet });
    const L = new LanguageSet(SITE, readLanguages(out).entries);
    const code = (q) => { const r = L.resolve(q); return r ? r.entry.code + ':' + r.how : null; };
    assert.equal(code('es'), 'es:code'); assert.equal(code('ES'), 'es:code'); assert.equal(code('es-MX'), 'es:primary'); assert.equal(code('es_ES'), 'es:primary');
    assert.equal(code('Spanish'), 'es:name'); assert.equal(code('español'), 'es:name'); assert.equal(code('Espanol'), 'es:name');
    assert.equal(code('nb'), 'no:tag'); assert.equal(code('nn-NO'), 'no:primary'); assert.equal(code('zh-Hans'), 'zh:tag'); assert.equal(code('zh-CN'), 'zh:primary');
    assert.equal(code('zh-TW'), null); assert.equal(code('zh-Hant'), null); assert.equal(code('fr'), null); assert.equal(code('en-GB'), 'en:primary'); assert.equal(code('x'), null);
    const p = L.pick('fr', null);
    assert.equal(p.available, false); assert.equal(p.code, 'en'); assert.equal(p.url, SITE); assert.match(p.note, /not published in "fr".*es \(Español\)/);
    const es = L.pick('es-MX', null);
    assert.equal(es.url, SITE + 'es/'); assert.equal(es.manualUrl, SITE + 'es/manual/'); assert.match(es.note, /closest to "es-MX"/);
    assert.equal(L.pick('no', null).manualUrl, SITE + 'manual/');   // no Norwegian manual: the English one
    assert.equal(L.pick(null, SITE + 'es/?input=abc#section-04').code, 'es'); assert.equal(L.pick(null, SITE + 'es/?input=abc').matchedBy, 'link');
    assert.equal(L.pick(null, SITE + '?input=abc'), null); assert.equal(L.pick(null, 'https://other.example/scope/es/?input=abc'), null); assert.equal(L.pick(null, 'H4sIAAAAAAAA'), null);
    assert.equal(L.pick('en', SITE + 'es/?input=abc').code, 'en');   // the argument wins over the link
    assert.match(L.param('scope_show_calculator').description, /en \(English\), es \(Español\), no \(Norsk\), zh/);
    assert.match(L.instructions(), /pass its code as `language`/);
    assert.equal(new LanguageSet(SITE, null).instructions(), '');
    assert.match(new LanguageSet(SITE, null).param('scope_calculate').description, /English only/);
    const none = new LanguageSet(SITE, null).pick('es', null);   // a site without languages: English, and the note says so
    assert.equal(none.available, false); assert.equal(none.url, SITE); assert.match(none.note, /not published in "es".*English only/);
  });

  it('adds the language to a result only when one is asked for', () => {
    const { out, src } = fixture((m, f) => { m.languages[0].manual = false; delete m.languages[0].view; f['es/manual/index.html'] = null; f['es/index.html'] = f['es/index.html'].replace('href="manual/"', 'href="../manual/"'); });
    stageLanguages({ src, out, log: quiet });
    const L = new LanguageSet(SITE, readLanguages(out).entries);
    const r = { content: [{ type: 'text', text: 'T' }], structuredContent: { a: 1 }, _meta: { m: 1 } };
    assert.equal(L.decorate('scope_calculate', null, r), r);
    const e = { isError: true, content: [{ type: 'text', text: 'E' }], structuredContent: { error: {} } };
    assert.equal(L.decorate('scope_calculate', L.pick('es', null), e), e);
    const d = L.decorate('scope_manual', L.pick('es', null), r);
    assert.equal(d.structuredContent.language.code, 'es'); assert.equal(d.structuredContent.a, 1); assert.deepEqual(d._meta, { m: 1 });
    assert.match(d.content[0].text, /^T\n\nLanguage: The links in this result open the calculator in Español.*The manual is not published in Español/s);
    assert.doesNotMatch(L.decorate('scope_calculate', L.pick('es', null), r).content[0].text, /manual is not published/);
    assert.equal(L.decorate('scope_show_calculator', L.pick('es', null), r).structuredContent.language.viewText, undefined);
    assert.equal(L.decorate('scope_calculate', L.pick('en', null), r).content[0].text, 'T');   // English asked for: no note
    assert.deepEqual(viewTextProblems(VIEW_TEXT_EN), []);
    assert.equal(viewTextProblems({ loading: 'no link here' }).length, 1); assert.equal(viewTextProblems({ title: '<b>x</b>' }).length, 1);
  });
});

describe('languages: staging and the site checks (stage_languages.mjs, site_refs.mjs, site_index.mjs)', () => {
  it('stages a sound language and writes the manifest the server reads; the hreflang links check out', () => {
    const { out, src } = fixture();
    const r = stageLanguages({ src, out, required: true, log: quiet });
    assert.deepEqual(r.staged.map((s) => [s.code, s.manual, s.tour]), [['es', true, true]]);
    for (const f of ['es/index.html', 'es/manual/index.html', 'tour/scope-tour.es.json', 'tour/scope-tour.es.js', 'tour/es/01.mp3', 'languages.json']) assert.ok(fs.existsSync(path.join(out, f)), f);
    const m = JSON.parse(fs.readFileSync(path.join(out, 'languages.json'), 'utf8'));
    assert.equal(m.schema, 1); assert.equal(m.languages[0].scopeVersion, '93.390'); assert.match(m.languages[0].sha256, /^[0-9a-f]{64}$/);
    assert.deepEqual(checkStaged({ dir: out }).problems, []);
    const si = writeSiteIndex({ pub: path.dirname(out), site: 'https://example.org', base: '/scope', log: quiet });
    assert.ok(si.entries.some((e) => e.loc.endsWith('/es/')) && si.entries.some((e) => e.loc.endsWith('/es/manual/')), JSON.stringify(si.entries));
  });

  it('stops on a language build with a problem, naming each one', () => {
    const cases = [
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace('lang="es"', 'lang="en"'); }, /declares <html lang="en">/],
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace('93.390', '93.380'); }, /calculator version 93\.380, the English page 93\.390/],
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace(' window.SCOPE_API = {};', ''); }, /no window\.SCOPE_API/],
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace('<script>', '<script>applyTranslations("en");'); }, /resets <html lang> to "en"/],
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace(/(rel="canonical" href=")[^"]+/, '$1' + SITE); }, /names https:\/\/example\.org\/scope\/ as canonical/],
      [(m, f) => { f['es/index.html'] = f['es/index.html'].replace('../../legacy/', '../legacy/'); }, /names \.\.\/legacy\/scope\/ \(\/scope\/legacy\/scope\/\), which is not staged/],
      [(m, f) => { f['es/manual/index.html'] = f['es/manual/index.html'].replace('../../scope-release-notes.json', '../scope-release-notes.json'); }, /manual\/index\.html names \.\.\/scope-release-notes\.json/],
      [(m, f) => { f['es/manual/index.html'] = f['es/manual/index.html'].replace('id="saveshare"', 'id="guardar"'); }, /lacks 1 anchor.*saveshare/],
      [(m, f) => { f['tour/scope-tour.es.js'] = null; }, /tour\/scope-tour\.es\.js is neither/],
      [(m, f) => { f['es/index.html'] = null; }, /its page .* is missing/],
      [(m) => { m.languages[0].view = { loading: 'sin enlace' }; }, /"view"\.loading must hold \{link\} exactly once/],
      [(m) => { m.languages.push({ ...m.languages[0] }); }, /es: listed twice/],
    ];
    for (const [edit, re] of cases) {
      const { out, src } = fixture(edit);
      assert.throws(() => stageLanguages({ src, out, log: quiet }), re, String(re));
      assert.ok(!fs.existsSync(path.join(out, 'languages.json')), 'no manifest after a problem: ' + re);
    }
    const none = tmp('scope-lang-empty-');
    assert.deepEqual(stageLanguages({ src: none, out: fixture().out, log: quiet }).staged, []);
    assert.throws(() => stageLanguages({ src: none, out: fixture().out, required: true, log: quiet }), /has no languages\.json/);
    const o = fixture(); stageLanguages({ src: o.src, out: o.out, log: quiet });
    assert.ok(fs.existsSync(path.join(o.out, 'languages.json')));
    stageLanguages({ src: none, out: o.out, log: quiet });
    assert.ok(!fs.existsSync(path.join(o.out, 'languages.json')), 'a staging without languages removes an earlier manifest');
  });

  it('#753: the number format of each language page is read from the page, checked against the manifest and recorded', () => {
    const fmt = (mode) => (m, f) => { f['es/index.html'] = f['es/index.html'].replace('<script>', `<script>var SCOPE_NUM_FORMAT = { mode: '${mode}', locale: 'es-ES', input: 'parser' };`); };
    // a page without SCOPE_NUM_FORMAT prints as the English page
    const a = fixture(); stageLanguages({ src: a.src, out: a.out, log: quiet });
    assert.equal(JSON.parse(fs.readFileSync(path.join(a.out, 'languages.json'), 'utf8')).languages[0].numberFormat, 'en');
    // the page's format is recorded; the manifest's flags of the translation are kept as given
    const b = fixture((m, f) => { fmt('point-space')(m, f); m.languages[0].numberFormat = 'point-space'; m.languages[0].machineTranslated = true; m.languages[0].reviewed = false; });
    stageLanguages({ src: b.src, out: b.out, log: quiet });
    const mb = JSON.parse(fs.readFileSync(path.join(b.out, 'languages.json'), 'utf8')).languages[0];
    assert.equal(mb.numberFormat, 'point-space'); assert.equal(mb.machineTranslated, true); assert.equal(mb.reviewed, false);
    assert.equal(pageFacts(path.join(b.out, 'es', 'index.html')).numberFormat, 'point-space');
    const L = new LanguageSet(SITE, readLanguages(b.out).entries);
    const es = L.pick('es', null);
    assert.equal(es.numberFormat, 'point-space'); assert.match(es.note, /The Español page was translated by AI; the English page is the reference\./);
    assert.deepEqual(L.list().map((e) => [e.code, e.numberFormat, e.machineTranslated]), [['en', 'en', false], ['es', 'point-space', true]]);
    assert.equal(L.pick('fr', null).numberFormat, 'en');
    // a manifest that says otherwise stops the staging; an unknown format too
    const c = fixture((m, f) => { fmt('point-space')(m, f); m.languages[0].numberFormat = 'en'; });
    assert.throws(() => stageLanguages({ src: c.src, out: c.out, log: quiet }), /the manifest says numberFormat en, its page prints point-space/);
    const d = fixture((m) => { m.languages[0].numberFormat = 'comma'; });
    assert.throws(() => stageLanguages({ src: d.src, out: d.out, log: quiet }), /numberFormat "comma" is not one of en, point-space, native/);
    // the server keeps the page's format when a hand-edited manifest disagrees, and says so
    const mf = path.join(b.out, 'languages.json'), m2 = JSON.parse(fs.readFileSync(mf, 'utf8')); m2.languages[0].numberFormat = 'en'; fs.writeFileSync(mf, JSON.stringify(m2));
    const r2 = readLanguages(b.out);
    assert.equal(r2.entries[1].numberFormat, 'point-space'); assert.ok(r2.dropped.some((x) => /numberFormat "en", its page prints point-space/.test(x)), JSON.stringify(r2.dropped));
  });

  it('#753: the view prints the Total and its interval in the language page\'s number format', () => {
    const view = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'view.html'), 'utf8');
    const src = /function fmtNums\(s\) \{[\s\S]*?\n  \}\n/.exec(view);
    assert.ok(src, 'fmtNums in src/view.html');
    const make = (numFmt, numLocale) => new Function('numFmt', 'viewLang', 'numLocale', src[0] + '; return fmtNums;')(numFmt, numFmt === 'en' ? null : { code: 'x' }, numLocale);
    const ps = make('point-space', 'fr');
    assert.equal(ps('1,674'), '1\u202F674'); assert.equal(ps('1,500–1,800'), '1\u202F500–1\u202F800'); assert.equal(ps('12,345,678'), '12\u202F345\u202F678');
    assert.equal(ps('542'), '542'); assert.equal(ps('0.95'), '0.95'); assert.equal(ps('1\u202F674'), '1\u202F674'); assert.equal(ps('95% UI 1,520–2,010'), '95% UI 1\u202F520–2\u202F010');
    assert.equal(make('en', 'en')('1,674'), '1,674');
    const nat = make('native', 'de-DE');
    assert.equal(nat('1,674 (0.95)'), '1.674 (0,95)'); assert.equal(nat('542'), '542');
  });

  it('site_refs: an hreflang link must be staged and returned', () => {
    const a = fixture(); stageLanguages({ src: a.src, out: a.out, log: quiet });
    fs.writeFileSync(path.join(a.out, 'es/index.html'), fs.readFileSync(path.join(a.out, 'es/index.html'), 'utf8').replace('<link rel="alternate" hreflang="en" href="https://example.org/scope/">', ''));
    assert.ok(checkStaged({ dir: a.out }).problems.some((p) => /hreflang link https:\/\/example\.org\/scope\/es\/ does not name https:\/\/example\.org\/scope\/ back/.test(p)));
    const b = fixture(); stageLanguages({ src: b.src, out: b.out, log: quiet });
    fs.writeFileSync(path.join(b.out, 'index.html'), page({ alternates: [['en', SITE], ['es', SITE + 'es/'], ['de', SITE + 'de/']] }));
    assert.ok(checkStaged({ dir: b.out }).problems.some((p) => /alternate de https:\/\/example\.org\/scope\/de\/ is not staged/.test(p)));
    assert.deepEqual(relativeRefs('<a href="manual/">x</a><a href="https://x.org/">y</a><a href="#s">z</a><a href="${u}">t</a><b data-code-src="patchIccPy"></b><script>f("../tour/a.js")</script>').sort(), ['../tour/a.js', 'manual/']);
  });
});

// ---- end to end --------------------------------------------------------------------------------------------------------------------
const ogUrl = (html) => (/<meta property="og:url" content="([^"]+)"/.exec(html) || /<link rel="canonical" href="([^"]+)"/.exec(html) || [])[1];

/** A site staged from STATIC_DIR with a synthetic "es": the English page declared as Spanish, with the paths a language folder needs. */
// #802: the English pages name the release's nine language versions (hreflang); the synthetic site has English and Spanish only, so its
// pages keep the alternates of those two (and x-default), as a site built with those two languages would
const onlyEnEs = (h) => h.replace(/<link rel="alternate" hreflang="([^"]+)"[^>]*>/g, (m, l) => (/^(en|es|x-default)$/.test(l) ? m : ''));
function syntheticSite() {
  const t = tmp('scope-lang-site-'), site = path.join(t, 'site'), src = path.join(t, 'langs');
  fs.cpSync(staticDir(), site, { recursive: true, filter: (s) => !path.basename(s).startsWith('.') });
  for (const f of fs.readdirSync(site, { recursive: true })) { const fp = path.join(site, String(f)); if (/\.html$/.test(fp) && fs.statSync(fp).isFile()) fs.writeFileSync(fp, onlyEnEs(fs.readFileSync(fp, 'utf8'))); }
  const en = fs.readFileSync(path.join(site, 'index.html'), 'utf8'), base = ogUrl(en);
  const es = en.replace('<html lang="en"', '<html lang="es"')
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${base}es/"`).replace(/(<meta property="og:url" content=")[^"]*"/, `$1${base}es/"`)
    .replace(/href="llms\.txt"/g, 'href="../llms.txt"').replace(/(["'])\.\/scope-release-notes\.json\1/g, '$1../scope-release-notes.json$1')
    .replace(/(["'])\.\/tour\/scope-tour\.js\1/g, '$1../tour/scope-tour.js$1').replace(/(["'])\.\.\/legacy\//g, '$1../../legacy/')
    .replace(/applyTranslations\((["'])en\1\)/g, 'void 0');   // the v27 stub's call, which resets <html lang> (the language switcher retires it)
  w(src, 'es/index.html', es);
  fs.cpSync(path.join(site, 'manual'), path.join(src, 'es', 'manual'), { recursive: true });
  const mp = path.join(src, 'es', 'manual', 'index.html');
  fs.writeFileSync(mp, fs.readFileSync(mp, 'utf8').replace('<html lang="en"', '<html lang="es"').replace(/(<link rel="canonical" href=")[^"]*"/, `$1${base}es/manual/"`)
    .replace(/(["'])\.\.\/scope-release-notes\.json\1/g, '$1../../scope-release-notes.json$1'));
  w(src, 'languages.json', JSON.stringify({ schema: 1, languages: [{ code: 'es', name: 'Español', englishName: 'Spanish', htmlLang: 'es', hreflang: 'es', dir: 'ltr', manual: true, tour: false, view: VIEW_ES }] }));
  stageLanguages({ src, out: site, required: true, log: quiet });
  const problems = checkStaged({ dir: site }).problems;
  if (problems.length) throw new Error('the synthetic site has problems:\n' + problems.join('\n'));
  return site;
}

/** Opens a calculator address in a separate browser and reads the plan it shows, whatever the page's language. */
async function readPlan(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  try {
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await ctx.addInitScript(() => { window.__t = []; const o = () => new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('preset-toast')) window.__t.push(String(n.className)); }))).observe(document.body, { childList: true }); if (document.body) o(); else document.addEventListener('DOMContentLoaded', o); });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    const u = new URL(url); u.searchParams.set('liveci', '0');
    await page.goto(u.toString(), { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!(window.SCOPE_API && window._publishedResult), null, { timeout: 120000 });
    let toast = null;
    if (u.searchParams.get('input')) {   // the share link's toast: a value-set toast of kind success (its words are the page's language)
      toast = await (await page.waitForFunction(() => window.__t.find((c) => /value-set-toast/.test(c)) || false, null, { timeout: 30000 })).jsonValue();
    }
    await page.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
    // a card filled after the calculation settles (the Power card of a reader study, from its exact power) is waited for: the cards'
    // values must read the same twice, 600 ms apart (at most 30 s), before they are compared with the other page
    await page.waitForFunction(() => { const k = JSON.stringify(Object.entries(window.SCOPE_API.results().cards || {}).map(([id, c]) => [id, c.valueNumeric ?? null]));
      const w = window.__cardsSeen || (window.__cardsSeen = { k: null, at: 0 }), now = Date.now();
      if (k !== w.k) { w.k = k; w.at = now; return false; } return now - w.at >= 600; }, null, { timeout: 30000, polling: 150 });
    const r = await page.evaluate(async () => {
      const A = window.SCOPE_API, res = A.results(), cards = {};
      for (const [id, c] of Object.entries(res.cards || {})) cards[id] = c.valueNumeric ?? null;
      const design = {}; A.design().forEach((g) => { if (g.value != null) design[g.name] = g.value; });
      const sl = await A.shareLink('https://example.invalid/scope/');
      return { lang: document.documentElement.getAttribute('lang'), title: document.title, total: document.getElementById('nTotal').textContent.replace(/\s+/g, ' ').trim(),
        sticky: ((document.getElementById('stickyTotalValue') || {}).textContent || '').trim(), nTotal: window._publishedResult.nTotal, status: window._publishedResult.status,
        statusCode: res.status ? res.status.code : null, cards, design, payload: sl && sl.payload, version: A.info().scopeVersion };
    });
    return { ...r, toast, errors };
  } finally { await ctx.close(); }
}

const hostPage = (toolResult) => `<!doctype html><meta charset="utf-8"><title>fake MCP Apps host</title><body>
<iframe id="v" src="/view.html" style="width:100%;max-width:900px;height:1000px;border:0"></iframe>
<script>
  window.log = []; window.modelContext = [];
  const TOOL_RESULT = ${JSON.stringify(toolResult).replace(/</g, '\\u003c')};
  const v = document.getElementById('v');
  const reply = (id, result) => v.contentWindow.postMessage({ jsonrpc: '2.0', id, result }, '*');
  addEventListener('message', (e) => {
    if (e.source !== v.contentWindow) return;
    const m = e.data; if (!m || m.jsonrpc !== '2.0') return;
    log.push(m.method || 'response');
    if (m.method === 'ui/initialize') reply(m.id, { protocolVersion: '2026-01-26', hostInfo: { name: 'fake-host', version: '1.0.0' },
      hostCapabilities: { openLinks: {}, updateModelContext: { text: {}, structuredContent: {} } },
      hostContext: { theme: 'light', displayMode: 'inline', availableDisplayModes: ['inline', 'fullscreen'], containerDimensions: { maxHeight: 1400 } } });
    else if (m.method === 'ui/notifications/initialized') v.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: TOOL_RESULT }, '*');
    else if (m.method === 'ui/update-model-context') { modelContext.push(m.params); reply(m.id, {}); }
    else if (m.id != null) reply(m.id, {});
  });
</script></body>`;

// a language page may print its numbers in its own format (resources.numberFormat of #748's builder: point-space groups with U+202F,
// 1 674); read a printed number as the English page prints it before comparing (the identity for a page in the English format)
const enNum = (s) => String(s == null ? '' : s).replace(/(\d)[\u202F\u00A0 ](?=\d{3}(?!\d))/g, '$1,');   // readPlan folds U+202F into a space
const DESIGNS = [
  ['the default design with W 0.04', { inputs: { W: 0.04 } }],
  ['FDA-style sensitivity and specificity', { design: { style: 'fda' } }],
  ['an Assistive reader study', { design: { mode: 'assistive' } }],
  ['a Hybrid workflow', { design: { mode: 'hybrid' } }],
  ['a multi-label output', { design: { outcome: 'multi' } }],
];

describe('languages end to end: links, view, manual and the same numbers on the language page', () => {
  let srv, client, browser, site, lang, entry, other, manifest;
  const S = {};
  before(async () => {
    // #829: a STATIC_DIR staged with real language pages (the public repository holds them) is tested as it is
    const real = (d) => { try { return JSON.parse(fs.readFileSync(path.join(d, 'languages.json'), 'utf8')).languages.length > 0; } catch { return false; } };
    site = process.env.SCOPE_LANG_STATIC_DIR ? path.resolve(process.env.SCOPE_LANG_STATIC_DIR) : real(staticDir()) ? staticDir() : syntheticSite();
    manifest = JSON.parse(fs.readFileSync(path.join(site, 'languages.json'), 'utf8'));
    entry = manifest.languages.find((x) => x.code === (process.env.SCOPE_LANG_CODE || (manifest.languages.some((l) => l.code === 'es') ? 'es' : manifest.languages[0].code)));
    assert.ok(entry, 'a language in ' + site);
    lang = entry.code;
    other = ['fr', 'de', 'it', 'ja', 'ko', 'nl', 'pl', 'sv'].find((c) => !manifest.languages.some((x) => x.code === c));
    srv = await startServer({ STATIC_DIR: site }); client = await mcpClient(srv.origin); browser = await launchBrowser();
  });
  after(async () => { try { await client.close(); } catch { /* closed */ } if (browser) await browser.close(); if (srv) await srv.stop(); });

  it('every tool takes `language`, its description lists the published languages, and the instructions say how to use it', async () => {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 14);
    for (const t of tools) assert.ok(t.inputSchema.properties.language && t.inputSchema.properties.language.type === 'string', 'language in ' + t.name);
    const show = tools.find((t) => t.name === 'scope_show_calculator');
    assert.match(show.inputSchema.properties.language.description, new RegExp(`${lang} \\(${entry.name}\\)`));
    assert.match(client.getInstructions(), new RegExp(`pass its code as \`language\``));
  });

  it('scope_about lists the languages, and gives the addresses in the language asked for', async () => {
    const plain = (await call(client, 'scope_about')).structuredContent;
    assert.equal(plain.calculatorUrl, srv.base); assert.equal(plain.language, undefined);
    assert.deepEqual(plain.languages.map((x) => x.code), ['en', ...manifest.languages.map((x) => x.code)]);
    const r = await call(client, 'scope_about', { language: lang });
    const d = r.structuredContent;
    assert.equal(d.calculatorUrl, srv.base + lang + '/'); assert.equal(d.releaseNotesUrl, srv.base + lang + '/#release-notes');
    assert.equal(d.manualUrl, entry.manual ? srv.base + lang + '/manual/' : srv.base + 'manual/');
    assert.equal(d.language.code, lang); assert.equal(d.language.available, true); assert.equal(d.language.textLanguage, 'en');
    assert.match(r.content[0].text, new RegExp(`Language: The links in this result open the calculator in ${entry.name}`));
    for (const u of [d.calculatorUrl, d.manualUrl]) assert.equal((await fetch(u)).status, 200, u);
  });

  for (const [name, args] of DESIGNS) {
    it(`scope_calculate (${name}): the links open the ${'language'} page, which shows the same plan and numbers as the English page`, async (t) => {
      const r = await call(client, 'scope_calculate', { ...args, waitForIntervals: false, language: lang });
      const d = r.structuredContent;
      assert.equal(r.isError, undefined, r.content[0].text);
      assert.ok(d.shareUrl.startsWith(srv.base + lang + '/?input='), d.shareUrl);
      assert.ok(d.sectionUrls.results.startsWith(srv.base + lang + '/?input=') && d.sectionUrls.results.endsWith('#section-04'));
      assert.equal(d.language.code, lang); assert.equal(d.linkLength, d.shareUrl.length);
      const e = new URL(srv.base); e.searchParams.set('input', d.state); const enUrl = e.toString();
      assert.equal(new URL(d.shareUrl).searchParams.get('input'), d.state);
      const [es, en] = [await readPlan(browser, d.shareUrl), await readPlan(browser, enUrl)];
      assert.equal(es.lang.toLowerCase(), entry.htmlLang.toLowerCase()); assert.equal(en.lang, 'en');
      assert.match(es.toast, /preset-toast-success/); assert.match(en.toast, /preset-toast-success/);
      assert.equal(es.version, en.version);
      assert.equal(enNum(es.total), d.total.value); assert.equal(en.total, d.total.value);
      assert.equal(enNum(es.sticky), en.sticky); assert.equal(es.nTotal, en.nTotal); assert.equal(es.status, en.status); assert.equal(es.statusCode, en.statusCode);
      assert.deepEqual(es.design, en.design); assert.deepEqual(es.design, d.design);
      // the Power card is painted by the planning-interval engine (_v9308_paintSecondary) from its quick estimate, which a page with
      // ?liveci=0 may finish after the reads: compared when both pages show it, otherwise left out (and said so)
      const late = ['achievablePowerValue'].filter((k) => (k in es.cards) !== (k in en.cards));
      for (const k of late) { delete es.cards[k]; delete en.cards[k]; t.diagnostic(`${k} shown on one page only (painted later): not compared`); }
      assert.deepEqual(es.cards, en.cards, 'the result cards (valueNumeric) on both pages');
      assert.equal(es.payload, en.payload, 'the language page shares the same plan');
      assert.deepEqual(es.errors, []); assert.deepEqual(en.errors, []);
      const nums = Object.values(es.cards).filter(Number.isFinite);
      assert.ok(Number.isFinite(es.nTotal) && nums.length >= 1, 'numbers were compared: ' + JSON.stringify(es.cards));
      t.diagnostic(`${lang} "${es.title.slice(0, 60)}" vs en "${en.title.slice(0, 60)}": Total ${es.total} (nTotal ${es.nTotal}), ${nums.length} numeric cards equal: ${JSON.stringify(es.cards)}`);
      S[name] = d;
    });
  }

  it('scope_show_calculator: the view embeds the language page, speaks its words and tells the model; the fallback too', async () => {
    const d0 = S[DESIGNS[0][0]];
    const shown = await call(client, 'scope_show_calculator', { state: d0.state, language: lang });
    const sc = shown.structuredContent;
    const u = new URL(sc.embedUrl);
    assert.equal(u.origin + u.pathname, srv.base + lang + '/'); assert.equal(u.searchParams.get('embed'), 'mcp'); assert.equal(u.hash, '#section-04');
    assert.ok(sc.openUrl.startsWith(srv.base + lang + '/?input='));
    if (entry.view) assert.deepEqual(sc.language.viewText, entry.view); else assert.equal(sc.language.viewText, undefined);
    const view = (await client.readResource({ uri: 'ui://scope/calculator.html' })).contents[0].text;
    const hostPort = await freePort();
    const silent = { ...shown, structuredContent: { ...sc, embedUrl: `http://localhost:${hostPort}/silent.html?embed=mcp` } };
    const host = http.createServer((req, res) => {
      const send = (b) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(b); };
      if (req.url.startsWith('/view.html')) return send(view);
      if (req.url.startsWith('/host.html')) return send(hostPage(shown));
      if (req.url.startsWith('/host-silent.html')) return send(hostPage(silent));
      if (req.url.startsWith('/silent.html')) return send('<!doctype html><title>silent</title><p>no bridge</p>');
      res.writeHead(404); res.end();
    });
    await new Promise((r) => host.listen(hostPort, 'localhost', r));
    const T = { ...VIEW_TEXT_EN, ...(entry.view || {}) };
    try {
      const ctx = await browser.newContext({ viewport: { width: 1000, height: 1100 } });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${hostPort}/host.html`);
      await page.waitForFunction(() => window.modelContext.length > 0, null, { timeout: 120000, polling: 250 });
      const mc = await page.evaluate(() => window.modelContext[window.modelContext.length - 1]);
      assert.match(mc.content[0].text, new RegExp(`Total cohort ${d0.total.value}\\b`));
      assert.match(mc.content[0].text, new RegExp(`shown in ${entry.name} \\(${lang}\\): pass language="${lang}"`));
      assert.equal(mc.structuredContent.scope.language, lang);
      assert.ok(mc.structuredContent.scope.shareUrl.startsWith(srv.base + lang + '/?input='), 'the page itself shares on its own address');
      const calc = page.frames().find((f) => f.url().startsWith(srv.base + lang + '/') && f.url().includes('embed=mcp'));
      assert.ok(calc, 'the language page in the view');
      assert.equal((await calc.evaluate(() => document.documentElement.getAttribute('lang'))).toLowerCase(), entry.htmlLang.toLowerCase());
      assert.equal(enNum(await calc.evaluate(() => document.getElementById('nTotal').textContent.trim())), d0.total.value);
      const vf = page.frames().find((f) => f.url().includes('/view.html'));
      const st = await vf.evaluate(() => ({ lang: document.documentElement.getAttribute('lang'), open: document.getElementById('openLink').textContent, full: document.getElementById('fullBtn').textContent,
        head: document.getElementById('headline').textContent, title: document.getElementById('calc').title, name: document.querySelector('.bar .name').textContent }));
      assert.equal(st.lang, entry.view ? entry.htmlLang : 'en'); assert.equal(st.open, T.openTab); assert.equal(st.full, T.fullScreen);
      assert.equal(st.title, T.frameTitle); assert.equal(st.name, T.title); assert.ok(st.head.startsWith(T.total.split('{total}')[0] + d0.total.value), st.head);
      assert.deepEqual(errors, []);
      const p2 = await ctx.newPage();
      await p2.goto(`http://localhost:${hostPort}/host-silent.html`);
      const v2 = await (async () => { for (let i = 0; i < 100; i++) { const f = p2.frames().find((x) => x.url().includes('/view.html')); if (f) return f; await p2.waitForTimeout(100); } return null; })();
      await v2.waitForFunction(() => !document.getElementById('fallback').hidden, null, { timeout: 30000, polling: 200 });
      const fb = await v2.evaluate(() => ({ p: document.querySelector('#fallback p').textContent, btn: document.getElementById('openBtn').textContent, label: document.querySelector('#fallback label').textContent, link: document.getElementById('linkText').value }));
      assert.deepEqual(fb, { p: T.fallback, btn: T.openCalculator, label: T.linkLabel, link: sc.openUrl });
      await ctx.close();
    } finally { host.close(); }
  });

  it('scope_manual: the sections link the language manual (or the English one), at anchors the page has', async () => {
    const r = await call(client, 'scope_manual', { query: 'share link', language: lang });
    const d = r.structuredContent;
    assert.ok(d.sections.length >= 1);
    const want = entry.manual ? srv.base + lang + '/manual/' : srv.base + 'manual/';
    assert.equal(d.manualUrl, want);
    for (const s of d.sections) {
      assert.ok(s.url.startsWith(want + '#'), s.url);
      const html = await (await fetch(s.url.split('#')[0])).text();
      assert.ok(html.includes(`id="${s.anchor}"`), 'anchor ' + s.anchor + ' on ' + s.url);
    }
    const plain = await call(client, 'scope_manual', { query: 'share link' });
    assert.ok(plain.structuredContent.sections[0].url.startsWith(srv.base + 'manual/#')); assert.equal(plain.structuredContent.language, undefined);
  });

  it('a language that is not published answers with the English page and says so', async () => {
    const r = await call(client, 'scope_calculate', { inputs: { W: 0.04 }, waitForIntervals: false, language: other });
    const d = r.structuredContent;
    assert.ok(d.shareUrl.startsWith(srv.base + '?input=')); assert.equal(new URL(d.shareUrl).searchParams.get('input'), d.state);
    assert.equal(d.language.available, false); assert.equal(d.language.code, 'en'); assert.equal(d.language.requested, other);
    assert.match(r.content[0].text, new RegExp(`not published in "${other}".*${lang} \\(`, 's'));
    const s = (await call(client, 'scope_show_calculator', { state: d.state, language: other })).structuredContent;
    assert.ok(s.embedUrl.startsWith(srv.base + '?input=')); assert.equal(s.language.available, false); assert.equal(s.language.viewText, undefined);
    assert.equal((await call(client, 'scope_manual', { query: 'share link', language: other })).structuredContent.manualUrl, srv.base + 'manual/');
  });

  it('a share link on the language page keeps its language; scope_open_plan reopens it exactly', async () => {
    const d0 = S[DESIGNS[0][0]];
    const g = (await call(client, 'scope_get_inputs', { state: d0.shareUrl })).structuredContent;
    assert.ok(g.shareUrl.startsWith(srv.base + lang + '/?input=')); assert.equal(g.language.matchedBy, 'link');
    const o = (await call(client, 'scope_open_plan', { shareUrl: d0.shareUrl, waitForIntervals: false })).structuredContent;
    assert.equal(o.openedExactly, true, JSON.stringify(o.notExactReasons)); assert.equal(o.total.value, d0.total.value);
    assert.ok(o.shareUrl.startsWith(srv.base + lang + '/?input=')); assert.equal(o.language.code, lang);
    const sh = (await call(client, 'scope_share_link', { state: d0.state, section: 'justification', language: lang })).structuredContent;
    assert.ok(sh.url.startsWith(srv.base + lang + '/?input=') && sh.url.endsWith('#section-05')); assert.equal(sh.linkLength, sh.shareUrl.length);
    const en = (await call(client, 'scope_share_link', { state: d0.shareUrl, language: 'en' })).structuredContent;
    assert.ok(en.shareUrl.startsWith(srv.base + '?input=')); assert.equal(en.language.code, 'en');
    const gl = (await call(client, 'scope_glossary', { query: 'half-width', language: lang })).structuredContent;
    assert.equal(gl.glossaryUrl, srv.base + lang + '/#section-07'); assert.equal(gl.entries[0].slug, 'ciHalfWidth');
  });

  it('HTTP: the language page, its folder address and the manifest are served', async () => {
    const p = await fetch(srv.base + lang + '/');
    assert.equal(p.status, 200); assert.match(await p.text(), new RegExp(`<html lang="${entry.htmlLang}"`, 'i'));
    const redirect = await fetch(srv.base + lang + '?input=x', { redirect: 'manual' });
    assert.equal(redirect.status, 301); assert.equal(redirect.headers.get('location'), new URL(srv.base).pathname + lang + '/?input=x');
    assert.equal((await (await fetch(srv.base + 'languages.json')).json()).schema, 1);
  });
});

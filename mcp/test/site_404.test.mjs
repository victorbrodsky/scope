// The site's page for a missing address (#756, no browser). These tests cover:
// - the page rendered from deploy/site/404.html (base path, fonts, countdown), its languages (English, or English and languages of
//   the site plan) and the guards of the renderer;
// - the language chosen from the address, by the page's own <head> script run on stand-in objects, and what it offers a later script;
// - the check against languages.json, the staging through site_index.mjs, and the live check against a local server.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderNotFoundPage, writeNotFoundPage, checkNotFoundLive, pageLanguages, fontFaces, TEMPLATE } from '../scripts/site_404.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const tmps = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-404-')); tmps.push(d); return d; };
after(() => { for (const t of tmps) fs.rmSync(t, { recursive: true, force: true }); });
const quiet = () => {};
// the 27 languages of the site plan (#748) with their <html lang>; the page carries English and any of the others
const PLAN = { en: 'en', es: 'es', de: 'de', ja: 'ja', fr: 'fr', pt: 'pt-BR', it: 'it', sv: 'sv', no: 'no', nl: 'nl', da: 'da', he: 'he', zh: 'zh-Hans-CN',
  ms: 'ms', id: 'id', th: 'th', ru: 'ru', uk: 'uk', ko: 'ko', hi: 'hi', ar: 'ar', pl: 'pl', tr: 'tr', fa: 'fa', bn: 'bn', vi: 'vi', yue: 'zh-Hant-HK' };
const RTL = ['he', 'ar', 'fa'];
const PAGE = renderNotFoundPage({ base: '/scope' });
const LANGS = pageLanguages(PAGE);
const MULTI = Object.keys(LANGS).length > 1;

// runs the page's <head> script for an address; returns what it set
function headFor(html, pathname) {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  const attrs = {}; const de = { className: '', setAttribute: (k, v) => { attrs[k] = v; } };
  const ctx = { location: { pathname }, document: { documentElement: de, title: 'Page not found · S.C.O.P.E.' }, window: {} };
  vm.runInNewContext(script, ctx);
  const S = ctx.window.__scope404;
  return { S, code: S.code, lang: attrs.lang || 'en', dir: attrs.dir || 'ltr', title: ctx.document.title, hidden: /\bl10n\b/.test(de.className) };
}

describe('site_404: the page for a missing address (#756)', () => {
  it('renders the template with the base path, the fonts and the countdown, and every inline script compiles', () => {
    const html = renderNotFoundPage({ base: '/scope', fonts: '@font-face{font-family:x;src:url(/scope/fonts/x.woff2)}', seconds: 10 });
    assert.doesNotMatch(html, /\{\{[A-Z]+\}\}/);
    assert.doesNotMatch(html, /scope-404-template/, 'the template\'s own line is not served');
    assert.match(html, /var BASE = '\/scope'/);
    assert.match(html, /var L = S\.L, SECONDS = 10;/);
    assert.match(html, /<a class="btn" id="go" href="\/scope\/"/);
    assert.match(html, /<a class="link" id="manual" href="\/scope\/manual\/"/);
    assert.match(html, /<meta name="robots" content="noindex">/);
    assert.match(html, /<!-- scope-404:analytics -->\n<style>/, 'the place of a later analytics snippet, after the head script');
    assert.match(html, /@font-face\{font-family:x/);
    assert.doesNotMatch(html, /https?:\/\//, 'no address of another site');
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
    const root = renderNotFoundPage({ base: '', seconds: 0 });
    assert.match(root, /href="\/"/); assert.match(root, /href="\/manual\/"/); assert.match(root, /SECONDS = 0;/);
  });

  it('refuses a base path that is not a plain path, a countdown out of range and a template without its placeholders', () => {
    for (const b of ['scope', '/sc ope', "/scope'x", '/scope/<x>']) assert.throws(() => renderNotFoundPage({ base: b }), /not a plain path/);
    for (const s of [-1, 1.5, 121]) assert.throws(() => renderNotFoundPage({ base: '/scope', seconds: s }), /whole seconds/);
    assert.throws(() => renderNotFoundPage({ template: '<html></html>', base: '/scope' }), /lacks \{\{BASE\}\}/);
  });

  it('speaks English and only languages of the site plan, each with every text (right to left for Arabic, Hebrew and Persian)', () => {
    assert.ok(LANGS.en, 'English');
    for (const [code, L] of Object.entries(LANGS)) {
      assert.ok(PLAN[code], `${code} is a language of the plan`);
      assert.equal(L.htmlLang, PLAN[code], code);
      assert.equal(L.dir, RTL.includes(code) ? 'rtl' : 'ltr', code);
      assert.equal(Object.keys(L.texts).length, 10, code);
      for (const [k, v] of Object.entries(L.texts)) {
        assert.ok(v.trim(), `${code} ${k}`);
        assert.doesNotMatch(v, /\s—\s/, `${code} ${k}: no em dash as punctuation`);
        assert.doesNotMatch(v, /[‘’]/, `${code} ${k}: straight apostrophes`);
      }
      assert.match(L.texts.count, /\{s\}/, code);
    }
    // the English texts the page shows without JavaScript; the "in English" note only on a page with other languages
    for (const [k, v] of Object.entries(LANGS.en.texts)) {
      if (['count', 'stopped'].includes(k) || (k === 'inEn' && !MULTI)) continue;
      assert.ok(new RegExp(`data-k="${k}"[^>]*>${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<`).test(PAGE), `en ${k} in the markup`);
    }
    if (!MULTI) {
      assert.doesNotMatch(PAGE, /l10n|languages\.json|id="inen"|:lang\(/, 'an English page carries no language code');
    }
  });

  it('takes the language from the address when the page carries it; English otherwise', () => {
    const cases = [['/scope/es/nope', 'es'], ['/scope/fr/manual/nope', 'fr'], ['/scope/ES/x', 'es'], ['/es/', 'es'], ['/scope/zh/', 'zh'],
      ['/scope/yue/x', 'yue'], ['/scope/nope', 'en'], ['/nope', 'en'], ['/scope/en/x', 'en'], ['/legacy/scope/093.37/nope', 'en'],
      ['/scope/xx/', 'en'], ['/scopes/es/', 'en'], ['/scope/constructor/', 'en'], ['/scope/%65s/x', 'es'], ['/scope/ar/nope', 'ar']];
    for (const [p, want] of cases) {
      const code = LANGS[want] ? want : 'en';
      const r = headFor(PAGE, p);
      assert.equal(r.code, code, p); assert.equal(r.lang, LANGS[code].htmlLang, p);
      assert.equal(r.hidden, code !== 'en', `${p}: the texts wait for their language`);
      assert.equal(r.S.path, p); assert.equal(r.S.lang, LANGS[code].htmlLang);
    }
    if (LANGS.ar) { const ar = headFor(PAGE, '/scope/ar/nope'); assert.equal(ar.dir, 'rtl'); assert.equal(ar.title, 'الصفحة غير موجودة · S.C.O.P.E.‎'); }
    if (LANGS.ja) assert.equal(headFor(renderNotFoundPage({ base: '' }), '/ja/x').code, 'ja');
  });

  it('offers a later script the language, the path and hold(), which collects promises (the analytics hook of #725)', () => {
    const { S } = headFor(PAGE, '/scope/nope');
    assert.deepEqual([S.code, S.lang, S.dir, S.base, S.path, S.target, S.published], ['en', 'en', 'ltr', '/scope', '/scope/nope', null, null]);
    S.hold(Promise.resolve(1)); S.hold('not a promise'); S.hold(null);
    assert.equal(S.holds.length, 1);
    for (const ev of ['scope404:ready', 'scope404:stay', 'scope404:open']) assert.ok(PAGE.includes(`emit('${ev.slice(9)}'`), ev);
  });

  it('copies the site\'s font rules with addresses from the site root', () => {
    const pub = tmp(); const fonts = path.join(pub, 'scope', 'fonts'); fs.mkdirSync(fonts, { recursive: true });
    fs.writeFileSync(path.join(fonts, 'scope-fonts.css'), "/* c */\n@font-face {\n  font-family: 'Manrope';\n  src: url(manrope.ab12.woff2) format('woff2');\n}\n");
    fs.writeFileSync(path.join(fonts, 'scope-font-fallbacks.css'), "@font-face { font-family: 'f'; src: local('Arial'); }\n");
    const css = fontFaces(path.join(pub, 'scope'), '/scope');
    assert.match(css, /url\(\/scope\/fonts\/manrope\.ab12\.woff2\)/);
    assert.match(css, /local\('Arial'\)/);
    assert.doesNotMatch(css, /\/\*/);
    assert.equal(fontFaces(path.join(pub, 'none'), '/scope'), '');
  });

  it('writes <pub>/404.html and checks it against languages.json', () => {
    const pub = tmp(); fs.mkdirSync(path.join(pub, 'scope'), { recursive: true });
    const r = writeNotFoundPage({ pub, base: '/scope', seconds: 10, log: quiet });
    assert.ok(fs.existsSync(path.join(pub, '404.html'))); assert.equal(r.languages.length, Object.keys(LANGS).length);
    assert.ok(r.gzip < 20000, `gzipped ${r.gzip} bytes`);
    const lj = (langs) => fs.writeFileSync(path.join(pub, 'scope', 'languages.json'), JSON.stringify({ schema: 1, languages: langs }));
    // a published language the page does not speak: a warning (its missing addresses get the English page), never a stop
    const notSpoken = Object.keys(PLAN).find((c) => c !== 'en' && !LANGS[c]) || null;
    if (notSpoken) {
      lj([{ code: notSpoken, htmlLang: PLAN[notSpoken], dir: RTL.includes(notSpoken) ? 'rtl' : 'ltr' }]);
      const logs = []; const w = writeNotFoundPage({ pub, base: '/scope', log: (m) => logs.push(m) });
      assert.deepEqual(w.missing, [notSpoken]); assert.match(logs.join('\n'), /warning: languages\.json lists/);
    }
    const spoken = Object.keys(LANGS).find((c) => c !== 'en');
    if (spoken) {
      lj([{ code: spoken, htmlLang: LANGS[spoken].htmlLang, dir: LANGS[spoken].dir, manual: true }]);
      assert.deepEqual(writeNotFoundPage({ pub, base: '/scope', log: quiet }).missing, []);
      lj([{ code: spoken, htmlLang: LANGS[spoken].htmlLang, dir: LANGS[spoken].dir === 'rtl' ? 'ltr' : 'rtl' }]);
      assert.throws(() => writeNotFoundPage({ pub, base: '/scope', log: quiet }), new RegExp(`${spoken} is (ltr|rtl) in languages\\.json`));
    }
  });

  it('is written by site_index.mjs at staging, with robots.txt and sitemap.xml', () => {
    const pub = tmp(); fs.mkdirSync(path.join(pub, 'scope'), { recursive: true });
    fs.writeFileSync(path.join(pub, 'scope', 'index.html'), '<!doctype html><html><head><link rel="canonical" href="https://example.com/scope/"></head><body></body></html>');
    const r = spawnSync(process.execPath, [path.join(HERE, '..', 'scripts', 'site_index.mjs'), '--pub', pub, '--site', 'https://example.com', '--base', '/scope'], { encoding: 'utf8', env: { ...process.env, SCOPE_404_SECONDS: '7' } });
    assert.equal(r.status, 0, r.stderr);
    for (const f of ['robots.txt', 'sitemap.xml', '404.html']) assert.ok(fs.existsSync(path.join(pub, f)), f);
    assert.match(fs.readFileSync(path.join(pub, '404.html'), 'utf8'), /[=,]7e3[,;]/);   // 93.40: served minified (SECONDS * 1000 folded)
    assert.doesNotMatch(fs.readFileSync(path.join(pub, '404.html'), 'utf8'), /<!--(?! scope-404:analytics -->)|Firebase/);   // no development comment left
    assert.match(r.stderr, /404\.html written/);
  });

  it('the live check passes when missing addresses answer 404 with the page, and reports a 200, a redirect or the host\'s own page', async () => {
    const pub = tmp(); fs.mkdirSync(path.join(pub, 'scope'), { recursive: true });
    writeNotFoundPage({ pub, base: '/scope', log: quiet });
    const page = fs.readFileSync(path.join(pub, '404.html'));
    let mode = 'faithful';
    const srv = http.createServer((req, res) => {
      if (mode === 'faithful') { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }); return res.end(page); }
      if (mode === 'soft') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
      if (mode === 'redirect') { res.writeHead(302, { location: '/scope/' }); return res.end(); }
      res.writeHead(404, { 'content-type': 'text/html' }); res.end('<title>Page Not Found</title>');
    });
    const port = await new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv.address().port)));
    try {
      const site = `http://127.0.0.1:${port}`;
      assert.deepEqual(await checkNotFoundLive({ site, pub, log: quiet }), []);
      mode = 'soft'; assert.match((await checkNotFoundLive({ site, pub, log: quiet }))[0], /status 200/);
      mode = 'redirect'; assert.match((await checkNotFoundLive({ site, pub, log: quiet }))[0], /status 302 -> \/scope\//);
      mode = 'host'; assert.match((await checkNotFoundLive({ site, pub, log: quiet }))[0], /differs from the staged 404\.html/);
    } finally { srv.close(); }
  });

  it('the template is the one the script reads', () => assert.ok(fs.existsSync(TEMPLATE) && TEMPLATE.endsWith(path.join('deploy', 'site', '404.html'))));
});

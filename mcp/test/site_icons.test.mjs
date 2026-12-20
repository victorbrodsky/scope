// The links to the site's icon files, written by the deployment only (#775, no browser). These tests cover:
// - the five tags (as #690 wrote them into the pages), their place right after the calculator's inline icon (one per line in a readable
//   page, side by side in a minified one), a second run that changes nothing, the exact inverse, and the pages left alone;
// - prepare_static.mjs on a small tree: the calculator, its readable copy and the manual get the links, a listing page does not,
//   version.json names the SHA-256 of the release's files, and a second staging gives the same bytes;
// - site_refs.mjs --require-icons, staged and live (a local server), and the MCP server's version check, which hashes its page
//   without the links (a server of the site's own staging and one of the repository's file are both "current").
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { iconLinks, addSiteIcons, stripSiteIcons, iconProblems, inlineIconEnd, stageSiteIcons, siteOf, DEFAULT_SITE } from '../src/site_icons.mjs';
import { prepareStatic } from '../scripts/prepare_static.mjs';
import { checkStaged, checkLive } from '../scripts/site_refs.mjs';
import { loadConfig } from '../src/config.mjs';
import { VersionCheck } from '../src/version.mjs';

const tmps = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-icons-')); tmps.push(d); return d; };
after(() => { for (const t of tmps) fs.rmSync(t, { recursive: true, force: true }); });
const quiet = () => {};
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// the 93.39 pages named exactly these (#690)
const TAGS_6939 = [
  '<link rel="icon" type="image/png" sizes="96x96" href="https://samplesize.org/scope/icons/favicon-96x96.png">',
  '<link rel="icon" type="image/svg+xml" href="https://samplesize.org/scope/icons/favicon.svg">',
  '<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="https://samplesize.org/scope/icons/favicon.ico">',
  '<link rel="apple-touch-icon" sizes="180x180" href="https://samplesize.org/scope/icons/apple-touch-icon.png">',
  '<link rel="manifest" href="https://samplesize.org/scope/icons/site.webmanifest">'
];
const ICON = '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'><circle cx=\'16\' cy=\'16\' r=\'15.5\' fill=\'%236B1E2A\'/></svg>">';
const ENCODED_ICON = '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;utf8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'%3E%3C/svg%3E">';
const OG = '<meta property="og:url" content="https://samplesize.org/scope/">';
const readable = (extra = '') => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<title>S.C.O.P.E.</title>\n${OG}\n${ICON}\n<!-- scope-fix:site-icons (#775): the deployment writes the links here -->\n\n<script type="application/ld+json">{"@type":"SoftwareApplication"}</script>\n${extra}</head>\n<body><script>window.SCOPE_VERSION = "93.390"; var SCOPE_VERSION = "93.390"; window.SCOPE_API = {};</script></body>\n</html>\n`;
const minified = () => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>S.C.O.P.E.</title>${OG}${ICON}<script type="application/ld+json">{"@type":"SoftwareApplication"}</script></head><body><script>window.SCOPE_VERSION="93.390";window.SCOPE_API={}</script></body></html>`;
const manual = () => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>S.C.O.P.E. User Manual</title>\n<link rel="canonical" href="https://samplesize.org/scope/manual/">\n${ICON}\n<!-- scope-fix:site-icons (#775) -->\n<script type="application/ld+json">{"@type":"TechArticle"}</script>\n</head>\n<body><p>Manual</p></body>\n</html>\n`;
const listing = () => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Privacy</title>\n${ENCODED_ICON}\n</head>\n<body></body>\n</html>\n`;

// small image files of the declared types and sizes (site_refs.mjs reads the PNG header, the ICO header and the SVG tag)
const png = (w, h) => { const b = Buffer.alloc(33); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
function tree() {
  const d = tmp();
  const w = (rel, data) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };
  w('index.html', minified()); w('pathology-ai-sample-size-calculator.html', readable()); w('manual/index.html', manual());
  w('scope-release-notes.json', JSON.stringify({ releases: [{ version: '93.39', release_number: 449, released_at_utc: '2026-12-17T00:00:00Z' }] }));
  w('integrations/listing/privacy-policy.html', listing());
  w('icons/favicon-96x96.png', png(96, 96)); w('icons/apple-touch-icon.png', png(180, 180)); w('icons/icon-192.png', png(192, 192));
  w('icons/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"></svg>\n');
  w('icons/favicon.ico', Buffer.from([0, 0, 1, 0, 1, 0].concat(new Array(16).fill(0))));
  w('icons/site.webmanifest', JSON.stringify({ name: 'S.C.O.P.E.', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }] }));
  return d;
}

describe('site_icons: the links to the site\'s icon files (#775)', () => {
  it('the five tags are the ones the 93.39 pages carried (#690), on the site the pages name', () => {
    assert.deepEqual(iconLinks(), TAGS_6939);
    assert.deepEqual(iconLinks('https://samplesize.org/scope'), TAGS_6939);
    assert.equal(DEFAULT_SITE, 'https://samplesize.org/scope/');
    assert.equal(siteOf(readable()), 'https://samplesize.org/scope/');
    assert.equal(siteOf(manual()), 'https://samplesize.org/scope/manual/');
  });
  it('a readable page: one link per line, right after the inline icon; a second run changes nothing; the inverse is exact', () => {
    const t = readable(), a = addSiteIcons(t);
    assert.equal(a.status, 'added');
    assert.ok(a.text.includes(ICON + '\n' + TAGS_6939.join('\n') + '\n<!-- scope-fix:site-icons'), 'one per line after the icon');
    for (const tag of TAGS_6939) assert.equal(a.text.split(tag).length - 1, 1, 'once: ' + tag);
    const b = addSiteIcons(a.text);
    assert.equal(b.status, 'present'); assert.equal(b.text, a.text);
    assert.equal(stripSiteIcons(a.text), t);
    assert.equal(stripSiteIcons(t), t);
    assert.deepEqual(iconProblems(a.text), []); assert.equal(iconProblems(t).length, 1);
  });
  it('a minified page: the links side by side, as the 93.39 build had them', () => {
    const t = minified(), a = addSiteIcons(t);
    assert.equal(a.status, 'added');
    assert.ok(a.text.includes(ICON + TAGS_6939.join('') + '<script type="application/ld+json">'));
    assert.equal(stripSiteIcons(a.text), t);
    assert.equal(addSiteIcons(a.text).text, a.text);
  });
  it('pages left alone: no inline icon, the listing pages\' encoded icon; a page that names some links only is refused', () => {
    assert.equal(addSiteIcons('<html><head><title>x</title></head><body></body></html>').status, 'no-inline-icon');
    const l = listing(); assert.equal(addSiteIcons(l).status, 'no-inline-icon'); assert.equal(addSiteIcons(l).text, l);
    assert.deepEqual(iconProblems(l), []);
    const partial = readable(TAGS_6939[0] + '\n');
    assert.throws(() => addSiteIcons(partial), /names 1 of the 5 links/);
    assert.equal(iconProblems(partial).length, 1);
    // the inline icon in a script or a style below the head is not the page's icon
    assert.equal(inlineIconEnd('<html><head></head><body><script>var s = \'' + ICON + '\';</script></body></html>'), -1);
    // a build that wrote the links itself, after a comment (93.37 to 93.39): present, and not stripped
    const old = readable().replace('<!-- scope-fix:site-icons (#775): the deployment writes the links here -->', '<!-- #690 -->\n' + TAGS_6939.join('\n'));
    assert.equal(addSiteIcons(old).status, 'present'); assert.equal(stripSiteIcons(old), old); assert.deepEqual(iconProblems(old), []);
  });
});

describe('prepare_static.mjs writes the links into the staged pages (#775)', () => {
  let repo, out, res;
  before(() => { repo = tree(); out = path.join(tmp(), 'static'); res = prepareStatic({ repo, out, log: quiet }); });
  it('the calculator (both builds) and the manual carry them right after the inline icon; the listing page does not', () => {
    const idx = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.ok(idx.includes(ICON + TAGS_6939.join('') + '<script'));
    const rd = fs.readFileSync(path.join(out, 'pathology-ai-sample-size-calculator.html'), 'utf8');
    assert.ok(rd.includes(ICON + '\n' + TAGS_6939.join('\n') + '\n'));
    const mn = fs.readFileSync(path.join(out, 'manual', 'index.html'), 'utf8');
    assert.ok(mn.includes(ICON + '\n' + TAGS_6939.join('\n') + '\n'));
    assert.equal(fs.readFileSync(path.join(out, 'privacy.html'), 'utf8'), listing());
    assert.deepEqual(res.refs.icons.added.sort(), ['index.html', 'manual/index.html', 'pathology-ai-sample-size-calculator.html']);
    assert.deepEqual(res.refs.problems, []);
    // every page as served differs from the repository's file by the links alone
    for (const f of ['index.html', 'pathology-ai-sample-size-calculator.html', 'manual/index.html'])
      assert.equal(stripSiteIcons(fs.readFileSync(path.join(out, f), 'latin1')), fs.readFileSync(path.join(repo, f), 'latin1'), f);
  });
  it('every address they name is checked as staged, the icon files included', () => {
    for (const tag of TAGS_6939) assert.ok(res.refs.checked.some((c) => tag.includes(c.split(' ').pop())), 'checked: ' + tag);
    assert.ok(res.refs.checked.some((c) => c.startsWith('manifest icon ')), 'the manifest\'s icons are checked');
  });
  it('version.json names the SHA-256 of the release\'s files (without the links), as the MCP server hashes its page', () => {
    const v = JSON.parse(fs.readFileSync(path.join(out, 'version.json'), 'utf8'));
    assert.equal(v.scope_version, '93.390');
    assert.equal(v.sha256['index.html'], sha(fs.readFileSync(path.join(repo, 'index.html'))));
    assert.equal(v.sha256['pathology-ai-sample-size-calculator.html'], sha(fs.readFileSync(path.join(repo, 'pathology-ai-sample-size-calculator.html'))));
  });
  it('a second staging gives the same bytes, and the links are never written twice', () => {
    const out2 = path.join(tmp(), 'static'); prepareStatic({ repo, out: out2, log: quiet });
    for (const f of ['index.html', 'pathology-ai-sample-size-calculator.html', 'manual/index.html', 'privacy.html', 'version.json'])
      assert.ok(fs.readFileSync(path.join(out, f)).equals(fs.readFileSync(path.join(out2, f))), f);
    const again = stageSiteIcons({ dir: out, log: quiet });
    assert.deepEqual(again.added, []); assert.equal(again.present.length, 3);
  });
  it('site_refs --require-icons: a staged page with the inline icon and without the links is a problem (staged and live)', async () => {
    const d = path.join(tmp(), 'static'); fs.cpSync(out, d, { recursive: true });
    const mp = path.join(d, 'manual', 'index.html');
    fs.writeFileSync(mp, stripSiteIcons(fs.readFileSync(mp, 'latin1')), 'latin1');
    assert.deepEqual(checkStaged({ dir: d, log: quiet }).problems, []);
    const p = checkStaged({ dir: d, log: quiet, icons: true }).problems;
    assert.equal(p.length, 1); assert.match(p[0], /^manual\/index\.html: carries the inline icon and names 0 of the 5 links/);
    assert.deepEqual(checkStaged({ dir: out, log: quiet, icons: true }).problems, []);
    // live: a local server answers the page with and without the links (the icons are on another origin: named, not fetched)
    let body = fs.readFileSync(path.join(out, 'index.html'));
    const server = http.createServer((req, res2) => { res2.writeHead(200, { 'content-type': 'text/html' }); res2.end(body); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const url = `http://127.0.0.1:${server.address().port}/scope/`;
      assert.deepEqual((await checkLive({ siteUrl: url, icons: true })).problems, []);
      body = Buffer.from(stripSiteIcons(body.toString('latin1')), 'latin1');
      const lp = (await checkLive({ siteUrl: url, icons: true })).problems;
      assert.equal(lp.length, 1); assert.match(lp[0], /names 0 of the 5 links/);
      assert.deepEqual((await checkLive({ siteUrl: url })).problems, []);
    } finally { server.close(); }
  });
  it('the MCP server\'s version check: current for the staged page and for the repository\'s file alike', async () => {
    const v = JSON.parse(fs.readFileSync(path.join(out, 'version.json'), 'utf8'));
    const server = http.createServer((req, res2) => { res2.writeHead(200, { 'content-type': 'application/json' }); res2.end(JSON.stringify(v)); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    try {
      const cfg = loadConfig({ SCOPE_VERSION_URL: `http://127.0.0.1:${server.address().port}/scope/version.json`, SCOPE_VERSION_CHECK_GAP_MS: '20', SCOPE_VERSION_CHECK_TIMEOUT_MS: '1000', SCOPE_VERSION_CHECK_EVERY_MS: '0' });
      const catalog = { version: '93.39', info: { source: { scopeVersion: '93.390' } } };
      for (const indexPath of [path.join(out, 'index.html'), path.join(repo, 'index.html')]) {
        const vc = new VersionCheck({ cfg, catalog, engine: { indexPath } }); await vc.run();
        assert.equal(vc.state.status, 'current', indexPath);
      }
      const edited = path.join(tmp(), 'index.html'); fs.writeFileSync(edited, fs.readFileSync(path.join(out, 'index.html'), 'utf8').replace('S.C.O.P.E.</title>', 'S.C.O.P.E. edited</title>'));
      const vc = new VersionCheck({ cfg, catalog, engine: { indexPath: edited } }); await vc.run();
      assert.equal(vc.state.status, 'modified');
    } finally { server.close(); }
  });
});

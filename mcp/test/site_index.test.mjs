// robots.txt and sitemap.xml of the deployed site (#722, no browser). These tests cover:
// - which staged pages the sitemap lists (self-canonical and indexable), and that /legacy/ stays crawlable and out of the sitemap;
// - lastmod from git, the guard against a sitemap page that robots.txt blocks, and the mirror case (no sitemap);
// - the live check against a local server.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { writeSiteIndex, checkLive, pageTags, servedUrl } from '../scripts/site_index.mjs';

const SITE = 'https://samplesize.org';
const page = (canonical, robots = 'index,follow', body = '') =>
  `<!doctype html><html><head><meta name="robots" content="${robots}">${canonical ? `<link rel="canonical" href="${canonical}">` : ''}</head><body>${body}</body></html>`;
const tmps = [];
function site(base = '/scope') {
  const pub = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-si-')); tmps.push(pub);
  const w = (rel, text) => { const p = path.join(pub, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  // the calculator's scripts hold tag-like strings: only the <head> counts
  w(`${base}/index.html`, page(`${SITE}${base}/`, 'index,follow', `<script>var t = '<meta name="robots" content="noindex">';</script>`));
  w(`${base}/manual/index.html`, page(`${SITE}${base}/manual/`));
  w(`${base}/pathology-ai-sample-size-calculator.html`, page(`${SITE}${base}/`));
  w(`${base}/privacy.html`, '<!doctype html><html><head><title>Privacy</title></head><body></body></html>');
  w(`${base}/draft.html`, page(`${SITE}${base}/draft.html`, 'noindex'));
  w('legacy/scope/index.html', page(`${SITE}/legacy/scope/`, 'noindex'));
  w('legacy/scope/093.36/app/index.html', page(`${SITE}/legacy/scope/093.36/app/`));
  return pub;
}
after(() => { for (const t of tmps) fs.rmSync(t, { recursive: true, force: true }); });
const quiet = () => {};

describe('site_index: robots.txt and sitemap.xml (#722)', () => {
  it('lists only the self-canonical, indexable pages under the base path', () => {
    const pub = site();
    const r = writeSiteIndex({ pub, site: SITE, base: '/scope', log: quiet });
    assert.deepEqual(r.entries.map((e) => e.loc), [`${SITE}/scope/`, `${SITE}/scope/manual/`]);
    const sm = fs.readFileSync(path.join(pub, 'sitemap.xml'), 'utf8');
    assert.match(sm, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
    assert.doesNotMatch(sm, /legacy|draft|privacy|pathology-ai|changefreq|priority|lastmod/);
    assert.equal(r.skipped.length, 3);
  });

  it('robots.txt disallows the services only, keeps /legacy/ crawlable and names the sitemap', () => {
    const pub = site();
    writeSiteIndex({ pub, site: SITE, base: '/scope', log: quiet });
    const rb = fs.readFileSync(path.join(pub, 'robots.txt'), 'utf8');
    const rules = rb.split('\n').filter((l) => !l.startsWith('#') && l.trim());
    assert.deepEqual(rules, ['User-agent: *', 'Disallow: /scope/mcp', 'Disallow: /scope/healthz', `Sitemap: ${SITE}/sitemap.xml`]);
    assert.doesNotMatch(rules.join('\n'), /legacy/);
  });

  it('at the site root, /legacy/ is still left out of the sitemap', () => {
    const pub = site('');
    const r = writeSiteIndex({ pub, site: SITE, base: '', log: quiet });
    assert.deepEqual(r.entries.map((e) => e.loc), [`${SITE}/`, `${SITE}/manual/`]);
    assert.match(r.robots, /^Disallow: \/mcp$/m);
  });

  it('lastmod is the date of the last commit of the page in a git checkout', () => {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-si-git-')); tmps.push(repo);
    fs.mkdirSync(path.join(repo, 'manual'));
    fs.writeFileSync(path.join(repo, 'index.html'), 'x'); fs.writeFileSync(path.join(repo, 'manual', 'index.html'), 'y');
    const env = { ...process.env, GIT_AUTHOR_DATE: '2026-12-01T10:00:00Z', GIT_COMMITTER_DATE: '2026-12-01T10:00:00Z' };
    // a throwaway commit with an empty e-mail: the public export refuses any e-mail address in its files
    const git = (...a) => assert.equal(spawnSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=', ...a], { env }).status, 0);
    git('init', '-q'); git('add', '.'); git('commit', '-q', '-m', 'one');
    const pub = site();
    const r = writeSiteIndex({ pub, site: SITE, base: '/scope', repo, log: quiet });
    assert.deepEqual(r.entries.map((e) => e.lastmod), ['2026-12-01T10:00:00Z', '2026-12-01T10:00:00Z']);
    assert.match(fs.readFileSync(path.join(pub, 'sitemap.xml'), 'utf8'), /<lastmod>2026-12-01T10:00:00Z<\/lastmod>/);
  });

  it('refuses a sitemap page that robots.txt would block', () => {
    const pub = site();
    fs.mkdirSync(path.join(pub, 'scope', 'mcp-guide'));
    fs.writeFileSync(path.join(pub, 'scope', 'mcp-guide', 'index.html'), page(`${SITE}/scope/mcp-guide/`));
    assert.throws(() => writeSiteIndex({ pub, site: SITE, base: '/scope', log: quiet }), /would block .*mcp-guide/);
  });

  it('a mirror (pages canonical elsewhere) gets no sitemap and a robots.txt that names none', () => {
    const pub = site();
    fs.writeFileSync(path.join(pub, 'sitemap.xml'), 'old');
    const r = writeSiteIndex({ pub, site: 'https://scope-sample-size.web.app', base: '/scope', log: quiet });
    assert.equal(r.entries.length, 0);
    assert.equal(fs.existsSync(path.join(pub, 'sitemap.xml')), false);
    assert.doesNotMatch(r.robots, /Sitemap:/);
  });

  it('reads tags in either attribute order and maps index.html to its folder', () => {
    assert.deepEqual(pageTags(`<head><link href="${SITE}/a/" rel="canonical"><meta content="NOINDEX, follow" name="robots"></head>`), { canonical: `${SITE}/a/`, noindex: true });
    assert.equal(servedUrl(SITE, '/scope', path.join('manual', 'index.html')), `${SITE}/scope/manual/`);
    assert.equal(servedUrl(SITE, '/scope', 'privacy.html'), `${SITE}/scope/privacy.html`);
  });

  it('the live check passes on a faithful server and reports a stale robots.txt and a noindex page', async () => {
    const pub = site();
    let srv;
    const port = await new Promise((res) => { srv = http.createServer(); srv.listen(0, '127.0.0.1', () => res(srv.address().port)); });
    const origin = `http://127.0.0.1:${port}`;
    // the staged files name the local origin, as a deployment names its own domain
    for (const rel of ['scope/index.html', 'scope/manual/index.html']) fs.writeFileSync(path.join(pub, rel), page(`${origin}/${rel.replace(/index\.html$/, '')}`));
    writeSiteIndex({ pub, site: origin, base: '/scope', log: quiet });
    let robots = fs.readFileSync(path.join(pub, 'robots.txt'), 'utf8'), manualRobots = 'index,follow';
    srv.on('request', (req, res) => {
      const u = req.url;
      if (u === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); return res.end(robots); }
      if (u === '/sitemap.xml') { res.writeHead(200, { 'content-type': 'application/xml' }); return res.end(fs.readFileSync(path.join(pub, 'sitemap.xml'))); }
      if (u === '/legacy/scope/') { res.writeHead(200, { 'content-type': 'text/html', 'x-robots-tag': 'noindex' }); return res.end(''); }
      if (u === '/scope/' || u === '/scope/manual/') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return res.end(page(origin + u, u === '/scope/manual/' ? manualRobots : 'index,follow'));
      }
      res.writeHead(404); res.end();
    });
    try {
      assert.deepEqual(await checkLive({ site: origin, pub, log: quiet }), []);
      robots = robots + '# changed\n'; manualRobots = 'noindex';
      const problems = await checkLive({ site: origin, pub, log: quiet });
      assert.equal(problems.length, 2);
      assert.match(problems.join('\n'), /robots.txt differs/);
      assert.match(problems.join('\n'), /manual\/: noindex/);
    } finally { srv.close(); }
  });
});

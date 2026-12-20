#!/usr/bin/env node
// robots.txt and sitemap.xml at the root of the staged hosting folder (#722). deploy/deploy-gcloud.sh writes them at each deployment
// from the domain and the pages it staged, so neither can go stale.
// It also writes the site's page for a missing address, 404.html, at the same root (scripts/site_404.mjs, #756), and checks it with --live.
//   node scripts/site_index.mjs --pub <hosting public folder> --site https://<domain> [--base /scope] [--repo <tree the pages come from>]
//   node scripts/site_index.mjs --live https://<domain> --pub <the same staged folder>      (after the deployment)
//
// robots.txt
// - Every page may be crawled. <base>/mcp (the MCP endpoint) and <base>/healthz are services for programs, not pages, so they are
//   disallowed.
// - /legacy/ is deliberately NOT disallowed. Its pages answer "X-Robots-Tag: noindex" (firebase.json) and carry a robots meta tag, and
//   that keeps them out of search results only when a search engine may fetch them. If robots.txt blocked them, an old address that
//   someone links to could be listed without its content.
//
// sitemap.xml
// - Lists each staged page under the base path whose canonical link names its own address and that is not noindex. lastmod is the
//   date of the last commit of the page's file in --repo (left out when --repo is not a git checkout).
// - changefreq and priority are left out (Google ignores them).
// - A deployment whose pages name another site as canonical (a mirror, or a test on *.web.app) gets no sitemap, and its robots.txt
//   names none.
//
// --live: the live robots.txt and sitemap.xml equal the staged ones, and each sitemap address answers 200 with an HTML page that is
// indexable and names itself as canonical. When /legacy/ is staged, its archive page still answers noindex. Exit status 1 on a failure.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeNotFoundPage, checkNotFoundLive } from './site_404.mjs';   // #756: the 404 page at the hosting root

const arg = (name, dflt = null) => { const i = process.argv.indexOf(name); return i > 0 && i + 1 < process.argv.length ? process.argv[i + 1] : dflt; };
const trimSlash = (s) => String(s || '').replace(/\/+$/, '');

function attrs(tag) {
  const a = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) a[m[1].toLowerCase()] = m[3] ?? m[4];
  return a;
}

// The canonical link and the robots rule of a page, read from its <head> only (the calculator's scripts hold tag-like strings).
export function pageTags(html) {
  const end = html.search(/<\/head\s*>/i);
  const head = end >= 0 ? html.slice(0, end) : html;
  let canonical = null, noindex = false;
  for (const m of head.matchAll(/<(link|meta)\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    if (m[1].toLowerCase() === 'link' && canonical === null && (a.rel || '').toLowerCase().split(/\s+/).includes('canonical')) canonical = a.href || null;
    if (m[1].toLowerCase() === 'meta' && /^(robots|googlebot|bingbot)$/i.test(a.name || '') && /\b(noindex|none)\b/i.test(a.content || '')) noindex = true;
  }
  return { canonical, noindex };
}

// The address a staged file is served at: index.html is its folder's address.
export function servedUrl(site, base, rel) {
  const p = rel.split(path.sep).join('/');
  return trimSlash(site) + trimSlash(base) + '/' + (p === 'index.html' ? '' : p.endsWith('/index.html') ? p.slice(0, -'index.html'.length) : p);
}

export function robotsTxt({ site, base = '', sitemap = null }) {
  const b = trimSlash(base);
  return [
    `# robots.txt of ${trimSlash(site)}, written at each deployment by mcp/scripts/site_index.mjs`,
    '#',
    '# Every page may be crawled. The older versions under /legacy/ are deliberately not blocked here: each of their pages',
    '# answers "X-Robots-Tag: noindex" and carries a robots meta tag, which keeps it out of search results, and a search engine',
    '# can read that only on a page it may fetch (a block here would let a linked old address be listed without its content).',
    `# ${b}/mcp (the MCP endpoint for AI assistants) and ${b}/healthz are services for programs, not pages.`,
    '',
    'User-agent: *',
    `Disallow: ${b}/mcp`,
    `Disallow: ${b}/healthz`,
    ...(sitemap ? ['', `Sitemap: ${sitemap}`] : []),
    '',
  ].join('\n');
}

const disallowRules = (robots) => [...robots.matchAll(/^Disallow:\s*(\S+)\s*$/gim)].map((m) => m[1]);

export function sitemapXml(entries) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.map((e) => `  <url>\n    <loc>${esc(e.loc)}</loc>\n` + (e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : '') + '  </url>\n').join('') +
    '</urlset>\n';
}

// The date of the last commit of a file in a git checkout (W3C datetime, UTC), or null.
export function lastCommitDate(repo, rel) {
  if (!repo || !fs.existsSync(path.join(repo, rel))) return null;
  const r = spawnSync('git', ['-C', repo, 'log', '-1', '--format=%ct', '--', rel.split(path.sep).join('/')], { encoding: 'utf8' });
  const t = r.status === 0 ? parseInt(r.stdout.trim(), 10) : NaN;
  return Number.isFinite(t) ? new Date(t * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z') : null;
}

function htmlFiles(dir, pub) {
  const out = [];
  const walk = (d) => {
    for (const n of fs.readdirSync(d)) {
      if (n.startsWith('.')) continue;
      const p = path.join(d, n), relPub = path.relative(pub, p).split(path.sep).join('/');
      if (relPub === 'legacy' || relPub.startsWith('legacy/')) continue;   // the old versions: noindex, never in the sitemap
      if (fs.statSync(p).isDirectory()) walk(p); else if (/\.html?$/i.test(n)) out.push(path.relative(dir, p));
    }
  };
  walk(dir);
  return out.sort();
}

export function writeSiteIndex({ pub, site, base = '', repo = null, log = (m) => process.stderr.write(m + '\n') }) {
  pub = path.resolve(pub); site = trimSlash(site); base = trimSlash(base);
  if (!/^https?:\/\/[^/]+$/.test(site)) throw new Error(`--site must be an origin such as https://samplesize.org (got ${site})`);
  if (base && !base.startsWith('/')) throw new Error(`--base must start with a slash (got ${base})`);
  const dir = path.join(pub, base);
  if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`${dir} has no index.html: stage the site first`);
  const entries = [], skipped = [];
  for (const rel of htmlFiles(dir, pub)) {
    const url = servedUrl(site, base, rel);
    const { canonical, noindex } = pageTags(fs.readFileSync(path.join(dir, rel), 'utf8'));
    if (noindex) skipped.push(`${url} (noindex)`);
    else if (canonical === null) skipped.push(`${url} (no canonical link)`);
    else if (canonical !== url) skipped.push(`${url} (canonical: ${canonical})`);
    else entries.push({ loc: url, lastmod: lastCommitDate(repo, rel) });
  }
  // the site's own page first, then in address order
  entries.sort((a, b) => (a.loc === site + base + '/' ? -1 : b.loc === site + base + '/' ? 1 : a.loc.localeCompare(b.loc)));
  const home = pageTags(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')).canonical;
  const mirror = !entries.length && home && new URL(home).origin !== site;
  if (!entries.length && !mirror) throw new Error(`no staged page under ${site}${base}/ names itself as canonical: the sitemap would be empty`);
  const robots = robotsTxt({ site, base, sitemap: entries.length ? site + '/sitemap.xml' : null });
  const rules = disallowRules(robots);
  for (const e of entries) {
    const p = new URL(e.loc).pathname;
    const hit = rules.find((r) => p.startsWith(r));
    if (hit) throw new Error(`robots.txt would block ${e.loc} (Disallow: ${hit}), a page of the sitemap`);
  }
  fs.writeFileSync(path.join(pub, 'robots.txt'), robots);
  const smPath = path.join(pub, 'sitemap.xml');
  if (entries.length) fs.writeFileSync(smPath, sitemapXml(entries)); else if (fs.existsSync(smPath)) fs.rmSync(smPath);
  log(`site_index: robots.txt written (disallows ${rules.join(', ')}; /legacy/ stays crawlable for its noindex)`);
  if (entries.length) log(`site_index: sitemap.xml lists ${entries.length} page(s): ` + entries.map((e) => e.loc + (e.lastmod ? ` (${e.lastmod})` : '')).join(', '));
  else log(`site_index: no sitemap: the pages name ${new URL(home).origin} as canonical (a mirror or a test deployment)`);
  if (skipped.length) log('site_index: not listed: ' + skipped.join('; '));
  return { robots, sitemap: entries.length ? sitemapXml(entries) : null, entries, skipped };
}

export async function checkLive({ site, pub, log = (m) => process.stderr.write(m + '\n') }) {
  site = trimSlash(site); pub = path.resolve(pub);
  const problems = [];
  const get = async (url) => { const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'scope-site-index-check' } }); return { r, body: await r.text() }; };
  for (const [name, type] of [['robots.txt', /^text\/plain/], ['sitemap.xml', /xml/]]) {
    const staged = path.join(pub, name);
    if (!fs.existsSync(staged)) {
      if (name === 'sitemap.xml') continue;
      problems.push(`${name} was not staged in ${pub}`); continue;
    }
    const { r, body } = await get(`${site}/${name}`);
    if (r.status !== 200) problems.push(`${site}/${name}: status ${r.status}`);
    else {
      if (!type.test(r.headers.get('content-type') || '')) problems.push(`${site}/${name}: content type ${r.headers.get('content-type')}`);
      if (body !== fs.readFileSync(staged, 'utf8')) problems.push(`${site}/${name} differs from the staged file`);
    }
  }
  const sm = path.join(pub, 'sitemap.xml');
  const locs = fs.existsSync(sm) ? [...fs.readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')) : [];
  for (const loc of locs) {
    const { r, body } = await get(loc);
    const tags = pageTags(body), xr = r.headers.get('x-robots-tag') || '';
    if (r.status !== 200) problems.push(`${loc}: status ${r.status} (a sitemap address must answer 200, not a redirect)`);
    else if (!/text\/html/.test(r.headers.get('content-type') || '')) problems.push(`${loc}: not an HTML page`);
    else if (/noindex|none/i.test(xr) || tags.noindex) problems.push(`${loc}: noindex`);
    else if (tags.canonical !== loc) problems.push(`${loc}: canonical ${tags.canonical}`);
  }
  if (fs.existsSync(path.join(pub, 'legacy'))) {
    const { r } = await get(`${site}/legacy/scope/`);
    if (r.status === 200 && !/noindex/i.test(r.headers.get('x-robots-tag') || '')) problems.push(`${site}/legacy/scope/ answers without X-Robots-Tag: noindex`);
  }
  log(`site_index --live: robots.txt${locs.length ? `, sitemap.xml and its ${locs.length} page(s)` : ''} checked on ${site}: ${problems.length} problem(s)`);
  for (const p of problems) log('  ' + p);
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (arg('--live')) {
      const problems = await checkLive({ site: arg('--live'), pub: arg('--pub') || '.' });
      // #756: a missing address answers 404 with the staged page (when the deployment staged one)
      if (fs.existsSync(path.join(arg('--pub') || '.', '404.html'))) problems.push(...await checkNotFoundLive({ site: arg('--live'), pub: arg('--pub') || '.' }));
      process.exit(problems.length ? 1 : 0);
    }
    writeSiteIndex({ pub: arg('--pub') || '.', site: arg('--site'), base: arg('--base', ''), repo: arg('--repo', null) });
    writeNotFoundPage({ pub: arg('--pub') || '.', base: arg('--base', '') });   // #756: the countdown from SCOPE_404_SECONDS (default 10, 0 = none)
  } catch (e) { process.stderr.write('site_index failed: ' + e.message + '\n'); process.exit(1); }
}

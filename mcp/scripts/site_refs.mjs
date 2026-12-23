#!/usr/bin/env node
// The files a page names on its own site (the share image, the icons, the manifest, the canonical address), checked before and after
// a deployment, so that no page links to a file the site does not serve (the share image of 93.36 was named at
// https://samplesize.org/scope/scope-homepage-og.png and missing there: link previews showed no picture).
//
//   node scripts/site_refs.mjs --staged <folder served at the site address> [--site https://<domain><base>/] [--root <folder served at />]
//       Before deploying: every page (*.html) in the folder; each address it names on its own site must be a staged file (an image
//       must also be an image of the type and the size its tags declare). --site defaults to the og:url (or canonical address) of the
//       folder's index.html. An address outside the site's folder is checked in --root when given, else listed as not checked.
//   node scripts/site_refs.mjs --live https://<domain><base>/ [--root-icons] [--entry <address> ...]
//       After deploying: the page is fetched; each address it names on its own site must answer 200 with the right type (as a browser
//       and as Facebook's link-preview crawler ask for it), the share image must be under 5 MB (X) and should be under 600 KB
//       (WhatsApp); with --root-icons, /favicon.ico, /apple-touch-icon.png and /apple-touch-icon-precomposed.png at the domain root;
//       each --entry (for example http://<domain>/) must lead, by its redirects, to the page itself.
//   --require-icons (both modes; #775, scope-fix:site-icons): a page that carries the calculator's inline icon must also name the five
//       links to the site's icon files (src/site_icons.mjs), which the deployment writes (prepare_static.mjs): a served page
//       without them is a problem.
// #748: the hreflang links of the language versions (<link rel="alternate" hreflang>) are addresses of the site too: each must be
// staged (live: answer 200 with a page, asked with HEAD), and the versions must name each other (each page names itself, and every
// page it names names it back).
// Exit status 1 when a check fails. Import: { collectRefs, checkStaged, checkLive }.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconProblems, siteOf } from '../src/site_icons.mjs';   // #775 (scope-fix:site-icons)

const IMAGE_KEYS = ['og:image', 'og:image:url', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'];
const PAGE_KEYS = ['og:url'];
const ICON_RELS = ['icon', 'shortcut icon', 'apple-touch-icon', 'apple-touch-icon-precomposed', 'mask-icon', 'image_src'];
const UA_BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const UA_PREVIEW = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';

// a tag, with quoted attribute values that may hold '>' (the page's inline SVG icon does)
const TAG = (name) => new RegExp('<' + name + '\\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>', 'gi');

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) out[m[1].toLowerCase()] = (m[3] ?? m[4] ?? m[5] ?? '').replace(/&amp;/g, '&');
  return out;
}

/** The addresses that a page's head names: [{ kind: 'image'|'page'|'icon'|'manifest', key, url, declared }]. */
export function collectRefs(html, pageUrl) {
  const head = html.slice(0, (html.search(/<\/head>/i) + 1 || html.length + 1) - 1);
  const refs = [];
  const add = (kind, key, u, declared) => {
    if (!u || /^data:/i.test(u)) return;
    let url; try { url = new URL(u, pageUrl).href; } catch { return; }
    refs.push({ kind, key, url, declared });
  };
  const meta = {};
  for (const m of head.matchAll(TAG('meta'))) {
    const a = attrs(m[0]); const k = (a.property || a.name || '').toLowerCase();
    if (k && !(k in meta)) meta[k] = a.content;
  }
  for (const k of IMAGE_KEYS) if (meta[k]) {
    const og = k.startsWith('og:');
    add('image', k, meta[k], og ? { width: meta['og:image:width'], height: meta['og:image:height'], type: meta['og:image:type'] } : {});
  }
  for (const k of PAGE_KEYS) if (meta[k]) add('page', k, meta[k]);
  for (const m of head.matchAll(TAG('link'))) {
    const a = attrs(m[0]); const rel = (a.rel || '').toLowerCase().trim();
    if (rel === 'canonical') add('page', 'canonical', a.href);
    else if (rel === 'alternate' && a.hreflang) add('page', 'alternate ' + a.hreflang, a.href, { hreflang: a.hreflang });   // #748: a language version
    else if (rel === 'manifest') add('manifest', 'manifest', a.href);
    else if (ICON_RELS.includes(rel)) add('icon', rel, a.href, { sizes: a.sizes, type: a.type });
  }
  for (const m of head.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== 'object') return;
      for (const [k, v] of Object.entries(o)) {
        if (['image', 'logo', 'thumbnailUrl', 'screenshot'].includes(k)) [].concat(v).forEach((x) => add('image', 'JSON-LD ' + k, typeof x === 'string' ? x : x && (x.url || x.contentUrl)));
        else if (k === 'url' && typeof v === 'string') add('page', 'JSON-LD url', v);
        else if (typeof v === 'object') walk(v);
      }
    };
    walk(j);
  }
  return refs;
}

/** The type and size of an image from its first bytes (PNG, JPEG, GIF, WebP, ICO, SVG). */
export function imageInfo(buf) {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) return { type: 'image/png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const mk = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (mk >= 0xc0 && mk <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mk)) return { type: 'image/jpeg', width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      i += 2 + len;
    }
    return { type: 'image/jpeg' };
  }
  if (buf.slice(0, 4).toString('latin1') === 'GIF8') return { type: 'image/gif', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return { type: 'image/webp' };
  if (buf.length > 6 && buf.readUInt16LE(0) === 0 && buf.readUInt16LE(2) === 1) return { type: 'image/x-icon', count: buf.readUInt16LE(4) };
  if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg\b/i.test(buf.slice(0, 2048).toString('utf8'))) return { type: 'image/svg+xml' };
  return null;
}

function checkImageBytes(ref, buf, problems, where) {
  const info = imageInfo(buf);
  if (!info) { problems.push(`${where}: ${ref.key} ${ref.url} is not an image`); return null; }
  const d = ref.declared || {};
  if (d.type && d.type !== info.type && !(d.type === 'image/vnd.microsoft.icon' && info.type === 'image/x-icon')) problems.push(`${where}: ${ref.key} ${ref.url} is ${info.type}, its tags say ${d.type}`);
  if (d.width && info.width && Number(d.width) !== info.width) problems.push(`${where}: ${ref.key} ${ref.url} is ${info.width} px wide, its tags say ${d.width}`);
  if (d.height && info.height && Number(d.height) !== info.height) problems.push(`${where}: ${ref.key} ${ref.url} is ${info.height} px high, its tags say ${d.height}`);
  // an icon's sizes ("180x180"; an ICO lists several and an SVG says "any": not compared)
  const sz = /^(\d+)x(\d+)$/i.exec((d.sizes || '').trim());
  if (sz && info.width && (Number(sz[1]) !== info.width || Number(sz[2]) !== info.height)) problems.push(`${where}: ${ref.key} ${ref.url} is ${info.width}x${info.height}, its sizes say ${d.sizes}`);
  return info;
}

function manifestIcons(text, manifestUrl) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  return (j.icons || []).map((i) => ({ kind: 'icon', key: 'manifest icon', url: new URL(i.src, manifestUrl).href, declared: { type: i.type, sizes: i.sizes } }));
}

function htmlFiles(dir) {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (/\.html?$/i.test(e.name)) out.push(p);
  } };
  walk(dir);
  return out.sort();
}

function readHead(file) {
  const fd = fs.openSync(file, 'r'); const buf = Buffer.alloc(Math.min(fs.statSync(file).size, 4 << 20));
  fs.readSync(fd, buf, 0, buf.length, 0); fs.closeSync(fd);
  return buf.toString('utf8');
}

/** Before deploying: { problems, checked, notChecked } for the pages of a staged folder. */
// englishOnly (93.40): a staging without the language tree (prepare_static.mjs with no --languages and no languages.json, as a fresh
// checkout of either repository runs it). The hreflang links of the English pages then name language pages that the deployment stages
// from the language tree: they are listed as not checked, not as problems. A deployment stages the languages, so they are checked there.
export function checkStaged({ dir, site = null, root = null, icons = false, englishOnly = false, log = () => {} }) {
  dir = path.resolve(dir);
  const idx = path.join(dir, 'index.html');
  if (!site && fs.existsSync(idx)) {
    const r = collectRefs(readHead(idx), 'https://site.invalid/').filter((x) => x.kind === 'page');
    site = (r.find((x) => x.key === 'og:url') || r.find((x) => x.key === 'canonical') || {}).url || null;
  }
  if (!site) throw new Error('site_refs: no site address (pass --site, or give index.html an og:url or canonical link)');
  const base = new URL(site); if (!base.pathname.endsWith('/')) base.pathname += '/';
  const problems = [], checked = [], notChecked = [];
  const fileFor = (u) => {
    const url = new URL(u);
    if (url.origin !== base.origin) return { outside: 'another site' };
    let rel, top;
    if (url.pathname.startsWith(base.pathname)) { rel = decodeURIComponent(url.pathname.slice(base.pathname.length)); top = dir; }
    else if (root) { rel = decodeURIComponent(url.pathname.slice(1)); top = path.resolve(root); }
    else return { outside: 'outside the staged folder' };
    let f = path.join(top, rel);
    if (rel === '' || rel.endsWith('/') || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, 'index.html');
    return { file: f };
  };
  const seen = new Set();
  const check = (ref, page) => {
    const id = ref.key + ' ' + ref.url; if (seen.has(id)) return; seen.add(id);
    const loc = fileFor(ref.url);
    if (loc.outside) { if (loc.outside !== 'another site') notChecked.push(`${ref.key} ${ref.url} (${loc.outside})`); return; }
    const where = path.relative(dir, page) || page;
    if (!fs.existsSync(loc.file)) {
      if (englishOnly && ref.key.startsWith('alternate ')) { notChecked.push(`${ref.key} ${ref.url} (a language page; English-only staging)`); return; }
      problems.push(`${where}: ${ref.key} ${ref.url} is not staged (no ${path.relative(root || dir, loc.file)})`); return;
    }
    checked.push(`${ref.key} ${ref.url}`);
    if (ref.kind === 'image' || ref.kind === 'icon') checkImageBytes(ref, fs.readFileSync(loc.file), problems, where);
    if (ref.kind === 'manifest') {
      const icons = manifestIcons(fs.readFileSync(loc.file, 'utf8'), ref.url);
      if (!icons) problems.push(`${where}: the manifest ${ref.url} is not valid JSON`); else icons.forEach((i) => check(i, page));
    }
  };
  const alternates = new Map();   // #748: page file -> { self, urls } of its hreflang links (x-default aside)
  for (const page of htmlFiles(dir)) {
    const rel = path.relative(dir, page).split(path.sep).join('/');
    const pageUrl = new URL(rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel, base).href;
    const refs = collectRefs(readHead(page), pageUrl);
    for (const ref of refs) check(ref, page);
    const alt = refs.filter((r) => r.key.startsWith('alternate ') && r.key !== 'alternate x-default');
    if (alt.length) alternates.set(page, { self: (refs.find((r) => r.key === 'canonical') || {}).url || pageUrl, urls: new Set(alt.map((r) => r.url)) });
  }
  // #748: the language versions name each other (a search engine ignores hreflang links that are not returned): each page names
  // itself, and each staged page that it names names it back
  for (const [page, { self, urls }] of alternates) {
    const where = path.relative(dir, page) || page;
    if (!urls.has(self)) problems.push(`${where}: its hreflang links do not name the page itself (${self})`);
    for (const u of urls) {
      if (u === self) continue;
      const loc = fileFor(u);
      if (loc.outside || !fs.existsSync(loc.file)) continue;   // a page of this site that is not staged is reported above
      const other = alternates.get(loc.file);
      if (!other || !other.urls.has(self)) problems.push(`${where}: its hreflang link ${u} does not name ${self} back`);
    }
  }
  // #775 (scope-fix:site-icons): with icons, every page that carries the calculator's inline icon names the site's icon files
  if (icons) for (const page of htmlFiles(dir)) for (const p of iconProblems(readHead(page), base.href)) problems.push(`${path.relative(dir, page) || page}: ${p}`);
  log(`site_refs: ${checked.length} addresses on ${base.href} checked in the staged files, ${problems.length} problems${notChecked.length ? ', not checked: ' + notChecked.join('; ') : ''}`);
  return { site: base.href, problems, checked, notChecked };
}

async function get(url, ua, redirect = 'follow', method = 'GET') {
  const r = await fetch(url, { method, headers: { 'User-Agent': ua, Accept: '*/*' }, redirect });
  const buf = redirect === 'manual' ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  return { status: r.status, type: (r.headers.get('content-type') || '').split(';')[0].trim(), location: r.headers.get('location'), buf, url: r.url };
}

/** After deploying: { problems, lines } for the live page at siteUrl. */
export async function checkLive({ siteUrl, rootIcons = false, entries = [], icons = false, log = () => {} }) {
  const problems = [], lines = [];
  const page = await get(siteUrl, UA_BROWSER);
  if (page.status !== 200 || page.type !== 'text/html') { problems.push(`${siteUrl}: ${page.status} ${page.type}`); return { problems, lines }; }
  const origin = new URL(page.url).origin;
  const refs = collectRefs(page.buf.toString('utf8'), page.url).filter((r) => new URL(r.url).origin === origin);
  // #775 (scope-fix:site-icons): with icons, the page names the site's icon files (the deployment writes them after its inline icon)
  if (icons) { const html = page.buf.toString('latin1'); for (const p of iconProblems(html, siteOf(html) || page.url)) problems.push(`${siteUrl}: ${p}`); }
  const seen = new Set();
  const one = async (ref) => {
    const id = ref.key + ' ' + ref.url; if (seen.has(id)) return; seen.add(id);
    for (const ua of ref.kind === 'image' ? [UA_BROWSER, UA_PREVIEW] : [UA_BROWSER]) {
      const r = await get(ref.url, ua, 'follow', ref.key.startsWith('alternate ') ? 'HEAD' : 'GET');   // #748: a language page: its status and type
      const who = ua === UA_PREVIEW ? 'link-preview crawler' : 'browser';
      const okType = ref.kind === 'page' ? r.type === 'text/html' : ref.kind === 'manifest' ? /json/.test(r.type) : /^image\//.test(r.type);
      if (r.status !== 200 || !okType) { problems.push(`${ref.key} ${ref.url} (as a ${who}): ${r.status} ${r.type || '(no type)'}`); continue; }
      let note = '';
      if (ref.kind === 'image' || ref.kind === 'icon') {
        const info = checkImageBytes(ref, r.buf, problems, 'live');
        if (info && info.type !== r.type && !(info.type === 'image/x-icon' && /icon/.test(r.type))) problems.push(`${ref.key} ${ref.url}: served as ${r.type}, the file is ${info.type}`);
        note = `${info ? info.type : '?'}${info && info.width ? ` ${info.width}x${info.height}` : ''}, ${Math.round(r.buf.length / 1024)} KB`;
        if (ref.kind === 'image' && ref.key.startsWith('og:') && ua === UA_BROWSER) {
          if (r.buf.length > 5 * 1024 * 1024) problems.push(`${ref.key} ${ref.url}: ${Math.round(r.buf.length / 1024)} KB, over the 5 MB that X accepts`);
          else if (r.buf.length > 600 * 1024) lines.push(`warning: ${ref.key} is ${Math.round(r.buf.length / 1024)} KB, over the 600 KB that WhatsApp previews accept`);
        }
      }
      if (ref.kind === 'manifest') {
        const icons = manifestIcons(r.buf.toString('utf8'), ref.url);
        if (!icons) problems.push(`the manifest ${ref.url} is not valid JSON`); else for (const i of icons) await one(i);
      }
      lines.push(`ok   ${ref.key} ${ref.url} (${who}): 200 ${r.type}${note ? ', ' + note : ''}`);
    }
  };
  for (const ref of refs) await one(ref);
  if (rootIcons) {
    for (const p of ['/favicon.ico', '/apple-touch-icon.png', '/apple-touch-icon-precomposed.png']) {
      await one({ kind: 'icon', key: 'root icon', url: origin + p, declared: {} });
    }
  }
  const pageOg = (collectRefs(page.buf.toString('utf8'), page.url).find((r) => r.key === 'og:url') || {}).url || page.url;
  for (const e of entries) {
    // follow the redirects one by one, as a link-preview crawler does
    let u = e; const chain = [e]; let r;
    for (let hop = 0; hop < 10; hop++) {
      r = await get(u, UA_PREVIEW, 'manual');
      if (r.status >= 300 && r.status < 400 && r.location) { u = new URL(r.location, u).href; chain.push(`${r.status} -> ${u}`); continue; }
      break;
    }
    const final = await get(u, UA_PREVIEW);
    const img = collectRefs(final.buf.toString('utf8'), final.url).find((x) => x.key === 'og:image');
    if (final.status !== 200 || new URL(final.url).href !== new URL(pageOg).href || !img) problems.push(`entry ${e}: ${chain.join(' ')} ends at ${final.status} ${final.url}${img ? '' : ' without an og:image'}`);
    else lines.push(`ok   entry ${chain.join(' ')}: 200, the page with its og:image (${chain.length - 1} redirect${chain.length === 2 ? '' : 's'})`);
  }
  log(lines.join('\n'));
  return { problems, lines };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
  const entries = argv.flatMap((a, i) => (a === '--entry' ? [argv[i + 1]] : []));
  const done = (problems) => {
    for (const p of problems) process.stderr.write('PROBLEM: ' + p + '\n');
    process.stderr.write(problems.length ? `site_refs: ${problems.length} problem(s)\n` : 'site_refs: every address checked\n');
    process.exit(problems.length ? 1 : 0);
  };
  try {
    if (arg('--staged')) done(checkStaged({ dir: arg('--staged'), site: arg('--site'), root: arg('--root'), icons: argv.includes('--require-icons'), log: (m) => process.stderr.write(m + '\n') }).problems);
    else if (arg('--live')) done((await checkLive({ siteUrl: arg('--live'), rootIcons: argv.includes('--root-icons'), entries, icons: argv.includes('--require-icons'), log: (m) => process.stdout.write(m + '\n') })).problems);
    else { process.stderr.write('usage: site_refs.mjs --staged <folder> [--site URL] [--root <folder>] [--require-icons] | --live URL [--root-icons] [--require-icons] [--entry URL ...]\n'); process.exit(2); }
  } catch (e) { process.stderr.write('site_refs failed: ' + e.message + '\n'); process.exit(1); }
}

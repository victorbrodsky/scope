// The links to the site's own icon files (#690, #775): written by the deployment, never by the repository's pages.
//
// The calculator and the manual carry their icon inline (the stylized H&E cell, an SVG in a data: address), which every copy shows,
// online and offline. The site also serves that icon in every form the platforms ask for, in icons/ (made by
// development-notes/site-assets/make_site_assets.py and kept in the development repository only, #691 Q5): a 96 px PNG (search
// results), the SVG, the ICO, the 180 px touch icon (home screens) and the web app manifest. Their five links are named only by the
// pages the site serves (#775): written into the repository's pages, they made every copy (the downloaded repository, the unpacked
// archive, a page saved alone, the GitHub Pages mirror) ask the site for them without asking the reader. scripts/prepare_static.mjs
// writes them, right after the inline icon, into every page it stages that carries it (the calculator, its readable copy, the manual,
// the language pages of #748), at absolute addresses on the site the pages name (their og:url, https://samplesize.org/scope/): the
// same five tags, in the same place, as #690 wrote them into the pages. The listing pages (privacy.html, terms.html) carry an encoded
// copy of the icon and no links; they are left as they are.
//   iconLinks(site)               the five tags
//   addSiteIcons(text, site)      { text, status: 'added' | 'present' | 'no-inline-icon' }; refuses a page that names only some of them
//   stripSiteIcons(text, site)    the inverse: the page as the release holds it (the MCP server's version check hashes that form, and
//                                 version.json names the SHA-256 of the release's files)
//   iconProblems(text, site)      what a page that carries the inline icon lacks (site_refs.mjs --require-icons)
//   stageSiteIcons({ dir, site }) every page of a staged folder (*.html, dot folders skipped), written in place
// Text is read and written as latin1, which keeps every byte; the tags and the anchor are ASCII.
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SITE = 'https://samplesize.org/scope/';
// the icon files, as #690 linked them (attribute order rel, type, sizes, href)
export const ICON_FILES = [
  { rel: 'icon', type: 'image/png', sizes: '96x96', file: 'favicon-96x96.png' },
  { rel: 'icon', type: 'image/svg+xml', file: 'favicon.svg' },
  { rel: 'icon', type: 'image/x-icon', sizes: '16x16 32x32 48x48', file: 'favicon.ico' },
  { rel: 'apple-touch-icon', sizes: '180x180', file: 'apple-touch-icon.png' },
  { rel: 'manifest', file: 'site.webmanifest' }
];
// the calculator's inline icon: an SVG written with a literal <svg (the listing pages' encoded %3Csvg copy is not this anchor)
const INLINE_ICON = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;utf8,<svg [^"]*">/g;

const norm = (site) => { const s = String(site || DEFAULT_SITE); return s.endsWith('/') ? s : s + '/'; };
const headEnd = (t) => { const a = t.search(/<\/head>/i), b = t.search(/<body\b/i); const e = [a, b].filter((x) => x >= 0); return e.length ? Math.min(...e) : t.length; };

/** The five tags of the site's icon files, at absolute addresses on `site`. */
export function iconLinks(site = DEFAULT_SITE) {
  const base = norm(site) + 'icons/';
  return ICON_FILES.map((f) => `<link rel="${f.rel}"${f.type ? ` type="${f.type}"` : ''}${f.sizes ? ` sizes="${f.sizes}"` : ''} href="${base}${f.file}">`);
}

/** The site address a page names (its og:url, else its canonical link), or null. */
export function siteOf(text) {
  const head = String(text).slice(0, headEnd(String(text)));
  return (/<meta\s+property="og:url"\s+content="([^"]+)"/i.exec(head) || /<link\s+rel="canonical"\s+href="([^"]+)"/i.exec(head) || [])[1] || null;
}

/** The end of the page's inline icon tag in its head, or -1; throws when the head carries it twice. */
export function inlineIconEnd(text) {
  const head = String(text).slice(0, headEnd(String(text)));
  const all = [...head.matchAll(INLINE_ICON)];
  if (all.length > 1) throw new Error(`site_icons: the head carries the inline icon ${all.length} times`);
  return all.length ? all[0].index + all[0][0].length : -1;
}

// how many of the five tags the head names
function named(text, site) { const head = String(text).slice(0, headEnd(String(text))); return iconLinks(site).filter((t) => head.includes(t)).length; }

/** The page with the links written right after its inline icon: one per line in a readable page (the icon ends a line), side by side in
 *  a minified one. A page that names all five already is left as it is; one that names some only is refused. */
export function addSiteIcons(text, site = DEFAULT_SITE) {
  text = String(text);
  const at = inlineIconEnd(text);
  if (at < 0) return { text, status: 'no-inline-icon' };
  const n = named(text, site);
  if (n === ICON_FILES.length) return { text, status: 'present' };
  if (n) throw new Error(`site_icons: the page names ${n} of the ${ICON_FILES.length} links to the site's icons; expected none or all`);
  const sep = /^\r?\n/.test(text.slice(at)) ? '\n' : '';
  return { text: text.slice(0, at) + iconLinks(site).map((t) => sep + t).join('') + text.slice(at), status: 'added' };
}

/** The inverse of addSiteIcons: the five links removed where it writes them (right after the inline icon); any other text unchanged. */
export function stripSiteIcons(text, site = DEFAULT_SITE) {
  text = String(text);
  let at; try { at = inlineIconEnd(text); } catch (e) { return text; }
  if (at < 0) return text;
  for (const sep of ['\n', '']) {
    const block = iconLinks(site).map((t) => sep + t).join('');
    if (text.startsWith(block, at)) return text.slice(0, at) + text.slice(at + block.length);
  }
  return text;
}

/** What a page lacks: [] for a page without the inline icon or with the five links in its head (where an earlier build wrote them
 *  itself, after a comment, they count too). */
export function iconProblems(text, site = DEFAULT_SITE) {
  text = String(text);
  let at; try { at = inlineIconEnd(text); } catch (e) { return [e.message]; }
  if (at < 0) return [];
  const n = named(text, site);
  if (n !== ICON_FILES.length) return [`carries the inline icon and names ${n} of the ${ICON_FILES.length} links to the site's icons at ${norm(site)}icons/ (#775: the deployment, prepare_static.mjs, writes them)`];
  return [];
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

/** Writes the links into every page of a staged folder that carries the inline icon: { site, added, present } (paths relative to dir). */
export function stageSiteIcons({ dir, site = DEFAULT_SITE, log = () => {} }) {
  dir = path.resolve(dir);
  const added = [], present = [];
  for (const f of htmlFiles(dir)) {
    const rel = path.relative(dir, f).split(path.sep).join('/');
    const r = addSiteIcons(fs.readFileSync(f, 'latin1'), site);
    if (r.status === 'added') { fs.writeFileSync(f, r.text, 'latin1'); added.push(rel); }
    else if (r.status === 'present') present.push(rel);
  }
  log(`site_icons: the links to the site's icons (${norm(site)}icons/) written into ${added.length} staged page(s)${added.length ? ': ' + added.join(', ') : ''}` +
    (present.length ? `; already named by ${present.join(', ')}` : ''));
  return { site: norm(site), added, present };
}

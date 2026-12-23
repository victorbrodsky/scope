#!/usr/bin/env node
// Copies the calculator files from the repository root into a static folder for the server (and the hosting), and inserts the page
// interface (window.SCOPE_API) there when the build does not have it yet, with the page patcher (mcp/page/patch_page.py).
//   node scripts/prepare_static.mjs --repo <tree> --out <folder> [--assets <repository root>] [--patcher <patch_page.py>]
// --repo is the tree whose calculator files are served: the public repository's tree of the release (#691 Q4: the site serves the
// public files, whose readable sources carry no comments and whose release notes carry no build paths), or this repository.
// --assets (default: --repo) is this repository, which alone holds the site's own share images and icons (#691 Q5: the public
// repository does not); they are taken from there.
// Copies: index.html, pathology-ai-sample-size-calculator.html, scope-release-notes.json, manual/, tour/ (without tour/audio-segments/generated), fonts/ (#726),
// and when present llms.txt, CITATION.cff, LICENSE, LICENSE-docs, NOTICE, TRADEMARKS.md, integrations/listing/privacy-policy.html -> privacy.html,
// integrations/listing/terms-of-use.html -> terms.html (a missing optional file is reported); from --assets, the share images
// scope-homepage-og.png and manual/scope-manual-og.png and icons/ (the favicons, the touch icons and the web app manifest;
// a script of the development repository makes them; the public repository holds neither them nor it).
// Then it checks (scripts/site_refs.mjs) that every address the staged pages name on their own site (the share image, the icons, the
// manifest, the canonical address) is a staged file of the declared type and size, and stops with an error if one is not: a file the
// site does not serve breaks link previews without any other sign. A new file that a page names goes on the lists above.
// #748: with --languages <folder> (or SCOPE_LANGUAGES_DIR, or when --repo itself holds a languages.json) it also stages the language
// versions that the folder's languages.json lists (each page at <code>/, its manual, its tour files), checks each one
// (scripts/stage_languages.mjs), and writes languages.json, which the MCP server reads; the hreflang links are checked with the rest.
// #775 (scope-fix:site-icons): the calculator and the manual link the site's icon files only where the site serves them. After the
// check above, every staged page that carries the calculator's inline icon gets their five links right after it (src/site_icons.mjs,
// at the site address the pages name), and every address is checked again, the links required. version.json names the SHA-256 of
// the release's files, without those links (the MCP server's version check hashes its page the same way).
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkStaged } from './site_refs.mjs';
import { stageLanguages } from './stage_languages.mjs';   // #748
import { stageSiteIcons, stripSiteIcons, DEFAULT_SITE } from '../src/site_icons.mjs';   // #775 (scope-fix:site-icons)
import { minifyDocs } from './minify_docs.mjs';   // 93.40 (D11): the manuals served minified

const HERE = path.dirname(fileURLToPath(import.meta.url));
// the set of files git tracks in a checkout (paths with '/'), or null for a folder that is not a git checkout
function tracked(root) {
  const r = spawnSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) return null;
  const top = spawnSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (top.status !== 0 || path.resolve(top.stdout.trim()) !== fs.realpathSync(root)) return null;   // a subfolder of another checkout: take it whole
  return new Set(r.stdout.split('\0').filter(Boolean));
}
function arg(n, d) { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }

// the files that the public export sanitizes on purpose (comments stripped, build paths removed): the only ones that may differ
// between the public tree and this repository for the same release
export const SANITIZED = ['pathology-ai-sample-size-calculator.html', 'scope-release-notes.json', path.join('tour', 'scope-tour.src.js'),
  path.join('manual', 'index.html')];   // 93.40 (D11): the public tree's manual is minified
// the site's own files, kept in this repository only (not in the public one): staged from --assets
const SITE_ASSET_FILES = ['scope-homepage-og.png', path.join('manual', 'scope-manual-og.png')];
const SITE_ASSET_DIRS = ['icons', 'og'];
// the folder name of a version (93.37 -> 093.37: a three-digit major part, so that the names sort in order)
const folderOf = (v) => { const m = /^(\d+)\.(\d\d)/.exec(v); return m ? String(+m[1]).padStart(3, '0') + '.' + m[2] : null; };

export function prepareStatic({ repo, out, assets = null, patcher = null, languages = null, log = (m) => process.stderr.write(m + '\n') }) {
  repo = path.resolve(repo); out = path.resolve(out); assets = path.resolve(assets || repo);
  const need = ['index.html', 'pathology-ai-sample-size-calculator.html', 'scope-release-notes.json'];
  for (const f of need) if (!fs.existsSync(path.join(repo, f))) throw new Error(`${f} is missing in ${repo} (pass --repo <repository root>)`);
  fs.mkdirSync(out, { recursive: true });
  for (const f of need) fs.copyFileSync(path.join(repo, f), path.join(out, f));
  // In a git checkout only the files git tracks are staged: an untracked or ignored file (a compiled Python cache, a local note) is
  // never served (#692: tour/__pycache__ was, with this machine's path inside). An export folder (not a git checkout) is taken whole.
  const trackedRepo = tracked(repo), trackedAssets = assets === repo ? trackedRepo : tracked(assets);
  const skipIn = (root, set) => (src) => {
    const rel = path.relative(root, src);
    if (src.includes(path.join('tour', 'audio-segments', 'generated')) || path.basename(src).startsWith('.') || path.basename(src) === '__pycache__' || src.endsWith('.pyc')) return true;
    return !!set && rel !== '' && !fs.statSync(src).isDirectory() && !set.has(rel.split(path.sep).join('/'));
  };
  for (const d of ['manual', 'tour', 'fonts']) if (fs.existsSync(path.join(repo, d))) fs.cpSync(path.join(repo, d), path.join(out, d), { recursive: true, filter: (s) => !skipIn(repo, trackedRepo)(s) });
  // the site's own files from this repository (--assets): the share images (og:image, twitter:image and the JSON-LD image of the
  // calculator; the manual's card) and the icons
  for (const d of SITE_ASSET_DIRS) if (fs.existsSync(path.join(assets, d))) fs.cpSync(path.join(assets, d), path.join(out, d), { recursive: true, filter: (s) => !skipIn(assets, trackedAssets)(s) });
  for (const f of SITE_ASSET_FILES) if (fs.existsSync(path.join(assets, f))) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(assets, f), path.join(out, f)); }
  const optional = [['llms.txt', 'llms.txt'], ['CITATION.cff', 'CITATION.cff'], ['LICENSE', 'LICENSE'], ['LICENSE-docs', 'LICENSE-docs'], ['NOTICE', 'NOTICE'], ['TRADEMARKS.md', 'TRADEMARKS.md'],
    [path.join('integrations', 'listing', 'privacy-policy.html'), 'privacy.html'], [path.join('integrations', 'listing', 'terms-of-use.html'), 'terms.html'],
    [path.join('integrations', 'scope-sample-size-planning.zip'), 'scope-sample-size-planning.zip'],   // #688: the skill (Upload a skill)
    [path.join('integrations', 'scope-sample-size-plugin.zip'), 'scope-sample-size-plugin.zip']]   // #688: the plugin (Upload plugin);
  const missing = [];
  for (const [src, dst] of optional) {
    const p = path.join(repo, src);
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, dst)); else missing.push(src);
  }
  if (missing.length) log('warning: not found in the repository (not served): ' + missing.join(', '));
  // The version's own share cards (#691): from 93.37 on, the calculator and the manual name https://<site>/scope/og/<version>.png and
  // og/<version>-manual.png; while the version is current they are its blue cards (copies of scope-homepage-og.png and
  // manual/scope-manual-og.png). og/ in this repository holds only the orange cards of earlier versions (release_versions.py card),
  // so a committed card for the current version is an error.
  const calcText = fs.readFileSync(path.join(out, 'pathology-ai-sample-size-calculator.html'), 'utf8');
  const vm = /SCOPE_VERSION = "(\d+\.\d+)"/.exec(calcText);
  const version = vm ? vm[1] : null, vfolder = version ? folderOf(version) : null;
  const cards = [];
  if (vfolder) {
    for (const [name, src, page] of [[vfolder + '.png', 'scope-homepage-og.png', 'index.html'], [vfolder + '-manual.png', path.join('manual', 'scope-manual-og.png'), path.join('manual', 'index.html')]]) {
      const named = fs.existsSync(path.join(out, page)) && fs.readFileSync(path.join(out, page), 'utf8').includes('/og/' + name);
      if (!named) continue;
      if (fs.existsSync(path.join(assets, 'og', name))) throw new Error(`og/${name} is committed, but ${name} is the current version's card (blue, staged from ${src}); an orange card is drawn only when the version becomes legacy`);
      if (!fs.existsSync(path.join(assets, src))) throw new Error(`${page} names og/${name}, and ${src} (its blue card) is missing`);
      fs.mkdirSync(path.join(out, 'og'), { recursive: true });
      fs.copyFileSync(path.join(assets, src), path.join(out, 'og', name));
      cards.push('og/' + name);
    }
  }
  // version.json: the current version, for the notice pages of the legacy copies and for the version check of the pages of 93.37 and
  // later (a page that is not at the current address and is older than this says so)
  if (version) {
    let rel = {};
    try { const rn = JSON.parse(fs.readFileSync(path.join(out, 'scope-release-notes.json'), 'utf8')); rel = rn.releases[rn.releases.length - 1] || {}; } catch (e) { /* none */ }
    const url = (/<meta property="og:url" content="([^"]+)"/.exec(calcText) || [])[1] || null;
    const m = /^(\d+)\.(\d\d)/.exec(version);
    // #699: the SHA-256 of the two builds, so that a server (the MCP version check) can tell a modified copy of the same version
    const sha = {};
    // #775 (scope-fix:site-icons): of each build as the release holds it, without the links to the site's icons that the staging writes
    // below (written before them; an earlier build that wrote them itself right after its inline icon is hashed without them too, as
    // the MCP server hashes it); read as latin1, which keeps every byte
    for (const f of ['index.html', 'pathology-ai-sample-size-calculator.html']) if (fs.existsSync(path.join(out, f))) sha[f] = crypto.createHash('sha256').update(Buffer.from(stripSiteIcons(fs.readFileSync(path.join(out, f), 'latin1'), url || DEFAULT_SITE), 'latin1')).digest('hex');
    fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ version: m[1] + '.' + m[2], scope_version: version, release_number: rel.release_number ?? null,
      released_at_utc: rel.released_at_utc ?? null, url, sha256: sha }) + '\n');
  }
  if (cards.length) log('the current version\'s share cards staged: ' + cards.join(', '));
  // the public tree and this repository must be the same release: the minified build is identical (the export never changes it), and
  // only the sanitized files may differ (listed, for the record)
  let differs = [];
  if (assets !== repo) {
    if (!fs.existsSync(path.join(assets, 'index.html')) || !fs.readFileSync(path.join(assets, 'index.html')).equals(fs.readFileSync(path.join(repo, 'index.html'))))
      throw new Error(`index.html of ${repo} differs from that of ${assets}: the public tree is not this release (build or check out the public tree of this version)`);
    const walk = (rel) => { const p = path.join(out, rel); return fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((n) => walk(path.join(rel, n))) : [rel]; };
    const mapped = new Map(optional.map(([src, dst]) => [dst, src]));
    for (const rel of walk('')) {
      const src = path.join(assets, mapped.get(rel) || rel);
      if (fs.existsSync(src) && !fs.readFileSync(src).equals(fs.readFileSync(path.join(out, rel)))) differs.push(rel);
    }
    const unexpected = differs.filter((f) => !SANITIZED.includes(f));
    log(`the calculator's files come from ${repo}; ${differs.length} differ from ${assets}, the ones the export sanitizes: ${differs.filter((f) => SANITIZED.includes(f)).join(', ') || 'none'}` +
      (unexpected.length ? `; and also (changed by the export, check them): ${unexpected.join(', ')}` : ''));
  }
  if (!fs.readFileSync(path.join(out, 'index.html'), 'utf8').includes('SCOPE_API')) {
    const cands = [patcher, path.join(repo, 'mcp', 'page', 'patch_page.py'), path.join(repo, 'development-notes', 'hand-off-93-36-materials', 'mcp', 'page', 'patch_page.py'), path.resolve(HERE, '..', '..', 'page', 'patch_page.py')].filter(Boolean);
    const pp = cands.find((c) => fs.existsSync(c));
    if (!pp) throw new Error('index.html has no window.SCOPE_API and no page patcher (patch_page.py) was found; pass --patcher <path>');
    log('index.html has no window.SCOPE_API: patching the copy in ' + out + ' with ' + pp);
    const r = spawnSync('python3', [pp], { cwd: out, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
    if (r.status !== 0) throw new Error('the page patcher failed:\n' + (r.stdout || '') + (r.stderr || ''));
    log((r.stdout || '').trim());
  }
  // #748: the language versions that languages.json lists (in --languages, or in --repo), each checked; without the file, nothing
  const langs = stageLanguages({ src: languages || repo, out, required: !!languages, log });
  // every address a staged page names on its own site must be a staged file (the share image of 93.36 was named and not staged)
  // 93.40: without the language tree (no --languages, no languages.json in --repo) the English pages' hreflang links name pages that only
  // a deployment stages: listed, not refused (deploy-gcloud.sh refuses to stage English only when the page names language versions)
  const englishOnly = !languages && !(langs.staged && langs.staged.length);
  const refs = checkStaged({ dir: out, englishOnly, log });
  if (refs.problems.length) throw new Error('a page names a file of its own site that is not staged:\n  ' + refs.problems.join('\n  '));
  // #775 (scope-fix:site-icons): the links to the site's icon files, written now into every staged page that carries the calculator's
  // inline icon (the calculator, its readable copy, the manual and any page staged above), at the site address the pages name; then
  // every address is checked again, the links required (a staged page with the inline icon and without them stops the staging)
  const icons = stageSiteIcons({ dir: out, site: refs.site, log });
  // 93.40 (owner D11): the manual and every language's manual as the site serves them, minified with the calculator's options and
  // without development comments (scripts/minify_docs.mjs; the repository keeps the readable source); then the last check reads them
  const docs = minifyDocs({ dir: out, log });
  const withIcons = checkStaged({ dir: out, englishOnly, log, icons: true });
  if (withIcons.problems.length) throw new Error('a staged page lacks the links to the site\'s icons, or names a file of its own site that is not staged:\n  ' + withIcons.problems.join('\n  '));
  Object.assign(refs, withIcons, { icons, docs });
  return { out, missing, refs, differs, version, cards, languages: langs.staged };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const r = prepareStatic({ repo: arg('--repo', process.cwd()), out: arg('--out', path.resolve(HERE, '..', 'static')), assets: arg('--assets', null), patcher: arg('--patcher', null),
      languages: arg('--languages', process.env.SCOPE_LANGUAGES_DIR || null) });   // #748
    process.stderr.write('static files ready in ' + r.out + '\n');
  } catch (e) { process.stderr.write('prepare_static failed: ' + e.message + '\n'); process.exit(1); }
}

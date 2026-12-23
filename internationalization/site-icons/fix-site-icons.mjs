#!/usr/bin/env node
// #775 (93.39 re-release): copies of the calculator and the manual asked https://samplesize.org for the site's icons without asking.
// Since #690 both pages named the site's icon files (a 96 px PNG, the SVG, the ICO, the 180 px touch icon, the web app manifest) at
// absolute addresses, and browsers load them whatever the page's own address: a download of the repository, the unpacked archive, a
// page saved alone or the GitHub Pages mirror asked the site (Firefox: the SVG and the touch icon; WebKit: the manifest, with two
// console warnings at every load). The icons stay out of the public repository on purpose (#691 Q5). Option A of the ticket: the
// release's pages keep only the inline icon, and the deployment writes the same five links, in the same place, into the pages it serves.
//   calculator, manual  the five links and their comment become one comment (marker scope-fix:site-icons) saying that the deployment
//                       writes them; index.html is minified again from the readable source (html-minifier-terser 7.2.0, CLAUDE.md)
//   mcp/src/site_icons.mjs (new)        the five tags, their insertion right after the calculator's inline icon, its exact inverse
//   mcp/scripts/prepare_static.mjs      after its site check: the links written into every staged page that carries the inline icon
//                                       (the calculator twice, the manual, the language pages that #748's staging adds before that
//                                       check), then every address checked again with the links required; version.json keeps naming
//                                       the SHA-256 of the release's files (before the links)
//   mcp/scripts/site_refs.mjs           --require-icons (staged and live): a page with the inline icon must name the five files
//   mcp/src/version.mjs                 the MCP server's version check hashes its page without the links, so that a server of the
//                                       site's staging and one serving the repository's file are both "current" (#699, #728)
//   mcp/deploy/deploy-gcloud.sh         --require-icons in the staged and the live check
//   mcp/deploy/release_versions.py      "archive --compare-live" counts a live page that differs from the tag only by the links apart
//                                       (the legacy copies themselves are not touched: they stay byte for byte as published)
//   mcp/deploy/README.md                one sentence
//   test-suite/tests/EA641_...          (#690's test) checks the page as the site serves it, and that the file links no icon file
//   new tests                           test-suite/tests/EA666_v93_39_site_icons.js, mcp/test/site_icons.test.mjs
//
//   node fix-site-icons.mjs --repo <tree> [--check]
//
//   --repo    the tree to patch (the re-release's working tree). It refuses the read-only release worktree (.claude/worktrees/v9339) and
//             a checkout of main, v93.39 or v93.36-publication.
//   --check   a dry run: every step runs and is checked, nothing is written
// Exact, counted anchors (the first mismatch stops the run; nothing is written); idempotent (marker scope-fix:site-icons in every file
// it edits: a second run reports "already" and writes nothing); the manual's anchor is its head's five links and their comment only, so
// this script and #776's (fix-manual-file-links.mjs: the end of the manual's body) apply in either order; every inline script of the
// calculator, the manual and the minified page compiles (V8); every edited .mjs passes node --check, the Python file py_compile, the
// shell script bash -n; the static DOM-keyword count of compute_n_kernel is unchanged (nothing here touches a script); the minified page,
// as the deployment serves it (with the links written), is compared with the tree's index.html before the change (identical when that
// was the minifier's output of its source); writes are atomic, after every step has succeeded.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ID = 'site-icons';
const MARK = 'scope-fix:' + ID;
const FILES = path.join(HERE, 'files');
const NEW_FILES = ['mcp/src/site_icons.mjs', 'mcp/test/site_icons.test.mjs', 'test-suite/tests/EA666_v93_39_site_icons.js'];
const die = (m) => { console.error('fix-site-icons: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const read = (p) => fs.readFileSync(p, 'utf8');

// ---------------------------------------------------------------------------------------------------------------------------------------
// arguments
const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const val = (k) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv[i + 1]; if (!v || v.startsWith('--')) die(`--${k} needs a value`); return v; };
const CHECK = has('check');
if (!has('repo')) die('usage: node fix-site-icons.mjs --repo <tree> [--check]');
const TREE = path.resolve(val('repo'));
for (const f of ['pathology-ai-sample-size-calculator.html', 'index.html', 'manual/index.html', 'mcp/scripts/prepare_static.mjs']) if (!fs.existsSync(path.join(TREE, f))) die(`--repo: no ${f} in ${TREE}`);
if (!CHECK) guardTree(TREE);
function guardTree(dir) {   // as the bundle (apply-pre-i18n-fixes.mjs): never the release worktree or a checkout of a release branch in place
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release`);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// helpers
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-site-icons-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) { /* gone */ } });
function edit(s, what, anchor, to, n = 1) {   // an exact anchor that must occur exactly n times
  const k = count(s, anchor);
  if (k !== n) die(`${what}: the anchor occurs ${k} times (expected ${n}): ${JSON.stringify(anchor.slice(0, 160))}`);
  return s.split(anchor).join(to);
}
function kernelDomCount(html) {   // the five DOM keywords of the purity contract inside compute_n_kernel (comments included, as synchk)
  const at = html.indexOf('function compute_n_kernel('); if (at < 0) die('compute_n_kernel not found');
  const end = html.indexOf('\n};', at); const body = html.slice(at, end);
  return ['getElementById', 'querySelector', '.innerHTML=', '.innerHTML =', '.textContent=', '.textContent =', 'document.title='].map((k) => body.split(k).length - 1).join('/');
}
function scripts(html) {   // the executable inline scripts (no src; no type or a JavaScript type)
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1] || '';
    if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
function compileAll(html, what) { const sc = scripts(html); sc.forEach((code, i) => { try { new vm.Script(code); } catch (e) { die(`${what}: inline script ${i + 1} of ${sc.length} does not compile: ${e.message}`); } }); return sc.length; }
function checkWith(cmd, args, text, ext, what) {   // node --check, python3 -m py_compile or bash -n on a copy of the new text
  const f = path.join(TMP, 'check-' + crypto.randomBytes(4).toString('hex') + ext); fs.writeFileSync(f, text);
  const r = spawnSync(cmd, args.concat([f]), { encoding: 'utf8' });
  if (r.status !== 0) die(`${what}: ${cmd} ${args.join(' ')} failed:\n${r.stderr || r.stdout}`);
}
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
const headOf = (t) => t.slice(0, Math.max(0, t.search(/<\/head>/i)) || t.length);
const noComments = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*\n/g, '\n');

// ---------------------------------------------------------------------------------------------------------------------------------------
// the pages: the five links and the comment of #690 become one comment
const LINKS = [
  '<link rel="icon" type="image/png" sizes="96x96" href="https://samplesize.org/scope/icons/favicon-96x96.png">',
  '<link rel="icon" type="image/svg+xml" href="https://samplesize.org/scope/icons/favicon.svg">',
  '<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="https://samplesize.org/scope/icons/favicon.ico">',
  '<link rel="apple-touch-icon" sizes="180x180" href="https://samplesize.org/scope/icons/apple-touch-icon.png">',
  '<link rel="manifest" href="https://samplesize.org/scope/icons/site.webmanifest">'].map((l) => l + '\n').join('');
const OLD_TAIL = ' for search\n     results, home screens and apps, at absolute addresses as the share image; the inline icon stays for a saved copy\n     opened offline. -->\n';
const CALC_OLD = '<!-- The icon files of the site (#690; icons/, made by development-notes/site-assets/make_site_assets.py)' + OLD_TAIL + LINKS;
const MAN_OLD = '<!-- #690: the icon files of the site (icons/, made by development-notes/site-assets/make_site_assets.py)' + OLD_TAIL + LINKS;
const NEW_COMMENT =
  '<!-- ' + MARK + ' (#775): the site\'s icon files (icons/, made by development-notes/site-assets/make_site_assets.py: a 96 px\n' +
  '     PNG for search results, the SVG, the ICO, the 180 px touch icon for home screens and the web app manifest) are linked only by the\n' +
  '     pages the site serves. The deployment (mcp/scripts/prepare_static.mjs with mcp/src/site_icons.mjs) writes their five links, at\n' +
  '     absolute addresses as the share image, right after the inline icon above. This file names none of them, so a copy of it (a\n' +
  '     download of the repository, the archive, a page saved alone, the GitHub Pages mirror) never asks the site for them; the inline\n' +
  '     icon is its icon, online and offline. -->\n';
const INLINE = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;utf8,<svg [^"]*">/g;

// ---------------------------------------------------------------------------------------------------------------------------------------
// the deployment: [file, [what, anchor, replacement, count]...]; every replacement carries the marker (the README's sentence is found
// by its own text)
const EDITS = {
  'mcp/scripts/prepare_static.mjs': [
    ['header', '// site does not serve breaks link previews without any other sign. A new file that a page names goes on the lists above.\n',
      '// site does not serve breaks link previews without any other sign. A new file that a page names goes on the lists above.\n' +
      '// #775 (' + MARK + '): the calculator and the manual link the site\'s icon files only where the site serves them. After the\n' +
      '// check above, every staged page that carries the calculator\'s inline icon gets their five links right after it (src/site_icons.mjs,\n' +
      '// at the site address the pages name), and every address is checked again, the links required. version.json names the SHA-256 of\n' +
      '// the release\'s files, without those links (the MCP server\'s version check hashes its page the same way).\n'],
    ['import', 'import { checkStaged } from \'./site_refs.mjs\';\n',
      'import { checkStaged } from \'./site_refs.mjs\';\n' +
      'import { stageSiteIcons, stripSiteIcons, DEFAULT_SITE } from \'../src/site_icons.mjs\';   // #775 (' + MARK + ')\n'],
    ['version.json SHA-256', '    for (const f of [\'index.html\', \'pathology-ai-sample-size-calculator.html\']) if (fs.existsSync(path.join(out, f))) sha[f] = crypto.createHash(\'sha256\').update(fs.readFileSync(path.join(out, f))).digest(\'hex\');\n',
      '    // #775 (' + MARK + '): of each build as the release holds it, without the links to the site\'s icons that the staging writes\n' +
      '    // below (written before them; an earlier build that wrote them itself right after its inline icon is hashed without them too, as\n' +
      '    // the MCP server hashes it); read as latin1, which keeps every byte\n' +
      '    for (const f of [\'index.html\', \'pathology-ai-sample-size-calculator.html\']) if (fs.existsSync(path.join(out, f))) sha[f] = crypto.createHash(\'sha256\').update(Buffer.from(stripSiteIcons(fs.readFileSync(path.join(out, f), \'latin1\'), url || DEFAULT_SITE), \'latin1\')).digest(\'hex\');\n'],
    ['the links, then the check again', '  if (refs.problems.length) throw new Error(\'a page names a file of its own site that is not staged:\\n  \' + refs.problems.join(\'\\n  \'));\n',
      '  if (refs.problems.length) throw new Error(\'a page names a file of its own site that is not staged:\\n  \' + refs.problems.join(\'\\n  \'));\n' +
      '  // #775 (' + MARK + '): the links to the site\'s icon files, written now into every staged page that carries the calculator\'s\n' +
      '  // inline icon (the calculator, its readable copy, the manual and any page staged above), at the site address the pages name; then\n' +
      '  // every address is checked again, the links required (a staged page with the inline icon and without them stops the staging)\n' +
      '  const icons = stageSiteIcons({ dir: out, site: refs.site, log });\n' +
      '  const withIcons = checkStaged({ dir: out, log, icons: true });\n' +
      '  if (withIcons.problems.length) throw new Error(\'a staged page lacks the links to the site\\\'s icons, or names a file of its own site that is not staged:\\n  \' + withIcons.problems.join(\'\\n  \'));\n' +
      '  Object.assign(refs, withIcons, { icons });\n']],
  'mcp/scripts/site_refs.mjs': [
    ['header', '//       each --entry (for example http://<domain>/) must lead, by its redirects, to the page itself.\n',
      '//       each --entry (for example http://<domain>/) must lead, by its redirects, to the page itself.\n' +
      '//   --require-icons (both modes; #775, ' + MARK + '): a page that carries the calculator\'s inline icon must also name the five\n' +
      '//       links to the site\'s icon files (src/site_icons.mjs), which the deployment writes (prepare_static.mjs): a served page\n' +
      '//       without them is a problem.\n'],
    ['import', 'import { fileURLToPath } from \'node:url\';\n',
      'import { fileURLToPath } from \'node:url\';\n' +
      'import { iconProblems, siteOf } from \'../src/site_icons.mjs\';   // #775 (' + MARK + ')\n'],
    ['checkStaged signature', 'export function checkStaged({ dir, site = null, root = null, log = () => {} }) {\n',
      'export function checkStaged({ dir, site = null, root = null, icons = false, log = () => {} }) {\n'],
    ['checkStaged: the links required', '  log(`site_refs: ${checked.length} addresses on ${base.href} checked in the staged files, ',
      '  // #775 (' + MARK + '): with icons, every page that carries the calculator\'s inline icon names the site\'s icon files\n' +
      '  if (icons) for (const page of htmlFiles(dir)) for (const p of iconProblems(readHead(page), base.href)) problems.push(`${path.relative(dir, page) || page}: ${p}`);\n' +
      '  log(`site_refs: ${checked.length} addresses on ${base.href} checked in the staged files, '],
    ['checkLive signature', 'export async function checkLive({ siteUrl, rootIcons = false, entries = [], log = () => {} }) {\n',
      'export async function checkLive({ siteUrl, rootIcons = false, entries = [], icons = false, log = () => {} }) {\n'],
    ['checkLive: the links required', '  const refs = collectRefs(page.buf.toString(\'utf8\'), page.url).filter((r) => new URL(r.url).origin === origin);\n',
      '  const refs = collectRefs(page.buf.toString(\'utf8\'), page.url).filter((r) => new URL(r.url).origin === origin);\n' +
      '  // #775 (' + MARK + '): with icons, the page names the site\'s icon files (the deployment writes them after its inline icon)\n' +
      '  if (icons) { const html = page.buf.toString(\'latin1\'); for (const p of iconProblems(html, siteOf(html) || page.url)) problems.push(`${siteUrl}: ${p}`); }\n'],
    ['the command line, staged', 'root: arg(\'--root\'), log: (m) => process.stderr.write(m + \'\\n\') }).problems);\n',
      'root: arg(\'--root\'), icons: argv.includes(\'--require-icons\'), log: (m) => process.stderr.write(m + \'\\n\') }).problems);\n'],
    ['the command line, live', 'rootIcons: argv.includes(\'--root-icons\'), entries, log:',
      'rootIcons: argv.includes(\'--root-icons\'), entries, icons: argv.includes(\'--require-icons\'), log:'],
    ['the usage', '[--root <folder>] | --live URL [--root-icons] [--entry URL ...]\\n',
      '[--root <folder>] [--require-icons] | --live URL [--root-icons] [--require-icons] [--entry URL ...]\\n']],
  'mcp/src/version.mjs': [
    ['import', 'import crypto from \'node:crypto\';\n',
      'import crypto from \'node:crypto\';\n' +
      'import { stripSiteIcons, siteOf } from \'./site_icons.mjs\';   // #775 (' + MARK + ')\n'],
    ['sha256', '    try { return this.indexPath ? crypto.createHash(\'sha256\').update(fs.readFileSync(this.indexPath)).digest(\'hex\') : null; } catch (e) { return null; }\n',
      '    // #775 (' + MARK + '): the page as the release holds it, without the links to the site\'s icons that the deployment writes\n' +
      '    // after its inline icon (prepare_static.mjs): a server of the site\'s own staging and one that serves the repository\'s file both\n' +
      '    // compare the release\'s bytes with version.json (read as latin1, which keeps every byte)\n' +
      '    try {\n' +
      '      if (!this.indexPath) return null;\n' +
      '      const t = fs.readFileSync(this.indexPath, \'latin1\');\n' +
      '      return crypto.createHash(\'sha256\').update(Buffer.from(stripSiteIcons(t, siteOf(t) || undefined), \'latin1\')).digest(\'hex\');\n' +
      '    } catch (e) { return null; }\n']],
  'mcp/deploy/deploy-gcloud.sh': [
    ['the staged check', '# every address a staged page names on its own site must be a staged file (prepare_static checked the base path; this adds the root)\n' +
      'run node "$SERVER_DIR/scripts/site_refs.mjs" --staged "$SITE" --root "$PUB"\n',
      '# every address a staged page names on its own site must be a staged file (prepare_static checked the base path; this adds the root),\n' +
      '# and every page that carries the inline icon names the site\'s icon files, which prepare_static writes into it (#775, ' + MARK + ')\n' +
      'run node "$SERVER_DIR/scripts/site_refs.mjs" --staged "$SITE" --root "$PUB" --require-icons\n'],
    ['the live check', 'if ! run node "$SERVER_DIR/scripts/site_refs.mjs" --live "$PUBLIC_BASE_URL" --root-icons --entry',
      'if ! run node "$SERVER_DIR/scripts/site_refs.mjs" --live "$PUBLIC_BASE_URL" --root-icons --require-icons --entry'],
    ['the note on the manifest header', '(the version check of saved copies; every copy links the site\'s manifest, #704)',
      '(the version check of saved copies; the pages at the hosting service\'s own names, and copies of earlier versions, link the site\'s manifest, #704)'],
    ['the advice', 'node $SERVER_DIR/scripts/site_refs.mjs --live $PUBLIC_BASE_URL --root-icons  again once it is)"\n',
      'node $SERVER_DIR/scripts/site_refs.mjs --live $PUBLIC_BASE_URL --root-icons --require-icons  again once it is)"\n']],
  'mcp/deploy/release_versions.py': [
    ['the helper', 'def git_blob(data):\n',
      '# #775 (' + MARK + '): the deployment writes the links to the site\'s icon files right after the inline icon of the pages it serves\n' +
      '# (mcp/src/site_icons.mjs, as #690 had written them into the pages); the release\'s files do not carry them\n' +
      'SITE_ICON_TAGS = [\'<link rel="icon" type="image/png" sizes="96x96" href="%sicons/favicon-96x96.png">\',\n' +
      '                  \'<link rel="icon" type="image/svg+xml" href="%sicons/favicon.svg">\',\n' +
      '                  \'<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="%sicons/favicon.ico">\',\n' +
      '                  \'<link rel="apple-touch-icon" sizes="180x180" href="%sicons/apple-touch-icon.png">\',\n' +
      '                  \'<link rel="manifest" href="%sicons/site.webmanifest">\']\n' +
      'INLINE_ICON = re.compile(rb\'<link rel="icon" type="image/svg\\+xml" href="data:image/svg\\+xml;utf8,<svg [^"]*">\')\n' +
      '\n' +
      '\n' +
      'def without_site_icons(body, sites=(SITE + \'/scope/\',)):\n' +
      '    """A served page without the five links that the deployment writes right after its inline icon (#775); any other body as it is."""\n' +
      '    ends = [i for i in (body.find(b\'</head>\'), body.find(b\'<body\')) if i >= 0]\n' +
      '    found = list(INLINE_ICON.finditer(body, 0, min(ends) if ends else len(body)))\n' +
      '    if len(found) != 1:\n' +
      '        return body\n' +
      '    at = found[0].end()\n' +
      '    for site in sites:\n' +
      '        base = site if site.endswith(\'/\') else site + \'/\'\n' +
      '        for sep in (\'\\n\', \'\'):\n' +
      '            block = \'\'.join(sep + t % base for t in SITE_ICON_TAGS).encode(\'ascii\')\n' +
      '            if body.startswith(block, at):\n' +
      '                return body[:at] + body[at + len(block):]\n' +
      '    return body\n' +
      '\n' +
      '\n' +
      'def git_blob(data):\n'],
    ['compare-live: the lists', '            live = {\'site\': a.compare_live, \'identical\': [], \'differs\': [], \'missing\': []}\n',
      '            live = {\'site\': a.compare_live, \'identical\': [], \'icon_links\': [], \'differs\': [], \'missing\': []}\n'],
    ['compare-live: a page that differs by the links only', '                        (live[\'identical\'] if sha256(body) == f[\'sha256\'] else live[\'differs\']).append(f[\'path\'])\n',
      '                        # #775 (' + MARK + '): the site\'s page carries the links to its icons, which the release\'s file does not\n' +
      '                        same = sha256(body) == f[\'sha256\']\n' +
      '                        apart = not same and sha256(without_site_icons(body, (a.compare_live, SITE + \'/scope/\'))) == f[\'sha256\']\n' +
      '                        (live[\'identical\'] if same else live[\'icon_links\'] if apart else live[\'differs\']).append(f[\'path\'])\n'],
    ['compare-live: the manifest', '            man[\'compared_with_live_site\'] = {\'site\': live[\'site\'], \'identical\': len(live[\'identical\']),\n' +
      '                                              \'differs\': live[\'differs\'], \'not_served\': live[\'missing\']}\n',
      '            man[\'compared_with_live_site\'] = {\'site\': live[\'site\'], \'identical\': len(live[\'identical\']),\n' +
      '                                              \'differs\': live[\'differs\'], \'not_served\': live[\'missing\']}\n' +
      '            if live[\'icon_links\']:   # #775\n' +
      '                man[\'compared_with_live_site\'][\'identical_apart_from_site_icon_links\'] = live[\'icon_links\']\n'],
    ['compare-live: the line', '            print(\'compared with %s: %d identical, %d differ %s, %d not served there\' % (live[\'site\'], len(live[\'identical\']), len(live[\'differs\']),\n' +
      '                                                                                        live[\'differs\'][:6], len(live[\'missing\'])))\n',
      '            print(\'compared with %s: %d identical, %d identical apart from the links to the site\\\'s icons (#775) %s, %d differ %s, %d not served there\'\n' +
      '                  % (live[\'site\'], len(live[\'identical\']), len(live[\'icon_links\']), live[\'icon_links\'], len(live[\'differs\']), live[\'differs\'][:6], len(live[\'missing\'])))\n']],
  'mcp/deploy/README.md': [
    ['the sentence', 'picture until it was added (2026-12-05). ',
      'picture until it was added (2026-12-05). The calculator and the manual link the site\'s icon files (`icons/`) only on the site: ' +
      '`prepare_static.mjs` writes their five links right after the inline icon of every page it stages that carries it ' +
      '(`src/site_icons.mjs`), so that a copy of the repository or of the archive never asks the site for them (#775); `version.json` ' +
      'names the SHA-256 of the release\'s files, which the MCP server\'s version check compares without those links, and ' +
      '`site_refs.mjs --require-icons` (staged and live) stops on a served page without them. ']]
};
const README_DONE = 'stops on a served page without them. ';

// #690's test: the page as the site serves it
const EA641 = 'test-suite/tests/EA641_v93_37_manual_share_icons.js';
const EA641_EDITS = [
  ['header (1)', '//   (1) the calculator keeps its share tags and its inline SVG favicon (a saved copy opened offline shows it) and links the icon files:\n' +
    '//       a 96 px PNG, the SVG, the ICO, the 180 px touch icon and the web app manifest, at absolute addresses on the canonical site;\n',
    '//   (1) the calculator keeps its share tags and its inline SVG favicon (a saved copy opened offline shows it); the file links no icon\n' +
    '//       file of the site (#775, ' + MARK + ': a copy never asks the site for them), and the page as the site serves it (the\n' +
    '//       deployment\'s mcp/src/site_icons.mjs applied to the file) links them right after the inline icon: a 96 px PNG, the SVG, the\n' +
    '//       ICO, the 180 px touch icon and the web app manifest, at absolute addresses on the canonical site;\n'],
  ['header (2)', '//       TechArticle about the calculator), the inline icon and the same icon links;\n',
    '//       TechArticle about the calculator), the inline icon and, as the site serves it, the same icon links (none in the file);\n'],
  ['the served head', 'const ICONS = [',
    '// #775: the page as the site serves it: the deployment\'s module (mcp/src/site_icons.mjs, beside the build in the repository) writes\n' +
    '// the links to the site\'s icon files right after the inline icon; the result is read here without a browser (its head\'s tags)\n' +
    'let SI = null;\n' +
    'async function served(file) {\n' +
    '  if (!SI) SI = await import(require(\'url\').pathToFileURL(path.join(ROOT, \'mcp\', \'src\', \'site_icons.mjs\')).href);\n' +
    '  const t0 = fs.readFileSync(file, \'latin1\'), r = SI.addSiteIcons(t0, SITE), t = r.text;\n' +
    '  const head = t.slice(0, Math.max(0, t.search(/<\\/head>/i)) || t.length);\n' +
    '  const attrs = (tag) => { const o = {}; for (const m of tag.matchAll(/([\\w:-]+)\\s*=\\s*("([^"]*)"|\'([^\']*)\')/g)) o[m[1].toLowerCase()] = m[3] ?? m[4]; return o; };\n' +
    '  const links = [...head.matchAll(/<link\\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>/gi)].map((m) => { const a = attrs(m[0]); return { rel: a.rel || null, href: a.href || null, sizes: a.sizes || null, type: a.type || null }; });\n' +
    '  return { status: r.status, after: SI.stripSiteIcons(t, SITE) === t0 && t !== t0, links };\n' +
    '}\n' +
    'const ICONS = ['],
  ['iconChecks', 'function iconChecks(tag, h) {\n' +
    '  const hrefs = h.links.map((l) => l.href);\n' +
    '  rec(`${tag}: the inline SVG favicon is kept`, h.links.some((l) => /\\bicon\\b/.test(l.rel) && /^data:image\\/svg\\+xml/.test(l.href || \'\')));\n' +
    '  for (const f of ICONS) rec(`${tag}: links ${SITE}${f}`, hrefs.includes(SITE + f));\n' +
    '  const at = h.links.find((l) => l.rel === \'apple-touch-icon\'); const mf = h.links.find((l) => l.rel === \'manifest\');\n',
    'function iconChecks(tag, h, s) {\n' +
    '  const hrefs = h.links.map((l) => l.href || \'\');\n' +
    '  rec(`${tag}: the inline SVG favicon is kept`, h.links.some((l) => /\\bicon\\b/.test(l.rel) && /^data:image\\/svg\\+xml/.test(l.href || \'\')));\n' +
    '  rec(`${tag}: the file links no icon file of the site (#775: a copy never asks the site for them)`, !hrefs.some((x) => x.startsWith(SITE + \'icons/\')), hrefs.filter((x) => x.startsWith(SITE + \'icons/\')).join(\' \'));\n' +
    '  const sh = s.links.map((l) => l.href);\n' +
    '  for (const f of ICONS) rec(`${tag}: as the site serves it, links ${SITE}${f}`, sh.includes(SITE + f));\n' +
    '  rec(`${tag}: as served, the five links follow the inline icon (written by mcp/src/site_icons.mjs)`, s.status === \'added\' && s.after, s.status);\n' +
    '  const at = s.links.find((l) => l.rel === \'apple-touch-icon\'); const mf = s.links.find((l) => l.rel === \'manifest\');\n'],
  ['the calculator', '    iconChecks(\'(1) the calculator\', c);\n    fileChecks(\'(3) the calculator\', c);\n',
    '    const cs = await served(HTML);\n' +
    '    iconChecks(\'(1) the calculator\', c, cs);\n' +
    '    fileChecks(\'(3) the calculator\', { meta: c.meta, links: cs.links, ld: c.ld });\n'],
  ['the manual', '    iconChecks(\'(2) the manual\', m);\n    fileChecks(\'(3) the manual\', m);\n',
    '    const ms = await served(MANUAL);\n' +
    '    iconChecks(\'(2) the manual\', m, ms);\n' +
    '    fileChecks(\'(3) the manual\', { meta: m.meta, links: ms.links, ld: m.ld });\n']
];

// ---------------------------------------------------------------------------------------------------------------------------------------
// run
const report = { calculator: null, manual: null, minified: null, deployment: {}, tests: [], files: [] };
const out = {};   // path -> text, written at the end
const P = (rel) => path.join(TREE, rel);
const SI = await import(pathToFileURL(path.join(FILES, 'mcp', 'src', 'site_icons.mjs')).href);

// the calculator
const c0 = read(P('pathology-ai-sample-size-calculator.html'));
let c1 = c0;
if (c0.includes(MARK)) report.calculator = { status: 'already', sha256: sha(c0) };
else {
  const k0 = kernelDomCount(c0), n0 = compileAll(c0, 'calculator (input)');
  c1 = edit(c0, 'calculator: the icon links of #690', CALC_OLD, NEW_COMMENT);
  const k1 = kernelDomCount(c1), n1 = compileAll(c1, 'calculator');
  if (k1 !== k0) die(`compute_n_kernel static DOM count changed: ${k0} -> ${k1}`);
  if (n1 !== n0) die(`calculator: ${n0} inline scripts before, ${n1} after`);
  report.calculator = { status: 'applied', sha256: sha(c1), kernel_dom_count: k1, inline_scripts_compiled: n1 };
  out[P('pathology-ai-sample-size-calculator.html')] = c1;
}
for (const [what, t] of [['calculator', c1]]) {
  if ((headOf(t).match(INLINE) || []).length !== 1) die(`${what}: the inline icon is not in its head exactly once`);
  if (t.includes('samplesize.org/scope/icons/')) die(`${what}: still names an address under https://samplesize.org/scope/icons/`);
  if (!t.slice(SI.inlineIconEnd(t)).startsWith('\n' + NEW_COMMENT)) die(`${what}: the comment does not follow the inline icon`);
}
// as the site serves it: the same head, apart from the comment
{
  const served = SI.addSiteIcons(c1).text;
  report.calculator.served_head_as_before_apart_from_comments = noComments(headOf(served)) === noComments(headOf(c0)) || (c0 === c1 ? 'unchanged' : false);
}

// the minified page, from the patched source
const i0 = read(P('index.html'));
if (report.calculator.status === 'already' && !i0.includes('samplesize.org/scope/icons/') && (headOf(i0).match(INLINE) || []).length === 1) report.minified = { status: 'already', sha256: sha(i0) };
else {
  const sf = path.join(TMP, 'source.html'), mf = path.join(TMP, 'index.html'); fs.writeFileSync(sf, c1);
  const r = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', sf, '--output', mf, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0 || !fs.existsSync(mf)) die('html-minifier-terser failed:\n' + (r.stderr || r.stdout));
  const m = read(mf);
  if (m.includes('samplesize.org/scope/icons/')) die('the minified page still names the site\'s icons');
  if ((headOf(m).match(INLINE) || []).length !== 1) die('the minified page lost its inline icon');
  const as = SI.addSiteIcons(m);
  report.minified = { status: 'rebuilt', sha256: sha(m), inline_scripts_compiled: compileAll(m, 'minified page'),
    // as the deployment serves it (the links written): identical to the tree's index.html before this change when that was the
    // minifier's output of its source
    served_identical_to_previous_index_html: as.status === 'added' && as.text === i0 };
  if (!report.minified.served_identical_to_previous_index_html) console.error('fix-site-icons: note: the minified page with the links written differs from the tree\'s index.html before this change (expected only when that index.html was not the minifier\'s output of its source)');
  out[P('index.html')] = m;
}

// the manual: only its head's five links and their comment
const m0 = read(P('manual/index.html'));
if (m0.includes(MARK)) report.manual = { status: 'already', sha256: sha(m0) };
else {
  const n0 = compileAll(m0, 'manual (input)');
  const m1 = edit(m0, 'manual: the icon links of #690', MAN_OLD, NEW_COMMENT);
  const n1 = compileAll(m1, 'manual');
  if (n1 !== n0) die(`manual: ${n0} inline scripts before, ${n1} after`);
  if ((headOf(m1).match(INLINE) || []).length !== 1) die('manual: the inline icon is not in its head exactly once');
  if (m1.includes('samplesize.org/scope/icons/')) die('manual: still names an address under https://samplesize.org/scope/icons/');
  if (!m1.slice(SI.inlineIconEnd(m1)).startsWith('\n' + NEW_COMMENT)) die('manual: the comment does not follow the inline icon');
  report.manual = { status: 'applied', sha256: sha(m1), inline_scripts_compiled: n1,
    served_head_as_before_apart_from_comments: noComments(headOf(SI.addSiteIcons(m1).text)) === noComments(headOf(m0)) };
  out[P('manual/index.html')] = m1;
}

// the deployment
for (const [rel, list] of Object.entries(EDITS)) {
  const p = P(rel);
  if (!fs.existsSync(p)) die(`${rel} is missing in the tree`);
  const s0 = read(p);
  const done = rel.endsWith('README.md') ? s0.includes(README_DONE) : s0.includes(MARK);
  if (done) { report.deployment[rel] = 'already'; continue; }
  let s = s0;
  for (const [what, a, b, n] of list) s = edit(s, `${rel}: ${what}`, a, b, n || 1);
  if (rel.endsWith('.mjs')) checkWith(process.execPath, ['--check'], s, '.mjs', rel);
  if (rel.endsWith('.py')) checkWith('python3', ['-m', 'py_compile'], s, '.py', rel);
  if (rel.endsWith('.sh')) checkWith('bash', ['-n'], s, '.sh', rel);
  report.deployment[rel] = 'applied';
  out[p] = s;
}

// the tests: #690's EA641, and the new ones
{
  const p = P(EA641);
  if (!fs.existsSync(p)) report.tests.push(EA641 + ': not in this tree');
  else {
    const s0 = read(p);
    if (s0.includes(MARK)) report.tests.push(EA641 + ': already');
    else {
      let s = s0;
      for (const [what, a, b] of EA641_EDITS) s = edit(s, `${EA641}: ${what}`, a, b);
      checkWith(process.execPath, ['--check'], s, '.js', EA641);
      out[p] = s; report.tests.push(EA641 + ': updated');
    }
  }
}
for (const rel of NEW_FILES) {
  const src = path.join(FILES, rel), dst = P(rel);
  if (!fs.existsSync(src)) die('a file of this fix is missing beside the script: ' + src);
  if (rel.startsWith('test-suite/') && !fs.existsSync(path.dirname(dst))) { report.files.push(rel + ': no test-suite/tests in this tree'); continue; }
  if (rel.startsWith('test-suite/')) {
    const other = fs.readdirSync(path.dirname(dst)).filter((f) => /^EA666_/.test(f) && f !== path.basename(rel));
    if (other.length) die('the suite already has another EA666 test (' + other.join(', ') + '): rename ' + path.basename(rel) + ' to the next free number');
  }
  const t = read(src);
  checkWith(process.execPath, ['--check'], t, rel.endsWith('.mjs') ? '.mjs' : '.js', rel);
  if (fs.existsSync(dst) && read(dst) === t) report.files.push(rel + ': already');
  else if (fs.existsSync(dst)) die(`${rel} exists in the tree with other content: compare it with ${src}`);
  else { out[dst] = t; report.files.push(rel + ': added'); }
}

// write (only now, after every step has succeeded)
const written = [];
if (!CHECK) for (const [p, t] of Object.entries(out)) { if (fs.existsSync(p) && read(p) === t) continue; atomicWrite(p, t); written.push(path.relative(TREE, p)); }
console.log(JSON.stringify({ fix: ID, mode: CHECK ? 'check (nothing written)' : 'written', tree: TREE, ...report, written }, null, 1));

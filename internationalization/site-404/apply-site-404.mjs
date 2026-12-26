#!/usr/bin/env node
// Adds the site's 404 page to a working copy of the SCOPE repository (93.39 or later): the page, the script that stages it at the
// hosting root at each deployment, its test, two hooks in mcp/scripts/site_index.mjs and two lines of mcp/deploy/README.md.
//   node apply-site-404.mjs --repo <working copy> --ticket <number> [--languages en|all|<codes>] [--check]
// --languages (default en): the languages the page carries.
//   en      English only: no other language's text and no language code (the 93.39 re-release, before the languages are reviewed);
//   all     the 27 languages of the site plan (#748): the language comes from the address; English by default;
//   <codes> English and the listed codes, comma-separated (for example en,es,it,fr,ja).
//   Running the script again with another value replaces the page and nothing else (93.40: --languages all on a tree that has en).
// - New files (from files/ beside this script; "#NNN" becomes "#<ticket>"): mcp/deploy/site/404.html (the page, a template, made for
//   the chosen languages; its second line names them with a checksum of the rest), mcp/scripts/site_404.mjs (renders it into
//   <hosting>/404.html, checks it before and after a deployment), mcp/test/site_404.test.mjs (node --test, no browser).
// - Edits, each at an exact anchor that must occur once: site_index.mjs (header line, import, the 404 page written after robots.txt
//   and sitemap.xml, the live check), mcp/deploy/README.md (a row of the address table, a bullet of "Search engines").
// - No change to deploy-gcloud.sh or firebase.json: Firebase Hosting serves <public>/404.html with status 404 for any address that no
//   file, redirect or rewrite matches, and the deployment already runs site_index.mjs with the hosting folder (--pub) at staging and
//   after the deployment (--live). Both files are rewritten by the #725 analytics bundle (a three-way merge); site_index.mjs and the
//   README lines used here are touched neither by it nor by the MCP language patch (#748), so the three apply in any order.
// - Idempotent: a second run with the same languages reports "no change". Refused: a partly applied copy; a page whose checksum line
//   is missing or does not match it (changed by hand); a script or test that exists with other content.
// - Transactional: every file is computed in memory; the scripts are checked (node --check), the page is rendered with its inline
//   scripts compiled and the new test is run, before anything is written; files are written atomically and restored on a failure.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MARK = 'site_404.mjs';
const PLAN = ['en', 'es', 'de', 'ja', 'fr', 'pt', 'it', 'sv', 'no', 'nl', 'da', 'he', 'zh', 'ms', 'id', 'th', 'ru', 'uk', 'ko', 'hi', 'ar', 'pl', 'tr', 'fa', 'bn', 'vi', 'yue'];
const argv = process.argv.slice(2);
const arg = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
const fail = (m) => { process.stderr.write('apply-site-404: ' + m + '\n'); process.exit(1); };
const repo = arg('--repo') ? path.resolve(arg('--repo')) : null;
const ticket = arg('--ticket');
const check = argv.includes('--check');
if (!repo) fail('usage: node apply-site-404.mjs --repo <working copy> --ticket <number> [--languages en|all|<codes>] [--check]');
if (!/^\d+$/.test(ticket || '')) fail('--ticket <number> is required (the GitHub issue of the 404 page; the code comments name it)');
const T = '#' + ticket;
for (const f of ['mcp/scripts/site_index.mjs', 'mcp/deploy/README.md', 'mcp/scripts/prepare_static.mjs', 'mcp/deploy/deploy-gcloud.sh'])
  if (!fs.existsSync(path.join(repo, f))) fail(`${repo} is not a SCOPE repository with the deployment tools (no ${f})`);

// ---- the languages ---------------------------------------------------------------------------------------------------------------
function parseLanguages(v) {
  v = String(v ?? 'en').trim().toLowerCase();
  if (v === 'all') return PLAN.slice();
  const codes = [...new Set(['en', ...v.split(',').map((s) => s.trim()).filter(Boolean)])];
  const bad = codes.filter((c) => !PLAN.includes(c));
  if (bad.length) fail(`--languages: ${bad.join(', ')} not in the site plan (${PLAN.join(', ')})`);
  return PLAN.filter((c) => codes.includes(c));   // in the plan's order
}
const LANGS = parseLanguages(arg('--languages'));
const LABEL = LANGS.length === PLAN.length ? 'all' : LANGS.join(',');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const TEMPLATE_LINE = /^<!-- scope-404-template languages=(\S+) sha256=([0-9a-f]{64}) -->$/;

// The page for these languages, from the source template (files/mcp/deploy/site/404.html): the blocks between /*i18n{*/ and /*}i18n*/
// (or <!--i18n{--> and <!--}i18n-->, each on a line of its own) are the language code, kept with other languages and removed for
// English alone; each language's line of the table (    xx: { h: ...) is kept when it is one of the languages. Line 2 names the
// languages and the SHA-256 of the page without that line, so that a later run can tell an unchanged page from one changed by hand.
function makeTemplate(src) {
  const begin = /^\s*(\/\*i18n\{\*\/|<!--i18n\{-->)\s*$/, end = /^\s*(\/\*\}i18n\*\/|<!--\}i18n-->)\s*$/;
  const englishOnly = LANGS.length === 1;
  const out = []; let inBlock = false, blocks = 0; const kept = [];
  for (const line of src.split('\n')) {
    if (begin.test(line)) { if (inBlock) fail('the source template nests its language blocks'); inBlock = true; blocks++; continue; }
    if (end.test(line)) { if (!inBlock) fail('the source template closes a language block it did not open'); inBlock = false; continue; }
    if (inBlock && englishOnly) continue;
    const m = /^ {4}([a-z]+): \{ h: /.exec(line);
    if (m) { if (!LANGS.includes(m[1])) continue; kept.push(m[1]); }
    out.push(line);
  }
  if (inBlock || !blocks) fail('the source template has no complete language blocks');
  if (kept.join(',') !== LANGS.join(',')) fail(`the source template's table has ${kept.join(',')}, expected ${LANGS.join(',')}`);
  const body = out.join('\n');
  if (/i18n\{|\}i18n/.test(body)) fail('a language marker is left in the page');
  if (englishOnly && /l10n|languages\.json|id="inen"|:lang\(/.test(body)) fail('the English page still carries language code');
  const [first, ...rest] = body.split('\n');
  if (first !== '<!doctype html>') fail('the source template does not start with <!doctype html>');
  return `${first}\n<!-- scope-404-template languages=${LABEL} sha256=${sha(body)} -->\n${rest.join('\n')}`;
}
// the languages and the state of a page already in the repository
function readTemplate(cur) {
  const lines = cur.split('\n');
  const m = TEMPLATE_LINE.exec(lines[1] || '');
  if (!m) return { ok: false, why: 'it has no checksum line (it was not written by this script)' };
  const body = [lines[0], ...lines.slice(2)].join('\n');
  if (sha(body) !== m[2]) return { ok: false, why: 'it was changed after this script wrote it (its checksum differs)' };
  return { ok: true, languages: m[1] };
}

// ---- the edits (anchor, replacement), each anchor exactly once --------------------------------------------------------------------
const EDITS = {
  'mcp/scripts/site_index.mjs': [
    ['// from the domain and the pages it staged, so neither can go stale.\n',
     '// from the domain and the pages it staged, so neither can go stale.\n' +
     `// It also writes the site's page for a missing address, 404.html, at the same root (scripts/site_404.mjs, ${T}), and checks it with --live.\n`],
    ["import { fileURLToPath } from 'node:url';\n",
     "import { fileURLToPath } from 'node:url';\n" +
     `import { writeNotFoundPage, checkNotFoundLive } from './site_404.mjs';   // ${T}: the 404 page at the hosting root\n`],
    ["      const problems = await checkLive({ site: arg('--live'), pub: arg('--pub') || '.' });\n      process.exit(problems.length ? 1 : 0);\n",
     "      const problems = await checkLive({ site: arg('--live'), pub: arg('--pub') || '.' });\n" +
     `      // ${T}: a missing address answers 404 with the staged page (when the deployment staged one)\n` +
     "      if (fs.existsSync(path.join(arg('--pub') || '.', '404.html'))) problems.push(...await checkNotFoundLive({ site: arg('--live'), pub: arg('--pub') || '.' }));\n" +
     "      process.exit(problems.length ? 1 : 0);\n"],
    ["    writeSiteIndex({ pub: arg('--pub') || '.', site: arg('--site'), base: arg('--base', ''), repo: arg('--repo', null) });\n",
     "    writeSiteIndex({ pub: arg('--pub') || '.', site: arg('--site'), base: arg('--base', ''), repo: arg('--repo', null) });\n" +
     `    writeNotFoundPage({ pub: arg('--pub') || '.', base: arg('--base', '') });   // ${T}: the countdown from SCOPE_404_SECONDS (default 10, 0 = none)\n`],
  ],
  'mcp/deploy/README.md': [
    [/^\| `https:\/\/example\.com\/healthz` \|[^\n]*\n/m,
     (m) => m + `| any other address the site does not serve (for example \`https://example.com/scope/nope\`) | the site's own page for a missing address, with status 404 (\`404.html\` at the hosting root, written at each deployment by \`scripts/site_404.mjs\` from \`deploy/site/404.html\`, ${T}): English, with links to the calculator and the manual and a visible 10-second countdown that opens the calculator, with a button that stops it; a page whose table carries the site's languages speaks the language that the address names (\`<base>/<code>/...\`) and links to that language's pages where they are published. Misses under \`/scope/mcp/\` are the server's (plain text) | Firebase Hosting |\n`],
    ['  sitemap is left out and `robots.txt` names none.\n',
     '  sitemap is left out and `robots.txt` names none.\n' +
     `- **A missing address answers 404** with the site's own page (\`404.html\`, ${T}), never with a redirect or a 200, so search engines drop it (a redirect of every\n` +
     '  missing address to the calculator would be a "soft 404"). Its countdown to the calculator runs in a visitor\'s browser only (not for a\n' +
     '  crawler, which does not render a 404 page anyway) and can be stopped. `site_index.mjs --live` checks three missing addresses. The page\n' +
     '  carries no analytics; a snippet added later goes on its line `<!-- scope-404:analytics -->` (after the page\'s first script), reads\n' +
     '  `window.__scope404` (`code` and `lang`: the page\'s language; `path`: the requested path, without query or fragment; `target`;\n' +
     '  `hold(promise)`: the automatic opening waits for it, at most 1.5 s) and the events `scope404:ready`, `scope404:stay` and `scope404:open`.\n'],
  ],
};
const NEW = ['mcp/deploy/site/404.html', 'mcp/scripts/site_404.mjs', 'mcp/test/site_404.test.mjs'];

// ---- compute ----------------------------------------------------------------------------------------------------------------------
const writes = new Map();   // rel -> new content
const report = [];
for (const rel of NEW) {
  let src = fs.readFileSync(path.join(HERE, 'files', rel), 'utf8').split('#NNN').join(T);
  const page = rel.endsWith('404.html');
  if (page) src = makeTemplate(src);
  const dst = path.join(repo, rel);
  if (fs.existsSync(dst)) {
    const cur = fs.readFileSync(dst, 'utf8');
    if (cur === src) { report.push(`${rel}: present${page ? ` (languages ${LABEL})` : ''}`); continue; }
    if (page) {
      const t = readTemplate(cur);
      if (!t.ok) fail(`${rel}: ${t.why}: refusing to replace it`);
      writes.set(rel, src); report.push(`${rel}: replaced (languages ${t.languages} -> ${LABEL})`); continue;
    }
    fail(`${rel} exists with other content (a local change, an older version, or another ticket number): refusing to replace it`);
  }
  writes.set(rel, src); report.push(`${rel}: new${page ? ` (languages ${LABEL})` : ''}`);
}
const count = (s, a) => (a instanceof RegExp ? (s.match(new RegExp(a.source, a.flags.includes('g') ? a.flags : a.flags + 'g')) || []).length : s.split(a).length - 1);
for (const [rel, edits] of Object.entries(EDITS)) {
  const file = path.join(repo, rel);
  let s = fs.readFileSync(file, 'utf8');
  if (s.includes(MARK)) {
    // already applied: every replacement must be there, exactly once
    const missing = edits.filter(([a, r]) => { const want = typeof r === 'function' ? null : r; return want !== null && count(s, want) !== 1; });
    if (rel.endsWith('README.md') && !s.includes(`(\`404.html\` at the hosting root`)) missing.push(['table row']);
    if (missing.length) fail(`${rel} names ${MARK} but lacks ${missing.length} of the edits: a partly applied or edited copy, refusing`);
    report.push(`${rel}: already applied`); continue;
  }
  for (const [a, r] of edits) {
    const n = count(s, a);
    if (n !== 1) fail(`${rel}: the anchor ${JSON.stringify(String(a).slice(0, 80))} occurs ${n} times (expected 1): refusing`);
    s = typeof r === 'function' ? s.replace(a, r) : s.replace(a, () => r);
  }
  writes.set(rel, s); report.push(`${rel}: ${edits.length} edits`);
}
if (!writes.size) { process.stdout.write(report.map((l) => '  ' + l).join('\n') + '\napply-site-404: no change\n'); process.exit(0); }

// ---- check before writing: the scripts parse, the page renders with every inline script compiling, the new test passes --------------
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'scope-404-apply-')));   // the real path: a script compares its own path with argv[1]
try {
  const content = (rel) => writes.has(rel) ? writes.get(rel) : fs.readFileSync(path.join(repo, rel), 'utf8');
  for (const rel of ['mcp/scripts/site_index.mjs', 'mcp/scripts/site_404.mjs', 'mcp/test/site_404.test.mjs', 'mcp/deploy/site/404.html']) {
    const p = path.join(tmp, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, content(rel));
  }
  // 93.40: site_404.mjs serves the page minified through the repository's own scripts/minify_docs.mjs (not one of the files above)
  for (const rel of ['mcp/scripts/minify_docs.mjs']) if (fs.existsSync(path.join(repo, rel))) fs.copyFileSync(path.join(repo, rel), path.join(tmp, rel));
  for (const rel of ['mcp/scripts/site_index.mjs', 'mcp/scripts/site_404.mjs', 'mcp/test/site_404.test.mjs']) {
    const r = spawnSync(process.execPath, ['--check', path.join(tmp, rel)], { encoding: 'utf8' });
    if (r.status !== 0) fail(`${rel} does not parse:\n${r.stderr}`);
  }
  const pub = path.join(tmp, 'pub'); fs.mkdirSync(path.join(pub, 'scope'), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(tmp, 'mcp/scripts/site_404.mjs'), '--pub', pub, '--base', '/scope'], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(path.join(pub, '404.html'))) fail(`the page does not render:\n${r.stderr}`);
  const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', path.join(tmp, 'mcp/test/site_404.test.mjs')], { encoding: 'utf8', cwd: path.join(tmp, 'mcp') });
  if (t.status !== 0) fail(`mcp/test/site_404.test.mjs fails on the new files:\n${(t.stdout || '').split('\n').filter((l) => /^not ok|^# (pass|fail)/.test(l.trim())).join('\n')}`);
  const pass = (/# pass (\d+)/.exec(t.stdout || '') || [])[1];
  report.push(`check: the scripts parse; the page renders and its inline scripts compile (${r.stderr.trim().replace(/^site_404: /, '')}); site_404.test.mjs ${pass} passed`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

if (check) { process.stdout.write(report.map((l) => '  ' + l).join('\n') + '\napply-site-404: --check, nothing written\n'); process.exit(0); }

// ---- write (atomically; restore on a failure) ------------------------------------------------------------------------------------
const done = [];
try {
  for (const [rel, s] of writes) {
    const dst = path.join(repo, rel);
    const before = fs.existsSync(dst) ? fs.readFileSync(dst) : null;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const t = path.join(path.dirname(dst), `.${path.basename(dst)}.scope404-${process.pid}`);
    fs.writeFileSync(t, s);
    if (before !== null) fs.chmodSync(t, fs.statSync(dst).mode & 0o777);
    fs.renameSync(t, dst);
    done.push([dst, before]);
  }
} catch (e) {
  for (const [dst, before] of done.reverse()) { if (before === null) fs.rmSync(dst, { force: true }); else fs.writeFileSync(dst, before); }
  fail('writing failed, every file restored: ' + e.message);
}
process.stdout.write(report.map((l) => '  ' + l).join('\n') + `\napply-site-404: ${writes.size} file(s) written\n`);

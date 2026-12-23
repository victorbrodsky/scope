#!/usr/bin/env node
// D11 (owner, 2026-12-20): every page the site serves is minified with its comments removed, the English manual and every language's
// manual included. A site tree (make-site-tree.mjs output) holds each calculator twice, readable (pathology-ai-sample-size-calculator[.xx].html)
// and minified (index.html, the builder's minification, which is the project's command: rule 1); each manual is readable. This step
// minifies every manual in place with the project's options and checks every calculator's index.html against its readable page.
//
//   node minify-site.mjs <site tree, the folder served as /scope/> [--keep-readable <dir>] [--release-index <repo index.html>] [--check]
//
//   --keep-readable  copy each readable manual there first (<dir>/<path of the manual>), as evidence and for a person to read
//   --release-index  the release's index.html (minify of the English source, rule 1): the tree's English index.html must equal it (D3)
//   --check          change nothing: report which manuals are not minified yet and whether every index.html is its page minified
// The options are the project's (CLAUDE.md rule 1): collapse whitespace, remove comments, minify JS and CSS. Kept, as the minifier keeps
// them: JavaScript comments that begin with /*! (license and fix markers) and HTML comments that begin with <!--! (none today). Every
// inline script must still parse (the count of scripts and JSON-LD blocks unchanged), every id of the manual stays (the MCP server links
// its sections by them), and <html lang> is unchanged. Written atomically; a manual already minified is left as it is.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { minify } from 'html-minifier-terser';
import { parse as parseHTML } from 'parse5';
import * as acorn from 'acorn';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const TREE = argv.find((a, i) => !a.startsWith('--') && !['--keep-readable', '--release-index'].includes(argv[i - 1]));
if (!TREE || !fs.existsSync(path.join(TREE, 'index.html'))) { console.error('usage: node minify-site.mjs <site tree> [--keep-readable <dir>] [--release-index <index.html>] [--check]'); process.exit(2); }
const CHECK = argv.includes('--check'), KEEP = opt('--keep-readable'), REL = opt('--release-index');
const OPTS = { collapseWhitespace: true, removeComments: true, minifyJS: true, minifyCSS: true };
// the manuals: the same, except that the minifier's default keeps HTML comments that begin with "#" (server-side includes), and the manual
// has one such note in its head (<!-- #690: ... -->); only <!--! ... --> is kept there
const MOPTS = Object.assign({}, OPTS, { ignoreCustomComments: [/^!/] });
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
function scriptCount(html) {
  let n = 0;
  (function visit(el) {
    if (el.nodeName === 'script') {
      const type = (el.attrs || []).find((a) => a.name === 'type')?.value || '';
      const code = (el.childNodes || []).map((x) => x.value || '').join('');
      if (type === 'application/ld+json') { JSON.parse(code); n++; }
      else if (!type || /javascript|module/.test(type)) { if (code.trim()) { acorn.parse(code, { ecmaVersion: 'latest', sourceType: type === 'module' ? 'module' : 'script' }); n++; } }
    }
    for (const c of el.childNodes || []) visit(c);
  })(parseHTML(html));
  return n;
}
const ids = (t) => new Set([...t.matchAll(/\sid=["']?([^"'\s>]+)/g)].map((m) => m[1]));
const htmlLang = (t) => (/<html\b[^>]*\blang=["']?([^"'\s>]+)/i.exec(t) || [])[1];
const comments = (t) => ({ html: (t.match(/<!--(?!!)[\s\S]*?-->/g) || []).length, keptHtml: (t.match(/<!--![\s\S]*?-->/g) || []).length, keptJs: (t.match(/\/\*![\s\S]*?\*\//g) || []).length });
const looksMinified = (t) => { const lines = t.split('\n').length; return lines < Math.max(50, t.length / 20000); };
function walk(dir, out = []) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, out); else out.push(p); } return out; }
const files = walk(path.resolve(TREE));
const report = { tree: path.resolve(TREE), options: OPTS, manualOptions: { ignoreCustomComments: ['/^!/'] }, manuals: [], pages: [], problems: [] };
// the calculators: index.html is the readable page minified (the builder's own minification)
for (const idx of files.filter((f) => path.basename(f) === 'index.html' && !/[\/\\]manual[\/\\]/.test(f) && !/[\/\\]tour[\/\\]/.test(f))) {
  const dir = path.dirname(idx), rel = path.relative(TREE, idx);
  const readable = fs.readdirSync(dir).find((f) => /^pathology-ai-sample-size-calculator(\.[a-z-]+)?\.html$/i.test(f));
  if (!readable) continue;
  const r = fs.readFileSync(path.join(dir, readable), 'utf8'), m = fs.readFileSync(idx, 'utf8');
  const want = await minify(r, OPTS);
  const ok = want === m;
  if (!ok) report.problems.push(`${rel}: is not ${readable} minified with the project's options`);
  report.pages.push({ page: rel, readable, equal: ok, bytes: [Buffer.byteLength(r), Buffer.byteLength(m)], comments: comments(m) });
}
if (REL) {
  const en = fs.readFileSync(path.join(TREE, 'index.html'), 'utf8'), rel = fs.readFileSync(REL, 'utf8');
  report.englishEqualsRelease = en === rel;
  if (!report.englishEqualsRelease) report.problems.push(`index.html differs from the release's ${REL} (sha ${sha(en).slice(0, 12)} vs ${sha(rel).slice(0, 12)}): the English source does not carry the language links of this tree (english-languages.mjs, D3)`);
}
// the manuals: minified in place
for (const f of files.filter((x) => /[\/\\]manual[\/\\]index\.html$/.test(x))) {
  const rel = path.relative(TREE, f), t = fs.readFileSync(f, 'utf8');
  if (looksMinified(t)) { report.manuals.push({ manual: rel, status: 'already minified', bytes: Buffer.byteLength(t), comments: comments(t) }); continue; }
  if (CHECK) { report.manuals.push({ manual: rel, status: 'NOT minified', bytes: Buffer.byteLength(t), comments: comments(t) }); report.problems.push(`${rel}: not minified`); continue; }
  const m = await minify(t, MOPTS);
  const s0 = scriptCount(t), s1 = scriptCount(m);
  if (s0 !== s1) { report.problems.push(`${rel}: ${s0} scripts before, ${s1} after`); continue; }
  const lost = [...ids(t)].filter((x) => !ids(m).has(x));
  if (lost.length) { report.problems.push(`${rel}: ids lost: ${lost.slice(0, 5).join(', ')}`); continue; }
  if (htmlLang(t) !== htmlLang(m)) { report.problems.push(`${rel}: <html lang> changed`); continue; }
  if (KEEP) { const k = path.join(KEEP, rel); fs.mkdirSync(path.dirname(k), { recursive: true }); fs.writeFileSync(k, t); }
  const tmp = f + '.tmp-' + process.pid; fs.writeFileSync(tmp, m); fs.renameSync(tmp, f);
  report.manuals.push({ manual: rel, status: 'minified', bytes: [Buffer.byteLength(t), Buffer.byteLength(m)], scripts: s1, comments: { before: comments(t), after: comments(m) } });
}
console.log(JSON.stringify(report, null, 1));
if (report.problems.length) process.exit(1);

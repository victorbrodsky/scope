// 93.40 (owner decision D11): the manuals the site and the public repository serve are minified with the calculator's options and
// carry no development comment (scripts/minify_docs.mjs). No browser; the minifier runs through npx (html-minifier-terser 7.2.0).
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { minifyHtml, minifyFile, minifyDocs, manualsOf, docProblems, isMinified } from '../scripts/minify_docs.mjs';

const tmps = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-minify-test-')); tmps.push(d); return d; };
after(() => { for (const d of tmps) fs.rmSync(d, { recursive: true, force: true }); });

// a manual in miniature: a license header, development notes in HTML, CSS and JavaScript comments, a /*! notice, JSON-LD, a file://
// responder in the head (as #774's), links and ids; padded with readable lines as a hand-written page has them
const MANUAL = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- S.C.O.P.E. manual. SPDX-License-Identifier: CC-BY-SA-4.0 -->
<script>/* scope-fix:file-manual-probe (#774): answers a calculator opened as a file */
(function () {
  var m = /^#scope-lang-probe=([A-Za-z0-9]{8,40})$/.exec(location.hash || '');
  if (!m) return; // nothing to answer
  try { window.parent.postMessage({ scopeLangProbe: m[1], kind: 'manual' }, '*'); } catch (e) { /* no parent */ }
})();
</script>
<!-- #690: the share card of the manual -->
<link rel="canonical" href="https://samplesize.org/scope/manual/">
<style>
/*! Font: Example Sans, SIL Open Font License 1.1 */
/* the masthead (#123) */
.mast { color: #1C1B17; }
</style>
<script type="application/ld+json">
{ "@context": "https://schema.org", "@type": "TechArticle", "name": "S.C.O.P.E. User Manual" }
</script>
</head>
<body>
<!-- scope-fix:manual-toc: the links of sections 4, 7 and 9 -->
<h2 id="intro">Introduction</h2>
<p>See the <a href="../">calculator</a> and the <a href="../scope-release-notes.json">release notes</a>.</p>
<pre>keep
   this   spacing</pre>
` + Array.from({ length: 40 }, (_, i) => `<p id="p${i}">Line ${i} of the manual.</p>\n`).join('') + `<script>
/* Reveal the release-notes sentence only when the file answers (#754) */
fetch('../scope-release-notes.json').then(function (r) { if (r.ok) document.getElementById('intro').dataset.rn = '1'; }).catch(function () { /* stay hidden */ });
</script>
</body>
</html>
`;

describe('minify_docs: the manuals served minified, without development comments', () => {
  it('keeps the license header, /*! notices, JSON-LD, ids, addresses and <pre>; removes every other comment', () => {
    const out = minifyHtml(MANUAL);
    assert.deepEqual(docProblems(MANUAL, out), []);
    // REUSE-IgnoreStart
    assert.match(out, /<!-- S\.C\.O\.P\.E\. manual\. SPDX-License-Identifier: CC-BY-SA-4\.0 -->/);
    // REUSE-IgnoreEnd
    assert.match(out, /\/\*! Font: Example Sans, SIL Open Font License 1\.1 \*\//);
    assert.doesNotMatch(out, /#690|#774|#754|#123|scope-fix|nothing to answer|no parent|stay hidden/);
    assert.match(out, /<pre>keep\n {3}this {3}spacing<\/pre>/);
    assert.equal(JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(out)[1]).name, 'S.C.O.P.E. User Manual');
    assert.ok(out.length < MANUAL.length);
    assert.ok(isMinified(out) && !isMinified(MANUAL));
  });

  it('finds the comments, ids and addresses a broken minification would lose', () => {
    const out = minifyHtml(MANUAL);
    assert.match(docProblems(MANUAL, out.replace('id="intro"', 'id="x"')).join(' '), /element ids differ/);
    assert.match(docProblems(MANUAL, out.replace('href="../"', 'href="../x/"')).join(' '), /addresses differ/);
    assert.match(docProblems(MANUAL, out.replace('<body>', '<body><!-- #999 note -->')).join(' '), /1 HTML comment\(s\) left/);
    assert.match(docProblems(MANUAL, out.replace('fetch(', 'fetch((')).join(' '), /does not compile/);
    assert.match(docProblems(MANUAL, out.replace('"@type"', '@type')).join(' '), /not valid JSON/);
  });

  it('minifies the manual and every language manual of a staged folder, in place; a second run leaves them as they are', () => {
    const d = tmp();
    for (const rel of ['manual/index.html', 'es/manual/index.html', 'ja/manual/index.html']) { fs.mkdirSync(path.join(d, path.dirname(rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), MANUAL.replace('lang="en"', `lang="${rel.split('/')[0] === 'manual' ? 'en' : rel.split('/')[0]}"`)); }
    fs.mkdirSync(path.join(d, 'tour')); fs.writeFileSync(path.join(d, 'tour', 'index.html'), MANUAL);   // not a manual: left as it is
    assert.deepEqual(manualsOf(d).map((f) => path.relative(d, f)).sort(), ['es/manual/index.html', 'ja/manual/index.html', 'manual/index.html']);
    const lines = [];
    const r = minifyDocs({ dir: d, log: (m) => lines.push(m) });
    assert.equal(r.length, 3); assert.ok(r.every((x) => !x.skipped && x.after < x.before));
    assert.match(lines[0], /minify_docs: .*manual\/index\.html \d+ -> \d+ bytes/);
    const once = fs.readFileSync(path.join(d, 'es', 'manual', 'index.html'), 'utf8');
    assert.match(once, /^<!DOCTYPE html><html lang="es">/);
    assert.equal(fs.readFileSync(path.join(d, 'tour', 'index.html'), 'utf8'), MANUAL);
    const r2 = minifyDocs({ dir: d });
    assert.ok(r2.every((x) => x.skipped)); assert.equal(fs.readFileSync(path.join(d, 'es', 'manual', 'index.html'), 'utf8'), once);
  });

  it('writes nothing for a document with a problem, and --check writes nothing', () => {
    const d = tmp(), f = path.join(d, 'm.html');
    fs.writeFileSync(f, MANUAL);
    const c = minifyFile(f, { check: true });
    assert.deepEqual(c.problems, []); assert.equal(fs.readFileSync(f, 'utf8'), MANUAL);
    const bad = MANUAL.replace("fetch('../scope-release-notes.json')", "fetch('../scope-release-notes.json'");   // a script that does not compile
    fs.writeFileSync(f, bad);
    assert.deepEqual(minifyDocs({ dir: d }), []);   // m.html is not a manual: nothing is found
    fs.mkdirSync(path.join(d, 'manual')); fs.writeFileSync(path.join(d, 'manual', 'index.html'), bad);
    assert.throws(() => minifyDocs({ dir: d }), /a manual cannot be minified|failed/);
    assert.equal(fs.readFileSync(path.join(d, 'manual', 'index.html'), 'utf8'), bad);
  });

  it('the command line minifies a file in place (also through a symbolic link to the script) and --check writes nothing', () => {
    const d = tmp(), f = path.join(d, 'index.html'), link = path.join(d, 'minify_docs.mjs');
    fs.writeFileSync(f, MANUAL);
    fs.symlinkSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'minify_docs.mjs'), link);
    const c = spawnSync(process.execPath, [link, f, '--check'], { encoding: 'utf8' });
    assert.equal(c.status, 0, c.stderr); assert.match(c.stdout, /--check: not written/); assert.equal(fs.readFileSync(f, 'utf8'), MANUAL);
    const r = spawnSync(process.execPath, [link, f], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /index\.html: \d+ -> \d+ bytes/); assert.ok(isMinified(fs.readFileSync(f, 'utf8')));
    const again = spawnSync(process.execPath, [link, f], { encoding: 'utf8' });
    assert.match(again.stdout, /minified already, left as it is/);
  });
});

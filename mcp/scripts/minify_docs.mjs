#!/usr/bin/env node
// The manuals as the site, the public repository and the archive serve them (93.40, owner decision D11): minified with the calculator's
// own options and without development comments. The repository keeps its readable manual/index.html (the source); a served copy is
// made from it at staging (scripts/prepare_static.mjs: manual/index.html and every <code>/manual/index.html of the languages) and at the
// public export (make_public_repo.py build).
//   node scripts/minify_docs.mjs <file.html> [...] [--out <file>] [--check]     (in place; --out with one file; --check writes nothing)
// The tool and options are those of the calculator's build (PROJECT_CONTEXT.md 2.1): html-minifier-terser 7.2.0 with
// --collapse-whitespace --remove-comments --minify-js true --minify-css true, run through npx (no dependency of the server). One option
// differs, on purpose: the HTML comments kept are only a license header (SPDX-License-Identifier) and <!--! ... --> notices; the
// minifier's default would also keep every comment that starts with "#" (server-side includes), which in the manual are development
// notes ("<!-- #690: ..."). In scripts and styles the minifiers keep /*! ... */ notices (a license, a font's copyright) as they do in
// the calculator.
// Each result is checked before it is written: every inline script compiles, the JSON-LD parses, the element ids and the link and
// source addresses are those of the input, and no comment is left but the kept ones. A file that is minified already (fewer than 30
// line breaks between tags: the public tree's manual, staged again by prepare_static) is left as it is, since terser's second pass
// shortens a script further and the site would then serve other bytes than the public repository.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const MINIFIER = 'html-minifier-terser@7.2.0';
export const OPTIONS = ['--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true',
  '--ignore-custom-comments', '["SPDX-License-Identifier","^!"]'];
const KEPT_HTML_COMMENT = /SPDX-License-Identifier|^!/;

/** The minified text of an HTML document (throws when the minifier fails). */
export function minifyHtml(text) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-minify-')), a = path.join(d, 'in.html'), b = path.join(d, 'out.html');
  try {
    fs.writeFileSync(a, text);
    const r = spawnSync('npx', ['--yes', MINIFIER, a, '--output', b, ...OPTIONS], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0 || !fs.existsSync(b)) throw new Error(`${MINIFIER} failed: ${(r.stderr || r.stdout || '').slice(-800)}`);
    return fs.readFileSync(b, 'utf8');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
}

const ids = (t) => [...t.matchAll(/\sid=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/g)].map((m) => m[1] ?? m[2] ?? m[3]).sort();
const addrs = (t) => [...t.matchAll(/\s(?:href|src)=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/g)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/&amp;/g, '&')).sort();
const scripts = (t) => [...t.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map((m) => ({ type: (/\stype=["']?([^"'\s>]+)/i.exec(m[1]) || [])[1] || '', body: m[2] }));
const htmlComments = (t) => [...t.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<style\b[\s\S]*?<\/style>/gi, '').matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1]);

/** What is wrong with a minified document `after` made from `before` ([] when it is sound). */
export function docProblems(before, after) {
  const p = [];
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (!same(ids(before), ids(after))) p.push('the element ids differ from the readable manual');
  if (!same(addrs(before), addrs(after))) p.push('the link and source addresses differ from the readable manual');
  for (const [i, s] of scripts(after).entries()) {
    if (/^(application|text)\/(ld\+)?json$/i.test(s.type)) { try { JSON.parse(s.body); } catch (e) { p.push(`script ${i + 1} (${s.type}) is not valid JSON: ${e.message}`); } }
    else if (!s.type || /^(text|application)\/(java|ecma)script$|^module$/i.test(s.type)) {
      try { new vm.Script(s.body, { filename: `script-${i + 1}` }); } catch (e) { if (s.type !== 'module') p.push(`script ${i + 1} does not compile: ${e.message}`); }
    }
  }
  const left = htmlComments(after).filter((c) => !KEPT_HTML_COMMENT.test(c.trim()));
  if (left.length) p.push(`${left.length} HTML comment(s) left: ${left.slice(0, 3).map((c) => JSON.stringify(c.slice(0, 60))).join(', ')}`);
  for (const s of scripts(after)) for (const m of s.body.matchAll(/\/\*(?!!)[\s\S]*?\*\//g)) {
    if (!/["'`]/.test(s.body.slice(Math.max(0, m.index - 1), m.index))) { p.push('a script comment is left: ' + JSON.stringify(m[0].slice(0, 60))); break; }
  }
  return p;
}

/** Whether a document is minified already (fewer than 30 line breaks between tags; a readable manual has hundreds). */
export const isMinified = (text) => (String(text).match(/>[ \t]*\r?\n\s*</g) || []).length < 30;

/** Minifies one file (in place, or to `out`); returns { file, before, after, problems, skipped }. Writes nothing when a problem is found
 *  or with check; a file minified already is left as it is (skipped). */
export function minifyFile(file, { out = null, check = false } = {}) {
  const before = fs.readFileSync(file, 'utf8');
  if (isMinified(before)) { if (out && !check) fs.writeFileSync(out, before); return { file, before: Buffer.byteLength(before), after: Buffer.byteLength(before), problems: [], skipped: true }; }
  const after = minifyHtml(before);
  const problems = docProblems(before, after);
  if (!problems.length && !check) { const to = out || file, tmp = to + '.tmp-' + process.pid; fs.writeFileSync(tmp, after); fs.renameSync(tmp, to); }
  return { file, before: Buffer.byteLength(before), after: Buffer.byteLength(after), problems };
}

/** The manuals of a staged site folder: manual/index.html and <code>/manual/index.html (a language folder of 2 or 3 letters). */
export function manualsOf(dir) {
  const out = [];
  if (fs.existsSync(path.join(dir, 'manual', 'index.html'))) out.push(path.join(dir, 'manual', 'index.html'));
  for (const d of fs.readdirSync(dir)) if (/^[a-z]{2,3}$/.test(d) && fs.existsSync(path.join(dir, d, 'manual', 'index.html'))) out.push(path.join(dir, d, 'manual', 'index.html'));
  return out;
}

/** Minifies every manual of a staged site folder in place; throws with every problem (nothing of a file with a problem is written). */
export function minifyDocs({ dir, log = () => {} }) {
  const done = [], problems = [];
  for (const f of manualsOf(dir)) {
    const r = minifyFile(f);
    const rel = path.relative(dir, f).split(path.sep).join('/');
    if (r.problems.length) problems.push(`${rel}: ${r.problems.join('; ')}`); else done.push({ file: rel, before: r.before, after: r.after, skipped: !!r.skipped });
  }
  if (problems.length) throw new Error('a manual cannot be minified:\n  ' + problems.join('\n  '));
  log(`minify_docs: ${done.length ? done.map((d) => d.skipped ? `${d.file} minified already` : `${d.file} ${d.before} -> ${d.after} bytes`).join(', ') : 'no manual'} (${MINIFIER}, the calculator's options)`);
  return done;
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {   // realpath: /var and /private/var on macOS
  const argv = process.argv.slice(2), check = argv.includes('--check'), oi = argv.indexOf('--out');
  const files = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--out');
  if (!files.length || (oi >= 0 && files.length !== 1)) { process.stderr.write('usage: node minify_docs.mjs <file.html> [...] [--out <file>] [--check]\n'); process.exit(2); }
  let bad = 0;
  for (const f of files) {
    const r = minifyFile(f, { out: oi >= 0 ? argv[oi + 1] : null, check });
    if (r.problems.length) { bad++; process.stderr.write(`minify_docs: ${f}: ${r.problems.join('; ')}\n`); }
    else process.stdout.write(`minify_docs: ${f}: ${r.skipped ? 'minified already, left as it is' : `${r.before} -> ${r.after} bytes`}${check ? ' (--check: not written)' : ''}\n`);
  }
  process.exit(bad ? 1 : 0);
}

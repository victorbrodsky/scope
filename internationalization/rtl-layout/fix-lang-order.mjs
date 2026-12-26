#!/usr/bin/env node
// scope-fix:lang-order (#790, owner 2026-12-21): every language selector lists the languages by their own names (endonyms) in the
// alphabetical order of each name's Latin transliteration, English not pinned first, the same order on every page and in every selector
// (the calculator's Language panel and contents-drawer menu, the manual's menu, the tour's start dialog, which reads the same list);
// the current page keeps its mark. Sources: EU Interinstitutional Style Guide 7.2.1 ("The language versions should appear in the Roman
// alphabetical order of the formal titles in their original written forms", applied explicitly to "the home page and choice of languages
// on a multilingual website"; Latin transliteration for Bulgarian and Greek) and English Wikipedia's former interlanguage order
// ("alphabetic": by the language name converted to Latin script, e.g. 日本語 = Nihongo, Русский = Russkiy, 中文 = Zhongwen).
//
// The order is produced in two places, both changed here:
//   - the pages' language-selector client (calculator and manual, identical code; ScopeLanguages.list(), the panel, the drawer's select,
//     the manual's menu, and through the API the tour's menu): finish() sorts every list it publishes by each entry's "latin" key
//     (from the page's language table, else the manifest's entry), else by code; entry() carries the key;
//   - mcp/scripts/stage_languages.mjs (--stage): the staged manifest keeps each language's "latin" and lists the languages in that order.
// The language table itself (SCOPE_LANGS) and the site manifest (make-site-tree) are written in that order by the pipeline's builders
// (scripts-v2 diff: lib/langs.mjs "latin" and orderLangs()).
//
//   node fix-lang-order.mjs --calculator <in> <out> [--manual <in> <out>] [--stage <in stage_languages.mjs> <out>] [--client <in> <out>] [--minified <index.html>] [--check]
// Counted anchors (each exactly once per file), idempotent (marker scope-fix:lang-order), every inline script compiles (count unchanged),
// the static DOM-keyword count of compute_n_kernel unchanged, a self-test of the sort on the patched code, atomic writes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const MARK = 'scope-fix:lang-order';
const argv = process.argv.slice(2);
const die = (m) => { console.error('fix-lang-order: ' + m); process.exit(1); };
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
const CHECK = has('check');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;
const atomicWrite = (p, s) => { if (/\/\.claude\/worktrees\/v9339\//.test(path.resolve(p))) die('refusing to write under a release worktree: ' + p); fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
function scripts(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const a = m[1]; if (/\ssrc\s*=/i.test(a)) continue;
    const t = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(a) || [])[1] || '';
    if (t && !/^(text|application)\/(java|ecma)script$|^module$/i.test(t)) continue;
    if (m[2].trim()) out.push(m[2]);
  }
  return out;
}
const compileAll = (html, what) => { const sc = scripts(html); sc.forEach((c, i) => { try { new vm.Script(c); } catch (e) { die(`${what}: inline script ${i + 1} does not compile: ${e.message}`); } }); return sc.length; };
const kernelDom = (t) => { const i = t.indexOf('function compute_n_kernel'), j = t.indexOf('\n};', i); if (i < 0 || j < 0) return null; const k = t.slice(i, j); return ['getElementById', 'querySelector', '.innerHTML', '.textContent', 'document.title'].map((w) => k.split(w).length - 1).join('/'); };

// the selector client (identical in the calculator, the manual and i18n-lang-selector/lang-selector-client.mjs)
const CLIENT = [
  ['entry(): the sort key travels with each entry',
    "dir: (t.dir || x.dir) === 'rtl' ? 'rtl' : 'ltr' };\n  }",
    "dir: (t.dir || x.dir) === 'rtl' ? 'rtl' : 'ltr', latin: String(t.latin || x.latin || '').toLowerCase() };\n  }"],
  ['finish(): every published list in the one order',
    "  function finish(list, keep) {\n    state.ended = Date.now();",
    "  // scope-fix:lang-order (#790): every selector lists the languages by their own names in the alphabetical order of each name's Latin\n" +
    "  // transliteration (the key \"latin\" of the page's language table, else of the manifest; else the code), English not first, the same\n" +
    "  // order on every page and in every selector; the current page keeps its mark\n" +
    "  function ordered(list) { return list.slice().sort(function (a, b) { var x = String(a.latin || a.code), y = String(b.latin || b.code); return x < y ? -1 : x > y ? 1 : 0; }); }\n" +
    "  function finish(list, keep) {\n    list = ordered(list);\n    state.ended = Date.now();"],
];
const STAGE = [
  ['the staged manifest keeps each language\'s sort key',
    "    staged.push({ code, name: String(x.name || '').trim(), ...(x.englishName ? { englishName: String(x.englishName) } : {}), htmlLang: x.htmlLang,",
    "    staged.push({ code, name: String(x.name || '').trim(), ...(x.englishName ? { englishName: String(x.englishName) } : {}), ...(typeof x.latin === 'string' && x.latin ? { latin: x.latin } : {}), htmlLang: x.htmlLang,"],
  ['the staged manifest in that order',
    "  fs.writeFileSync(path.join(out, LANGUAGES_FILE), JSON.stringify({ schema: 1, scopeVersion: en.scopeVersion, languages: staged }, null, 2) + '\\n');",
    "  // scope-fix:lang-order (#790): the languages in the order every selector shows them (the Latin transliteration of each name, else the code)\n" +
    "  staged.sort((a, b) => { const x = String(a.latin || a.code), y = String(b.latin || b.code); return x < y ? -1 : x > y ? 1 : 0; });\n" +
    "  fs.writeFileSync(path.join(out, LANGUAGES_FILE), JSON.stringify({ schema: 1, scopeVersion: en.scopeVersion, languages: staged }, null, 2) + '\\n');"],
];
function apply(src, edits, what) {
  let t = src;
  for (const [d, a, b] of edits) { const n = count(t, a); if (n !== 1) die(`${what}: anchor "${d}" found ${n} times, expected 1`); t = t.replace(a, () => b); }
  return t;
}
// the sort as the patched client runs it, on a table in the old order: the result must be the owner's order
function selfTest(t, what) {
  const i = t.indexOf('function ordered(list) {'), j = t.indexOf('\n', i);
  const ordered = new Function(t.slice(i, j) + '\nreturn ordered;')();
  const rows = [['en', 'english'], ['es', 'espanol'], ['it', 'italiano'], ['fr', 'francais'], ['ja', 'nihongo'], ['de', 'deutsch'], ['he', 'ivrit'], ['zh', 'zhongwen'], ['ru', 'russkiy'], ['uk', 'ukrainska']].map(([code, latin]) => ({ code, latin }));
  const got = ordered(rows).map((x) => x.code).join(',');
  if (got !== 'de,en,es,fr,it,he,ja,ru,uk,zh') die(`${what}: the self-test order is ${got}`);
  const fb = ordered([{ code: 'it' }, { code: 'en' }, { code: 'de' }]).map((x) => x.code).join(',');
  if (fb !== 'de,en,it') die(`${what}: the fallback order (no key) is ${fb}`);
  return got;
}
const report = [];
for (const kind of ['calculator', 'manual']) {
  const v = vals(kind, 2); if (!v) continue;
  const src = fs.readFileSync(v[0], 'utf8'), rep = { kind, input_sha256: sha(src) };
  if (src.includes(MARK)) { selfTest(src, kind); rep.result = 'already applied'; if (!CHECK && v[1] !== v[0]) atomicWrite(v[1], src); report.push(rep); continue; }
  const t = apply(src, CLIENT, kind);
  const s0 = compileAll(src, kind + ' input'), s1 = compileAll(t, kind + ' output'); if (s0 !== s1) die(`${kind}: script count ${s0} -> ${s1}`);
  if (kind === 'calculator') { const k0 = kernelDom(src), k1 = kernelDom(t); if (k0 !== k1) die(`kernel DOM count ${k0} -> ${k1}`); rep.kernelDom = k1; }
  rep.selfTest = selfTest(t, kind); rep.output_sha256 = sha(t);
  if (!CHECK) {
    atomicWrite(v[1], t); rep.written = v[1];
    const mz = kind === 'calculator' && vals('minified', 1);
    if (mz) {
      const x = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', v[1], '--output', mz[0] + '.tmp', '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
      if (x.status !== 0) die('minify failed');
      compileAll(fs.readFileSync(mz[0] + '.tmp', 'utf8'), 'minified'); fs.renameSync(mz[0] + '.tmp', mz[0]); rep.minified = mz[0];
    }
  }
  report.push(rep);
}
const cv = vals('client', 2);   // the pipeline's i18n-lang-selector/lang-selector-client.mjs (the code patch-lang-selector.mjs writes)
if (cv) {
  const src = fs.readFileSync(cv[0], 'utf8'), rep = { kind: 'lang-selector-client.mjs', input_sha256: sha(src) };
  if (src.includes(MARK)) rep.result = 'already applied';
  else { const t = apply(src, CLIENT, 'client'); selfTest(t, 'client'); const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: t, encoding: 'utf8' }); if (r.status !== 0) die('client: does not compile: ' + r.stderr); rep.output_sha256 = sha(t); if (!CHECK) { atomicWrite(cv[1], t); rep.written = cv[1]; } }
  report.push(rep);
}
const sv = vals('stage', 2);
if (sv) {
  const src = fs.readFileSync(sv[0], 'utf8'), rep = { kind: 'stage_languages', input_sha256: sha(src) };
  if (src.includes(MARK)) rep.result = 'already applied';
  else {
    const t = apply(src, STAGE, 'stage_languages');
    const r = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: t, encoding: 'utf8' });
    if (r.status !== 0) die('stage_languages: does not compile: ' + r.stderr);
    rep.output_sha256 = sha(t); if (!CHECK) { atomicWrite(sv[1], t); rep.written = sv[1]; }
  }
  report.push(rep);
}
if (!report.length) die('usage: see the header');
console.log(JSON.stringify(report, null, 1));

#!/usr/bin/env node
// patch-mcp-languages.mjs (#748): lets an AI assistant show SCOPE in the person's language. It patches a copy of the MCP server
// (mcp/) and, when given, of the assistant integrations (integrations/):
//
//   node patch-mcp-languages.mjs <mcpDir> [<integrationsDir>] [--dry-run]
//
// What it changes (README.md beside this script explains why):
//   mcp/src/languages.mjs            new: the languages the site publishes (its languages.json), the `language` argument, the links
//   mcp/scripts/stage_languages.mjs  new: stages and checks the language builds, writes languages.json
//   mcp/test/languages.test.mjs      new: the regression test (unit, staging, end to end)
//   mcp/src/tools.mjs                every tool takes `language`; the addresses of its result are on that language's page
//   mcp/src/server.mjs               one paragraph of the instructions when there are languages
//   mcp/src/view.html                the view speaks the language's reviewed strings and tells the model the page's language
//   mcp/scripts/prepare_static.mjs   --languages <folder> (or SCOPE_LANGUAGES_DIR) stages the languages
//   mcp/scripts/site_refs.mjs        hreflang links are staged (live: HEAD) and reciprocal
//   mcp/README.md, mcp/docs/CONTRACT.md   the documentation
//   integrations/skills/scope-sample-size-planning/ (and its three package copies)  SKILL.md and references/tools.md: the language
//   integrations/gemini-extension/GEMINI.md, integrations/README.md                one rule and one sentence
// The edits are exact text anchors (files/edits.spec) and the new files are files/** beside this script. The script refuses to write
// anything when an anchor is found a number of times other than expected (in either the original or the patched form), when a new
// file exists with other content, when the skill copies would differ, or when a patched script fails to parse. Every file is written
// atomically (a temporary file in the same folder, then a rename). A second run finds every edit applied, changes nothing and says so.
// Without a `language` argument every tool result is unchanged; with no languages.json staged, the server is the same as before
// apart from the new optional parameter.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILES = path.join(HERE, 'files');
const SPEC = path.join(FILES, 'edits.spec');
const SKILL = 'scope-sample-size-planning';
const SKILL_COPIES = ['skills', 'claude-plugin/skills', 'chatgpt-plugin/skills', 'gemini-extension/skills'].map((d) => `${d}/${SKILL}`);
const NEW_FILES = ['src/languages.mjs', 'scripts/stage_languages.mjs', 'test/languages.test.mjs'];   // under mcp/, from files/
const U0027 = '@U0027@';   // in edits.spec: the six characters ' of a JavaScript string (an editor may turn the escape into a quote)

const argv = process.argv.slice(2);
const dry = argv.includes('--dry-run');
const [mcpArg, intArg] = argv.filter((a) => !a.startsWith('--'));
if (!mcpArg) { process.stderr.write('usage: node patch-mcp-languages.mjs <mcpDir> [<integrationsDir>] [--dry-run]\n'); process.exit(2); }
const mcpDir = path.resolve(mcpArg), intDir = intArg ? path.resolve(intArg) : null;
const fail = (msg) => { process.stderr.write('patch-mcp-languages: REFUSED, nothing was written.\n' + msg + '\n'); process.exit(1); };

if (!fs.existsSync(path.join(mcpDir, 'src', 'tools.mjs')) || !fs.existsSync(path.join(mcpDir, 'scripts', 'prepare_static.mjs'))) fail(`${mcpDir} is not the MCP server folder (no src/tools.mjs or scripts/prepare_static.mjs)`);
if (intDir && !fs.existsSync(path.join(intDir, 'skills', SKILL, 'SKILL.md'))) fail(`${intDir} is not the integrations folder (no skills/${SKILL}/SKILL.md)`);
if (!fs.existsSync(SPEC)) fail(`the edit list ${SPEC} is missing (keep the files/ folder beside this script)`);

// ---- the edit list ---------------------------------------------------------------------------------------------------------------
function parseSpec(text) {
  const lines = text.split('\n'), edits = [];
  let cur = null, part = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const head = /^=== EDIT (mcp|integrations|skill):(\S+) count=(\d+)$/.exec(l);
    if (!cur) {
      if (head) { cur = { root: head[1], rel: head[2], count: Number(head[3]), find: [], replace: [], line: i + 1 }; part = null; }
      else if (l.trim() && !l.startsWith('#')) throw new Error(`edits.spec line ${i + 1}: text outside an edit`);
      continue;
    }
    if (l === '--- find') { part = 'find'; continue; }
    if (l === '--- replace') { part = 'replace'; continue; }
    if (l === '=== END') {
      if (!cur.find.length) throw new Error(`edits.spec line ${cur.line}: an edit without a find text`);
      const unesc = (a) => a.join('\n').split(U0027).join('\\u0027');
      edits.push({ ...cur, find: unesc(cur.find), replace: unesc(cur.replace) }); cur = null; continue;
    }
    if (!part) throw new Error(`edits.spec line ${i + 1}: text before --- find`);
    cur[part].push(l);
  }
  if (cur) throw new Error(`edits.spec line ${cur.line}: an edit without === END`);
  return edits;
}

let edits;
try { edits = parseSpec(fs.readFileSync(SPEC, 'utf8')); } catch (e) { fail(e.message); }

const targetsOf = (e) => {
  if (e.root === 'mcp') return [path.join(mcpDir, e.rel)];
  if (!intDir) return [];
  if (e.root === 'integrations') return [path.join(intDir, e.rel)];
  return SKILL_COPIES.map((c) => path.join(intDir, c, e.rel));
};
const count = (hay, needle) => (needle ? hay.split(needle).length - 1 : 0);
const show = (f) => { const r = path.relative(process.cwd(), f); return r && !r.startsWith('..') ? r : f; };

// ---- the state of every edit, on the evolving text of each file -------------------------------------------------------------------
const texts = new Map(), originals = new Map();
const read = (f) => { if (!texts.has(f)) { if (!fs.existsSync(f)) return null; const t = fs.readFileSync(f, 'utf8'); texts.set(f, t); originals.set(f, t); } return texts.get(f); };
const problems = [], report = { applied: 0, pending: 0, skipped: 0 }, changedEdits = [];
for (const e of edits) {
  const targets = targetsOf(e);
  if (!targets.length) { report.skipped++; continue; }
  for (const f of targets) {
    const t = read(f), where = `${show(f)} (edits.spec line ${e.line})`;
    if (t == null) { problems.push(`${where}: the file is missing`); continue; }
    const nFind = count(t, e.find), nRep = count(t, e.replace), inside = count(e.replace, e.find);
    if (nRep === e.count && nFind === e.count * inside) { report.applied++; continue; }          // already applied
    if (nFind === e.count && nRep === 0) {                                                           // to apply
      texts.set(f, t.split(e.find).join(e.replace)); report.pending++; changedEdits.push(where); continue;
    }
    problems.push(`${where}: the anchor is found ${nFind} time(s) and its replacement ${nRep} time(s); expected ${e.count} and 0 (to apply) or ${e.count * inside} and ${e.count} (applied). The file differs from the version this patch was written for (93.39): update edits.spec.`);
  }
}

// ---- the new files -----------------------------------------------------------------------------------------------------------------
const newWrites = [];
for (const rel of NEW_FILES) {
  const src = path.join(FILES, rel), dst = path.join(mcpDir, rel);
  if (!fs.existsSync(src)) { problems.push(`the new file ${src} is missing beside this script`); continue; }
  const want = fs.readFileSync(src, 'utf8');
  if (!fs.existsSync(dst)) { newWrites.push({ dst, text: want }); report.pending++; changedEdits.push(rel + ' (new)'); continue; }
  if (fs.readFileSync(dst, 'utf8') === want) { report.applied++; continue; }
  problems.push(`${dst} exists with other content than files/${rel}: remove it or update files/${rel}`);
}
if (problems.length) fail(problems.map((p) => '  - ' + p).join('\n'));

// ---- checks of the result before anything is written ---------------------------------------------------------------------------------
if (intDir) {   // the skill's copies stay identical (check_integrations.py requires it)
  for (const rel of ['SKILL.md', 'references/tools.md']) {
    const vs = SKILL_COPIES.map((c) => read(path.join(intDir, c, rel)));
    if (vs.some((v) => v !== vs[0])) problems.push(`the copies of the skill's ${rel} would differ (they must stay identical)`);
  }
}
const changed = [...texts.keys()].filter((f) => texts.get(f) !== originals.get(f));
const toCheck = [...changed.map((f) => ({ f, text: texts.get(f) })), ...newWrites.map((n) => ({ f: n.dst, text: n.text }))];
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'patch-748-'));
try {
  for (const { f, text } of toCheck) {
    if (f.endsWith('.mjs')) {
      const p = path.join(tmpDir, crypto.randomUUID() + '.mjs');
      fs.writeFileSync(p, text);
      const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8' });
      if (r.status !== 0) problems.push(`${f} would not parse:\n${(r.stderr || '').replace(p, f)}`);
    } else if (f.endsWith('.html')) {
      for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
        try { new vm.Script(m[1], { filename: f }); } catch (e) { problems.push(`${f}: an inline script would not parse: ${e.message}`); }
      }
    }
  }
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
if (problems.length) fail(problems.map((p) => '  - ' + p).join('\n'));

if (!changed.length && !newWrites.length) {
  process.stdout.write(`patch-mcp-languages: no change. Every edit is already applied (${report.applied} edit applications${report.skipped ? `; ${report.skipped} integrations edits not checked: no integrations folder given` : ''}).\n`);
  process.exit(0);
}
if (dry) {
  process.stdout.write(`patch-mcp-languages: --dry-run, nothing written. Would apply ${report.pending} change(s) (${report.applied} already applied):\n` + changedEdits.map((x) => '  ' + x).join('\n') + '\n');
  process.exit(0);
}

// ---- atomic writes -----------------------------------------------------------------------------------------------------------------
const writeAtomic = (f, text) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = path.join(path.dirname(f), `.${path.basename(f)}.patch-748-${process.pid}.tmp`);
  const mode = fs.existsSync(f) ? fs.statSync(f).mode & 0o777 : 0o644;
  fs.writeFileSync(tmp, text, { mode });
  fs.renameSync(tmp, f);
};
for (const f of changed) writeAtomic(f, texts.get(f));
for (const n of newWrites) writeAtomic(n.dst, n.text);
const rel = show;
process.stdout.write(`patch-mcp-languages: applied ${report.pending} change(s)${report.applied ? ` (${report.applied} were already applied)` : ''}${report.skipped ? `; ${report.skipped} integrations edits skipped (no integrations folder given)` : ''}.\n` +
  [...changed.map((f) => '  changed ' + rel(f)), ...newWrites.map((n) => '  new     ' + rel(n.dst))].join('\n') + '\n');

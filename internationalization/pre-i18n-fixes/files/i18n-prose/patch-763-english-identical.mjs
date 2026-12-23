#!/usr/bin/env node
// #763, the part that keeps English identical (for the 93.39 re-release; the pre-i18n bundle's fix id "i18n-prose"): the §05 methods
// producer as complete messages (Astra's methods/patch-methods.mjs) and the preset intro's planning levels as complete templates (Astra's
// patch-preset-prose.mjs), run unchanged on a throwaway copy of the pipeline and empty translation memories, so only their source edits are
// kept. One adjustment keeps English byte-identical where Astra's row noun changes it: the Hybrid per-arm sentence named "classes" for every
// outcome but multi-label (an ordinal or binned workflow now said "ordinals" or "bins"); it keeps 93.39's word, now through the row-word
// table, so it is still one translatable choice. The §06 messages, the row counts and the §05 feasibility appendix change English wording
// and wait for 93.40 (review-763).
//   node patch-763-english-identical.mjs <in.html> <out.html> [--astra <folder with Astra's assets>] [--scripts <scripts-v2>]
// Refuses on any anchor mismatch (Astra's scripts and the adjustment below count their anchors), on an asset whose SHA-256 differs from the
// reviewed one (patch-sha256.json), and when an inline script no longer compiles. A second run is a no-op (marker scope-fix:i18n-prose).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const argv = process.argv.slice(2);
const pos = argv.filter((x, i) => !x.startsWith('--') && !(argv[i - 1] || '').startsWith('--'));
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const [input, output] = pos;
if (!input || !output) { console.error('usage: patch-763-english-identical.mjs <in.html> <out.html> [--astra <dir>] [--scripts <scripts-v2>]'); process.exit(2); }
// defaults: Astra's assets beside this script (the bundle keeps unchanged copies in files/i18n-prose/), the pipeline two folders up
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ASTRA = path.resolve(opt('astra', HERE));
const SCRIPTS = path.resolve(opt('scripts', path.join(HERE, '..', '..', '..', 'scripts-v2')));
const acorn = await import(pathToFileURL(path.join(SCRIPTS, 'node_modules', 'acorn', 'dist', 'acorn.mjs')).href);
const MARK = 'scope-fix:i18n-prose';
const die = (m) => { console.error('patch-763-english-identical: ' + m); process.exit(1); };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
let src = fs.readFileSync(input, 'utf8');
if (src.includes(MARK)) { fs.writeFileSync(output, src); console.log(JSON.stringify({ output, applied: false, reason: 'already carries ' + MARK })); process.exit(0); }
// the reviewed assets, by hash
const want = JSON.parse(fs.readFileSync(path.join(ASTRA, 'patch-sha256.json'), 'utf8'));
for (const f of ['methods/patch-methods.mjs', 'methods/translations.json', 'patch-preset-prose.mjs']) if (sha(fs.readFileSync(path.join(ASTRA, f))) !== want[f]) die(f + ' differs from the reviewed asset (patch-sha256.json)');
// a throwaway workspace: Astra's scripts beside a scripts-v2 copy (lib only, node_modules linked), empty memories for her four languages
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-763-'));
try {
  fs.mkdirSync(path.join(tmp, 'scripts-v2'), { recursive: true });
  fs.cpSync(path.join(SCRIPTS, 'lib'), path.join(tmp, 'scripts-v2', 'lib'), { recursive: true });
  fs.symlinkSync(path.join(SCRIPTS, 'node_modules'), path.join(tmp, 'scripts-v2', 'node_modules'), 'dir');
  fs.cpSync(path.join(ASTRA, 'methods'), path.join(tmp, 'methods'), { recursive: true });
  fs.copyFileSync(path.join(ASTRA, 'patch-preset-prose.mjs'), path.join(tmp, 'patch-preset-prose.mjs'));
  for (const l of ['es', 'fr', 'it', 'ja']) { fs.mkdirSync(path.join(tmp, 'tm0', l), { recursive: true }); fs.writeFileSync(path.join(tmp, 'tm0', l, l + '.tm.json'), JSON.stringify({ lang: l, units: {} })); }
  const run = (script, args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status !== 0) die(path.basename(script) + ' failed:\n' + (r.stderr || r.stdout).slice(-1500)); };
  fs.writeFileSync(path.join(tmp, 'in.html'), src);
  run(path.join(tmp, 'methods', 'patch-methods.mjs'), [path.join(tmp, 'in.html'), path.join(tmp, 'm.html'), path.join(tmp, 'tm0'), path.join(tmp, 'tm1'), path.join(tmp, 'scripts-v2', 'lib', 'units.mjs')]);
  run(path.join(tmp, 'patch-preset-prose.mjs'), [path.join(tmp, 'm.html'), path.join(tmp, 'p.html'), path.join(tmp, 'tm1'), path.join(tmp, 'tm2'), path.join(tmp, 'scripts-v2')]);
  src = fs.readFileSync(path.join(tmp, 'p.html'), 'utf8');
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
const once = (a, b, what) => { const n = src.split(a).length - 1; if (n !== 1) die(what + ': expected one anchor, found ' + n); src = src.replace(a, () => b); };
// the Hybrid per-arm sentence: 93.39 says "labels" for multi-label and "classes" otherwise
once("const _M9302=_P9301.multiplicity||null, _nn9302=_i18n_rowWords(outcome).plural;",
  "const _M9302=_P9301.multiplicity||null, _nn9302=_i18n_rowWords(outcome==='multi'?'multi':'single').plural;   // scope-fix:i18n-prose: English as 93.39 ('classes' unless multi-label)",
  'Hybrid per-arm row noun');
once('// i18n: complete methods messages and display-only row vocabulary.', '// i18n: complete methods messages and display-only row vocabulary.   /*! scope-fix:i18n-prose (#763, English identical) */', 'marker');
// every inline script compiles; compute_n_kernel's static DOM keywords unchanged
const scripts = [...src.matchAll(/<script(?![^>]*type="(?!text\/javascript|module)[^"]*")[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((c) => c.trim());
for (const c of scripts) { try { acorn.parse(c, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }); } catch (e) { die('an inline script no longer compiles: ' + e.message); } }
const dom = (h) => { const a = h.indexOf('function compute_n_kernel('); const b = h.indexOf('\n};', a); const k = h.slice(a, b); return ['getElementById', 'querySelector', '.innerHTML=', '.textContent=', 'document.title='].map((w) => k.split(w).length - 1).join('/'); };
const before = dom(fs.readFileSync(input, 'utf8')), after = dom(src);
if (before !== after) die('compute_n_kernel static DOM count changed: ' + before + ' -> ' + after);
const t = output + '.tmp-' + process.pid; fs.writeFileSync(t, src); fs.renameSync(t, output);
console.log(JSON.stringify({ output, applied: true, scripts: scripts.length, kernelDom: after }));

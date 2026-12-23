#!/usr/bin/env node
// The pre-internationalization and pre-analytics fixes of S.C.O.P.E. 93.39, in one tested script: every defect the language and analytics
// work found in the released calculator, its manual and its tour, fixed in a working copy of the release, so that 93.39 can be released
// again without a known defect before languages (#748, #751) and analytics (#725) are added. It adds NO internationalization (no language
// selector, no language page, no translation, no build change) and NO analytics. The ticket: work-2026-12-18b/prefix/ticket-draft.md.
//
//   node apply-pre-i18n-fixes.mjs --repo <copy of the 93.39 tree> [--only a,b] [--skip a,b] [--check]
//   node apply-pre-i18n-fixes.mjs --repo <93.39 tree> --out <new folder> [...]          (copies the tree's tracked files, then patches the copy)
//   node apply-pre-i18n-fixes.mjs --calculator <in.html> <out.html> --manual <in.html> <out.html> --tour <tour folder> [--minified <out index.html>]
//        [--tests <test-suite/tests folder>] [...]                                       (any subset of the three; the tour folder is patched in place)
//   node apply-pre-i18n-fixes.mjs --list                                                 (the fixes, their order and what each needs)
//
//   --repo     patches, inside the tree: pathology-ai-sample-size-calculator.html, index.html (minified again from it, html-minifier-terser
//              7.2.0, as CLAUDE.md prescribes), manual/index.html, tour/scope-tour.src.js, tour/scope-tour.js (terser 5.51.2) and
//              tour/scope-tour.json, and the two tests whose locked behaviour a fix changes on purpose (EA192, EA613: the manual's probe on
//              file://) and adds the bundle's regression test (EA664). It refuses a checkout of main or of the release branch (copy it, or
//              make a branch) unless --out is given.
//   --only / --skip   fix ids (see --list); a fix whose prerequisite is neither present in the file nor selected is refused
//   --check    a dry run: every step runs in a temporary folder and nothing is written
// Every fix works by exact, counted anchors (the first mismatch stops the run and nothing is written), is idempotent and leaves the marker
// scope-fix:<id> (markers.mjs); a second run reports every fix as already present. After the edits every inline script of the calculator
// and the manual compiles, the static DOM-keyword count of compute_n_kernel is unchanged, the reused scripts' own checks pass, and the
// outputs are written through temporary files and renames, after every step has succeeded.
// Four fixes reuse the tested script of the language pipeline (readiness, num-hook, tour-loader, manual-toc, tour-notice): the bundle calls
// it, then adds its marker beside the script's own, so the language pipeline's scripts are no-ops on the result.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { FIXES, IDS, byId, marker, carries, parseIds } from './markers.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const I18N = path.resolve(HERE, '..');
const SCRIPT = {
  readiness: path.join(I18N, 'i18n-readiness', 'patch-i18n-readiness.mjs'),
  numHook: path.join(I18N, 'i18n-number-format', 'patch-number-format.mjs'),
  i18nProse: path.join(HERE, 'files', 'i18n-prose', 'patch-763-english-identical.mjs'),
  tourLoader: path.join(I18N, 'tour-audio-toast', 'patch-calculator-tour-loader.mjs'),
  tourNotice: path.join(I18N, 'tour-audio-toast', 'patch-tour-audio-toast.mjs'),
  manualToc: path.join(I18N, 'i18n-readiness', 'patch-manual-readiness.mjs'),
  ciRatio: path.join(HERE, 'files', 'patch-760-ci-ratio.mjs'),
  joiners: path.join(I18N, 'i18n-readiness', 'patch-joiners.mjs')
};
const BASE_SHA = '0ffa4b3cae1dd36fa8268db9804d9779b7ef89e474c1e2f46edc05b84b91ef1b';   // the 93.39 calculator source
const die = (m) => { console.error('apply-pre-i18n-fixes: ' + m); process.exit(1); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const count = (s, a) => s.split(a).length - 1;

// ---------------------------------------------------------------------------------------------------------------------------------------
// arguments
const argv = process.argv.slice(2);
const has = (k) => argv.includes('--' + k);
const vals = (k, n) => { const i = argv.indexOf('--' + k); if (i < 0) return null; const v = argv.slice(i + 1, i + 1 + n); if (v.length !== n || v.some((x) => x.startsWith('--'))) die(`--${k} needs ${n} value(s)`); return v; };
if (has('list')) {
  for (const f of FIXES) console.log(`${f.id.padEnd(15)} ${f.file.padEnd(11)} ${String(f.ticket).padEnd(26)} after: ${f.after.join(', ') || '-'}`);
  process.exit(0);
}
const CHECK = has('check');
let only = null, skip = [];
try { if (has('only')) only = parseIds((vals('only', 1) || [])[0]); if (has('skip')) skip = parseIds((vals('skip', 1) || [])[0]); } catch (e) { die(e.message); }
const selected = IDS.filter((id) => (!only || only.includes(id)) && !skip.includes(id));
const repoArg = has('repo') ? path.resolve(vals('repo', 1)[0]) : null;
const outArg = has('out') ? path.resolve(vals('out', 1)[0]) : null;
let io = { calculator: null, manual: null, tour: null, minified: null, tests: null };
if (repoArg) {
  if (has('calculator') || has('manual') || has('tour')) die('--repo and --calculator/--manual/--tour are exclusive');
  if (!fs.existsSync(path.join(repoArg, 'pathology-ai-sample-size-calculator.html'))) die('--repo: no pathology-ai-sample-size-calculator.html in ' + repoArg);
} else {
  const c = has('calculator') ? vals('calculator', 2) : null, m = has('manual') ? vals('manual', 2) : null, t = has('tour') ? vals('tour', 1) : null;
  if (!c && !m && !t) die('usage: --repo <tree> | --calculator <in> <out> --manual <in> <out> --tour <dir> (see the header); --list for the fixes');
  if (c) io.calculator = { in: path.resolve(c[0]), out: path.resolve(c[1]) };
  if (m) io.manual = { in: path.resolve(m[0]), out: path.resolve(m[1]) };
  if (t) io.tour = { dir: path.resolve(t[0]) };
  if (has('minified')) io.minified = path.resolve(vals('minified', 1)[0]);
  if (has('tests')) io.tests = path.resolve(vals('tests', 1)[0]);
}

// the release worktree and the main checkout are never patched in place
function guardTree(dir) {
  const real = fs.realpathSync(dir);
  if (/\/\.claude\/worktrees\/v9339(\/|$)/.test(real)) die('refusing to patch the read-only 93.39 release worktree in place: copy it (--out <folder>)');
  const g = spawnSync('git', ['-C', real, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' });
  const top = spawnSync('git', ['-C', real, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (g.status === 0 && top.status === 0 && fs.realpathSync(top.stdout.trim()) === real && /^(main|v93\.39|v93\.36-publication)$/.test(g.stdout.trim()))
    die(`refusing to patch a checkout of ${g.stdout.trim()} in place: make a branch for the re-release, or pass --out <folder>`);
}
if (repoArg) {
  let tree = repoArg;
  if (outArg) {
    if (fs.existsSync(outArg) && fs.readdirSync(outArg).length) die('--out exists and is not empty: ' + outArg);
    if (!CHECK) copyTree(repoArg, outArg);
    tree = CHECK ? repoArg : outArg;
  } else if (!CHECK) guardTree(repoArg);
  io = { calculator: { in: path.join(tree, 'pathology-ai-sample-size-calculator.html'), out: path.join(tree, 'pathology-ai-sample-size-calculator.html') },
    manual: fs.existsSync(path.join(tree, 'manual', 'index.html')) ? { in: path.join(tree, 'manual', 'index.html'), out: path.join(tree, 'manual', 'index.html') } : null,
    tour: fs.existsSync(path.join(tree, 'tour', 'scope-tour.src.js')) ? { dir: path.join(tree, 'tour') } : null,
    minified: path.join(tree, 'index.html'), tests: fs.existsSync(path.join(tree, 'test-suite', 'tests')) ? path.join(tree, 'test-suite', 'tests') : null };
}
for (const p of [io.calculator && io.calculator.out, io.manual && io.manual.out, io.tour && io.tour.dir].filter(Boolean)) {
  if (/\/\.claude\/worktrees\/v9339\//.test(p) && !CHECK) die('refusing to write into the read-only 93.39 release worktree: ' + p);
}
// a copy of a tree: its tracked files when it is a git checkout (as the site's staging does), else everything but .git and node_modules
function copyTree(from, to) {
  const ls = spawnSync('git', ['-C', from, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  fs.mkdirSync(to, { recursive: true });
  if (ls.status === 0 && ls.stdout) {
    for (const f of ls.stdout.split('\0').filter(Boolean)) { const s = path.join(from, f); if (!fs.existsSync(s)) continue; fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(s, path.join(to, f)); }
  } else fs.cpSync(from, to, { recursive: true, filter: (s) => !/\/(\.git|node_modules)(\/|$)/.test(s) });
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// helpers
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pre-i18n-fixes-'));
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) {} });
let tmpN = 0;
const tmpFile = (name, text) => { const p = path.join(TMP, (++tmpN) + '-' + name); if (text != null) fs.writeFileSync(p, text); return p; };
function runNode(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) die(`${path.basename(script)} ${args.filter((a) => a.startsWith('--')).join(' ')} failed (exit ${r.status}):\n${(r.stderr || '') + (r.stdout || '')}`);
  return (r.stdout || '').trim();
}
// an edit with an exact anchor that must occur exactly `n` times
function edit(s, what, anchor, to, n = 1) {
  const k = count(s, anchor);
  if (k !== n) die(`${what}: the anchor occurs ${k} times (expected ${n}): ${JSON.stringify(anchor.slice(0, 140))}`);
  return s.split(anchor).join(to);
}
function kernelDomCount(html) {   // the five DOM keywords the purity contract counts, inside compute_n_kernel (comments included, as synchk)
  const at = html.indexOf('function compute_n_kernel('); if (at < 0) die('compute_n_kernel not found');
  const end = html.indexOf('\n};', at); const body = html.slice(at, end);
  return ['getElementById', 'querySelector', '.innerHTML=', '.innerHTML =', '.textContent=', '.textContent =', 'document.title='].map((k) => body.split(k).length - 1).join('/');
}
function compileScripts(html, what) {   // every classic inline script compiles (nothing runs)
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi; let m, n = 0;
  while ((m = re.exec(html))) {
    const a = m[1] || '';
    if (/\bsrc=/.test(a) || (/type="/i.test(a) && !/type="(text|application)\/javascript"/i.test(a))) continue;
    if (!m[2].trim()) continue;
    try { new vm.Script(m[2]); n++; } catch (e) { die(`${what}: an inline script does not compile after the fixes: ${e.message}`); }
  }
  return n;
}
const read = (p) => fs.readFileSync(p, 'utf8');
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------------------
// the fixes of the calculator, in order (each receives the text and returns it changed)
const CALC = {
  // #752: whole phrases, count plurals and glossary-label marks (English identical); the tested script, then the marker beside its own
  readiness(s) {
    const any = sha(s) !== BASE_SHA ? ['--any-base'] : [];
    const out = tmpFile('readiness.html');
    runNode(SCRIPT.readiness, [tmpFile('readiness-in.html', s), out, ...any]);
    let t = read(out);
    t = edit(t, 'readiness marker', '/* #748 i18n readiness applied */', '/* #748 i18n readiness applied */ /*! scope-fix:readiness (#752) */');
    return t;
  },
  // #753, the English part: the number-format hook, inert on the English page (fr and it switch it on at build time)
  'num-hook'(s) {
    const out = tmpFile('num.html');
    runNode(SCRIPT.numHook, [tmpFile('num-in.html', s), out]);
    let t = read(out);
    t = edit(t, 'num-hook marker', '/* i18n number format applied */', '/* i18n number format applied */ /*! scope-fix:num-hook (#753, the English part) */');
    return t;
  },
  // #763, the English-identical part: the §05 methods producer as complete messages and the preset intro's planning levels as complete
  // templates (Astra's reviewed scripts, run unchanged on a throwaway copy; files/i18n-prose/); English stays byte-identical
  'i18n-prose'(s) {
    const out = tmpFile('prose.html');
    runNode(SCRIPT.i18nProse, [tmpFile('prose-in.html', s), out]);
    return read(out);
  },
  // a decimal comma typed or pasted in a decimal number field reads as the decimal point; an ambiguous entry is named, never guessed
  'typed-decimal'(s) {
    const block = read(path.join(HERE, 'files', 'typed-decimal.js')).trimEnd() + '\n';
    if (/<\/script/i.test(block) || /input\[type=("?)(number|text)\1\]/.test(block)) die('typed-decimal.js holds a selector or tag the page patches count');
    let t = edit(s, 'typed-decimal: ambiguity on pages whose fields the browser reads',
      "function _scopeNumAmbiguous(id, text, min, max) {\n  if (_SCOPE_NF.mode === 'en' || _SCOPE_NF.input !== 'parser') return null;\n",
      "function _scopeNumAmbiguous(id, text, min, max) {\n" +
      "  // scope-fix:typed-decimal: where the browser reads the number fields (the English page, a page without the parser) only an entry with a\n" +
      "  // decimal comma can be read two ways (an entry the comma reader held back, or a value from a file): a point is the browser's own\n" +
      "  if ((_SCOPE_NF.mode === 'en' || _SCOPE_NF.input !== 'parser') && String(text == null ? '' : text).indexOf(',') < 0) return null;\n");
    t = edit(t, 'typed-decimal: the entry the field check reads',
      "function _scopeNumEntry(el) {\n  if (!el) return '';\n  var v = el.value;\n",
      "function _scopeNumEntry(el) {\n  if (!el) return '';\n  var v = el.value;\n" +
      "  if (el._scopeTdAmb && el._scopeTdAmb.value === v) return el._scopeTdAmb.raw;   // scope-fix:typed-decimal: the comma entry the page did not guess\n");
    const end = "  api.shownHtml = function (el) { return IH.get.call(el); };   // the markup as shown (the methods' Copy button)\n  return api;\n})();\n";
    t = edit(t, 'typed-decimal: the reader after the number-format runtime', end, end + block);
    return t;
  },
  // the Hybrid mode radio left its text and its "?" open; the browser closed them at </label>: closed there explicitly (same DOM)
  'hybrid-label'(s) {
    let t = edit(s, 'hybrid-label: the label closes its spans',
      'so Q = 0 on every row is the Autonomous design and Q = 1 the Assistive one; the cohort is the largest arm requirement, with every workflow claim at α / K_active by default.</small></span></label>',
      'so Q = 0 on every row is the Autonomous design and Q = 1 the Assistive one; the cohort is the largest arm requirement, with every workflow claim at α / K_active by default.</span></span></span></label>');
    t = edit(t, 'hybrid-label marker', 'Default = autonomous (preserves 100% of\n         pre-v91.4 calculator behavior). -->',
      'Default = autonomous (preserves 100% of\n         pre-v91.4 calculator behavior).\n         scope-fix:hybrid-label: the Hybrid option closes its tooltip, its "?" and its text before the end of its label (it ended with a\n         stray closing small tag, and the browser closed the two spans at the end of the label: the same DOM). -->');
    return t;
  },
  // three English text defects (found by the #752 plurals work and left alone there, so that English stayed identical)
  'en-text'(s) {
    let t = edit(s, 'en-text: "balanced across 3 classs"', 'balanced across ${_v9160D_K} classs)', 'balanced across ${_v9160D_K} classes)');
    t = edit(t, 'en-text: "1 study-design selection ... are"', "'{0} study-design selection not applicable to this combination are also encoded for exact restore'",
      "'{0} study-design selection not applicable to this combination is also encoded for exact restore'");
    t = edit(t, 'en-text: "0 endpoint check" (Cumulative FAR card)', "_i18n_pl(_mTot, !(_mTot > 1), [_mTot], '{0} endpoint check', '{0} endpoint checks')",
      "_i18n_pl(_mTot, _mTot === 1, [_mTot], '{0} endpoint check', '{0} endpoint checks')", 2);
    t = edit(t, 'en-text: "0 endpoint check" (methods)', "_i18n_pl(mT, !(mT>1), [mT], '{0} endpoint check', '{0} endpoint checks')",
      "_i18n_pl(mT, mT === 1, [mT], '{0} endpoint check', '{0} endpoint checks')");
    t = edit(t, 'en-text marker', "        const _v9160D_labelOrClass = _v9160D_isMulti ? 'label' : 'class';\n",
      "        const _v9160D_labelOrClass = _v9160D_isMulti ? 'label' : 'class';   /*! scope-fix:en-text: \"classes\", \"1 ... selection ... is\", \"0 endpoint checks\" */\n");
    return t;
  },
  // (a) the per-label minimum names its glossary entry; (b) an icon pass after the render flush (the labels the flush rebuilt kept none)
  gloss(s) {
    let t = edit(s, 'gloss (a): the alias', "aliases: ['Recommended minimum samples per ordinal level', 'Recommended minimum samples per bin', 'Recommended minimum positives per class', ",
      "aliases: ['Recommended minimum samples per ordinal level', 'Recommended minimum samples per bin', 'Recommended minimum positives per class', 'Recommended minimum positives per label', ");
    t = edit(t, 'gloss (a): the entry names the label', 'per ordinal level, per continuous bin, per class (positives), or per monitoring part',
      'per ordinal level, per continuous bin, per class or per label (positives), or per monitoring part');
    t = edit(t, 'gloss (a): label mark 1', `data-v9339-gloss="\${(outcome === 'multi') ? '' : 'perSubgroupMinTarget'}"`, 'data-v9339-gloss="perSubgroupMinTarget"');
    t = edit(t, 'gloss (a): label mark 2', `data-v9339-gloss="\${_v911nm_isMulti ? '' : 'perSubgroupMinTarget'}"`, 'data-v9339-gloss="perSubgroupMinTarget"');
    t = edit(t, 'gloss (a): label mark 3', `data-v9339-gloss="\${_v9160D_isMulti ? '' : 'perSubgroupMinTarget'}"`, 'data-v9339-gloss="perSubgroupMinTarget"');
    const a = "  try { if (typeof _v9327_natAfterCalc === 'function') _v9327_natAfterCalc(inputs); } catch (_e9327n) { /* defensive */ }   // v93.27 (#467 B)\n";
    t = edit(t, 'gloss (b): an icon pass after the flush', a, a +
      "  // scope-fix:gloss: the glossary icons of the labels that the render flush rebuilt (the minimum-target labels of the ordinal, binned and\n" +
      "  // natural per-class blocks): the kernel's own pass runs before the flush, so those labels lost their \"?\" (idempotent; skipped in draws)\n" +
      "  try { if (typeof attachGlossaryIconsToLabels === 'function') attachGlossaryIconsToLabels(); } catch (_eGl) { /* defensive */ }   /*! scope-fix:gloss */\n");
    // and after the flush of the render tasks scheduled once a calculation has returned (worker replies, the deferred refreshes): the
    // ordinal and binned blocks are written again there, after the pass above
    const d = "        if (typeof _flushShadowToDom === 'function') _flushShadowToDom();\n      } catch (_v9207_drainErr) { /* defensive: never let auto-drain errors propagate */ }\n";
    t = edit(t, 'gloss (b): an icon pass after the auto-drain flush', d,
      "        if (typeof _flushShadowToDom === 'function') _flushShadowToDom();\n" +
      "        // scope-fix:gloss: the labels this flush wrote again get their glossary icon (idempotent; skipped in draws and without a document)\n" +
      "        if (typeof attachGlossaryIconsToLabels === 'function' && typeof document !== 'undefined' && document.querySelectorAll) attachGlossaryIconsToLabels();\n" +
      "      } catch (_v9207_drainErr) { /* defensive: never let auto-drain errors propagate */ }\n");
    return t;
  },
  // #760, the English-source part: the two draw-count ratios of the methods' uncertainty-interval clause as one template each ("8 of 10",
  // English identical), the form the language build's patch-ci-count-fragments.mjs extracts whole; the script leaves scope-fix:ci-ratio
  'ci-ratio'(s) {
    const out = tmpFile('ci-ratio.html');
    runNode(SCRIPT.ciRatio, [tmpFile('ci-ratio-in.html', s), out]);
    return read(out);
  },
  // the English joiners written by code between program values (" and ", " to ", " per ", " in ", " of ", " at ", " with "): whole
  // phrases and a page-language list helper (English identical; the language part, its CONTEXT_TEXTS and TM entries, is 93.40)
  joiners(s) {
    const out = tmpFile('joiners.html');
    runNode(SCRIPT.joiners, [tmpFile('joiners-in.html', s), out]);
    return read(out);
  },
  // #755 Part B: a calculator saved on its own makes no request for a tour folder it does not have (on file://)
  'tour-loader'(s) {
    const out = tmpFile('loader.html');
    runNode(SCRIPT.tourLoader, [tmpFile('loader-in.html', s), out, '--ticket', '755']);
    let t = read(out);
    t = edit(t, 'tour-loader marker', '  function savedTreePage() {\n', '  function savedTreePage() {   /*! scope-fix:tour-loader (#755 Part B) */\n');
    return t;
  }
};
const MAN = {
  // the three open table-of-contents links (sections 4, 7, 9) close before their nested lists
  'manual-toc'(s) {
    const out = tmpFile('manual-toc.html');
    runNode(SCRIPT.manualToc, [tmpFile('manual-in.html', s), out]);
    let t = read(out);
    t = edit(t, 'manual-toc marker', '<nav class="toc" aria-label="Table of contents">',
      '<!-- scope-fix:manual-toc: the links of sections 4, 7 and 9 close before their sub-lists -->\n<nav class="toc" aria-label="Table of contents">');
    return t;
  },
  // the release-notes probe of the manual makes no request on file:// (as the calculator's since #703)
  'manual-rn-file'(s) {
    return edit(s, 'manual-rn-file: no probe on file://', "  if (!sentence || typeof fetch !== 'function') return;\n",
      "  if (!sentence || typeof fetch !== 'function') return;\n" +
      "  if (location.protocol === 'file:' && !window.__SCOPE_PROBE_LOCAL) return;   // scope-fix:manual-rn-file: no engine reads a local file here (as the calculator since #703; tests: window.__SCOPE_PROBE_LOCAL)\n");
  }
};
// the tests whose locked behaviour a fix changes on purpose (applied with --repo or --tests)
const TESTS = {
  'manual-rn-file': [
    ['EA192_v92_86_release_notes_links.js', "    await pm2.addInitScript(() => {\n      window.fetch = (url) =>",
      "    await pm2.addInitScript(() => {\n      window.__SCOPE_PROBE_LOCAL = true;   // scope-fix:manual-rn-file: the manual's probe skips file:// pages unless a test simulates a served copy\n      window.fetch = (url) =>"],
    ['EA613_v93_36_joint_success.js', "          if (stub) await mp.addInitScript(() => { window.fetch = () =>",
      "          if (stub) await mp.addInitScript(() => { window.__SCOPE_PROBE_LOCAL = true; window.fetch = () =>"]
  ]
};

// ---------------------------------------------------------------------------------------------------------------------------------------
// plan: which fixes run, which are already present, and the prerequisites
const files = {};
if (io.calculator) files.calculator = read(io.calculator.in);
if (io.manual) files.manual = read(io.manual.in);
if (io.tour) files.tour = read(path.join(io.tour.dir, 'scope-tour.src.js'));
const report = { applied: [], present: [], skipped: [], notGiven: [] };
const willRun = new Set();
for (const f of FIXES) {
  if (files[f.file] == null) { if (selected.includes(f.id)) report.notGiven.push(f.id); continue; }
  if (carries(f.id, files[f.file])) { report.present.push(f.id); continue; }
  if (!selected.includes(f.id)) { report.skipped.push(f.id); continue; }
  for (const p of f.after) {
    const pf = byId(p);
    if (!(willRun.has(p) || (files[pf.file] != null && carries(p, files[pf.file])))) die(`${f.id} needs ${p} first (applied in this run or present in the file); it is ${selected.includes(p) ? 'not applicable' : 'not selected'}`);
  }
  willRun.add(f.id);
}
// the calculator: in order
const before = {};
if (files.calculator != null) {
  before.calculator = files.calculator;
  const k0 = kernelDomCount(files.calculator);
  let s = files.calculator;
  for (const id of ['readiness', 'num-hook', 'ci-ratio', 'i18n-prose', 'joiners', 'typed-decimal', 'hybrid-label', 'en-text', 'gloss', 'tour-loader']) {
    if (!willRun.has(id)) continue;
    s = CALC[id](s);
    if (!carries(id, s)) die(`${id}: applied, but its marker is missing (internal)`);
    report.applied.push(id);
  }
  if (s !== files.calculator) {
    const k1 = kernelDomCount(s);
    if (k1 !== k0) die(`compute_n_kernel static DOM count changed: ${k0} -> ${k1}`);
    report.calculatorScripts = compileScripts(s, 'calculator');
    report.kernelDomCount = k1;
  }
  files.calculator = s;
}
if (files.manual != null) {
  before.manual = files.manual;
  let s = files.manual;
  for (const id of ['manual-toc', 'manual-rn-file']) { if (!willRun.has(id)) continue; s = MAN[id](s); if (!carries(id, s)) die(`${id}: marker missing (internal)`); report.applied.push(id); }
  if (s !== files.manual) {
    report.manualScripts = compileScripts(s, 'manual');
    const toc = s.slice(s.indexOf('<nav'), s.indexOf('</nav>'));
    if ((toc.match(/<a href="#[^"]*">[^<\n]*\n/g) || []).length) die('manual: a table-of-contents link is still open');
  }
  files.manual = s;
}
// the tour: the tested script on a copy of the three files, then the marker in the source's header (a /*! comment, which the minified
// file keeps), then the same script minifies the marked source (it finds the change there and only re-minifies)
let tourOut = null;
if (files.tour != null && willRun.has('tour-notice')) {
  const td = path.join(TMP, 'tour'); fs.mkdirSync(td);
  for (const f of ['scope-tour.src.js', 'scope-tour.json', 'scope-tour.js']) fs.copyFileSync(path.join(io.tour.dir, f), path.join(td, f));
  const src = path.join(td, 'scope-tour.src.js'), json = path.join(td, 'scope-tour.json'), min = path.join(td, 'scope-tour.js');
  runNode(SCRIPT.tourNotice, [src, src, '--json', json, json, '--ticket', '755']);
  let t = read(src);
  t = edit(t, 'tour-notice marker', ' * scope-tour.js: guided product tour for the S.C.O.P.E. calculator.\n',
    ' * scope-tour.js: guided product tour for the S.C.O.P.E. calculator.\n * scope-fix:tour-notice (#755 Part A): the notice "Audio content is not available." when the narration cannot be played.\n');
  fs.writeFileSync(src, t);
  runNode(SCRIPT.tourNotice, [src, src, '--minify', min]);
  const m = read(min);
  if (!m.includes(marker('tour-notice')) || !carries('tour-notice', t)) die('tour-notice: the marker did not reach the minified engine');
  tourOut = { 'scope-tour.src.js': t, 'scope-tour.json': read(json), 'scope-tour.js': m };
  report.applied.push('tour-notice');
}
// the minified page, from the patched source (CLAUDE.md: html-minifier-terser 7.2.0)
let minified = null;
if (io.minified && files.calculator != null && files.calculator !== before.calculator) {
  const src = tmpFile('source.html', files.calculator), out = path.join(TMP, 'index.html');
  const r = spawnSync('npx', ['--yes', 'html-minifier-terser@7.2.0', src, '--output', out, '--collapse-whitespace', '--remove-comments', '--minify-js', 'true', '--minify-css', 'true'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0 || !fs.existsSync(out)) die('html-minifier-terser failed:\n' + (r.stderr || r.stdout));
  minified = read(out);
  report.minifiedScripts = compileScripts(minified, 'minified page');
  report.minifiedMarkers = report.applied.concat(report.present).filter((id) => byId(id).file === 'calculator' && minified.includes(marker(id)));
}
// the tests that lock a behaviour a fix changes on purpose
const testOut = {};
if (io.tests) for (const id of Object.keys(TESTS)) {
  if (!willRun.has(id) && !report.present.includes(id)) continue;
  for (const [f, a, b] of TESTS[id]) {
    const p = path.join(io.tests, f); if (!fs.existsSync(p)) continue;
    const s = read(p); if (s.includes(b)) continue;
    testOut[p] = edit(s, `test ${f}`, a, b);
  }
}
// the bundle's own regression test (tests/EA664_v93_39_pre_i18n_fixes.js), added beside the suite's tests
const NEW_TEST = 'EA664_v93_39_pre_i18n_fixes.js';
if (io.tests && (report.applied.length || report.present.length)) {
  const t = read(path.join(HERE, 'tests', NEW_TEST)), p = path.join(io.tests, NEW_TEST);
  const other = fs.readdirSync(io.tests).filter((f) => /^EA664_/.test(f) && f !== NEW_TEST);
  if (other.length) die('the suite already has another EA664 test (' + other.join(', ') + '): rename ' + NEW_TEST + ' to the next free number');
  if (!fs.existsSync(p) || read(p) !== t) testOut[p] = t;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// write (only now, after every step has succeeded)
const written = [];
if (!CHECK) {
  if (io.calculator && (files.calculator !== before.calculator || io.calculator.out !== io.calculator.in)) { atomicWrite(io.calculator.out, files.calculator); written.push(io.calculator.out); }
  if (minified != null) { atomicWrite(io.minified, minified); written.push(io.minified); }
  if (io.manual && (files.manual !== before.manual || io.manual.out !== io.manual.in)) { atomicWrite(io.manual.out, files.manual); written.push(io.manual.out); }
  if (tourOut) for (const [f, t] of Object.entries(tourOut)) { atomicWrite(path.join(io.tour.dir, f), t); written.push(path.join(io.tour.dir, f)); }
  for (const [p, t] of Object.entries(testOut)) { atomicWrite(p, t); written.push(p); }
}
const hashes = {}; for (const [k, p] of Object.entries(SCRIPT)) hashes[path.relative(I18N, p)] = fs.existsSync(p) ? sha(read(p)).slice(0, 16) : 'missing';
console.log(JSON.stringify({
  mode: CHECK ? 'check (nothing written)' : 'written',
  applied: report.applied, already_present: report.present, not_selected: report.skipped, no_file_given: report.notGiven,
  calculator: files.calculator != null ? { sha256: sha(files.calculator), kernel_dom_count: report.kernelDomCount || kernelDomCount(files.calculator), inline_scripts_compiled: report.calculatorScripts || null } : null,
  minified: minified != null ? { sha256: sha(minified), inline_scripts_compiled: report.minifiedScripts, markers_kept: report.minifiedMarkers } : null,
  manual: files.manual != null ? { sha256: sha(files.manual), inline_scripts_compiled: report.manualScripts || null } : null,
  tour: tourOut ? { 'scope-tour.src.js': sha(tourOut['scope-tour.src.js']).slice(0, 16), 'scope-tour.js': sha(tourOut['scope-tour.js']).slice(0, 16) } : null,
  tests_updated: Object.keys(testOut).map((p) => path.basename(p)),
  reused_scripts_sha256: hashes, written
}, null, 1));
console.log(`applied: ${report.applied.join(', ') || 'none'}`);
console.log(`already present: ${report.present.join(', ') || 'none'}`);

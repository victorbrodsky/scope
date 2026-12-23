#!/usr/bin/env node
// The guided tour's audio safeguard: a narrated tour whose narration cannot be played goes on silently, on its timed path, and
// says so for 2 seconds with a short notice, "Audio content is not available." (translated in each language's tour file).
//
//   node patch-tour-audio-toast.mjs <in scope-tour.src.js> <out scope-tour.src.js> [options]
//     --json <in scope-tour.json> <out scope-tour.json>   also add the notice's English text to the English tour file (needed: the
//                                                         built-in copy must equal scope-tour.json, EA645, and the language pipeline
//                                                         translates the new field from it)
//     --minify <out scope-tour.js>                        re-minify the patched source with terser 5.51.2 (-c -m --comments '/^!/')
//     --ticket N                                          name the ticket in the code comments ("#N:"); default "Audio notice:"
//     --dry-run                                           check every anchor, write nothing
//   The input may be the 93.39 English engine or the engine with the #748 language changes (patch-tour-engine.mjs), in either order:
//   no anchor of this script overlaps one of that script's. A second run on a patched file is a no-op (exit 0, nothing written), and
//   so is a run on an engine that carries the 93.39 fix bundle's version of this change (marker scope-fix:tour-notice).
//   Every anchor must occur exactly once (refused otherwise, nothing written); the output must parse (node --check); the write is
//   atomic (a temporary file renamed).
//
// What changes in the engine (none of it in the tooltip-positioning code: placeTooltip, buildTooltip and the stop definitions are
// byte-identical, and the script checks it; the built-in English copy gains one interface string, ui.audioUnavailable):
//   1. The notice: a toast inside the tour's shadow DOM, role="status" with aria-live="polite" (created when the tour starts, so a
//      screen reader announces it), never focused, inert to clicks (a click on it neither leaves the tour nor reaches the page). It
//      is centred on the top or the bottom edge of the screen, whichever leaves the tooltip (then the highlighted control) clear,
//      re-checked while it shows; 16 px in Readability mode; no fade under reduced motion; 2 seconds, then it fades.
//   2. When: a narrated tour ("Play the narrated tour") that the person started with the sound on (their own choice: the dialog
//      also turns the sound off when the narration is unreachable). At a stop whose narration cannot be played (no narration at
//      all, a text-only language, a clip missing or undecodable, playback refused), once per tour start; again only if the
//      narration worked at a later stop and then failed again. Nothing for a self-paced tour, a tour started with the sound off,
//      or a narration the person muted.
//   3. No request known to fail: when the first clip fails, the other clips wait for the combined file's verdict and are not
//      requested when it failed too (52 failing requests and console lines became 3 for a missing audio folder); when the first
//      two clips fail, the rest are not requested (no clip folder: the combined file narrates every stop). A missing clip in the
//      middle still loads every other clip, as before. A text-only tour requests no audio, as before.
//   4. A stop without its own clip, while the combined file is not yet in memory, is not played from another stop's clip (the seek
//      past the end of the previous stop's clip ended the stop after about a second, unnarrated): it stays on its timed path, silent,
//      and the notice says so.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const flag = (k) => argv.indexOf('--' + k) >= 0;
const val = (k, n = 1) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv.slice(i + 1, i + 1 + n) : null; };
const positional = []; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--json') { i += 2; continue; } if (a === '--minify' || a === '--ticket') { i += 1; continue; } if (a.startsWith('--')) continue; positional.push(a); }
const [inSrc, outSrc] = positional;
const dry = flag('dry-run');
const jsonArgs = val('json', 2), minOut = (val('minify') || [])[0], ticket = (val('ticket') || [])[0];
if (!inSrc || (!outSrc && !dry) || (jsonArgs && jsonArgs.length !== 2) || (ticket && !/^\d+$/.test(ticket))) {
  console.error('usage: node patch-tour-audio-toast.mjs <in scope-tour.src.js> <out scope-tour.src.js> [--json <in.json> <out.json>] [--minify <out scope-tour.js>] [--ticket N] [--dry-run]');
  process.exit(2);
}
const TAG = ticket ? `#${ticket}` : 'Audio notice';
const NOTICE_EN = 'Audio content is not available.';
const MARK = 'function audioNotice(';
const BASE_FIX = 'scope-fix:tour-notice';   // the 93.39 fix bundle's marker for this change (it runs this script, so MARK is there too)

const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
const count = (s, a) => s.split(a).length - 1;
const fill = (s) => s.split('@TAG@').join(TAG);

// ---------------------------------------------------------------------------------------------------------------------------
// The engine. [what, exact anchor (once), replacement]
const EDITS = [
  ['header: the audio notice',
    " * The tour never changes the calculator's code paths: it uses the page's own controls and its\n",
    " *   @TAG@: when the narration cannot be played (its files missing or undecodable, playback refused, a clip\n" +
    " *          failing later), a narrated tour goes on silently on its timed path and says so for 2 seconds\n" +
    " *          (ui.audioUnavailable, \"" + NOTICE_EN + "\"; once per tour, again only after the narration worked since).\n" +
    " *\n" +
    " * The tour never changes the calculator's code paths: it uses the page's own controls and its\n"],
  ['the built-in English copy: ui.audioUnavailable',
    '  "stepOf": "{n} of {total}"\n },\n',
    '  "stepOf": "{n} of {total}",\n  "audioUnavailable": "' + NOTICE_EN + '"\n },\n'],
  ['3. no clip request known to fail',
    "      this.segFetching = fetchOne(ids[0]).then(first => {\n" +
    "        let chain = Promise.resolve();\n" +
    "        ids.slice(1).forEach(id => { chain = chain.then(() => fetchOne(id)); });   // the rest load in the background\n" +
    "        chain.then(warmCombinedIfNeeded);\n" +
    "        if (first) { self.available = true; return true; }     // first clip loaded -> narration available\n" +
    "        const w = warmCombinedIfNeeded();                      // first clip failed -> the combined file decides\n" +
    "        return (w && w.then) ? w.then(ok => ok === true) : self.preload();\n" +
    "      });\n",
    "      this.segFetching = fetchOne(ids[0]).then(first => {\n" +
    "        const w = first ? null : warmCombinedIfNeeded();      // first clip failed -> the combined file decides\n" +
    "        const verdict = first ? Promise.resolve(true) : ((w && w.then) ? w.then(ok => ok === true) : self.preload());\n" +
    "        // the rest load in the background, one after the other. @TAG@: no request known to fail: after a failed first clip they\n" +
    "        // wait for the combined file's verdict and are not requested when it failed too (no narration at all); they stop when\n" +
    "        // every clip so far, two or more, failed (no clip folder: the combined file narrates every stop)\n" +
    "        const rest = (k, failed) => ((k >= ids.length || (failed >= 2 && failed === k)) ? Promise.resolve()\n" +
    "          : fetchOne(ids[k]).then(ok => rest(k + 1, ok ? failed : failed + 1)));\n" +
    "        verdict.then(ok => (ok ? rest(1, first ? 0 : 1) : null)).then(warmCombinedIfNeeded);\n" +
    "        if (first) { self.available = true; return true; }     // first clip loaded -> narration available\n" +
    "        return verdict;\n" +
    "      });\n"],
  ['4. never another stop\'s clip',
    "      else if (this.blobUrl && a.src !== this.blobUrl) { a.src = this.blobUrl; a.load(); }\n",
    "      else if (this.blobUrl && a.src !== this.blobUrl) { a.src = this.blobUrl; a.load(); }\n" +
    "      // @TAG@: without its own clip and without the combined file in memory, the element may still hold another stop's clip:\n" +
    "      // a seek past its end ended the stop at once, unnarrated. The stop stays on its timed path instead\n" +
    "      else if (!this.blobUrl && Object.keys(this.segBlobs || {}).some(k => this.segBlobs[k] === a.src)) return Promise.resolve(false);\n"],
  ['1. the notice\'s style',
    "@media print{.layer{display:none}}\n`;\n",
    "/* @TAG@: \"Audio content is not available.\", 2 s, centred on the top or bottom edge (placeToast), never over the tooltip */\n" +
    ".toast{position:fixed;z-index:6;left:50%;transform:translateX(-50%);width:max-content;max-width:min(420px,calc(100vw - 32px));padding:9px 16px 10px;border:1px solid var(--border,#D4C9B3);border-top:3px solid var(--accent,#6B1E2A);border-radius:6px;background:var(--surface-2,#FBF8F1);color:var(--ink,#1C1B17);font-size:14px;line-height:1.45;font-weight:600;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.42),0 4px 12px rgba(0,0,0,.22);opacity:0;pointer-events:none;transition:opacity .2s ease}\n" +
    ".toast.at-bottom{bottom:calc(12px + env(safe-area-inset-bottom,0px))}.toast.at-top{top:calc(12px + env(safe-area-inset-top,0px))}\n" +
    ".toast.show{opacity:1;pointer-events:auto}\n" +
    ".rm .toast{font-size:16px}\n" +
    "@media (prefers-reduced-motion: reduce){.toast{transition:none}}\n" +
    "@media print{.layer{display:none}}\n`;\n"],
  ['1. the notice: show, hide, place; 2. when',
    "  /* ---------- start dialog ---------- */\n",
    "  /* ---------- @TAG@: \"Audio content is not available.\" for 2 s, while the narrated tour goes on silently ---------- */\n" +
    "  let toastEl = null, toastT = 0, toastRaf = 0, toastSig = '';\n" +
    "  // Created when a tour starts (a live region present before its text changes is announced), never focused, inert to clicks\n" +
    "  // (no data-act: a click on it neither leaves the tour nor reaches the page).\n" +
    "  function ensureToast() {\n" +
    "    if (toastEl && toastEl.isConnected) return toastEl;\n" +
    "    toastEl = doc.createElement('div'); toastEl.className = 'toast at-bottom'; toastEl.dir = 'auto';\n" +
    "    toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); toastEl.setAttribute('aria-atomic', 'true');\n" +
    "    layer.appendChild(toastEl);\n" +
    "    return toastEl;\n" +
    "  }\n" +
    "  function showToast(text) {\n" +
    "    if (!layer || !text) return;\n" +
    "    const t = ensureToast();\n" +
    "    clearTimeout(toastT); cancelAnimationFrame(toastRaf);\n" +
    "    t.textContent = text; toastSig = ''; placeToast(); t.classList.add('show');\n" +
    "    const follow = () => { placeToast(); toastRaf = requestAnimationFrame(follow); };   // the tooltip may move meanwhile\n" +
    "    toastRaf = requestAnimationFrame(follow);\n" +
    "    toastT = setTimeout(() => hideToast(false), 2000);\n" +
    "  }\n" +
    "  function hideToast(now) {\n" +
    "    clearTimeout(toastT); cancelAnimationFrame(toastRaf);\n" +
    "    const t = toastEl; if (!t) return;\n" +
    "    t.classList.remove('show');\n" +
    "    if (now) { t.remove(); toastEl = null; return; }\n" +
    "    toastT = setTimeout(() => { if (!t.classList.contains('show')) t.textContent = ''; }, 260);   // emptied after its fade\n" +
    "  }\n" +
    "  // The top or the bottom edge, centred: the one that leaves the tooltip clear, then the highlighted control\n" +
    "  function placeToast() {\n" +
    "    const t = toastEl; if (!t) return;\n" +
    "    const tip = tipEl && tipEl.classList.contains('show') ? tipEl.getBoundingClientRect() : null, hole = run && run.hole;\n" +
    "    const box = r => (r ? [r.left, r.top, r.width, r.height].map(Math.round).join(',') : '');\n" +
    "    const sig = [box(tip), box(hole), vw(), vh(), layer.className, t.textContent].join('|');\n" +
    "    if (sig === toastSig) return;\n" +
    "    toastSig = sig;\n" +
    "    const ov = (a, b) => (b ? Math.max(0, Math.min(a.right, b.left + b.width) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.top + b.height) - Math.max(a.top, b.top)) : 0);\n" +
    "    let best = null;\n" +
    "    ['at-bottom', 'at-top'].forEach(side => {\n" +
    "      t.classList.remove('at-bottom', 'at-top'); t.classList.add(side);\n" +
    "      const r = t.getBoundingClientRect(), cost = ov(r, tip) * 1e6 + ov(r, hole);\n" +
    "      if (!best || cost < best.cost) best = { side, cost };\n" +
    "    });\n" +
    "    t.classList.remove('at-bottom', 'at-top'); t.classList.add(best.side);\n" +
    "  }\n" +
    "  // A narrated tour started with the sound on goes on silently at a stop whose narration cannot be played (spoke false): the\n" +
    "  // notice shows once per tour, and again only after the narration has worked since. A tour started without sound, or a\n" +
    "  // narration the person muted, says nothing.\n" +
    "  function audioNotice(spoke) {\n" +
    "    if (!run || run.mode !== 'auto' || !run.wantSound) return;\n" +
    "    if (spoke) { run.audioWorked = true; return; }\n" +
    "    if (run.audio && run.muted) return;\n" +
    "    if (run.noticed && !run.audioWorked) return;\n" +
    "    run.noticed = true; run.audioWorked = false;\n" +
    "    showToast(T('audioUnavailable'));\n" +
    "  }\n" +
    "\n" +
    "  /* ---------- start dialog ---------- */\n"],
  ['2. the person\'s own choice of sound',
    "  let modalEl = null, backdropEl = null, lastFocus = null, soundOn = true;\n",
    "  let modalEl = null, backdropEl = null, lastFocus = null, soundOn = true;\n" +
    "  let soundWish = true;   // @TAG@: the person's own choice (soundOn is also turned off when the narration is unreachable)\n"],
  ['2. the sound toggle records the choice',
    "      case 'sound': if (modalEl && modalEl._audioDisabled) break; soundOn = !soundOn; if (modalEl && modalEl._syncSound) modalEl._syncSound(); break;\n",
    "      case 'sound': if (modalEl && modalEl._audioDisabled) break; soundOn = !soundOn; soundWish = soundOn; if (modalEl && modalEl._syncSound) modalEl._syncSound(); break;\n"],
  ['2. a tour start: the wish, the live region',
    "    run = { mode, audio: wantAudio, muted: !wantAudio, paused: false, idx: -1, token: 0, order, visited: {}, hole: null };\n",
    "    run = { mode, audio: wantAudio, muted: !wantAudio, paused: false, idx: -1, token: 0, order, visited: {}, hole: null };\n" +
    "    run.wantSound = mode === 'auto' && soundWish; ensureToast();   // @TAG@\n"],
  ['2. each narrated stop',
    "      let spoke = false;\n" +
    "      if (run.audio && Narration.has(id)) { Narration.setMuted(run.muted); spoke = await Narration.play(id, () => !ctx.alive(), () => !!(run && run.paused)); }\n" +
    "      if (!ctx.alive()) return;\n" +
    "      if (!spoke) {\n" +
    "        const c = (CONTENT.steps || {})[id] || {};\n" +
    "        const ms = run.audio ? Math.max(2600, words(c.narration) * 400 + 600) : Math.max(4500, words((c.text || '') + ' ' + ((c.tip && c.tip.text) || '')) * 270 + 1600);\n" +
    "        if (!(await ctx.wait(ms))) return;\n" +
    "      }\n",
    "      let spoke = false;\n" +
    "      if (run.audio && Narration.has(id)) { Narration.setMuted(run.muted); spoke = await Narration.play(id, () => !ctx.alive(), () => !!(run && run.paused)); }\n" +
    "      if (!ctx.alive()) return;\n" +
    "      audioNotice(spoke);\n" +
    "      if (!spoke) {\n" +
    "        const c = (CONTENT.steps || {})[id] || {};\n" +
    "        const ms = run.audio ? Math.max(2600, words(c.narration) * 400 + 600) : Math.max(4500, words((c.text || '') + ' ' + ((c.tip && c.tip.text) || '')) * 270 + 1600);\n" +
    "        if (!(await ctx.wait(ms))) return;\n" +
    "      }\n"],
  ['1. the notice leaves with the tour',
    "    if (tipEl) { tipEl.remove(); tipEl = null; }\n" +
    "    closeModal(true);\n",
    "    if (tipEl) { tipEl.remove(); tipEl = null; }\n" +
    "    hideToast(true);   // @TAG@\n" +
    "    closeModal(true);\n"]
];
// Blocks that must stay byte-identical (the tooltip-positioning code and the stop definitions)
const KEEP = [['  function placeTooltip', '\n  }\n'], ['  function buildTooltip', '\n  }\n'], ['  function fillTooltip', '\n  }\n'], ['  const STEPS = {', '\n  };\n']];

function patchEngine(src0) {
  if (src0.includes(MARK) || src0.includes(BASE_FIX)) return { already: true };
  let src = src0;
  const problems = [];
  for (const [what, a, b] of EDITS) {
    const n = count(src, a);
    if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; }
    src = src.replace(a, () => fill(b));
  }
  if (problems.length) return { problems };
  const block = (s, a, b) => { const i = s.indexOf(a), j = i >= 0 ? s.indexOf(b, i) : -1; return i >= 0 && j > i ? s.slice(i, j) : null; };
  for (const [a, b] of KEEP) {
    const x = block(src0, a, b), y = block(src, a, b);
    if (x === null || x !== y) problems.push(`internal check: ${a.trim()} changed or not found`);
  }
  // the built-in copy differs only by the new interface string
  const dc = s => block(s, '  const DEFAULT_CONTENT = ', '\n};\n');
  const d0 = dc(src0), d1 = dc(src);
  if (!d0 || !d1 || d1 !== d0.replace('  "stepOf": "{n} of {total}"\n },\n', '  "stepOf": "{n} of {total}",\n  "audioUnavailable": "' + NOTICE_EN + '"\n },\n')) problems.push('internal check: the built-in copy changed beyond ui.audioUnavailable');
  const chk = spawnSync(process.execPath, ['--check', '-'], { input: src, encoding: 'utf8' });
  if (chk.status !== 0) problems.push('the patched source does not parse:\n' + chk.stderr);
  return problems.length ? { problems } : { src };
}

// The English tour file: the new interface string (after ui.stepOf, as in the built-in copy) and one line of its _readme
const JSON_EDITS = [
  ['ui.audioUnavailable', '    "stepOf": "{n} of {total}"\n  },\n', '    "stepOf": "{n} of {total}",\n    "audioUnavailable": "' + NOTICE_EN + '"\n  },\n'],
  ['_readme', '    "modal.keys is the keyboard hint in the start dialog, shown only on devices with a mouse or trackpad. Write a key as [[Esc]] to show it as a key cap."\n  ],\n',
    '    "modal.keys is the keyboard hint in the start dialog, shown only on devices with a mouse or trackpad. Write a key as [[Esc]] to show it as a key cap.",\n' +
    '    "ui.audioUnavailable is the short notice a narrated tour shows for 2 seconds when its narration cannot be played (the tour goes on silently)."\n  ],\n']
];
function patchJson(s0) {
  let j0; try { j0 = JSON.parse(s0); } catch (e) { return { problems: ['the English tour file is not JSON: ' + e.message] }; }
  if (j0.ui && typeof j0.ui.audioUnavailable === 'string') return { already: true };
  let s = s0; const problems = [];
  for (const [what, a, b] of JSON_EDITS) { const n = count(s, a); if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; } s = s.replace(a, () => b); }
  if (problems.length) return { problems };
  const j1 = JSON.parse(s);
  const strip = j => { const c = JSON.parse(JSON.stringify(j)); delete c.ui.audioUnavailable; c._readme = c._readme.slice(0, -1); return JSON.stringify(c); };
  if (strip(j1) !== JSON.stringify(j0) || j1.ui.audioUnavailable !== NOTICE_EN || Object.keys(j1.ui).pop() !== 'audioUnavailable') return { problems: ['internal check: the English tour file changed beyond the new string'] };
  return { src: s };
}

// ---------------------------------------------------------------------------------------------------------------------------
let failed = false;
const src0 = fs.readFileSync(inSrc, 'utf8');
const e = patchEngine(src0);
let engineOut = null;
if (e.already) console.log(`${inSrc}: already carries the audio notice: nothing to do`);
else if (e.problems) { console.error(`${inSrc} is not the expected version; nothing written:\n  ` + e.problems.join('\n  ')); process.exit(1); }
else engineOut = e.src;
let jsonOut = null;
if (jsonArgs) {
  const j = patchJson(fs.readFileSync(jsonArgs[0], 'utf8'));
  if (j.already) console.log(`${jsonArgs[0]}: already carries ui.audioUnavailable: nothing to do`);
  else if (j.problems) { console.error(`${jsonArgs[0]} is not the expected version; nothing written:\n  ` + j.problems.join('\n  ')); process.exit(1); }
  else jsonOut = j.src;
}
// the engine's built-in copy and the English file must agree on the interface strings (EA645)
if (jsonArgs) {
  const engine = engineOut || src0, json = JSON.parse(jsonOut || fs.readFileSync(jsonArgs[0], 'utf8'));
  const a = engine.indexOf('  const DEFAULT_CONTENT = '), st = engine.indexOf('{', a); let d = 0, i = st; for (; i < engine.length; i++) { if (engine[i] === '{') d++; else if (engine[i] === '}') { d--; if (!d) break; } }
  const D = JSON.parse(engine.slice(st, i + 1));
  if (JSON.stringify(D.ui) !== JSON.stringify(json.ui) || JSON.stringify(D.modal) !== JSON.stringify(json.modal)) { console.error('the built-in copy and the English tour file disagree on modal or ui: nothing written'); process.exit(1); }
}
if (dry) { console.log(`dry run: ${engineOut ? EDITS.length + ' engine changes apply cleanly (' + (engineOut.length - src0.length) + ' characters added)' : 'engine unchanged'}${jsonArgs ? (jsonOut ? '; the English tour file: 2 changes apply cleanly' : '; English tour file unchanged') : ''}; nothing written`); process.exit(0); }
if (engineOut) { atomicWrite(outSrc, engineOut); console.log(`${outSrc}: patched (${EDITS.length} changes, ${engineOut.length - src0.length} characters added)`); }
else if (path.resolve(outSrc) !== path.resolve(inSrc)) { atomicWrite(outSrc, src0); }
if (jsonArgs) { if (jsonOut) { atomicWrite(jsonArgs[1], jsonOut); console.log(`${jsonArgs[1]}: ui.audioUnavailable added`); } else if (path.resolve(jsonArgs[1]) !== path.resolve(jsonArgs[0])) atomicWrite(jsonArgs[1], fs.readFileSync(jsonArgs[0])); }
if (minOut) {
  const dir = path.dirname(path.resolve(outSrc));
  const tmp = path.resolve(minOut) + '.tmp-' + process.pid;
  const t = spawnSync('npx', ['--yes', 'terser@5.51.2', path.resolve(outSrc), '-c', '-m', '--comments', '/^!/', '-o', tmp], { cwd: dir, encoding: 'utf8' });
  if (t.status !== 0) { console.error('terser failed:\n' + (t.stderr || t.stdout)); try { fs.unlinkSync(tmp); } catch (x) {} process.exit(1); }
  const min = fs.readFileSync(tmp, 'utf8');
  const need = ['audioUnavailable', NOTICE_EN, 'aria-live', 'safe-area-inset-bottom', 'scope-tour.json', 'clipVersions'];
  const miss = need.filter(x => !min.includes(x));
  const c2 = spawnSync(process.execPath, ['--check', '-'], { input: min, encoding: 'utf8' });
  if (miss.length || c2.status !== 0) { console.error('the minified file is incomplete or does not parse: ' + miss.join(', ') + ' ' + (c2.stderr || '')); fs.unlinkSync(tmp); process.exit(1); }
  fs.renameSync(tmp, minOut);
  console.log(`${minOut}: re-minified with terser 5.51.2 (${min.length} bytes)`);
}
process.exit(failed ? 1 : 0);

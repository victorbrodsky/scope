#!/usr/bin/env node
// Two follow-ups of the guided tour's audio notice (#755), in the tour engine (tour/scope-tour.src.js, minified to tour/scope-tour.js).
//
//   node patch-tour-audio-followups.mjs <in scope-tour.src.js> <out scope-tour.src.js> [--minify <out scope-tour.js>] [--check]
//     --minify <out scope-tour.js>   re-minify the patched source with terser 5.51.2 (-c -m --comments '/^!/')
//     --check                        check every anchor and the patched output, write nothing (also --dry-run)
//     --tickets N,M                  name the two tickets in the code comments ("#N", "#M"); default "1" and "2"
//
//   Input: the engine that carries the #755 audio notice (the 93.39 fix bundle, marker scope-fix:tour-notice, or
//   patch-tour-audio-toast.mjs), with or without the #748 language changes (patch-tour-engine.mjs) and the start dialog's language
//   menu (patch-tour-language-menu.mjs). Those two scripts also apply after this one: no anchor of theirs overlaps one of these.
//   Every anchor must occur exactly once, and the replaced playback block must be byte for byte the expected one (SHA-256); on any
//   mismatch nothing is written. A second run is a no-op (marker scope-fix:tour-audio-followups). The output must parse
//   (node --check); writes are atomic. Byte-identical by check: placeTooltip, buildTooltip, fillTooltip, the stops (STEPS) and the
//   built-in English copy (DEFAULT_CONTENT); scope-tour.json is not touched.
//
// What changes:
//   1. The sound button stays while any narration can play. Narration.available meant "the combined file decodes": when the
//      combined files (scope-tour.m4a / .mp3) failed, preload() set it to false although the per-stop clips played, and the
//      tooltip hid its mute button from the next stop on. The combined file's verdict now has its own field (Narration.combined);
//      available turns false only when nothing can narrate: no combined file and no usable clip (none in memory, or the clips fail
//      to decode and none has played). A narration that starts sets it true again. fillTooltip() is unchanged: it reads the
//      corrected flag.
//   2. A stop never waits twice for narration that is late. play() used to wait up to 10 s (verify) for a stalled stream and the
//      stop then ran its whole timed wait (stop 1: about 20 s under very slow audio). Now play() waits for a narration that is not
//      playable yet at most 3 s (unpaused), and takes whichever source is ready first: the stop's own clip, the combined file in
//      memory, the combined file streamed; a better source that arrives replaces one that has not started (a stalled stream). So a
//      narration that arrives late starts late (up to 3 s) and plays in full, within the engine's existing budget (narration + 4 s,
//      unchanged). A stop that gives up reports the time it spent (Narration.spentMs) and goStep() takes it off the stop's timed
//      wait: a silent stop lasts its timed length, never a second full wait. A stop whose clip is still on its way (requested or
//      queued) now waits for it instead of going silent at once. While the narration has not been asked to start, a resume does
//      not play the element (it could hold another stop's clip).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const flag = (k) => argv.indexOf('--' + k) >= 0;
const val = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : null; };
const positional = []; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--minify' || a === '--tickets') { i += 1; continue; } if (a.startsWith('--')) continue; positional.push(a); }
const [inSrc, outSrc] = positional;
const dry = flag('check') || flag('dry-run');
const minOut = val('minify'), tickets = val('tickets');
if (!inSrc || (!outSrc && !dry) || (argv.includes('--minify') && !minOut) || (tickets !== null && !/^\d+,\d+$/.test(tickets || ''))) {
  console.error('usage: node patch-tour-audio-followups.mjs <in scope-tour.src.js> <out scope-tour.src.js> [--minify <out scope-tour.js>] [--check] [--tickets N,M]');
  process.exit(2);
}
const [T1, T2] = tickets ? tickets.split(',').map(n => '#' + n) : ['1', '2'];
const MARK = 'scope-fix:tour-audio-followups';
const NOTICE = 'scope-fix:tour-notice';   // the #755 notice (fix bundle); patch-tour-audio-toast.mjs leaves function audioNotice(
const fill = (s) => s.split('@T1@').join(T1).split('@T2@').join(T2);
const count = (s, a) => s.split(a).length - 1;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const atomicWrite = (p, s) => { fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };

// ---------------------------------------------------------------------------------------------------------------------------
// [description, exact anchor (once), replacement]
const EDITS = [
  ['header',
    ' *          (ui.audioUnavailable, "Audio content is not available."; once per tour, again only after the narration worked since).\n',
    ' *          (ui.audioUnavailable, "Audio content is not available."; once per tour, again only after the narration worked since).\n' +
    ' * ' + MARK + ' (@T1@, @T2@): the tooltip\'s sound button stays while any narration can play (the per-stop clips when\n' +
    ' *          the combined file is missing); a stop waits at most 3 s for narration still on its way, which then starts late,\n' +
    ' *          and takes that wait off its timed length (never a second full wait).\n'],
  ['Narration: the new state',
    '    segBlobs: {}, segFetching: null, segErrored: false, muted: false,\n',
    '    segBlobs: {}, segFetching: null, segErrored: false, muted: false,\n' +
    '    // ' + MARK + ': the combined file\'s own verdict (null, true, false: available is "some narration can play"); the clips that\n' +
    '    // failed or will not come, and whether more can; clip decode results; the time the last play() spent before it gave up\n' +
    '    combined: null, segFail: {}, segDone: false, clipErr: 0, clipOk: false, spentMs: 0,\n'],
  ['preload(): nothing to play from the combined file',
    '      if (!Object.keys(this.segs).length || !list.length) { this.available = false; return (this.fetching = Promise.resolve(false)); }\n',
    '      if (!Object.keys(this.segs).length || !list.length) { this.noCombined(); return (this.fetching = Promise.resolve(false)); }   // @T1@: the clips may narrate\n'],
  ['preload(): every combined source failed',
    '        if (i >= list.length) { self.available = false; return Promise.resolve(false); }\n',
    '        if (i >= list.length) return Promise.resolve(self.noCombined());   // @T1@: the clips may still narrate\n'],
  ['preload(): the combined file decodes',
    '          return self.verify(a).then(ok => { if (ok) { self.available = true; return true; } return tryAt(i + 1); });\n',
    '          return self.verify(a).then(ok => { if (ok) { self.available = true; self.combined = true; return true; } return tryAt(i + 1); });\n'],
  ['preloadSegments(): a clip that will not come',
    '          .catch(() => { self.segErrored = true; return false; });\n',
    '          .catch(() => { self.segErrored = true; self.segFail[id] = true; return false; });   // @T2@: this clip will not come\n'],
  ['preloadSegments(): no clip comes after the chain',
    '        verdict.then(ok => (ok ? rest(1, first ? 0 : 1) : null)).then(warmCombinedIfNeeded);\n',
    '        verdict.then(ok => (ok ? rest(1, first ? 0 : 1) : null)).then(() => { self.segDone = true; return warmCombinedIfNeeded(); });   // @T2@: no more clips come\n'],
  ['has(): narration still on its way; the helpers',
    '      return !!(this.available !== false && this.el && this.el.src && !this.el.error);   // else the combined fallback\n    },\n',
    '      if (this.mayArrive(id)) return true;   // @T2@: its clip or the combined file is on its way: play() waits for it (at most 3 s)\n' +
    '      return !!(this.available !== false && this.el && this.el.src && !this.el.error);   // else the combined fallback\n    },\n' +
    '    // ' + MARK + ' (@T2@): the stop\'s own clip or the combined file is still on its way (requested or queued, not settled)\n' +
    '    mayArrive(id) {\n' +
    '      const clip = !LOCAL && !!this.segFetching && !this.segDone && !!this.segUrl(id) && !(this.segBlobs || {})[id] && !this.segFail[id];\n' +
    '      return clip || (this.combined === null && !!this.fetching);\n' +
    '    },\n' +
    '    isClip(u) { return !!u && Object.keys(this.segBlobs || {}).some(k => this.segBlobs[k] === u); },\n' +
    '    // (@T1@) the per-stop clips can narrate: some are in memory, and they decode (none failed so far, or one has played)\n' +
    '    clipsUsable() { return Object.keys(this.segBlobs || {}).length > 0 && !(this.clipErr && !this.clipOk); },\n' +
    '    // (@T1@) the combined file cannot narrate (missing, undecodable, none listed): the narration stays available while the clips can\n' +
    '    noCombined() { this.combined = false; if (!Object.keys(this.segs || {}).length || !this.clipsUsable()) this.available = false; return false; },\n'],
  ['resume(): only a narration asked to start',
    '    resume() { if (this.el && this.current) { const p = this.el.play(); if (p && p.catch) p.catch(() => {}); } },\n',
    '    // @T2@: while play() still waits for its source, the element may hold another stop\'s clip: play() starts the narration itself\n' +
    '    resume() { if (this.el && this.current && this.current.requested !== false) { const p = this.el.play(); if (p && p.catch) p.catch(() => {}); } },\n'],
  ['goStep(): the time play() spent',
    '      let spoke = false;\n' +
    '      if (run.audio && Narration.has(id)) { Narration.setMuted(run.muted); spoke = await Narration.play(id, () => !ctx.alive(), () => !!(run && run.paused)); }\n',
    '      let spoke = false, spent = 0;   // @T2@: the time play() waited counts toward the stop\'s timed wait\n' +
    '      if (run.audio && Narration.has(id)) { Narration.setMuted(run.muted); spoke = await Narration.play(id, () => !ctx.alive(), () => !!(run && run.paused)); spent = Narration.spentMs || 0; }\n'],
  ['goStep(): no second wait',
    '        if (!(await ctx.wait(ms))) return;\n',
    '        if (!(await ctx.wait(Math.max(0, ms - spent)))) return;   // @T2@: never a second full wait\n']
];

// play() is replaced as a whole: the block from its comment to pause(), checked byte for byte
const PLAY_FROM = '    // Play one segment; resolves true when it finished, false if it could not play.\n';
const PLAY_TO = '    pause() { if (this.el && this.current) this.el.pause(); },\n';
const PLAY_SHA = 'a3fa9393b3f6d3da1ace765117d1a8b29de28b210237122e28e4a3b6660d4482';   // 93.39 and its #748 / language-menu variants
const PLAY_NEW = String.raw`    // Play one segment; resolves true when it finished, false if it could not play.
    // The end of the segment is watched three ways (animation frames, timeupdate, a slow interval) so it is
    // caught even in a background tab, where frames stop but audio keeps playing.
    // scope-fix:tour-audio-followups (@T2@): a narration that is not playable yet is waited for at most LATE_MS (3 s, unpaused), from
    // whichever source is ready first: the stop's own clip, the combined file in memory, the combined file streamed. A better source
    // that arrives replaces one that has not started (a stalled stream), so a narration that arrives late starts late and plays in
    // full, within the budget (narration + 4 s, unchanged). A stop that gives up reports the time it spent (spentMs), which goStep()
    // takes off its timed wait.
    play(id, isCancelled, isPaused) {
      this.stop();
      this.spentMs = 0;
      const seg = this.segs[id]; const a = this.ensureEl();
      if (!seg || !a) return Promise.resolve(false);
      const self = this, LATE_MS = 3000, bad = {};
      // v92.97 (#245): prefer the per-step clip (its own blob URL, played from 0 so the leading-silence pad
      // avoids the iOS mid-stream-seek consonant clip) on the single already-unlocked element; otherwise fall
      // back to a seek into the concatenated file. Clip end is speech-length + lead-in pad + a small cushion.
      const padL = (CONTENT.audio && typeof CONTENT.audio.clipPadL === 'number') ? CONTENT.audio.clipPadL : 0.12;
      // The best source now: rank 2 the stop's own clip, 1 the combined file in memory, 0 the combined file streamed (a slow
      // connection, a page opened as a file). #755: never another stop's clip (a seek past its end ended the stop at once).
      const pick = () => {
        const clip = self.segBlobs && self.segBlobs[id];
        if (clip && !bad[clip]) return { src: clip, rank: 2, clip: true, start: 0, end: (seg[1] - seg[0]) + padL + 0.20 };
        if (self.combined === false) return null;
        const s = self.blobUrl || self.src || (a.src && !a.error ? a.src : '');
        return (s && !bad[s] && !self.isClip(s)) ? { src: s, rank: self.blobUrl ? 1 : 0, start: seg[0], end: seg[1] } : null;
      };
      const first = pick();
      if (!first && !this.mayArrive(id)) return Promise.resolve(false);
      a.muted = this.muted;
      return new Promise(resolve => {
        let done = false, started = false, requested = false, iv = 0, cur = null, gen = 0;
        let budget = (first ? first.end - first.start : seg[1] - seg[0]) * 1000 + 4000, last = performance.now();   // safety net if playback stalls or never starts
        const budget0 = budget;
        const clock = () => { const now = performance.now(); if (!(isPaused && isPaused())) budget -= now - last; last = now; };
        const off = () => {
          a.removeEventListener('ended', onEnd); a.removeEventListener('error', onErr); a.removeEventListener('timeupdate', check);
          a.removeEventListener('playing', onPlaying); a.removeEventListener('pause', onPauseEv); a.removeEventListener('play', onPlayEv);
          a.removeEventListener('loadedmetadata', check);
        };
        const finish = ok => { if (done) return; done = true; clock(); self.spentMs = Math.max(0, budget0 - budget); cancelAnimationFrame(self.rafId); clearInterval(iv); off(); try { a.pause(); } catch (e) {} self.current = null; resolve(ok); };
        // the narration started: some narration can play (a clip that plays also shows that the clips decode)
        const begin = () => { if (started) return; started = true; self.available = true; if (cur && cur.clip) self.clipOk = true; };
        const onEnd = () => finish(true);
        const onErr = () => {
          if (done || !cur || !a.error || a.src !== cur.src) return;   // an error of a source no longer in use
          if (started) return finish(false);
          bad[cur.src] = true;
          // a clip that cannot be decoded: when no clip has played and the combined file failed, nothing can narrate
          if (cur.clip) { self.clipErr++; if (self.combined === false && !self.clipsUsable()) self.available = false; }
          cur = null; requested = false; check();   // another source, one still on its way, or the stop goes on silently
        };
        const onPlaying = () => { if (requested) begin(); };
        // Paused or resumed from outside the tour (headphones, lock screen, a phone call): keep the tour in step.
        // A clip that reaches its own end fires 'pause' immediately BEFORE 'ended' (HTML "reaches the end" steps;
        // WebKit and Chromium alike). The clip files are exactly as long as their speech, so at that moment
        // currentTime (= duration) is still below the segment's end (speech + lead-in pad + cushion) and this handler reported an
        // external pause: run.paused flipped to true and the tour's post-narration wait never resolved (the narrated
        // tour stopped advancing). A pause at, or within a quarter second of, the clip's own end is the natural end
        // of the segment, never a user pause.
        const atOwnEnd = () => !!(a.ended || (isFinite(a.duration) && a.duration > 0 && a.currentTime >= a.duration - 0.25));
        const onPauseEv = () => { if (!done && started && !atOwnEnd() && !(isPaused && isPaused()) && a.currentTime < cur.end - 0.1 && self.onExternal) self.onExternal(true); };
        const onPlayEv = () => { if (!done && requested && isPaused && isPaused() && self.onExternal) self.onExternal(false); };
        // a source from now on (the element loads it); it starts once its metadata is known, unless the tour is paused
        const use = s => { cur = s; requested = false; gen++; self.current.requested = false; if (a.src !== s.src) { a.src = s.src; a.load(); } };
        const go = () => {
          if (done || requested || !cur) return;
          try { a.currentTime = cur.start; } catch (e) {}
          requested = true; self.current.requested = true; self.current.end = cur.end;
          const g = gen;
          let p;
          try { p = a.play(); } catch (e) { return finish(false); }
          if (p && p.then) p.then(() => { if (g === gen) begin(); }).catch(err => {
            // AbortError = our own pause or a seek interrupted the start, or a better source replaced this one; the budget still guards the stop.
            if (err && err.name === 'AbortError') return;
            if (g === gen) finish(false);
          });
          else begin();
        };
        function check() {
          if (done) return;
          if (isCancelled && isCancelled()) return finish(false);
          clock();
          if (!started) {
            const late = budget0 - budget >= LATE_MS;   // after 3 s the narration no longer starts: the stop goes on, silent
            if (!late) { const nx = pick(); if (nx && (!cur || nx.rank > cur.rank)) use(nx); }
            if (!requested) {
              if (cur && a.error && a.src === cur.src) return onErr();
              if (late || (!cur && !self.mayArrive(id))) return finish(false);
              if (cur && a.readyState >= 1 && !(isPaused && isPaused())) go();
            }
          }
          if (started && (a.ended || a.currentTime >= cur.end - 0.03)) return finish(true);
          if (budget <= 0) return finish(started);
        }
        const tick = () => { check(); if (!done) self.rafId = requestAnimationFrame(tick); };
        self.current = { id, finish, end: NaN, requested: false };   // end (set when the narration is asked to start) lets the stops time their actions against the clip (remainingMs)
        a.addEventListener('ended', onEnd); a.addEventListener('error', onErr); a.addEventListener('timeupdate', check);
        a.addEventListener('playing', onPlaying); a.addEventListener('pause', onPauseEv); a.addEventListener('play', onPlayEv);
        a.addEventListener('loadedmetadata', check);
        iv = setInterval(check, 250);
        check();   // a source already in memory starts at once, as before
        if (!done) self.rafId = requestAnimationFrame(tick);
      });
    },
`;

// Blocks that must stay byte-identical: the tooltip-positioning code, the stops, the built-in English copy
const KEEP = [['  function placeTooltip', '\n  }\n'], ['  function buildTooltip', '\n  }\n'], ['  function fillTooltip', '\n  }\n'], ['  const STEPS = {', '\n  };\n'], ['  const DEFAULT_CONTENT = ', '\n};\n']];
const block = (s, a, b) => { const i = s.indexOf(a), j = i >= 0 ? s.indexOf(b, i) : -1; return i >= 0 && j > i ? s.slice(i, j) : null; };

function patchEngine(src0) {
  if (src0.includes(MARK)) return { already: true };
  const problems = [];
  if (!src0.includes(NOTICE) && !src0.includes('function audioNotice(')) problems.push('the engine does not carry the #755 audio notice (scope-fix:tour-notice): apply that first');
  let src = src0;
  for (const [what, a, b] of EDITS) {
    const n = count(src, a);
    if (n !== 1) { problems.push(`${what}: the anchor occurs ${n} times (1 expected)`); continue; }
    src = src.replace(a, () => fill(b));
  }
  const nf = count(src, PLAY_FROM), nt = count(src, PLAY_TO);
  if (nf !== 1 || nt !== 1) problems.push(`play(): its bounds occur ${nf} and ${nt} times (1 and 1 expected)`);
  else {
    const i = src.indexOf(PLAY_FROM), j = src.indexOf(PLAY_TO);
    // the #755 guard's comment names its ticket as the notice's script was told (--ticket 755 in the fix bundle, else "Audio notice")
    const old = (j > i ? src.slice(i, j) : '').replace(/^(      \/\/ )[^:\n]{1,40}(: without its own clip and without the combined file in memory,)/m, '$1#755$2');
    if (sha(old) !== PLAY_SHA) problems.push(`play(): the block is not the expected one (SHA-256 ${sha(old).slice(0, 12)}..., expected ${PLAY_SHA.slice(0, 12)}...)`);
    else src = src.slice(0, i) + fill(PLAY_NEW) + src.slice(j);
  }
  if (problems.length) return { problems };
  for (const [a, b] of KEEP) { const x = block(src0, a, b), y = block(src, a, b); if (x === null || x !== y) problems.push(`internal check: ${a.trim()} changed or not found`); }
  if (count(src, MARK) < 3) problems.push('internal check: the marker is missing');
  const chk = spawnSync(process.execPath, ['--check', '-'], { input: src, encoding: 'utf8' });
  if (chk.status !== 0) problems.push('the patched source does not parse:\n' + chk.stderr);
  return problems.length ? { problems } : { src };
}

// ---------------------------------------------------------------------------------------------------------------------------
const src0 = fs.readFileSync(inSrc, 'utf8');
console.log(`${inSrc}: ${src0.includes(NOTICE) || src0.includes('function audioNotice(') ? 'carries' : 'does not carry'} the #755 audio notice; ${src0.includes('TOUR_LANG') ? 'carries' : 'does not carry'} the #748 language changes; ${src0.includes('function addLangMenu(') ? 'carries' : 'does not carry'} the language menu`);
const e = patchEngine(src0);
let out = null;
if (e.already) console.log(`${inSrc}: already carries ${MARK}: nothing to do`);
else if (e.problems) { console.error(`${inSrc} is not the expected version; nothing written:\n  ` + e.problems.join('\n  ')); process.exit(1); }
else out = e.src;
if (dry) {
  console.log(out ? `check: ${EDITS.length + 1} changes apply cleanly (${out.length - src0.length} characters added; placeTooltip, buildTooltip, fillTooltip, STEPS and DEFAULT_CONTENT byte-identical; the output parses); nothing written` : 'check: engine unchanged; nothing written');
  process.exit(0);
}
if (out) { atomicWrite(outSrc, out); console.log(`${outSrc}: patched (${EDITS.length + 1} changes, ${out.length - src0.length} characters added): ${EDITS.map(x => x[0]).concat(['play(): waits at most 3 s for a late narration, takes the first source ready']).join('; ')}`); }
else if (path.resolve(outSrc) !== path.resolve(inSrc)) { atomicWrite(outSrc, src0); console.log(`${outSrc}: copied unchanged`); }
if (minOut) {
  const tmp = path.resolve(minOut) + '.tmp-' + process.pid;
  const t = spawnSync('npx', ['--yes', 'terser@5.51.2', path.resolve(outSrc), '-c', '-m', '--comments', '/^!/', '-o', tmp], { cwd: path.dirname(path.resolve(outSrc)), encoding: 'utf8' });
  if (t.status !== 0) { console.error('terser failed:\n' + (t.stderr || t.stdout)); try { fs.unlinkSync(tmp); } catch (x) {} process.exit(1); }
  const min = fs.readFileSync(tmp, 'utf8');
  const need = [MARK, 'mayArrive', 'clipsUsable', 'noCombined', 'spentMs', 'audioUnavailable', 'scope-tour.json', 'clipVersions'];
  const miss = need.filter(x => !min.includes(x));
  const c2 = spawnSync(process.execPath, ['--check', '-'], { input: min, encoding: 'utf8' });
  if (miss.length || c2.status !== 0) { console.error('the minified file is incomplete or does not parse: ' + miss.join(', ') + ' ' + (c2.stderr || '')); fs.unlinkSync(tmp); process.exit(1); }
  fs.renameSync(tmp, minOut);
  console.log(`${minOut}: re-minified with terser 5.51.2 (${min.length} bytes)`);
}

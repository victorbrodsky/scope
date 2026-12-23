#!/usr/bin/env node
// S.C.O.P.E. guided tour in any of the 27 languages of the site (English plus the 26 of #748): translated start dialog, buttons and
// tooltips, TTS-ready narration, the narration audio (ElevenLabs, or clips generated elsewhere), trimmed, levelled, encoded and timed
// exactly as the English tour's audio, and the tour files the engine reads. Usage: README.md, or `node tour-i18n.mjs --help`.
// Audio through the ElevenLabs API runs only for an approved narration (generate-approved-audio.mjs --approve; #751).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, readJson, writeJson, writeText, log, warn, round, fmtSec, which, sha256 } from './lib/common.mjs';
import { buildAudio, levelReport, probe, fileTag, clipTag } from './lib/audio.mjs';
import { translateLanguage, englishState, callClaude, spokenChars, checkNarration } from './lib/translate.mjs';
import { makeClips, apiKey } from './lib/tts.mjs';
import { writeSheet, tourJson, writeShim, narrationSpec, reportMd, outputStaleness } from './lib/outputs.mjs';
import { resolveScripts, loadLangs, termbasePath, englishName, termbaseLabels } from './lib/scripts.mjs';
import { fingerprint, compareFingerprint, reportLines } from './lib/fingerprint.mjs';
import { narrationText, narrationTextFile, writeNarrationText, stopsOf, taggedReport, taggedLines, readApproval, checkApproval, approvalLines } from './lib/narration.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STAGES = ['translate', 'sheet', 'narration-text', 'tts', 'audio', 'json', 'report'];   // the default: all of these, in this order
const EXTRA_STAGES = ['fingerprint'];                                                       // run only when named
const HELP = `S.C.O.P.E. guided tour in other languages (tour-i18n.mjs)

  node tour-i18n.mjs --input <tour folder> --output <output folder> (--lang <code>[,<code>...] ... | --generateAllLanguages) [options]

Required
  --input DIR               the English tour files: scope-tour.json, scope-tour-narration.json, audio-segments/small/ (the
                            level reference), scope-tour.m4a and .mp3 (the combined reference); the repository's tour/ folder
  --output DIR              where the language files go, laid out as they deploy into tour/ (scope-tour.<lang>.json,
                            scope-tour.<lang>.js, <lang>/scope-tour.m4a, <lang>/audio-segments/small/...), plus i18n-work/<lang>/
                            and human-readable-narration.<lang>.txt
  --lang CODES              one or more of: en es de ja fr pt it sv no nl da he zh ms id th ru uk ko hi ar pl tr fa bn vi yue
                            (repeatable or comma-separated)
  --generateAllLanguages    all 27 (English included)

Speech (one route per run)
  --backend elevenlabs      the API (default when a key exists: ELEVENLABS_API_KEY or ~/.config/elevenlabs/api_key); it runs only
                            for an approved narration (generate-approved-audio.mjs --approve <lang> --by <name>)
  --clips-dir DIR           import route: clips generated elsewhere under the generation sheet's names (NN-id.mp3); DIR may
                            contain {lang}, replaced by each language code (implies --backend import)
  --clips-origin TEXT       how the imported clips were made, recorded in the narration spec (e.g. "ElevenLabs connector in
                            the Claude app, 2026-12-18, voice and model of the sheet")
  --backend say             offline stand-in (macOS say), only to test the later stages; never for publication
  --backend none            reuse the originals already in i18n-work/<lang>/originals
  --voice LANG=ID           voice override (repeatable); defaults in config/languages.json
  --model ID                speech model (default eleven_v4)      --output-format F   (default mp3_44100_128)
  --seed N                  send seed N+n for clip n (default: none, as the English clips)
  --max-chars N             refuse a speech job above N characters in one run (default 20000)
  --tts-concurrency N       parallel API requests (default 2)
  --say-voice LANG=NAME     macOS voice of the stand-in (defaults in config/languages.json)
  --only-stops LIST         speech for these stops only (ids or numbers, e.g. welcome,22,finish): the voice test; use a
                            separate --output folder for each voice tried; the later stages are skipped

Translation
  --translator-model ID     (default claude-opus-5-5)      --effort LEVEL   (default medium)
  --termbase FILE           (default <scripts>/termbase/<lang>.json, <scripts> = ../scripts-v2, or ../scripts-v1 when v2 is
                            absent; {lang} allowed)
  --page-tm FILE            the language's page translation memory (<lang>.tm.json; {lang} allowed): the page's labels for the
                            tooltips, and the demo preset's search text
  --page-html FILE          the built language page ({lang} allowed): the demo preset's exact label (preferred to --page-tm)
  --force                   retranslate and regenerate everything, even what is unchanged

Run control
  --stages LIST             any of translate,sheet,narration-text,tts,audio,json,report (default: all), and fingerprint
                            (records the English files' fingerprint in the state; run only when named)
  --estimate                no model call, no speech: print the characters and cost of each language and stop
  --dry-run                 change nothing: print what each stage would do, what is stale and why, and the English files'
                            changes since the recorded run (no model call, no speech, no file written)
  --level-gain auto|off     level clips that stand out from the language's median before the track normalization (default auto)
  --level-tolerance LU      (default 1.5)

Exit codes: 0 done; 1 a language failed; 2 wrong arguments or inconsistent English files; 3 stopped after the generation
sheet (no key and no --clips-dir); 4 a speech job refused (above --max-chars or the account's remaining characters);
5 the ElevenLabs speech refused: the narration is not approved, or changed after its approval.
`;

function langList(a) {
  const v = [].concat(a.lang || []).flatMap((x) => String(x).split(',')).map((x) => x.trim()).filter(Boolean);
  return v;
}
function kvList(a, key) { const o = {}; for (const x of [].concat(a[key] || [])) { const [k, ...r] = String(x).split('='); if (k && r.length) o[k.trim()] = r.join('=').trim(); } return o; }
const sub = (p, lang) => (p ? String(p).replace(/\{lang\}/g, lang) : p);

async function main() {
  const a = parseArgs(process.argv.slice(2), ['lang', 'voice', 'say-voice']);
  if (a.help || a.h) { console.log(HELP); return 0; }
  const conf = readJson(path.join(HERE, 'config', 'languages.json'));
  const scripts = resolveScripts(path.join(HERE, '..'));
  if (!scripts) throw new Error('cannot find ../scripts-v2/lib/langs.mjs or ../scripts-v1/lib/langs.mjs (the site\'s language table)');
  let LANGS;
  try { LANGS = await loadLangs(scripts); }
  catch (e) { throw new Error(`cannot read ../${scripts.name}/lib/langs.mjs (the site's language table): ${e.message}`); }
  const all = Object.keys(LANGS);
  let langs = a.generateAllLanguages || a['generate-all-languages'] ? all.slice() : langList(a);
  if (!langs.length) { console.error(HELP); console.error('error: name at least one language (--lang es) or --generateAllLanguages'); return 2; }
  const unknown = langs.filter((l) => !LANGS[l] || !conf.languages[l]);
  if (unknown.length) { console.error(`error: unknown language code(s): ${unknown.join(', ')}. Known: ${all.join(' ')}`); return 2; }
  if (!a.input || !a.output) { console.error(HELP); console.error('error: --input and --output are required'); return 2; }
  const input = path.resolve(a.input), output = path.resolve(a.output);
  const english = readJson(path.join(input, 'scope-tour.json'));
  const englishRaw = fs.readFileSync(path.join(input, 'scope-tour.json'), 'utf8');
  const englishSpec = readJson(path.join(input, 'scope-tour-narration.json'));
  const stages = new Set(a.stages ? String(a.stages).split(',').map((s) => s.trim()) : STAGES);
  for (const s of stages) if (!STAGES.includes(s) && !EXTRA_STAGES.includes(s)) { console.error(`error: unknown stage ${s}`); return 2; }
  const voices = kvList(a, 'voice'), sayVoices = kvList(a, 'say-voice');
  const model = a.model || conf.defaults.model_id, fmt = a['output-format'] || conf.defaults.output_format;
  const maxChars = +(a['max-chars'] || 20000);
  const brand = conf.defaults.brand_ipa;
  const dryRun = !!a['dry-run'];
  log(`Language table and termbases: ../${scripts.name}/${scripts.name === 'scripts-v1' ? ' (scripts-v2 is absent)' : ''}`);

  // ---- the English source must be consistent before anything is made from it
  const clips0 = englishSpec.clips.slice().sort((x, y) => x.n - y.n);
  const stepIds = Object.keys(english.steps);
  const problems = [];
  if (clips0.map((c) => c.id).join() !== stepIds.join()) problems.push('the narration spec\'s clips and scope-tour.json\'s steps are not the same stops in the same order');
  for (const c of clips0) { if (english.steps[c.id] && english.steps[c.id].narration !== c.text) problems.push(`stop ${c.id}: steps.narration differs from the narration spec's text`); if (english.audio.clips && english.audio.clips[c.id] !== c.file.replace(/\.mp3$/, '')) problems.push(`stop ${c.id}: audio.clips names ${english.audio.clips[c.id]}, the spec ${c.file}`); }
  if (problems.length) { console.error('error: the English tour files disagree:\n  ' + problems.join('\n  ')); return 2; }

  // the English files' fingerprint (owner's decision 8): compared with each language's recorded one below
  const fpNow = fingerprint(input, englishSpec);
  const fpReport = (lang, statePath) => {
    if (lang === 'en') { log('  English files: the English is the source itself (no fingerprint is kept for it)'); return null; }
    const st = fs.existsSync(statePath) ? readJson(statePath) : null;
    const cmp = compareFingerprint(st && st.englishFingerprint, fpNow);
    for (const l of reportLines(cmp, fpNow)) log('  ' + l);
    return cmp;
  };
  const recordFp = (lang, statePath, why) => {
    if (dryRun || lang === 'en' || !fs.existsSync(statePath)) return;
    const st = readJson(statePath);
    st.englishFingerprint = { ...fpNow, recordedBy: why };
    writeJson(statePath, st);
  };

  // English reference timing: the script header's measured full run ("takes about 4 min 50 s"), else the audio plus 11 s
  let englishRun = english.audio.totalSeconds + 11;
  try { const md = fs.readFileSync(path.join(input, 'scope-tour-script.md'), 'utf8'); const m = /takes about (\d+) min (\d+) s/.exec(md); if (m) englishRun = +m[1] * 60 + +m[2]; } catch (e) { /* optional */ }
  const runOverhead = englishRun - english.audio.totalSeconds;

  // ---- estimate only
  if (a.estimate) {
    const enChars = clips0.reduce((s, c) => s + c.text.length, 0);
    log(`English narration: ${enChars} characters in ${clips0.length} clips; on-screen text ${Object.values(english.steps).reduce((s, x) => s + x.title.length + x.text.length + (x.tip ? x.tip.label.length + x.tip.text.length : 0), 0)} characters plus the start dialog and buttons.`);
    let tot = 0;
    for (const lang of langs) {
      const st = path.join(output, 'i18n-work', lang, 'translation-state.json');
      let chars, how;
      if (lang === 'en') { chars = enChars; how = 'the English spec'; }
      else if (fs.existsSync(st)) { const s = readJson(st); chars = clips0.reduce((x, c) => x + ((s.narration[c.id] && s.narration[c.id].tr) || '').length, 0); how = 'the translated narration'; }
      else { chars = Math.round(enChars * conf.languages[lang].char_ratio); how = `English × ${conf.languages[lang].char_ratio} (estimate before translation)`; }
      tot += chars;
      log(`  ${lang.padEnd(4)} ${String(chars).padStart(6)} characters (${how}); $${(chars * 0.08 / 1000).toFixed(2)} at the API price; ${chars > maxChars ? 'ABOVE' : 'within'} the per-run limit of ${maxChars}`);
      if (lang !== 'en' && fs.existsSync(st)) fpReport(lang, st);
    }
    log(`  all  ${tot} characters, $${(tot * 0.08 / 1000).toFixed(2)} at $0.08 per 1,000 characters (ElevenLabs API, eleven_v4).`);
    return 0;
  }

  // ---- the speech route
  let backend = a.backend || null;
  if (a['clips-dir']) { if (backend && backend !== 'import') { console.error('error: --clips-dir is the import route; drop --backend'); return 2; } backend = 'import'; }
  if (!backend) backend = apiKey() ? 'elevenlabs' : null;
  if (stages.has('tts') && !backend) {
    log('No ElevenLabs key (ELEVENLABS_API_KEY or ~/.config/elevenlabs/api_key) and no --clips-dir: the run stops after the generation sheet.');
    log('Then either add a key and run again, or generate the clips from the sheet elsewhere and run again with --clips-dir <folder>.');
    for (const s of ['tts', 'audio', 'json', 'report']) stages.delete(s);
    var stoppedForClips = true;
  }
  if (['translate'].some((s) => stages.has(s)) && langs.some((l) => l !== 'en') && !dryRun && !which('claude')) { console.error('error: the translation stage needs the Claude Code CLI (claude) on the PATH'); return 2; }
  if (dryRun) log('DRY RUN: no model call, no speech request, no file written.');

  const summary = [];
  for (const lang of langs) {
    const L = LANGS[lang], cfg = conf.languages[lang], isEnglish = lang === 'en';
    const langName = englishName(lang, L);
    log(`\n== ${lang} (${langName})`);
    const work = path.join(output, 'i18n-work', lang);
    if (!dryRun) fs.mkdirSync(work, { recursive: true });
    const statePath = path.join(work, 'translation-state.json');
    const gen = { model_id: model, voice_id: voices[lang] || cfg.voice_id, voice_name: voices[lang] ? (((cfg.alternates || []).find((x) => x.voice_id === voices[lang]) || {}).voice_name || (voices[lang] === conf.defaults.english_voice_id ? conf.defaults.english_voice_name : 'voice ' + voices[lang])) : cfg.voice_name, language_code: cfg.tts_language_code, output_format: fmt };
    const rec = { lang, stages: [...stages], backend };
    rec.englishFiles = fpReport(lang, statePath);
    if (rec.englishFiles) rec.englishFiles = { contentChanged: rec.englishFiles.contentChanged, changed: rec.englishFiles.changed.map((c) => c.file), added: rec.englishFiles.added.map((c) => c.file), removed: rec.englishFiles.removed.map((c) => c.file), timeOutliers: rec.englishFiles.time.outliers.map((o) => o.file) };

    // the termbase (also for the json stage: its page labels)
    let tb = null;
    if (!isEnglish) {
      const tbPath = sub(a.termbase, lang) || termbasePath(scripts, lang);
      tb = fs.existsSync(tbPath) ? readJson(tbPath) : null;
      if (!tb && stages.has('translate')) warn(`no termbase for ${lang} (${tbPath}): the translator uses standard terms`);
      else if (tb) log(`  termbase: ${path.relative(path.join(HERE, '..'), tbPath)}${tb.resources ? ` (resources: ${Object.keys(tb.resources).join(', ')})` : ''}`);
    }
    const labels = termbaseLabels(tb);

    // 1. translation (English: the English files' own text)
    let state;
    if (isEnglish) state = englishState(english, englishSpec);
    else if (stages.has('translate')) {
      const tmPath = sub(a['page-tm'], lang), htmlPath = sub(a['page-html'], lang);
      const tm = tmPath && fs.existsSync(tmPath) ? readJson(tmPath) : null;
      const pageHtml = htmlPath && fs.existsSync(htmlPath) ? fs.readFileSync(htmlPath, 'utf8') : null;
      if (tmPath && !tm) warn(`--page-tm ${tmPath} not found`);
      if (htmlPath && !pageHtml) warn(`--page-html ${htmlPath} not found`);
      state = await translateLanguage({ lang, L, langName, cfg, tour: english, narrSpec: englishSpec, statePath, tb, tm, pageHtml, model: a['translator-model'] || 'claude-opus-5-5', effort: a.effort || 'medium', ttsModel: model, brand, here: HERE, force: !!a.force, logFile: path.join(work, `usage-tour-${lang}.jsonl`), dryRun });
      recordFp(lang, statePath, 'translate');
    } else if (fs.existsSync(statePath)) state = readJson(statePath);
    else { warn(`no translation state for ${lang}: run the translate stage first`); summary.push({ lang, error: 'no translation' }); continue; }
    if (dryRun && !isEnglish && !Object.keys(state.narration || {}).length) { summary.push({ lang, dryRun: true }); continue; }
    const rejected = Object.entries(state.display || {}).filter(([, v]) => v.status === 'rejected').map(([k]) => k).concat(Object.entries(state.narration || {}).filter(([, v]) => v.status === 'rejected').map(([k]) => 'narration.' + k));
    if (rejected.length) warn(`${rejected.length} text(s) failed the checks after the repair round (kept, marked "rejected" in the state): ${rejected.slice(0, 6).join(', ')}`);

    // the clips to speak: the TTS-ready line of each stop under the English file name
    const clips = clips0.map((c) => ({ n: c.n, id: c.id, file: c.file, title: (state.display[`steps.${c.id}.title`] || {}).tr || c.onScreenTitle, text: (state.narration[c.id] || {}).tr, voice_id: gen.voice_id, model_id: gen.model_id, output_format: gen.output_format, language_code: gen.language_code, seed: a.seed != null ? (+a.seed + c.n) : null }));
    const missingText = clips.filter((c) => !c.text);
    if (missingText.length) { warn(`no narration for ${missingText.map((c) => c.id).join(', ')}`); summary.push({ lang, error: 'narration incomplete' }); continue; }
    rec.characters = clips.reduce((s, c) => s + c.text.length, 0);
    const stops = stopsOf(englishSpec, state);

    // ASTRA_TOUR_SHEET_FRESHNESS_20261218
    const standIn = backend === 'say' ? `macOS say -v ${sayVoices[lang] || cfg.say_voice}` : null;
    // what the files this language already has would need (a dry run: the staleness report)
    if (dryRun) {
      const st = outputStaleness({ output, lang, isEnglish, english, englishSpec, state, L, langName, labels, clips, work, gen, cfg, standIn });
      const stale = st.filter((x) => x.stale);
      log(`  existing outputs: ${stale.length ? `${stale.length} item(s) a run would change` : 'current'}${stale.some((x) => x.audio) ? '' : ' (no clip would be regenerated)'}`);
      for (const x of stale) log(`    ${x.what}: ${x.stale}`);
      for (const x of st.filter((y) => !y.stale && y.info)) log(`    ${x.what}: ${x.info}`);
      rec.stale = stale;
    }

    // 2. Refresh the manual/connector handoff whenever review text or tour JSON is exported.
    if (['sheet', 'narration-text', 'json'].some((stage) => stages.has(stage)) && !dryRun) { const sh = writeSheet({ dir: work, lang, langName, clips, gen, cfg, standIn }); log(`  generation sheet: ${path.relative(output, sh.sheetMd)} (${sh.characters} characters)`); }

    // 2b. the human-readable narration (owner's review before any audio): from the state alone, no model call
    if (stages.has('narration-text')) {
      const f = narrationTextFile(output, lang), text = narrationText(stops);
      if (dryRun) log(`  narration text: ${path.relative(output, f)} ${fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text ? 'is current' : 'would be written'} (${stops.length} lines)`);
      else { writeNarrationText(f, text); log(`  narration text: ${path.relative(output, f)} (${stops.length} lines, sha256 ${sha256(text).slice(0, 12)})`); }
      for (const l of taggedReport(stops)) log(l);
      const chk = checkNarration(clips0, Object.fromEntries(stops.map((s) => [s.id, s.text])), { cfg, brand, isEnglish, script: L.script });
      const tagErrs = Object.entries(chk.errs).filter(([, e]) => e.some((m) => /tag|\[/.test(m)));
      if (tagErrs.length) for (const [id, e] of tagErrs) warn(`tag check, ${id}: ${e.filter((m) => /tag|\[/.test(m)).join('; ')}`);
      for (const l of approvalLines(checkApproval(readApproval(work), stops))) log(l);
    }

    // 3. speech
    const originals = path.join(work, 'originals');
    if (stages.has('tts')) {
      const ipaMap = {};
      ipaMap[brand.slice(1, -1)] = 'Scope';
      for (const r of cfg.pronunciation || []) { const m = /\/([^/]+)\//.exec(r.write); if (m) ipaMap[m[1]] = r.term.split(/[ ,]/)[0]; }
      const only = a['only-stops'] ? new Set(String(a['only-stops']).split(',').map((x) => x.trim())) : null;
      const ttsClips = only ? clips.filter((c) => only.has(c.id) || only.has(String(c.n))) : clips;
      if (only && !ttsClips.length) throw new Error('--only-stops names no stop of the tour');
      if (backend === 'elevenlabs') {   // the paid route: only an approved narration (the whole narration, also for a voice test)
        const ap = checkApproval(readApproval(work), stops);
        if (dryRun) log(`  speech gate: ${ap.ok ? 'the narration is approved; a real run may speak it' : 'a real run refuses the ElevenLabs speech here (exit code 5): ' + ap.reason}`);
        else for (const l of approvalLines(ap)) (ap.ok ? log : warn)(l.trim());
        if (!ap.ok && !dryRun) { rec.tts = { refused: ap.reason, changed: ap.changed.map((c) => c.n) }; summary.push(rec); continue; }
      }
      const res = await makeClips({ backend, clips: ttsClips, originals, manifestPath: path.join(work, 'tts-manifest.json'), clipsDir: sub(a['clips-dir'], lang), sayVoice: sayVoices[lang] || cfg.say_voice, ipaMap, maxChars, force: !!a.force, concurrency: +(a['tts-concurrency'] || 2), dryRun });
      rec.tts = { toMake: res.toMake, characters: res.characters, made: res.made, stopped: res.stopped || null, subscriptionBefore: res.subscriptionBefore, subscriptionAfter: res.subscriptionAfter };
      if (res.stopped || dryRun) { summary.push(rec); continue; }
      if (only) { log(`  voice test: ${ttsClips.length} clip(s) in ${path.relative(output, originals)} (${ttsClips.map((c) => c.file).join(', ')}); the later stages need every clip and are skipped`); summary.push(rec); continue; }
    }
    if (dryRun) { summary.push(rec); continue; }
    if (stages.has('fingerprint')) { recordFp(lang, statePath, 'fingerprint'); log(`  English files: fingerprint recorded in the state (${fpNow.count} files, set ${fpNow.setHash.slice(0, 12)})`); }

    // 4. audio
    let built = null;
    const sayOrigin = fs.existsSync(path.join(work, 'tts-manifest.json')) ? Object.values(readJson(path.join(work, 'tts-manifest.json')).clips || {}).find((m) => m.standIn) : null;
    const usedStandIn = standIn || (sayOrigin && sayOrigin.standIn) || null;   // an import or reuse of stand-in clips stays labelled
    // what made the clips in use (a run with --backend none reuses them): the manifest's own record
    const madeBy = (() => { if (usedStandIn) return 'say'; if (backend && backend !== 'none') return backend; try { const v = [...new Set(Object.values(readJson(path.join(work, 'tts-manifest.json')).clips || {}).map((m) => m.backend))]; return v.length === 1 ? v[0] : v.join('+') || 'unknown'; } catch (e) { return 'unknown'; } })();
    const audioRoot = isEnglish ? output : path.join(output, lang);
    const clipSub = 'audio-segments/small';
    if (stages.has('audio') || stages.has('json') || stages.has('report')) {
      if (!clips.every((c) => fs.existsSync(path.join(originals, c.file)))) {
        // no audio yet (the narration waits for approval): a text-only tour file, whose empty audio block makes the engine run the
        // tour timed and silent (sound greyed) instead of inheriting the English narration
        if (!isEnglish && stages.has('json')) {
          const audio = { textOnly: true, note: 'No narration yet: the tour runs timed and silent in this language until its approved narration is generated (generate-approved-audio.mjs).', sources: [], segments: {}, clips: {}, clipVersions: {}, totalSeconds: null };
          const tj = tourJson({ english, lang, L, langName, state, audio, isEnglish, labels });
          const tourPath = path.join(output, `scope-tour.${lang}.json`);
          writeJson(tourPath, tj, { finalNewline: true });
          writeShim(path.join(output, `scope-tour.${lang}.js`), lang, tj);
          writeNarrationText(narrationTextFile(output, lang), narrationText(stops));
          log(`  tour files (text only, no audio yet): scope-tour.${lang}.json, scope-tour.${lang}.js, ${path.basename(narrationTextFile(output, lang))}`);
          summary.push({ ...rec, textOnly: true });
          continue;
        }
        warn(`the originals are not complete in ${originals}: run the speech stage first`); summary.push({ ...rec, error: 'no clips' }); continue;
      }
      built = buildAudio({ clips, originals, outDir: audioRoot, clipSub, workDir: work, gain: a['level-gain'] || 'auto', tolerance: +(a['level-tolerance'] || 1.5) });
      log(`  audio: ${clips.length} clips, ${built.total} s (English ${english.audio.totalSeconds} s); ${built.per.filter((p) => p.gainDb).length} clip(s) levelled before the track normalization`);
    }

    // 5. the duration the start dialog states ("It takes just under five minutes."): checked against this language's run
    const estRun = built ? built.total + runOverhead : null;
    rec.estimatedRunSeconds = estRun && round(estRun, 1);
    const band = (s) => (s <= 270 ? 'under 4.5 min' : s <= 300 ? 'just under 5 min' : s <= 330 ? 'about 5 to 5.5 min' : 'over 5.5 min');
    const halfMin = estRun ? Math.round(estRun / 30) : null;   // the statement is made to the nearest half minute
    const intro = state.display['modal.intro'];
    if (!isEnglish && built && stages.has('translate') && band(estRun) !== band(englishRun) && !usedStandIn && !dryRun && intro && intro.adjustedHalfMinutes !== halfMin) {
      const p = 'modal.intro';
      const sys = `You correct one sentence of the ${langName} start dialog of a guided tour. Return ONLY a JSON object {"intro": "..."}: the given ${langName} introduction with only its statement of how long the tour takes changed to fit the measured length, said naturally (round to the nearest half minute, e.g. "about five and a half minutes" in ${langName}). Keep every other word. No em-dash.`;
      const { answer } = await callClaude({ system: sys, payload: { intro: state.display[p].tr, englishIntro: english.modal.intro, englishRun: fmtSec(englishRun), thisRun: fmtSec(estRun) }, model: a['translator-model'] || 'claude-opus-5-5', effort: 'low', logFile: path.join(work, `usage-tour-${lang}.jsonl`), kind: 'intro-length', lang });
      if (answer && typeof answer.intro === 'string' && answer.intro.trim()) { state.display[p] = { ...state.display[p], tr: answer.intro, adjustedFor: fmtSec(estRun), adjustedHalfMinutes: halfMin }; writeJson(statePath, { ...readJson(statePath), display: state.display }); log(`  start dialog: length statement adjusted to the measured run (${fmtSec(estRun)})`); }
    }

    // 6. tour files (and the human-readable narration beside them)
    if (stages.has('json') && built) {
      const m4aRel = isEnglish ? 'scope-tour.m4a' : `${lang}/scope-tour.m4a`, mp3Rel = isEnglish ? 'scope-tour.mp3' : `${lang}/scope-tour.mp3`;
      const srcType = (base) => ((english.audio.sources || []).find((s) => String(s.src).split('?')[0] === base) || {}).type;
      const clipVersions = {}, clipsMap = {};
      for (const c of clips) {
        const b = c.file.replace(/\.mp3$/, '');
        clipsMap[c.id] = b;
        clipVersions[c.id] = clipTag(path.join(built.files.small.m4a, b + '.m4a'), path.join(built.files.small.mp3, b + '.mp3'));
      }
      const audio = {};
      for (const k of Object.keys(english.audio)) audio[k] = english.audio[k];   // the English key order
      audio.sources = [{ src: `${m4aRel}?v=${fileTag(built.files.m4a)}`, type: srcType('scope-tour.m4a') || 'audio/mp4; codecs="mp4a.40.2"' }, { src: `${mp3Rel}?v=${fileTag(built.files.mp3)}`, type: srcType('scope-tour.mp3') || 'audio/mpeg' }];
      audio.voice = usedStandIn ? `OFFLINE STAND-IN (${usedStandIn}), not ElevenLabs: test audio only` : `ElevenLabs voice ${gen.voice_id}${isEnglish ? '' : ' (' + gen.voice_name + ')'}, model ${gen.model_id}${madeBy === 'import' && !isEnglish ? '; clips imported' + (a['clips-origin'] ? ': ' + a['clips-origin'] : ' from the generation sheet') : ''}`;
      if (isEnglish && !usedStandIn && english.audio.voice) audio.voice = english.audio.voice;
      audio.segments = built.segs;
      audio.clipDir = isEnglish ? clipSub : `${lang}/${clipSub}`;
      audio.clipPadL = english.audio.clipPadL;
      audio.clips = clipsMap; audio.clipVersions = clipVersions; audio.totalSeconds = built.total;
      const tj = tourJson({ english, lang, L, langName, state, audio, isEnglish, labels });
      const tourPath = path.join(output, isEnglish ? 'scope-tour.json' : `scope-tour.${lang}.json`);
      writeJson(tourPath, tj, { finalNewline: isEnglish ? englishRaw.endsWith('\n') : true });
      if (!isEnglish) writeShim(path.join(output, `scope-tour.${lang}.js`), lang, tj);
      const spec = narrationSpec({ englishSpec, lang, langName, L, gen, cfg, clips, built, backend: madeBy, standIn: usedStandIn, state, brand, isEnglish, clipsOrigin: a['clips-origin'] });
      writeJson(path.join(output, isEnglish ? 'scope-tour-narration.json' : `scope-tour-narration.${lang}.json`), spec);
      writeNarrationText(narrationTextFile(output, lang), narrationText(stops));
      log(`  tour files: ${path.relative(output, tourPath)}${isEnglish ? '' : `, scope-tour.${lang}.js`}, ${isEnglish ? 'scope-tour-narration.json' : `scope-tour-narration.${lang}.json`}, ${path.basename(narrationTextFile(output, lang))}, ${path.relative(output, audioRoot) || '.'}/scope-tour.{m4a,mp3}, ${clips.length} × 2 per-stop clips${labels.length ? `; page labels applied: ${labels.map(([f, t]) => `"${f}" -> "${t}"`).join(', ')}` : ''}`);
    }

    // 7. report: durations, level against the English clips, formats, checks, the tagged lines
    if (stages.has('report') && built) {
      const lvl = levelReport({ clips, smallDir: path.join(audioRoot, clipSub), englishSmallDir: path.join(input, clipSub), englishCombined: { m4a: path.join(input, 'scope-tour.m4a'), mp3: path.join(input, 'scope-tour.mp3') }, combined: built.files, tolerance: +(a['level-tolerance'] || 1.5) });
      const enSeg = english.audio.segments;
      const rows = lvl.rows.map((r) => { const e = enSeg[r.id] ? round(enSeg[r.id][1] - enSeg[r.id][0], 3) : null; const ratio = e ? round(r.seconds / e, 2) : null; const flags = r.flags.slice(); if (ratio && !isEnglish && ratio > 1.35) flags.push(`${ratio} × the English length`); return { ...r, enSeconds: e, ratio, flags }; });
      const fm = [built.files.m4a, built.files.mp3, path.join(audioRoot, clipSub, 'm4a', clips[0].file.replace(/\.mp3$/, '.m4a')), path.join(audioRoot, clipSub, 'mp3', clips[0].file)].map((f) => ({ file: path.relative(output, f), ...probe(f) }));
      const checks = [];
      if (usedStandIn) checks.push(`The speech is an OFFLINE STAND-IN (${usedStandIn}): every stage after the speech was exercised, but the audio is not for publication. Generate the clips with ElevenLabs (API or the generation sheet) and run the pipeline again.`);
      if (Math.abs(lvl.deltaMedianLU) > 1) checks.push(`The per-stop level differs from English by ${lvl.deltaMedianLU} LU (median).`);
      if (lvl.combined && lvl.combined.lang.m4a.TP > -1.0) checks.push(`The combined track peaks at ${lvl.combined.lang.m4a.TP} dBTP (m4a); English: ${lvl.combined.en ? lvl.combined.en.m4a.TP : 'n/a'} dBTP.`);
      if (estRun > 300) checks.push(`The full narrated run is estimated at ${fmtSec(estRun)}, over five minutes (the style note asks to keep it under five).`);
      for (const r of rows) for (const f of r.flags) checks.push(`${r.n} ${r.id}: ${f}`);
      for (const f of state.flags || []) checks.push(`Listening check, ${f.id}: ${f.term}: ${f.note}`);
      if (rejected.length) checks.push(`Texts that failed the mechanical checks: ${rejected.join(', ')}.`);
      const nchk = checkNarration(clips0, Object.fromEntries(stops.map((s) => [s.id, s.text])), { cfg, brand, isEnglish, script: L.script });
      const tagged = taggedLines(stops).map((t) => ({ ...t, errors: (nchk.errs[t.id] || []).filter((m) => /tag|\[/.test(m)) }));
      const rep = { lang, at: new Date().toISOString(), backend: madeBy, standIn: usedStandIn, voice: `${gen.voice_name} (${gen.voice_id})`, model: gen.model_id, characters: rec.characters, creditsCharged: (() => { try { const m = readJson(path.join(work, 'tts-manifest.json')).clips; const v = clips.map((c) => m[c.id] && m[c.id].backend === 'elevenlabs' && m[c.id].characterCost).filter(Boolean); return v.length === clips.length ? v.reduce((s, x) => s + +x, 0) : null; } catch (e) { return null; } })(), totalSeconds: built.total, englishTotalSeconds: english.audio.totalSeconds, estimatedRunSeconds: round(estRun, 1), englishRunSeconds: englishRun, narrationRatioChars: isEnglish ? 1 : round(clips.reduce((s, c) => s + spokenChars(c.text), 0) / clips0.reduce((s, c) => s + spokenChars(c.text), 0), 3), level: { ...lvl, rows: undefined }, gains: built.per.filter((p) => p.gainDb).map((p) => ({ id: p.id, gainDb: p.gainDb, before: p.before.I })), formats: fm, rows, checks, tagged };
      writeJson(path.join(work, `report.${lang}.json`), rep);
      writeText(path.join(work, `report.${lang}.md`), reportMd({ lang, langName, rep }));
      rec.report = path.relative(output, path.join(work, `report.${lang}.md`));
      rec.totalSeconds = built.total; rec.levelDeltaLU = lvl.deltaMedianLU; rec.checks = checks.length;
      log(`  report: ${rec.report} (level ${lvl.medianI} LUFS, English ${lvl.englishMedianI} LUFS; ${checks.length} check(s) to look at; ${tagged.length} tagged line(s))`);
    }
    if ((stages.has('json') || stages.has('report')) && built) recordFp(lang, statePath, [...stages].filter((s) => s === 'json' || s === 'report').join('+'));
    summary.push(rec);
  }
  if (!dryRun) writeJson(path.join(output, 'i18n-work', `run-${new Date().toISOString().replace(/[:.]/g, '-')}.json`), { args: process.argv.slice(2).filter((x) => !/key/i.test(x)), scripts: scripts.name, englishSetHash: fpNow.setHash, summary });
  if (summary.some((s) => s.error)) return 1;
  if (typeof stoppedForClips !== 'undefined' && stoppedForClips) return 3;
  if (summary.some((s) => s.tts && s.tts.stopped)) return 4;
  if (summary.some((s) => s.tts && s.tts.refused)) return 5;
  return 0;
}

main().then((code) => process.exit(code || 0)).catch((e) => { console.error('error: ' + (e && e.message ? e.message : e)); process.exit(1); });

// The files a language produces: the generation sheet (for clips made elsewhere), the tour text with its audio block
// (scope-tour.<lang>.json and its file:// copy scope-tour.<lang>.js), the narration spec, and the report.
import fs from 'node:fs';
import path from 'node:path';
import { writeJson, writeText, round, fmtSec, readJson } from './common.mjs';
import { pyRound } from './audio.mjs';
import { applyLabels } from './scripts.mjs';
import { clipKey } from './tts.mjs';
import { narrationText, narrationTextFile, stopsOf, readApproval, checkApproval } from './narration.mjs';

// the English spec's trimmedSeconds: the length of the stop's segment in the combined track (update_tour_stop49.py)
const segLen = (sg) => pyRound(sg[1] - sg[0], 3);

export const INSTRUCTION = 'The tone of the narration should be natural, engaging, appropriately welcoming, professional and yet excited and have natural pauses, appropriately enunciating punctuation marks. Use this voice via Eleven labs API: https://elevenlabs.io/voices/lxYfHSkYm1EzQzGhdbfc (ElevenLabs Voice ID: lxYfHSkYm1EzQzGhdbfc)';

const voiceLink = (id) => `https://elevenlabs.io/voices/${id}`;

// ASTRA_TOUR_SHEET_FRESHNESS_20261218
export function renderSheet({ lang, langName, clips, gen, cfg, standIn }) {
  const chars = clips.reduce((a, c) => a + c.text.length, 0);
  const json = {
    lang, language: langName, model_id: gen.model_id, voice_id: gen.voice_id, voice_name: gen.voice_name, voice_link: voiceLink(gen.voice_id),
    language_code: gen.language_code, output_format: gen.output_format, voice_settings: 'none (eleven_v4 takes tone from the audio tags and punctuation in each line)',
    instruction: INSTRUCTION, characters: chars,
    clips: clips.map((c) => ({ n: c.n, id: c.id, file: c.file, onScreenTitle: c.title, text: c.text, characters: c.text.length })),
  };

  const L = [];
  L.push(`# S.C.O.P.E. guided tour narration: ${langName} (${lang}) generation sheet`, '');
  L.push(`- Model: \`${gen.model_id}\``);
  L.push(`- Voice: ${gen.voice_name} (\`${gen.voice_id}\`, ${voiceLink(gen.voice_id)})`);
  L.push(`- Language code: \`${gen.language_code}\``);
  L.push(`- Output: \`${gen.output_format}\` (MP3, 44.1 kHz, 128 kb/s, mono: the format of the English originals)`);
  L.push('- Voice settings: none. eleven_v4 takes its tone from the audio tags in square brackets and from the punctuation of each line.');
  L.push(`- ${clips.length} clips, ${chars} characters in all: about $${(chars * 0.08 / 1000).toFixed(2)} at the API price of $0.08 per 1,000 characters; on a subscription plan the credits follow the plan's rate per character.`, '');
  L.push('The narration follows the owner\'s instruction, written for the English tour and kept for every language:', '');
  L.push(`> "${INSTRUCTION}"`, '');
  L.push('For this language the instruction is carried by the text itself (the tags, the punctuation and the word choice) and by the voice named above; the voice in the quotation is the English one.', '');
  L.push('## How to use this sheet', '');
  L.push('1. Generate each line below as its own clip, with exactly the text in its box (tags and IPA spellings included), the model, voice and language code above, and no voice settings. Do not merge lines: the tour plays each stop separately.');
  L.push('2. Save every clip under its file name (`NN-id.mp3`) in one folder. If a take sounds wrong (a misread word, a flat or rushed delivery), generate it again and keep the better take.');
  L.push(`3. Run the pipeline on that folder: \`node tour-i18n.mjs --input <tour folder> --output <output folder> --lang ${lang} --clips-dir <that folder>\`. It trims, levels, encodes and times the clips and writes the tour files.`, '');
  L.push('In a Claude app chat with the ElevenLabs connector, a request such as the following works: "Create a flow and, for each numbered line of this sheet, generate speech with model ' + gen.model_id + ', voice_id ' + gen.voice_id + ' and language_code ' + gen.language_code + ', one generation per line, leaving voice settings out; give me each result with its file name." Download each result and rename it to the file name of its line.', '');
  if (standIn) L.push(`> Note: the audio now in this language's tour files was made by an offline stand-in (${standIn}) to test the pipeline. It is not for publication.`, '');
  L.push('## Lines', '');
  for (const c of clips) {
    L.push(`### ${String(c.n).padStart(2, '0')}. ${c.title || c.id}  (\`${c.file}\`, ${c.text.length} characters)`, '');
    L.push('```text', c.text, '```', '');
  }
  return { json, markdown: L.join('\n'), characters: chars };
}

export function writeSheet(options) {
  const { dir, lang } = options;
  const rendered = renderSheet(options);
  const sheetJson = path.join(dir, `generation-sheet.${lang}.json`);
  const sheetMd = path.join(dir, `generation-sheet.${lang}.md`);
  writeJson(sheetJson, rendered.json);
  writeText(sheetMd, rendered.markdown);
  return { sheetMd, sheetJson, characters: rendered.characters };
}

// The tour text of a language: the English file's structure with the translated texts and the language's own audio block.
// labels: the termbase's page labels (scripts-v2 resources.labels), applied to the on-screen text as the builder applies them to the
// page, so that a tooltip names a control exactly as the page prints it.
export function tourJson({ english, lang, L, langName, state, audio, isEnglish, labels = [] }) {
  const t = (p, fallback) => (state.display[p] && typeof state.display[p].tr === 'string' ? (isEnglish ? state.display[p].tr : applyLabels(state.display[p].tr, labels)) : fallback);
  const out = {};
  if (isEnglish) out._readme = english._readme;
  else {
    out._readme = [
      `${langName || L.name} text of the S.C.O.P.E. guided tour, made from scope-tour.json (English) by the tour pipeline (tour-i18n.mjs). The tour engine reads this file on a page whose <html lang> is ${L.htmlLang}; on any other page it reads scope-tour.json.`,
      'Do not edit this file by hand: a later run of the pipeline rewrites it. Correct a text in the pipeline\'s translation state (status "reviewed"), or correct the English and run the pipeline again; it retranslates only what changed.',
      '"pageMatch" holds the words the tour types or looks for on the translated page (the demo preset\'s search text); "audio" points at this language\'s narration under ' + lang + '/.',
    ];
    out.lang = lang; out.htmlLang = L.htmlLang; out.dir = L.dir || 'ltr';
  }
  out.version = english.version;
  out.demoPreset = english.demoPreset;
  if (!isEnglish && state.pageMatch && Object.keys(state.pageMatch).length) out.pageMatch = state.pageMatch;
  out.modal = {}; for (const k of Object.keys(english.modal)) out.modal[k] = t(`modal.${k}`, english.modal[k]);
  out.ui = {}; for (const k of Object.keys(english.ui)) out.ui[k] = t(`ui.${k}`, english.ui[k]);
  out.steps = {};
  for (const [id, s] of Object.entries(english.steps)) {
    const o = { title: t(`steps.${id}.title`, s.title), text: t(`steps.${id}.text`, s.text) };
    if (s.tip) o.tip = { label: t(`steps.${id}.tip.label`, s.tip.label), text: t(`steps.${id}.tip.text`, s.tip.text) };
    o.narration = (state.narration[id] && state.narration[id].tr) || s.narration;
    out.steps[id] = o;
  }
  out.audio = audio;
  return out;
}

export function writeShim(p, lang, obj) {
  writeText(p, `/*! S.C.O.P.E. guided tour text (${lang}), made by tour-i18n.mjs from scope-tour.${lang}.json: the copy the tour reads in a calculator opened as a file (file://), where it cannot fetch JSON */\n(window.ScopeTourContent = window.ScopeTourContent || {})[${JSON.stringify(lang)}] = ${JSON.stringify(obj)};\n`);
}

export function narrationSpec({ englishSpec, lang, langName, L, gen, cfg, clips, built, backend, standIn, state, brand, isEnglish, clipsOrigin }) {
  if (isEnglish) {
    const spec = JSON.parse(JSON.stringify(englishSpec));
    for (const c of spec.clips) {
      const p = built.per.find((x) => x.id === c.id);
      c.generatedSeconds = p.generatedSeconds; c.trimmedSeconds = segLen(built.segs[c.id]); c.segmentInTourAudio = built.segs[c.id];
    }
    return spec;
  }
  const rules = (cfg.pronunciation || []).map((r) => ({ write: r.write, not: r.term, why: r.why }));
  rules.unshift({ write: brand, not: 'SCOPE, S.C.O.P.E.', why: 'The product name is said as the English word "scope" in every language; eleven_v4 reads IPA written between slashes. Dotted letters make the voice spell it out.' });
  rules.push({ write: 'numbers in words', not: 'digits, %, +, −', why: 'Numbers and percentages are written as a speaker says them, with the language\'s agreement; symbols are skipped or misread.' });
  return {
    _readme: [
      `Narration spec of the ${langName} guided tour, one entry per tour stop, in tour order, made by tour-i18n.mjs from the English spec (scope-tour-narration.json).`,
      '"text" is exactly what was sent to the speech model for that clip; it is also steps.<id>.narration in scope-tour.' + lang + '.json.',
      'To change a line: correct it in the pipeline\'s translation state (or the English line) and run the pipeline again: it regenerates only the clips whose text changed, then re-times the whole track.',
    ],
    generation: {
      provider: backend === 'say' ? `OFFLINE STAND-IN (${standIn}); NOT ElevenLabs; regenerate with ElevenLabs before publication` : 'ElevenLabs (Text to Speech)',
      route: backend === 'elevenlabs' ? 'API: POST /v1/text-to-speech/{voice_id}' : backend === 'import' ? `clips generated elsewhere from the generation sheet and imported with --clips-dir${clipsOrigin ? ': ' + clipsOrigin : ''}` : backend,
      model_id: gen.model_id, voice_id: gen.voice_id, voice_name: gen.voice_name, voice_link: `https://elevenlabs.io/voices/${gen.voice_id}`,
      language_code: gen.language_code, output_format: gen.output_format,
      voice_settings: 'Model defaults. eleven_v4 has no stability/similarity/style sliders in this use; tone is steered by the inline audio tags and punctuation in each line.',
      one_clip_per_stop: 'Each line is its own clip.',
      instruction: INSTRUCTION,
      audio_tags_language: 'Tags stay in English ([warmly], [excited]) inside the ' + langName + ' text: the model reads English tags in every language (ElevenLabs\' own Spanish examples write them so).',
    },
    style: englishSpec.style,
    pronunciation: rules,
    listening_checks: (state.flags || []).map((f) => ({ id: f.id, term: f.term, note: f.note })),
    rebuild: { script: 'internationalization/tour-i18n/tour-i18n.mjs', usage: `node tour-i18n.mjs --input <tour folder> --output <output folder> --lang ${lang} [--clips-dir <folder>]` },
    clips: clips.map((c) => {
      const p = built.per.find((x) => x.id === c.id);
      const o = { n: c.n, id: c.id, file: c.file, onScreenTitle: c.title, text: c.text, generatedSeconds: p.generatedSeconds, trimmedSeconds: segLen(built.segs[c.id]), segmentInTourAudio: built.segs[c.id] };
      if (p.gainDb) o.levelGainDb = p.gainDb;
      return o;
    }),
    changes: [{ date: new Date().toISOString().slice(0, 10), what: `Made by tour-i18n.mjs (${backend}${standIn ? ', ' + standIn : ''}): ${clips.length} clips, ${round(built.total, 2)} s.` }],
  };
}

export function reportMd({ lang, langName, rep }) {
  const L = [];
  L.push(`# Tour audio report: ${langName} (${lang})`, '');
  L.push(`- Speech: ${rep.backend}${rep.standIn ? ` (OFFLINE STAND-IN: ${rep.standIn}; not for publication)` : ''}; voice ${rep.voice}; model ${rep.model}.`);
  L.push(`- Characters sent or to send to the speech model: ${rep.characters}${rep.creditsCharged != null ? `; credits charged by ElevenLabs for the clips in use (their character-cost headers): ${rep.creditsCharged}` : ''}.`);
  L.push(`- Total narration: ${rep.totalSeconds} s (${fmtSec(rep.totalSeconds)}); English ${rep.englishTotalSeconds} s. Estimated full narrated run: ${fmtSec(rep.estimatedRunSeconds)} (English: ${fmtSec(rep.englishRunSeconds)}).`);
  L.push(`- Level: per-stop clips median ${rep.level.medianI} LUFS against the English median ${rep.level.englishMedianI} LUFS (difference ${rep.level.deltaMedianLU} LU; English range ${rep.level.englishRangeI.join(' to ')} LUFS). Combined track: ${rep.level.combined ? `${rep.level.combined.lang.m4a.I} LUFS, true peak ${rep.level.combined.lang.m4a.TP} dBTP (m4a); English ${rep.level.combined.en ? rep.level.combined.en.m4a.I + ' LUFS, ' + rep.level.combined.en.m4a.TP + ' dBTP' : 'n/a'}` : 'n/a'}.`);
  L.push(`- Clips given a level gain before the track normalization (more than ${rep.level.tolerance} LU from the language's median): ${rep.gains.length ? rep.gains.map((g) => `${g.id} ${g.gainDb > 0 ? '+' : ''}${g.gainDb} dB`).join(', ') : 'none'}.`);
  L.push(`- Formats: ${rep.formats.map((f) => `${f.file}: ${f.codec}${f.profile && f.profile !== 'unknown' ? ' ' + f.profile : ''}, ${f.sampleRate} Hz, ${f.channels} ch, ${Math.round(f.bitRate / 1000)} kb/s`).join('; ')}.`);
  if (rep.checks.length) { L.push('', '## Checks to look at', ''); for (const c of rep.checks) L.push(`- ${c}`); }
  if (rep.tagged) {
    L.push('', '## Audio tags', '', `${rep.tagged.length} tagged line(s). Each tag must come from the allowed list, stand at the start of the line or of a sentence or clause, before the words whose delivery it sets, in this language's word order, and that clause must carry the tone the tag names.`, '');
    for (const t of rep.tagged) L.push(`- ${t.n}. ${t.text}${t.errors && t.errors.length ? `  (check: ${t.errors.join('; ')})` : ''}`);
  }
  L.push('', '## Per stop', '', '| # | Stop | Seconds | English | Ratio | Level (LUFS) | True peak (dBTP) | Notes |', '|---|---|---|---|---|---|---|---|');
  for (const r of rep.rows) L.push(`| ${r.n} | ${r.id} | ${r.seconds} | ${r.enSeconds ?? ''} | ${r.ratio ?? ''} | ${r.I} | ${r.TP} | ${(r.flags || []).join('; ')} |`);
  return L.join('\n') + '\n';
}

// What a later run would change in the files a language already has (a dry run reports it; nothing is written):
//   the tour file's text and page words against the state (audio block aside), its clip map against the English, the narration
//   spec's lines, the clips whose text, voice or model differs from the speech manifest, the human-readable file, the approval.
export function outputStaleness({ output, lang, isEnglish, english, englishSpec, state, L, langName, labels, clips, work, gen, cfg, standIn }) {
  const out = [];
  // One renderer supplies both writing and checking; no speech or file writes here.
  const sheet = renderSheet({ lang, langName, clips, gen, cfg, standIn });
  for (const [ext, expected] of [['json', JSON.stringify(sheet.json, null, 2) + '\n'], ['md', sheet.markdown]]) {
    const file = path.join(work, `generation-sheet.${lang}.${ext}`);
    if (!fs.existsSync(file)) out.push({ what: path.basename(file), stale: 'missing (sheet, narration-text and json stages write it)' });
    else if (fs.readFileSync(file, 'utf8') !== expected) out.push({ what: path.basename(file), stale: 'differs from the current narration, titles or generation settings' });
  }
  const tourPath = path.join(output, isEnglish ? 'scope-tour.json' : `scope-tour.${lang}.json`);
  if (!fs.existsSync(tourPath)) out.push({ what: path.basename(tourPath), stale: 'missing (the json stage writes it)' });
  else {
    const have = readJson(tourPath);
    const would = tourJson({ english, lang, L, langName, state, audio: have.audio, isEnglish, labels });
    const diff = [];
    const walk = (a, b, p) => {
      if (p === 'audio' || p === '_readme') return;
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], p ? `${p}.${k}` : k); return; }
      if (JSON.stringify(a) !== JSON.stringify(b)) diff.push({ path: p, have: a, would: b });
    };
    walk(have, would, '');
    for (const d of diff) out.push({ what: `${path.basename(tourPath)} ${d.path}`, stale: `differs from the state (${JSON.stringify(d.have)} -> ${JSON.stringify(d.would)})` });
    const enIds = Object.keys(english.steps), clipMap = (have.audio && have.audio.clips) || {};
    if (Object.keys(clipMap).join() !== enIds.join() || enIds.some((id) => english.audio.clips && clipMap[id] !== english.audio.clips[id])) out.push({ what: `${path.basename(tourPath)} audio.clips`, stale: 'the clip names or order differ from the English tour (the audio and json stages remake them)' });
    if (have.audio && english.audio && have.audio.clipPadL !== english.audio.clipPadL) out.push({ what: `${path.basename(tourPath)} audio.clipPadL`, stale: `${have.audio.clipPadL} against the English ${english.audio.clipPadL}` });
  }
  if (!isEnglish) {
    const specPath = path.join(output, `scope-tour-narration.${lang}.json`);
    if (fs.existsSync(specPath)) {
      const sp = readJson(specPath), byId = new Map((sp.clips || []).map((c) => [c.id, c]));
      for (const c of clips) if (!byId.has(c.id) || byId.get(c.id).text !== c.text) out.push({ what: `${path.basename(specPath)} clip ${c.n} ${c.id}`, stale: 'its text differs from the state\'s line' });
      if (JSON.stringify(sp.style) !== JSON.stringify(englishSpec.style)) out.push({ what: `${path.basename(specPath)} style`, stale: 'differs from the English spec\'s style' });
    }
  }
  const manPath = path.join(work, 'tts-manifest.json');
  if (fs.existsSync(manPath)) {
    const man = readJson(manPath).clips || {};
    const regen = clips.filter((c) => !man[c.id] || man[c.id].key !== clipKey(c));
    for (const c of regen) {
      const m = man[c.id];
      const why = !m ? 'no clip recorded' : m.text !== c.text ? 'the line differs from the one spoken' : m.voice_id !== c.voice_id ? `voice ${m.voice_id} in the manifest, ${c.voice_id} now` : m.model_id !== c.model_id ? `model ${m.model_id} in the manifest, ${c.model_id} now` : 'its settings differ';
      out.push({ what: `clip ${c.file}`, stale: `a speech run would regenerate it: ${why}`, audio: true });
    }
  } else if (!isEnglish) out.push({ what: 'tts-manifest.json', stale: 'missing: no clip generated yet' });
  const stops = stopsOf(englishSpec, state);
  if (stops.every((s) => typeof s.text === 'string')) {
    const hr = narrationTextFile(output, lang);
    const text = narrationText(stops);
    if (!fs.existsSync(hr)) out.push({ what: path.basename(hr), stale: 'missing (the narration-text and json stages write it)' });
    else if (fs.readFileSync(hr, 'utf8') !== text) out.push({ what: path.basename(hr), stale: 'differs from the state\'s lines' });
    const ap = checkApproval(readApproval(work), stops);
    out.push({ what: 'narration approval', stale: ap.ok ? null : ap.reason + (ap.changed.length ? `; changed stops: ${ap.changed.map((c) => c.n).join(', ')}` : ''), info: ap.ok ? ap.reason : null });
  }
  return out;
}

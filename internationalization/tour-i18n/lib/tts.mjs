// The speech stage: one original clip per stop, NN-<id>.mp3, from one of three sources.
//   elevenlabs  POST /v1/text-to-speech/{voice_id} (the key from ELEVENLABS_API_KEY or ~/.config/elevenlabs/api_key; never printed)
//   import      clips generated elsewhere (for example in a Claude app chat with the ElevenLabs connector, from the generation sheet),
//               read from --clips-dir under the sheet's file names
//   say         the offline stand-in: macOS `say` rendered to the same format, only to test the later stages without ElevenLabs
// A manifest records what made each clip (text, voice, model, format, language code), so an unchanged clip is never generated again.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { run, sha256, sha256File, readJson, writeJson, log, warn, pool } from './common.mjs';
import { probe } from './audio.mjs';

// ELEVENLABS_API_BASE exists for the offline test of this module (tests/test-elevenlabs-mock.mjs); leave it unset
export const API = process.env.ELEVENLABS_API_BASE || 'https://api.elevenlabs.io';

// The API key: the environment first, then the file. Returns null when neither exists. The key is never logged or written.
export function apiKey() {
  const env = process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim();
  if (env) return { key: env, source: 'ELEVENLABS_API_KEY' };
  const f = path.join(os.homedir(), '.config', 'elevenlabs', 'api_key');
  try { const k = fs.readFileSync(f, 'utf8').trim(); if (k) return { key: k, source: '~/.config/elevenlabs/api_key' }; } catch (e) { /* none */ }
  return null;
}

export const clipKey = (c) => sha256(JSON.stringify([c.text, c.voice_id, c.model_id, c.output_format, c.language_code, c.seed ?? null])).slice(0, 16);

// The account's remaining characters (GET /v1/user/subscription), or null.
export async function subscription(key) {
  try {
    const r = await fetch(`${API}/v1/user/subscription`, { headers: { 'xi-api-key': key } });
    if (!r.ok) return { error: `HTTP ${r.status}` };
    const j = await r.json();
    return { tier: j.tier, character_count: j.character_count, character_limit: j.character_limit, remaining: j.character_limit - j.character_count, next_reset_unix: j.next_character_count_reset_unix };
  } catch (e) { return { error: String(e.message || e) }; }
}

async function elevenOne(key, c, outFile) {
  const url = `${API}/v1/text-to-speech/${encodeURIComponent(c.voice_id)}?output_format=${encodeURIComponent(c.output_format)}`;
  const body = { text: c.text, model_id: c.model_id };
  if (c.language_code) body.language_code = c.language_code;
  if (c.seed != null) body.seed = c.seed;
  for (let attempt = 0; attempt < 4; attempt++) {
    let r;
    try {
      r = await fetch(url, { method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    } catch (e) { if (attempt < 3) { await new Promise((res) => setTimeout(res, 3000 * (attempt + 1))); continue; } throw e; }
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(outFile, buf);
      return { requestId: r.headers.get('request-id') || r.headers.get('x-request-id') || null, characterCost: r.headers.get('character-cost') || null };
    }
    const detail = (await r.text()).slice(0, 600);
    // 429 (too many requests or concurrent requests) and 5xx: wait and retry; anything else is a mistake to fix, not to repeat
    if ((r.status === 429 || r.status >= 500) && attempt < 3) { await new Promise((res) => setTimeout(res, 5000 * (attempt + 1))); continue; }
    throw new Error(`ElevenLabs HTTP ${r.status} for ${path.basename(outFile)}: ${detail}`);
  }
  throw new Error('ElevenLabs: no answer after four attempts');
}

// The stand-in: strip what `say` cannot read (audio tags; IPA becomes the word it spells, from the pronunciation table), render
// AIFF 44.1 kHz, encode MP3 128 kb/s mono like the ElevenLabs default output.
function sayText(text, ipaMap) {
  let t = String(text).replace(/\[[^\]]*\]/g, ' ');
  t = t.replace(/\/([^/\s][^/]*)\//g, (m, ipa) => (ipaMap[ipa] || ipaMap['/' + ipa + '/'] || ipa.replace(/[ˈˌː.]/g, '')));
  return t.replace(/\s+/g, ' ').trim();
}
function sayOne(c, outFile, voice, ipaMap) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tour-i18n-say-'));
  try {
    const aiff = path.join(tmp, 'x.wav'), txt = path.join(tmp, 'x.txt');
    fs.writeFileSync(txt, sayText(c.text, ipaMap));
    run('say', ['-v', voice, '-o', aiff, '--file-format=WAVE', '--data-format=LEI16@44100', '-f', txt]);
    run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', aiff, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', outFile]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

// The clips a speech run would make: those whose manifest entry is missing, made from other text, voice, model, format, language
// code or seed, made by another backend, or whose file is gone. An unchanged clip is never made (or paid for) twice.
export function planClips({ backend, clips, originals, manifestPath, force }) {
  const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : { clips: {} };
  const need = clips.filter((c) => {
    const m = manifest.clips[c.id], f = path.join(originals, c.file);
    if (backend === 'import') return true;
    return force || !m || m.key !== clipKey(c) || !fs.existsSync(f) || m.backend !== backend;
  });
  return { manifest, need, characters: need.reduce((a, c) => a + c.text.length, 0) };
}

// Generate or import the originals. clips: [{ n, id, file, text, voice_id, model_id, output_format, language_code, seed }]
export async function makeClips({ backend, clips, originals, manifestPath, clipsDir, sayVoice, ipaMap = {}, maxChars, force, concurrency = 2, dryRun }) {
  if (!dryRun) fs.mkdirSync(originals, { recursive: true });
  const { manifest, need, characters: chars } = planClips({ backend, clips, originals, manifestPath, force });
  const result = { backend, toMake: need.length, characters: chars, made: 0, skipped: clips.length - need.length };
  if (backend === 'elevenlabs') {
    log(`  speech: ${need.length} of ${clips.length} clips to generate, ${chars} characters (limit for this run: ${maxChars})`);
    if (dryRun) return result;
    if (chars > maxChars) { result.stopped = `the job needs ${chars} characters, above the limit of ${maxChars} (--max-chars): nothing was generated`; warn(result.stopped); return result; }
    const k = apiKey();
    if (!k) throw new Error('no ElevenLabs key: set ELEVENLABS_API_KEY or write the key to ~/.config/elevenlabs/api_key (or use --clips-dir for clips generated elsewhere)');
    const sub = await subscription(k.key);
    result.subscriptionBefore = sub;
    if (sub && Number.isFinite(sub.remaining)) log(`  ElevenLabs account: ${sub.remaining} characters left this period (tier ${sub.tier})`);
    if (sub && Number.isFinite(sub.remaining) && sub.remaining < chars) { result.stopped = `the account has ${sub.remaining} characters left, the job needs ${chars}: nothing was generated`; warn(result.stopped); return result; }
    await pool(need, concurrency, async (c) => {
      const out = path.join(originals, c.file);
      const info = await elevenOne(k.key, c, out);
      const p = probe(out);
      manifest.clips[c.id] = { file: c.file, key: clipKey(c), backend, text: c.text, voice_id: c.voice_id, model_id: c.model_id, output_format: c.output_format, language_code: c.language_code, seed: c.seed ?? null, sha256: sha256File(out), seconds: +p.duration.toFixed(2), codec: p.codec, sampleRate: p.sampleRate, channels: p.channels, bitRate: p.bitRate, ...info, at: new Date().toISOString() };
      result.made++;
      log(`    ${c.file}  ${p.duration.toFixed(2)} s`);
      writeJson(manifestPath, manifest);
    });
    result.subscriptionAfter = await subscription(k.key);   // the account's count can lag: the character-cost headers are exact
  } else if (backend === 'import') {
    if (!clipsDir) throw new Error('--clips-dir is required for the import route');
    const missing = clips.filter((c) => !fs.existsSync(path.join(clipsDir, c.file)));
    if (missing.length) throw new Error(`--clips-dir ${clipsDir} lacks ${missing.length} clip(s): ${missing.slice(0, 8).map((c) => c.file).join(', ')}${missing.length > 8 ? ' …' : ''}`);
    if (dryRun) { log(`  speech: ${clips.length} clips would be imported from ${clipsDir}`); return result; }
    for (const c of clips) {
      const src = path.join(clipsDir, c.file), out = path.join(originals, c.file);
      if (path.resolve(src) !== path.resolve(out)) fs.copyFileSync(src, out);
      const p = probe(out);
      if (!(p.duration > 0.3)) throw new Error(`${c.file}: ${p.duration} s, not a narration clip`);
      if (p.sampleRate !== 44100) warn(`${c.file}: ${p.sampleRate} Hz (the English originals are 44.1 kHz); it is resampled`);
      const prev = manifest.clips[c.id];
      const changed = !prev || prev.sha256 !== sha256File(out);
      const keepStandIn = prev && !changed && prev.standIn ? { standIn: prev.standIn } : {};
      manifest.clips[c.id] = { file: c.file, key: clipKey(c), backend, text: c.text, voice_id: c.voice_id, model_id: c.model_id, output_format: c.output_format, language_code: c.language_code, sha256: sha256File(out), seconds: +p.duration.toFixed(2), codec: p.codec, sampleRate: p.sampleRate, channels: p.channels, bitRate: p.bitRate, importedFrom: path.basename(path.resolve(clipsDir)), ...keepStandIn, at: changed ? new Date().toISOString() : prev.at };
      if (changed) result.made++;
    }
    log(`  speech: ${clips.length} clips imported from ${clipsDir} (${result.made} new or changed)`);
    writeJson(manifestPath, manifest);
  } else if (backend === 'say') {
    if (!sayVoice) throw new Error('the stand-in backend needs a macOS voice for this language (--say-voice <lang>=<voice>)');
    log(`  speech (OFFLINE STAND-IN, macOS say -v ${sayVoice}, never deployed): ${need.length} clips`);
    if (dryRun) return result;
    for (const c of need) {
      const out = path.join(originals, c.file);
      sayOne(c, out, sayVoice, ipaMap);
      const p = probe(out);
      manifest.clips[c.id] = { file: c.file, key: clipKey(c), backend, standIn: `macOS say -v ${sayVoice}`, text: c.text, voice_id: c.voice_id, model_id: c.model_id, output_format: c.output_format, language_code: c.language_code, sha256: sha256File(out), seconds: +p.duration.toFixed(2), codec: p.codec, sampleRate: p.sampleRate, channels: p.channels, bitRate: p.bitRate, at: new Date().toISOString() };
      result.made++;
    }
    writeJson(manifestPath, manifest);
  } else if (backend === 'none') {
    const missing = clips.filter((c) => !fs.existsSync(path.join(originals, c.file)));
    if (missing.length) throw new Error(`no speech backend and ${missing.length} original clip(s) missing in ${originals}`);
    log('  speech: none generated (--backend none); the originals already in the work folder are used');
  } else throw new Error('unknown backend ' + backend);
  result.manifest = manifest;
  return result;
}

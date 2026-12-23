#!/usr/bin/env node
// Narration audio for approved languages only (#751). The owner reads each language's human-readable narration
// (human-readable-narration.<lang>.txt, written by tour-i18n.mjs --stages narration-text or by its json stage), approves it, and only
// then is audio made through the ElevenLabs API: first a voice test (stops 1, 22 and 50 in the default voice and in every alternate
// voice of config/languages.json), then, once a voice is chosen with --voice <lang>=<id>, the full run.
//
//   node generate-approved-audio.mjs --input <tour> --output <out> --approve it --by "Name"        write the approval from the current text
//   node generate-approved-audio.mjs --input <tour> --output <out> --lang it,fr,ja                   status: approval and what each job costs
//   node generate-approved-audio.mjs --input <tour> --output <out> --lang it,fr,ja --voice-test      the three lines in each voice
//   node generate-approved-audio.mjs --input <tour> --output <out> --lang it --voice it=<id> --full  every clip, then audio, json, report
//
// Before any request it prints the characters and credits of the whole job, reads the account's remaining credits, and stops if the
// job exceeds --max-chars or the account. A clip already made with the same text, voice and model is never paid for again (the speech
// manifest; a voice-test clip of the chosen voice is reused by the full run). The key is read only from ELEVENLABS_API_KEY or
// ~/.config/elevenlabs/api_key, never printed, copied or written.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs, readJson, writeJson, log, warn, sha256File } from './lib/common.mjs';
import { resolveScripts, loadLangs, englishName } from './lib/scripts.mjs';
import { englishState, checkNarration } from './lib/translate.mjs';
import { apiKey, subscription, planClips, clipKey } from './lib/tts.mjs';
import { narrationText, narrationTextFile, stopsOf, readApproval, makeApproval, checkApproval, approvalLines, approvalFile, taggedReport } from './lib/narration.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOUR = path.join(HERE, 'tour-i18n.mjs');
const HELP = `Narration audio for approved languages only (generate-approved-audio.mjs)

  Approve (after reading <output>/human-readable-narration.<lang>.txt):
    node generate-approved-audio.mjs --input <tour> --output <out> --approve <lang>[,<lang>...] --by "<name>" [--despite-checks]
  Status and cost, no request:
    node generate-approved-audio.mjs --input <tour> --output <out> --lang <codes>
  Voice test (stops 1, 22, 50 in the default and every alternate voice; <out>/voice-test/<voice>/<lang>/NN-id.mp3):
    node generate-approved-audio.mjs --input <tour> --output <out> --lang <codes> --voice-test [--stops 1,22,50]
  Full run in the chosen voice (every clip, then the audio, json and report stages of tour-i18n.mjs):
    node generate-approved-audio.mjs --input <tour> --output <out> --lang <codes> --voice <lang>=<id> ... --full

  --max-chars N     refuse a job (all languages and voices of this call) above N characters (default 20000)
  --dry-run         print the plan, the approval and the account check, and stop (no speech request, no file written)
  --model ID        speech model (default eleven_v4)

Exit codes: 0 done; 1 a run failed; 2 wrong arguments; 4 refused: above --max-chars or the account's remaining credits;
5 refused: a narration is not approved, or changed after its approval (the changed stops are named).
`;

const kv = (list) => { const o = {}; for (const x of [].concat(list || [])) { const [k, ...r] = String(x).split('='); if (k && r.length) o[k.trim()] = r.join('=').trim(); } return o; };
const csv = (x) => [].concat(x || []).flatMap((v) => String(v).split(',')).map((v) => v.trim()).filter(Boolean);
const slug = (name) => String(name).split(/ - | \(/)[0].normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'voice';

async function main() {
  const a = parseArgs(process.argv.slice(2), ['lang', 'voice', 'approve']);
  if (a.help || a.h) { console.log(HELP); return 0; }
  if (!a.input || !a.output) { console.error(HELP); console.error('error: --input and --output are required'); return 2; }
  const input = path.resolve(a.input), output = path.resolve(a.output);
  const conf = readJson(path.join(HERE, 'config', 'languages.json'));
  const scripts = resolveScripts(path.join(HERE, '..'));
  if (!scripts) { console.error('error: cannot find ../scripts-v2 or ../scripts-v1 (the language table)'); return 2; }
  const LANGS = await loadLangs(scripts);
  const english = readJson(path.join(input, 'scope-tour.json'));
  const spec = readJson(path.join(input, 'scope-tour-narration.json'));
  const clips0 = spec.clips.slice().sort((x, y) => x.n - y.n);
  const model = a.model || conf.defaults.model_id, fmt = conf.defaults.output_format, brand = conf.defaults.brand_ipa;
  const maxChars = +(a['max-chars'] || 20000);
  const dryRun = !!a['dry-run'];
  const rate = conf.defaults.credits_per_character_measured || null;

  const workOf = (lang) => path.join(output, 'i18n-work', lang);
  const stateOf = (lang) => {
    if (lang === 'en') return englishState(english, spec);
    const p = path.join(workOf(lang), 'translation-state.json');
    if (!fs.existsSync(p)) throw new Error(`no translation state for ${lang} in ${path.relative(process.cwd(), workOf(lang)) || '.'}: run tour-i18n.mjs --stages translate first`);
    return readJson(p);
  };
  const check = (lang) => {
    if (!LANGS[lang] || !conf.languages[lang]) throw new Error(`unknown language ${lang}`);
    return { L: LANGS[lang], cfg: conf.languages[lang], state: stateOf(lang) };
  };

  // ---- approve
  if (a.approve) {
    const by = typeof a.by === 'string' ? a.by.trim() : '';
    if (!by) { console.error('error: --approve needs --by "<the reviewer\'s name>"'); return 2; }
    let code = 0;
    for (const lang of csv(a.approve)) {
      const { L, cfg, state } = check(lang);
      const stops = stopsOf(spec, state);
      if (stops.some((s) => typeof s.text !== 'string')) { warn(`${lang}: the narration is incomplete: not approved`); code = 5; continue; }
      const text = narrationText(stops), file = narrationTextFile(output, lang);
      log(`\n== ${lang} (${englishName(lang, L)})`);
      if (!fs.existsSync(file)) { warn(`${lang}: ${file} does not exist: write it (tour-i18n.mjs --stages narration-text), read it, then approve. Not approved.`); code = 5; continue; }
      if (fs.readFileSync(file, 'utf8') !== text) { warn(`${lang}: ${path.basename(file)} differs from the current narration (the state changed after it was written): write it again, read it again, then approve. Not approved.`); code = 5; continue; }
      const chk = checkNarration(clips0, Object.fromEntries(stops.map((s) => [s.id, s.text])), { cfg, brand, isEnglish: lang === 'en', script: L.script });
      const fails = Object.entries(chk.errs);
      if ((fails.length || chk.tourErrs.length) && !a['despite-checks']) {
        warn(`${lang}: ${fails.length} line(s) fail the mechanical checks${chk.tourErrs.length ? ` (whole tour: ${chk.tourErrs.join('; ')})` : ''}; not approved (fix them, or approve with --despite-checks):`);
        for (const [id, e] of fails) log(`    ${(clips0.find((c) => c.id === id) || {}).n}. ${id}: ${e.join('; ')}`);
        code = 5; continue;
      }
      const ap = makeApproval({ lang, stops, by });
      if (fails.length) ap.despite_checks = fails.map(([id, e]) => ({ id, errors: e }));
      writeJson(approvalFile(workOf(lang)), ap);
      log(`  approved by ${by}: ${path.relative(output, approvalFile(workOf(lang)))} (narration_sha256 ${ap.narration_sha256.slice(0, 16)}…, ${stops.length} stops)`);
      for (const l of taggedReport(stops)) log(l);
    }
    return code;
  }

  // ---- status, voice test, full run
  const langs = csv(a.lang);
  if (!langs.length) { console.error(HELP); console.error('error: name the languages (--lang it,fr,ja) or --approve <lang>'); return 2; }
  if (a['voice-test'] && a.full) { console.error('error: --voice-test and --full are separate steps: first the voice test, then --full with the chosen voice'); return 2; }
  const chosen = kv(a.voice);
  const stopsWanted = csv(a.stops || '1,22,50');
  const jobs = [];
  let refusedApproval = false;
  for (const lang of langs) {
    const { L, cfg, state } = check(lang);
    const stops = stopsOf(spec, state);
    log(`\n== ${lang} (${englishName(lang, L)})`);
    const ap = checkApproval(readApproval(workOf(lang)), stops);
    for (const l of approvalLines(ap)) log(l);
    if (!ap.ok) { refusedApproval = true; continue; }
    const mk = (voice_id) => stops.map((s) => { const c = clips0.find((x) => x.id === s.id); return { n: s.n, id: s.id, file: c.file, text: s.text, voice_id, model_id: model, output_format: fmt, language_code: cfg.tts_language_code, seed: null }; });
    const voicesAll = [{ voice_id: cfg.voice_id, voice_name: cfg.voice_name, voice_accent: cfg.voice_accent, role: 'default' }].concat((cfg.alternates || []).map((v) => ({ ...v, role: 'alternate' })));
    const seen = new Set(), slugs = new Set();
    const voicesList = voicesAll.filter((v) => !seen.has(v.voice_id) && seen.add(v.voice_id)).map((v) => { let s = slug(v.voice_name); if (slugs.has(s)) s += '-' + v.voice_id.slice(0, 6); slugs.add(s); return { ...v, slug: s }; });
    if (a['voice-test'] || (!a.full)) {
      for (const v of voicesList) {
        const root = path.join(output, 'voice-test', v.slug), work = path.join(root, 'i18n-work', lang);
        const sel = mk(v.voice_id).filter((c) => stopsWanted.includes(String(c.n)) || stopsWanted.includes(c.id));
        const plan = planClips({ backend: 'elevenlabs', clips: sel, originals: path.join(work, 'originals'), manifestPath: path.join(work, 'tts-manifest.json') });
        jobs.push({ kind: 'voice-test', lang, voice: v, root, work, clips: sel, plan, reuse: [] });
      }
    }
    if (a.full || (!a['voice-test'] && chosen[lang])) {
      const vid = chosen[lang];
      if (!vid) { if (a.full) { console.error(`error: --full needs the chosen voice of ${lang}: --voice ${lang}=<voice_id> (listen to the voice test first)`); return 2; } continue; }
      const v = voicesList.find((x) => x.voice_id === vid) || (vid === conf.defaults.english_voice_id ? { voice_id: vid, voice_name: conf.defaults.english_voice_name, slug: slug(conf.defaults.english_voice_name) } : { voice_id: vid, voice_name: 'voice ' + vid, slug: null });
      if (!voicesList.some((x) => x.voice_id === vid)) warn(`${lang}: voice ${vid} is not one of the voices of config/languages.json (no voice test of it here)`);
      const work = workOf(lang), all = mk(vid);
      // a voice-test clip of the chosen voice with the same text, voice and model: reused, not paid for again
      const reuse = [];
      const mainPlan0 = planClips({ backend: 'elevenlabs', clips: all, originals: path.join(work, 'originals'), manifestPath: path.join(work, 'tts-manifest.json') });
      const vtRoot = path.join(output, 'voice-test');
      const vtDirs = fs.existsSync(vtRoot) ? fs.readdirSync(vtRoot).map((d) => path.join(vtRoot, d, 'i18n-work', lang)).filter((d) => fs.existsSync(path.join(d, 'tts-manifest.json'))) : [];
      for (const c of mainPlan0.need) {
        for (const d of vtDirs) {
          const m = (readJson(path.join(d, 'tts-manifest.json')).clips || {})[c.id], f = path.join(d, 'originals', c.file);
          if (m && m.key === clipKey(c) && m.backend === 'elevenlabs' && fs.existsSync(f) && sha256File(f) === m.sha256) { reuse.push({ clip: c, from: d, entry: m }); break; }
        }
      }
      const reused = new Set(reuse.map((r) => r.clip.id));
      const plan = { ...mainPlan0, need: mainPlan0.need.filter((c) => !reused.has(c.id)) };
      plan.characters = plan.need.reduce((s, c) => s + c.text.length, 0);
      jobs.push({ kind: 'full', lang, voice: v, root: output, work, clips: all, plan, reuse });
    }
  }
  if (refusedApproval) { warn('Refused: every language of the call must have an approved, unchanged narration. Nothing was generated.'); return 5; }
  if (!jobs.length) { log('\nNothing to do.'); return 0; }

  // ---- the cost of the whole call, before any request
  const total = jobs.reduce((s, j) => s + j.plan.characters, 0);
  log('\nThe job (no request has been sent):');
  for (const j of jobs) log(`  ${j.lang.padEnd(4)} ${j.kind.padEnd(10)} ${String(j.voice.voice_name).slice(0, 40).padEnd(40)} ${j.voice.voice_id}  ${String(j.plan.need.length).padStart(2)} of ${String(j.clips.length).padStart(2)} clip(s) to make, ${String(j.plan.characters).padStart(5)} characters${j.reuse.length ? `; ${j.reuse.length} reused from the voice test` : ''}${j.plan.need.length < j.clips.length - j.reuse.length ? `; ${j.clips.length - j.reuse.length - j.plan.need.length} unchanged (made before, not paid again)` : ''}`);
  log(`  total: ${total} characters; credits at most ${total} (one per character, the bound the checks use)${rate ? `, about ${Math.round(total * rate)} at the rate measured for eleven_v4 (${rate} per character)` : ''}; $${(total * 0.08 / 1000).toFixed(2)} at the API price of $0.08 per 1,000 characters.`);
  if (total > maxChars) { warn(`Refused: the job needs ${total} characters, above --max-chars ${maxChars}. Nothing was generated.`); return 4; }
  if (total > 0) {
    const k = apiKey();
    if (!k) { console.error('error: no ElevenLabs key: set ELEVENLABS_API_KEY or write the key to ~/.config/elevenlabs/api_key'); return 2; }
    const sub = await subscription(k.key);
    if (!sub || sub.error || !Number.isFinite(sub.remaining)) { warn(`Refused: the account's remaining credits could not be read (${(sub && sub.error) || 'no answer'}). Nothing was generated.`); return 4; }
    log(`  account: ${sub.remaining} credits left this period (tier ${sub.tier})`);
    if (sub.remaining < total) { warn(`Refused: the job may need up to ${total} credits, the account has ${sub.remaining}. Nothing was generated.`); return 4; }
  }
  if (dryRun) { log('\nDRY RUN: nothing generated, nothing written.'); return 0; }
  if (!a['voice-test'] && !a.full) { log('\nStatus only. Add --voice-test (the three lines in each voice), or --full with --voice <lang>=<id> (the chosen voice).'); return 0; }

  // ---- run
  let failed = 0;
  for (const j of jobs) {
    log(`\n-- ${j.lang} ${j.kind}: ${j.voice.voice_name} (${j.voice.voice_id})`);
    if (j.kind === 'voice-test') {
      fs.mkdirSync(j.work, { recursive: true });
      if (j.lang !== 'en') fs.copyFileSync(path.join(workOf(j.lang), 'translation-state.json'), path.join(j.work, 'translation-state.json'));
      fs.copyFileSync(approvalFile(workOf(j.lang)), approvalFile(j.work));
      const r = spawnSync(process.execPath, [TOUR, '--input', input, '--output', j.root, '--lang', j.lang, '--stages', 'tts', '--backend', 'elevenlabs', '--voice', `${j.lang}=${j.voice.voice_id}`, '--model', model, '--only-stops', j.clips.map((c) => c.id).join(','), '--max-chars', String(maxChars)], { stdio: 'inherit', env: process.env });
      if (r.status !== 0) { failed = r.status || 1; warn(`${j.lang} voice test in ${j.voice.voice_name} ended with exit code ${r.status}`); continue; }
      const listen = path.join(j.root, j.lang);
      fs.mkdirSync(listen, { recursive: true });
      for (const c of j.clips) { const f = path.join(j.work, 'originals', c.file); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(listen, c.file)); }
      writeJson(path.join(listen, 'voice.json'), { lang: j.lang, voice_id: j.voice.voice_id, voice_name: j.voice.voice_name, voice_accent: j.voice.voice_accent || null, role: j.voice.role || null, model_id: model, stops: j.clips.map((c) => ({ n: c.n, id: c.id, file: c.file, text: c.text })), choose_with: `--voice ${j.lang}=${j.voice.voice_id}` });
      log(`  listen: ${path.relative(output, listen)}/ (${j.clips.map((c) => c.file).join(', ')}); choose it with --voice ${j.lang}=${j.voice.voice_id}`);
    } else {
      if (j.reuse.length) {
        const manPath = path.join(j.work, 'tts-manifest.json');
        const man = fs.existsSync(manPath) ? readJson(manPath) : { clips: {} };
        fs.mkdirSync(path.join(j.work, 'originals'), { recursive: true });
        for (const r of j.reuse) {
          fs.copyFileSync(path.join(r.from, 'originals', r.clip.file), path.join(j.work, 'originals', r.clip.file));
          man.clips[r.clip.id] = { ...r.entry, reusedFrom: path.relative(output, r.from) };
        }
        writeJson(manPath, man);
        log(`  ${j.reuse.length} clip(s) reused from the voice test: ${j.reuse.map((r) => r.clip.file).join(', ')}`);
      }
      const r = spawnSync(process.execPath, [TOUR, '--input', input, '--output', output, '--lang', j.lang, '--stages', 'sheet,tts,audio,json,report', '--backend', 'elevenlabs', '--voice', `${j.lang}=${j.voice.voice_id}`, '--model', model, '--max-chars', String(maxChars)], { stdio: 'inherit', env: process.env });
      if (r.status !== 0) { failed = r.status || 1; warn(`${j.lang} full run ended with exit code ${r.status}`); continue; }
      log('  The start dialog\'s length statement is checked by a run with the translate stage (tour-i18n.mjs --stages translate,json --backend none): it calls the model only for that sentence when the measured length needs it.');
    }
  }
  return failed;
}

main().then((code) => process.exit(code || 0)).catch((e) => { console.error('error: ' + (e && e.message ? e.message : e)); process.exit(1); });

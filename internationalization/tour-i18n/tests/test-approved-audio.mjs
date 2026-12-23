// Item 5 of 2026-12-18: audio only for an approved narration (generate-approved-audio.mjs), against a stand-in ElevenLabs server
// (fake key, scratch HOME: no credit can be spent, the real key file cannot be read). Checked: the approval (from the current text
// of the human-readable file; refused when that file is missing or stale), the refusal of an unapproved or changed narration naming
// the changed stops (no request at all), the cost printed before any request, --max-chars and the account's credits enforced before
// any speech request, the voice test (stops 1, 22, 50 in the default and every alternate voice, in voice-test/<voice>/<lang>/), the full
// run in the chosen voice reusing the voice-test clips, nothing paid twice, the key never printed or written.
//   node tests/test-approved-audio.mjs <English tour folder> <translation-state.json of es> <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { checker, run, treeHashes, sameTree, mockEleven, testEnv, FAKE_KEY, fakeClaude } from './helpers.mjs';

const [tourDir, statePath, work] = process.argv.slice(2);
if (!tourDir || !statePath || !work) { console.error('usage: node tests/test-approved-audio.mjs <English tour folder> <translation-state.json of es> <scratch folder>'); process.exit(2); }
const C = checker();
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, 'home'), { recursive: true });
const conf = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'config', 'languages.json'), 'utf8'));
const spec = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour-narration.json'), 'utf8'));
const clips = spec.clips.slice().sort((a, b) => a.n - b.n);
const out = path.join(work, 'out');
const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
for (const lang of ['es', 'it']) { fs.mkdirSync(path.join(out, 'i18n-work', lang), { recursive: true }); fs.writeFileSync(path.join(out, 'i18n-work', lang, 'translation-state.json'), JSON.stringify({ ...st, lang }, null, 2)); }
// ('it' carries the Spanish lines: a stand-in for a second language; the test is about the flow, not the words)
const mock = await mockEleven(path.join(work, 'mock'));
const claude = fakeClaude(path.join(work, 'fake-claude'));
const env = testEnv({ base: mock.base, home: path.join(work, 'home'), claudeBin: claude.bin });
const T = ['--input', tourDir, '--output', out];
const gaa = (args) => run('generate-approved-audio.mjs', [...T, ...args], env);
const tour = (args) => run('tour-i18n.mjs', [...T, ...args], env);
let all = '';
const keep = (r) => { all += r.out; return r; };
const apPath = (lang) => path.join(out, 'i18n-work', lang, 'narration-approved.json');
const esState = path.join(out, 'i18n-work', 'es', 'translation-state.json');
const toc = clips.find((c) => c.id === 'toc');

// 1. nothing approved: refused, no request, nothing written
let b = treeHashes(out);
let r = keep(await gaa(['--lang', 'es,it', '--voice-test']));
C.rec('no approval: refused (exit 5) before any request, nothing written', r.code === 5 && mock.log.length === 0 && sameTree(b, treeHashes(out)) && /not approved/.test(r.out), r.out.split('\n').filter((l) => /approval|Refused/.test(l)).join(' / '));
r = keep(await gaa(['--approve', 'es', '--by', 'Test Reviewer']));
C.rec('--approve refuses while human-readable-narration.es.txt does not exist (read it first)', r.code === 5 && !fs.existsSync(apPath('es')) && /does not exist/.test(r.out));
r = keep(await gaa(['--approve', 'es']));
C.rec('--approve needs --by', r.code === 2 && !fs.existsSync(apPath('es')));

// 2. write the text, approve
keep(await tour(['--lang', 'es,it', '--stages', 'narration-text']));
const txt = fs.readFileSync(path.join(out, 'human-readable-narration.es.txt'));
r = keep(await gaa(['--approve', 'es', '--by', 'Test Reviewer']));
const ap = fs.existsSync(apPath('es')) ? JSON.parse(fs.readFileSync(apPath('es'), 'utf8')) : {};
C.rec('--approve writes i18n-work/es/narration-approved.json { approved_by, approved_at, narration_sha256 }', r.code === 0 && ap.approved_by === 'Test Reviewer' && !Number.isNaN(Date.parse(ap.approved_at)) && /^[0-9a-f]{64}$/.test(ap.narration_sha256), JSON.stringify({ approved_by: ap.approved_by, approved_at: ap.approved_at }));
C.rec('narration_sha256 is the SHA-256 of exactly the human-readable file\'s text', ap.narration_sha256 === crypto.createHash('sha256').update(txt).digest('hex'));
C.rec('--approve prints the tagged lines for the reviewer', /audio tags: 3 tagged line\(s\)/.test(r.out));
// the file read is stale: refused
const stOrig = fs.readFileSync(esState, 'utf8');
const st2 = JSON.parse(stOrig); st2.narration.toc.tr = 'El menú, a la izquierda, abre la tabla de contenido.';
fs.writeFileSync(esState, JSON.stringify(st2, null, 2));
const apBefore = fs.readFileSync(apPath('es'), 'utf8');
r = keep(await gaa(['--approve', 'es', '--by', 'Test Reviewer']));
C.rec('--approve refuses when the file read is older than the narration (the state changed after it was written)', r.code === 5 && /differs from the current narration/.test(r.out) && fs.readFileSync(apPath('es'), 'utf8') === apBefore);
// 3. changed after approval: refused, the changed stop named, no request
b = treeHashes(out);
r = keep(await gaa(['--lang', 'es', '--voice-test']));
C.rec(`a narration changed after approval: refused (exit 5), stop ${toc.n} (toc) named, no request, nothing written`, r.code === 5 && new RegExp(`changed stop ${toc.n} \\(toc\\)`).test(r.out) && mock.log.length === 0 && sameTree(b, treeHashes(out)), r.out.split('\n').filter((l) => /changed stop|REFUSED/.test(l)).join(' / '));
r = keep(await tour(['--lang', 'es', '--stages', 'tts', '--backend', 'elevenlabs']));
C.rec('tour-i18n.mjs itself refuses the ElevenLabs speech of a changed narration (exit 5), naming the stop, with no request', r.code === 5 && new RegExp(`changed stop ${toc.n} \\(toc\\)`).test(r.out) && mock.log.length === 0, r.out.split('\n').filter((l) => /changed stop|REFUSED/.test(l)).join(' / '));
fs.writeFileSync(esState, stOrig);
r = keep(await gaa(['--approve', 'it', '--by', 'Test Reviewer']));
C.rec('a second language approved', r.code === 0 && fs.existsSync(apPath('it')));

// 4. status and cost before any request
b = treeHashes(out);
r = keep(await gaa(['--lang', 'es,it']));
const voicesEs = 1 + conf.languages.es.alternates.length, voicesIt = 1 + conf.languages.it.alternates.length;
const pick = clips.filter((c) => [1, 22, 50].includes(c.n));
const jobChars = (voicesEs + voicesIt) * pick.reduce((s, c) => s + st.narration[c.id].tr.length, 0);
C.rec(`status: the job priced before any request: ${voicesEs + voicesIt} voice tests, ${jobChars} characters, credits at most and at the measured rate`, r.code === 0 && new RegExp(`total: ${jobChars} characters; credits at most ${jobChars}`).test(r.out) && /about \d+ at the rate measured for eleven_v4/.test(r.out) && /\$\d+\.\d\d at the API price/.test(r.out), r.out.split('\n').find((l) => /total:/.test(l)));
C.rec('status: the account check is one free read (GET), no speech request, nothing written', mock.posts().length === 0 && mock.gets().length === 1 && sameTree(b, treeHashes(out)) && /credits left this period/.test(r.out));
mock.log.length = 0;
r = keep(await gaa(['--lang', 'es,it', '--voice-test', '--dry-run']));
C.rec('a dry run of the voice test: the plan and the account read, no speech request, nothing written', r.code === 0 && mock.posts().length === 0 && sameTree(b, treeHashes(out)) && /DRY RUN/.test(r.out));
mock.log.length = 0;
r = keep(await gaa(['--lang', 'es,it', '--voice-test', '--max-chars', '100']));
C.rec('a job above --max-chars: refused (exit 4) before any request', r.code === 4 && mock.log.length === 0 && /above --max-chars 100/.test(r.out));
mock.remaining = 50; mock.log.length = 0;
r = keep(await gaa(['--lang', 'es,it', '--voice-test']));
C.rec('an account with too few credits: refused (exit 4) after the one account read', r.code === 4 && mock.posts().length === 0 && mock.gets().length === 1 && /the account has 50/.test(r.out));
mock.remaining = 100000; mock.log.length = 0;

// 5. the voice test
r = keep(await gaa(['--lang', 'es,it', '--voice-test']));
const posts = mock.posts();
const voiceIds = [conf.languages.es.voice_id, ...conf.languages.es.alternates.map((v) => v.voice_id), conf.languages.it.voice_id, ...conf.languages.it.alternates.map((v) => v.voice_id)];
C.rec(`the voice test: ${3 * voiceIds.length} requests, three per voice, every default and alternate voice`, r.code === 0 && posts.length === 3 * voiceIds.length && voiceIds.every((v) => posts.filter((p) => p.url.startsWith(`/v1/text-to-speech/${v}?`)).length === 3), `${posts.length} requests, exit ${r.code}`);
C.rec('every request: the approved line of stop 1, 22 or 50 exactly, eleven_v4, the fake key', posts.every((p) => { const bd = JSON.parse(p.body); return bd.model_id === 'eleven_v4' && pick.some((c) => st.narration[c.id].tr === bd.text) && p.key === FAKE_KEY; }));
const vt = path.join(out, 'voice-test');
const dirs = fs.existsSync(vt) ? fs.readdirSync(vt).sort() : [];
C.rec('one folder per voice under voice-test/', dirs.join() === ['isabel', 'jessica-anne-bogart', 'lumina', 'luna', 'lydia', 'ninoska', 'sara'].join(), dirs.join());
const lum = path.join(vt, 'lumina', 'es');
const vj = fs.existsSync(path.join(lum, 'voice.json')) ? JSON.parse(fs.readFileSync(path.join(lum, 'voice.json'), 'utf8')) : {};
C.rec('voice-test/<voice>/<lang>/ holds the three clips to listen to and voice.json with the choice to make', ['01-welcome.mp3', '22-totalCohort.mp3', '50-finish.mp3'].every((f) => fs.existsSync(path.join(lum, f))) && vj.voice_id === conf.languages.es.voice_id && vj.choose_with === `--voice es=${conf.languages.es.voice_id}` && fs.existsSync(path.join(vt, 'sara', 'it', '01-welcome.mp3')));
mock.log.length = 0;
r = keep(await gaa(['--lang', 'es,it', '--voice-test']));
C.rec('the voice test again: nothing requested, nothing paid twice', r.code === 0 && mock.posts().length === 0 && /total: 0 characters/.test(r.out));

// 6. the full run in the chosen voice
mock.log.length = 0;
r = keep(await gaa(['--lang', 'es', '--full']));
C.rec('--full without a chosen voice: refused (exit 2), no request', r.code === 2 && mock.log.length === 0 && /--voice es=/.test(r.out));
const chosen = conf.languages.es.alternates[0].voice_id;   // Ninoska
r = keep(await gaa(['--lang', 'es', '--full', '--voice', `es=${chosen}`]));
const fposts = mock.posts();
const man = JSON.parse(fs.readFileSync(path.join(out, 'i18n-work', 'es', 'tts-manifest.json'), 'utf8')).clips;
C.rec('the full run reuses the three voice-test clips of the chosen voice and requests the other 47', r.code === 0 && fposts.length === clips.length - 3 && /3 reused from the voice test/.test(r.out) && Object.values(man).filter((m) => m.reusedFrom).length === 3 && fposts.every((p) => p.url.startsWith(`/v1/text-to-speech/${chosen}?`)), `${fposts.length} requests, exit ${r.code}`);
const tj = fs.existsSync(path.join(out, 'scope-tour.es.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'scope-tour.es.json'), 'utf8')) : null;
C.rec('…then the audio, json and report stages: the tour file names the chosen voice, the human-readable file is current', tj && tj.audio.voice.includes(chosen) && Object.keys(man).length === clips.length && Object.values(man).every((m) => m.voice_id === chosen) && fs.readFileSync(path.join(out, 'human-readable-narration.es.txt')).equals(txt) && fs.existsSync(path.join(out, 'i18n-work', 'es', 'report.es.md')));
mock.log.length = 0;
r = keep(await gaa(['--lang', 'es', '--full', '--voice', `es=${chosen}`, '--dry-run']));
C.rec('the full run again (dry run): 0 of 50 clips to make, nothing paid twice', r.code === 0 && mock.posts().length === 0 && /0 of 50 clip\(s\) to make/.test(r.out) && /total: 0 characters/.test(r.out));

// 7. the key and the model
const files = Object.keys(treeHashes(out)).filter((f) => !/\.(mp3|m4a|wav)$/.test(f));
C.rec('the key appears in no output and in no file written', !all.includes(FAKE_KEY) && files.every((f) => !fs.readFileSync(path.join(out, f), 'utf8').includes(FAKE_KEY)), `${files.length} text files checked`);
C.rec('no model call anywhere in the audio workflow', claude.calls().length === 0);
C.rec('the approvals were not changed by the runs', fs.readFileSync(apPath('es'), 'utf8') === apBefore);
mock.close();
C.done();

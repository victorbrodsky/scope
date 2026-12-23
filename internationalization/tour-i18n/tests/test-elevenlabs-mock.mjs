// The API route without spending a credit: a local server stands in for api.elevenlabs.io (ELEVENLABS_API_BASE) and records
// every request the pipeline sends; the pipeline runs its speech stage against it with a fake key.
//   node tests/test-elevenlabs-mock.mjs <English tour folder> <translation-state.json of es> <scratch folder>
// Checked: the request (path, query, key header, body: text, model_id, language_code, no voice settings), one 429 retried, the
// subscription read before any request, the character limit and the account's remaining characters enforced before any request,
// an unchanged clip never requested twice, a changed line requested alone.
// Since the approval gate (#751), the API route speaks only an approved narration: the setup writes the human-readable narration
// (--stages narration-text) and approves it (generate-approved-audio.mjs --approve), and step 5 approves the changed line again.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [tourDir, statePath, work] = process.argv.slice(2);
if (!tourDir || !statePath || !work) { console.error('usage: node tests/test-elevenlabs-mock.mjs <English tour folder> <translation-state.json> <scratch folder>'); process.exit(2); }
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };

fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(path.join(work, 'out', 'i18n-work', 'es'), { recursive: true });
fs.copyFileSync(statePath, path.join(work, 'out', 'i18n-work', 'es', 'translation-state.json'));
const tone = path.join(work, 'tone.mp3');
spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=1.5', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', tone]);
const MP3 = fs.readFileSync(tone);
const FAKE = 'test-key-not-a-real-key';

const log = []; let remaining = 100000, first429 = true;
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    log.push({ method: req.method, url: req.url, key: req.headers['xi-api-key'], body });
    if (req.method === 'GET' && req.url === '/v1/user/subscription') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ tier: 'creator', character_count: 100000 - remaining, character_limit: 100000, next_character_count_reset_unix: 0 })); }
    if (req.method === 'POST' && req.url.startsWith('/v1/text-to-speech/')) {
      if (first429) { first429 = false; res.statusCode = 429; return res.end(JSON.stringify({ detail: { status: 'too_many_concurrent_requests' } })); }
      res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('request-id', 'req-' + log.length); return res.end(MP3);
    }
    res.statusCode = 404; res.end('{}');
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const env = { ...process.env, ELEVENLABS_API_BASE: base, ELEVENLABS_API_KEY: FAKE };
const runNode = (script, args) => new Promise((resolve) => {
  import('node:child_process').then(({ spawn }) => {
    const ch = spawn(process.execPath, [path.join(HERE, '..', script), ...args], { env });
    let out = ''; ch.stdout.on('data', (d) => (out += d)); ch.stderr.on('data', (d) => (out += d));
    ch.on('close', (code) => resolve({ code, out }));
  });
});
const approve = async () => {
  const a = await runNode('tour-i18n.mjs', ['--input', tourDir, '--output', path.join(work, 'out'), '--lang', 'es', '--stages', 'narration-text']);
  const b = await runNode('generate-approved-audio.mjs', ['--input', tourDir, '--output', path.join(work, 'out'), '--approve', 'es', '--by', 'mock test']);
  if (a.code !== 0 || b.code !== 0) { console.error(a.out + b.out); throw new Error('the approval setup failed'); }
};
await approve();
const runP = (extra) => new Promise((resolve) => {
  import('node:child_process').then(({ spawn }) => {
    const ch = spawn(process.execPath, [path.join(HERE, '..', 'tour-i18n.mjs'), '--input', tourDir, '--output', path.join(work, 'out'), '--lang', 'es', '--stages', 'tts', '--backend', 'elevenlabs', ...extra], { env });
    let out = ''; ch.stdout.on('data', (d) => (out += d)); ch.stderr.on('data', (d) => (out += d));
    ch.on('close', (code) => resolve({ code, out }));
  });
});

// 1. a character limit below the job: nothing requested
let r = await runP(['--max-chars', '1000']);
rec('a job above --max-chars is refused before any request (exit code 4)', log.length === 0 && r.code === 4 && /above the limit of 1000/.test(r.out), r.out.split('\n').filter((l) => /limit|characters/.test(l)).join(' / '));
// 2. an account with too few characters left: only the subscription is read
remaining = 500;
r = await runP([]);
rec('an account with too few characters left is refused after reading the subscription only (exit code 4)', r.code === 4 && log.length === 1 && log[0].url === '/v1/user/subscription' && /characters left/.test(r.out), r.out.split('\n').filter((l) => /left/.test(l)).join(' / '));
// 3. the real job
log.length = 0; remaining = 100000;
r = await runP([]);
const posts = log.filter((x) => x.method === 'POST');
const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const spec = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour-narration.json'), 'utf8'));
const ids = spec.clips.sort((a, b) => a.n - b.n).map((c) => c.id);
const bodies = posts.map((p) => JSON.parse(p.body));
rec('50 clips requested, plus the one 429 retried', posts.length === 51 && r.code === 0, `${posts.length} POSTs, exit ${r.code}`);
rec('every request: POST /v1/text-to-speech/<voice>?output_format=mp3_44100_128 with the key header', posts.every((p) => p.url === '/v1/text-to-speech/x5IDPSl4ZUbhosMmVFTk?output_format=mp3_44100_128' && p.key === FAKE), posts[1] && posts[1].url);
rec('every body: the line exactly, model eleven_v4, language_code es, no voice settings', bodies.every((b) => b.model_id === 'eleven_v4' && b.language_code === 'es' && !('voice_settings' in b) && typeof b.text === 'string') && ids.every((id) => bodies.some((b) => b.text === st.narration[id].tr)), JSON.stringify(bodies[1]).slice(0, 160));
rec('the subscription is read before and after the job', log[0].url === '/v1/user/subscription' && log[log.length - 1].url === '/v1/user/subscription');
rec('the key never appears in the output or the manifest', !r.out.includes(FAKE) && !fs.readFileSync(path.join(work, 'out', 'i18n-work', 'es', 'tts-manifest.json'), 'utf8').includes(FAKE));
// 4. nothing changed: no request
log.length = 0;
r = await runP([]);
rec('a second run with nothing changed requests nothing', log.filter((x) => x.method === 'POST').length === 0, r.out.split('\n').filter((l) => /speech/.test(l)).join(' / '));
// 5. one line changed: that clip alone
const st2 = JSON.parse(fs.readFileSync(path.join(work, 'out', 'i18n-work', 'es', 'translation-state.json'), 'utf8'));
st2.narration.toc.tr = st2.narration.toc.tr.replace(/\.$/, ', a la izquierda.');
fs.writeFileSync(path.join(work, 'out', 'i18n-work', 'es', 'translation-state.json'), JSON.stringify(st2, null, 2));
await approve();
log.length = 0;
r = await runP([]);
const p5 = log.filter((x) => x.method === 'POST');
rec('a changed line is the only clip requested', p5.length === 1 && JSON.parse(p5[0].body).text === st2.narration.toc.tr, p5.map((p) => JSON.parse(p.body).text).join(' | '));
srv.close();
console.log(`\n${pass + fail} checks: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;

// Shared pieces of the tests added on 2026-12-18 (#751): checks, child runs, a tree's hashes, a copy of the English tour folder,
// a stand-in ElevenLabs server (no credit is ever spent: the pipeline is pointed at it with ELEVENLABS_API_BASE and a fake key, and
// HOME is a scratch folder, so the real key file cannot be read), and a stand-in `claude` that records every call.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(HERE, '..');
export const FAKE_KEY = 'test-key-not-a-real-key';

export function checker() {
  const r = { pass: 0, fail: 0 };
  r.rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + String(d).slice(0, 400) : ''}`); ok ? r.pass++ : r.fail++; };
  r.done = () => { console.log(`\n${r.pass + r.fail} checks: ${r.pass} pass, ${r.fail} fail`); process.exitCode = r.fail ? 1 : 0; };
  return r;
}

export function run(script, args, env) {
  return new Promise((resolve) => {
    const ch = spawn(process.execPath, [path.join(ROOT, script), ...args], { env });
    let out = '';
    ch.stdout.on('data', (d) => (out += d)); ch.stderr.on('data', (d) => (out += d));
    ch.on('close', (code) => resolve({ code, out }));
  });
}

export function treeHashes(dir) {
  const out = {};
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out[path.relative(dir, p)] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') + ':' + fs.statSync(p).mtimeMs; } };
  if (fs.existsSync(dir)) walk(dir);
  return out;
}
export const sameTree = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The English files the pipeline reads, copied with their times (cp -p): the tour folder stays untouched.
export function copyEnglish(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.mkdirSync(path.join(dst, 'audio-segments', 'small'), { recursive: true });
  for (const f of ['scope-tour.json', 'scope-tour-narration.json', 'scope-tour.src.js', 'scope-tour-script.md', 'scope-tour.m4a', 'scope-tour.mp3']) {
    if (fs.existsSync(path.join(src, f))) spawnSync('cp', ['-p', path.join(src, f), path.join(dst, f)]);
  }
  spawnSync('cp', ['-Rp', path.join(src, 'audio-segments', 'small', 'mp3'), path.join(dst, 'audio-segments', 'small', 'mp3')]);
  return dst;
}

// A stand-in `claude` on the PATH: it records every call (arguments, system prompt, stdin) in <dir>/calls.jsonl and answers with the
// answers in <dir>/answers.json, in order (each an object returned as the model's JSON text). With no answer left it fails.
export function fakeClaude(dir, answers = []) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'answers.json'), JSON.stringify(answers));
  const js = `#!/usr/bin/env node
const fs = require('fs'), path = require('path');
const dir = ${JSON.stringify(dir)};
let input = ''; process.stdin.on('data', (d) => (input += d)); process.stdin.on('end', () => {
  const args = process.argv.slice(2), i = args.indexOf('--system-prompt-file');
  const system = i >= 0 && fs.existsSync(args[i + 1]) ? fs.readFileSync(args[i + 1], 'utf8') : null;
  const calls = fs.existsSync(path.join(dir, 'calls.jsonl')) ? fs.readFileSync(path.join(dir, 'calls.jsonl'), 'utf8').split('\\n').filter(Boolean).length : 0;
  fs.appendFileSync(path.join(dir, 'calls.jsonl'), JSON.stringify({ args, system, input }) + '\\n');
  const answers = JSON.parse(fs.readFileSync(path.join(dir, 'answers.json'), 'utf8'));
  if (calls >= answers.length) { process.stdout.write(JSON.stringify({ is_error: true, result: 'no answer left' })); process.exit(1); }
  process.stdout.write(JSON.stringify({ is_error: false, result: JSON.stringify(answers[calls]), usage: { input_tokens: 1, output_tokens: 1 }, total_cost_usd: 0 }));
});`;
  fs.writeFileSync(path.join(dir, 'claude'), js, { mode: 0o755 });
  return { bin: dir, calls: () => (fs.existsSync(path.join(dir, 'calls.jsonl')) ? fs.readFileSync(path.join(dir, 'calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []) };
}

// The stand-in ElevenLabs server: GET /v1/user/subscription and POST /v1/text-to-speech/{voice}; every request is logged.
export async function mockEleven(work, { remaining = 100000 } = {}) {
  const tone = path.join(work, 'tone.mp3');
  if (!fs.existsSync(tone)) { fs.mkdirSync(work, { recursive: true }); spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=1.5', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', tone]); }
  const MP3 = fs.readFileSync(tone);
  const m = { log: [], remaining };
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => (body += d));
    req.on('end', () => {
      m.log.push({ method: req.method, url: req.url, key: req.headers['xi-api-key'], body });
      if (req.method === 'GET' && req.url === '/v1/user/subscription') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ tier: 'creator', character_count: 100000 - m.remaining, character_limit: 100000, next_character_count_reset_unix: 0 })); }
      if (req.method === 'POST' && req.url.startsWith('/v1/text-to-speech/')) { res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('character-cost', String(Math.round(JSON.parse(body).text.length * 0.44))); return res.end(MP3); }
      res.statusCode = 404; res.end('{}');
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  m.base = `http://127.0.0.1:${srv.address().port}`;
  m.close = () => srv.close();
  m.posts = () => m.log.filter((x) => x.method === 'POST');
  m.gets = () => m.log.filter((x) => x.method === 'GET');
  return m;
}

// The environment of every child run: the stand-in server and key, a scratch HOME, and optionally a stand-in claude first on the PATH.
export function testEnv({ base, home, claudeBin } = {}) {
  const env = { ...process.env, ELEVENLABS_API_KEY: FAKE_KEY, ELEVENLABS_API_BASE: base || 'http://127.0.0.1:9', HOME: home || process.env.HOME };
  if (claudeBin) env.PATH = claudeBin + path.delimiter + process.env.PATH;
  return env;
}

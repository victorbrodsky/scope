// Shared helpers of the tour pipeline: argument parsing, hashing, JSON files, child processes, logging.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';

// Parse "--key value", "--key=value", bare "--flag", repeated keys (collected into arrays for the keys listed in `multi`).
export function parseArgs(argv, multi = []) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { out._.push(a); continue; }
    let key = a.slice(2), val = true;
    const eq = key.indexOf('=');
    if (eq >= 0) { val = key.slice(eq + 1); key = key.slice(0, eq); }
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) { val = argv[++i]; }
    if (multi.includes(key)) (out[key] = out[key] || []).push(val);
    else out[key] = val;
  }
  return out;
}

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
export const shortHash = (s) => sha256(s).slice(0, 12);

export function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
// indent 2, keep non-ASCII as written (the tour files' own format), newline at the end unless told otherwise
export function writeJson(p, obj, { finalNewline = true } = {}) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = p + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + (finalNewline ? '\n' : ''));
  fs.renameSync(tmp, p);
}
export function writeText(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); }

// Run a command synchronously; exit with its stderr on failure. Returns stdout (and stderr) as text.
export function run(cmd, args, { cwd, input, allowFail = false } = {}) {
  const r = spawnSync(cmd, args, { cwd, input, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0 && !allowFail) {
    throw new Error(`${cmd} ${args.slice(0, 6).join(' ')} … failed (${r.status}):\n${(r.stderr || r.stdout || '').slice(-2500)}`);
  }
  return { stdout: r.stdout || '', stderr: r.stderr || '', status: r.status };
}

// Run a command asynchronously with text on stdin; resolves { code, stdout, stderr }.
export function runAsync(cmd, args, { cwd, input } = {}) {
  return new Promise((resolve) => {
    const ch = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    ch.stdout.on('data', (d) => (out += d));
    ch.stderr.on('data', (d) => (err += d));
    ch.on('error', (e) => resolve({ code: -1, stdout: out, stderr: String(e) }));
    ch.on('close', (code) => resolve({ code, stdout: out, stderr: err }));
    if (input != null) ch.stdin.end(input); else ch.stdin.end();
  });
}

export function which(cmd) {
  const r = spawnSync('/bin/sh', ['-c', `command -v ${cmd}`], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

export function log(...a) { console.log(...a); }
export function warn(...a) { console.warn('  ! ' + a.join(' ')); }

// A list of tasks run with at most `n` at a time, in order of the list.
export async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, items.length)) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

export const round = (x, d) => { const f = 10 ** d; return Math.round(x * f) / f; };
export const fmtSec = (s) => `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;

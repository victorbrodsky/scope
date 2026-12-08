// Shared test helpers: the patched calculator folder, a server child process on a free local port, an MCP client, and a browser that
// reads the page itself (to check the server's numbers against what the calculator shows).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { chromium } from 'playwright';

export const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The patched calculator folder: STATIC_DIR (or server/static). */
export function staticDir() {
  const d = path.resolve(process.env.STATIC_DIR || path.join(SERVER_DIR, 'static'));
  const idx = path.join(d, 'index.html');
  if (!fs.existsSync(idx) || !fs.readFileSync(idx, 'utf8').includes('SCOPE_API')) {
    throw new Error(`No patched calculator in ${d}. Make one: node scripts/prepare_static.mjs --repo <repository root> --out ${d} (or set STATIC_DIR).`);
  }
  return d;
}

export function freePort() {
  return new Promise((resolve, reject) => { const s = net.createServer(); s.unref(); s.on('error', reject); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
}

/** Starts src/http.mjs with SERVE_STATIC=1 on a free port; resolves when /healthz answers. */
export async function startServer(env = {}) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}/scope/`;
  const proc = spawn(process.execPath, [path.join(SERVER_DIR, 'src', 'http.mjs')], {
    cwd: SERVER_DIR, stdio: ['ignore', 'ignore', 'pipe'],
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', PUBLIC_BASE_URL: base, SERVE_STATIC: '1', STATIC_DIR: staticDir(), LOG_LEVEL: 'warn', SCOPE_VERSION_CHECK: '0', ...env },   // #699: the tests never ask samplesize.org
  });
  let stderr = ''; proc.stderr.on('data', (c) => { stderr += c; if (stderr.length > 20000) stderr = stderr.slice(-20000); });
  const t0 = Date.now();
  for (;;) {
    if (proc.exitCode != null) throw new Error('server exited: ' + stderr);
    try { const r = await fetch(`http://127.0.0.1:${port}/healthz`); if (r.ok) break; } catch { /* not yet */ }
    if (Date.now() - t0 > 120000) { proc.kill(); throw new Error('server did not start: ' + stderr); }
    await new Promise((r) => setTimeout(r, 250));
  }
  return {
    port, base, origin: `http://127.0.0.1:${port}`, proc, stderr: () => stderr,
    async stop() { if (proc.exitCode == null) { proc.kill('SIGTERM'); await new Promise((r) => { const t = setTimeout(() => { proc.kill('SIGKILL'); r(); }, 8000); proc.once('exit', () => { clearTimeout(t); r(); }); }); } },
  };
}

export async function mcpClient(origin, endpoint = '/scope/mcp') {
  const client = new Client({ name: 'scope-mcp-test', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(origin + endpoint)));
  return client;
}

export const call = (client, name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: 180000 });

/** Opens a calculator address in a separate browser and returns what the page shows. */
export async function readPage(browser, url) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
  try {
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await ctx.addInitScript(() => { window.__t = []; const w = () => new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('preset-toast')) window.__t.push(n.textContent); }))).observe(document.body, { childList: true }); if (document.body) w(); else document.addEventListener('DOMContentLoaded', w); });
    const page = await ctx.newPage();
    const u = new URL(url); u.searchParams.set('liveci', '0');
    await page.goto(u.toString(), { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!(window.SCOPE_API && window._publishedResult), null, { timeout: 120000 });
    if (u.searchParams.get('input')) await page.waitForFunction(() => window.__t.some((t) => /value set loaded/i.test(t)), null, { timeout: 30000 });
    await page.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
    return await page.evaluate(() => ({ total: document.getElementById('nTotal').textContent.replace(/\s+/g, ' ').trim(), sticky: (document.getElementById('stickyTotalValue') || {}).textContent, nTotal: window._publishedResult.nTotal, status: window._publishedResult.status }));
  } finally { await ctx.close(); }
}

export const launchBrowser = () => chromium.launch({ args: ['--disable-dev-shm-usage'] });

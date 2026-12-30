#!/usr/bin/env node
// The SCOPE MCP server over Streamable HTTP: POST <base>mcp and POST <base>mcp/chatgpt, for example /scope/mcp and /scope/mcp/chatgpt
// (stateless: a fresh server and transport per request, no session id; the two differ only in the view metadata each host expects),
// GET /healthz (also <base>healthz),
// /llms.txt, /.well-known/openai-apps-challenge, and with SERVE_STATIC=1 the calculator files under the base path of PUBLIC_BASE_URL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { loadConfig } from './config.mjs';
import { createLogger } from './log.mjs';
import { Engine } from './engine.mjs';
import { ensureCatalog } from './catalog.mjs';
import { VersionCheck } from './version.mjs';
import { createMcpServer, SERVER_VERSION } from './server.mjs';
import { analytics } from './analytics.mjs';

const MAX_BODY = 6 * 1024 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.pdf': 'application/pdf', '.zip': 'application/zip', '.xml': 'application/xml', '.cff': 'text/plain; charset=utf-8',
};

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS, HEAD');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID');
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, Mcp-Protocol-Version');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, code, obj) { const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(b) }); res.end(b); }
function sendText(res, code, text, type = 'text/plain; charset=utf-8') { res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(text) }); res.end(text); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > MAX_BODY) { reject(Object.assign(new Error('body too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/** Serves one file from root (no directory listing, no dotfiles, single byte ranges for the tour's probe). It never sends
 *  X-Frame-Options or a frame-ancestors policy: assistants show the calculator inside their chat. */
function serveFile(req, res, root, rel) {
  let p;
  try { p = path.resolve(root, '.' + path.posix.normalize('/' + decodeURIComponent(rel))); } catch { return sendText(res, 400, 'Bad path'); }
  if (!(p === root || p.startsWith(root + path.sep)) || path.relative(root, p).split(path.sep).some((s) => s.startsWith('.'))) return sendText(res, 404, 'Not found');
  let st; try { st = fs.statSync(p); } catch { return sendText(res, 404, 'Not found'); }
  if (st.isDirectory()) {
    if (!req.url.split('?')[0].endsWith('/')) { const u = new URL(req.url, 'http://x'); res.writeHead(301, { Location: u.pathname + '/' + u.search }); return res.end(); }
    p = path.join(p, 'index.html'); try { st = fs.statSync(p); } catch { return sendText(res, 404, 'Not found'); }
  }
  const type = TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff', 'Last-Modified': st.mtime.toUTCString() };
  const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range).trim());
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]));
    let end = range[1] && range[2] ? Number(range[2]) : st.size - 1;
    if (start >= st.size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
    end = Math.min(end, st.size - 1);
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(p, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': st.size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(p).pipe(res);
}

export function createApp({ cfg, engine, catalog, log }) {
  const root = path.resolve(cfg.staticDir);
  const base = cfg.basePath;                                  // e.g. /scope/
  const startedAt = new Date().toISOString();
  return http.createServer(async (req, res) => {
    cors(res);
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    try {
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
      const q = p.length > 1 ? p.replace(/\/$/, '') : p;
      const flavor = q === cfg.mcpPath ? 'claude' : (q === cfg.chatgptMcpPath ? 'chatgpt' : null);
      if (flavor) {   // <base>mcp: Claude and every other client; <base>mcp/chatgpt: the view metadata ChatGPT expects (server.mjs)
        if (req.method !== 'POST') return sendJson(res, 405, { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed: this server is stateless; send JSON-RPC with POST.' }, id: null });
        let body;
        try { const raw = await readBody(req); body = raw ? JSON.parse(raw) : undefined; }
        catch (e) { return sendJson(res, e.status || 400, { jsonrpc: '2.0', error: { code: -32700, message: e.status === 413 ? 'Request too large' : 'Parse error' }, id: null }); }
        const mcp = createMcpServer({ cfg, engine, catalog, log, flavor });
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
        res.on('close', () => { transport.close().catch(() => {}); mcp.close().catch(() => {}); });
        await mcp.connect(transport);
        await transport.handleRequest(req, res, body);
        return;
      }
      if (cfg.healthPaths.includes(p)) return sendJson(res, 200, { ok: true, service: 'scope-mcp', serverVersion: SERVER_VERSION, scopeVersion: catalog.version, release: catalog.release, publicBaseUrl: cfg.publicBaseUrl, startedAt, engine: engine.status(), analytics: (({ level, sent, failed, dropped, pending }) => ({ level, sent, failed, dropped, pending }))(analytics(log).stats()) });
      if (p === '/.well-known/openai-apps-challenge') return cfg.openaiAppsChallenge ? sendText(res, 200, cfg.openaiAppsChallenge) : sendText(res, 404, 'Not found');
      if (p === '/llms.txt' && (req.method === 'GET' || req.method === 'HEAD')) {
        const f = path.join(root, 'llms.txt');
        return fs.existsSync(f) ? serveFile(req, res, root, 'llms.txt') : sendText(res, 404, 'Not found');
      }
      if (cfg.serveStatic && (req.method === 'GET' || req.method === 'HEAD')) {
        if (p === base.replace(/\/$/, '')) { res.writeHead(301, { Location: base + url.search + url.hash }); return res.end(); }
        if (p.startsWith(base)) return serveFile(req, res, root, p.slice(base.length) || '/');
        if (p === '/' && base !== '/') { res.writeHead(302, { Location: base }); return res.end(); }
      }
      return sendText(res, 404, 'Not found');
    } catch (e) {
      log.error('request failed', { path: p, err: (e && e.name) || 'Error' });
      if (!res.headersSent) sendJson(res, 500, { jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null });
      else res.end();
    }
  });
}

export async function main(overrides = {}) {
  const cfg = loadConfig(overrides);
  const log = createLogger(cfg.logLevel);
  const engine = new Engine(cfg, log);
  engine.checkStatic();
  const catalog = await ensureCatalog(cfg, log, () => engine.browser());
  new VersionCheck({ cfg, catalog, engine, log }).start();   // #699: not awaited
  const app = createApp({ cfg, engine, catalog, log });
  app.requestTimeout = 0; app.headersTimeout = 65000; app.keepAliveTimeout = 65000;
  await new Promise((r) => app.listen(cfg.port, cfg.host, r));
  const port = app.address().port;
  log.info('listening', { port, mcp: cfg.mcpPath, chatgpt: cfg.chatgptMcpPath, publicBaseUrl: cfg.publicBaseUrl, serveStatic: cfg.serveStatic, pool: cfg.poolSize, callTimeoutMs: cfg.callTimeoutMs, scopeVersion: catalog.version });
  const a = analytics(log);   // #725: off unless configured
  if (a.enabled) log.info('analytics', { level: a.level });
  const stop = async (sig) => { log.info('stopping', { signal: sig }); app.close(); await Promise.race([a.flush(), new Promise((r) => setTimeout(r, 3000))]); await engine.close(); process.exit(0); };
  process.once('SIGTERM', () => stop('SIGTERM')); process.once('SIGINT', () => stop('SIGINT'));
  return { app, engine, cfg, port };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { process.stderr.write('scope-mcp failed to start: ' + ((e && e.message) || e) + '\n'); process.exit(1); });
}

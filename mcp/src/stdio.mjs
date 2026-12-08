#!/usr/bin/env node
// The SCOPE MCP server over stdio, for local clients (Claude Desktop, Claude Code, the MCP Inspector). Logs go to stderr.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadConfig } from './config.mjs';
import { createLogger } from './log.mjs';
import { Engine } from './engine.mjs';
import { ensureCatalog } from './catalog.mjs';
import { createMcpServer } from './server.mjs';
import { VersionCheck } from './version.mjs';

export async function main() {
  const cfg = loadConfig();
  const log = createLogger(cfg.logLevel);
  const engine = new Engine(cfg, log);
  engine.checkStatic();
  const catalog = await ensureCatalog(cfg, log, () => engine.browser());
  new VersionCheck({ cfg, catalog, engine, log }).start();   // #699: not awaited
  const server = createMcpServer({ cfg, engine, catalog, log });
  const transport = new StdioServerTransport();
  const stop = async () => { try { await server.close(); } catch { /* closing */ } await engine.close(); process.exit(0); };
  transport.onclose = stop;
  process.stdin.on('end', stop);
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
  await server.connect(transport);
  log.info('stdio server ready', { scopeVersion: catalog.version, publicBaseUrl: cfg.publicBaseUrl });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { process.stderr.write('scope-mcp (stdio) failed to start: ' + ((e && e.message) || e) + '\n'); process.exit(1); });
}

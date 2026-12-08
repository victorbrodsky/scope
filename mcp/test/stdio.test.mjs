// The same server over stdio (local clients): list the tools, answer from the catalog, and run one calculation on the page.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { SERVER_DIR, staticDir } from './helpers.mjs';

describe('stdio transport', () => {
  let client;
  before(async () => {
    client = new Client({ name: 'scope-mcp-stdio-test', version: '1.0.0' });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(SERVER_DIR, 'src', 'stdio.mjs')], cwd: SERVER_DIR, stderr: 'ignore',
      env: { ...process.env, STATIC_DIR: staticDir(), PUBLIC_BASE_URL: 'https://example.org/scope/', LOG_LEVEL: 'warn', SCOPE_VERSION_CHECK: '0' } }));
  });
  after(async () => { try { await client.close(); } catch { /* closed */ } });

  it('lists the 14 tools and the view resource', async () => {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 14);
    const { resources } = await client.listResources();
    assert.ok(resources.some((r) => r.uri === 'ui://scope/calculator.html'));
  });

  it('answers from the catalog and calculates on the page', async () => {
    const a = await client.callTool({ name: 'scope_about', arguments: {} });
    assert.equal(a.structuredContent.calculatorUrl, 'https://example.org/scope/');
    const c = await client.callTool({ name: 'scope_calculate', arguments: { waitForIntervals: false } }, undefined, { timeout: 120000 });
    assert.equal(c.structuredContent.total.value, '350');
    assert.ok(c.structuredContent.shareUrl.startsWith('https://example.org/scope/?input='));
  });
});

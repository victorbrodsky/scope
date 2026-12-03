// The view resource metadata per host (no browser): Claude's sandbox domain from the MCP address (the documented example is locked),
// ChatGPT's dedicated origin, and the CSP (bare https origins).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.mjs';
import { claudeWidgetDomain, viewResourceMeta } from '../src/server.mjs';

describe('view resource metadata', () => {
  it('Claude: the documented example of the sandbox domain', () => {
    // https://claude.com/docs/connectors/building/mcp-apps/getting-started.md
    assert.equal(claudeWidgetDomain('https://example.com/mcp'), 'c3d80a4ed901ee05b21755a88273b4a4.claudemcpcontent.com');
  });

  it('the endpoints live under the base path (one address for the page and the server)', () => {
    const c = loadConfig({ PUBLIC_BASE_URL: 'https://example.com/scope/' });
    assert.equal(c.mcpPath, '/scope/mcp'); assert.equal(c.chatgptMcpPath, '/scope/mcp/chatgpt');
    assert.equal(c.claudeMcpUrl, 'https://example.com/scope/mcp'); assert.deepEqual(c.healthPaths, ['/healthz', '/scope/healthz']);
    const r = loadConfig({ PUBLIC_BASE_URL: 'https://scope.example.com/' });
    assert.equal(r.mcpPath, '/mcp'); assert.equal(r.chatgptMcpPath, '/mcp/chatgpt'); assert.equal(r.claudeMcpUrl, 'https://scope.example.com/mcp');
  });

  it('/scope/mcp (Claude and other clients): csp, domain and permissions together in _meta.ui', () => {
    const cfg = loadConfig({ PUBLIC_BASE_URL: 'https://example.com/scope/', CLAUDE_MCP_URL: '', OPENAI_WIDGET_DOMAIN: '' });
    const m = viewResourceMeta(cfg, 'claude');
    assert.deepEqual(m.ui.csp, { frameDomains: ['https://example.com'], connectDomains: [], resourceDomains: [] });
    assert.equal(m.ui.domain, '328587e2222016299a0d518af39a2105.claudemcpcontent.com');   // SHA-256 of https://example.com/scope/mcp
    assert.deepEqual(m.ui.permissions, {});
    assert.equal(m.ui.prefersBorder, true);
    assert.equal(m['openai/widgetDomain'], undefined);
    const o = loadConfig({ PUBLIC_BASE_URL: 'https://example.com/scope/', CLAUDE_MCP_URL: 'https://mcp.example.org/mcp' });
    assert.equal(viewResourceMeta(o, 'claude').ui.domain, claudeWidgetDomain('https://mcp.example.org/mcp'));
  });

  it('/scope/mcp/chatgpt: the dedicated origin in _meta.ui.domain and openai/widgetDomain', () => {
    const cfg = loadConfig({ PUBLIC_BASE_URL: 'https://example.com/scope/', OPENAI_WIDGET_DOMAIN: '' });
    const m = viewResourceMeta(cfg, 'chatgpt');
    assert.equal(m.ui.domain, 'https://example.com'); assert.equal(m['openai/widgetDomain'], 'https://example.com');
    assert.deepEqual(m.ui.csp.frameDomains, ['https://example.com']);
    assert.deepEqual(m['openai/widgetCSP'].frame_domains, ['https://example.com']);
    const o = loadConfig({ PUBLIC_BASE_URL: 'https://example.com/scope/', OPENAI_WIDGET_DOMAIN: 'https://widgets.example.com/' });
    assert.equal(viewResourceMeta(o, 'chatgpt').ui.domain, 'https://widgets.example.com');
  });
});

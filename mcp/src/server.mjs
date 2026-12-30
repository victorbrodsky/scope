// Builds the MCP server: the 14 tools, the MCP Apps view resource (ui://scope/calculator.html) and, when the skills folder is found,
// SCOPE's Agent Skill (the MCP Skills extension: skill:// resources, skills/list, skills/get; #688). The same server is offered at two
// endpoints whose view metadata is formatted for the host: <base>mcp (Claude and every other client) and <base>mcp/chatgpt (ChatGPT),
// for example /scope/mcp and /scope/mcp/chatgpt.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { createTools, wrapHandler, SERVER_INSTRUCTIONS, VIEW_URI } from './tools.mjs';
import { loadSkills, attachSkills, skillsInstructions } from './skills.mjs';
import { siteLanguages } from './languages.mjs';   // #748

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_VERSION = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'package.json'), 'utf8')).version;
export const VIEW_MIME = 'text/html;profile=mcp-app';
export const FLAVORS = ['claude', 'chatgpt'];
let viewHtml = null;

/** Claude serves an MCP App view from a sandbox host derived from the exact MCP server address:
 *  the first 32 hex characters of SHA-256 of that address, then .claudemcpcontent.com (a bare hostname). */
export function claudeWidgetDomain(mcpUrl) {
  return crypto.createHash('sha256').update(String(mcpUrl)).digest('hex').slice(0, 32) + '.claudemcpcontent.com';
}

/** The view resource's _meta for a host flavor: csp, domain and permissions together in _meta.ui. */
export function viewResourceMeta(cfg, flavor = 'claude') {
  const csp = { frameDomains: [cfg.publicOrigin], connectDomains: [], resourceDomains: [] };
  if (flavor === 'chatgpt') {
    const domain = cfg.openaiWidgetDomain;   // an origin, unique per app
    return {
      ui: { csp, domain, permissions: {}, prefersBorder: true },
      'openai/widgetDomain': domain,
      'openai/widgetCSP': { connect_domains: [], resource_domains: [], frame_domains: [cfg.publicOrigin] },
      'openai/widgetPrefersBorder': true,
      'openai/widgetDescription': 'The live S.C.O.P.E. calculator with the plan the assistant computed; the person can check and change it here.',
    };
  }
  return { ui: { csp, domain: claudeWidgetDomain(cfg.claudeMcpUrl), permissions: {}, prefersBorder: true } };
}

let skillsCache = null;
/** The skills of cfg.skillsDir, read once per process (a change needs a new build, so approved digests stay true). */
export function serverSkills(cfg, log) {
  if (!skillsCache || skillsCache.dir !== cfg.skillsDir) {
    skillsCache = { dir: cfg.skillsDir, skills: loadSkills(cfg.skillsDir) };
    if (log) log.info('skills', { count: skillsCache.skills.length, files: skillsCache.skills.reduce((a, s) => a + s.files.length, 0) });
  }
  return skillsCache.skills;
}

export function createMcpServer({ cfg, engine, catalog, log, flavor = 'claude' }) {
  const skills = serverSkills(cfg, log);
  const server = new McpServer(
    { name: 'scope', title: 'S.C.O.P.E. sample-size calculator', version: SERVER_VERSION },
    { instructions: [SERVER_INSTRUCTIONS, siteLanguages(cfg, log).instructions(), skillsInstructions(skills)].filter(Boolean).join('\n') },
  );
  for (const t of createTools({ cfg, engine, catalog, log })) server.registerTool(t.name, t.config, wrapHandler(t.name, t.handler, log, { flavor, scopeVersion: catalog && catalog.version }));
  if (viewHtml == null) viewHtml = fs.readFileSync(path.join(HERE, 'view.html'), 'utf8');
  const meta = viewResourceMeta(cfg, flavor);
  server.registerResource('scope-calculator-view', VIEW_URI, {
    title: 'S.C.O.P.E. calculator view',
    description: 'Shows the live calculator, opened on a plan, inside the chat (MCP Apps).',
    mimeType: VIEW_MIME,
    _meta: meta,
  }, async () => ({ contents: [{ uri: VIEW_URI, mimeType: VIEW_MIME, text: viewHtml, _meta: meta }] }));
  attachSkills(server, skills);   // #688: the skill's files as skill:// resources, skills/list, skills/get, the extension capability
  return server;
}

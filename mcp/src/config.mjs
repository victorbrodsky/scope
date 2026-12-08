// Configuration from the environment (every value has a default that works for a local run).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(HERE, '..');

function int(env, name, def, min, max) {
  const raw = env[name];
  if (raw == null || raw === '') return def;
  const v = Number.parseInt(raw, 10);
  if (!Number.isFinite(v)) throw new Error(`${name} must be an integer (got "${raw}")`);
  return Math.min(max, Math.max(min, v));
}

function baseUrl(raw, port) {
  const s = (raw && raw.trim()) || `http://127.0.0.1:${port}/scope/`;
  const u = new URL(s);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  u.search = ''; u.hash = '';
  return u.toString();
}

/** The Agent Skills the server delivers (#688): SKILLS_DIR ("" turns them off), else skills/ beside src/ (the image), else
 *  integrations/skills/ of the repository (a local run from a checkout). */
function skillsDir(env) {
  if (env.SKILLS_DIR != null) return env.SKILLS_DIR.trim() === '' ? '' : path.resolve(env.SKILLS_DIR);
  for (const d of [path.join(SERVER_ROOT, 'skills'), path.join(SERVER_ROOT, '..', 'integrations', 'skills')]) if (fs.existsSync(d)) return d;
  return '';
}

/** Reads the configuration from process.env, with optional overrides (tests). */
export function loadConfig(overrides = {}) {
  const env = { ...process.env, ...overrides };
  const port = int(env, 'PORT', 8080, 0, 65535);
  const poolSize = int(env, 'POOL_SIZE', 2, 1, 8);
  const cfg = {
    port,
    host: env.HOST || '0.0.0.0',
    publicBaseUrl: baseUrl(env.PUBLIC_BASE_URL, port),
    poolSize,
    callTimeoutMs: int(env, 'CALL_TIMEOUT_MS', 50000, 1000, 600000),
    backgroundCapMs: int(env, 'BACKGROUND_CAP_MS', 180000, 0, 1800000),
    backgroundMaxJobs: int(env, 'BACKGROUND_MAX_JOBS', poolSize, 0, 16),
    cacheTtlMs: int(env, 'RESULT_CACHE_TTL_MS', 600000, 0, 86400000),
    cacheMax: int(env, 'RESULT_CACHE_MAX', 32, 0, 1000),
    staticDir: path.resolve(env.STATIC_DIR || path.join(SERVER_ROOT, 'static')),
    serveStatic: /^(1|true|yes)$/i.test(env.SERVE_STATIC || ''),
    catalogDir: path.resolve(env.CATALOG_DIR || path.join(SERVER_ROOT, 'catalog')),
    skillsDir: skillsDir(env),
    openaiAppsChallenge: env.OPENAI_APPS_CHALLENGE || '',
    logLevel: String(env.LOG_LEVEL || 'info').toLowerCase(),
    headless: !/^(0|false|no)$/i.test(env.HEADLESS || ''),
    // #699: the server's version check (version.mjs): on unless SCOPE_VERSION_CHECK is 0, false, no or off
    versionCheck: !/^(0|false|no|off)$/i.test(String(env.SCOPE_VERSION_CHECK || '').trim()),
    versionUrl: (env.SCOPE_VERSION_URL && env.SCOPE_VERSION_URL.trim()) || 'https://samplesize.org/scope/version.json',
    versionCheckGapMs: int(env, 'SCOPE_VERSION_CHECK_GAP_MS', 60000, 0, 3600000),
    versionCheckTimeoutMs: int(env, 'SCOPE_VERSION_CHECK_TIMEOUT_MS', 10000, 100, 60000),
    versionCheckEveryMs: int(env, 'SCOPE_VERSION_CHECK_EVERY_MS', 21600000, 0, 604800000),
  };
  const u = new URL(cfg.publicBaseUrl);
  cfg.publicOrigin = u.origin;                // a bare origin (no path, no trailing slash), as MCP Apps frameDomains need
  cfg.basePath = u.pathname;                 // e.g. /scope/
  // The MCP endpoints live under the calculator's base path, so one address names both: https://example.com/scope/ (the page)
  // and https://example.com/scope/mcp (the server; /scope/mcp/chatgpt for ChatGPT). With the site at the root they are /mcp.
  cfg.mcpPath = cfg.basePath + 'mcp';
  cfg.chatgptMcpPath = cfg.mcpPath + '/chatgpt';
  cfg.healthPaths = ['/healthz', cfg.basePath + 'healthz'];
  // The exact MCP address Claude connects to: its view sandbox domain is derived from it (see server.mjs, claudeWidgetDomain).
  cfg.claudeMcpUrl = (env.CLAUDE_MCP_URL && env.CLAUDE_MCP_URL.trim()) || `${cfg.publicOrigin}${cfg.mcpPath}`;
  // The dedicated origin of the view for ChatGPT (unique per app); default: the calculator's origin.
  cfg.openaiWidgetDomain = env.OPENAI_WIDGET_DOMAIN && env.OPENAI_WIDGET_DOMAIN.trim() ? new URL(env.OPENAI_WIDGET_DOMAIN.trim()).origin : cfg.publicOrigin;
  return cfg;
}

// The Skills extension of MCP (io.modelcontextprotocol/skills, SEP-2640, the beta revision of github.com/modelcontextprotocol/ext-skills):
// the server delivers SCOPE's Agent Skill (scope-sample-size-planning) together with its tools, so an assistant that loads skills from
// MCP servers (Claude and Claude Code in public beta since 2026-11-24, VS Code behind a setting) gets the workflow with the connector
// alone, without a separate skill upload.
//   - Each file of a skill folder is a resource skill://<name>/<path>, read with the ordinary resources/read (text, byte for byte).
//   - skills/list returns one entry per skill: the URI of its SKILL.md, its frontmatter as JSON and the complete list of its files with
//     the SHA-256 digest and size of each, so a host can verify every file it reads; skills/get returns the same entry by URI and
//     answers -32602 for any other URI.
//   - The capability: "extensions": { "io.modelcontextprotocol/skills": {} } beside "resources" (no directory reads).
// This SDK (1.32) predates the extension, so the two methods are registered as custom request handlers, as the extension's
// implementations list advises for such servers. Connections negotiate a 2025 protocol revision, so results take the 2025 shape
// ({ skills }, { skill }) without the 2026 caching attributes. The skill files are read once, when the module loads them; a change to the
// skill needs a new server build, so the digests a host has approved stay true for the life of the build.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';

export const SKILLS_EXTENSION_ID = 'io.modelcontextprotocol/skills';
export const SKILL_LIMITS = { files: 512, bytes: 16 * 1024 * 1024 };   // the extension's per-skill limits
const NAME_RX = /^[a-z0-9]+(-[a-z0-9]+)*$/;                               // Agent Skills naming rule (at most 64 characters)
const MIME = { '.md': 'text/markdown', '.txt': 'text/plain', '.json': 'application/json', '.csv': 'text/csv', '.py': 'text/x-python',
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf' };

// ---- frontmatter: a strict subset of YAML 1.2 (core schema) -------------------------------------------------------------------------
// Block mappings of `key: value` nested by spaces, values plain, single- or double-quoted, on one line. Anything else (lists, block or
// multi-line scalars, flow collections, anchors, aliases, tags) is refused when the server starts, so the entry's frontmatter can never
// differ from what a host's own YAML parser reads in SKILL.md (the host compares the two).

export function splitFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(String(text).replace(/^﻿/, ''));
  if (!m) throw new Error('SKILL.md has no YAML frontmatter between --- lines');
  return m[1];
}

function scalar(raw, where) {
  const s = raw.trim();
  if (s.startsWith('"')) {
    const m = /^"((?:[^"\\]|\\.)*)"[ \t]*(?:#.*)?$/.exec(s);
    if (!m) throw new Error(`${where}: unterminated or trailing text after a double-quoted value`);
    try { return JSON.parse('"' + m[1] + '"'); } catch { throw new Error(`${where}: an escape that only YAML knows (use JSON escapes)`); }
  }
  if (s.startsWith("'")) {
    const m = /^'((?:[^']|'')*)'[ \t]*(?:#.*)?$/.exec(s);
    if (!m) throw new Error(`${where}: unterminated or trailing text after a single-quoted value`);
    return m[1].replace(/''/g, "'");
  }
  if (/^[[{&*!|>%@`]/.test(s) || /^[-?:](\s|$)/.test(s)) throw new Error(`${where}: flow collections, anchors, aliases, tags, block scalars and lists are not supported`);
  let v = s;
  const c = v.search(/[ \t]#/);
  if (c >= 0) v = v.slice(0, c).trimEnd();
  if (/:(\s|$)/.test(v)) throw new Error(`${where}: a plain value may not contain ": " (quote it)`);
  if (v === '' || /^(~|null|Null|NULL)$/.test(v)) return null;
  if (/^(true|True|TRUE)$/.test(v)) return true;
  if (/^(false|False|FALSE)$/.test(v)) return false;
  if (/^[-+]?[0-9]+$/.test(v)) { const n = Number(v); if (!Number.isSafeInteger(n)) throw new Error(`${where}: an integer beyond JSON's safe range`); return n; }
  if (/^0o[0-7]+$/.test(v)) return parseInt(v.slice(2), 8);
  if (/^0x[0-9a-fA-F]+$/.test(v)) return parseInt(v.slice(2), 16);
  if (/^[-+]?(\.[0-9]+|[0-9]+(\.[0-9]*)?)([eE][-+]?[0-9]+)?$/.test(v)) return Number(v);
  if (/^[-+]?\.(inf|Inf|INF)$/.test(v) || /^\.(nan|NaN|NAN)$/.test(v)) throw new Error(`${where}: infinity and NaN have no JSON form`);
  return v;
}

export function parseFrontmatter(yaml) {
  const root = {};
  const stack = [{ indent: 0, obj: root }];
  let pending = null;                                    // a key whose value is a nested mapping on the following lines
  const lines = String(yaml).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (/^[ \t]*(#.*)?$/.test(raw)) continue;
    const lead = /^[ \t]*/.exec(raw)[0];
    if (lead.includes('\t')) throw new Error(`frontmatter line ${i + 1}: tab indentation`);
    const indent = lead.length;
    const m = /^([A-Za-z0-9_][A-Za-z0-9_.-]*):(?:[ \t]+(.*))?$/.exec(raw.slice(indent));
    if (!m) throw new Error(`frontmatter line ${i + 1}: not a "key: value" line (lists, block scalars and multi-line values are not supported)`);
    const top = () => stack[stack.length - 1];
    if (pending) {
      if (indent > top().indent) { const child = {}; pending.obj[pending.key] = child; stack.push({ indent, obj: child }); }
      pending = null;
    }
    while (indent < top().indent) stack.pop();
    if (indent !== top().indent) throw new Error(`frontmatter line ${i + 1}: inconsistent indentation`);
    const obj = top().obj, key = m[1], rest = m[2];
    if (Object.prototype.hasOwnProperty.call(obj, key)) throw new Error(`frontmatter line ${i + 1}: duplicate key ${key}`);
    if (rest === undefined || /^(#.*)?$/.test(rest.trim())) { obj[key] = null; pending = { obj, key }; continue; }
    obj[key] = scalar(rest, `frontmatter line ${i + 1} (${key})`);
  }
  return root;
}

// ---- the skills on disk -------------------------------------------------------------------------------------------------------------

function walk(root) {
  const out = [];
  (function rec(rel) {
    for (const n of fs.readdirSync(path.join(root, rel)).sort()) {
      if (n.startsWith('.')) continue;
      const r = rel ? rel + '/' + n : n;
      const st = fs.statSync(path.join(root, r));
      if (st.isDirectory()) rec(r); else if (st.isFile()) out.push(r);
    }
  })('');
  return out;
}

/** The skills in `dir` (one folder per skill, each with a SKILL.md), read once. A missing `dir` gives none. Throws on a skill that breaks
 *  a rule of the extension or of the Agent Skills format, so a defective build fails its start instead of serving a defective skill. */
export function loadSkills(dir) {
  if (!dir || !fs.existsSync(dir)) return [];
  const skills = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const root = path.join(dir, name);
    if (name.startsWith('.') || !fs.statSync(root).isDirectory() || !fs.existsSync(path.join(root, 'SKILL.md'))) continue;
    const rels = walk(root).sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a < b ? -1 : a > b ? 1 : 0));
    const uriOf = (rel) => `skill://${name}/${rel.split('/').map(encodeURIComponent).join('/')}`;
    const files = rels.map((rel) => {
      const bytes = fs.readFileSync(path.join(root, rel));
      let text = null;
      try { const t = new TextDecoder('utf-8', { fatal: true }).decode(bytes); if (Buffer.from(t, 'utf8').equals(bytes)) text = t; } catch { /* binary */ }
      return { rel, uri: uriOf(rel), bytes, text, size: bytes.length, mimeType: MIME[path.extname(rel).toLowerCase()] || (text != null ? 'text/plain' : 'application/octet-stream'),
        digest: 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex') };
    });
    const main = files[0];
    if (main.text == null) throw new Error(`skill ${name}: SKILL.md is not UTF-8 text`);
    const frontmatter = parseFrontmatter(splitFrontmatter(main.text));
    if (frontmatter.name !== name) throw new Error(`skill ${name}: the frontmatter name (${frontmatter.name}) differs from the folder name`);
    if (!NAME_RX.test(name) || name.length > 64) throw new Error(`skill ${name}: the name breaks the Agent Skills naming rule`);
    if (typeof frontmatter.description !== 'string' || !frontmatter.description || frontmatter.description.length > 1024) {
      throw new Error(`skill ${name}: the description is missing or longer than 1,024 characters`);
    }
    const total = files.reduce((a, f) => a + f.size, 0);
    if (files.length > SKILL_LIMITS.files || total > SKILL_LIMITS.bytes) throw new Error(`skill ${name}: over the extension's limits (${files.length} files, ${total} bytes)`);
    const entry = { uri: main.uri, frontmatter, resources: files.map((f) => ({ uri: f.uri, digest: f.digest, size: f.size })) };
    skills.push({ name, entry, files, bytes: total });
  }
  return skills;
}

// ---- the MCP side -------------------------------------------------------------------------------------------------------------------

const ListSkillsRequestSchema = z.object({ method: z.literal('skills/list'), params: z.looseObject({ cursor: z.string().optional() }).optional() });
const GetSkillRequestSchema = z.object({ method: z.literal('skills/get'), params: z.looseObject({ uri: z.string() }) });

/** The pointer the server's instructions carry (a host without the extension can still read the skill by its URI). */
export function skillsInstructions(skills) {
  if (!skills.length) return '';
  return 'The workflow in full is the skill ' + skills.map((s) => s.entry.uri).join(', ') +
    ' (skills/list and skills/get describe it; resources/read returns each of its files).';
}

/** Adds the skills to an McpServer before it connects: their files as resources, the two methods and the capability. */
export function attachSkills(server, skills) {
  if (!skills.length) return false;
  for (const s of skills) {
    for (const f of s.files) {
      const main = f.rel === 'SKILL.md';
      const meta = main ? { title: s.name, description: s.entry.frontmatter.description, mimeType: f.mimeType }
        : { title: `${s.name}: ${f.rel}`, mimeType: f.mimeType };
      const content = f.text != null ? { uri: f.uri, mimeType: f.mimeType, text: f.text } : { uri: f.uri, mimeType: f.mimeType, blob: f.bytes.toString('base64') };
      server.registerResource(main ? s.name : `${s.name}/${f.rel}`, f.uri, meta, async () => ({ contents: [content] }));
    }
  }
  server.server.registerCapabilities({ extensions: { [SKILLS_EXTENSION_ID]: {} } });
  const entries = skills.map((s) => s.entry);
  const byUri = new Map(entries.map((e) => [e.uri, e]));
  server.server.setRequestHandler(ListSkillsRequestSchema, async () => ({ skills: entries }));
  server.server.setRequestHandler(GetSkillRequestSchema, async (req) => {
    const e = byUri.get(req.params.uri);
    if (!e) throw new McpError(ErrorCode.InvalidParams, `Not a skill this server serves: ${req.params.uri}`);
    return { skill: e };
  });
  return true;
}

// #688: the server delivers SCOPE's skill with its tools (the MCP Skills extension, io.modelcontextprotocol/skills): the capability,
// skills/list and skills/get, the skill:// resources byte for byte, the pointer in the instructions, both endpoints, and the strict
// frontmatter parser that keeps the entry equal to what a host's YAML parser reads in SKILL.md.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { startServer, mcpClient } from './helpers.mjs';
import { parseFrontmatter, splitFrontmatter, loadSkills, SKILLS_EXTENSION_ID } from '../src/skills.mjs';
import { loadConfig } from '../src/config.mjs';

const NAME = 'scope-sample-size-planning';
const Resource = z.object({ uri: z.string(), digest: z.string().regex(/^sha256:[0-9a-f]{64}$/), size: z.number().int().nonnegative() });
const Entry = z.looseObject({ uri: z.string(), frontmatter: z.looseObject({ name: z.string(), description: z.string() }), resources: z.array(Resource) });
const ListResult = z.looseObject({ skills: z.array(Entry) });
const GetResult = z.looseObject({ skill: Entry });

function filesOnDisk(dir) {
  const out = [];
  (function rec(rel) {
    for (const n of fs.readdirSync(path.join(dir, rel)).sort()) {
      if (n.startsWith('.')) continue;
      const r = rel ? rel + '/' + n : n;
      if (fs.statSync(path.join(dir, r)).isDirectory()) rec(r); else out.push(r);
    }
  })('');
  return out;
}

describe('the frontmatter parser (a strict subset of YAML 1.2)', () => {
  it('reads the subset with the core schema typing', () => {
    const fm = parseFrontmatter([
      'name: a-b', 'description: Plans things, e.g. a (b) at https://x.org/y.', 'license: CC-BY-SA-4.0', 'n: 12', 'f: 1.5', 't: true', 'z: ~',
      'q: "93.36"', "s: 'it''s'", 'metadata:', '  k: "v"', '  deep:', '    x: 1', 'after: done # a comment', '# a comment line',
    ].join('\n'));
    assert.deepEqual(fm, { name: 'a-b', description: 'Plans things, e.g. a (b) at https://x.org/y.', license: 'CC-BY-SA-4.0', n: 12, f: 1.5,
      t: true, z: null, q: '93.36', s: "it's", metadata: { k: 'v', deep: { x: 1 } }, after: 'done' });
  });
  it('refuses what it would not read exactly', () => {
    for (const bad of ['a:\n  - x', 'a: |\n  b', 'a: >\n  b', 'a: [1, 2]', 'a: {b: 1}', 'a: &x b', 'a: *x', 'a: !!str b', 'a: b: c',
      'a: 1\na: 2', 'a:\n\tb: 1', 'a: .inf', 'a: "x\\q"', 'a: "open', '- a']) {
      assert.throws(() => parseFrontmatter(bad), undefined, JSON.stringify(bad));
    }
  });
  it('reads the skill the server delivers, and the skill is valid', () => {
    const cfg = loadConfig();
    assert.ok(cfg.skillsDir && fs.existsSync(path.join(cfg.skillsDir, NAME, 'SKILL.md')), 'skills folder: ' + cfg.skillsDir);
    const skills = loadSkills(cfg.skillsDir);
    const s = skills.find((x) => x.name === NAME);
    assert.ok(s, 'the skill is loaded');
    const fm = parseFrontmatter(splitFrontmatter(fs.readFileSync(path.join(cfg.skillsDir, NAME, 'SKILL.md'), 'utf8')));
    assert.equal(fm.name, NAME); assert.equal(fm.license, 'CC-BY-SA-4.0');
    assert.ok(fm.description.length > 100 && fm.description.length <= 1024);
    assert.equal(typeof fm.metadata['scope-version'], 'string');
  });
  it('a missing folder serves no skill', () => { assert.deepEqual(loadSkills(path.join(process.cwd(), 'no-such-folder')), []); });
});

describe('Skills over MCP', () => {
  let srv; let client; let dir;
  before(async () => { dir = path.join(loadConfig().skillsDir, NAME); srv = await startServer(); client = await mcpClient(srv.origin); });
  after(async () => { try { await client.close(); } catch { /* closed */ } await srv.stop(); });

  it('declares the extension beside the resources capability', () => {
    const caps = client.getServerCapabilities();
    assert.ok(caps.resources, 'resources');
    assert.deepEqual(caps.extensions && caps.extensions[SKILLS_EXTENSION_ID], {});
  });

  it('skills/list: one complete entry, each file with the digest and size of its bytes on disk', async () => {
    const r = await client.request({ method: 'skills/list', params: {} }, ListResult);
    assert.equal(r.skills.length, 1);
    const e = r.skills[0];
    assert.equal(e.uri, `skill://${NAME}/SKILL.md`);
    assert.equal(e.frontmatter.name, NAME);
    assert.deepEqual(e.frontmatter, parseFrontmatter(splitFrontmatter(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'))));
    const disk = filesOnDisk(dir);
    assert.deepEqual(e.resources.map((x) => x.uri).sort(), disk.map((f) => `skill://${NAME}/${f}`).sort());
    for (const x of e.resources) {
      const b = fs.readFileSync(path.join(dir, x.uri.slice(`skill://${NAME}/`.length)));
      assert.equal(x.size, b.length, x.uri);
      assert.equal(x.digest, 'sha256:' + crypto.createHash('sha256').update(b).digest('hex'), x.uri);
    }
  });

  it('skills/get: the same entry by URI; any other URI is -32602', async () => {
    const l = await client.request({ method: 'skills/list', params: {} }, ListResult);
    const g = await client.request({ method: 'skills/get', params: { uri: `skill://${NAME}/SKILL.md` } }, GetResult);
    assert.deepEqual(g.skill, l.skills[0]);
    await assert.rejects(client.request({ method: 'skills/get', params: { uri: 'skill://another/SKILL.md' } }, GetResult), (err) => err.code === -32602);
    await assert.rejects(client.request({ method: 'skills/get', params: { uri: `skill://${NAME}/references/tools.md` } }, GetResult), (err) => err.code === -32602);
  });

  it('resources/read returns every file byte for byte, and resources/list lists them beside the view', async () => {
    const { skill } = await client.request({ method: 'skills/get', params: { uri: `skill://${NAME}/SKILL.md` } }, GetResult);
    for (const x of skill.resources) {
      const rd = await client.readResource({ uri: x.uri });
      const c = rd.contents[0];
      assert.equal(c.uri, x.uri); assert.equal(c.mimeType, 'text/markdown');
      const b = Buffer.from(c.text, 'utf8');
      assert.equal(b.length, x.size, x.uri);
      assert.equal('sha256:' + crypto.createHash('sha256').update(b).digest('hex'), x.digest, x.uri);
    }
    const { resources } = await client.listResources();
    assert.ok(resources.some((r) => r.uri === 'ui://scope/calculator.html'), 'the view');
    const main = resources.find((r) => r.uri === `skill://${NAME}/SKILL.md`);
    assert.ok(main, 'SKILL.md is listed'); assert.equal(main.name, NAME); assert.equal(main.mimeType, 'text/markdown');
    assert.equal(main.description, skill.frontmatter.description);
    assert.equal(resources.filter((r) => r.uri.startsWith(`skill://${NAME}/`)).length, skill.resources.length);
  });

  it('the instructions point to the skill', () => {
    assert.match(client.getInstructions() || '', new RegExp(`skill://${NAME}/SKILL\\.md`));
  });

  it('the ChatGPT endpoint serves the same skill', async () => {
    const gpt = await mcpClient(srv.origin, '/scope/mcp/chatgpt');
    try {
      assert.deepEqual(gpt.getServerCapabilities().extensions[SKILLS_EXTENSION_ID], {});
      const a = await client.request({ method: 'skills/list', params: {} }, ListResult);
      const b = await gpt.request({ method: 'skills/list', params: {} }, ListResult);
      assert.deepEqual(b, a);
    } finally { await gpt.close(); }
  });

  it('SKILLS_DIR="" turns the extension off (no capability, no method, no skill resources)', async () => {
    const off = await startServer({ SKILLS_DIR: '' });
    const c = await mcpClient(off.origin);
    try {
      assert.equal((c.getServerCapabilities().extensions || {})[SKILLS_EXTENSION_ID], undefined);
      await assert.rejects(c.request({ method: 'skills/list', params: {} }, ListResult), (err) => err.code === -32601);
      assert.equal((await c.listResources()).resources.filter((r) => r.uri.startsWith('skill://')).length, 0);
      assert.doesNotMatch(c.getInstructions() || '', /skill:\/\//);
    } finally { await c.close(); await off.stop(); }
  });
});

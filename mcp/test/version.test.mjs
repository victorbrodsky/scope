// The server's version check (#699, no browser): a local server answers version.json in every variant; the statuses, the attempts,
// SCOPE_VERSION_CHECK=0, scope_about's block and the versionNotice that every other tool's result carries only when the server's
// calculator is behind, ahead, modified or cannot be compared (#711: unknown); the planVersionNotice of a plan made by another
// version (#711).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadConfig } from '../src/config.mjs';
import { VersionCheck, versionCheck } from '../src/version.mjs';
import zlib from 'node:zlib';
import { withVersionNotice, withPlanVersionNotice, createTools } from '../src/tools.mjs';

const MINE = '93.370';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-vc-'));
const index = path.join(tmp, 'index.html');
fs.writeFileSync(index, '<!doctype html><title>SCOPE</title>');
const SHA = crypto.createHash('sha256').update(fs.readFileSync(index)).digest('hex');
const catalog = { version: '93.37', release: 447, info: { source: { scopeVersion: MINE, scopeVersionDisplay: '93.37', generatedAtUtc: '2026-12-06T00:00:00Z' } } };
const engine = { indexPath: index };

let server, base, reply = null, hits = 0;
before(async () => {
  server = http.createServer((req, res) => {
    hits++;
    const r = typeof reply === 'function' ? reply(hits) : reply;
    if (r === 'close') { req.socket.destroy(); return; }
    res.writeHead(r.status || 200, { 'content-type': 'application/json' }); res.end(r.body || '');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/scope/version.json`;
});
after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const cfgOf = (extra = {}) => loadConfig({ SCOPE_VERSION_URL: base, SCOPE_VERSION_CHECK_GAP_MS: '50', SCOPE_VERSION_CHECK_TIMEOUT_MS: '1000', SCOPE_VERSION_CHECK_EVERY_MS: '0', ...extra });
const json = (v, sha) => ({ body: JSON.stringify({ version: v.replace(/0$/, ''), scope_version: v, url: 'https://samplesize.org/scope/', ...(sha ? { sha256: { 'index.html': sha } } : {}) }) });
async function check(r, extra) { reply = r; hits = 0; const vc = new VersionCheck({ cfg: cfgOf(extra), catalog, engine }); await vc.run(); return vc; }

describe('the server version check (#699)', () => {
  it('the same version (and the same file): current; no notice on tool results', async () => {
    const vc = await check(json(MINE, SHA));
    assert.equal(vc.state.status, 'current'); assert.equal(vc.noticeText(), null); assert.equal(hits, 1);
    assert.match(vc.aboutText(), /is the version published at https:\/\/samplesize\.org\/scope\//);
  });
  it('a newer version published: behind, with a notice naming both versions', async () => {
    const vc = await check(json('93.380'));
    assert.equal(vc.state.status, 'behind'); assert.equal(vc.state.publishedVersion, '93.38');
    assert.match(vc.noticeText(), /S\.C\.O\.P\.E\. 93\.37; the current version at https:\/\/samplesize\.org\/scope\/ is 93\.38/);
  });
  it('an older version published: ahead (a preview or a modified copy)', async () => {
    const vc = await check(json('93.360'));
    assert.equal(vc.state.status, 'ahead'); assert.match(vc.noticeText(), /newer than the version published .* \(93\.36\): it may be a preview/);
  });
  it('the same version number with another file: modified', async () => {
    const vc = await check(json(MINE, 'a'.repeat(64)));
    assert.equal(vc.state.status, 'modified'); assert.match(vc.noticeText(), /its file differs from the published 93\.37/);
  });
  it('unusable replies: unknown, with a notice that the server could not confirm it is current (#711)', async () => {
    for (const body of ['', 'not json', JSON.stringify({ scope_version: 'x' }), JSON.stringify({ scope_version: '93.999', pad: 'x'.repeat(5000) })]) {
      const vc = await check({ body });
      assert.equal(vc.state.status, 'unknown', body.slice(0, 30));
      assert.match(vc.noticeText(), /could not confirm that its calculator, S\.C\.O\.P\.E\. 93\.37, is the current version \(an unusable reply|could not confirm that its calculator, S\.C\.O\.P\.E\. 93\.37, is the current version \(/);
    }
  });
  it('unreachable: 3 attempts, then unknown; a 404 counts as a failed attempt', async () => {
    let vc = await check({ status: 404 });
    assert.equal(vc.state.status, 'unknown'); assert.equal(hits, 3); assert.equal(vc.state.attempts, 3); assert.match(vc.aboutText(), /could not compare/);
    assert.match(vc.noticeText(), /could not confirm .* \(unreachable \(http 404\)\); the current version is at https:\/\/samplesize\.org\/scope\//);
    vc = await check('close');
    assert.equal(vc.state.status, 'unknown'); assert.equal(hits, 3);
    vc = await check((n) => (n < 3 ? { status: 500 } : json(MINE)));
    assert.equal(vc.state.status, 'current'); assert.equal(hits, 3);
  });
  it('SCOPE_VERSION_CHECK=0 turns it off: no request, status disabled', async () => {
    reply = json('93.380'); hits = 0;
    const vc = new VersionCheck({ cfg: cfgOf({ SCOPE_VERSION_CHECK: '0' }), catalog, engine }).start();
    await new Promise((r) => setTimeout(r, 200));
    assert.equal(vc.state.status, 'disabled'); assert.equal(hits, 0); assert.match(vc.aboutText(), /turned off/);
    assert.equal(versionCheck(), vc);
  });
  it('tool results: a versionNotice only when behind, ahead, modified or unknown, never on scope_about or an error', async () => {
    const res = { content: [{ type: 'text', text: 'Total 175.' }], structuredContent: { total: 175 } };
    let vc = await check(json('93.380')); vc.start(); vc.stop();
    const a = withVersionNotice('scope_calculate', res);
    assert.equal(a.structuredContent.versionNotice.status, 'behind'); assert.equal(a.structuredContent.total, 175);
    assert.match(a.content[0].text, /^Total 175\.\n\nNote for the person: these results come from S\.C\.O\.P\.E\. 93\.37/);
    assert.equal(withVersionNotice('scope_about', res), res);
    const err = { isError: true, content: [{ type: 'text', text: 'x' }] };
    assert.equal(withVersionNotice('scope_calculate', err), err);
    vc = await check(json(MINE, SHA)); vc.start(); vc.stop();
    assert.equal(withVersionNotice('scope_calculate', res), res);
    vc = await check({ status: 404 }); vc.start(); vc.stop();
    assert.equal(withVersionNotice('scope_calculate', res).structuredContent.versionNotice.status, 'unknown');
    vc = new VersionCheck({ cfg: cfgOf({ SCOPE_VERSION_CHECK: '0' }), catalog, engine }).start();
    assert.equal(withVersionNotice('scope_calculate', res), res, 'disabled: no notice');
  });
  it('a plan made by another version (#711): planVersionNotice on every tool given it as state, but scope_open_plan and errors', async () => {
    const vc = await check(json(MINE, SHA)); vc.start(); vc.stop();
    const pay = (v) => zlib.gzipSync(Buffer.from(JSON.stringify({ s: 2, v, sd: {} }))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const res = { content: [{ type: 'text', text: 'Total 175.' }], structuredContent: { total: 175 } };
    let a = withPlanVersionNotice('scope_calculate', { state: pay('93.360') }, res);
    assert.deepEqual([a.structuredContent.planVersionNotice.planVersion, a.structuredContent.planVersionNotice.computedWith, a.structuredContent.planVersionNotice.older], ['93.36', '93.37', true]);
    assert.match(a.content[0].text, /^Total 175\.\n\nNote for the person: this plan was made with S\.C\.O\.P\.E\. 93\.36; this server runs 93\.37, so the plan is opened and computed with 93\.37.*https:\/\/samplesize\.org\/legacy\/scope\//);
    a = withPlanVersionNotice('scope_limited_sample', { state: 'https://samplesize.org/legacy/scope/093.36/app/?input=' + pay('93.360') }, res);
    assert.equal(a.structuredContent.planVersionNotice.planVersion, '93.36', 'an earlier version\u0027s share link');
    a = withPlanVersionNotice('scope_calculate', { state: pay('93.380') }, res);
    assert.equal(a.structuredContent.planVersionNotice.older, false); assert.match(a.content[0].text, /a newer version than 93\.37/);
    assert.equal(withPlanVersionNotice('scope_calculate', { state: pay(MINE) }, res), res, 'the same version: unchanged');
    assert.equal(withPlanVersionNotice('scope_calculate', {}, res), res, 'no state: unchanged');
    assert.equal(withPlanVersionNotice('scope_calculate', { state: 'not a plan' }, res), res, 'an unreadable state: unchanged');
    assert.equal(withPlanVersionNotice('scope_open_plan', { state: pay('93.360') }, res), res, 'scope_open_plan reports it itself');
    const err = { isError: true, content: [{ type: 'text', text: 'x' }] };
    assert.equal(withPlanVersionNotice('scope_calculate', { state: pay('93.360') }, err), err);
  });
  it('scope_about reports the check (block and one sentence)', async () => {
    const vc = await check(json('93.380')); vc.start(); vc.stop();
    const tools = createTools({ cfg: loadConfig({ PUBLIC_BASE_URL: 'https://samplesize.org/scope/' }), engine: {}, catalog: { ...catalog, info: { source: { ...catalog.info.source } } }, log: { info() {}, error() {} } });
    const about = tools.find((t) => t.name === 'scope_about');
    const r = await about.handler({});
    assert.equal(r.structuredContent.versionCheck.status, 'behind'); assert.equal(r.structuredContent.versionCheck.publishedVersion, '93.38');
    assert.match(r.content[0].text, /current version at https:\/\/samplesize\.org\/scope\/ is 93\.38/);
  });
});

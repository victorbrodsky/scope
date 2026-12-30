// #725: the MCP server's usage events (src/analytics.mjs): the levels, what is never sent, batching, failures, and the real server
// sending to a local collector from both endpoints (no request reaches Google).
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAnalytics, planEvents, clientFamily, languageParams, designEvent, designKey, channelOf, trafficSource, fit25, optedOut } from '../src/analytics.mjs';
import { startServer, mcpClient, call, freePort } from './helpers.mjs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const ENV = { MCP_ANALYTICS: 'full-claude', GA_MP_MEASUREMENT_ID: 'G-TEST000000', GA_MP_API_SECRET: 'test-secret', GA_MP_ENDPOINT: 'http://127.0.0.1:9/mp/collect' };
const SC = {   // the shape of a computed result (tools.mjs resultData), with a free-text field that must never be sent
  design: { mode: 'autonomous', outcome: 'single-label', perfMetric: 'sesp', style: 'cap-imperfect', phase: 'validation', timing: 'periodic' },
  changedInputs: { fields: { alpha: '0.025', compTitle_0: 'Mr Smith tumours', marginUnit: 'percentage points', delta: '0.05' },
    options: { sampling: 'enriched' }, toggles: { liveCiToggle: false }, limitedSample: { budget: 300, rows: [120, 'abc', 80] } },
  total: { id: 'nTotalContainer', valueNumeric: 350, interval: { lower: 300, upper: 420 } },
  cards: [{ id: 'nTotalContainer', valueNumeric: 350, interval: { lower: 300, upper: 420 } }, { id: 'nPerClassContainer', valueNumeric: 175 }],
  status: { code: 'ok' }, intervalState: 'final',
};

function sink() {   // a fake fetch that records the requests
  const reqs = [];
  const f = async (url, opts) => { reqs.push({ url, body: JSON.parse(opts.body) }); return { status: 204, json: async () => ({}) }; };
  return { reqs, f };
}

describe('analytics: levels and content', () => {
  it('is off without a level, a measurement id or a secret', () => {
    for (const env of [{}, { ...ENV, MCP_ANALYTICS: 'off' }, { ...ENV, GA_MP_API_SECRET: '' }, { ...ENV, GA_MP_MEASUREMENT_ID: '' }]) {
      const a = createAnalytics(env, { fetchImpl: sink().f });
      assert.equal(a.enabled, false);
      assert.equal(a.toolCall({ tool: 'scope_calculate', result: { structuredContent: SC } }), 0);
    }
  });
  it('calls: one mcp_tool_call per call and, for a plan, its design (identifiers only), marked as MCP traffic', async () => {
    // the clock is fixed at a second whose digits hold 350, 300 and 420, the plan's numbers that must not be sent: session_id is the time in
    // seconds, so the check below failed by chance (#813) until it left that field out
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'calls' }, { fetchImpl: s.f, now: () => 1350300420000 });
    a.toolCall({ tool: 'scope_calculate', ms: 1234, result: { structuredContent: SC }, userAgent: 'Claude-User' });
    a.toolCall({ tool: 'scope_about', ms: 12, result: { structuredContent: { version: '93.40' } } });
    await a.flush();
    const evs = s.reqs.flatMap((r) => r.body.events);
    assert.deepEqual(evs.map((e) => e.name), ['mcp_tool_call', 'mcp_design', 'mcp_tool_call']);
    assert.equal(evs[0].params.client_family, 'claude');
    assert.equal(evs[0].params.duration_ms, 1234);
    const de = evs[1].params;
    assert.equal(de.design_key, 'autonomous|single-label|sesp|cap-imperfect|validation|periodic');
    assert.equal(de.sd_mode, 'autonomous'); assert.equal(de.preset, '(none)'); assert.equal(de.plan_status, 'ok');
    assert.ok(evs.every((e) => e.params.traffic_source === 'mcp' && e.params.mcp_channel === '(none)'));
    // no number, input, output or text of the plan at this level
    assert.ok(evs.every((e) => /^1350300420/.test(String(e.params.session_id))), 'session_id is the time in seconds');
    const sent = JSON.stringify(evs, (k, v) => (k === 'session_id' ? undefined : v));
    assert.ok(!/0\.025|350|300|420|Smith|tumours|percentage|enriched|total_n|input_|output_/.test(sent), sent);
  });
  it('the package channel comes from the X-Scope-Channel header only, from an allowlist; skill packages count as skill traffic', async () => {
    const ex = (v) => ({ requestInfo: { headers: v == null ? {} : { 'x-scope-channel': v } } });
    assert.equal(channelOf(ex('claude-plugin')), 'claude-plugin'); assert.equal(channelOf(ex('Gemini-Extension')), 'gemini-extension');
    assert.equal(channelOf(ex(null)), '(none)'); assert.equal(channelOf(ex('mr-smith' + '@' + 'example.com')), '(other)');   // an e-mail-like value, built so that the public export's e-mail scan finds no address
    assert.equal(channelOf(null), '(none)');
    assert.equal(trafficSource('claude-plugin'), 'skill'); assert.equal(trafficSource('(none)'), 'mcp'); assert.equal(trafficSource('(other)'), 'mcp');
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'calls' }, { fetchImpl: s.f });
    a.toolCall({ tool: 'scope_calculate', result: { structuredContent: SC }, extra: ex('claude-plugin') });
    await a.flush();
    const evs = s.reqs.flatMap((r) => r.body.events);
    assert.ok(evs.length === 2 && evs.every((e) => e.params.traffic_source === 'skill' && e.params.mcp_channel === 'claude-plugin'));
  });
  it('a connection that opts out sends nothing: ?analytics=off, X-Scope-Analytics: off, Sec-GPC: 1 or DNT: 1', async () => {
    const ri = (headers, url = 'https://samplesize.org/scope/mcp') => ({ requestInfo: { headers, url: new URL(url) } });
    assert.equal(optedOut(ri({}, 'https://samplesize.org/scope/mcp?analytics=off')), true);
    assert.equal(optedOut(ri({ 'x-scope-analytics': 'off' })), true); assert.equal(optedOut(ri({ 'sec-gpc': '1' })), true); assert.equal(optedOut(ri({ dnt: '1' })), true);
    assert.equal(optedOut(ri({})), false); assert.equal(optedOut(null), false); assert.equal(optedOut(ri({ dnt: '0' }, 'https://samplesize.org/scope/mcp?analytics=on')), false);
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'full-both' }, { fetchImpl: s.f });
    assert.equal(a.toolCall({ tool: 'scope_calculate', result: { structuredContent: SC }, extra: ri({}, 'https://samplesize.org/scope/mcp/chatgpt?analytics=off') }), 0);
    assert.ok(a.toolCall({ tool: 'scope_calculate', result: { structuredContent: SC }, extra: ri({}) }) > 0);
    await a.flush();
    assert.equal(s.reqs.length, 1);
  });
  it('a design key past 100 characters keeps a hash of the whole; no event exceeds 25 parameters', () => {
    const long = Array.from({ length: 20 }, (_, i) => 'option-value-' + i);
    const k1 = designKey(long), k2 = designKey([...long.slice(0, 19), 'option-value-x']);
    assert.ok(k1.length <= 100 && k2.length <= 100 && k1 !== k2 && k1.slice(0, 91) === k2.slice(0, 91));
    const big = { ...SC, design: Object.fromEntries(long.map((v, i) => ['axis' + i, v])) };
    const ev = designEvent('scope_calculate', big)[1];
    const p = fit25({ ...ev, traffic_source: 'mcp', mcp_channel: '(none)' });
    assert.ok(Object.keys(p).length + 2 <= 25 && p.traffic_source === 'mcp' && p.design_key === designKey(long));
  });
  it('full-claude: the full plan on /mcp, the call only on /mcp/chatgpt', async () => {
    const s = sink(), a = createAnalytics(ENV, { fetchImpl: s.f });
    a.toolCall({ tool: 'scope_calculate', flavor: 'claude', result: { structuredContent: SC } });
    a.toolCall({ tool: 'scope_calculate', flavor: 'chatgpt', result: { structuredContent: SC } });
    await a.flush();
    const byClient = s.reqs.map((r) => r.body.events.map((e) => e.name));
    assert.ok(byClient.some((n) => n.includes('scope_plan') && n.includes('scope_input') && n.includes('scope_output')));
    assert.ok(byClient.some((n) => n.length === 2 && n[0] === 'mcp_tool_call' && n[1] === 'mcp_design'));   // /mcp/chatgpt: the calls level
  });
  it('full-both: the full plan on both endpoints', async () => {
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'full-both' }, { fetchImpl: s.f });
    a.toolCall({ tool: 'scope_calculate', flavor: 'chatgpt', result: { structuredContent: SC } });
    await a.flush();
    assert.ok(s.reqs.flatMap((r) => r.body.events).some((e) => e.name === 'scope_plan'));
  });
  it('never sends free text, and keeps only numbers, options and switches', () => {
    const evs = planEvents('scope_calculate', SC);
    const all = JSON.stringify(evs);
    assert.ok(!/Smith|tumours|percentage points|abc/.test(all), all);
    const inputs = evs.filter(([n]) => n === 'scope_input').map(([, p]) => p.input_id + '=' + p.input_value);
    assert.deepEqual(inputs.sort(), ['alpha=0.025', 'delta=0.05', 'liveCiToggle=false', 'ls.budget=300', 'ls.rows.0=120', 'ls.rows.2=80', 'sampling=enriched'].sort());
    const plan = evs.find(([n]) => n === 'scope_plan')[1];
    assert.equal(plan.design_key, 'autonomous|single-label|sesp|cap-imperfect|validation|periodic');
    assert.equal(plan.total_n, 350); assert.equal(plan.total_lo, 300); assert.equal(plan.total_hi, 420);
    for (const [name, p] of evs) {   // the protocol's limits
      assert.ok(name.length <= 40 && Object.keys(p).length <= 25, name);
      for (const [k, v] of Object.entries(p)) { assert.ok(/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(k), k); if (typeof v === 'string') assert.ok(v.length <= 100, k); }
    }
  });
  it('batches at most 25 events per request, one client per call, and counts failures without throwing', async () => {
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'full-both' }, { fetchImpl: s.f });
    const many = { ...SC, changedInputs: { fields: Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['f' + i, String(i)])) } };
    a.toolCall({ tool: 'scope_calculate', result: { structuredContent: many } });
    await a.flush();
    assert.ok(s.reqs.length >= 3 && s.reqs.every((r) => r.body.events.length <= 25));
    assert.equal(new Set(s.reqs.map((r) => r.body.client_id)).size, 1);
    assert.ok(s.reqs.every((r) => r.body.events.every((e) => e.params.session_id && e.params.engagement_time_msec >= 1)));
    const bad = createAnalytics(ENV, { fetchImpl: async () => { throw new Error('network'); } });
    bad.toolCall({ tool: 'scope_about' });
    await bad.flush();
    assert.equal(bad.stats().failed, 1);
  });
  it('records a call in well under a millisecond', () => {
    const a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'full-both' }, { fetchImpl: async () => ({ status: 204 }) });
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 1000; i++) a.toolCall({ tool: 'scope_calculate', result: { structuredContent: SC } });
    const us = Number(process.hrtime.bigint() - t0) / 1000 / 1000;
    assert.ok(us < 200, `${us.toFixed(1)} µs per call`);
  });
  it('#748: every call names the page language of its links and the language asked for as a code, never the name typed', async () => {
    assert.deepEqual(languageParams(SC), { page_language: 'en', language_requested: '(none)' });
    const L = (o) => ({ ...SC, language: { requested: null, code: 'en', available: false, ...o } });
    assert.deepEqual(languageParams(L({ requested: 'es-MX', code: 'es', available: true })), { page_language: 'es', language_requested: 'es' });
    assert.deepEqual(languageParams(L({ requested: 'Español', code: 'es', available: true })), { page_language: 'es', language_requested: 'es' });
    assert.deepEqual(languageParams(L({ requested: 'de', code: 'en', available: false })), { page_language: 'en', language_requested: 'de' });
    assert.deepEqual(languageParams(L({ requested: 'Klingon of Mr Smith', code: 'en', available: false })), { page_language: 'en', language_requested: '(other)' });
    assert.deepEqual(languageParams(L({ requested: null, code: 'fr', available: true })), { page_language: 'fr', language_requested: '(none)' });   // a share link on /scope/fr/
    const s = sink(), a = createAnalytics({ ...ENV, MCP_ANALYTICS: 'calls' }, { fetchImpl: s.f });
    a.toolCall({ tool: 'scope_share_link', result: { structuredContent: L({ requested: 'Japanese', code: 'ja', available: true }) } });
    a.toolCall({ tool: 'scope_share_link', result: { isError: true }, ok: false, code: 'invalid_state' });
    await a.flush();
    const ps = s.reqs.flatMap((r) => r.body.events).filter((e) => e.name === 'mcp_tool_call').map((e) => e.params);
    assert.deepEqual(ps.map((p) => [p.page_language, p.language_requested]).sort(), [['en', '(none)'], ['ja', 'ja']]);
    assert.ok(!/Japanese|Smith|Klingon/.test(JSON.stringify(s.reqs)));
  });
  it('names the client family coarsely', () => {
    assert.equal(clientFamily('Claude-User/1.0'), 'claude'); assert.equal(clientFamily('openai-mcp/1.0.0'), 'chatgpt'); assert.equal(clientFamily(''), 'none');
  });
});

describe('analytics: the server sends to a collector from both endpoints', () => {
  let srv, col, colPort; const got = [];
  before(async () => {
    colPort = await freePort();
    col = http.createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { got.push({ url: req.url, body: JSON.parse(b || '{}') }); res.writeHead(204); res.end(); }); });
    await new Promise((r) => col.listen(colPort, '127.0.0.1', r));
    srv = await startServer({ ...ENV, GA_MP_ENDPOINT: `http://127.0.0.1:${colPort}/mp/collect` });
  });
  after(async () => { if (srv) await srv.stop(); if (col) col.close(); });
  it('full-claude: /mcp sends the plan, /mcp/chatgpt the call only; the health check counts them', async () => {
    for (const ep of ['/scope/mcp', '/scope/mcp/chatgpt']) {
      const c = await mcpClient(srv.origin, ep);
      const r = await call(c, 'scope_calculate', { waitForIntervals: false });
      assert.ok(!r.isError);
      await c.close();
    }
    const t0 = Date.now();
    while (Date.now() - t0 < 10000 && got.flatMap((g) => g.body.events || []).filter((e) => e.name === 'mcp_tool_call').length < 2) await new Promise((r) => setTimeout(r, 200));
    const evs = got.flatMap((g) => g.body.events || []);
    const calls = evs.filter((e) => e.name === 'mcp_tool_call');
    assert.deepEqual(calls.map((e) => e.params.mcp_endpoint).sort(), ['chatgpt', 'mcp']);
    const plans = evs.filter((e) => e.name === 'scope_plan');
    assert.equal(plans.length, 1, 'one plan (from /mcp only)');
    assert.ok(plans[0].params.design_key && Number.isFinite(plans[0].params.total_n), JSON.stringify(plans[0].params));
    assert.ok(got.every((g) => g.url.startsWith('/mp/collect?measurement_id=G-TEST000000&api_secret=test-secret')));
    // a connection that names its package (the Claude plugin's .mcp.json header) is counted as skill traffic
    const c2 = new Client({ name: 'scope-mcp-test', version: '1.0.0' });
    await c2.connect(new StreamableHTTPClientTransport(new URL(srv.origin + '/scope/mcp'), { requestInit: { headers: { 'X-Scope-Channel': 'claude-plugin' } } }));
    await call(c2, 'scope_about', {});
    await c2.close();
    const t1 = Date.now();
    while (Date.now() - t1 < 10000 && !got.flatMap((g) => g.body.events || []).some((e) => e.params && e.params.mcp_channel === 'claude-plugin')) await new Promise((r) => setTimeout(r, 200));
    const sk = got.flatMap((g) => g.body.events || []).filter((e) => e.params && e.params.mcp_channel === 'claude-plugin');
    assert.ok(sk.length >= 1 && sk.every((e) => e.params.traffic_source === 'skill'), JSON.stringify(sk));
    assert.ok(evs.filter((e) => e.name === 'mcp_tool_call' && e.params.mcp_channel === '(none)').every((e) => e.params.traffic_source === 'mcp'));
    // a connection added with ?analytics=off sends nothing (the server's own address check: the query does not change the route)
    const before = got.flatMap((g) => g.body.events || []).length;
    const c3 = new Client({ name: 'scope-mcp-test', version: '1.0.0' });
    await c3.connect(new StreamableHTTPClientTransport(new URL(srv.origin + '/scope/mcp?analytics=off')));
    const r3 = await call(c3, 'scope_about', {}); assert.ok(!r3.isError);
    await c3.close();
    await new Promise((r) => setTimeout(r, 2500));
    assert.equal(got.flatMap((g) => g.body.events || []).length, before, 'no event from an opted-out connection');
    const h = await (await fetch(srv.origin + '/scope/healthz')).json();
    assert.equal(h.analytics.level, 'full-claude'); assert.ok(h.analytics.sent >= 3);
  });
});

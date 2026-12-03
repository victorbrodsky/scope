// A Monte-Carlo interval that outlasts the call budget keeps computing in the background: the first call says it is pending, an identical
// call attaches to the running page and returns the finished interval, and a later identical call reads it from the cache.
// The server runs with a deliberately small CALL_TIMEOUT_MS and the design asks for many Monte-Carlo draws (a slow interval). The budget
// leaves room for a cold page load on a busy machine (9 s was too tight beside other browser tests); the draws keep the interval slower.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, mcpClient } from './helpers.mjs';

// #667: the calls of this test wait for the client as long as the calibrated call budget lasts (helpers.call waits 180 s at most)
let CALL_MS = 180000;
const call = (client, name, args = {}) => client.callTool({ name, arguments: args }, undefined, { timeout: CALL_MS });

describe('background completion of a slow interval', () => {
  let srv, client, BUDGET = 15000, SLACK = 4000, CAP = 600000;   // #667: the call budget, its slack and the background cap, calibrated in before()
  // #667: the page's own Monte-Carlo time limit (cicfg_mcTimeoutSec, 180 s by default) stops a run that a loaded machine cannot finish in
  // time, so the interval would never be final; the call sets it to its maximum, 3,600 s (two dials, both locked while a run computes)
  const ARGS = { inputs: { W: 0.045 }, dials: { cicfg_mcIterations: 15000, cicfg_mcTimeoutSec: 3600 } };
  // #667: the budget follows this machine. A calibration server times a warm call of the same design without an interval (Tc); the test's
  // budget is max(15 s, 3 Tc), at most 300 s: 15 s on a quiet machine (the calibration of this test), more on a loaded one, where the
  // 15,000 draws slow down as much as the page does, so the first call still returns before the interval is final. The test server's
  // browser is started (and the page loaded once) before the timed calls, so a cold start is in no call's budget, and its background job
  // may run up to max(10 minutes, 15 budgets), at most the server's limit of 30 minutes (BACKGROUND_CAP_MS; the default 3 minutes is too
  // short for 15,000 draws under heavy load).
  // The time a call may take beyond its budget (the page's last steps finish after the deadline) slows down with the machine too: it
  // scales with the budget, 4 s at 15 s as this test had (19 s), 80 s at 300 s; the client waits 30 s more than both.
  before(async () => {
    const cal = await startServer({ CALL_TIMEOUT_MS: '120000', POOL_SIZE: '1' }), cc = await mcpClient(cal.origin);
    try {
      await call(cc, 'scope_calculate', { inputs: { W: 0.043 }, waitForIntervals: false });
      const tc = Date.now(); await call(cc, 'scope_calculate', { inputs: { W: 0.044 }, waitForIntervals: false });
      BUDGET = Math.max(15000, Math.min(300000, 3 * (Date.now() - tc)));
    } finally { try { await cc.close(); } catch { /* closed */ } await cal.stop(); }
    SLACK = Math.round(4000 * BUDGET / 15000); CAP = Math.min(1800000, Math.max(600000, 15 * BUDGET)); CALL_MS = Math.max(180000, BUDGET + SLACK + 30000);
    process.stdout.write(`# background: call budget ${Math.round(BUDGET / 1000)} s (+${Math.round(SLACK / 1000)} s), background cap ${Math.round(CAP / 60000)} min\n`);
    srv = await startServer({ CALL_TIMEOUT_MS: String(BUDGET), POOL_SIZE: '1', BACKGROUND_MAX_JOBS: '1', BACKGROUND_CAP_MS: String(CAP) }); client = await mcpClient(srv.origin);
    await call(client, 'scope_calculate', { inputs: { W: 0.044 }, waitForIntervals: false });
  });
  after(async () => { try { await client.close(); } catch { /* closed */ } await srv.stop(); });

  it('returns pending first, then the finished interval to an identical call, then the cached result', async () => {
    // #667: a busy machine can make the server answer a retryable error ('busy': a dial the page still locks while it computes; 'timeout': the
    // page did not settle within this test's deliberately small budget): call again, as the reply says, at most 4 times; each call keeps to
    // its budget
    let t0 = Date.now(), first = await call(client, 'scope_calculate', ARGS);
    for (let k = 0; k < 4 && first.isError && first.structuredContent && first.structuredContent.error && ['busy', 'timeout'].includes(first.structuredContent.error.code); k++) {
      process.stdout.write(`# background: retry ${k + 1} after '${first.structuredContent.error.code}' at ${Math.round((Date.now() - t0) / 1000)} s\n`);
      if (first.structuredContent.error.code === 'busy') assert.equal(first.structuredContent.error.details.reason, 'locked-while-computing');
      assert.ok(Date.now() - t0 < BUDGET + SLACK, 'a retryable reply keeps to the budget');
      await new Promise((r) => setTimeout(r, 2000)); t0 = Date.now(); first = await call(client, 'scope_calculate', ARGS);
    }
    const f = first.structuredContent;
    assert.equal(first.isError, undefined, first.content[0].text);
    assert.ok(Date.now() - t0 < BUDGET + SLACK, 'the first call keeps to its budget');
    assert.equal(f.intervalsFinal, false);
    assert.ok(f.pending && /same arguments/.test(f.pending.message));
    assert.match(first.content[0].text, /NOT final yet/);
    const busy = await (await fetch(srv.origin + '/healthz')).json();
    assert.equal(busy.engine.background, 1);

    let done = null, calls = 1;
    const tWait = Date.now();   // #667: until the background job ends (its cap, CAP), not a fixed number of calls
    while (!done && Date.now() - tWait < CAP + 30000) {
      const r = await call(client, 'scope_calculate', ARGS); calls++;
      assert.equal(r.isError, undefined, r.content[0].text);
      if (r.structuredContent.intervalsFinal) done = r.structuredContent;
      else assert.equal(r.structuredContent.reuse.kind, 'attached-pending');
    }
    assert.ok(done, 'the interval finished in the background');
    assert.equal(done.reuse.kind, 'attached');
    assert.equal(done.total.value, f.total.value);
    assert.equal(done.total.interval.method, 'Monte-Carlo');
    assert.equal(done.state, f.state);

    const t1 = Date.now();
    const again = await call(client, 'scope_calculate', ARGS);
    assert.equal(again.structuredContent.reuse.kind, 'cache');
    assert.equal(again.structuredContent.intervalsFinal, true);
    assert.deepEqual(again.structuredContent.total, done.total);
    assert.ok(Date.now() - t1 < 2000, 'a cached result returns at once');

    const other = await call(client, 'scope_calculate', { ...ARGS, waitForIntervals: false });
    assert.equal(other.structuredContent.reuse, null, 'different arguments are a different call');
    const h = await (await fetch(srv.origin + '/healthz')).json();
    assert.equal(h.engine.background, 0); assert.ok(h.engine.cached >= 1);
    process.stdout.write(`# background: finished after ${calls} calls, ${Math.round((Date.now() - t0) / 1000)} s\n`);
  });

  it('an identical call made while the first is still running attaches to it instead of opening a second page', async () => {
    const args = { inputs: { W: 0.046 }, waitForIntervals: false };
    const h0 = (await (await fetch(srv.origin + '/healthz')).json()).engine;
    // #667: on a busy machine the first call can outlast the second's budget; the second then gets the documented, retryable 'in_progress'
    // reply (no error, a pending note) and calls again until it attaches or the finished result is in the cache. One page in all: the
    // engine opened a page for a call that was neither attached nor answered from the cache
    const second = async () => { let r = await call(client, 'scope_calculate', args), n = 1;
      while (n < 20 && !r.isError && r.structuredContent && r.structuredContent.pending && !r.structuredContent.total) { await new Promise((x) => setTimeout(x, 1000)); r = await call(client, 'scope_calculate', args); n++; }
      return r; };
    const [a, b] = await Promise.all([call(client, 'scope_calculate', args), new Promise((r) => setTimeout(r, 300)).then(second)]);
    assert.equal(a.isError, undefined, a.content[0].text); assert.equal(b.isError, undefined, b.content[0].text);
    assert.equal(a.structuredContent.reuse, null);
    assert.ok(b.structuredContent.reuse && ['attached', 'cache'].includes(b.structuredContent.reuse.kind), 'the identical call attached to the first (or read its cached result)');
    assert.equal(b.structuredContent.total.value, a.structuredContent.total.value);
    const h1 = (await (await fetch(srv.origin + '/healthz')).json()).engine;
    assert.ok(h1.attachedCalls >= h0.attachedCalls + 1, 'the identical call attached at least once');
    assert.equal((h1.calls - h1.cacheHits - h1.attachedCalls) - (h0.calls - h0.cacheHits - h0.attachedCalls), 1, 'the two identical calls opened one page');
    const c = await call(client, 'scope_calculate', args);
    assert.equal(c.structuredContent.reuse.kind, 'cache', 'a finished call is answered from the cache');
  });
});

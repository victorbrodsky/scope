// #679: a Monte-Carlo run that stops at the page's time limit. The page's SCOPE_API.settled() reports 'stopped-at-time-limit' at once, so the
// server starts no background job: the call returns with intervalsFinal false, the structured intervalTimeLimit { seconds, draws } and a
// note to raise cicfg_mcTimeoutSec or lower cicfg_mcIterations; a call with a larger limit and fewer draws then gets an interval. The limit
// is forced: 50,000 draws (the most the page takes) in 5 s (the least it takes), far more than any machine computes in that time.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, mcpClient, call } from './helpers.mjs';

describe('a Monte-Carlo run stopped at the page time limit', () => {
  let srv, client;
  // the call budget (170 s) is far above the 5 s limit: before #679 such a call waited for its whole budget and then went to the background
  before(async () => {
    srv = await startServer({ CALL_TIMEOUT_MS: '170000', POOL_SIZE: '1', BACKGROUND_MAX_JOBS: '1', BACKGROUND_CAP_MS: '600000' }); client = await mcpClient(srv.origin);
    await call(client, 'scope_calculate', { inputs: { W: 0.044 }, waitForIntervals: false });   // the browser is started and the page loaded once
  });
  after(async () => { try { await client.close(); } catch { /* closed */ } await srv.stop(); });
  const health = async () => (await (await fetch(srv.origin + '/healthz')).json()).engine;

  it('reports the stop at once, starts no background job, and says how to get the interval', async () => {
    const h0 = await health(), t0 = Date.now();
    const r = await call(client, 'scope_calculate', { inputs: { W: 0.047 }, dials: { cicfg_mcIterations: 50000, cicfg_mcTimeoutSec: 5 } });
    const seconds = (Date.now() - t0) / 1000, d = r.structuredContent, text = r.content[0].text;
    assert.equal(r.isError, undefined, text);
    assert.equal(d.intervalState, 'stopped-at-time-limit', text);
    assert.equal(d.intervalsFinal, false);
    assert.equal(d.pending, null, 'no background job: nothing is pending');
    assert.deepEqual(d.intervalTimeLimit, { seconds: 5, draws: 50000 });
    assert.match(text, /stopped at the page's time limit \(5 s for 50000 draws\)/);
    assert.match(text, /cicfg_mcTimeoutSec: up to 3600/);
    assert.match(text, /cicfg_mcIterations/);
    const h1 = await health();
    assert.equal(h1.backgroundStarted, h0.backgroundStarted, 'the server started no background job');
    assert.ok(seconds < 160, `the call returned before its budget (${seconds.toFixed(0)} s)`);
    process.stdout.write(`# time limit: the stopped call returned in ${seconds.toFixed(1)} s\n`);
  });

  it('a call with a larger limit and fewer draws gets an interval, not the stop', async () => {
    const r = await call(client, 'scope_calculate', { inputs: { W: 0.047 }, dials: { cicfg_mcIterations: 500, cicfg_mcTimeoutSec: 600 } });
    const d = r.structuredContent;
    assert.equal(r.isError, undefined, r.content[0].text);
    assert.notEqual(d.intervalState, 'stopped-at-time-limit');
    assert.equal(d.intervalTimeLimit, null);
    // on a loaded machine the 500 draws can outlast the call: then the interval is pending in the background, else final
    assert.ok(d.intervalsFinal === true || !!d.pending, JSON.stringify({ intervalsFinal: d.intervalsFinal, intervalState: d.intervalState, pending: d.pending }));
  });
});

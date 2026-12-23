// The MCP Apps view: a fake host page (served by this test on another origin) implements the host side of the bridge, loads the view
// from resources/read, answers ui/initialize, sends the tool result of scope_show_calculator, and checks that the calculator loads in
// the view's iframe and that a ui/update-model-context arrives after the view says hello to the calculator.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { startServer, mcpClient, call, freePort, launchBrowser } from './helpers.mjs';

const hostPage = (toolResult) => `<!doctype html><meta charset="utf-8"><title>fake MCP Apps host</title><body>
<iframe id="v" src="/view.html" style="width:100%;max-width:900px;height:1000px;border:1px solid #888;box-sizing:border-box"></iframe>
<script>
  window.log = []; window.modelContext = []; window.sizes = []; window.openLinks = [];
  const TOOL_RESULT = ${JSON.stringify(toolResult).replace(/</g, '\\u003c')};
  const v = document.getElementById('v');
  const reply = (id, result) => v.contentWindow.postMessage({ jsonrpc: '2.0', id, result }, '*');
  addEventListener('message', (e) => {
    if (e.source !== v.contentWindow) return;
    const m = e.data; if (!m || m.jsonrpc !== '2.0') return;
    log.push(m.method || 'response');
    if (m.method === 'ui/initialize') reply(m.id, { protocolVersion: '2026-01-26', hostInfo: { name: 'fake-host', version: '1.0.0' },
      hostCapabilities: { openLinks: {}, updateModelContext: { text: {} } },
      hostContext: { theme: 'light', displayMode: 'inline', availableDisplayModes: ['inline', 'fullscreen'], containerDimensions: { maxHeight: 1400 }, platform: 'web' } });
    else if (m.method === 'ui/notifications/initialized') {
      v.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-input', params: { arguments: {} } }, '*');
      v.contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: TOOL_RESULT }, '*');
    }
    else if (m.method === 'ui/update-model-context') { modelContext.push(m.params); reply(m.id, {}); }
    else if (m.method === 'ui/request-display-mode') reply(m.id, { mode: m.params.mode });
    else if (m.method === 'ui/open-link') { openLinks.push(m.params.url); reply(m.id, {}); }
    else if (m.method === 'ui/notifications/size-changed') sizes.push(m.params);
  });
</script></body>`;

describe('MCP Apps view (ui://scope/calculator.html)', () => {
  let srv, client, browser, host, hostPort, shown;
  before(async () => {
    srv = await startServer(); client = await mcpClient(srv.origin); browser = await launchBrowser();
    const view = (await client.readResource({ uri: 'ui://scope/calculator.html' })).contents[0].text;
    const calc = await call(client, 'scope_calculate', { inputs: { W: 0.04 }, waitForIntervals: false });
    shown = await call(client, 'scope_show_calculator', { state: calc.structuredContent.state });
    hostPort = await freePort();
    host = http.createServer((req, res) => {
      if (req.url.startsWith('/view.html')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(view); }
      if (req.url.startsWith('/host.html')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(hostPage(shown)); }
      if (req.url.startsWith('/host-silent.html')) {   // the iframe target loads but never answers (as when a host blocks or delays embedded sites)
        const silent = { ...shown, structuredContent: { ...shown.structuredContent, embedUrl: `http://localhost:${hostPort}/silent.html?embed=mcp` } };
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(hostPage(silent));
      }
      if (req.url.startsWith('/silent.html')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>silent</title><p>no bridge here</p>'); }
      res.writeHead(404); res.end();
    });
    await new Promise((r) => host.listen(hostPort, 'localhost', r));   // localhost: another origin than the calculator (127.0.0.1)
  });
  after(async () => { await browser.close(); host.close(); try { await client.close(); } catch { /* closed */ } await srv.stop(); });

  it('initializes, loads the calculator, forwards its state to the model, and asks for full screen', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 1100 } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`http://localhost:${hostPort}/host.html`);
    await page.waitForFunction(() => window.log.includes('ui/initialize') && window.log.includes('ui/notifications/initialized'), null, { timeout: 30000 });
    await page.waitForFunction(() => window.modelContext.length > 0, null, { timeout: 120000, polling: 250 });
    const ctxMsgs = await page.evaluate(() => window.modelContext);
    const t = ctxMsgs[ctxMsgs.length - 1].content[0].text;
    assert.match(t, /Study design .*style=cap-imperfect/);
    assert.match(t, /edited inputs W=0\.04/);
    assert.match(t, /Total cohort 542/);
    const calcFrame = page.frames().find((f) => f.url().startsWith(srv.base) && f.url().includes('embed=mcp'));
    assert.ok(calcFrame, 'the calculator iframe');
    assert.equal(await calcFrame.evaluate(() => !!window.SCOPE_API && document.getElementById('nTotal').textContent.trim()), '542');
    const view = page.frames().find((f) => f.url().includes('/view.html'));
    assert.match(await view.evaluate(() => document.getElementById('headline').textContent), /Total 542/);
    // scope-fix:view-open-link: the link follows the plan the page reported (its state), at the tool's address and section
    const href = new URL(await view.evaluate(() => document.getElementById('openLink').getAttribute('href'))), want = new URL(shown.structuredContent.openUrl);
    const reported = (/state="([^"]+)"/.exec(t) || [])[1];
    assert.ok(reported, 'the report carries the plan');
    assert.equal(href.origin + href.pathname + href.hash, want.origin + want.pathname + want.hash);
    assert.equal(href.searchParams.get('input'), reported);
    assert.equal(href.searchParams.get('embed'), null);
    await view.locator('#fullBtn').click();
    await view.waitForFunction(() => document.getElementById('fullBtn').textContent === 'Exit full screen', null, { timeout: 10000 });
    assert.ok((await page.evaluate(() => window.log)).includes('ui/request-display-mode'));
    assert.ok((await page.evaluate(() => window.sizes.length)) > 0, 'size-changed reported');
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  it('falls back to a link panel when the embedded calculator does not answer', async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 900 } });   // a phone-width view
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (r) => r.abort());
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    const t0 = Date.now();
    await page.goto(`http://localhost:${hostPort}/host-silent.html`);
    const view = await (async () => { for (let i = 0; i < 100; i++) { const f = page.frames().find((x) => x.url().includes('/view.html')); if (f) return f; await page.waitForTimeout(100); } return null; })();
    assert.ok(view, 'the view frame');
    await view.waitForFunction(() => !document.getElementById('fallback').hidden, null, { timeout: 30000, polling: 200 });
    const waited = Date.now() - t0;
    assert.ok(waited >= 7000, `the fallback waits for the calculator (${waited} ms)`);
    const st = await view.evaluate(() => ({ frameHidden: document.getElementById('calc').hidden, link: document.getElementById('linkText').value, btn: document.getElementById('openBtn').textContent,
      wide: document.documentElement.scrollWidth <= window.innerWidth + 1 }));
    assert.equal(st.frameHidden, true); assert.equal(st.link, shown.structuredContent.openUrl); assert.equal(st.btn, 'Open the calculator');
    assert.equal(st.wide, true, 'no horizontal overflow at 360 px');
    await view.locator('#openBtn').click();
    await page.waitForFunction(() => window.openLinks.length > 0, null, { timeout: 10000 });
    assert.deepEqual(await page.evaluate(() => window.openLinks), [shown.structuredContent.openUrl]);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});

// The 14 tools over Streamable HTTP against the patched calculator (SERVE_STATIC=1 on a random local port). Numbers are checked against
// the calculator page itself, opened separately at the returned share link.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, mcpClient, call, readPage, launchBrowser, staticDir } from './helpers.mjs';
// the release the served calculator belongs to, from its own release notes (not a literal: a literal fails at every release)
const NOTES = JSON.parse(fs.readFileSync(path.join(staticDir(), 'scope-release-notes.json'), 'utf8'));
const LATEST = NOTES.releases[NOTES.releases.length - 1];
const VER = String(LATEST.version).replace(/^(\d+\.\d\d)\d*$/, '$1'), REL = LATEST.release_number;
import { claudeWidgetDomain } from '../src/server.mjs';

const NAMES = ['scope_about', 'scope_list_study_designs', 'scope_get_inputs', 'scope_calculate', 'scope_limited_sample', 'scope_explain', 'scope_glossary',
  'scope_references', 'scope_share_link', 'scope_export_plan', 'scope_open_plan', 'scope_release_notes', 'scope_manual', 'scope_show_calculator'];

describe('SCOPE MCP tools over Streamable HTTP', () => {
  let srv, client, browser;
  const S = {};   // results shared between steps
  before(async () => { srv = await startServer(); client = await mcpClient(srv.origin); browser = await launchBrowser(); });
  after(async () => { try { await client.close(); } catch { /* closed */ } await browser.close(); await srv.stop(); });

  it('lists exactly the 14 tools, with titles, schemas and explicit annotations', async () => {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), [...NAMES].sort());
    for (const t of tools) {
      assert.ok(t.name.length <= 64, t.name);
      assert.ok(t.title && t.annotations && t.annotations.title, 'title of ' + t.name);
      assert.equal(t.annotations.readOnlyHint, true); assert.equal(t.annotations.destructiveHint, false);
      assert.equal(t.annotations.openWorldHint, false); assert.equal(t.annotations.idempotentHint, true);
      assert.equal(t.inputSchema.type, 'object');
      assert.ok(t.description && t.description.length > 60, 'description of ' + t.name);
    }
    const show = tools.find((t) => t.name === 'scope_show_calculator');
    assert.equal(show._meta.ui.resourceUri, 'ui://scope/calculator.html');
    assert.equal(show._meta['openai/outputTemplate'], 'ui://scope/calculator.html');
    const calc = tools.find((t) => t.name === 'scope_calculate');
    for (const p of ['state', 'design', 'inputs', 'composition', 'dials', 'waitForIntervals', 'include']) assert.ok(calc.inputSchema.properties[p], 'scope_calculate.' + p);
  });

  it('serves the view resource (MCP Apps) with its CSP', async () => {
    const { resources } = await client.listResources();
    const r = resources.find((x) => x.uri === 'ui://scope/calculator.html');
    assert.ok(r); assert.equal(r.mimeType, 'text/html;profile=mcp-app');
    const rd = await client.readResource({ uri: 'ui://scope/calculator.html' });
    const c = rd.contents[0];
    assert.equal(c.mimeType, 'text/html;profile=mcp-app');
    assert.deepEqual(c._meta.ui.csp.frameDomains, [srv.origin]);
    assert.deepEqual(c._meta.ui.csp.connectDomains, []);
    assert.equal(c._meta.ui.prefersBorder, true);
    assert.match(c.text, /ui\/initialize/); assert.doesNotMatch(c.text, /<script[^>]+src=/i);
    // /scope/mcp: Claude's sandbox domain, on the content item and on the resources/list entry
    const claudeDomain = claudeWidgetDomain(srv.origin + '/scope/mcp');
    assert.equal(c._meta.ui.domain, claudeDomain); assert.deepEqual(c._meta.ui.permissions, {});
    assert.equal(r._meta.ui.domain, claudeDomain); assert.deepEqual(r._meta.ui.csp.frameDomains, [srv.origin]);
    // /scope/mcp/chatgpt: the same server, with the dedicated origin ChatGPT expects
    const gpt = await mcpClient(srv.origin, '/scope/mcp/chatgpt');
    try {
      const { tools } = await gpt.listTools();
      assert.equal(tools.length, 14);
      const lr = (await gpt.listResources()).resources.find((x) => x.uri === 'ui://scope/calculator.html');
      const gc = (await gpt.readResource({ uri: 'ui://scope/calculator.html' })).contents[0];
      for (const m of [lr._meta, gc._meta]) {
        assert.equal(m.ui.domain, srv.origin); assert.equal(m['openai/widgetDomain'], srv.origin);
        assert.deepEqual(m.ui.csp.frameDomains, [srv.origin]); assert.deepEqual(m.ui.permissions, {});
      }
      assert.equal(gc.text, c.text);
    } finally { await gpt.close(); }
  });

  it('scope_about: version, release and addresses', async () => {
    const r = await call(client, 'scope_about');
    assert.equal(r.structuredContent.scopeVersion, VER); assert.equal(r.structuredContent.release, REL);
    assert.equal(r.structuredContent.calculatorUrl, srv.base);
    assert.match(r.content[0].text, /Workflow/);
  });

  it('scope_list_study_designs: groups, options, current choice and notes', async () => {
    const r = await call(client, 'scope_list_study_designs');
    const g = r.structuredContent.groups;
    for (const n of ['phase', 'mode', 'timing', 'style', 'outcome', 'sampling', 'perfMetric', 'multTest']) assert.ok(g.find((x) => x.name === n), n);
    assert.equal(r.structuredContent.current.style, 'cap-imperfect');
    const pm = g.find((x) => x.name === 'perfMetric');
    assert.ok(pm.options.find((o) => o.value === 'tdauc').disabled);
    assert.ok(g.every((x) => x.howToChoose));
  });

  it('scope_get_inputs: the fields of the default design with symbols and ranges', async () => {
    const r = await call(client, 'scope_get_inputs', { withGlossary: true });
    const W = r.structuredContent.inputs.fields.find((f) => f.id === 'W');
    assert.equal(W.symbol, 'W'); assert.equal(W.min, 0.005); assert.equal(W.max, 0.25); assert.equal(W.value, '0.05');
    assert.equal(W.glossaryEntry.slug, 'ciHalfWidth');
    assert.equal(r.structuredContent.inputs.composition.rowCount, 2);
    assert.ok(r.structuredContent.inputs.dials.find((d) => d.id === 'cicfg_mcIterations'));
  });

  it('scope_calculate (default): Total 350 with a final Monte-Carlo interval, equal to the page', async () => {
    const r = await call(client, 'scope_calculate');
    const d = r.structuredContent;
    assert.equal(r.isError, undefined);
    assert.equal(d.total.value, '350'); assert.equal(d.status.code, 'ok');
    assert.equal(d.intervalsFinal, true); assert.equal(d.total.interval.method, 'Monte-Carlo');
    assert.ok(d.justification.paragraph.length > 200);
    assert.ok(d.shareUrl.startsWith(srv.base + '?input='));
    assert.ok(d.sectionUrls.results.endsWith('#section-04'));
    const pg = await readPage(browser, d.shareUrl);
    assert.equal(pg.total, d.total.value); assert.equal(pg.sticky.trim(), d.total.value);
    S.default = d;
  });

  it('scope_calculate: FDA style changes the Total (equal to the page)', async () => {
    const r = await call(client, 'scope_calculate', { design: { style: 'fda' }, waitForIntervals: false });
    const d = r.structuredContent;
    assert.equal(d.design.style, 'fda');
    assert.notEqual(d.total.value, '350');
    const pg = await readPage(browser, d.shareUrl);
    assert.equal(pg.total, d.total.value);
  });

  it('scope_calculate: W 0.04 raises the Total (equal to the page)', async () => {
    const r = await call(client, 'scope_calculate', { inputs: { W: 0.04 }, waitForIntervals: false, include: ['inputs'] });
    const d = r.structuredContent;
    assert.ok(Number(d.total.valueNumeric) > 350, d.total.value);
    assert.equal(d.changedInputs.fields.W, '0.04');
    assert.equal(d.inputs.fields.find((f) => f.id === 'W').value, '0.04');
    const pg = await readPage(browser, d.shareUrl);
    assert.equal(pg.total, d.total.value);
    S.w = d;
  });

  it('scope_limited_sample: a budget below the Total gives cards and a slider whose readout moves', async () => {
    const r = await call(client, 'scope_limited_sample', { state: S.w.state, budget: 200 });
    const ls = r.structuredContent.limitedSample;
    assert.equal(ls.rows.length, 2);
    assert.equal(ls.rows.reduce((a, x) => a + Number(x.value), 0), 200);
    assert.equal(ls.cards.length, 2); assert.ok(ls.bottomLine);
    assert.ok(ls.sliders.length >= 1);
    const s = ls.sliders[0];
    const target = Math.min(s.max, Number((s.value + 10 * s.step * 100).toFixed(4)));
    const r2 = await call(client, 'scope_limited_sample', { state: r.structuredContent.state, sliders: { [s.id]: target } });
    const s2 = r2.structuredContent.limitedSample.sliders.find((x) => x.id === s.id);
    assert.ok(Math.abs(s2.value - target) < s.step + 1e-9, `${s2.value} vs ${target}`);
    assert.notEqual(s2.readout, s.readout);
    assert.equal(r2.structuredContent.limitedSample.rows.reduce((a, x) => a + Number(x.value), 0), 200);
  });

  it('scope_open_plan(shareUrl): the returned link reopens with the same Total, exactly', async () => {
    const r = await call(client, 'scope_open_plan', { shareUrl: S.w.shareUrl, waitForIntervals: false });
    const d = r.structuredContent;
    assert.equal(d.total.value, S.w.total.value);
    assert.equal(d.openedExactly, true, JSON.stringify(d.notExactReasons));
    assert.ok(d.inputs.fields.find((f) => f.id === 'W' && f.value === '0.04'));
  });

  it('scope_export_plan: the JSON Download with outputs, which scope_open_plan(valueSet) reopens', async () => {
    const r = await call(client, 'scope_export_plan', { state: S.w.state, waitForIntervals: false });
    const res = r.content.find((c) => c.type === 'resource');
    assert.ok(res); assert.equal(res.resource.mimeType, 'application/json');
    const vs = JSON.parse(res.resource.text);
    assert.ok(vs.outputs && vs.outputs.resultCards && vs.outputs.resultCards.nTotalContainer);
    assert.equal(vs.outputs.resultCards.nTotalContainer.value, S.w.total.value);
    assert.match(r.structuredContent.fileName, /\.json$/);
    const o = await call(client, 'scope_open_plan', { valueSet: vs, waitForIntervals: false });
    assert.equal(o.structuredContent.total.value, S.w.total.value);
    assert.equal(o.structuredContent.openedExactly, true, JSON.stringify(o.structuredContent.notExactReasons));
  });

  it('scope_explain: formulas, glossary for their symbols, cited references with links', async () => {
    const r = await call(client, 'scope_explain', { state: S.w.state });
    const d = r.structuredContent;
    assert.ok(d.formulas.active && d.formulas.semantic && d.formulas.withValues);
    assert.ok(d.glossary.length >= 5); assert.ok(d.glossary.find((g) => g.slug === 'ciHalfWidth'));
    assert.ok(d.references.length >= 3); assert.ok(d.references.filter((x) => x.urls.length).length >= 0.8 * d.references.length);
  });

  it('scope_share_link and scope_show_calculator: links at a section and the embed address', async () => {
    const r = await call(client, 'scope_share_link', { state: S.w.state, section: 'limitedSample' });
    assert.ok(r.structuredContent.url.endsWith('#section-06'));
    assert.equal(r.structuredContent.shareUrl, S.w.shareUrl);
    const r2 = await call(client, 'scope_share_link', { design: { style: 'cap-gold' } });
    assert.ok(r2.structuredContent.shareUrl.startsWith(srv.base + '?input='));
    const s = await call(client, 'scope_show_calculator', { state: S.w.state });
    const u = new URL(s.structuredContent.embedUrl);
    assert.equal(u.origin, srv.origin); assert.equal(u.searchParams.get('embed'), 'mcp'); assert.equal(u.hash, '#section-04');
    assert.equal(u.searchParams.get('input'), S.w.state);
  });

  it('catalog tools: glossary, references, release notes, manual', async () => {
    const g = await call(client, 'scope_glossary', { query: 'half-width' });
    assert.equal(g.structuredContent.entries[0].slug, 'ciHalfWidth');
    const ref = await call(client, 'scope_references', { query: 'Wilson' });
    const w = ref.structuredContent.references[0];
    assert.match(w.text, /^Wilson EB\. Probable inference/); assert.ok(w.urls[0].startsWith('https://'));
    const rn = await call(client, 'scope_release_notes', { count: 2 });
    assert.equal(rn.structuredContent.count, 2); assert.equal(rn.structuredContent.releases[0].version, VER);
    const m = await call(client, 'scope_manual', { query: 'share link' });
    assert.ok(m.structuredContent.sections.length >= 1); assert.ok(m.structuredContent.sections.some((s) => s.anchor === 'saveshare'));
    assert.ok(m.structuredContent.sections[0].url.startsWith(srv.base + 'manual/#'));
  });

  it('errors: an unknown id, a disabled option, an out-of-range value, a broken state', async () => {
    const a = await call(client, 'scope_calculate', { inputs: { Wx: 0.04 }, waitForIntervals: false });
    assert.equal(a.isError, true); assert.equal(a.structuredContent.error.code, 'unknown_id'); assert.match(a.content[0].text, /Did you mean: W/);
    const b = await call(client, 'scope_calculate', { design: { perfMetric: 'tdauc' }, waitForIntervals: false });
    assert.equal(b.isError, true); assert.equal(b.structuredContent.error.code, 'disabled_option'); assert.match(b.content[0].text, /time-to-event/);
    const c = await call(client, 'scope_calculate', { inputs: { W: 0.9 }, waitForIntervals: false });
    assert.equal(c.isError, true); assert.equal(c.structuredContent.error.code, 'out_of_range');
    const d = await call(client, 'scope_get_inputs', { state: 'not a plan' });
    assert.equal(d.isError, true); assert.equal(d.structuredContent.error.code, 'invalid_state');
  });

  it('HTTP: health, CORS, GET /scope/mcp refused, /mcp not served, the calculator served under the base path (ranges too)', async () => {
    const h = await (await fetch(srv.origin + '/healthz')).json();
    assert.equal(h.ok, true); assert.equal(h.scopeVersion, VER);
    const pre = await fetch(srv.origin + '/scope/mcp', { method: 'OPTIONS' });
    assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), '*'); assert.match(pre.headers.get('access-control-expose-headers'), /Mcp-Session-Id/);
    assert.equal((await fetch(srv.origin + '/scope/mcp')).status, 405);
    assert.equal((await fetch(srv.origin + '/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 404);   // one address only: the view domain is derived from it
    assert.equal((await (await fetch(srv.origin + '/scope/healthz')).json()).ok, true);
    const page = await fetch(srv.base);
    assert.equal(page.status, 200); assert.equal(page.headers.get('x-frame-options'), null);
    assert.doesNotMatch(page.headers.get('content-security-policy') || '', /frame-ancestors/);
    assert.match(await page.text(), /SCOPE_API/);
    const rg = await fetch(srv.base + 'tour/scope-tour.json', { headers: { Range: 'bytes=0-9' } });
    assert.equal(rg.status, 206); assert.equal((await rg.arrayBuffer()).byteLength, 10);
    assert.equal((await fetch(srv.base + 'manual/')).status, 200);
    assert.equal((await fetch(srv.base + '../package.json')).status, 404);
  });
});

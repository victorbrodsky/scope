// The calculator at every name of the hosting site, opened as a visitor's browser opens it (#727; deploy-gcloud.sh runs it after each
// deployment, with the other live checks).
//   node mcp/deploy/site_hosts.mjs <page url> [<page url> ...] [--legacy] [--shots <folder>]
// Firebase Hosting serves one deployment at the domain and at the hosting site's own two names (<site>.web.app, <site>.firebaseapp.com).
// The first address is the domain's. Where the page counts that domain as its own site (window._scope.versionCheck.siteHost), it must
// count every other address too, and at each one, in Chromium (desktop) and WebKit (iPhone 13), with navigator.webdriver hidden as in a
// visitor's browser:
//   - the version check is the site's own (context 'official'), finishes, and shows no dialog (none 4 s after it has finished either);
//   - it reads the version file once, from the same host (https://<host><base>/version.json), and nothing from another host;
//   - with --legacy, the Safety notice's legacy-archive sentence is shown;
//   - no script error.
// Where the page does not count the domain as its own (a deployment of the code under another domain), every address is a copy
// elsewhere, whose visitors are asked before any check: reported, not a failure. --shots <folder> writes a screenshot of each address.
// Playwright comes from the repository's test-suite/node_modules or mcp/node_modules.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let pw = null;
for (const base of [process.cwd(), path.resolve(HERE, '..', '..')]) {
  for (const nm of ['test-suite', 'mcp']) {
    if (pw) break;
    try { pw = createRequire(path.join(base, nm, 'node_modules', 'x.js'))('playwright'); } catch (e) { /* next */ }
  }
}
if (!pw) { console.error('site_hosts: Playwright not found (test-suite/node_modules or mcp/node_modules)'); process.exit(2); }
const ARGS = process.argv.slice(2);
const SHOTS = ARGS.includes('--shots') ? ARGS.splice(ARGS.indexOf('--shots'), 2)[1] : null;
const LEGACY = ARGS.includes('--legacy') ? (ARGS.splice(ARGS.indexOf('--legacy'), 1), true) : false;
const URLS = [...new Set(ARGS.map((u) => new URL(u).href))];
if (!URLS.length) { console.error('usage: node site_hosts.mjs <page url> [<page url> ...] [--legacy] [--shots <folder>]'); process.exit(2); }
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function visit(browserType, opts, url, label) {
  const browser = await browserType.launch();
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(() => { try { Object.defineProperty(Object.getPrototypeOf(navigator), 'webdriver', { get: () => false, configurable: true }); } catch (e) { /* none */ } });
  const page = await ctx.newPage();
  const vj = [], errs = [];
  page.on('request', (r) => { if (/\/version\.json(\?|$)/.test(r.url())) vj.push(r.url().split('?')[0]); });
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window._scope && window._scope.versionCheck && window._publishedResult, null, { timeout: 120000 });
    await page.waitForFunction(() => window._scope.versionCheck.state.step === 'done' || window._scope.versionCheck.state.step === 'asking', null, { timeout: 90000 }).catch(() => {});
    await sleep(4000);   // the consent dialog of a copy elsewhere opens 3 s after the page is ready
    // a build before #727 has no siteHost(): its own site is where it checks silently
    const own = await page.evaluate(() => { const v = window._scope.versionCheck; return typeof v.siteHost === 'function' ? v.siteHost(location.hostname) : v.state.context === 'official'; });
    const s = await page.evaluate(() => { const m = document.getElementById('vcModal'), f = document.getElementById('legacyArchiveFrag'), st = window._scope.versionCheck.state;
      return { host: location.host, context: st.context, step: st.step, outcome: st.outcome, dialog: !!(m && m.classList.contains('open')), title: m ? document.getElementById('vcTitle').textContent : '',
        url: window._scope.versionCheck.url, archive: !!f && getComputedStyle(f).display !== 'none', version: typeof SCOPE_VERSION !== 'undefined' ? SCOPE_VERSION : null }; });
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${s.host.replace(/[^a-z0-9.-]/gi, '_')}-${label}.png`) });
    return { own, s, vj, errs };
  } finally { await browser.close(); }
}

const engines = [['desktop', pw.chromium, { viewport: { width: 1280, height: 900 } }], ['iphone', pw.webkit, { ...pw.devices['iPhone 13'] }]];
const first = await visit(engines[0][1], engines[0][2], URLS[0], engines[0][0]);
if (!first.own) {
  console.log(`  note ${new URL(URLS[0]).host}: the page does not count this domain as its own site, so every address of this deployment is a copy`);
  console.log('       elsewhere, whose visitors are asked before any version check (as intended for a deployment under another domain)');
  console.log('site_hosts: nothing to check'); process.exit(0);
}
for (const url of URLS) {
  const host = new URL(url).host, base = new URL(url).pathname.replace(/(index\.html)?$/, '');
  for (const [label, type, opts] of engines) {
    const r = (url === URLS[0] && label === 'desktop') ? first : await visit(type, opts, url, label);
    const want = `https://${host}${base}version.json`;
    rec(`${host} (${label}): the site's own copy, its version check silent and finished, no dialog`, r.own && r.s.context === 'official' && r.s.step === 'done' && !r.s.dialog,
      JSON.stringify({ own: r.own, context: r.s.context, step: r.s.step, outcome: r.s.outcome, dialog: r.s.dialog ? r.s.title : false, version: r.s.version }));
    rec(`${host} (${label}): the version file read once, from the same host`, r.vj.length === 1 && r.vj[0] === want && (r.s.url == null || r.s.url === want), JSON.stringify(r.vj));
    if (LEGACY) rec(`${host} (${label}): the Safety notice's legacy-archive sentence is shown`, r.s.archive);
    rec(`${host} (${label}): no script error`, r.errs.length === 0, r.errs.slice(0, 2).join(' | '));
  }
}
console.log(`site_hosts: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

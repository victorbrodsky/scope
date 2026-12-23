// EA666 (93.39 re-release, #775; internationalization/site-icons/fix-site-icons.mjs): a copy of the calculator or the manual never
// asks the site for its icons. Since #690 both pages named the site's icon files at absolute addresses, so every copy (the downloaded
// repository, the unpacked archive, a page saved alone, the GitHub Pages mirror) asked https://samplesize.org for them without asking
// (Firefox: the SVG and the touch icon; WebKit: the web app manifest, with two console warnings at every load). Now the release's pages
// carry the inline icon only, and the deployment writes the five links into the pages the site serves (mcp/src/site_icons.mjs, called by
// mcp/scripts/prepare_static.mjs; EA641 and mcp/test/site_icons.test.mjs test that side).
//   (1) the build and the manual beside it keep the inline icon (once, in the head) and name no address under
//       https://samplesize.org/scope/icons/; the readable build and the manual carry the marker scope-fix:site-icons;
//   (2) the deployment's module writes the five links right after the inline icon (one per line in a readable page, side by side in
//       the minified build), a second run changes nothing, and removing them gives the file back byte for byte;
//   (3) opened as files in Chromium, Firefox and WebKit (each that Playwright can launch; Chromium is required): the build in a whole
//       tree as index.html (Chromium: also alone in a folder, and saved alone under its "Save Page As" name), and the manual in the tree
//       (Chromium: also alone): no request to any http(s) address, no console line about a web app manifest, and the page's only icon
//       is the inline one.
// Run: node EA666_v93_39_site_icons.js /ABSOLUTE/path/to/build.html [--engines chromium,firefox,webkit]   (the repository root: the
//      manual and mcp/src/site_icons.mjs beside the build)
const path = require('path'); const fs = require('fs'); const os = require('os'); const { pathToFileURL } = require('url');
let pw; try { pw = require('playwright'); } catch (_e) { pw = require(path.resolve(__dirname, '../node_modules/playwright')); }
const HTML = path.resolve(process.argv[2] || path.resolve(__dirname, '..', '..', 'pathology-ai-sample-size-calculator.html'));
const ROOT = path.dirname(HTML), MANUAL = path.join(ROOT, 'manual', 'index.html');
const ei = process.argv.indexOf('--engines'), ENGINES = ei > 0 ? process.argv[ei + 1].split(',') : ['chromium', 'firefox', 'webkit'];
const MARK = 'scope-fix:site-icons';
const SITE = 'https://samplesize.org/scope/';
const INLINE = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;utf8,<svg [^"]*">/g;
const MANIFEST_LINE = /manifest|start_url/i;
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ea666-'));
const isMin = path.basename(HTML) === 'index.html' && !fs.readFileSync(HTML, 'utf8').includes('\n<head>\n');
const headOf = (t) => t.slice(0, Math.max(0, t.search(/<\/head>/i)) || t.length);

// the places a copy lives: a whole tree (the build as index.html, the manual, llms.txt and the tour's two files beside it), the build
// alone in a folder, the build saved alone under its title, the manual alone
function places() {
  const tree = path.join(TMP, 'tree'), lone = path.join(TMP, 'lone'), saved = path.join(TMP, 'saved'), mlone = path.join(TMP, 'manual-alone');
  for (const d of [tree, path.join(tree, 'manual'), path.join(tree, 'tour'), lone, saved, mlone]) fs.mkdirSync(d, { recursive: true });
  fs.copyFileSync(HTML, path.join(tree, 'index.html'));
  for (const f of fs.readdirSync(path.dirname(MANUAL))) if (fs.statSync(path.join(path.dirname(MANUAL), f)).isFile()) fs.copyFileSync(path.join(path.dirname(MANUAL), f), path.join(tree, 'manual', f));
  for (const f of ['llms.txt']) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(tree, f));
  for (const f of ['scope-tour.js', 'scope-tour.json']) if (fs.existsSync(path.join(ROOT, 'tour', f))) fs.copyFileSync(path.join(ROOT, 'tour', f), path.join(tree, 'tour', f));
  fs.copyFileSync(HTML, path.join(lone, 'index.html'));
  fs.copyFileSync(HTML, path.join(saved, 'S.C.O.P.E._ AI Sample-Size Calculator.html'));
  fs.copyFileSync(MANUAL, path.join(mlone, 'index.html'));
  return { tree: path.join(tree, 'index.html'), lone: path.join(lone, 'index.html'), saved: path.join(saved, 'S.C.O.P.E._ AI Sample-Size Calculator.html'),
    manualTree: path.join(tree, 'manual', 'index.html'), manualAlone: path.join(mlone, 'index.html') };
}

async function visit(browser, file, calc) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const st = { http: [], manifest: [], icons: null };
  ctx.on('request', (r) => { if (/^https?:/i.test(r.url())) st.http.push(r.url()); });
  try {
    const p = await ctx.newPage();
    p.on('console', (m) => { if (MANIFEST_LINE.test(m.text())) st.manifest.push(m.type() + ': ' + m.text().slice(0, 160)); });
    await p.goto(pathToFileURL(file).href + (calc ? '?liveci=0' : ''), { waitUntil: 'load', timeout: 180000 });
    if (calc) await p.waitForFunction(() => typeof window.SCOPE_VERSION === 'string', null, { timeout: 180000 });
    await sleep(3000);   // the icon and manifest requests of a browser follow the load
    st.icons = await p.evaluate(() => Array.from(document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')).map((l) => (l.getAttribute('href') || '').slice(0, 40)));
  } finally { await ctx.close(); }
  return st;
}

(async () => {
  try {
    // (1) the files
    const text = fs.readFileSync(HTML, 'latin1'), man = fs.existsSync(MANUAL) ? fs.readFileSync(MANUAL, 'latin1') : null;
    rec('(1) the manual is beside the build (manual/index.html)', !!man);
    for (const [tag, t, wantMark] of [['the build', text, !isMin], ['the manual', man || '', true]]) {
      const n = (headOf(t).match(INLINE) || []).length;
      rec(`(1) ${tag} keeps the inline icon, once in its head`, n === 1, String(n));
      const hits = t.split(SITE + 'icons/').length - 1;
      rec(`(1) ${tag} names no address under ${SITE}icons/`, hits === 0, String(hits));
      if (wantMark) rec(`(1) ${tag} carries the marker ${MARK}`, t.includes(MARK));
    }
    // (2) the deployment's module
    const modPath = path.join(ROOT, 'mcp', 'src', 'site_icons.mjs');
    rec('(2) the deployment\'s module is in the repository (mcp/src/site_icons.mjs)', fs.existsSync(modPath));
    const SI = await import(pathToFileURL(modPath).href);
    for (const [tag, t] of [['the build', text], ['the manual', man || '']]) {
      const a = SI.addSiteIcons(t, SITE), at = SI.inlineIconEnd(t);
      const sep = /^\r?\n/.test(t.slice(at)) ? '\n' : '';
      const block = SI.iconLinks(SITE).map((x) => sep + x).join('');
      rec(`(2) ${tag}: the five links are written right after the inline icon (${sep ? 'one per line' : 'side by side'})`, a.status === 'added' && a.text === t.slice(0, at) + block + t.slice(at), a.status);
      const b = SI.addSiteIcons(a.text, SITE);
      rec(`(2) ${tag}: a second run changes nothing`, b.status === 'present' && b.text === a.text, b.status);
      rec(`(2) ${tag}: removing them gives the file back byte for byte`, SI.stripSiteIcons(a.text, SITE) === t);
      rec(`(2) ${tag}: as served, it names each of the five files`, SI.iconProblems(a.text, SITE).length === 0 && SI.iconProblems(t, SITE).length === 1);
    }
    // (3) the copies in the browsers
    const P = places();
    for (const eng of ENGINES) {
      let browser = null;
      try { browser = await pw[eng].launch(); } catch (e) {
        if (eng === 'chromium') rec('(3) Chromium launches', false, String(e.message || e).slice(0, 160));
        else console.log(`  - ${eng}: not available here (${String(e.message || e).split('\n')[0].slice(0, 100)}); skipped`);
        continue;
      }
      try {
        const cases = [['the build in a tree (index.html)', P.tree, true], ['the manual in the tree', P.manualTree, false]];
        if (eng === 'chromium') cases.push(['the build alone in a folder', P.lone, true], ['the build saved alone under its title', P.saved, true], ['the manual alone', P.manualAlone, false]);
        for (const [what, file, calc] of cases) {
          const st = await visit(browser, file, calc);
          rec(`(3) ${eng}, ${what}: no request to any http(s) address`, st.http.length === 0, st.http.slice(0, 3).join(' | '));
          rec(`(3) ${eng}, ${what}: no console line about a web app manifest`, st.manifest.length === 0, st.manifest.slice(0, 2).join(' | '));
          rec(`(3) ${eng}, ${what}: the page's only icon is the inline one`, !!st.icons && st.icons.length === 1 && /^data:image\/svg\+xml/.test(st.icons[0]), JSON.stringify(st.icons));
        }
      } finally { await browser.close(); }
    }
  } catch (e) { rec('EA666 completed without throwing', false, String(e && e.stack || e).slice(0, 300)); }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_e) { /* gone */ }
  console.log(`\nEA666: ${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})();

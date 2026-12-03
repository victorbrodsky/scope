#!/usr/bin/env node
// Builds the static catalog (catalog/*.json) from the patched calculator build, once: the page's glossary, references, default
// Study design, default inputs and share payload (read through window.SCOPE_API), the release notes (scope-release-notes.json) and
// the manual split into sections by heading, with anchors. The tools that need no live page answer from it.
//   node scripts/build_catalog.mjs [--static <dir>] [--out <dir>]      (defaults: STATIC_DIR or ./static, CATALOG_DIR or ./catalog)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

function arg(name) { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; }

const clean = (s) => String(s == null ? '' : s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const strList = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]).map((x) => (typeof x === 'string' ? clean(x) : clean(x && (x.text || x.title || x.summary || JSON.stringify(x))))).filter(Boolean);

export function displayVersion(v) {
  const s = String(v == null ? '' : v);
  if (/^\d+\.\d{3}$/.test(s)) return Number.parseFloat(s).toFixed(2);   // padded form 93.360 -> 93.36
  return s;
}

function normalizeRelease(r) {
  const version = r.version_display ? String(r.version_display).replace(/^v/, '') : displayVersion(r.version);
  return {
    version, versionRaw: r.version != null ? String(r.version) : null, releaseNumber: Number.isFinite(r.release_number) ? r.release_number : (Number.isFinite(r.version) ? r.version : null),
    releasedAtUtc: r.released_at_utc || r.generated_at_utc || null, codename: clean(r.codename || r.headline || ''), summary: clean(r.summary || ''),
    highlights: strList(r.highlights || r.new_and_improved_features), pointFixes: strList(r.point_fixes || r.bug_fixes), knownFollowups: strList(r.known_followups || r.known_follow_up_items),
    glossaryAdded: strList(r.glossary_added), referencesAdded: strList(r.references_added), testStatus: clean(typeof r.test_status === 'string' ? r.test_status : (r.test_status ? JSON.stringify(r.test_status) : '')),
  };
}

export async function buildCatalog({ staticDir, outDir, browser = null, log = (m) => process.stderr.write(m + '\n') }) {
  const idx = path.join(staticDir, 'index.html');
  if (!fs.existsSync(idx)) throw new Error('missing ' + idx);
  const html = fs.readFileSync(idx);
  if (!html.includes('SCOPE_API')) throw new Error(idx + ' has no window.SCOPE_API (run mcp/page/patch_page.py on the build first)');
  const own = !browser;
  const b = browser || await chromium.launch({ args: ['--disable-dev-shm-usage', '--disable-gpu'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 } });
  await ctx.route(/^(https?|wss?):\/\//, (r) => r.abort());
  try {
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(idx).toString() + '?liveci=0', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!(window.SCOPE_API && window._publishedResult), null, { timeout: 120000 });
    await page.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 }));
    const data = await page.evaluate(async () => {
      const A = window.SCOPE_API;
      const sl = await A.shareLink('https://example.invalid/scope/');
      const res = A.results();
      return { info: A.info(), design: A.design(), inputs: A.inputs(), glossary: A.glossary(), references: A.references(), defaultPayload: sl && sl.payload,
               shareUrlMax: typeof window._v9255_shareUrlMax === 'number' ? window._v9255_shareUrlMax : null,
               defaultTotal: res.cards && res.cards.nTotalContainer ? { value: res.cards.nTotalContainer.value, title: res.cards.nTotalContainer.title } : null };
    });
    const manual = [];
    const mpath = path.join(staticDir, 'manual', 'index.html');
    if (fs.existsSync(mpath)) {
      const mp = await ctx.newPage();
      await mp.goto(pathToFileURL(mpath).toString(), { waitUntil: 'load', timeout: 60000 });
      const secs = await mp.evaluate(() => {
        const out = []; let h2id = null;
        const heads = Array.prototype.filter.call(document.querySelectorAll('h2, h3'), (h) => !h.closest('nav, header, footer'));
        heads.forEach((h) => {
          if (h.tagName === 'H2') h2id = h.id || h2id;
          const parts = [];
          for (let n = h.nextElementSibling; n && !/^H[23]$/.test(n.tagName); n = n.nextElementSibling) {
            if (n.tagName === 'NAV' || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') continue;
            const t = n.innerText || n.textContent || ''; if (t.trim()) parts.push(t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim());
          }
          out.push({ title: h.textContent.replace(/\s+/g, ' ').trim(), level: h.tagName === 'H2' ? 2 : 3, anchor: h.id || h2id || null, ownAnchor: !!h.id, text: parts.join('\n\n') });
        });
        return out;
      });
      for (const s of secs) if (s.text || s.level === 2) manual.push(s);
      await mp.close();
    } else log('warning: no manual at ' + mpath);
    let releases = [], rnMeta = {};
    const rpath = path.join(staticDir, 'scope-release-notes.json');
    if (fs.existsSync(rpath)) {
      const rn = JSON.parse(fs.readFileSync(rpath, 'utf8'));
      releases = (rn.releases || []).map(normalizeRelease).sort((x, y) => (y.releaseNumber ?? -1) - (x.releaseNumber ?? -1));
      rnMeta = { currentVersion: rn.current_version || null, latestReleaseNumber: rn.latest_release_number || null, releaseCount: rn.release_count || releases.length, lastUpdatedUtc: rn.last_updated_utc || null };
    } else log('warning: no release notes at ' + rpath);
    fs.mkdirSync(outDir, { recursive: true });
    const source = { indexSha256: crypto.createHash('sha256').update(html).digest('hex'), scopeVersion: data.info.scopeVersion, scopeVersionDisplay: displayVersion(data.info.scopeVersion),
                     release: data.info.release, generatedAtUtc: data.info.generatedAtUtc, builtAtUtc: new Date().toISOString(), api: data.info.api };
    const files = {
      'info.json': { source, sections: data.info.sections, defaultPayload: data.defaultPayload, defaultTotal: data.defaultTotal, shareUrlMax: data.shareUrlMax, releaseNotes: rnMeta },
      'design.json': data.design,
      'default-inputs.json': data.inputs,
      'glossary.json': data.glossary,
      'references.json': data.references,
      'manual.json': manual,
      'release-notes.json': releases,
    };
    for (const [f, v] of Object.entries(files)) fs.writeFileSync(path.join(outDir, f), JSON.stringify(v) + '\n');
    log(`catalog: SCOPE ${source.scopeVersionDisplay} (release ${source.release}); ${data.glossary.length} glossary entries, ${data.references.length} references, ${manual.length} manual sections, ${releases.length} releases -> ${outDir}`);
    return files;
  } finally {
    await ctx.close().catch(() => {});
    if (own) await b.close().catch(() => {});
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const staticDir = path.resolve(arg('--static') || process.env.STATIC_DIR || path.join(ROOT, 'static'));
  const outDir = path.resolve(arg('--out') || process.env.CATALOG_DIR || path.join(ROOT, 'catalog'));
  buildCatalog({ staticDir, outDir }).catch((e) => { process.stderr.write('build_catalog failed: ' + (e && e.stack || e) + '\n'); process.exit(1); });
}

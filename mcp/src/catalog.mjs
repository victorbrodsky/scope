// The static catalog (catalog/*.json, built by scripts/build_catalog.mjs from the patched build): answers the tools that need no live
// page. The server rebuilds it at start when it is missing or was built from a different calculator build.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildCatalog, displayVersion } from '../scripts/build_catalog.mjs';

const FILES = ['info', 'design', 'default-inputs', 'glossary', 'references', 'manual', 'release-notes'];

/** The calculator build's own timestamp (SCOPE_GENERATED_AT_UTC), read from the page source. */
export function buildGeneratedAt(staticDir) {
  try { const m = fs.readFileSync(path.join(staticDir, 'index.html'), 'utf8').match(/SCOPE_GENERATED_AT_UTC\s*=\s*["']([^"']+)["']/); return m ? m[1] : null; } catch { return null; }
}

/** Why the catalog must be rebuilt for this calculator build (null when it is current). */
export function catalogStaleReason(catalogDir, staticDir) {
  let info;
  try { info = JSON.parse(fs.readFileSync(path.join(catalogDir, 'info.json'), 'utf8')); } catch { return 'the catalog is missing'; }
  for (const f of FILES) if (!fs.existsSync(path.join(catalogDir, f + '.json'))) return `catalog/${f}.json is missing`;
  const gen = buildGeneratedAt(staticDir), src = info.source || {};
  if (gen && src.generatedAtUtc !== gen) return `the catalog was built from the build of ${src.generatedAtUtc || 'an unknown date'}, the calculator is the build of ${gen}`;
  if (gen && src.builtAtUtc && Date.parse(src.builtAtUtc) < Date.parse(gen)) return `the catalog (built ${src.builtAtUtc}) is older than the calculator build (${gen})`;
  let sha = null;
  try { sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(staticDir, 'index.html'))).digest('hex'); } catch { return 'the calculator build is missing'; }
  if (src.indexSha256 !== sha) return 'the calculator build (index.html) changed since the catalog was built';
  return null;
}

export const catalogIsCurrent = (catalogDir, staticDir) => catalogStaleReason(catalogDir, staticDir) === null;

export async function ensureCatalog(cfg, log, browserProvider) {
  const why = catalogStaleReason(cfg.catalogDir, cfg.staticDir);
  if (why) {
    log.info('building the catalog: ' + why);
    const browser = browserProvider ? await browserProvider() : null;
    await buildCatalog({ staticDir: cfg.staticDir, outDir: cfg.catalogDir, browser, log: (m) => log.debug(m) });
  }
  return Catalog.load(cfg.catalogDir);
}

const norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const tokens = (q) => norm(q).split(/[\s,;]+/).map((t) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter((t) => t.length > 0);
const count = (hay, t) => { let n = 0, i = 0; while ((i = hay.indexOf(t, i)) >= 0) { n++; i += t.length; } return n; };
const wordRe = (t) => new RegExp('(^|[^\\p{L}\\p{N}])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u');

export class Catalog {
  static load(dir) {
    const c = new Catalog();
    const rd = (f) => JSON.parse(fs.readFileSync(path.join(dir, f + '.json'), 'utf8'));
    c.info = rd('info'); c.design = rd('design'); c.defaultInputs = rd('default-inputs');
    c.glossary = rd('glossary'); c.references = rd('references'); c.manual = rd('manual'); c.releases = rd('release-notes');
    c.glossaryBySlug = new Map(c.glossary.map((g) => [g.slug, g]));
    return c;
  }

  get version() { return this.info.source.scopeVersionDisplay; }
  get release() { return this.info.source.release; }

  /** Glossary entries matching a term, symbol or slug (best first). */
  searchGlossary(query, limit = 8) {
    const q = norm(query).trim(), toks = tokens(query);
    if (!q) return [];
    const scored = [];
    for (const g of this.glossary) {
      const slug = norm(g.slug), name = norm(g.name), sym = norm(g.symbol), aliases = (g.aliases || []).map(norm), text = norm(g.text);
      let s = 0;
      if (slug === q) s += 1000;
      if (sym && sym === q) s += 600;
      if (name === q || aliases.includes(q)) s += 500;
      if (name.includes(q)) s += 250;
      if (aliases.some((a) => a.includes(q))) s += 150;
      if (slug.includes(q.replace(/\s+/g, '-')) || slug.replace(/[-_]/g, '').includes(q.replace(/[\s-_]+/g, ''))) s += 150;
      let all = true, ts = 0;
      for (const t of toks) {
        const inName = name.includes(t) || aliases.some((a) => a.includes(t)) || slug.includes(t), inText = text.includes(t);
        if (!inName && !inText) { all = false; break; }
        ts += (inName ? 40 : 0) + Math.min(10, count(text, t));
      }
      if (all) s += ts;
      if (s > 0) scored.push({ g, s });
    }
    return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.g);
  }

  getGlossary(slugs) { return slugs.map((s) => this.glossaryBySlug.get(s)).filter(Boolean); }

  /** Section-09 references matching a query (author, title, journal, year, DOI), best first; all when no query. */
  searchReferences(query, limit = 20) {
    const toks = tokens(query || '');
    if (!toks.length) return this.references.slice(0, limit);
    const scored = [];
    for (const r of this.references) {
      const text = norm(r.text);
      const authors = text.split('. ')[0];
      let s = 0, all = true;
      for (const t of toks) {
        if (!text.includes(t)) { all = false; break; }
        s += 10;
        if (text.startsWith(t)) s += 100;                               // first author
        else if (wordRe(t).test(authors)) s += 30;                       // another author
        else if (wordRe(t).test(text)) s += 20;                          // a whole word in the title or journal
      }
      if (all) scored.push({ r, s });
    }
    return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.r);
  }

  /** Finds the section-09 entry that a methods citation (AMA text) refers to, for its links. */
  matchReference(citation) {
    const c = norm(citation).replace(/[^a-z0-9]+/g, '');
    const doi = (String(citation).match(/10\.\d{4,9}\/[^\s;,]+[^\s;,.]/) || [])[0];
    for (const r of this.references) {
      if (doi && r.text.includes(doi)) return r;
      const t = norm(r.text).replace(/[^a-z0-9]+/g, '');
      if (c.length > 40 && t.startsWith(c.slice(0, 60))) return r;
    }
    return null;
  }

  /** Manual sections matching a query or an anchor (best first). */
  searchManual(query, section, limit = 4) {
    let pool = this.manual;
    if (section) {
      const s = norm(section);
      pool = pool.filter((m) => norm(m.anchor) === s || norm(m.title).includes(s));
      if (!query) return pool.slice(0, Math.max(limit, 1));
    }
    const q = norm(query || '').trim(), toks = tokens(query || '');
    if (!toks.length) return pool.filter((m) => m.level === 2).slice(0, 50).map((m) => ({ ...m, text: '' }));
    const scored = [];
    for (const m of pool) {
      const title = norm(m.title), text = norm(m.text);
      let s = 0, all = true;
      if (q && (title.includes(q))) s += 200;
      if (q && text.includes(q)) s += 80 + Math.min(20, count(text, q) * 4);
      for (const t of toks) {
        const a = title.includes(t), b = text.includes(t);
        if (!a && !b) { all = false; break; }
        s += (a ? 30 : 0) + Math.min(10, count(text, t));
      }
      if (all && s > 0) scored.push({ m, s });
    }
    return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.m);
  }

  /** Release-notes entries, newest first. kind filters the highlights (NEW, FIX, IMPROVED). */
  releaseNotes({ count = 3, version = null, kind = null } = {}) {
    let list = this.releases;
    if (version) {
      const v = String(version).replace(/^v/i, '').trim();
      const want = /^\d+\.\d{3}$/.test(v) ? displayVersion(v) : v;
      list = list.filter((r) => r.version === want || r.versionRaw === v || String(r.releaseNumber) === v || (Number.isFinite(Number(want)) && Number.parseFloat(r.version) === Number.parseFloat(want) && r.version.split('.')[1]?.length === want.split('.')[1]?.length));
    } else list = list.slice(0, Math.max(1, Math.min(50, count)));
    if (kind) {
      const k = String(kind).toUpperCase();
      list = list.map((r) => ({ ...r, highlights: r.highlights.filter((h) => new RegExp('^\\s*' + k + '\\b').test(h.toUpperCase())) }));
    }
    return list;
  }
}

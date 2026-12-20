// The server's version check (#699, 93.37). The calculator pages this server opens never ask samplesize.org (an automated browser
// bypasses the page's own check, and the engine blocks the network); the server asks instead, so that an assistant can tell the
// person when its numbers come from a version other than the published one.
//   - once at start (up to 3 attempts, one minute apart), then every 6 hours; one request for a small file, nothing else is sent;
//   - SCOPE_VERSION_CHECK=0 (or false, no, off) turns it off; SCOPE_VERSION_URL names another file (tests);
//   - the status: pending, current, behind (a newer version is published), ahead (this calculator is newer: a preview or a modified
//     copy), modified (the same version number, another file: version.json lists the SHA-256 of the published builds), unknown (the
//     file cannot be reached or read), disabled.
// scope_about always reports it (versionCheck); every other tool's result carries a versionNotice only when the status is behind, ahead,
// modified or unknown (#711: the server could not confirm that it is current; wrapHandler in tools.mjs). Nothing is ever stored.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { stripSiteIcons, siteOf } from './site_icons.mjs';   // #775 (scope-fix:site-icons)

export const VERSION_URL = 'https://samplesize.org/scope/version.json';
export const SITE_URL = 'https://samplesize.org/scope/';
const MAX_BYTES = 4096;
let current = null;   // the server's check (one per process)

/** The check that tool results read (null before start). */
export function versionCheck() { return current; }

const show = (v) => String(v).replace(/^(\d+\.\d\d)\d*$/, '$1');

export class VersionCheck {
  constructor({ cfg, catalog, engine, log, fetchImpl = globalThis.fetch }) {
    this.cfg = cfg; this.log = log; this.fetch = fetchImpl;
    this.mineRaw = String((catalog && catalog.info && catalog.info.source && catalog.info.source.scopeVersion) || (catalog && catalog.version) || '');
    this.mine = show(this.mineRaw);
    this.indexPath = engine && engine.indexPath;
    this.state = { status: cfg.versionCheck ? 'pending' : 'disabled', calculatorVersion: this.mine, publishedVersion: null, checkedAt: null,
      url: cfg.versionUrl, attempts: 0 };
    this.timer = null;
  }

  /** Starts the check (not awaited by the server): the first run now, then one every cfg.versionCheckEveryMs. */
  start() {
    current = this;
    if (!this.cfg.versionCheck) return this;
    const run = () => this.run().catch(() => { /* reported as unknown */ });
    run();
    if (this.cfg.versionCheckEveryMs > 0) { this.timer = setInterval(run, this.cfg.versionCheckEveryMs); if (this.timer.unref) this.timer.unref(); }
    return this;
  }

  stop() { if (this.timer) clearInterval(this.timer); this.timer = null; }

  sha256() {
    // #775 (scope-fix:site-icons): the page as the release holds it, without the links to the site's icons that the deployment writes
    // after its inline icon (prepare_static.mjs): a server of the site's own staging and one that serves the repository's file both
    // compare the release's bytes with version.json (read as latin1, which keeps every byte)
    try {
      if (!this.indexPath) return null;
      const t = fs.readFileSync(this.indexPath, 'latin1');
      return crypto.createHash('sha256').update(Buffer.from(stripSiteIcons(t, siteOf(t) || undefined), 'latin1')).digest('hex');
    } catch (e) { return null; }
  }

  async once() {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), this.cfg.versionCheckTimeoutMs);
    try {
      const r = await this.fetch(this.cfg.versionUrl, { cache: 'no-store', signal: ctl.signal, headers: { 'user-agent': 'scope-mcp-version-check' } });
      if (!r.ok) return { ok: false, why: 'http ' + r.status };
      const text = await r.text();
      return { ok: true, text };
    } catch (e) { return { ok: false, why: (e && e.name) || 'error' }; } finally { clearTimeout(t); }
  }

  /** Up to 3 attempts, cfg.versionCheckGapMs apart; then classify. Returns the state. */
  async run() {
    let r = null;
    for (let n = 1; n <= 3; n++) {
      this.state.attempts = n;
      r = await this.once();
      if (r.ok) break;
      if (n < 3) await new Promise((res) => { const t = setTimeout(res, this.cfg.versionCheckGapMs); if (t.unref) t.unref(); });
    }
    this.state.checkedAt = new Date().toISOString();
    if (!r || !r.ok) { this.state.status = 'unknown'; this.state.reason = 'unreachable (' + ((r && r.why) || '') + ')'; this.state.publishedVersion = null; }
    else Object.assign(this.state, this.classify(r.text));
    if (this.log) this.log.info('version check', { status: this.state.status, calculator: this.mine, published: this.state.publishedVersion });
    return this.state;
  }

  classify(text) {
    const raw = String(text == null ? '' : text);
    if (raw.length < 2 || raw.length > MAX_BYTES) return { status: 'unknown', reason: 'an unusable reply (' + raw.length + ' bytes)', publishedVersion: null };
    let j = null;
    try { j = JSON.parse(raw); } catch (e) { return { status: 'unknown', reason: 'an unusable reply (not JSON)', publishedVersion: null }; }
    const sv = j && typeof j === 'object' ? j.scope_version : null;
    if (typeof sv !== 'string' || !/^\s*\d{1,3}\.\d{1,4}\s*$/.test(sv)) return { status: 'unknown', reason: 'an unusable reply (no numeric scope_version)', publishedVersion: null };
    const pub = parseFloat(sv), mine = parseFloat(this.mineRaw);
    const out = { publishedVersion: show(sv.trim()), reason: null };
    if (!Number.isFinite(mine)) return { ...out, status: 'unknown', reason: 'this server has no calculator version' };
    if (pub > mine + 1e-9) return { ...out, status: 'behind' };
    if (pub < mine - 1e-9) return { ...out, status: 'ahead' };
    const want = j.sha256 && typeof j.sha256 === 'object' ? j.sha256['index.html'] : null;
    if (typeof want === 'string' && /^[0-9a-f]{64}$/.test(want)) {
      const have = this.sha256();
      if (have && have !== want) return { ...out, status: 'modified' };
    }
    return { ...out, status: 'current' };
  }

  /** One sentence for scope_about. */
  aboutText() {
    const s = this.state, mine = this.mine;
    switch (s.status) {
      case 'current': return `Version check: this server's calculator, ${mine}, is the version published at ${SITE_URL} (checked ${s.checkedAt}).`;
      case 'disabled': return 'Version check: turned off on this server (SCOPE_VERSION_CHECK=0); it has not compared its calculator with the published version.';
      case 'pending': return `Version check: not finished yet; this server's calculator is ${mine}.`;
      case 'unknown': return `Version check: could not compare with ${s.url} (${s.reason}); this server's calculator is ${mine}.`;
      default: return this.noticeText();
    }
  }

  /** The notice every tool result carries when the numbers may differ from the published version's (else null). */
  noticeText() {
    const s = this.state, mine = this.mine;
    if (s.status === 'behind') return `Note for the person: these results come from S.C.O.P.E. ${mine}; the current version at ${SITE_URL} is ${s.publishedVersion} and may give different results. Say so once, and offer to open the same plan there (the share link's ?input=... works on that address).`;
    if (s.status === 'ahead') return `Note for the person: this server's calculator, S.C.O.P.E. ${mine}, is newer than the version published at ${SITE_URL} (${s.publishedVersion}): it may be a preview for testing or a modified copy. Say so once.`;
    if (s.status === 'modified') return `Note for the person: this server's calculator says it is S.C.O.P.E. ${mine}, but its file differs from the published ${mine} at ${SITE_URL}: it may have been modified, and its results may differ. Say so once.`;
    if (s.status === 'unknown') return `Note for the person: this server could not confirm that its calculator, S.C.O.P.E. ${mine}, is the current version (${s.reason || 'no usable reply'}); the current version is at ${SITE_URL}, where important results can be compared. Say so once.`;   // #711
    return null;
  }

  /** The block of scope_about. */
  about() {
    const s = this.state;
    return { status: s.status, calculatorVersion: this.mine, publishedVersion: s.publishedVersion, checkedAt: s.checkedAt, url: s.url, reason: s.reason || null,
      siteUrl: SITE_URL, text: this.aboutText() };
  }
}

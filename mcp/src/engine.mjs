// The Playwright engine: one Chromium, a small pool of fresh browser contexts (one per call, so no state carries between plans),
// changes made the way a person makes them (clicks on radio labels, typing + Tab, menu selection), and every read through the page's
// own read-only interface window.SCOPE_API (CONTRACT section 1). Every call has a budget (CALL_TIMEOUT_MS); when the Total's
// Monte-Carlo interval is not final within it, the page keeps running in the background (BACKGROUND_CAP_MS, at most
// BACKGROUND_MAX_JOBS pages) and an identical call attaches to it or, within RESULT_CACHE_TTL_MS, reads its finished result.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

export class ScopeError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'ScopeError'; this.code = code; this.details = details; }
}

/** The order in which Study-design radios are set (CONTRACT section 1): later groups depend on earlier ones. */
export const DESIGN_ORDER = ['phase', 'mode', 'timing', 'continuousMethod', 'style', 'outcome', 'sampling', 'perfMetric', 'prognosticEndpoint', 'multTest'];

class Semaphore {
  constructor(n) { this.n = n; this.active = 0; this.waiters = []; }
  tryAcquire() { if (this.active < this.n) { this.active++; return true; } return false; }
  acquire(timeoutMs) {
    if (this.tryAcquire()) return Promise.resolve(true);
    return new Promise((resolve) => {
      const w = { resolve, timer: null };
      w.timer = setTimeout(() => { const i = this.waiters.indexOf(w); if (i >= 0) this.waiters.splice(i, 1); resolve(false); }, Math.max(0, timeoutMs));
      this.waiters.push(w);
    });
  }
  release() { const w = this.waiters.shift(); if (w) { clearTimeout(w.timer); w.resolve(true); } else this.active = Math.max(0, this.active - 1); }
}

class LruCache {   // small, in memory, per instance; never persisted
  constructor(max, ttlMs) { this.max = max; this.ttl = ttlMs; this.map = new Map(); }
  get(k) {
    const e = this.map.get(k); if (!e) return null;
    if (Date.now() - e.at > this.ttl) { this.map.delete(k); return null; }
    this.map.delete(k); this.map.set(k, e); return e;
  }
  set(k, v) {
    if (this.max <= 0 || this.ttl <= 0) return;
    this.map.delete(k); this.map.set(k, { v, at: Date.now() });
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
  }
  get size() { return this.map.size; }
}

const left = (deadline) => deadline - Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Records the page's toasts (they vanish after about a second). Observes only direct children of <body>; changes nothing. */
function initScript() {
  window.__scopeMcp = { toasts: [] };
  const watch = () => {
    try {
      new MutationObserver((ms) => {
        for (const m of ms) for (const n of m.addedNodes) {
          if (n.nodeType !== 1 || !n.classList || !n.classList.contains('preset-toast')) continue;
          const c = n.cloneNode(true); c.querySelectorAll('button').forEach((b) => b.remove());
          window.__scopeMcp.toasts.push({ kind: (String(n.className).match(/preset-toast-(\w+)/) || [])[1] || null, text: String(c.textContent || '').replace(/\s+/g, ' ').trim() });
        }
      }).observe(document.body, { childList: true });
    } catch (e) { /* optional */ }
  };
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
}

/** Runs in the page: the value-set notice box (errors, review requests, notes) as data. */
function pageNotices() {
  const box = document.getElementById('valueSetNotice');
  if (!box || box.hidden) return [];
  return Array.prototype.map.call(box.querySelectorAll('.vsn-block'), (b) => ({
    title: ((b.querySelector('strong') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
    items: Array.prototype.map.call(b.querySelectorAll('li'), (li) => li.textContent.replace(/\s+/g, ' ').trim()),
    actions: Array.prototype.filter.call(b.querySelectorAll('.vsn-actions button'), () => true).map((x) => x.textContent.trim()),
    kind: box.dataset.kind || null,
  }));
}

function decimals(x) { const s = String(x); if (/e-/i.test(s)) return Number(s.split(/e-/i)[1]) || 0; const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }

function suggest(id, candidates) {
  const a = String(id).toLowerCase();
  const lev = (s, t) => {
    const m = s.length, n = t.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  };
  return candidates.map((c) => ({ c, d: (c.id.toLowerCase().includes(a) || a.includes(c.id.toLowerCase()) || (c.name || '').toLowerCase().includes(a)) ? 0 : lev(a, c.id.toLowerCase()) }))
    .filter((x) => x.d <= Math.max(2, Math.floor(a.length / 3))).sort((x, y) => x.d - y.d).slice(0, 5).map((x) => x.c.id + (x.c.name ? ` (${x.c.name})` : ''));
}

function blankAllowed(f) {
  return /blank/i.test(f.range || '') || !!(f.domain && (f.domain.optional || f.domain.blank)) || f.htmlDefault === '' || f.type === 'text';
}

function checkFieldValue(f, value, where) {
  const label = `${f.id}${f.name ? ` (${f.name})` : ''}`;
  if (f.disabled) throw new ScopeError('disabled_field', `${where} ${label} is disabled for this design and cannot be changed.`, { id: f.id });
  if (f.type === 'select') {
    const want = String(value);
    const op = (f.options || []).find((o) => o.value === want) || (f.options || []).find((o) => o.label.toLowerCase() === want.toLowerCase());
    if (!op) throw new ScopeError('invalid_value', `"${want}" is not an option of ${label}. Options: ${(f.options || []).map((o) => `${o.value} (${o.label})`).join('; ')}.`, { id: f.id, options: (f.options || []).map((o) => o.value) });
    if (op.disabled) throw new ScopeError('disabled_option', `The option ${f.id} = ${op.value} (${op.label}) is disabled for this design.`, { id: f.id, value: op.value });
    return op.value;
  }
  if (value === null || value === '') {
    if (!blankAllowed(f)) throw new ScopeError('invalid_value', `${label} needs a value${f.range ? ` (${f.range})` : ''}; it cannot be left blank.`, { id: f.id });
    return '';
  }
  if (f.type === 'number') {
    const v = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
    if (!Number.isFinite(v)) throw new ScopeError('invalid_value', `${label} takes a number; "${value}" is not one.`, { id: f.id });
    if ((f.min != null && v < f.min) || (f.max != null && v > f.max)) {
      throw new ScopeError('out_of_range', `${v} is outside the range of ${label}: ${f.range || `${f.min ?? '-inf'} to ${f.max ?? 'inf'}`}.`, { id: f.id, value: v, min: f.min, max: f.max, range: f.range });
    }
    return String(v);
  }
  return String(value);
}

export class Engine {
  constructor(cfg, log) {
    this.cfg = cfg; this.log = log;
    const idx = path.join(cfg.staticDir, 'index.html');
    this.pageUrl = pathToFileURL(idx).toString();
    this.indexPath = idx;
    this.active = new Semaphore(cfg.poolSize);
    this.bg = new Semaphore(cfg.backgroundMaxJobs);
    this.jobs = new Map();                       // key -> running background job
    this.cache = new LruCache(cfg.cacheMax, cfg.cacheTtlMs);
    this._browser = null; this.closed = false;
    this.stats = { calls: 0, backgroundStarted: 0, attachedCalls: 0, cacheHits: 0, errors: 0 };
  }

  checkStatic() {
    if (!fs.existsSync(this.indexPath)) throw new ScopeError('config', `The calculator build is missing: ${this.indexPath} (set STATIC_DIR to a folder holding the patched index.html).`);
    const head = fs.readFileSync(this.indexPath, 'utf8');
    if (!head.includes('SCOPE_API')) throw new ScopeError('config', `${this.indexPath} has no window.SCOPE_API: patch it first (mcp/page/patch_page.py).`);
  }

  async browser() {
    if (this.closed) throw new ScopeError('closed', 'The engine is shut down.');
    if (!this._browser) {
      this._browser = chromium.launch({ headless: this.cfg.headless, args: ['--disable-dev-shm-usage', '--disable-gpu', '--no-first-run'] })
        .then((b) => { b.on('disconnected', () => { this._browser = null; }); return b; })
        .catch((e) => { this._browser = null; throw e; });
    }
    return this._browser;
  }

  status() {
    return { pool: this.cfg.poolSize, active: this.active.active, waiting: this.active.waiters.length, background: this.jobs.size,
             backgroundMax: this.cfg.backgroundMaxJobs, cached: this.cache.size, browser: !!this._browser, ...this.stats };
  }

  async close() {
    this.closed = true;
    const b = this._browser; this._browser = null;
    if (b) { try { await (await b).close(); } catch { /* already gone */ } }
  }

  /**
   * Runs one call. req: { payload, design, inputs, composition, dials, budget, available, sliders, upload: { text, fileName, acceptReview },
   * waitForIntervals, read: { inputs, limitedSample, download }, key }. Returns a snapshot (see _read) or throws ScopeError.
   * A call with a key (its normalized arguments) is registered as a job before any page opens: an identical call made meanwhile
   * attaches to it (foreground or background), and a finished result is answered from the cache, so a retry never opens a second page.
   */
  async execute(req) {
    this.stats.calls++;
    const t0 = Date.now(), deadline = t0 + (req.timeoutMs || this.cfg.callTimeoutMs);
    if (!req.key) return this._run(req, t0, deadline, null);
    const hit = this.cache.get(req.key);
    if (hit) { this.stats.cacheHits++; return { ...hit.v, reuse: { kind: 'cache', finishedSecondsAgo: Math.round((Date.now() - hit.at) / 1000) } }; }
    const running = this.jobs.get(req.key);
    if (running) return this._attach(running, deadline);
    const job = { key: req.key, startedAt: t0, partial: null, phase: 'foreground', done: false };
    job.promise = new Promise((resolve) => { job.resolve = resolve; });
    this.jobs.set(req.key, job);
    const finish = (v) => { if (job.done) return; job.done = true; if (this.jobs.get(req.key) === job) this.jobs.delete(req.key); job.resolve(v); };
    try {
      const snap = await this._run(req, t0, deadline, job);
      if (job.phase === 'foreground') {   // finished within the call: keep it for identical calls
        if (snap.settle && (snap.settle.intervalsFinal || !req.waitForIntervals)) this.cache.set(req.key, snap);   // an unapplied upload has no settle
        finish(snap);
      }
      return snap;
    } catch (e) {
      finish({ __error: e });
      throw e;
    }
  }

  async _run(req, t0, deadline, job) {
    const ok = await this.active.acquire(left(deadline) - 2000);
    if (!ok) throw new ScopeError('busy', `Every calculator page of this server is busy (pool of ${this.cfg.poolSize}); call again in a few seconds.`);
    let ctx = null, handedOff = false;
    try {
      // #667: the page locks its Monte-Carlo dials (cicfg_mcIterations, cicfg_mcTimeoutSec) while an interval is computing, and with Live CI on
      // the page load and every change of the design or an input start one; a call that sets a dial is configured with Live CI off (no run,
      // so no lock) and switches it on after its changes (_liveCiOn), so the page computes one interval, the final design's
      const dialsFirst = !!(req.waitForIntervals && req.dials && Object.keys(req.dials).length);
      const s = await this._open(deadline, { liveCi: !!req.waitForIntervals && !dialsFirst, payload: req.payload });
      ctx = s.ctx;
      const page = s.page, applied = [];
      if (req.upload) {
        const up = await this._upload(page, req.upload, deadline);
        s.upload = up;
        if (!up.committed) {   // nothing changed on the page: report the page's own notice
          return await this._read(page, { ...req.read, inputs: false, limitedSample: false }, deadline, { applied, s, settle: null, skipShare: true });
        }
      }
      await this._applyDesign(page, req.design, applied, deadline);
      await this._applyInputs(page, req.inputs, applied, deadline);
      await this._applyComposition(page, req.composition, applied, deadline);
      await this._applyDials(page, req.dials, applied, deadline);
      await this._applyLimited(page, req, applied, deadline);
      if (dialsFirst) await this._liveCiOn(page, deadline);   // #667
      const reserve = req.read && req.read.download ? 9000 : 5000;
      const settle = await this._settle(page, deadline, !!req.waitForIntervals, reserve);
      // #679: a run that stopped at the page's time limit is not computed further (the page runs it again only when the limit or the design
      // changes), so no background job is started for it: the call returns now, and the reply says how to get the interval
      const stopped679 = settle.intervalState === 'stopped-at-time-limit';
      if (job && req.waitForIntervals && !settle.intervalsFinal && !stopped679 && this.cfg.backgroundCapMs > 0 && this.bg.tryAcquire()) {
        // Keep the page: read what is final now, then let the interval finish in the background.
        let partial;
        try { partial = await this._read(page, { ...req.read, download: false }, deadline, { applied, s, settle }); }
        catch (e) { this.bg.release(); throw e; }
        partial.pending = { message: 'The Monte-Carlo planning interval is still being computed. Call the same tool again with exactly the same arguments to get the finished result (it is kept for about ' + Math.round(this.cfg.cacheTtlMs / 60000) + ' minutes after it finishes).', retryAfterSeconds: 15, capSeconds: Math.round(this.cfg.backgroundCapMs / 1000) };
        handedOff = true;
        this.active.release();
        this._startBackground(req, s, applied, partial, t0, job);
        return partial;
      }
      return await this._read(page, req.read, deadline, { applied, s, settle });
    } catch (e) {
      this.stats.errors++;
      throw e;
    } finally {
      if (!handedOff) { if (ctx) ctx.close().catch(() => {}); this.active.release(); }
    }
  }

  _startBackground(req, s, applied, partial, t0, job) {
    this.stats.backgroundStarted++;
    const cap = t0 + this.cfg.backgroundCapMs;
    job.phase = 'background'; job.partial = partial;
    (async () => {
      let out;
      try {
        const st = await this._settle(s.page, cap, true, 6000, true);
        const snap = await this._read(s.page, req.read, Math.max(cap, Date.now() + 15000), { applied, s, settle: st });
        snap.background = { completedAfterSeconds: Math.round((Date.now() - t0) / 1000) };
        if (st.intervalsFinal) this.cache.set(req.key, snap);
        out = snap;
      } catch (e) {
        this.log.warn('background job failed', { code: e.code || 'error' });
        out = { __error: e };
      } finally {
        s.ctx.close().catch(() => {}); this.bg.release();
        job.done = true; if (this.jobs.get(req.key) === job) this.jobs.delete(req.key);
        job.resolve(out);
      }
    })();
  }

  async _attach(job, deadline) {
    this.stats.attachedCalls++;
    const wait = Math.max(0, left(deadline) - 1500);
    const r = await Promise.race([job.promise, sleep(wait).then(() => undefined)]);
    if (r && r.__error) throw r.__error;
    if (r) return { ...r, reuse: { kind: 'attached', note: 'Finished by the computation started by an identical earlier call.' } };
    if (!job.partial) throw new ScopeError('in_progress', 'An identical call is still being computed on this server. Call again with the same arguments in a few seconds to get its result.', { retryAfterSeconds: 10 });
    const p = { ...job.partial };
    p.pending = { ...job.partial.pending, runningSeconds: Math.round((Date.now() - job.startedAt) / 1000) };
    p.reuse = { kind: 'attached-pending' };
    return p;
  }

  async _race(promise, ms, what) {
    let timer;
    const t = new Promise((_, rej) => { timer = setTimeout(() => rej(new ScopeError('timeout', `The calculator did not finish ${what} within the call budget.`)), Math.max(200, ms)); });
    try { return await Promise.race([promise, t]); } finally { clearTimeout(timer); }
  }

  async _open(deadline, { liveCi, payload }) {
    const browser = await this.browser();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 1000 }, acceptDownloads: true, serviceWorkers: 'block' });
    try {
      await ctx.route(/^(https?|wss?):\/\//, (r) => r.abort());   // the page needs no network (fonts fall back to system fonts)
      await ctx.addInitScript(initScript);
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => { if (pageErrors.length < 10) pageErrors.push(String((e && e.message) || e).slice(0, 300)); });
      const u = new URL(this.pageUrl);
      u.searchParams.set('liveci', liveCi ? '1' : '0');
      if (payload) u.searchParams.set('input', payload);
      await page.goto(u.toString(), { waitUntil: 'load', timeout: Math.max(1000, left(deadline)) });
      await page.waitForFunction(() => !!(window.SCOPE_API && window._publishedResult && typeof window.calculate === 'function'), null, { timeout: Math.max(1000, left(deadline)), polling: 100 });
      let shareApply = null;
      if (payload) {
        const h = await page.waitForFunction(() => {
          const t = (window.__scopeMcp && window.__scopeMcp.toasts) || [];
          const hit = t.find((x) => /value set loaded|invalid share link|value set is invalid|preset and value set/i.test(x.text));
          const box = document.getElementById('valueSetNotice');
          if (hit) return hit.text;
          return box && !box.hidden && box.dataset.kind === 'error' ? 'notice:error' : false;
        }, null, { timeout: Math.max(1000, Math.min(20000, left(deadline))), polling: 100 }).catch(() => null);
        const outcome = h ? await h.jsonValue() : null;
        const notices = await page.evaluate(pageNotices);
        if (!outcome || !/value set loaded/i.test(outcome)) {
          const items = notices.flatMap((n) => [n.title, ...n.items]).filter(Boolean);
          throw new ScopeError('invalid_state', 'The calculator did not apply this plan' + (items.length ? ': ' + items.join(' ') : ' (the share payload is not valid for this version).'), { notices });
        }
        shareApply = { message: outcome, notices };
      }
      await this._settle(page, deadline, false, 0);
      return { ctx, page, pageErrors, shareApply };
    } catch (e) {
      ctx.close().catch(() => {});
      if (e instanceof ScopeError) throw e;
      throw new ScopeError(/Timeout/i.test(String(e && e.name)) ? 'timeout' : 'page_error', 'The calculator page could not be opened: ' + String((e && e.message) || e).split('\n')[0]);
    }
  }

  async _settle(page, deadline, intervals, reserveMs = 0, background = false) {
    const t = Math.max(800, left(deadline) - reserveMs);
    const r = await this._race(page.evaluate(([iv, ms]) => window.SCOPE_API.settled({ intervals: iv, timeoutMs: ms }), [intervals, t]), t + 4000, 'the calculation');
    if (!r.settled && !background) throw new ScopeError('timeout', 'The calculation did not settle within the call budget. Try again, or change fewer inputs per call.', { settle: r });
    return r;
  }

  // ---- changes, made the way a person makes them -------------------------------------------------------------------------------

  async _applyDesign(page, design, applied, deadline) {
    const keys = Object.keys(design || {});
    if (!keys.length) return;
    let groups = await page.evaluate(() => window.SCOPE_API.design());
    const names = groups.map((g) => g.name);
    for (const k of keys) {
      if (!names.includes(k)) throw new ScopeError('unknown_id', `Unknown Study-design group "${k}". The groups are: ${names.join(', ')}.`, { id: k, known: names });
    }
    const order = DESIGN_ORDER.filter((n) => keys.includes(n)).concat(keys.filter((k) => !DESIGN_ORDER.includes(k)));
    for (const name of order) {
      groups = await page.evaluate(() => window.SCOPE_API.design());
      const g = groups.find((x) => x.name === name), want = String(design[name]);
      const opt = g.options.find((o) => o.value === want) || g.options.find((o) => o.label.toLowerCase() === want.toLowerCase());
      if (!opt) throw new ScopeError('invalid_value', `"${want}" is not an option of ${name} (${g.title}). Options: ${g.options.map((o) => `${o.value} (${o.label})`).join('; ')}.`, { id: name, options: g.options.map((o) => o.value) });
      if (opt.checked) { applied.push({ kind: 'design', id: name, value: opt.value, changed: false }); continue; }
      if (!g.visible) throw new ScopeError('hidden', `The Study-design group ${name} (${g.title}) is not shown for the current design, so it cannot be set. It appears only for designs that use it (for example, continuousMethod needs timing = continuous; prognosticEndpoint needs a prognostic output in an Assistive or Hybrid mode).`, { id: name });
      if (opt.disabled) throw new ScopeError('disabled_option', `The option ${name} = ${opt.value} (${opt.label}) is disabled for this design: ${opt.disabledReason || 'the page gives no reason'}`, { id: name, value: opt.value, disabledReason: opt.disabledReason });
      await this._clickRadio(page, name, opt.value, deadline);
      await this._settle(page, deadline, false, 1000);
      const now = await page.evaluate(([n]) => { const c = document.querySelector('input[type=radio][name="' + n + '"]:checked'); return c ? c.value : null; }, [name]);
      if (now !== opt.value) throw new ScopeError('not_applied', `The page did not keep ${name} = ${opt.value} (it shows ${now}); another choice of this design overrides it.`, { id: name, value: opt.value, shown: now });
      applied.push({ kind: 'design', id: name, value: opt.value, changed: true });
    }
  }

  async _clickRadio(page, name, value, deadline) {
    const sel = `input[type=radio][name=${JSON.stringify(name)}][value=${JSON.stringify(value)}]`;
    const lab = page.locator('label.radio-option', { has: page.locator(sel) }).first();
    const target = (await lab.count()) ? lab : page.locator('label', { has: page.locator(sel) }).first();
    await target.click({ timeout: Math.max(1000, Math.min(15000, left(deadline))) });
  }

  async _whereIs(page, id) {
    return page.evaluate(([id]) => {
      const radios = document.querySelectorAll('input[type=radio][name="' + CSS.escape(id) + '"]');
      if (radios.length) { const s = radios[0].closest('[id^="section-"]'); return { kind: 'radio', section: s ? s.id : null }; }
      const e = document.getElementById(id); if (!e) return null;
      const s = e.closest('[id^="section-"]'), g = e.closest('.input-group'), lab = g && g.querySelector('label');
      return { kind: e.type === 'checkbox' ? 'checkbox' : 'field', section: s ? s.id : null, name: lab ? lab.textContent.replace(/\?/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) : null };
    }, [id]);
  }

  async _unknown(page, id, inp, where) {
    const w = await this._whereIs(page, id);
    if (w && w.section === 'section-01') return new ScopeError('wrong_place', `${id} is a Study-design group: pass it in "design", not in "inputs".`, { id });
    if (w && w.section === 'section-06') return new ScopeError('wrong_place', `${id} belongs to the Limited-sample section: use scope_limited_sample (budget, available, sliders).`, { id });
    if (w) return new ScopeError('hidden', `${where} ${id}${w.name ? ` (${w.name})` : ''} exists but is not shown for the current Study design, so it does not apply to this calculation. Use scope_get_inputs to see the fields this design shows.`, { id });
    const cands = [...inp.fields, ...inp.checkboxes, ...inp.dials, ...inp.radios.map((r) => ({ id: r.name, name: r.title }))];
    const s = suggest(id, cands);
    return new ScopeError('unknown_id', `Unknown input id "${id}".${s.length ? ' Did you mean: ' + s.join(', ') + '?' : ''} Use scope_get_inputs to list the ids this design shows.`, { id, suggestions: s });
  }

  async _fill(page, selector, value, deadline) {
    const loc = page.locator(selector).first();
    const t = Math.max(1000, Math.min(15000, left(deadline)));
    await loc.scrollIntoViewIfNeeded({ timeout: t });
    await loc.fill(String(value), { timeout: t });
    await loc.press('Tab', { timeout: t });
  }

  async _applyInputs(page, inputs, applied, deadline) {
    const keys = Object.keys(inputs || {});
    if (!keys.length) return;
    const read = () => page.evaluate(() => window.SCOPE_API.inputs());
    let inp = await read();
    const kind = (k) => (inp.radios.some((r) => r.name === k) ? 'radio' : inp.checkboxes.some((c) => c.id === k) ? 'checkbox' : inp.fields.some((f) => f.id === k) ? 'field' : inp.dials.some((d) => d.id === k) ? 'dial' : null);
    const order = ['radio', 'checkbox', 'field', 'dial'];
    const groups = { radio: [], checkbox: [], field: [], dial: [], none: [] };
    for (const k of keys) groups[kind(k) || 'none'].push(k);
    const compIds = new Map();   // a composition cell id passed as an input (compPrev_0) is a composition change
    ((inp.composition && inp.composition.rows) || []).forEach((r) => r.cells.forEach((c) => { if (c.id) compIds.set(c.id, { index: r.index, field: c.field }); }));
    const compLater = [];
    for (const k of groups.none.slice()) {
      const c = compIds.get(k);
      if (c) { compLater.push({ index: c.index, values: { [c.field]: inputs[k] } }); groups.none.splice(groups.none.indexOf(k), 1); continue; }
      const w = await this._whereIs(page, k);
      if (w && w.section === 'section-03') { groups.dial.push(k); groups.none.splice(groups.none.indexOf(k), 1); }
    }
    if (groups.none.length) throw await this._unknown(page, groups.none[0], inp, 'The input');
    for (const g of order) {
      for (const id of groups[g]) {
        inp = await read();
        const value = inputs[id];
        if (g === 'radio') {
          const rg = inp.radios.find((r) => r.name === id);
          if (!rg) throw await this._unknown(page, id, inp, 'The option group');
          const opt = rg.options.find((o) => o.value === String(value)) || rg.options.find((o) => o.label.toLowerCase() === String(value).toLowerCase());
          if (!opt) throw new ScopeError('invalid_value', `"${value}" is not an option of ${id} (${rg.title}). Options: ${rg.options.map((o) => `${o.value} (${o.label})`).join('; ')}.`, { id, options: rg.options.map((o) => o.value) });
          if (opt.checked) { applied.push({ kind: 'radio', id, value: opt.value, changed: false }); continue; }
          if (opt.disabled) throw new ScopeError('disabled_option', `The option ${id} = ${opt.value} (${opt.label}) is disabled for this design: ${opt.disabledReason || 'the page gives no reason'}`, { id, value: opt.value, disabledReason: opt.disabledReason });
          await this._clickRadio(page, id, opt.value, deadline);
          await this._settle(page, deadline, false, 1000);
          applied.push({ kind: 'radio', id, value: opt.value, changed: true });
        } else if (g === 'checkbox') {
          const cb = inp.checkboxes.find((c) => c.id === id);
          if (!cb) throw await this._unknown(page, id, inp, 'The checkbox');
          const want = value === true || /^(true|1|yes|on)$/i.test(String(value));
          if (cb.disabled) throw new ScopeError('disabled_field', `The checkbox ${id} is disabled for this design.`, { id });
          if (cb.value === want) { applied.push({ kind: 'checkbox', id, value: want, changed: false }); continue; }
          await page.locator('#' + CSS_ESC(id)).first().click({ timeout: Math.max(1000, Math.min(15000, left(deadline))) });
          await this._settle(page, deadline, false, 1000);
          applied.push({ kind: 'checkbox', id, value: want, changed: true });
        } else if (g === 'field') {
          const f = inp.fields.find((x) => x.id === id);
          if (!f) throw await this._unknown(page, id, inp, 'The field');
          const v = checkFieldValue(f, value, 'The field');
          const same = f.type === 'number' && v !== '' && String(f.value) !== '' ? Number(f.value) === Number(v) : String(f.value) === v;
          if (!same) {
            if (f.type === 'select') await page.locator('#' + CSS_ESC(id)).first().selectOption(v, { timeout: Math.max(1000, Math.min(15000, left(deadline))) });
            else await this._fill(page, '#' + CSS_ESC(id), v, deadline);
            await this._settle(page, deadline, false, 1000);
          }
          const shown = await page.evaluate(([i]) => { const e = document.getElementById(i); return e ? e.value : null; }, [id]);
          applied.push({ kind: 'field', id, value: v, shown, changed: !same });
        } else {
          await this._applyDials(page, { [id]: value }, applied, deadline);
        }
      }
    }
    if (compLater.length) await this._applyComposition(page, compLater, applied, deadline);
  }

  async _applyComposition(page, rows, applied, deadline) {
    if (!rows || !rows.length) return;
    for (const r of rows) {
      const inp = await page.evaluate(() => window.SCOPE_API.inputs());
      const comp = inp.composition || { rowCount: 0, rows: [] };
      const idx = Number(r.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= comp.rowCount) throw new ScopeError('out_of_range', `Composition row ${r.index} does not exist: this design shows ${comp.rowCount} row(s), indexed from 0. The number of rows follows the count field of the design (for example N, the number of classes).`, { index: r.index, rowCount: comp.rowCount });
      for (const [rawField, value] of Object.entries(r.values || {})) {
        const field = rawField.replace(new RegExp('_' + idx + '$'), '');
        const cur = (await page.evaluate(() => window.SCOPE_API.inputs())).composition.rows[idx];
        const cell = cur.cells.find((c) => c.field === field || c.id === rawField);
        if (!cell) throw new ScopeError('unknown_id', `Composition row ${idx} has no shown cell "${rawField}". Its cells: ${cur.cells.map((c) => c.field + (c.name ? ` (${c.name})` : '')).join(', ')}.`, { index: idx, field: rawField, cells: cur.cells.map((c) => c.field) });
        const v = checkFieldValue(cell, value, `Composition row ${idx} cell`);
        const loc = cell.id ? '#' + CSS_ESC(cell.id) : null;
        const t = Math.max(1000, Math.min(15000, left(deadline)));
        if (loc) {
          if (cell.type === 'select') await page.locator(loc).first().selectOption(v, { timeout: t }); else await this._fill(page, loc, v, deadline);
        } else {
          const l = page.locator('#compositionRows .composition-row').nth(idx).locator(`input[data-field=${JSON.stringify(cell.field)}], select[data-field=${JSON.stringify(cell.field)}]`).first();
          await l.scrollIntoViewIfNeeded({ timeout: t });
          if (cell.type === 'select') await l.selectOption(v, { timeout: t }); else { await l.fill(v, { timeout: t }); await l.press('Tab', { timeout: t }); }
        }
        await this._settle(page, deadline, false, 1000);
        applied.push({ kind: 'composition', index: idx, field: cell.field, value: v, changed: String(cell.value) !== v });
      }
    }
  }

  async _applyDials(page, dials, applied, deadline) {
    const keys = Object.keys(dials || {});
    if (!keys.length) return;
    const expanded = await page.evaluate(() => { const b = document.getElementById('ciConfigSectionToggle'); return !b || b.getAttribute('aria-expanded') === 'true'; });
    if (!expanded) { await page.locator('#ciConfigSectionToggle').click({ timeout: Math.max(1000, Math.min(10000, left(deadline))) }); await sleep(150); }
    for (const id of keys) {
      const inp = await page.evaluate(() => window.SCOPE_API.inputs());
      let d = inp.dials.find((x) => x.id === id);   // #667: re-read after the page frees a locked dial
      if (!d) {
        const w = await this._whereIs(page, id);
        if (w && w.section === 'section-03') throw new ScopeError('hidden', `The interval dial ${id} is not read by this design, so it is not shown.`, { id });
        throw await this._unknown(page, id, inp, 'The dial');
      }
      if (d.disabled) {   // #667: locked while an interval is computing (the page's rule), not disabled by the design: wait as a person would
        const lk = await this._dialUnlock(page, id, deadline);
        if (lk.locked) throw new ScopeError('busy', `The calculator is still computing a planning interval and keeps the Monte-Carlo dial ${id} locked until it finishes (the page shows "The value can be edited once calculations are finished."). Call again with the same arguments in a few seconds.`, { id, reason: 'locked-while-computing', retryAfterSeconds: 10 });
        if (lk.waited) { const inp2 = await page.evaluate(() => window.SCOPE_API.inputs()); d = inp2.dials.find((x) => x.id === id) || d; }
      }
      const v = checkFieldValue(d, dials[id], 'The dial');
      if (d.type === 'select') await page.locator('#' + CSS_ESC(id)).first().selectOption(v, { timeout: Math.max(1000, Math.min(15000, left(deadline))) });
      else await this._fill(page, '#' + CSS_ESC(id), v, deadline);
      await this._settle(page, deadline, false, 1000);
      applied.push({ kind: 'dial', id, value: v, changed: String(d.value) !== v });
    }
  }

  // #667: a dial the page locks while it computes an interval (its own rule, _v9296_updateMcFieldsEnabled: a Monte-Carlo job on the shared
  // worker, a main-thread refinement or the Hybrid worker; the stepper then carries the tip "The value can be edited once calculations are
  // finished."). Not locked: { locked: false }. Locked: wait for the page to free it (polled every 200 ms) up to the call budget less 5 s.
  async _dialUnlock(page, id, deadline) {
    const lockedNow = () => page.evaluate(([id]) => {
      const el = document.getElementById(id); if (!el || !el.disabled) return false;
      const st = el.closest ? el.closest('.num-stepper') : null, tip = st ? (st.getAttribute('data-tip') || '') : '';
      return /calculations are finished/i.test(tip) || !!((window._v9204_workerJobs && window._v9204_workerJobs.size > 0) || window._v9296_mcRunning > 0
        || (typeof window._v9303_hybWorkerBusy === 'function' && window._v9303_hybWorkerBusy()));
    }, [id]);
    if (!(await lockedNow())) return { locked: false, waited: false };
    const t = left(deadline) - 5000;
    if (t > 250) {
      try { await page.waitForFunction(([id]) => { const el = document.getElementById(id); return !!el && !el.disabled; }, [id], { timeout: t, polling: 200 }); return { locked: false, waited: true }; }
      catch { /* still locked */ }
    }
    return { locked: await lockedNow(), waited: true };
  }

  // #667: switches Live CI on with the page's own toggle (in its menu; the page then computes the planning interval of the design it shows)
  async _liveCiOn(page, deadline) {
    const on = () => page.evaluate(() => { const b = document.getElementById('liveCiToggle'); return !b || b.getAttribute('aria-pressed') === 'true'; });
    if (await on()) return;
    await page.locator('#liveCiToggle').dispatchEvent('click', {}, { timeout: Math.max(1000, Math.min(10000, left(deadline))) });
    if (!(await on())) throw new ScopeError('not_applied', 'The page did not switch its live interval calculation on.', {});
  }

  async _applyLimited(page, req, applied, deadline) {
    const hasBudget = req.budget !== undefined && req.budget !== null;
    const av = req.available, sl = req.sliders;
    const hasAv = av && (Array.isArray(av) ? av.length : Object.keys(av).length), hasSl = sl && Object.keys(sl).length;
    if (!hasBudget && !hasAv && !hasSl) return;
    const lim = () => page.evaluate(() => window.SCOPE_API.limitedSample());
    let ls = await lim();
    if (!ls || !ls.visible) throw new ScopeError('hidden', 'This design has no Limited-sample section (section 06), so a budget or Available counts do not apply.', {});
    const count = (v, what) => {
      if (v === '' || v === null) return '';
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) throw new ScopeError('invalid_value', `${what} must be a whole number of cases, 0 or more (got "${v}").`, { value: v });
      return String(n);
    };
    if (hasBudget) {
      const v = count(req.budget, 'The available sample budget');
      if (!ls.budget) throw new ScopeError('hidden', 'This design shows no Available sample budget field.', {});
      await this._fill(page, '#shortageBudgetInput', v, deadline);
      await this._settle(page, deadline, false, 1000);
      applied.push({ kind: 'budget', id: 'shortageBudgetInput', value: v });
      ls = await lim();
    }
    if (hasAv) {
      const pairs = Array.isArray(av) ? av.map((v, i) => [`shortageAvail_${i}`, v]).filter(([, v]) => v !== undefined && v !== null) : Object.entries(av).map(([k, v]) => [/^\d+$/.test(k) ? `shortageAvail_${k}` : k, v]);
      for (const [id, val] of pairs) {
        ls = await lim();
        const row = ls.rows.find((r) => r.id === id);
        if (!row) throw new ScopeError('unknown_id', `There is no Available field ${id}; this design shows ${ls.rows.length} row(s): ${ls.rows.map((r) => r.id).join(', ')}.`, { id, rows: ls.rows.map((r) => r.id) });
        const v = count(val, `The Available count ${id}`);
        await this._fill(page, '#' + CSS_ESC(id), v, deadline);
        await this._settle(page, deadline, false, 1000);
        applied.push({ kind: 'available', id, value: v });
      }
    }
    if (hasSl) {
      for (const [id, val] of Object.entries(sl)) {
        ls = await lim();
        const s = ls.sliders.find((x) => x.id === id);
        if (!s) throw new ScopeError('unknown_id', ls.sliders.length ? `There is no trade-off slider ${id}; this design shows: ${ls.sliders.map((x) => x.id).join(', ')}.` : 'This design shows no trade-off slider now: a slider appears when an Available count falls short of its requirement (set a budget or Available counts first).', { id, sliders: ls.sliders.map((x) => x.id) });
        const v = Number(val);
        if (!Number.isFinite(v)) throw new ScopeError('invalid_value', `The slider ${id} takes a number (got "${val}").`, { id });
        if ((s.min != null && v < s.min) || (s.max != null && v > s.max)) throw new ScopeError('out_of_range', `${v} is outside the slider ${id} range ${s.min} to ${s.max}.`, { id, min: s.min, max: s.max });
        let snapped = v;
        if (s.step) snapped = s.min + Math.round((v - s.min) / s.step) * s.step;
        const str = snapped.toFixed(Math.max(decimals(s.step || 0), decimals(s.min || 0)));
        const loc = page.locator('#' + CSS_ESC(id)).first();
        await loc.scrollIntoViewIfNeeded({ timeout: Math.max(1000, Math.min(10000, left(deadline))) });
        try { await loc.fill(str, { timeout: Math.max(1000, Math.min(10000, left(deadline))) }); }
        catch {   // a range input the browser normalizes differently: set it the way a drag ends (input, then change)
          await loc.evaluate((e, x) => { e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, str);
        }
        await this._settle(page, deadline, false, 1000);
        applied.push({ kind: 'slider', id, value: Number(str) });
      }
    }
  }

  async _upload(page, up, deadline) {
    const name = up.fileName || 'scope-plan.json';
    const t = Math.max(1000, Math.min(15000, left(deadline)));
    const n0 = await page.evaluate(() => window.__scopeMcp.toasts.length);
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: t }), page.locator('#uploadValueSetBtn').first().click({ timeout: t })]);
    await fc.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(up.text, 'utf8') });
    const waitOutcome = async (from) => {
      const h = await page.waitForFunction(([from, fname]) => {
        const ts = window.__scopeMcp.toasts.slice(from);
        const ok = ts.find((x) => x.text === fname + ' loaded.');
        if (ok) return 'loaded';
        if (ts.find((x) => /invalid format|failed to load|not recognized|does not plan|was not applied/i.test(x.text))) return 'rejected';
        const box = document.getElementById('valueSetNotice');
        if (box && !box.hidden && (box.dataset.kind === 'error' || box.querySelector('.vsn-actions'))) return box.querySelector('.vsn-actions') ? 'review' : 'error';
        return false;
      }, [from, name], { timeout: Math.max(1000, Math.min(20000, left(deadline))), polling: 100 }).catch(() => null);
      return h ? h.jsonValue() : 'timeout';
    };
    let outcome = await waitOutcome(n0);
    let notices = await page.evaluate(pageNotices);
    const toasts = async () => (await page.evaluate((n) => window.__scopeMcp.toasts.slice(n), n0)).map((x) => x.text);
    if (outcome === 'review') {
      const review = notices.find((n) => n.actions && n.actions.length) || notices[0];
      if (!up.acceptReview) return { committed: false, outcome: 'review', review, notices, toasts: await toasts() };
      const label = (review.actions || []).find((a) => /listed adjustments/i.test(a)) || (review.actions || []).find((a) => /import as modified/i.test(a)) || (review.actions || []).find((a) => !/cancel/i.test(a));
      if (!label) return { committed: false, outcome: 'review', review, notices, toasts: await toasts() };
      const n1 = await page.evaluate(() => window.__scopeMcp.toasts.length);
      await page.locator('#valueSetNotice .vsn-actions button', { hasText: label }).first().click({ timeout: t });
      outcome = await waitOutcome(n1);
      notices = await page.evaluate(pageNotices);
      if (outcome === 'loaded') { await this._settle(page, deadline, false, 1000); return { committed: true, outcome: 'loaded-after-review', acceptedAction: label, review, notices, toasts: await toasts() }; }
    }
    if (outcome !== 'loaded') return { committed: false, outcome, notices, toasts: await toasts() };
    await this._settle(page, deadline, false, 1000);
    notices = await page.evaluate(pageNotices);
    return { committed: true, outcome: 'loaded', notices, toasts: await toasts() };
  }

  // ---- reading ----------------------------------------------------------------------------------------------------------------

  async _read(page, want = {}, deadline, { applied, s, settle, skipShare = false }) {
    const grab = () => page.evaluate((w) => {
      const A = window.SCOPE_API, o = { info: A.info(), design: A.design(), results: A.results(), justification: A.justification() };
      if (w.inputs) o.inputs = A.inputs();
      if (w.limitedSample) {
        o.limitedSample = A.limitedSample();
        if (o.limitedSample) { const bl = document.querySelector('#section-06 .shortage-bottom-line'); o.limitedSample.bottomLine = bl ? bl.textContent.replace(/\s+/g, ' ').trim() : null; }
      }
      return o;
    }, want);
    let snap = await grab();
    if (want.limitedSample || want.stabilize !== false) {   // a §06 card or a formula can repaint just after the Total settles
      const sig = (x) => JSON.stringify([x.results.cards, x.results.formulas, x.limitedSample && [x.limitedSample.rows, x.limitedSample.sliders, x.limitedSample.cards, x.limitedSample.bottomLine]]);
      const until = Date.now() + Math.min(3000, Math.max(0, left(deadline) - 3000));
      for (;;) { await sleep(300); const n = await grab(); if (sig(n) === sig(snap) || Date.now() > until) { snap = n; break; } snap = n; }
    }
    snap.notices = await page.evaluate(pageNotices);
    snap.toasts = (await page.evaluate(() => window.__scopeMcp.toasts.map((t) => t.text))).slice(-12);
    snap.applied = applied || [];
    snap.settle = settle;
    snap.pageErrors = s.pageErrors.slice();
    snap.shareApply = s.shareApply;
    if (s.upload) snap.upload = s.upload;
    if (want.download) {
      const t = Math.max(2000, Math.min(30000, left(deadline)));
      await page.waitForFunction(() => { const b = document.getElementById('downloadValueSetBtn'); return !!b && !b.disabled; }, null, { timeout: t, polling: 100 });
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: t }), page.locator('#downloadValueSetBtn').first().click({ timeout: t })]);
      const chunks = []; const rs = await dl.createReadStream();
      for await (const c of rs) chunks.push(c);
      snap.download = { fileName: dl.suggestedFilename(), text: Buffer.concat(chunks).toString('utf8') };
    }
    if (!skipShare) {
      const sl = await this._race(page.evaluate((b) => window.SCOPE_API.shareLink(b), this.cfg.publicBaseUrl), Math.max(3000, Math.min(15000, left(deadline) + 5000)), 'the share link');
      snap.share = sl;
    }
    return snap;
  }
}

function CSS_ESC(id) { return String(id).replace(/([^A-Za-z0-9_-])/g, '\\$1'); }

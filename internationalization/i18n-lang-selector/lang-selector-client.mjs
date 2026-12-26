// The browser code of the language selector and the language suggester (patch-lang-selector.mjs writes it into the calculator and the
// manual). Each function below is copied into the page as its source text (Function.prototype.toString) and called there with the page's
// kind, so it must use nothing of this module: only the page's globals. No English text is written by this code except the one message
// the calculator had before (its translation memory entry is kept); every other word is in the page's markup or in the per-build tables.

/**
 * Part 1, the first script of <head> (right after <meta charset>; id "scope-lang-probe").
 * (1) A page framed by the selector of another page of the same tree, with #scope-lang-probe=<nonce>, answers by postMessage with its
 *     kind and language and stops loading at once, so nothing else of it runs: no tour, no storage, no analytics, no calculation.
 * (2) On any other load it reads this tab's cached result for the tree (sessionStorage) and sets data-scope-langs on <html> before the
 *     first paint: "on" shows the selector at once; "pending" (the calculator served over http) keeps the selector's place without
 *     showing it, so its arrival moves nothing; no attribute hides it.
 */
export function headClient(KIND, MULTI) {
  var d = document.documentElement, m = /^#scope-lang-probe=([A-Za-z0-9]{8,40})$/.exec(location.hash || '');
  if (m && window.parent !== window) {
    try { window.parent.postMessage({ scopeLangProbe: m[1], kind: KIND, lang: d.getAttribute('lang') || '' }, '*'); } catch (e) { /* no parent to answer */ }
    try { window.stop(); } catch (e) { /* already stopped */ }
    return;
  }
  if (!MULTI || /[?&]embed=mcp(&|$)/.test(location.search)) return;   // MULTI: the page was built with other languages (the builders set it)
  var st = /^https?:$/.test(location.protocol) && KIND === 'calculator' ? 'pending' : '';
  try {
    var en = /^en(-|$)/i.test(d.getAttribute('lang') || 'en');
    var root = new URL((en ? './' : '../') + (KIND === 'manual' ? '../' : ''), location.href).href;
    var c = JSON.parse(sessionStorage.getItem('scope-langs:1:' + KIND + ':' + root) || 'null');
    if (c && Array.isArray(c.list) && Date.now() - c.t < 1800000) st = c.list.length > 1 ? 'on' : '';
  } catch (e) { /* no storage: decided after load */ }
  if (st) d.setAttribute('data-scope-langs', st);
}

/**
 * Part 2, the last script of <body>: finds the languages this page can reach, once, without blocking the page, and then shows the
 * selector (complete) and, when the browser prefers one of them, the suggester.
 *   cached     this tab's earlier result for the same tree and kind (30 minutes): shown at once
 *   http(s)    the tree's languages.json (beside the English index.html), read only after the page's own release-notes probe found
 *              scope-release-notes.json at the same root, so a page copied alone to another server makes no request for it
 *   file://    each candidate page, loaded in a hidden sandboxed frame with the probe marker, answers by postMessage (part 1); a language
 *              page asks the English page first and stops when it is not there; no probe at all when this file's name is not one the
 *              tree uses (a copy saved under its title is a lone page)
 * The result is cached for the tab, and the selector is revealed once, with every reachable language, or never.
 */
export function bodyClient(KIND, makeUi) {
  var d = document.documentElement, W = window;
  var TABLE = (typeof SCOPE_LANGS !== 'undefined' && SCOPE_LANGS) || [];
  var OFFERS = (typeof SCOPE_LANG_OFFERS_NOTRANSLATE !== 'undefined' && SCOPE_LANG_OFFERS_NOTRANSLATE) || {};
  // ---- the public API for other scripts (the guided tour's language menu): window.ScopeLanguages, version 1 ----
  //   ready([cb]) -> Promise of list(); cb(list) too. Resolves once, when this page knows its reachable languages (at once from the tab's
  //                  cache), with the same result the top-line menu shows: no second probe.
  //   list()      -> [{ code, name, lang, dir, current, href }]: the reachable languages, this page's own among them (current: true);
  //                  [] before ready and where the page offers none (the assistant view, an unknown page language)
  //   go(code, { keep: [], silent: false }) -> Promise of { ok: true } (navigating) or { ok: false, reason, message }: reason 'not-reachable'
  //                  (not a reachable language), 'is-current' (this page's), or, on the calculator, 'plan-not-carried', 'plan-too-long',
  //                  'plan-timeout' or 'no-share-link' with the page's own message (in its language). Every parameter of this address and
  //                  its #hash are kept (tour above all), except input (the current plan replaces it, as a share link) and preset (its
  //                  values are in the plan) unless keep lists it. silent: the calculator does not open its panel to show the message
  //                  (the caller shows it). The calculator carries the plan; the manual has none.
  var pub = { list: [], done: false, waits: [], go: null };
  function view(l) { return { code: l.code, name: l.name, lang: l.lang || l.code, dir: l.dir === 'rtl' ? 'rtl' : 'ltr', current: l.code === (cur && cur.code), href: hrefOf(l.code) }; }
  function publish(list) {
    if (pub.done) return; pub.done = true; pub.list = (list || []).map(view);
    var w = pub.waits; pub.waits = []; w.forEach(function (f) { try { f(); } catch (e) { /* a caller's error stays its own */ } });
  }
  W.ScopeLanguages = {
    version: 1,
    list: function () { return pub.list.map(function (x) { return { code: x.code, name: x.name, lang: x.lang, dir: x.dir, current: x.current, href: x.href }; }); },
    ready: function (cb) {
      var self = this, run = function () { var l = self.list(); if (typeof cb === 'function') cb(l); return l; };
      if (typeof Promise !== 'function') { if (pub.done) run(); else pub.waits.push(run); return null; }
      return new Promise(function (resolve) { var f = function () { resolve(run()); }; if (pub.done) f(); else pub.waits.push(f); });
    },
    go: function (code, opts) {
      var keep = (opts && Array.isArray(opts.keep)) ? opts.keep.map(String) : [], silent = !!(opts && opts.silent);
      var l = null; pub.list.forEach(function (x) { if (x.code === code) l = x; });
      var no = function (why) { var x = { ok: false, reason: why, message: '' }; return typeof Promise === 'function' ? Promise.resolve(x) : x; };
      if (!l || !pub.go) return no('not-reachable');
      if (l.current) return no('is-current');
      return pub.go(l, keep, silent);
    }
  };
  var cur = null;
  function keptHref(u, keep) {   // u plus every parameter of this address but input and preset (unless kept), and this address's #hash
    var dst = new URL(u, location.href);
    new URLSearchParams(location.search).forEach(function (v, k) { if (k === 'input' || (k === 'preset' && keep.indexOf('preset') < 0) || dst.searchParams.has(k)) return; dst.searchParams.append(k, v); });
    return dst.href.replace(/#.*$/, '') + location.hash;
  }
  if (/[?&]embed=mcp(&|$)/.test(location.search)) { d.removeAttribute('data-scope-langs'); publish([]); return; }
  var CODE = /^[a-z]{2,3}$/, hl = (d.getAttribute('lang') || 'en').toLowerCase(), isEn = /^en(-|$)/.test(hl);
  var byCode = {};
  TABLE.forEach(function (l) { if (l && CODE.test(l.code)) { byCode[l.code] = l; if (!cur && (hl === l.code || hl.indexOf(l.code + '-') === 0 || hl === String(l.lang || '').toLowerCase())) cur = l; } });
  var EN = byCode.en || { code: 'en', name: 'en'.toUpperCase(), lang: 'en', hreflang: 'en', dir: 'ltr' };   // the builders always list English
  if (!cur && isEn) cur = EN;
  if (!cur) { d.removeAttribute('data-scope-langs'); publish([]); return; }
  var FILE = location.protocol === 'file:', HTTP = /^https?:$/.test(location.protocol);
  var ROOT = new URL((isEn ? './' : '../') + (KIND === 'manual' ? '../' : ''), location.href).href;
  var KEY = 'scope-langs:1:' + KIND + ':' + ROOT, TTL = 1800000;
  var state = W._scopeLangState = { kind: KIND, root: ROOT, source: null, started: null, ended: null, probes: 0, codes: null, revealedAt: null };
  function rel(code) { return (code === 'en' ? '' : code + '/') + (KIND === 'manual' ? 'manual/' : ''); }
  function hrefOf(code) { return ROOT + rel(code) + (FILE ? 'index.html' : ''); }
  function entry(x) {
    if (!x || !CODE.test(String(x.code))) return null;
    var t = byCode[x.code] || {}, nm = t.name || x.name;
    if (typeof nm !== 'string' || !nm.trim()) return null;
    return { code: x.code, name: nm.trim().slice(0, 60), lang: String(t.lang || x.htmlLang || x.lang || x.code), hreflang: String(t.hreflang || x.hreflang || x.code), dir: (t.dir || x.dir) === 'rtl' ? 'rtl' : 'ltr', latin: String(t.latin || x.latin || '').toLowerCase() };
  }
  function readCache() {
    try { var c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && Array.isArray(c.list) && Date.now() - c.t < TTL) return c.list.map(entry).filter(Boolean); } catch (e) { /* none */ }
    return null;
  }
  function writeCache(list) { try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), list: list })); } catch (e) { /* not kept */ } }
  var shown = false, ui = null;
  function hide() { if (!shown) d.removeAttribute('data-scope-langs'); publish(cur ? [cur] : []); }   // the API answers too: this page alone
  // scope-fix:lang-order (#790): every selector lists the languages by their own names in the alphabetical order of each name's Latin
  // transliteration (the key "latin" of the page's language table, else of the manifest; else the code), English not first, the same
  // order on every page and in every selector; the current page keeps its mark
  function ordered(list) { return list.slice().sort(function (a, b) { var x = String(a.latin || a.code), y = String(b.latin || b.code); return x < y ? -1 : x > y ? 1 : 0; }); }
  function finish(list, keep) {
    list = ordered(list);
    state.ended = Date.now(); state.codes = list.map(function (l) { return l.code; });
    if (keep) writeCache(list);
    publish(list);
    var has = false; list.forEach(function (l) { if (l.code === cur.code) has = true; });
    if (list.length > 1 && has && !shown) { shown = true; ui.fill(list); d.setAttribute('data-scope-langs', 'on'); state.revealedAt = Date.now(); offer(list); }
    else hide();
  }

  // ---- reachability over http(s): the tree's manifest ----
  function gate(go, no) {
    if (KIND === 'calculator') {
      var w = W.__scopeRelNotes;
      if (w) { if (w.ok) go(); else no(); return; }
      var t = setTimeout(go, 12000);   // the release-notes probe did not report: ask anyway
      W.addEventListener('scope-release-notes-probed', function () { clearTimeout(t); var x = W.__scopeRelNotes; if (x && x.ok) go(); else no(); }, { once: true });
    } else {
      var p = W._scopeRelNotesProbe;
      if (p && typeof p.then === 'function') p.then(function (ok) { if (ok) go(); else no(); }, go); else go();
    }
  }
  function viaManifest() {
    // on the page's own site (the origin of its canonical address: the site and its previews) the manifest is part of every deployment
    // with languages, so it is read at once; anywhere else only once the release notes answered at the same root
    var official = false;
    try { var cl = document.querySelector('link[rel="canonical"]'); official = !!cl && new URL(cl.href).origin === location.origin; } catch (e) { official = false; }
    (official ? function (go) { go(); } : gate)(function () {
      state.source = 'manifest'; state.started = Date.now();
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
      fetch(ROOT + 'languages.json', { cache: 'no-cache', credentials: 'same-origin', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { if (r.status === 404 || r.status === 410) return { schema: 1, languages: [] }; if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (m) {
          clearTimeout(tm);
          var list = [EN], seen = { en: true };
          if (m && m.schema === 1 && Array.isArray(m.languages)) {
            m.languages.forEach(function (x) { if (!x || (KIND === 'manual' && x.manual !== true)) return; var e = entry(x); if (e && !seen[e.code]) { seen[e.code] = true; list.push(e); } });
          }
          if (!seen[cur.code]) list.push(cur);
          finish(list, true);
        }, function () { clearTimeout(tm); hide(); });   // no answer: nothing kept, the next page asks again
    }, hide);
  }

  // ---- reachability on file://: each candidate page answers in a hidden sandboxed frame ----
  function viaFrames() {
    var name = '';
    try { name = decodeURIComponent(location.pathname.split('/').pop() || ''); } catch (e) { name = ''; }
    var treeName = name === 'index.html' || (KIND === 'calculator' && /^pathology-ai-sample-size-calculator(\.[a-z]{2,3})?\.html$/.test(name));
    var others = TABLE.filter(function (l) { return l && CODE.test(l.code) && l.code !== cur.code; });
    if (!treeName || !others.length) { finish([cur], true); return; }
    state.source = 'frames'; state.started = Date.now();
    var nonce = (Math.random().toString(36) + Math.random().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 16);
    var found = {}, live = [], ended = false, clock = 0, wall0 = Date.now();
    // the waits are counted on a clock that runs only while this page's main thread is free (250 ms ticks that arrive on time), so a long
    // calculation of the page never makes a present page time out; 60 s of wall time end the search in any case
    (function tick(prev) {
      setTimeout(function () {
        if (ended) return;
        var now = Date.now(); if (now - prev < 400) clock += 250;
        live.slice().forEach(function (p) { if (clock - p.at >= 3000 || (p.loadAt != null && clock - p.loadAt >= 500)) settle(p); });   // a missing file never loads in WebKit and Firefox; a page that loads without answering is not one of the tree's
        if (clock >= 15000 || now - wall0 > 60000) end(); else tick(now);
      }, 250);
    })(Date.now());
    function matches(l, lang) { lang = String(lang || '').toLowerCase(); return lang === l.code || lang.indexOf(l.code + '-') === 0 || lang === String(l.lang || '').toLowerCase(); }
    function onMsg(e) {
      var x = e.data; if (!x || x.scopeLangProbe !== nonce || x.kind !== KIND) return;
      for (var i = 0; i < live.length; i++) if (live[i].f.contentWindow === e.source) { if (matches(live[i].l, x.lang)) found[live[i].l.code] = true; settle(live[i]); return; }
    }
    W.addEventListener('message', onMsg);
    function settle(p) {
      if (p.done) return; p.done = true;
      if (p.f.parentNode) p.f.parentNode.removeChild(p.f);
      var i = live.indexOf(p); if (i >= 0) live.splice(i, 1);
      p.cb();
    }
    function probe(l, cb) {
      var f = document.createElement('iframe'), p = { l: l, f: f, cb: cb, done: false, at: clock, loadAt: null };
      f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('tabindex', '-1');
      f.style.cssText = 'position:absolute;left:-10000px;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;';
      f.addEventListener('load', function () { if (p.loadAt == null) p.loadAt = clock; });
      live.push(p); state.probes++;
      f.src = hrefOf(l.code) + '#scope-lang-probe=' + nonce;
      document.body.appendChild(f);
    }
    function run(list, done) {
      var i = 0, active = 0;
      (function next() {
        if (ended) return;
        if (i >= list.length && !active) { done(); return; }
        while (active < 4 && i < list.length) { active++; probe(list[i++], function () { active--; next(); }); }
      })();
    }
    function end() {
      if (ended) return; ended = true; W.removeEventListener('message', onMsg);
      live.slice().forEach(function (p) { p.cb = function () {}; settle(p); });
      finish(TABLE.filter(function (l) { return l && (l.code === cur.code || found[l.code]); }).map(entry).filter(Boolean), true);
    }
    var first = cur.code !== 'en' && byCode.en ? [byCode.en] : [];   // a language page asks the English page first: every tree has it
    if (first.length) run(first, function () { if (!found.en) { end(); return; } run(others.filter(function (l) { return l.code !== 'en'; }), end); });
    else run(others, end);
  }

  // ---- "No, thanks": for the browser session; for 18 months where the reader has consented to analytics ----
  // The consent is read only from the analytics script's contract: <html data-scope-analytics-consent="granted|denied|unset">, set in
  // <head> from its own storage, and the event scope-consent-change (detail { analytics: true|false }) on document. No attribute (a build
  // without analytics, a saved copy, offline) means the session only. A later consent in the same session lengthens a "No, thanks" said
  // before it; a withdrawn consent removes the long-lived one (the session's stays).
  var NO = 'scope-lang-offer-no';
  function consented() { return d.getAttribute('data-scope-analytics-consent') === 'granted'; }
  function keepLong() { try { var t = new Date(); t.setMonth(t.getMonth() + 18); localStorage.setItem(NO, JSON.stringify({ v: 1, until: t.getTime() })); } catch (e) { /* the session only */ } }
  function saidNo() {
    try { if (sessionStorage.getItem(NO) === '1') return true; } catch (e) { /* none */ }
    try { var v = JSON.parse(localStorage.getItem(NO) || 'null'); if (v && v.until > Date.now()) return true; if (v) localStorage.removeItem(NO); } catch (e) { /* none */ }
    return false;
  }
  function rememberNo() { try { sessionStorage.setItem(NO, '1'); } catch (e) { /* this page only */ } if (consented()) keepLong(); }
  document.addEventListener('scope-consent-change', function (e) {
    var a = e && e.detail ? e.detail.analytics : null, said = false;
    try { said = sessionStorage.getItem(NO) === '1'; } catch (x) { said = false; }
    if (a === true && said) keepLong();
    else if (a === false) { try { localStorage.removeItem(NO); } catch (x) { /* none kept */ } }
  });

  // ---- the suggester: one line in the browser's language, when the page is in another one; never a redirect ----
  function offer(list) {
    try {
      if (navigator.webdriver) return;
      if (/(^|[?&])tour(=|&|$)/.test(location.search) || /^#?tour$/.test(location.hash)) return;   // the guided tour is opening
      if (saidNo()) return;   // "No, thanks"
      if (sessionStorage.getItem('scope-lang-offer-seen') === '1') return;   // already shown in this session (it closed by itself or was set aside)
    } catch (e) { return; }
    var prefs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''], want = null;
    for (var i = 0; i < prefs.length && !want; i++) {
      var p = String(prefs[i]).toLowerCase(), primary = p.split('-')[0];
      if (primary === 'nb' || primary === 'nn') primary = 'no';
      if (primary === 'zh' && /-hans\b/.test(p)) primary = 'zh';   // Simplified characters (zh-Hans, zh-Hans-HK): the Simplified page
      else if (primary === 'zh' && /-(hk|mo|hant|tw)\b/.test(p)) primary = 'yue';   // Traditional characters (Hong Kong, Macau, Taiwan): offered the Hong Kong page (hreflang zh-Hant), never a redirect
      list.forEach(function (l) { if (!want && l.code === primary) want = l; });   // the first preferred language that has a version (this page's own: nothing to suggest)
    }
    if (!want || want.code === cur.code) return;
    var o = OFFERS[want.code], box = document.getElementById('langOffer'), btn = document.getElementById('langBtn');
    if (!o || !o.offer || !o.go || !o.no || !box || !btn) return;
    box.textContent = '';
    box.setAttribute('lang', want.lang || want.code); box.setAttribute('dir', want.dir === 'rtl' || o.dir === 'rtl' ? 'rtl' : 'ltr');
    var t = document.createElement('span'); t.className = 'lang-offer-text'; t.textContent = o.offer;
    var acts = document.createElement('span'); acts.className = 'lang-offer-acts';
    var g = document.createElement('button'); g.type = 'button'; g.className = 'lang-offer-go'; g.textContent = o.go;
    var n = document.createElement('button'); n.type = 'button'; n.className = 'lang-offer-no'; n.textContent = o.no;
    g.addEventListener('click', function () { ui.go(want); });
    n.addEventListener('click', function () { close('no'); rememberNo(); btn.focus(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close('escape'); btn.focus(); } });
    acts.appendChild(g); acts.appendChild(n); box.appendChild(t); box.appendChild(acts);
    // it closes by itself 2 s after it appears (counted only while the page is visible), paused while the pointer is over it or focus is
    // inside it, and counted again from 2 s when they leave; any close but "No, thanks" (which keeps its own memory) counts as seen, so the
    // session shows it once; it fades out only where the stylesheet gives it a transition (none under prefers-reduced-motion)
    var tourWatch = null, timer = 0, hover = false, focusIn = false, closed = false, everVisible = !document.hidden;
    var MS = typeof W.__SCOPE_LANG_OFFER_MS === 'number' ? W.__SCOPE_LANG_OFFER_MS : 2000;   // a test may hold it longer
    var status = document.getElementById('langOfferStatus');
    function seen() { try { sessionStorage.setItem('scope-lang-offer-seen', '1'); } catch (e) { /* this page only */ } }
    function onHide() { if (everVisible) seen(); }
    function arm() {
      clearTimeout(timer);
      if (!document.hidden) everVisible = true;
      if (closed || hover || focusIn || document.hidden) return;
      timer = setTimeout(function () { close('auto'); }, MS);
    }
    function close(how) {
      if (closed) return; closed = true; clearTimeout(timer);
      W.removeEventListener('resize', place); document.removeEventListener('visibilitychange', arm); W.removeEventListener('pagehide', onHide);
      if (tourWatch) { tourWatch.disconnect(); tourWatch = null; }
      if (how !== 'no') seen();
      if (status) status.textContent = '';
      state.offerClosed = how; state.offerClosedAt = Date.now();
      // a fade only where the page's style gives the bubble one (none under prefers-reduced-motion: the stylesheet decides)
      var fade = 0; try { fade = parseFloat(getComputedStyle(box).transitionDuration) || 0; } catch (e) { fade = 0; }
      if (how === 'auto' && fade > 0) { box.classList.add('lang-offer-out'); setTimeout(function () { box.hidden = true; box.classList.remove('lang-offer-out'); }, 320); }
      else box.hidden = true;
    }
    box.addEventListener('pointerenter', function () { hover = true; clearTimeout(timer); });
    box.addEventListener('pointerleave', function () { hover = false; arm(); });
    box.addEventListener('focusin', function () { focusIn = true; clearTimeout(timer); });
    box.addEventListener('focusout', function (e) { focusIn = !!(e.relatedTarget && box.contains(e.relatedTarget)); arm(); });
    function place() {
      if (box.hidden) return;
      var op = box.offsetParent, br = btn.getBoundingClientRect();
      if (!op || (!br.width && !br.height)) { box.hidden = true; return; }
      var orr = op.getBoundingClientRect(), vw = d.clientWidth || W.innerWidth, w = box.offsetWidth, g2 = 16;
      // inside the page's text column (the bubble's container, less its padding) and the viewport less 16 px
      var col = box.parentElement, cr = col.getBoundingClientRect(), cs = getComputedStyle(col);
      var lo = Math.max(g2, cr.left + (parseFloat(cs.paddingLeft) || 0)), hi = Math.min(vw - g2, cr.right - (parseFloat(cs.paddingRight) || 0));
      if (hi - lo < w) { lo = g2; hi = vw - g2; }
      var left = KIND === 'manual' ? br.right - w + 8 : br.left - 14;
      left = Math.max(lo, Math.min(left, hi - w));
      box.style.left = (left - orr.left - op.clientLeft) + 'px';
      box.style.top = (br.bottom - orr.top - op.clientTop + 10) + 'px';
      box.style.setProperty('--lang-offer-arrow', Math.max(10, Math.min(br.left + br.width / 2 - left - 7, w - 24)) + 'px');
    }
    box.hidden = false; place();
    state.offerShownAt = Date.now(); state.offerLang = want.code;
    if (status) { status.setAttribute('lang', want.lang || want.code); status.textContent = o.offer; }   // announced once, politely (role status)
    W.addEventListener('resize', place);
    document.addEventListener('visibilitychange', arm); W.addEventListener('pagehide', onHide);
    arm();
    try {   // the guided tour, however it starts, adds its layer to <body>: the bubble gives way (body's own children only, while it shows)
      if (W.MutationObserver && document.body) { tourWatch = new MutationObserver(function () { if (document.getElementById('scope-tour-host')) close('tour'); }); tourWatch.observe(document.body, { childList: true }); }
    } catch (e) { /* the tour button still closes it */ }
    try { if (W.ResizeObserver) new ResizeObserver(place).observe(btn.parentNode); } catch (e) { /* resize events only */ }
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(place); } catch (e) { /* placed */ }
    ui.offerBox = { close: function () { close('selector'); } };
  }

  // ---- the page's own controls (calculatorUi or manualUi below) ----
  ui = makeUi({ cur: cur, hrefOf: hrefOf, W: W, keptHref: keptHref });
  pub.go = ui.goKeep;

  // ---- start: the cache at once; over http the manifest now (one small request); on file:// the frames after load, at idle time ----
  var cached = readCache();
  if (cached && !cached.some(function (l) { return l.code === cur.code; })) cached = null;   // another page's list without this one: ask again
  if (cached) { state.source = 'cache'; finish(cached, false); return; }
  if (TABLE.length < 2 || !(HTTP || FILE)) { hide(); return; }   // a page built for English alone asks nothing
  if (HTTP) { viaManifest(); return; }
  function idle() { if (W.requestIdleCallback) W.requestIdleCallback(viaFrames, { timeout: 1500 }); else setTimeout(viaFrames, 600); }
  if (document.readyState === 'complete') idle(); else W.addEventListener('load', idle, { once: true });
}

/** The calculator's controls: the top-line button and its panel (the plan travels as a share link), the table-of-contents selector. */
export function calculatorUi(ctx) {
  var cur = ctx.cur, hrefOf = ctx.hrefOf, W = ctx.W;
  var btn = document.getElementById('langBtn'), name = document.getElementById('langBtnName'), panel = document.getElementById('langPanel'), ul = document.getElementById('langList'), sel = document.querySelector('select[data-scope-lang-select]');   // not the v27 stub #i18nLang: see the patch
  var api = { offerBox: null };
  function closeOffer() { if (api.offerBox) api.offerBox.close(); }
  // the switch carries the plan as a share link; keep (the public API) also keeps this address's parameters; silent (the API's caller shows
  // its own message) leaves the panel closed. Resolves { ok: true } when it navigates, { ok: false, reason, message } when it does not.
  function carry(l, keep, silent) {
    var settle = null, res = typeof Promise === 'function' ? new Promise(function (r) { settle = r; }) : null;
    var answer = function (x) { if (settle) settle(x); };
    if (l.code === cur.code) { answer({ ok: false, reason: 'is-current', message: '' }); return res; }
    var target = hrefOf(l.code), done = false;
    var fallback = function (why) { if (done) return; done = true;
      var status = document.getElementById('langSwitchStatus'), msg = '';
      if (!status && panel) { status=document.createElement('p'); status.id='langSwitchStatus'; status.setAttribute('role','alert'); panel.appendChild(status); }
      if (status) {
        status.textContent='Language not changed because this plan could not be preserved. Download the plan, then try again.';
        msg = status.textContent;
        if (silent) status.textContent = '';
        status.setAttribute('role', 'alert'); status.hidden = !status.textContent;
      }
      if (!silent && panel) { panel.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true'); if (status) revealStatus(status); }
      answer({ ok: false, reason: why || 'plan-not-carried', message: msg });
    };
    var t = setTimeout(function () { fallback('plan-timeout'); }, 10000);   // waiting behind a preparation: at most 10 s in all
    try {
      if (W.SCOPE_API && typeof W.SCOPE_API.shareLink === 'function') {
        serializedShare(target, function () { if (done) return false; clearTimeout(t); t = setTimeout(function () { fallback('plan-timeout'); }, 2500); return true; }).then(function (r) {
          if (done) return; clearTimeout(t);
          if (r && r.url && !r.tooLong) { done = true; answer({ ok: true }); location.assign(keep ? ctx.keptHref(r.url, keep) : r.url + location.hash); }
          else fallback(r && r.tooLong ? 'plan-too-long' : 'plan-not-carried');
        }, function () { clearTimeout(t); fallback('plan-not-carried'); });
        return res;
      }
    } catch (e) { /* the plan cannot travel */ }
    clearTimeout(t); fallback('no-share-link');
    return res;
  }
  api.go = function (l) { carry(l, null, false); };
  var choosing = null;   // a switch chosen in the menu is under way: further clicks wait for its answer
  function choose(l) {
    if (l.code === cur.code || choosing) return;
    choosing = carry(l, null, false);
    if (choosing && typeof choosing.then === 'function') choosing.then(function (x) { if (!x || !x.ok) choosing = null; }); else choosing = null;
  }
  api.goKeep = function (l, keep, silent) { return carry(l, keep || [], !!silent); };
  // a modified click (new tab or window) or a copied link follows the href: each link gets the plan as a share link beforehand
  /* #754 guarded plan-bearing language links */
  var shareTail = Promise.resolve();
  function serializedShare(base, wanted) {
    var job = shareTail.then(function () {
      if (wanted && !wanted()) return null;
      return W.SCOPE_API.shareLink(base);
    });
    shareTail = job.catch(function () {});
    return job;
  }
  var readySignature = null, pendingSignature = null, prepSerial = 0, prepDeadline = 0;
  function planValue(value) {
    if (Array.isArray(value)) return value.map(planValue);
    if (!value || typeof value !== 'object') return value;
    var field = Object.prototype.hasOwnProperty.call(value, 'value') && (Object.prototype.hasOwnProperty.call(value, 'type') || Object.prototype.hasOwnProperty.call(value, 'title'));
    var out = {};
    Object.keys(value).sort().forEach(function (key) {
      if (field && (key === 'title' || key === 'options')) return;
      out[key] = planValue(value[key]);
    });
    return out;
  }
  function refreshHashes() {
    if (!ul) return;
    ul.querySelectorAll('a[data-code][href]').forEach(function (a) { var u = new URL(a.href); u.hash = location.hash; a.href = u.href; });
  }
  /* #761 review: guarded links, rev 2 */
  var sigMemo = null, sigAt = 0, failed = false;
  function planSignature(fresh) {   // fresh: read the plan now; otherwise (a modified click) the reading of its pointerdown serves
    if (!fresh && sigAt && Date.now() - sigAt < 400) return sigMemo;
    sigMemo = readSignature(); sigAt = Date.now(); return sigMemo;
  }
  function readSignature() {
    try {
      if (!W.SCOPE_API || typeof W.SCOPE_API.valueSet !== 'function') return null;
      var v = W.SCOPE_API.valueSet();
      if (!v || !v.inputs) return null;
      return JSON.stringify(planValue({ inputs: v.inputs, toggles: v.toggles, provenance: v.provenance, methodMetadata: v.methodMetadata }));
    } catch (e) { return null; }
  }
  function linkStatus(message, busy) {
    if (!panel) return;
    var el = document.getElementById('langSwitchStatus');
    if (!el) { el = document.createElement('p'); el.id = 'langSwitchStatus'; panel.appendChild(el); }
    el.setAttribute('role', busy ? 'status' : 'alert'); el.textContent = message; el.hidden = !message; if (message && !busy) revealStatus(el);
  }
  function lockLinks() {
    readySignature = null; sigAt = 0;
    if (!ul) return;
    ul.setAttribute('aria-busy', 'true');
    ul.querySelectorAll('a[data-code]').forEach(function (a) {
      a.removeAttribute('href'); a.setAttribute('role', 'link'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-disabled', 'true');
    });
  }
  function failLinks() {
    pendingSignature = null; lockLinks(); failed = true; if (ul) ul.setAttribute('aria-busy', 'false');
    linkStatus('Language not changed because this plan could not be preserved. Download the plan, then try again.', false);
  }
  function prepareHrefs() {
    if (!ul) return;
    var sig = planSignature(true); failed = false;
    if (sig !== null && sig === readySignature) { refreshHashes(); return; }
    lockLinks();
    if (pendingSignature !== null) return; // one reset/restore share transaction at a time
    if (sig === null || !W.SCOPE_API || typeof W.SCOPE_API.shareLink !== 'function') { failLinks(); return; }
    pendingSignature = sig; var serial = ++prepSerial;
    setTimeout(function () { if (serial === prepSerial && pendingSignature !== null) { linkStatus('Preparing language links that preserve your plan…', true); } }, 300);
    prepDeadline = setTimeout(function () { if (serial === prepSerial && pendingSignature !== null) { linkStatus('Still preparing your plan. Wait for the language links to become ready. If this does not finish, save your plan before reloading.', true); } }, 2500);
    var job; try { job = serializedShare(hrefOf('en')); } catch (e) { clearTimeout(prepDeadline); failLinks(); return; }
    Promise.resolve(job).then(function (r) {
      if (serial !== prepSerial) return;
      clearTimeout(prepDeadline); pendingSignature = null;
      if (planSignature(true) !== sig) { lockLinks(); prepareHrefs(); return; }
      if (!r || !r.url || r.tooLong) { failLinks(); return; }
      var q; try { var returned = new URL(r.url); if (!returned.searchParams.has('input')) { failLinks(); return; } q = returned.search; } catch (e) { failLinks(); return; }
      ul.querySelectorAll('a[data-code]').forEach(function (a) {
        var u = new URL(hrefOf(a.getAttribute('data-code'))); u.search = q; u.hash = location.hash;
        a.setAttribute('href', u.href); a.removeAttribute('aria-disabled'); a.removeAttribute('role'); a.removeAttribute('tabindex');
      });
      readySignature = sig; ul.setAttribute('aria-busy', 'false'); linkStatus('', true);
    }, function () { if (serial !== prepSerial) return; clearTimeout(prepDeadline); failLinks(); });
  }
  function warm() { if (!failed && readySignature === null && pendingSignature === null) prepareHrefs(); }   // hover, focus: no plan reading
  function revealStatus(el) {   // a phone: the sticky results bar covers the panel's last line; bring an alert above it
    try {
      var lim = W.innerHeight, bar = document.getElementById('stickyResultsBar'), r = el.getBoundingClientRect();
      if (bar) { var b = bar.getBoundingClientRect(); if (b.height > 0 && b.top < lim) lim = b.top; }
      if (r.height > 0 && r.bottom > lim - 8) W.scrollBy(0, r.bottom - lim + 16);
    } catch (e) { /* the line stays where it is */ }
  }
  function guardModifiedClick(e) {
    if (!(e.type === 'auxclick' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) return;
    var a = e.currentTarget;
    var sig = planSignature();
    if (sig !== null && sig === readySignature && a.hasAttribute('href')) { refreshHashes(); return; }
    e.preventDefault(); lockLinks(); prepareHrefs();
  }
  document.addEventListener('input', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) { failed = false; lockLinks(); } }, true);
  document.addEventListener('change', function (e) { if (e.isTrusted && (!panel || !panel.contains(e.target))) { failed = false; lockLinks(); } }, true);
  function setOpen(open) { if (!btn || !panel) return; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); panel.hidden = !open; if (open) closeOffer(); }
  if (btn && panel) {
    btn.addEventListener('click', function () { var open = btn.getAttribute('aria-expanded') !== 'true'; setOpen(open); if (open) { prepareHrefs(); var a = ul && ul.querySelector('a:not([aria-current])'); if (a) a.focus(); } });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); btn.focus(); } });
  }
  var ai = document.getElementById('addToAiBtn'); if (ai) ai.addEventListener('click', closeOffer);
  var tourBtn = document.getElementById('scopeTourBtn'); if (tourBtn) tourBtn.addEventListener('click', closeOffer);
  api.fill = function (list) {
    if (name) { name.textContent = cur.name; name.setAttribute('lang', cur.lang || cur.code); }
    if (ul) {
      ul.textContent = '';
      list.forEach(function (l) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.textContent = l.name; a.setAttribute('lang', l.lang || l.code); a.setAttribute('hreflang', l.hreflang || l.code); a.setAttribute('dir', 'auto'); a.setAttribute('data-code', l.code);
        if (l.code === cur.code) a.setAttribute('aria-current', 'page');
        a.setAttribute('role', 'link'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-disabled', 'true');
        a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) { guardModifiedClick(e); return; } e.preventDefault(); choose(l); });
        a.addEventListener('auxclick', guardModifiedClick);
        a.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || a.hasAttribute('href')) return; e.preventDefault(); if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) prepareHrefs(); else choose(l); });
        ['pointerdown', 'contextmenu'].forEach(function (ev) { a.addEventListener(ev, prepareHrefs); });
        ['focus', 'mouseenter'].forEach(function (ev) { a.addEventListener(ev, warm); });
        li.appendChild(a); ul.appendChild(li);
      });
    }
    if (sel) {   // the selector in the table of contents
      sel.textContent = '';
      list.forEach(function (l) { var o = document.createElement('option'); o.value = l.code; o.textContent = l.name; o.setAttribute('lang', l.lang || l.code); o.setAttribute('translate', 'no'); if (l.code === cur.code) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function (e) { if (!e.isTrusted) return; list.forEach(function (l) { if (l.code === sel.value) api.go(l); }); });   // only the reader's own choice
    }
  };
  return api;
}
/** The manual's controls: the button at the top right of the masthead and its menu (the same section opens in the other manual). */
export function manualUi(ctx) {
  var cur = ctx.cur, hrefOf = ctx.hrefOf;
  var btn = document.getElementById('langBtn'), name = document.getElementById('langBtnName'), menu = document.getElementById('langMenu'), ul = document.getElementById('langList');
  var api = { offerBox: null };
  api.go = function (l) { if (l.code !== cur.code) location.assign(hrefOf(l.code) + location.hash); };   // the same section in the other manual
  api.goKeep = function (l, keep) {   // the public API: this address's parameters and #hash too (a manual has no plan to carry)
    if (l.code === cur.code) return typeof Promise === 'function' ? Promise.resolve({ ok: false, reason: 'is-current', message: '' }) : null;
    location.assign(ctx.keptHref(hrefOf(l.code), keep || []));
    return typeof Promise === 'function' ? Promise.resolve({ ok: true }) : null;
  };
  function setOpen(open) {
    if (!btn || !menu) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false'); menu.hidden = !open;
    if (open) { if (api.offerBox) api.offerBox.close(); if (ul) ul.querySelectorAll('a[data-code]').forEach(function (a) { a.setAttribute('href', hrefOf(a.getAttribute('data-code')) + location.hash); }); }
  }
  if (btn && menu) {
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setOpen(false); btn.focus(); } });
    btn.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', function (e) { if (menu.hidden || btn.contains(e.target) || menu.contains(e.target)) return; setOpen(false); });
  }
  api.fill = function (list) {
    if (name) { name.textContent = cur.name; name.setAttribute('lang', cur.lang || cur.code); }
    if (!ul) return;
    ul.textContent = '';
    list.forEach(function (l) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = hrefOf(l.code); a.textContent = l.name; a.setAttribute('lang', l.lang || l.code); a.setAttribute('hreflang', l.hreflang || l.code); a.setAttribute('dir', 'auto'); a.setAttribute('data-code', l.code);
      if (l.code === cur.code) a.setAttribute('aria-current', 'page');
      a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); api.go(l); });
      li.appendChild(a); ul.appendChild(li);
    });
  };
  return api;
}

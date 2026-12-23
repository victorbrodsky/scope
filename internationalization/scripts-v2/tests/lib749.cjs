// Shared helpers of the #749 tests: open a design, wait until it has settled (Monte-Carlo intervals and simulated counts included), and
// take a snapshot of everything a person or a machine reads from the page.
'use strict';
const path = require('path');
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(__dirname, '..', '..', '..', 'test-suite', 'node_modules', 'playwright')); }   // the repository's test-suite

async function openDesign(browser, html, d, opts) {
  opts = opts || {};
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts.ctx || {}));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
  if (opts.init) await p.addInitScript(opts.init);
  const q = opts.query != null ? opts.query : ('?liveci=' + (opts.liveci == null ? '1' : opts.liveci) + (d.preset ? '&preset=' + encodeURIComponent(d.preset) : ''));
  await p.goto('file://' + html + q, { timeout: 180000 });
  await p.waitForFunction(() => window.SCOPE_API && window._publishedResult && typeof window.calculate === 'function', null, { timeout: 180000 });
  await p.waitForTimeout(600);
  for (const a of d.acts || []) {
    if (a[0] === 'r') await p.evaluate(([n, v]) => { const r = document.querySelector('#section-01 input[name="' + n + '"][value="' + v + '"]'); if (r && !r.checked && !r.disabled) r.click(); }, [a[1], a[2]]);
    else if (a[0] === 's') await p.evaluate(([id, v]) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } }, [a[1], a[2]]);
    else if (a[0] === 'n') await p.evaluate(([id, v]) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } }, [a[1], a[2]]);
    await p.waitForTimeout(450);
  }
  await settle(p, opts.intervals !== false);
  return { ctx, p, errs };
}
async function settle(p, withIntervals) {
  if (withIntervals === undefined) withIntervals = true;   // i18n copy: false when the page runs with ?liveci=0 (no interval will ever start)
  for (let i = 0; i < 60; i++) {
    await p.evaluate((iv) => window.SCOPE_API.settled({ intervals: iv, timeoutMs: 120000 }), withIntervals).catch(() => null);
    const pend = await p.evaluate(() => { const r = window._publishedResult || {}; return [r._v9322_ordSim, r._v9322_apSim].map(s => s ? s.status : null).includes('pending'); });
    if (!pend) break; await p.waitForTimeout(2000);
  }
  await p.waitForTimeout(2000);
  await p.evaluate((iv) => window.SCOPE_API.settled({ intervals: iv, timeoutMs: 60000 }), withIntervals).catch(() => null);
}
// keys whose values change from run to run (time stamps, durations) are left out of every comparison
const VOLATILE = /^(at|[a-z]*At|[a-z]*Ms|ms|elapsed|elapsedSec|timestamp|seconds)$/;   // time stamps and durations
function canon(x) {
  if (Array.isArray(x)) return x.map(canon);
  if (x && typeof x === 'object') { const o = {}; Object.keys(x).sort().forEach(k => { if (!VOLATILE.test(k)) o[k] = canon(x[k]); }); return o; }
  return x;
}
// the snapshot of one settled design
const SNAP = `(() => {
  const norm = (s) => String(s == null ? '' : s).replace(/\\s+/g, ' ').trim();
  const txt = (id) => { const e = document.getElementById(id); return e ? norm(e.textContent) : null; };
  const shown = (e) => !!(e && e.offsetParent !== null);
  const vs = window.SCOPE_API.valueSet();
  const cards = {};
  document.querySelectorAll('#results .number-card, .output .number-card').forEach(c => {
    if (!shown(c)) return;
    const ci = c.querySelector('[id$="CIValue"]:not([id*="Marker"]):not([id*="Btn"])');
    const mk = ci && ci.parentNode ? ci.parentNode.querySelector('[id^="scopeCfMarker_"], [id^="scopeMcDerivedMarker_"], [id^="scopeMcRefineBtn_"]') : null;
    const lb = ci && ci.previousElementSibling && ci.previousElementSibling.classList && ci.previousElementSibling.classList.contains('scope-ci-inline-label') ? ci.previousElementSibling : (mk && mk.previousElementSibling && mk.previousElementSibling.classList && mk.previousElementSibling.classList.contains('scope-ci-inline-label') ? mk.previousElementSibling : null);
    cards[c.id] = { text: norm(c.textContent), ci: ci && shown(ci) ? norm(ci.textContent) : null, liftedLabel: lb && !lb.hidden ? norm(lb.textContent) : null, marker: mk ? (norm(mk.textContent) + '|' + (mk.getAttribute('data-state') || '')) : null };
  });
  const sticky = {}; document.querySelectorAll('[id^="sticky"]').forEach(e => { if (e.id && /Value$|Label$/.test(e.id)) sticky[e.id] = norm(e.textContent); });
  const s6 = window.SCOPE_API.limitedSample();
  const budget = document.getElementById('shortageBudgetInput');
  return {
    raw: { nTotal: (window._publishedResult || {}).nTotal, status: (window._publishedResult || {}).status },
    title: document.title, cards, sticky,
    formulas: { active: txt('formulaText'), semantic: txt('semanticFormulaText'), withValues: txt('semanticFormulaWithValuesText'), frequency: txt('frequencyFormulaText') },
    methods: txt('methodsParagraphText'),
    s06: s6 ? { text: s6.text, budget: budget ? { value: budget.value, placeholder: budget.getAttribute('placeholder'), total: budget.getAttribute('data-total-cohort') } : null } : null,
    bottomLine: txt('shortageBottomLine'),
    api: window.SCOPE_API.results(),
    outputs: vs.outputs,
    inputs: vs.inputs
  };
})()`;
function diff(a, b, pth, out, limit) {
  out = out || []; limit = limit || 40; pth = pth || '';
  if (out.length >= limit) return out;
  if (a === b) return out;
  if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ks = new Set(Object.keys(a).concat(Object.keys(b)));
    for (const k of ks) { if (VOLATILE.test(k)) continue; diff(a[k], b[k], pth + '/' + k, out, limit); }
    return out;
  }
  out.push({ path: pth, a: JSON.stringify(a === undefined ? '(undefined)' : a).slice(0, 300), b: JSON.stringify(b === undefined ? '(undefined)' : b).slice(0, 300) });
  return out;
}
// every number of a Download / API record, by path (for the locale and translation tests)
function numbers(x, pth, out) {
  out = out || {}; pth = pth || '';
  if (typeof x === 'number') out[pth] = x;
  else if (Array.isArray(x)) x.forEach((v, i) => numbers(v, pth + '/' + i, out));
  else if (x && typeof x === 'object') Object.keys(x).forEach(k => { if (!VOLATILE.test(k)) numbers(x[k], pth + '/' + k, out); });
  return out;
}
module.exports = { playwright, openDesign, settle, SNAP, canon, diff, numbers, VOLATILE };

// the machine view of a settled design: what the Download, window.SCOPE_API, the tab title and the budget field record
const MACHINE = `(() => {
  const vs = window.SCOPE_API.valueSet(), api = window.SCOPE_API.results();
  const b = document.getElementById('shortageBudgetInput');
  const kinds = (typeof window._v9339_kind === 'function') ? ['nPerClassLabel', 'nCollectionTargetLabel'].map(id => window._v9339_kind(id)) : null;
  return { outputs: vs.outputs, api: { status: api.status, cards: api.cards, multiplicity: api.multiplicity, referenceModel: api.referenceModel },
    title: document.title, numLocale: (typeof SCOPE_NUM_LOCALE !== 'undefined') ? SCOPE_NUM_LOCALE : null, budgetTotal: b ? b.getAttribute('data-total-cohort') : null,
    labelKinds: kinds, glossIcons: Array.from(document.querySelectorAll('#section-02 label .help-icon[data-gloss]')).map(e => e.getAttribute('data-gloss')).sort().join(','),
    methodsLinks: Array.from(document.querySelectorAll('#methodsParagraphText a[href]')).map(a => a.getAttribute('href')).sort().join(' '),
    published: { nTotal: (window._publishedResult || {}).nTotal, status: (window._publishedResult || {}).status } };
})()`;
// the states a machine reads: every boolean, and the strings of the keys that hold codes (never reader-facing words)
const STATE_KEYS = /^(status|method|intervalType|kind|lowerQualifier|upperQualifier|pathway|sampling|field|quantile|model|intervalState|plannedTest|code|statusCode|reasonCode)$/;
function states(x, pth, out) {
  out = out || {}; pth = pth || '';
  if (typeof x === 'boolean') out[pth] = x;
  else if (Array.isArray(x)) x.forEach((v, i) => states(v, pth + '/' + i, out));
  else if (x && typeof x === 'object') Object.keys(x).forEach(k => { if (VOLATILE.test(k)) return; if (typeof x[k] === 'string' && STATE_KEYS.test(k) && /^[\x21-\x7e]+$/.test(x[k])) out[pth + '/' + k] = x[k]; /* a code is printable ASCII without spaces (i18n copy: a Japanese sentence has no spaces either, the ja lead); a sentence under a code-like key is prose */ else states(x[k], pth + '/' + k, out); });
  return out;
}
// compares two machine views: every number and state of the Download's outputs and of SCOPE_API.results(), the budget's total, the
// published Total; the label kinds when both builds have them
function compareMachine(a, b, opts) {
  opts = opts || {};
  const d = [];
  const na = numbers({ o: a.outputs, api: a.api, pub: a.published }), nb = numbers({ o: b.outputs, api: b.api, pub: b.published });
  for (const k of new Set(Object.keys(na).concat(Object.keys(nb)))) if (!(Object.is(na[k], nb[k]))) d.push({ path: k, a: na[k], b: nb[k] });
  if (!opts.noStates) { const sa = states({ o: a.outputs, api: a.api }), sb = states({ o: b.outputs, api: b.api });
    for (const k of new Set(Object.keys(sa).concat(Object.keys(sb)))) if (sa[k] !== sb[k] && !(opts.ignoreState && opts.ignoreState.test(k))) d.push({ path: k, a: sa[k], b: sb[k] }); }
  if (a.budgetTotal !== b.budgetTotal) d.push({ path: 'budget data-total-cohort', a: a.budgetTotal, b: b.budgetTotal });
  if (a.labelKinds && b.labelKinds && JSON.stringify(a.labelKinds) !== JSON.stringify(b.labelKinds)) d.push({ path: 'label kinds', a: a.labelKinds, b: b.labelKinds });
  return d;
}
// the numbers of the English title ("… | Min/Class: 151 | Collection/Class: 175 | Cohort: 350"), as printed in en-US (test side only)
function titleNumbers(t) { return String(t).split(' | ').slice(1).map(seg => { const m = /([\d,]+)$/.exec(seg); return m ? Number(m[1].replace(/,/g, '')) : null; }); }
module.exports.MACHINE = MACHINE; module.exports.compareMachine = compareMachine; module.exports.titleNumbers = titleNumbers; module.exports.states = states;

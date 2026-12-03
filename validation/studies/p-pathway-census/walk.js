// Walk the reachable combinations of the ten Study-design radio groups (section-01) of SCOPE and record the result at the page's
// default inputs. One fresh page per (mode, outcome, phase) group. Inside a group every value of timing x sampling x style x
// metric x endpoint is attempted by real clicks on options that are visible and enabled, and a combination is recorded under the
// state the page displays (a group the design hides is "n/a"). A radio click recalculates synchronously (probe in README), so a
// pathway costs one calculation and one round trip; every 20th pathway is confirmed by an explicit calculate() and a second read.
// The two leaf groups (monitoring-chart method, multiple-testing correction) stay at their first option in the primary walk; their
// enabled options are recorded with every pathway, and every LEAFEVERY-th pathway that shows one is walked through the full cross.
//
// After the clicks that define a group the walk waits until the page has written the minimum counts of the new phase and output
// (a deferred task of the page; census_lib.waitDefaults), then walks the group.
//
// Run: node walk.js [--build <html>] [--out <file.jsonl>] [--conc 3] [--only "mode,outcome,phase;..."] [--leafEvery 12] [--targets file.json] [--noSettleBase]
//   --targets : a JSON array of pathway signatures (as in pathway-census.csv); only these are visited (used for the build comparison)
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const OUT = path.resolve(arg('out', path.join(__dirname, 'raw', 'walk-minified.jsonl')));
const CONC = Math.min(3, Number(arg('conc', 3)));
const ONLY = arg('only', null);
const LEAFEVERY = Number(arg('leafEvery', 12));
const TARGETS = arg('targets', null);
const SETTLEBASE = process.argv.indexOf('--noSettleBase') < 0;   // after the group's base clicks, wait until the page has written the minimum counts of the phase and output
const VSDIR = arg('valueSets', null);   // targets mode: also save each visited pathway's value set (the Download JSON) into this folder
if (VSDIR) fs.mkdirSync(path.resolve(VSDIR), { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const done = new Set();
if (fs.existsSync(OUT)) for (const line of fs.readFileSync(OUT, 'utf8').split('\n')) { if (!line) continue; try { const r = JSON.parse(line); if (r.type === 'group-done') done.add(r.group); } catch (e) {} }
const emit = (o) => fs.appendFileSync(OUT, JSON.stringify(o) + '\n');

// validation first, then verification, then training and fine-tuning (so a stopped run still holds the most used designs)
const PHASE_ORDER = ['validation', 'verification-samd', 'verification-ivd', 'training-wsi', 'fine-tuning-foundation', 'training-cnn', 'fine-tuning-imagenet'];
const groups = [];
for (const phase of PHASE_ORDER) for (const outcome of L.VALUES.outcome) for (const mode of L.VALUES.mode) groups.push({ mode, outcome, phase, id: [mode, outcome, phase].join('|') });
let targetsByGroup = null;
if (TARGETS) {
  targetsByGroup = {};
  for (const s of JSON.parse(fs.readFileSync(TARGETS, 'utf8'))) { const v = s.split('|'); const r = Object.fromEntries(L.GROUPS.map((k, i) => [k, v[i]])); const id = [r.mode === 'n/a' ? 'autonomous' : r.mode, r.outcome, r.phase].join('|');   /* the Mode card is hidden in training: walk those from the default mode */ (targetsByGroup[id] = targetsByGroup[id] || []).push({ sig: s, radios: r }); }
}
let queue = groups.filter(g => !done.has(g.id) && (!ONLY || ONLY.split(';').includes(g.id.replace(/\|/g, ','))) && (!targetsByGroup || targetsByGroup[g.id]));
console.log(`groups ${groups.length}, already done ${done.size}, to walk ${queue.length}, build ${path.basename(BUILD)}, leafEvery ${LEAFEVERY}, conc ${CONC}` + (TARGETS ? ', targets mode' : ''));
const ORDER = ['outcome', 'phase', 'mode', 'timing', 'perfMetric', 'prognosticEndpoint', 'sampling', 'style', 'continuousMethod', 'multTest'];
let TOTAL = 0; const T0 = Date.now();

async function walkGroup(browser, g) {
  const t0 = Date.now(); let n = 0, unreachable = 0, rechecks = 0, recheckDiff = 0, leafN = 0;
  const { ctx, page } = await L.openPage(browser, BUILD);
  const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
  const seen = new Set();
  const pick = (st, f) => Object.fromEntries(L.GROUPS.filter(k => st[k].vis && st[k].opts.some(f)).map(k => [k, st[k].opts.filter(f).map(x => x.v).join(',')]));
  const row = (o, extra) => { const st = o.state; return Object.assign({ type: 'pathway', group: g.id, sig: L.sig(st), radios: Object.fromEntries(L.GROUPS.map(k => [k, st[k].vis ? st[k].val : 'n/a'])), hiddenValues: Object.fromEntries(L.GROUPS.filter(k => !st[k].vis).map(k => [k, st[k].val])), enabled: pick(st, x => x.vis && x.en), disabled: pick(st, x => x.vis && !x.en), hiddenOpts: pick(st, x => !x.vis), snap: o.snap }, extra || {}); };
  async function record(target, kind) {
    let o = await L.step(page, target, ORDER.filter(k => k in target));
    if (!o.reach.reached) { unreachable++; emit({ type: 'unreachable', group: g.id, target, why: o.reach.blocked }); return null; }
    const s = L.sig(o.state);
    if (seen.has(s)) return { dup: true, state: o.state, sig: s };
    seen.add(s);
    const extra = { kind: kind || 'primary' };
    if ((n % 20) === 0) {   // confirmation of the synchronous read: explicit calculate(), 350 ms, second read
      await page.evaluate(() => { try { window.calculate(); } catch (e) {} }); await L.sleep(350);
      const o2 = await L.snapState(page); rechecks++;
      const same = (JSON.stringify([o.snap.nTotal, o.snap.status, o.snap.card]) === JSON.stringify([o2.snap.nTotal, o2.snap.status, o2.snap.card])) && L.sig(o2.state) === s;
      if (!same) { recheckDiff++; extra.recheck = { first: [o.snap.nTotal, o.snap.status, o.snap.card], second: [o2.snap.nTotal, o2.snap.status, o2.snap.card], sig2: L.sig(o2.state) }; o.snap = o2.snap; o.state = o2.state; } else extra.recheck = 'same';
    }
    emit(row(o, extra)); n++; TOTAL++;
    return { dup: false, state: o.state, sig: s };
  }
  try {
    const base = { outcome: g.outcome, phase: g.phase, mode: g.mode };
    const b = await L.fastReach(page, base, ['outcome', 'phase', 'mode']);
    if (!b.reached) { emit({ type: 'unreachable', group: g.id, level: 'group', target: base, why: b.blocked }); emit({ type: 'group-done', group: g.id, pathways: 0, unreachable: 1, ms: Date.now() - t0, errs }); console.log(`  ${g.id}: not offered (${b.blocked})`); return; }
    if (SETTLEBASE) { const sb = await L.waitDefaults(page); emit(Object.assign({ type: 'base-settled', group: g.id }, sb)); }
    if (targetsByGroup) {
      for (const t of targetsByGroup[g.id]) { const target = {}; for (const k of ORDER) if (t.radios[k] !== 'n/a' && t.radios[k] !== 'none') target[k] = t.radios[k]; const r = await record(target, 'target'); if (r && r.sig !== t.sig) emit({ type: 'target-mismatch', group: g.id, want: t.sig, got: r.sig });
        if (VSDIR && r && !r.dup && r.sig === t.sig) { const vs = await page.evaluate(() => { try { return window._v9253_collectValueSet(); } catch (e) { return null; } }); if (vs) fs.writeFileSync(path.join(path.resolve(VSDIR), t.sig.replace(/\|/g, '__').replace(/\//g, '-') + '.json'), JSON.stringify(vs)); } }
    } else {
      const st0 = await L.readState(page);
      // metric values worth attempting in this group: the options the group shows (enabled now or not); the checks in build_tables.py
      // confirm that the hidden set is the same in every recorded state of the group
      const pmVals = st0.perfMetric.vis ? st0.perfMetric.opts.filter(x => x.vis).map(x => x.v) : [st0.perfMetric.val];
      const epVals = (g.outcome === 'prognostic-time-to-event') ? L.VALUES.prognosticEndpoint : [null];
      emit({ type: 'group-start', group: g.id, pmVals, perfMetricVisible: st0.perfMetric.vis, endpointVisible: st0.prognosticEndpoint.vis, samplingVisible: st0.sampling.vis, styleVisible: st0.style.vis, timingVisible: st0.timing.vis });
      const leafQueue = [];
      for (const timing of L.VALUES.timing) for (const sampling of L.VALUES.sampling) for (const style of L.VALUES.style) for (const pm of pmVals) for (const ep of epVals) {
        const target = Object.assign({}, base, { timing, sampling, style, perfMetric: pm, continuousMethod: 'cusum', multTest: 'bonferroni' }); if (ep) target.prognosticEndpoint = ep;
        const r = await record(target, 'primary');
        if (!r || r.dup) continue;
        const st = r.state;
        if (st.continuousMethod.vis || st.multTest.vis) leafQueue.push(st);
      }
      // leaf cross on every LEAFEVERY-th leaf-bearing pathway of the group (the first always)
      for (let i = 0; i < leafQueue.length; i += Math.max(1, LEAFEVERY)) {
        const st = leafQueue[i];
        const cm = st.continuousMethod.vis ? st.continuousMethod.opts.filter(x => x.vis && x.en).map(x => x.v) : [null];
        const mt = st.multTest.vis ? st.multTest.opts.filter(x => x.vis && x.en).map(x => x.v) : [null];
        const shownTarget = {}; for (const k of ORDER) if (st[k].vis && k !== 'continuousMethod' && k !== 'multTest') shownTarget[k] = st[k].val;
        for (const c of cm) for (const m of mt) { const t = Object.assign({}, shownTarget); if (c) t.continuousMethod = c; if (m) t.multTest = m; const r = await record(t, 'leaf'); if (r && !r.dup) leafN++; }
      }
    }
    emit({ type: 'group-done', group: g.id, pathways: n, leaf: leafN, unreachable, rechecks, recheckDiff, ms: Date.now() - t0, errs: errs.slice(0, 5) });
    console.log(`  ${g.id}: ${n} pathways (${leafN} leaf), ${Math.round((Date.now() - t0) / 1000)} s` + (recheckDiff ? `, RECHECK DIFF ${recheckDiff}/${rechecks}` : '') + (errs.length ? `, page errors ${errs.length}` : '') + `  [total ${TOTAL}, ${Math.round((Date.now() - T0) / 60000)} min]`);
  } catch (e) {
    emit({ type: 'group-error', group: g.id, error: String(e && e.stack || e).slice(0, 400) });
    console.log(`  ${g.id}: ERROR ${String(e && e.message || e).slice(0, 200)}`);
  } finally { try { await ctx.close(); } catch (e) {} }
}

(async () => {
  const browser = await L.chromium.launch();
  const workers = [];
  for (let w = 0; w < CONC; w++) workers.push((async () => { while (queue.length) { const g = queue.shift(); await walkGroup(browser, g); } })());
  await Promise.all(workers);
  await browser.close();
  console.log(`walk finished in ${Math.round((Date.now() - T0) / 1000)} s, ${TOTAL} pathways`);
})();

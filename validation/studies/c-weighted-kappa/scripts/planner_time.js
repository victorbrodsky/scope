// Validation study (c), descriptive: processor time of SCOPE's planning simulation for each design.
// Usage (from the repository root):
//   export NODE_PATH=$PWD/validation/node_modules
//   node validation/studies/c-weighted-kappa/scripts/planner_time.js <build.html> <scope-values.json> <readable|minified> <out.csv>
// The counts of this study are read from the page by scope_values.js. This script only times the planning simulation: it opens the build
// once, hands the page's planning function the specification the page published for each design (taken from <scope-values.json>), and
// records the processor time the page's process used while it ran (the cumulative processor time of the renderer process, which does not
// count the time the process waits for a busy processor), together with the elapsed time. It also confirms that the function returns
// the count and the critical value the page published (the simulation is seeded, so it must).
const path = require('path'); const fs = require('fs'); const os = require('os');
let chromium; try { chromium = require('playwright').chromium; } catch (_e) { chromium = require('playwright').chromium; }
const build = process.argv[2], valuesFile = process.argv[3], label = process.argv[4], outFile = process.argv[5];
if (!build || !valuesFile || !label || !outFile) { console.error('usage: node planner_time.js <build.html> <scope-values.json> <readable|minified> <out.csv>'); process.exit(2); }
const sv = JSON.parse(fs.readFileSync(valuesFile, 'utf8'));
(async () => {
  const browser = await chromium.launch(); const ctx = await browser.newContext(); const p = await ctx.newPage();
  const cdp = await browser.newBrowserCDPSession();
  // cumulative processor time (seconds, all threads) of the renderer processes of this browser
  const cpuNow = async () => { const r = await cdp.send('SystemInfo.getProcessInfo'); return r.processInfo.filter(x => x.type === 'renderer').reduce((t, x) => t + x.cpuTime, 0); };
  await p.goto('file://' + path.resolve(build) + '?liveci=0', { timeout: 240000 });
  await p.waitForFunction(() => typeof window.calculate === 'function' && window._publishedResult && typeof _v9322_ordSimPlan === 'function', null, { timeout: 240000 });
  await p.waitForTimeout(8000);                       // let the page finish its own first calculation
  const version = await p.evaluate(() => window.SCOPE_VERSION || (typeof SCOPE_VERSION !== 'undefined' ? SCOPE_VERSION : null));
  const rows = [];
  for (const s of sv.designs) {
    const rep = [];
    for (let k = 0; k < 2; k++) {                     // two runs; the smaller processor time is reported
      const a = await cpuNow();
      const r = await p.evaluate((sp) => { const t0 = performance.now(); const o = _v9322_ordSimPlan(sp); return { n: o.n, crit: o.crit, power: o.power, size: o.size, looks: o.powerLooks, status: o.status, clock: o.ms, elapsed: performance.now() - t0 }; }, s.spec);
      const b = await cpuNow();
      rep.push(Object.assign(r, { cpu: 1000 * (b - a) }));
    }
    const same = rep.every(r => r.status === 'ok' && r.n === s.res.n && r.crit === s.res.crit && r.power === s.res.power && r.size === s.res.size);
    const best = rep.reduce((x, y) => (y.cpu < x.cpu ? y : x));
    rows.push([s.id, label, version, s.res.n, s.res.powerLooks, rep[0].cpu.toFixed(1), rep[1].cpu.toFixed(1), best.cpu.toFixed(1), rep[0].elapsed.toFixed(1), rep[1].elapsed.toFixed(1), same, os.loadavg()[0].toFixed(0)]);
    console.log(s.id, label, 'n', s.res.n, 'looks', s.res.powerLooks, 'processor ms', rep.map(r => r.cpu.toFixed(0)).join(' / '), 'elapsed ms', rep.map(r => r.elapsed.toFixed(0)).join(' / '), same ? 'same count and critical value as published' : 'DIFFERENT from the published plan');
  }
  const head = 'design_id,build,version,n,looks,cpu_ms_run1,cpu_ms_run2,cpu_ms,elapsed_ms_run1,elapsed_ms_run2,same_plan_as_published,load_average_1min\n';
  const prev = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8').split('\n').filter(l => l && !l.startsWith('design_id') && l.split(',')[1] !== label) : [];
  fs.writeFileSync(outFile, head + prev.concat(rows.map(r => r.join(','))).join('\n') + '\n');
  console.log('written', outFile);
  await browser.close();
})();

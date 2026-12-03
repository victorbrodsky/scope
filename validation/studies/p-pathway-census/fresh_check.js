// History check: a pathway reached on a FRESH page by direct clicks, with an explicit calculate() and a stable read, must give the
// Total the walk recorded for it (the walk visits many designs on one page). Seeded sample from pathway-census.csv.
// Run: node fresh_check.js [--n 45] [--build <html>]
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = Number(arg('n', 45)); const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const lines = fs.readFileSync(path.join(__dirname, 'pathway-census.csv'), 'utf8').split('\n');
const hdr = lines[0].replace(/\r$/, '').split(',');
// minimal CSV reader (quoted fields)
const parse = (line) => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const text = fs.readFileSync(path.join(__dirname, 'pathway-census.csv'), 'utf8');
const recs = []; { let buf = '', q = false; for (const ch of text) { if (ch === '"') q = !q; if (ch === '\n' && !q) { recs.push(buf); buf = ''; } else buf += ch; } if (buf) recs.push(buf); }
const rows = recs.slice(1).filter(Boolean).map(l => { const v = parse(l.replace(/\r$/, '')); return Object.fromEntries(hdr.map((h, i) => [h, v[i]])); });
let seed = 20261122; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pool = rows.slice(); const pickd = []; while (pickd.length < Math.min(N, pool.length)) pickd.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
const ORDER = ['outcome', 'phase', 'mode', 'timing', 'perfMetric', 'prognosticEndpoint', 'sampling', 'style', 'continuousMethod', 'multTest'];
(async () => {
  const b = await L.chromium.launch(); const out = []; const q = pickd.slice();
  const work = async () => { while (q.length) { const r = q.shift();
    const { ctx, page } = await L.openPage(b, BUILD);
    try {
      const target = {}; for (const k of ORDER) if (r[k] !== 'n/a' && r[k] !== 'none') target[k] = r[k];
      const rr = await L.fastReach(page, target, ORDER.filter(k => k in target));
      await L.sleep(400);
      const s = await L.settle(page, 180000);
      const st = await L.readState(page);
      const norm = (x) => (x === null || x === undefined || x === '') ? '' : String((typeof x === 'number' || isNaN(Number(x))) ? x : Number(x));
      const same = rr.reached && L.sig(st) === r.signature && norm(s.nTotal) === norm(r.total_raw) && s.card === r.total_card && s.status === r.status;
      out.push({ signature: r.signature, reached: rr.reached, fresh_sig_same: L.sig(st) === r.signature, walk_total: r.total_raw, fresh_total: s.nTotal, walk_card: r.total_card, fresh_card: s.card, walk_status: r.status, fresh_status: s.status, same });
      console.log((same ? 'same ' : 'DIFF ') + r.signature + '  walk ' + r.total_raw + ' fresh ' + s.nTotal);
    } catch (e) { out.push({ signature: r.signature, error: String(e.message).slice(0, 200), same: false }); console.log('ERROR ' + r.signature); }
    finally { await ctx.close(); } } };
  await Promise.all([work(), work()]);   // two pages at a time in one browser
  await b.close();
  fs.writeFileSync(path.join(__dirname, 'raw', 'fresh-check-' + path.basename(BUILD, '.html') + '.json'), JSON.stringify(out, null, 1));
  console.log(`fresh-page check: ${out.filter(o => o.same).length} of ${out.length} identical to the walk`);
})();

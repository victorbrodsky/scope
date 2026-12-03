// Saved-plan check: the value set (the Download JSON) of each sampled pathway, saved from the readable build during the build
// comparison, is applied through the Upload path (window._v9253_applyValueSet) on a freshly loaded page of the minified build.
// The plan must be accepted, and the design displayed, the status, the Total (full double precision) and the card must equal
// those the walk recorded for that pathway on the minified build (pathway-census.csv).
// Run: node reopen_check.js --valueSets <folder> [--build <html>]
const fs = require('fs'); const path = require('path');
const L = require('./census_lib.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = path.resolve(arg('build', path.join(L.REPO, 'index.html')));
const VSDIR = path.resolve(arg('valueSets', ''));
const OUT = path.join(__dirname, 'raw', 'reopen-check-' + path.basename(BUILD, '.html') + '.json');
// minimal CSV reader (quoted fields, embedded newlines)
const text = fs.readFileSync(path.join(__dirname, 'pathway-census.csv'), 'utf8');
const recs = []; { let buf = '', q = false; for (const ch of text) { if (ch === '"') q = !q; if (ch === '\n' && !q) { recs.push(buf); buf = ''; } else buf += ch; } if (buf) recs.push(buf); }
const parse = (line) => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; };
const hdr = parse(recs[0].replace(/\r$/, ''));
const walk = {}; for (const l of recs.slice(1)) { if (!l) continue; const v = parse(l.replace(/\r$/, '')); const r = Object.fromEntries(hdr.map((h, i) => [h, v[i]])); walk[r.signature] = r; }
const files = fs.readdirSync(VSDIR).filter(f => f.endsWith('.json')).sort();
const sigOf = (f) => f.replace(/\.json$/, '').split('__').map(x => x === 'n-a' ? 'n/a' : x).join('|');
const done = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const have = new Set(done.filter(o => !o.error).map(o => o.signature));
(async () => {
  const b = await L.chromium.launch(); const out = done.filter(o => !o.error); const q = files.filter(f => !have.has(sigOf(f)));
  console.log(`value sets ${files.length}, already checked ${have.size}, to check ${q.length}`);
  const work = async () => { while (q.length) { const f = q.shift(); const sg = sigOf(f); const w = walk[sg];
    let ctx = null;
    try {
      const o = await L.openPage(b, BUILD); ctx = o.ctx; const page = o.page;
      const vs = JSON.parse(fs.readFileSync(path.join(VSDIR, f), 'utf8'));
      const r = await page.evaluate((v) => { try { const x = window._v9253_applyValueSet(v); return { ok: !!(x && x.ok), errors: ((x && x.errors) || []).slice(0, 5).map(e => (e && e.id ? e.id + ': ' : '') + ((e && e.message) || String(e))) }; } catch (e) { return { ok: false, errors: ['exception: ' + ((e && e.message) || String(e))] }; } }, vs);
      await L.sleep(500);
      const s = await L.settle(page, 180000);
      const st = await L.readState(page);
      const norm = (x) => (x === null || x === undefined || x === '') ? '' : String((typeof x === 'number' || isNaN(Number(x))) ? x : Number(x));
      const same = !!w && r.ok && L.sig(st) === sg && norm(s.nTotal) === norm(w.total_raw) && s.card === w.total_card && s.status === w.status;
      out.push({ signature: sg, accepted: r.ok, errors: r.errors, design_same: L.sig(st) === sg, design_shown: L.sig(st), walk_status: w && w.status, reopened_status: s.status, walk_total: w && w.total_raw, reopened_total: s.nTotal, walk_card: w && w.total_card, reopened_card: s.card, reopened_sticky: s.sticky, same });
      console.log((same ? 'same ' : 'DIFF ') + sg + '  walk ' + (w && w.total_raw) + ' reopened ' + s.nTotal + (r.ok ? '' : '  REJECTED ' + r.errors.join(' | ')));
    } catch (e) { out.push({ signature: sg, error: String(e && e.message || e).slice(0, 200), same: false }); console.log('ERROR ' + sg + ' ' + String(e && e.message || e).slice(0, 160)); }
    finally { if (ctx) { try { await ctx.close(); } catch (e) {} } fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); } } };
  await Promise.all([work(), work()]);
  await b.close();
  out.sort((x, y) => x.signature < y.signature ? -1 : 1);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(`saved-plan check: ${out.filter(o => o.accepted).length} of ${out.length} accepted; ${out.filter(o => o.same).length} of ${out.length} reopened to the walk's design, status, Total and card; ${out.filter(o => o.error).length} errors`);
})();

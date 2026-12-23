// Find the translated unit that breaks a design (a string the code uses as a key): bisect the candidate keys with pseudo builds.
//   NODE_PATH=<playwright> node bisect-break.cjs <english.html> <candidates.json> <work-dir> <radio=value,...>
// The check: the design's published Total and status in the pseudo build equal the English page's.
const { execFileSync } = require('child_process');
const pw = require('playwright');
const fs = require('fs'); const path = require('path');
const [SRC, CANDS, WORK, DESIGN] = process.argv.slice(2);
const clicks = DESIGN.split(',').map((x) => x.split('='));
const dir = __dirname;
async function run(html) {
  const b = await pw.chromium.launch(); const p = await (await b.newContext()).newPage();
  await p.goto('file://' + html + '?liveci=0', { timeout: 180000 });
  await p.waitForFunction(() => window.SCOPE_API && window._publishedResult, null, { timeout: 180000 }); await p.waitForTimeout(600);
  for (const [n, v] of clicks) { await p.evaluate(([n, v]) => { const r = document.querySelector('#section-01 input[name="' + n + '"][value="' + v + '"]'); if (r && !r.checked) r.click(); }, [n, v]); await p.waitForTimeout(500); }
  await p.evaluate(() => window.SCOPE_API.settled({ intervals: false, timeoutMs: 60000 })).catch(() => null); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const x = window._publishedResult || {}; return x.status + ' ' + x.nTotal; });
  await b.close(); return r;
}
(async () => {
  fs.mkdirSync(WORK, { recursive: true });
  const want = await run(SRC); console.log('english:', want);
  let cands = JSON.parse(fs.readFileSync(CANDS, 'utf8'));
  const test = async (keys) => {
    const kf = path.join(WORK, 'keys.json'); fs.writeFileSync(kf, JSON.stringify(keys));
    execFileSync('node', [path.join(dir, 'build.mjs'), '--source', SRC, '--lang', 'es', '--pseudo', '--pseudo-keys', kf, '--out', WORK, '--no-minify'], { stdio: 'ignore' });
    const got = await run(path.join(WORK, 'pathology-ai-sample-size-calculator.es.html'));
    return got === want ? null : got;
  };
  if (!(await test(cands))) { console.log('no breakage with all candidates'); return; }
  while (cands.length > 1) {
    const half = cands.slice(0, Math.ceil(cands.length / 2));
    const bad = await test(half);
    cands = bad ? half : cands.slice(half.length);
    console.log('candidates left', cands.length, bad ? '(first half breaks: ' + bad + ')' : '(second half)');
  }
  console.log('BREAKING UNIT', cands[0]);
})();

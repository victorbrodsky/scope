// SCOPE's own functions, read from the source of the readable build, for the stand-alone simulation scripts of this folder (no browser).
// The function bodies are cut from the page source unchanged and evaluated in an isolated context, so a script calls exactly the code
// the page runs: the reader-study evaluator and solver (Obuchowski-Rockette / Hillis: the Hillis approximation, the power of the
// planned analysis by numerical integration, the solver that returns the count the page plans) and the C-statistic criterion.
//   const S = require('./scope_source.js').load();          // S.fn._v9276_orHillisSolveN(...), S.version, S.sha256, S.file
// The build is the file at the repository root (run from there); the environment variable SCOPE_BUILD names another copy of the same
// release. As a program it evaluates calls for the R scripts:  node scripts/scope_source.js calls.json  ->  JSON on standard output,
// where calls.json is [{ "fn": "_v9276_orHillisAtN", "args": [...] }, ...].
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const FUNCTIONS = ['normInv', 'norm_cdf', '_v9276_lgamma', '_v9276_betacf', '_v9276_ibeta', '_v9276_fCdf', '_v9276_fQuantile', '_v9276_ncfCdf', '_v9330_chi2Power', '_v9333_inferenceOf', '_v9333_caseNestedOf',
  '_v9330_orModel', '_v9333_rho0Of', '_v9333_orFixedCasesAtN', '_v9276_orHillisAtN', '_v9330_orNestedAtN', '_v9334_nn', '_v9334_tqliFirst', '_v9334_glNodes', '_v9334_chi2Nodes', '_v9334_fCrit', '_v9334_orExactApplies',
  '_v9334_orExactSpec', '_v9334_orExactPrep', '_v9334_orExactAt', '_v9334_orExactPower', '_v9321_gammaP', '_v9321_pchisq', '_v9321_ldchisq', '_v9321_qchisq', '_v9315_tQuantile', '_v9315_tCdf',
  '_v9276_orHillisValidate', '_v9336_orPsdJ', '_v9276_orHillisSolveN', '_v9334_stepUp', '_v9335_hillisCheck', '_v9330_cstatSE', '_v9330_cstatN'];
const VARIABLES = ['_V9276_LANCZOS_G7', '_V9330_OR', '_V9334_GQ', '_V9334_NN'];   // _V9334_GQ is declared together with _V9334_FC and _V9334_PREP
function load(file) {
  file = path.resolve(file || process.env.SCOPE_BUILD || 'pathology-ai-sample-size-calculator.html');
  const buf = fs.readFileSync(file), src = buf.toString('utf8');
  const grab = (n) => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('function ' + n + ' is not in ' + file); let d = 0, k = src.indexOf('{', i);
    for (; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) break; } } return src.slice(i, k + 1); };
  const grabVar = (n) => { const i = src.indexOf('var ' + n + ' '); if (i < 0) throw new Error('variable ' + n + ' is not in ' + file); return src.slice(i, src.indexOf(';', i) + 1); };
  const ver = /SCOPE_VERSION\s*=\s*["']([0-9.]+)["']/.exec(src);
  const ctx = { Math, Number, Map, Error, isFinite, Infinity, NaN, Object, Array, JSON, Float64Array, String, console };
  vm.createContext(ctx); vm.runInContext(VARIABLES.map(grabVar).join('\n') + '\n' + FUNCTIONS.map(grab).join('\n'), ctx);
  return { fn: ctx, version: ver ? ver[1] : null, sha256: crypto.createHash('sha256').update(buf).digest('hex'), file: file };
}
// one line per script in results/simulation-run-record.json: the build measured (SHA-256), the release, the date and the programs
function record(script, S, extra) {
  const f = path.resolve('validation/results/simulation-run-record.json'); let all = {}; try { all = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { all = {}; }
  all[script] = Object.assign({ scope_version: S.version, build_file: path.basename(S.file), build_sha256: S.sha256, run_utc: new Date().toISOString(), node: process.version }, extra || {});
  fs.writeFileSync(f, JSON.stringify(all, null, 1) + '\n');
}
module.exports = { load, record };
if (require.main === module) {
  const S = load(), calls = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const clean = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x)) ? null : x));
  const out = { version: S.version, sha256: S.sha256, file: path.basename(S.file), results: calls.map((c) => clean(S.fn[c.fn].apply(null, c.args))) };
  if (process.argv[3]) record(process.argv[3], S, { calls: calls.length });
  process.stdout.write(JSON.stringify(out));
}

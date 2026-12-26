#!/usr/bin/env node
// The language pages of a release, from a given English source and the translation memories, in one reusable chain (93.40 and later).
// It replaces work-2026-12-18b/integrate-r3.sh, which hard-coded the 93.39-r3 inputs, deleted its own work folder (evidence) at every
// run, re-ran the TM patchers and copied a patcher's units-shortage.mjs over the shared extractor. This chain:
//   - never writes its inputs (the English source and manual, the TM root, the additions, the release tree) and never deletes a folder:
//     a rebuilt site moves the previous one aside (<site>.prev-<time>); every command, exit status and cost is logged in <out>/steps.jsonl;
//   - runs no source patcher: the English source arrives with its fixes (#763, #767, #783 and the rest of the bundle); the only English
//     step is english-languages.mjs (D3: the selector, the language table and the hreflang alternates), a verification only when the
//     source already carries it;
//   - proves the TM patchers already applied instead of re-running them (#759: patch-terminology.v2 into a scratch copy must change
//     nothing; #760: its entries are ordinary units, which check-tm counts), and never touches scripts-v2/lib/units.mjs;
//   - merges the TM additions (merge-tm.mjs: a key is added, an identical entry skipped, a conflict stops), then the D1 panel sentence
//     (i18n-lang-selector/selector-messages-d1.mjs) and the keyed edits a person decided (--edits);
//   - translates only what each memory lacks, as the builder looks it up (a context variant first, the English compared after norm()),
//     under one cost ceiling for the whole run (--max-cost-usd, summed over every usage log of <out>).
//
//   node build-languages-93.40.mjs --source <English calculator> --manual <English manual> --release <release tree> --tms <TM root>
//        --out <work folder> [--langs es,it,fr,ja] [--add "<file with {lang}>"]... [--edits "<file with {lang}>"]...
//        [--stages english,tm,translate,review,manual,build,minify,verify] [--max-cost-usd 60] [--concurrency 5]
//        [--lang-tour "<dir with {lang}>"] [--privacy "<dir with {lang}>"] [--base URL] [--engines chromium,firefox,webkit] [--dry-run]
//
//   --tms       a folder with <lang>/<lang>.tm.json and <lang>.manual.tm.json (e.g. development-notes/internationalization/93.39-r3);
//               copied once into <out>/inputs/tm (read-only evidence) and <out>/<lang>/ (the working memories)
//   --add       TM additions merged into the page memory (a whole TM or { key: entry }); a path with {lang}; repeat for several;
//               "manual:<path>" merges into the manual memory instead
//   --edits     keyed edits ({ lang, edits: [{ key, before, after, why }] } or a list; "{lang}" allowed): applied after the additions
//   --out       a new folder, or an existing one of this script (stages resume; finished outputs are reused, never deleted)
// Stages (default: all, in this order):
//   english    en/switch.html and en/manual-switch.html (english-languages.mjs --langs en,<langs>), the catalogs of the page and the
//              manual (extract.mjs, no --freeze-words: an undecided single word stops the run for a person), the register sets
//   tm         the memories: copy, #759 no-op proof, additions, D1 sentence, edits; check-tm counts what is missing
//   translate  per language, the page units missing or stale (translate.mjs --keys) and the invalid ones (--retranslate --keys), then check-tm
//   review     review.mjs --scope changed twice, check-tm, qa-terms (each language)
//   manual     the manual memory: missing units (--doc manual --ref-tm), review twice, check-tm
//   privacy    #725: the privacy policy and terms of use against the release's English pages (translate --doc privacy, review, build-privacy)
//   build      make-site-tree.mjs --langs en,<langs> (no noindex: D1 publishes indexed) into <out>/site/scope
//   minify     minify-site.mjs: every manual minified (D11); every index.html checked against its readable page; the English
//              index.html against minify(source) of the release (D3)
//   verify     per language: parity-lang (60 designs), check-control-names, verify-760, active-formula-readers, formula-words-left, the
//              joiner scans, the glossary sweep, verify-build over http; then test-761 and test-lang-selector on the tree. One browser at a
//              time (at most two pages: --conc 1).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(HERE, '..');
const V2 = path.join(HERE, 'scripts-v2'), SEL = path.join(HERE, 'i18n-lang-selector');
const PW = path.join(REPO, 'test-suite', 'node_modules');
const W18 = path.join(HERE, 'work-2026-12-18b');
const TOOLS = {
  activeFormula: [path.join(W18, 'i767', 'tests', 'active-formula-readers.cjs')],
  verify760: [path.join(W18, 'plurals', 'astra', 'verify-760.cjs')],
  scanJoiners: [path.join(W18, 'plurals', 'joiners', 'scan-joiners.mjs')],
  joinerText: [path.join(W18, 'plurals', 'joiners', 'joiner-text-scan.cjs')],
  glossSweep: [path.join(W18, 'plurals', 'work', 'gloss-sweep.cjs')],
};
const tool = (k) => TOOLS[k].find((f) => fs.existsSync(f)) || null;
const argv = process.argv.slice(2);
const one = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const all = (k) => argv.flatMap((x, i) => (x === '--' + k ? [argv[i + 1]] : []));
const DRY = argv.includes('--dry-run');
const SRC = one('source'), MAN = one('manual'), REL = one('release'), TMS = one('tms'), OUT = one('out') && path.resolve(one('out'));
if (!SRC || !MAN || !REL || !TMS || !OUT) { console.error('usage: see the header (--source --manual --release --tms --out)'); process.exit(2); }
const LANGS = String(one('langs', 'es,it,fr,ja')).split(',').filter(Boolean);
const ALL = ['english', 'tm', 'translate', 'review', 'manual', 'privacy', 'build', 'minify', 'verify'];
const STAGES = one('stages') ? one('stages').split(',') : ALL;
for (const s of STAGES) if (!ALL.includes(s)) { console.error('unknown stage ' + s); process.exit(2); }
const BUDGET = +one('max-cost-usd', '60'), CONC = one('concurrency', '5'), BASE = one('base', null);
const ENGINES = one('engines', 'chromium,firefox,webkit');
for (const f of [SRC, MAN, path.join(REL, 'pathology-ai-sample-size-calculator.html')]) if (!fs.existsSync(f)) { console.error('missing ' + f); process.exit(2); }
for (const l of LANGS) for (const f of [`${l}.tm.json`, `${l}.manual.tm.json`]) if (!fs.existsSync(path.join(TMS, l, f))) { console.error('missing ' + path.join(TMS, l, f)); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const O = (...p) => path.join(OUT, ...p), L = (l, ...p) => O(l, ...p);
const EN = O('en', 'switch.html'), MEN = O('en', 'manual-switch.html'), CAT = O('work-en', 'catalog.en.json'), MCAT = O('work-manual', 'catalog.en.json');
const TMG = (l) => L(l, `${l}.tm.json`), MTMG = (l) => L(l, `${l}.manual.tm.json`);
const LANGARG = ['en', ...LANGS].join(',');
// --site-langs / --site-tms (93.40 re-release): the published languages the English source names (its table and hreflang), when this run
// translates only some of them; the english stage verifies the source against these, the other stages use --langs and --tms
const SITE_LANGARG = one('site-langs') ? ['en', ...String(one('site-langs')).split(',').filter((x) => x && x !== 'en')].join(',') : LANGARG;
const SITE_TMS = one('site-tms') || TMS;
const STEPS = O('steps.jsonl');
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
function log(o) { if (!DRY) fs.appendFileSync(STEPS, JSON.stringify(Object.assign({ at: new Date().toISOString() }, o)) + '\n'); }
function run(cmd, a, o = {}) {
  console.log('+ ' + [cmd, ...a].map((x) => (/\s/.test(x) ? JSON.stringify(x) : x)).join(' '));
  if (DRY) return { status: 0, stdout: '' };
  const t0 = Date.now();
  const r = spawnSync(cmd, a, { cwd: o.cwd || V2, encoding: 'utf8', maxBuffer: 1 << 28, env: Object.assign({}, process.env, { NODE_PATH: PW }), stdio: o.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  log({ cmd: [cmd, ...a].join(' '), exit: r.status, seconds: (Date.now() - t0) / 1000, stage: o.stage || null });
  if (r.status !== 0 && !o.allowFail) { if (o.capture) console.error((r.stderr || '') + (r.stdout || '').slice(-3000)); console.error(`stopped: ${path.basename(a[0] || cmd)} exited ${r.status}`); process.exit(1); }
  return r;
}
function runAsync(cmd, a, o = {}) {   // a test that needs this process's local server running
  console.log('+ ' + [cmd, ...a].join(' '));
  if (DRY) return Promise.resolve(0);
  const t0 = Date.now();
  return new Promise((res) => { const c = spawn(cmd, a, { cwd: o.cwd || V2, stdio: 'inherit', env: Object.assign({}, process.env, { NODE_PATH: PW }) }); c.on('exit', (code) => { log({ cmd: [cmd, ...a].join(' '), exit: code, seconds: (Date.now() - t0) / 1000, stage: o.stage || null }); res(code); }); });
}
// cost: the sum of every usage log this run wrote (translate.mjs and review.mjs log cost_usd per call)
function spent() {
  let s = 0;
  const walk = (d) => { for (const e of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) { const p = path.join(d, e.name); if (e.isDirectory() && !['site', 'inputs', 'en', 'work-en', 'work-manual'].includes(e.name) && !e.name.startsWith('site')) walk(p); else if (/^usage-.*\.jsonl$/.test(e.name)) for (const line of fs.readFileSync(p, 'utf8').split('\n')) { if (!line.trim()) continue; try { s += JSON.parse(line).cost_usd || 0; } catch (err) { /* a cut line */ } } } };
  walk(OUT); return s;
}
const left = () => Math.max(0, BUDGET - spent());
// what a memory lacks, as build.mjs looks it up (a context variant first, the English compared after norm()), and what fails the validator
async function gaps(cat, tmFile, lang) {
  const { ctxKeyOf, norm } = await import(path.join(V2, 'lib', 'units.mjs'));
  const { validateUnit } = await import(path.join(V2, 'lib', 'validate.mjs'));
  const units = JSON.parse(fs.readFileSync(cat, 'utf8')).units, tm = fs.existsSync(tmFile) ? JSON.parse(fs.readFileSync(tmFile, 'utf8')).units : {};
  const missing = [], invalid = [];
  for (const u of units) {
    const e = tm[ctxKeyOf(u)] || tm[u.key];
    if (!e || norm(e.en) !== norm(u.text)) { missing.push(u.key); continue; }
    if (validateUnit(u, e.tr, { lang }).length) invalid.push(u.key);
  }
  return { missing: [...new Set(missing)], invalid: [...new Set(invalid)], chars: units.filter((u) => missing.includes(u.key)).reduce((a, u) => a + u.text.length, 0) };
}
const report = fs.existsSync(O('report.json')) ? JSON.parse(fs.readFileSync(O('report.json'), 'utf8')) : { runs: [] };
const thisRun = { started: new Date().toISOString(), stages: STAGES, langs: LANGS, inputs: { source: path.resolve(SRC), manual: path.resolve(MAN), release: path.resolve(REL), tms: path.resolve(TMS), add: all('add'), edits: all('edits') }, budget_usd: BUDGET, spent_before_usd: spent(), languages: {} };
report.runs.push(thisRun);
const save = () => { if (!DRY) fs.writeFileSync(O('report.json'), JSON.stringify(report, null, 1)); };

for (const st of STAGES) {
  console.log(`\n== ${st}`);
  if (st === 'english') {
    fs.mkdirSync(O('en'), { recursive: true });
    const carries = fs.readFileSync(SRC, 'utf8').includes('<!-- scope-fix:lang-links ');
    // the pilot-provenance defaults come from the input memories (the working ones are made from the page's catalog, below); a later
    // change of a default's translation makes the site's English page differ from the source, which the minify stage reports
    const ea = ['english-languages.mjs', '--langs', SITE_LANGARG, '--tms', path.join(path.resolve(SITE_TMS), '{lang}', '{lang}.tm.json'), ...(BASE ? ['--base', BASE] : [])];
    if (carries) {   // the source already carries D3: verify it, then use it as it is
      run('node', [...ea, '--verify', '--calculator', SRC, '--manual', MAN], { stage: st });
      if (!DRY) { fs.copyFileSync(SRC, EN); fs.copyFileSync(MAN, MEN); }
    } else run('node', [...ea, '--calculator', SRC, EN, '--manual', MAN, MEN], { stage: st });
    run('node', ['check-scripts.mjs', EN], { stage: st });
    const ex = run('node', ['extract.mjs', EN, O('work-en')], { stage: st, capture: true });
    // extract.mjs (no --freeze-words) reports the capitalized single words lib/single-words.json does not decide: a person decides them
    if (!DRY) { const n = (/"undecided_single_words":\s*(\d+)/.exec(ex.stdout || '') || [])[1]; if (n == null || +n > 0) { console.error('undecided single words (decide them in scripts-v2/lib/single-words.json): ' + (fs.existsSync(O('work-en', 'undecided-single-words.json')) ? fs.readFileSync(O('work-en', 'undecided-single-words.json'), 'utf8') : '(count not reported)')); process.exit(1); } }
    run('node', ['register-sets.mjs', EN, O('work-en')], { stage: st });
    run('node', ['extract.mjs', MEN, O('work-manual')], { stage: st });
    // #725: the site's English privacy policy and terms of use as the release renders them (integrations/listing), one catalog for both
    const PS = path.join(REL, 'integrations', 'listing');
    if (fs.existsSync(path.join(PS, 'privacy-policy.html'))) run('node', ['extract-privacy.mjs', path.join(PS, 'privacy-policy.html'), path.join(PS, 'terms-of-use.html'), O('work-privacy')], { stage: st });
  } else if (st === 'tm') {
    // 1. the input memories, copied once (evidence), then the working copies
    for (const l of LANGS) {
      const inDir = O('inputs', 'tm', l);
      if (!fs.existsSync(inDir) && !DRY) { fs.mkdirSync(inDir, { recursive: true }); for (const f of fs.readdirSync(path.join(TMS, l)).filter((x) => /\.tm\.json$/.test(x))) fs.copyFileSync(path.join(TMS, l, f), path.join(inDir, f)); }
      if (!DRY && !fs.existsSync(TMG(l))) { fs.mkdirSync(L(l), { recursive: true }); for (const f of fs.readdirSync(inDir)) fs.copyFileSync(path.join(inDir, f), L(l, f)); }
    }
    // 2. #759: its terminology records must already be in the memories (a scratch run changes nothing)
    const t759 = path.join(W18, 'plurals', 'review', '759');
    const spec759 = (() => { try { return JSON.stringify(JSON.parse(fs.readFileSync(path.join(t759, 'terminology-all.json'), 'utf8'))); } catch (e) { return ''; } })();
    const in759 = LANGS.filter((l) => spec759.includes(`"${l}"`));   // #759 records exist only for the languages of its spec (es, it, fr, ja); uk NEEDS N2
    if (!in759.length) console.log('  #759: no terminology records for ' + LANGS.join(',') + ' (a language added after #759): check skipped');
    if (in759.length && fs.existsSync(path.join(t759, 'patch-terminology.v2.cjs'))) {
      const scratch = O('evidence', '759-noop-' + stamp());
      const r = run('node', [path.join(t759, 'patch-terminology.v2.cjs'), '--spec', path.join(t759, 'terminology-all.json'), '--input', O('inputs', 'tm'), '--output', scratch], { capture: true, allowFail: true, stage: st, cwd: t759 });
      if (!DRY) {
        const j = (() => { try { const o = r.stdout || ''; return JSON.parse(o.slice(o.indexOf('{'))); } catch (e) { return null; } })();   // its report is one JSON object
        if (j) delete j.evidence;
        thisRun.tm759 = j || { error: (r.stderr || '').slice(0, 500) };
        if (!j || j.changed !== 0) { console.error('#759: the terminology records are not all in the input memories (changed ' + (j && j.changed) + '): apply them first (patch-terminology.v2.cjs), deliberately'); process.exit(1); }
        console.log(`  #759: ${j.alreadyApplied} records already applied, 0 to change (no-op)`);
      }
    }
    // 3. additions, 4. the D1 sentence, 5. keyed edits; each into a new file, then promoted (the previous kept as .before-<step>)
    const promote = (file, next, why) => { if (DRY) return; const strip = (t) => t.replace(/"updated_at": "[^"]*",?\n?/, ''); if (strip(fs.readFileSync(file, 'utf8')) === strip(fs.readFileSync(next, 'utf8'))) { fs.rmSync(next); return; } fs.renameSync(file, file.replace(/\.json$/, `.before-${why}-${stamp()}.json`)); fs.renameSync(next, file); };
    for (const l of LANGS) {
      for (const spec of all('add')) {
        const manual = spec.startsWith('manual:'), f = (manual ? spec.slice(7) : spec).replace(/\{lang\}/g, l);
        if (!fs.existsSync(f)) { console.log(`  ${l}: no additions file ${f}`); continue; }
        const target = manual ? MTMG(l) : TMG(l), next = target + '.next.json';
        run('node', ['merge-tm.mjs', '--into', target, '--from', f, '--out', next, '--report', L(l, `merge-${path.basename(f, '.json')}-${stamp()}.json`)], { stage: st });
        promote(target, next, 'add');
      }
    }
    const d1Root = O('tm-d1-' + stamp());
    // the D1 panel sentence: written into a copy of the working memories (the whole root, then promoted per file)
    const workRoot = O('evidence', 'tm-root-' + stamp());
    if (!DRY) { for (const l of LANGS) { fs.mkdirSync(path.join(workRoot, l), { recursive: true }); fs.copyFileSync(TMG(l), path.join(workRoot, l, `${l}.tm.json`)); fs.copyFileSync(MTMG(l), path.join(workRoot, l, `${l}.manual.tm.json`)); } }
    run('node', [path.join(SEL, 'selector-messages-d1.mjs'), '--page', EN, '--manual', MEN, '--tms', workRoot, '--out', d1Root, '--langs', LANGS.join(',')], { stage: st, cwd: SEL });
    if (!DRY) for (const l of LANGS) for (const [f, t] of [[`${l}.tm.json`, TMG(l)], [`${l}.manual.tm.json`, MTMG(l)]]) { const n = path.join(d1Root, l, f); if (fs.readFileSync(n, 'utf8') !== fs.readFileSync(t, 'utf8')) { fs.copyFileSync(n, t + '.next.json'); promote(t, t + '.next.json', 'd1'); } }
    for (const l of LANGS) for (const spec of all('edits')) {
      const f = spec.replace(/\{lang\}/g, l); if (!fs.existsSync(f)) continue;
      for (const target of [TMG(l), MTMG(l)]) {
        const ed = JSON.parse(fs.readFileSync(f, 'utf8')); const list = Array.isArray(ed) ? ed : ed.edits; const doc = ed.doc || 'page';
        if ((doc === 'manual') !== (target === MTMG(l))) continue;
        if (!Array.isArray(ed) && ed.lang && ed.lang !== l) continue;
        if (!list || !list.length) continue;
        const next = target + '.next.json';
        run('node', ['merge-tm.mjs', '--into', target, '--edits', f, '--out', next, '--report', L(l, `edits-${path.basename(f, '.json')}-${stamp()}.json`)], { stage: st });
        promote(target, next, 'edits');
      }
    }
    for (const l of LANGS) if (!DRY) {
      const g = await gaps(CAT, TMG(l), l), m = await gaps(MCAT, MTMG(l), l);
      thisRun.languages[l] = Object.assign(thisRun.languages[l] || {}, { page_missing: g.missing.length, page_invalid: g.invalid.length, page_missing_chars: g.chars, manual_missing: m.missing.length, manual_invalid: m.invalid.length });
      console.log(`  ${l}: page ${g.missing.length} missing (${g.chars} characters), ${g.invalid.length} invalid; manual ${m.missing.length} missing, ${m.invalid.length} invalid`);
    }
    save();
  } else if (st === 'translate' || st === 'manual') {
    const doc = st === 'manual' ? 'manual' : 'page';
    for (const l of LANGS) {
      const cat = doc === 'manual' ? MCAT : CAT, tm = doc === 'manual' ? MTMG(l) : TMG(l);
      const g = DRY ? { missing: ['?'], invalid: [] } : await gaps(cat, tm, l);
      const extra = doc === 'manual' ? ['--doc', 'manual', '--ref-tm', TMG(l)] : [];
      const lg = L(l, `usage-translate${doc === 'manual' ? '-manual' : ''}-${l}.jsonl`);
      for (const [kind, keys] of [['missing', g.missing], ['invalid', g.invalid]]) {
        if (!keys.length) continue;
        if (left() <= 0.5) { console.error(`cost ceiling reached ($${spent().toFixed(2)} of $${BUDGET}): stopped before ${l} ${doc} ${kind}`); save(); process.exit(1); }
        const kf = L(l, `keys-${doc}-${kind}-${stamp()}.json`); if (!DRY) fs.writeFileSync(kf, JSON.stringify(keys));
        run('node', ['translate.mjs', '--catalog', cat, '--lang', l, '--tm', tm, '--keys', kf, '--concurrency', CONC, '--log', lg, '--max-cost-usd', left().toFixed(2), ...(kind === 'invalid' ? ['--retranslate'] : []), ...extra], { stage: st });
      }
      if (doc === 'manual') for (let i = 0; i < 2; i++) { if (left() <= 0.5) break; run('node', ['review.mjs', '--catalog', MCAT, '--lang', l, '--tm', tm, '--scope', 'changed', '--concurrency', CONC, '--log', L(l, `usage-review-manual-${l}.jsonl`)], { stage: st }); }
      run('node', ['check-tm.mjs', '--catalog', cat, '--tm', tm, '--lang', l, '--out', L(l, `check-tm-${doc}.json`)], { stage: st, allowFail: true });
      thisRun.languages[l] = Object.assign(thisRun.languages[l] || {}, { [`${doc}_cost_after_usd`]: +spent().toFixed(2) });
    }
    save();
  } else if (st === 'review') {
    for (const l of LANGS) {
      for (let i = 0; i < 2; i++) { if (left() <= 0.5) { console.error('cost ceiling reached: review stopped'); save(); process.exit(1); } run('node', ['review.mjs', '--catalog', CAT, '--lang', l, '--tm', TMG(l), '--scope', 'changed', '--concurrency', CONC, '--log', L(l, `usage-review-${l}.jsonl`)], { stage: st }); }
      run('node', ['check-tm.mjs', '--catalog', CAT, '--tm', TMG(l), '--lang', l, '--out', L(l, 'check-tm-page.json')], { stage: st, allowFail: true });
      run('node', ['qa-terms.mjs', '--tm', TMG(l), '--termbase', path.join(V2, 'termbase', l + '.json'), '--out', L(l, `qa-terms-${l}.json`)], { stage: st, allowFail: true });
    }
    save();
  } else if (st === 'privacy') {
    // #725: the privacy policy and terms of use per language, against the release's English pages (the deployment refuses a translation
    // made for other analytics choices): reference labels, the missing units, one review, check-tm, the two pages
    const PS = path.join(REL, 'integrations', 'listing'), PCAT = O('work-privacy', 'catalog.en.json'), I18N = path.join(REL, 'mcp', 'deploy', 'site-analytics', 'i18n');
    if (!DRY && !fs.existsSync(PCAT)) { console.error('no privacy catalog: run the english stage on a release with integrations/listing/privacy-policy.html'); process.exit(1); }
    for (const l of LANGS) {
      const ptm = L(l, `${l}.privacy.tm.json`), ref = L(l, `${l}.privacy-ref.json`);
      run('node', ['make-privacy-ref.mjs', '--lang', l, '--i18n', I18N, '--offers', path.join(V2, 'lib', 'lang-offers.json'), '--page-tm', TMG(l), '--out', ref], { stage: st });
      const g = DRY ? { missing: ['?'], invalid: [] } : await gaps(PCAT, ptm, l);
      for (const [kind, keys] of [['missing', g.missing], ['invalid', g.invalid]]) {
        if (!keys.length) continue;
        if (left() <= 0.5) { console.error('cost ceiling reached: privacy stopped'); save(); process.exit(1); }
        const kf = L(l, `keys-privacy-${kind}-${stamp()}.json`); if (!DRY) fs.writeFileSync(kf, JSON.stringify(keys));
        run('node', ['translate.mjs', '--catalog', PCAT, '--lang', l, '--tm', ptm, '--keys', kf, '--doc', 'privacy', '--ref-tm', ref, '--concurrency', CONC, '--log', L(l, `usage-translate-privacy-${l}.jsonl`), '--max-cost-usd', left().toFixed(2), ...(kind === 'invalid' ? ['--retranslate'] : [])], { stage: st });
      }
      if (left() > 0.5) run('node', ['review.mjs', '--catalog', PCAT, '--lang', l, '--tm', ptm, '--scope', 'changed', '--concurrency', CONC, '--log', L(l, `usage-review-privacy-${l}.jsonl`)], { stage: st });
      run('node', ['check-tm.mjs', '--catalog', PCAT, '--tm', ptm, '--lang', l, '--out', L(l, 'check-tm-privacy.json')], { stage: st, allowFail: true });
      for (const [s0, o] of [['privacy-policy.html', 'privacy.html'], ['terms-of-use.html', 'terms.html']]) run('node', ['build-privacy.mjs', '--source', path.join(PS, s0), '--lang', l, '--tm', ptm, '--out', L(l, 'privacy-build', o)], { stage: st });
    }
    save();
  } else if (st === 'build') {
    const site = O('site', 'scope');
    if (fs.existsSync(O('site')) && !DRY) fs.renameSync(O('site'), O('site.prev-' + stamp()));   // the previous build is kept
    const tourArgs = one('lang-tour') ? ['--lang-tour', one('lang-tour')] : [];
    const privArgs = one('privacy') ? ['--privacy', one('privacy')] : (LANGS.every((l) => fs.existsSync(L(l, 'privacy-build', 'privacy.html'))) ? ['--privacy', O('{lang}', 'privacy-build')] : []);
    const pubArgs = ['--publish', LANGS.join(',')];   // D1: every built language is published (mcp404's builder patch: languages.json)
    run('node', ['make-site-tree.mjs', '--langs', LANGARG, '--work', OUT, '--source', EN, '--manual', MEN, '--repo', path.resolve(REL), '--out', site, ...(BASE ? ['--base', BASE] : []), ...tourArgs, ...privArgs, ...pubArgs], { stage: st });
  } else if (st === 'minify') {
    run('node', ['minify-site.mjs', O('site', 'scope'), '--keep-readable', O('site-readable-manuals'), ...(fs.existsSync(path.join(REL, 'index.html')) ? ['--release-index', path.join(REL, 'index.html')] : [])], { stage: st, allowFail: true });
  } else if (st === 'verify') {
    const site = O('site', 'scope'), V = (...p) => O('verify', ...p);
    const enPage = path.join(site, 'pathology-ai-sample-size-calculator.html');
    const page = (l) => path.join(site, l, `pathology-ai-sample-size-calculator.${l}.html`);
    const res = thisRun.verify = {};
    for (const l of LANGS) {
      const r = res[l] = {};
      r.parity = run('node', ['tests/parity-lang.cjs', EN, page(l), V(l, 'parity'), '--lang', l, '--liveci', '0', '--conc', '1'], { stage: st, allowFail: true }).status;
      r.controlNames = run('node', ['check-control-names.mjs', '--english', EN, '--page', page(l), '--lang', l, '--tm', TMG(l), '--manual-tm', MTMG(l), '--out', V(l, 'control-names.json')], { stage: st, allowFail: true }).status;
      if (tool('activeFormula')) r.activeFormula = run('node', [tool('activeFormula'), EN, page(l), V(l, 'active-formula-readers.json'), '--conc', '1'], { stage: st, allowFail: true }).status;
      r.formulaWordsLeft = run('node', ['tests/formula-words-left.cjs', EN, page(l), V(l, 'formula-words-left.json'), '--conc', '1'], { stage: st, allowFail: true }).status;
      if (tool('joinerText')) r.joinerText = run('node', [tool('joinerText'), page(l), V(l, 'joiner-text.json'), '--lang', l, '--conc', '1'], { stage: st, allowFail: true }).status;
      if (tool('glossSweep')) r.glossSweep = run('node', [tool('glossSweep'), EN, page(l), V(l, 'gloss-sweep'), '--conc', '1'], { stage: st, allowFail: true }).status;
      save();
    }
    if (tool('scanJoiners')) res.scanJoiners = run('node', [tool('scanJoiners'), EN, V2], { stage: st, allowFail: true }).status;
    if (tool('verify760')) res.verify760 = run('node', [tool('verify760'), V('verify-760.json'), 'en:' + EN, ...LANGS.map((l) => `${l}:${page(l)}`)], { stage: st, allowFail: true }).status;
    // over http: verify-build per language (this process serves the tree at /scope/)
    if (!DRY) {
      const req = createRequire(import.meta.url);
      const { serve } = req(path.join(SEL, 'tests', 'serve.cjs'));
      const s = await serve(site, { prefix: '/scope/' });
      try { for (const l of LANGS) res[l].verifyBuild = await runAsync('node', ['verify-build.cjs', s.url, l, V(l, 'verify-build')], { stage: st }); } finally { await s.close(); }
    } else for (const l of LANGS) console.log(`+ node verify-build.cjs <served ${site} at /scope/> ${l} ${V(l, 'verify-build')}`);
    res.test761 = run('node', [path.join(SEL, 'tests', 'test-761.cjs'), site, V('test-761'), '--engines', ENGINES], { stage: st, allowFail: true, cwd: SEL }).status;
    res.testLangSelector = run('node', [path.join(SEL, 'tests', 'test-lang-selector.cjs'), site, V('test-lang-selector'), '--engines', ENGINES], { stage: st, allowFail: true, cwd: SEL }).status;
    save();
  }
}
thisRun.finished = new Date().toISOString(); thisRun.spent_after_usd = DRY ? null : +spent().toFixed(2);
save();
console.log(`\ndone: ${STAGES.join(', ')}${DRY ? ' (dry run)' : `; model cost of the work folder so far $${spent().toFixed(2)} of $${BUDGET}`}`);

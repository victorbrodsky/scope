#!/usr/bin/env node
// One language of S.C.O.P.E., end to end, with the same steps the 93.39 runs of es, it, fr and ja took (#748, #751).
// It stops before anything that spends ElevenLabs credits: the audio is made only after a person approves the narration
// (tour-i18n/generate-approved-audio.mjs).
//
//   node run-language.mjs --lang de --work <work folder> --release <tree of the English release> [--stages ...] [--concurrency 5] [--dry-run]
//
//   --work      the translation work folder: <work>/en/ (the English working copies), <work>/<lang>/ (TMs, logs), <work>/<lang>-tour/
//   --release   the release's tree (its pathology-ai-sample-size-calculator.html, manual/, tour/); e.g. a worktree of the release tag
//   --stages    any of: english, gate, translate, review, manual, privacy, tour, site, verify (default: all, in this order)
//   --applied   the fixes of the pre-internationalization bundle (pre-i18n-fixes/apply-pre-i18n-fixes.mjs) that the release already
//               carries, e.g. --applied all or --applied readiness,num-hook,tour-loader,manual-toc,manual-rn-file,tour-notice: their steps
//               of the English chain are skipped. The markers (scope-fix:<id>) are also detected without the option; an id given as
//               applied whose marker the release's file does not carry stops the run (a contradiction)
//   --privacy-src  the folder of the English privacy-policy.html and terms-of-use.html as #725 renders them (integrations/listing of a
//               checkout with #725 applied; default <release>/integrations/listing)
//   --banner-i18n  the consent banner's texts of #725 (mcp/deploy/site-analytics/i18n of that checkout; default
//               <release>/mcp/deploy/site-analytics/i18n): their button labels travel with the privacy translation
//
// Stages:
//   english    the English working copy: the i18n readiness patch (i18n-readiness/patch-i18n-readiness.mjs, until the source carries it),
//              then the number format (i18n-number-format), the language selector on the page and on the manual (after the manual
//              readiness patch), the tour loader (i18n-lang-selector/patch-lang-selector.mjs, which replaces
//              scripts-v2/add-switcher.mjs); the catalogs of the page and the manual (extract.mjs), and the page's register sets
//              (register-sets.mjs: the methods paragraph, for languages whose termbase gives it its own register).
//              Once per release, shared by every language.
//   gate       the free pseudo build of the language and the 60-design parity: every number and state must be identical (exit 1 if not)
//   translate  the page's missing units (translate.mjs), then check-tm (needs scripts-v2/termbase/<lang>.json: terms, style, keep,
//              sources and resources, researched and written first; see the termbases of es, it, fr and ja)
//   review     two review passes (the second takes only what is blocked or unchecked), check-tm, qa-terms
//   manual     the manual: translation with the page's control names (--doc manual --ref-tm), two review passes, check-tm
//   tour       the tour's text: translate, sheet, narration-text, then the text-only tour file (json with --backend none); no speech
//   site       the /scope/ folder with English and this language (make-site-tree.mjs), in <work>/<lang>/site-check
//   verify     the 60-design parity of the built page, and the text-only tour check over http
// After "site", read <work>/<lang>-tour/human-readable-narration.<lang>.txt and the parity leftovers, look at the screenshots of
// verify-build.cjs, then approve the narration and make the audio:
//   node tour-i18n/generate-approved-audio.mjs --input <release>/tour --output <work>/<lang>-tour --approve <lang> --by "<name>"
//   node tour-i18n/generate-approved-audio.mjs --input <release>/tour --output <work>/<lang>-tour --lang <lang> --voice-test
//   node tour-i18n/generate-approved-audio.mjs --input <release>/tour --output <work>/<lang>-tour --lang <lang> --full --voice <lang>=<id>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { detect as detectFixes, parseIds, contradictions, IDS as FIX_IDS } from './pre-i18n-fixes/markers.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const V2 = path.join(HERE, 'scripts-v2'), TOUR = path.join(HERE, 'tour-i18n'), READY = path.join(HERE, 'i18n-readiness');
const SELECTOR = path.join(HERE, 'i18n-lang-selector', 'patch-lang-selector.mjs');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const LANG = args.lang, WORK = args.work && path.resolve(args.work), REL = args.release && path.resolve(args.release);
if (!LANG || !WORK || !REL) { console.error('usage: node run-language.mjs --lang <code> --work <dir> --release <tree> [--stages a,b] [--concurrency 5] [--dry-run]'); process.exit(2); }
const ALL = ['english', 'gate', 'translate', 'review', 'manual', 'privacy', 'tour', 'site', 'verify'];
const stages = args.stages ? String(args.stages).split(',') : ALL;
const CONC = String(args.concurrency || 5), DRY = !!args['dry-run'];
// the pre-internationalization fixes the release carries (93.39 re-released with the bundle): given (--applied) and detected (markers)
let APPLIED = [];
try { APPLIED = parseIds(args.applied); } catch (e) { console.error(e.message); process.exit(2); }
const relText = (p) => { const f = path.join(REL, p); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
const RELTEXTS = { calculator: relText('pathology-ai-sample-size-calculator.html'), manual: relText('manual/index.html'), tour: relText('tour/scope-tour.src.js') };
{
  const bad = contradictions(APPLIED, RELTEXTS);
  if (bad.length) { console.error('--applied contradicts the release:\n  ' + bad.join('\n  ')); process.exit(2); }
}
const FIXED = detectFixes(RELTEXTS);   // { id: true | false | null (file absent) }
const fixed = (id) => FIXED[id] === true;
console.log('pre-i18n fixes in the release: ' + (FIX_IDS.filter(fixed).join(', ') || 'none'));
const PW = path.resolve(HERE, '..', 'test-suite', 'node_modules');
const L = (p) => path.join(WORK, LANG, p), EN = (p) => path.join(WORK, 'en', p);
const SWITCH = EN('switch.html'), MSWITCH = EN('manual-switch.html'), CAT = path.join(WORK, 'work-en', 'catalog.en.json'), MCAT = path.join(WORK, 'work-manual', 'catalog.en.json');
// #725: the site's privacy policy and terms of use, the third document type (one catalog for both pages, one TM per language)
const PSRC = path.resolve(args['privacy-src'] || path.join(REL, 'integrations', 'listing')), PCAT = path.join(WORK, 'work-privacy', 'catalog.en.json');
const BI18N = path.resolve(args['banner-i18n'] || path.join(REL, 'mcp', 'deploy', 'site-analytics', 'i18n'));
function run(cmd, a, opts = {}) {
  console.log('+ ' + [cmd, ...a].join(' '));
  if (DRY) return 0;
  const r = spawnSync(cmd, a, { stdio: 'inherit', cwd: opts.cwd || V2, env: Object.assign({}, process.env, { NODE_PATH: PW }) });
  if (r.status !== 0 && !opts.allowFail) { console.error(`stopped: ${cmd} ${a[0]} exited ${r.status}`); process.exit(1); }
  return r.status;
}
const missingKeys = (cat, tm, out) => {
  const c = JSON.parse(fs.readFileSync(cat, 'utf8')).units, t = fs.existsSync(tm) ? JSON.parse(fs.readFileSync(tm, 'utf8')).units : {};
  const keys = c.filter((u) => !t[u.key] || t[u.key].en !== u.text).map((u) => u.key); fs.writeFileSync(out, JSON.stringify(keys)); return keys.length;
};
fs.mkdirSync(path.join(WORK, LANG), { recursive: true });
if (!fs.existsSync(path.join(V2, 'termbase', LANG + '.json')) && stages.some((s) => ['translate', 'review', 'manual', 'tour'].includes(s))) {
  console.error(`no termbase: write scripts-v2/termbase/${LANG}.json first (terms with sources, style, keep, resources: offer/go/no, pctUnitWords, labels), then pilot about 40 units and read them`);
  process.exit(2);
}
for (const st of stages) {
  console.log(`\n== ${LANG}: ${st}`);
  if (st === 'english') {
    fs.mkdirSync(path.join(WORK, 'en'), { recursive: true });
    fs.copyFileSync(path.join(REL, 'pathology-ai-sample-size-calculator.html'), EN('source.html'));
    fs.copyFileSync(path.join(REL, 'manual', 'index.html'), EN('manual-source.html'));
    const ready = fs.readFileSync(EN('source.html'), 'utf8').includes('#748 i18n readiness') ? EN('source.html') : EN('source-748.html');
    // a release that carries other fixes of the bundle (not this one) is no longer the 93.39 base the patch checks by its hash
    const anyBase = /scope-fix:/.test(fs.readFileSync(EN('source.html'), 'utf8')) ? ['--any-base'] : [];
    if (ready !== EN('source.html')) run('node', [path.join(READY, 'patch-i18n-readiness.mjs'), EN('source.html'), ready, ...anyBase]);
    // the English chain (each patch refuses on an anchor mismatch and is a no-op on its own output): readiness (#752) -> number format
    // (fr/it, i18n-number-format) -> language selector -> tour loader (no tour probe from a lone saved copy, tour-audio-toast);
    // the manual: manual readiness (closed table-of-contents links) -> language selector
    // a step whose fix the release already carries (pre-i18n bundle) is skipped: its input is copied to its output
    const step = (id, a) => { if (fixed(id)) { console.log(`  skipped (the release carries scope-fix:${id}): ${path.basename(a[0])}`); if (!DRY) fs.copyFileSync(a[1], a[2]); } else run('node', a); };
    step('num-hook', [path.join(HERE, 'i18n-number-format', 'patch-number-format.mjs'), ready, EN('source-num.html')]);
    run('node', [SELECTOR, '--calculator', EN('source-num.html'), EN('switch-noloader.html'), '--langs', 'en,' + LANG]);
    step('tour-loader', [path.join(HERE, 'tour-audio-toast', 'patch-calculator-tour-loader.mjs'), EN('switch-noloader.html'), SWITCH]);
    step('manual-toc', [path.join(READY, 'patch-manual-readiness.mjs'), EN('manual-source.html'), EN('manual-ready.html')]);
    run('node', [SELECTOR, '--manual', EN('manual-ready.html'), MSWITCH, '--langs', 'en,' + LANG]);
    run('node', ['check-scripts.mjs', SWITCH]);
    run('node', ['extract.mjs', SWITCH, path.join(WORK, 'work-en'), '--freeze-words']);
    run('node', ['register-sets.mjs', SWITCH, path.join(WORK, 'work-en')]);   // the methods paragraph's own register (termbase "registers")
    run('node', ['extract.mjs', MSWITCH, path.join(WORK, 'work-manual')]);
    // #725: the English privacy policy and terms of use, as the site serves them; one catalog for the two (their texts share one TM)
    if (fs.existsSync(path.join(PSRC, 'privacy-policy.html'))) {
      fs.copyFileSync(path.join(PSRC, 'privacy-policy.html'), EN('privacy-source.html'));
      fs.copyFileSync(path.join(PSRC, 'terms-of-use.html'), EN('terms-source.html'));
      run('node', ['extract-privacy.mjs', EN('privacy-source.html'), EN('terms-source.html'), path.join(WORK, 'work-privacy')]);
    } else console.log(`  no ${path.join(PSRC, 'privacy-policy.html')}: the privacy stage has no source (apply #725 to the checkout first)`);
  } else if (st === 'gate') {
    run('node', ['build.mjs', '--source', SWITCH, '--lang', LANG, '--pseudo', '--no-minify', '--replace', '--out', L('pseudo'), '--langs', 'en,' + LANG]);
    run('node', ['check-scripts.mjs', L(`pseudo/pathology-ai-sample-size-calculator.${LANG}.html`)]);
    run('node', ['tests/parity-lang.cjs', SWITCH, L(`pseudo/pathology-ai-sample-size-calculator.${LANG}.html`), L('parity-pseudo'), '--lang', LANG, '--liveci', '0', '--conc', '3']);
  } else if (st === 'translate') {
    const n = DRY ? '?' : missingKeys(CAT, L(`${LANG}.tm.json`), L('keys-missing.json'));
    console.log(`  ${n} units to translate`);
    if (n !== 0) run('node', ['translate.mjs', '--catalog', CAT, '--lang', LANG, '--tm', L(`${LANG}.tm.json`), '--keys', L('keys-missing.json'), '--concurrency', CONC, '--log', L(`usage-translate-${LANG}.jsonl`)]);
    run('node', ['check-tm.mjs', '--catalog', CAT, '--tm', L(`${LANG}.tm.json`), '--lang', LANG, '--out', L('check-tm.json')]);
  } else if (st === 'review') {
    for (let i = 0; i < 2; i++) run('node', ['review.mjs', '--catalog', CAT, '--lang', LANG, '--tm', L(`${LANG}.tm.json`), '--scope', 'changed', '--concurrency', CONC, '--log', L(`usage-review-${LANG}.jsonl`)]);
    run('node', ['check-tm.mjs', '--catalog', CAT, '--tm', L(`${LANG}.tm.json`), '--lang', LANG]);
    run('node', ['qa-terms.mjs', '--tm', L(`${LANG}.tm.json`), '--termbase', path.join(V2, 'termbase', LANG + '.json'), '--out', L(`qa-terms-${LANG}.json`)], { allowFail: true });
  } else if (st === 'manual') {
    run('node', ['translate.mjs', '--catalog', MCAT, '--lang', LANG, '--tm', L(`${LANG}.manual.tm.json`), '--doc', 'manual', '--ref-tm', L(`${LANG}.tm.json`), '--concurrency', CONC, '--log', L(`usage-translate-manual-${LANG}.jsonl`)]);
    for (let i = 0; i < 2; i++) run('node', ['review.mjs', '--catalog', MCAT, '--lang', LANG, '--tm', L(`${LANG}.manual.tm.json`), '--scope', 'changed', '--concurrency', CONC, '--log', L(`usage-review-manual-${LANG}.jsonl`)]);
    run('node', ['check-tm.mjs', '--catalog', MCAT, '--tm', L(`${LANG}.manual.tm.json`), '--lang', LANG]);
  } else if (st === 'privacy') {
    // #725: the privacy policy and terms of use in this language: translation (the calculator's control names travel with each batch),
    // one review pass, the check, then the two pages (build-privacy.mjs), which make-site-tree.mjs --privacy places at <lang>/
    if (!fs.existsSync(PCAT) && !DRY) { console.error('no privacy catalog: run the english stage with --privacy-src first'); process.exit(1); }
    run('node', ['make-privacy-ref.mjs', '--lang', LANG, '--i18n', BI18N, '--offers', path.join(V2, 'lib', 'lang-offers.json'), '--page-tm', L(`${LANG}.tm.json`), '--out', L(`${LANG}.privacy-ref.json`)]);
    run('node', ['translate.mjs', '--catalog', PCAT, '--lang', LANG, '--tm', L(`${LANG}.privacy.tm.json`), '--doc', 'privacy', '--ref-tm', L(`${LANG}.privacy-ref.json`), '--concurrency', CONC, '--log', L(`usage-translate-privacy-${LANG}.jsonl`)]);
    // the review needs the language's termbase (scripts-v2/termbase/<lang>.json); without one the pages are built as drafts
    const reviewed = fs.existsSync(path.join(V2, 'termbase', LANG + '.json'));
    if (reviewed) run('node', ['review.mjs', '--catalog', PCAT, '--lang', LANG, '--tm', L(`${LANG}.privacy.tm.json`), '--scope', 'changed', '--concurrency', CONC, '--log', L(`usage-review-privacy-${LANG}.jsonl`)]);
    else console.log(`  no termbase for ${LANG}: the privacy pages are built as drafts (not reviewed)`);
    run('node', ['check-tm.mjs', '--catalog', PCAT, '--tm', L(`${LANG}.privacy.tm.json`), '--lang', LANG]);
    for (const [s, o] of [['privacy-source.html', 'privacy.html'], ['terms-source.html', 'terms.html']]) run('node', ['build-privacy.mjs', '--source', EN(s), '--lang', LANG, '--tm', L(`${LANG}.privacy.tm.json`), '--out', L(path.join('privacy-build', o)), ...(reviewed ? [] : ['--draft'])]);
  } else if (st === 'tour') {
    const page = L(`site-check/${LANG}/pathology-ai-sample-size-calculator.${LANG}.html`);
    const pageArgs = ['--page-tm', L(`${LANG}.tm.json`)].concat(fs.existsSync(page) ? ['--page-html', page] : []);
    const base = ['tour-i18n.mjs', '--input', path.join(REL, 'tour'), '--output', path.join(WORK, LANG + '-tour'), '--lang', LANG];
    run('node', [...base, '--stages', 'translate,sheet,narration-text', ...pageArgs], { cwd: TOUR });
    run('node', [...base, '--backend', 'none', '--stages', 'json', ...pageArgs], { cwd: TOUR });
  } else if (st === 'site') {
    const fixArgs = FIX_IDS.filter(fixed).length ? ['--applied', FIX_IDS.filter(fixed).join(',')] : [];
    run('node', ['make-site-tree.mjs', '--langs', 'en,' + LANG, '--work', WORK, '--source', SWITCH, '--manual', MSWITCH, '--repo', REL, '--out', L('site-check/scope').replace(/\/scope$/, ''), '--lang-tour', path.join(WORK, '{lang}-tour'), '--privacy', path.join(WORK, '{lang}', 'privacy-build'), '--replace', ...fixArgs]);
  } else if (st === 'verify') {
    run('node', ['tests/parity-lang.cjs', SWITCH, L(`site-check/${LANG}/pathology-ai-sample-size-calculator.${LANG}.html`), L('parity'), '--lang', LANG, '--liveci', '0', '--conc', '3'], { allowFail: true });
    const served = path.join(WORK, LANG, 'served');
    if (!DRY) { fs.rmSync(served, { recursive: true, force: true }); fs.mkdirSync(served, { recursive: true }); fs.cpSync(L('site-check'), path.join(served, 'scope'), { recursive: true }); }
    run('node', ['tests/text-only-tour-check.cjs', served, LANG, L('tour-check')], { cwd: TOUR, allowFail: true });
    console.log(`  next: serve ${served} (the page at /scope/), run verify-build.cjs http://127.0.0.1:<port>/scope/ ${LANG} ${L('verify')} and look at the screenshots`);
  } else { console.error('unknown stage ' + st); process.exit(2); }
}
console.log(`\ndone: ${stages.join(', ')}`);

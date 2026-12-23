#!/usr/bin/env node
// Assemble the /scope/ folder of the site for several languages, exactly as it would be served: the English page with the language
// switcher at the root, each language at <lang>/ with its own manual at <lang>/manual/, and the tour with every language's text (and
// audio, where it exists) beside the English one.
//
//   node make-site-tree.mjs --langs en,es,it,fr,ja --work <dir> --source <english switch.html> --manual <english manual-switch.html>
//        --repo <repository root of the release> --out <new folder>
//        [--lang-tour "<dir with {lang}>[,<another>]"] [--base https://samplesize.org/scope/] [--noindex] [--preview-prefix /p/]
//        [--draft] [--replace] [--privacy "<dir with {lang}>"] [--applied <ids>] [--publish <codes>] [--reviewed <codes>]
//
//   --work        the translation work folder: <work>/<lang>/<lang>.tm.json and <lang>.manual.tm.json for every language but English
//   --repo        the release's tree: scope-release-notes.json, llms.txt, manual/ (LICENSE.txt, the share image), tour/, fonts/
//   --lang-tour   where each language's tour output is (tour-i18n.mjs --output): scope-tour.<lang>.json and .js, <lang>/ (audio, when
//                 generated) and human-readable-narration.<lang>.txt; the first folder that holds scope-tour.<lang>.json is used
//   --base        the address of the English page (canonical, hreflang, og:url); --noindex and --preview-prefix make a preview
//   --draft       build a language whose TM is incomplete (its missing texts stay English); never for a release
//   --applied     the fixes of the pre-internationalization bundle (pre-i18n-fixes/apply-pre-i18n-fixes.mjs) that --source, --manual and
//                 the release's tour carry (ids, or all); the markers (scope-fix:<id>) are detected without it too. A step whose fix is
//                 there is skipped (today: the tour's audio notice), and an id given whose marker is absent stops the run
//   --privacy     where each language's privacy policy and terms of use are (build-privacy.mjs output: privacy.html, terms.html; #725):
//                 copied to <lang>/privacy.html and <lang>/terms.html, so that the language's consent banner links its own policy.
//                 The English pages are staged by the deployment (prepare_static.mjs) or by apply-site.mjs, not here.
//   --publish     the languages to publish (default: every built one): languages.json lists only these, so only they are offered by
//                 the language selector, the 404 page and the MCP server; a built language not listed stays in the tree, unlinked
//   --reviewed    the published languages a native reviewer has qualified (reviewed: true; the others are machineTranslated: true)
// What it writes in --out:
//   index.html, pathology-ai-sample-size-calculator.html     the English page (minified and readable) with the language selector
//   manual/index.html (+ LICENSE.txt, the share image)        the English manual with its language selector
//   (--source and --manual are the English page and manual patched by i18n-lang-selector/patch-lang-selector.mjs; each page shows only
//   the languages it can reach: over http those that languages.json lists, read once scope-release-notes.json answered at the same root)
//   <lang>/index.html, <lang>/pathology-ai-sample-size-calculator.<lang>.html, <lang>/manual/index.html
//   <lang>/human-readable-narration.<lang>.txt                the narration each tour stop will speak (for review before any audio)
//   tour/                                                      the patched engine (patch-tour-engine.mjs), the English tour, and every
//                                                              language's scope-tour.<lang>.json and .js (and <lang>/ audio when it exists)
//   scope-release-notes.json, llms.txt, fonts/                 as the site serves them
//   languages.json                                             the published languages (lib/site-manifest.mjs, schema 1): read by the pages'
//                                                              language selector (code, name, htmlLang, hreflang, dir, manual), the 404 page
//                                                              and the MCP server's staging (numberFormat, machineTranslated, reviewed, view)
//   SITE-TREE.json                                             what was built from what (hashes, review counts, warnings)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { LANGS } from './lib/langs.mjs';
import { buildManifest, readViewText } from './lib/site-manifest.mjs';   // #748 D13: languages.json
import { detect as detectFixes, parseIds, contradictions, IDS as FIX_IDS } from '../pre-i18n-fixes/markers.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
for (const k of ['langs', 'work', 'source', 'manual', 'repo', 'out']) if (!args[k]) { console.error('missing --' + k + ' (see the header)'); process.exit(2); }
const here = path.dirname(new URL(import.meta.url).pathname);
const langs = String(args.langs).split(',');
if (langs[0] !== 'en' || langs.some((c) => !LANGS[c])) { console.error('--langs must start with en and list known codes'); process.exit(2); }
for (const k of ['publish', 'reviewed']) if (args[k] != null && String(args[k]).split(',').some((c) => !langs.slice(1).includes(c.trim()))) { console.error(`--${k} must list built codes other than en (from --langs)`); process.exit(2); }
const VIEW_TEXT = readViewText();   // checked before any build
const OUT = path.resolve(args.out), WORK = path.resolve(args.work), REPO = path.resolve(args.repo);
if (fs.existsSync(OUT) && !args.replace) { console.error('--out exists (pass --replace)'); process.exit(2); }
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const BUILDS = fs.mkdtempSync(path.join(path.dirname(OUT), '.site-builds-'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const run = (script, a) => execFileSync(process.execPath, [path.join(here, script), ...a], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').pop();
const common = ['--langs', langs.join(','), '--tms', path.join(WORK, '{lang}', '{lang}.tm.json')];
if (args.base) common.push('--base', args.base);
if (args.noindex) common.push('--noindex');
if (args['preview-prefix']) common.push('--preview-prefix', args['preview-prefix']);
const hasSel = (f) => /<script id="scope-lang-selector">/.test(fs.readFileSync(f, 'utf8'));
if (hasSel(args.source) !== hasSel(args.manual)) { console.error('--source and --manual must both carry the language selector (patch-lang-selector.mjs --calculator / --manual), or neither'); process.exit(2); }
// the pre-internationalization fixes: those given as applied must be in the files; the tour's notice is not applied a second time
const FIXTEXTS = { calculator: fs.readFileSync(args.source, 'utf8'), manual: fs.readFileSync(args.manual, 'utf8'), tour: fs.existsSync(path.join(REPO, 'tour', 'scope-tour.src.js')) ? fs.readFileSync(path.join(REPO, 'tour', 'scope-tour.src.js'), 'utf8') : null };
let APPLIED = [];
try { APPLIED = parseIds(args.applied); } catch (e) { console.error(e.message); process.exit(2); }
{ const bad = contradictions(APPLIED, FIXTEXTS); if (bad.length) { console.error('--applied contradicts the files:\n  ' + bad.join('\n  ')); process.exit(2); } }
const FIXED = detectFixes(FIXTEXTS);
const info = { built_at: new Date().toISOString(), langs, base: args.base || 'https://samplesize.org/scope/', preview: !!args.noindex, source_sha256: sha(args.source), manual_sha256: sha(args.manual), pre_i18n_fixes: FIX_IDS.filter((id) => FIXED[id] === true), pages: {}, warnings: [] };
const stage = OUT + '.staging';
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
const cp = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); };
try {
  for (const c of langs) {
    const dir = c === 'en' ? stage : path.join(stage, LANGS[c].path);
    const tm = path.join(WORK, c, c + '.tm.json'), mtm = path.join(WORK, c, c + '.manual.tm.json');
    if (c !== 'en' && !fs.existsSync(tm)) throw new Error(`no TM for ${c}: ${tm}`);
    const ownManual = c === 'en' || fs.existsSync(mtm);
    const pa = ['--source', args.source, '--lang', c, '--out', path.join(BUILDS, c), ...common, '--fonts-dir', path.join(args.repo, 'fonts')];   // scope-fix:rtl: the Cyrillic subsets of a ru / uk page
    if (c !== 'en') pa.push('--tm', tm);
    if (c !== 'en' && ownManual) pa.push('--own-manual');
    if (args.draft) pa.push('--draft');
    const r = JSON.parse(run('build.mjs', pa));
    execFileSync(process.execPath, [path.join(here, 'check-scripts.mjs'), path.join(BUILDS, c, `pathology-ai-sample-size-calculator.${c}.html`)], { encoding: 'utf8' });
    cp(path.join(BUILDS, c, 'index.html'), path.join(dir, 'index.html'));
    cp(path.join(BUILDS, c, `pathology-ai-sample-size-calculator.${c}.html`), path.join(dir, c === 'en' ? 'pathology-ai-sample-size-calculator.html' : `pathology-ai-sample-size-calculator.${c}.html`));
    const rep = JSON.parse(fs.readFileSync(path.join(BUILDS, c, 'build-report.json'), 'utf8'));
    info.pages[c] = { page: r.stats, num_locale: rep.num_locale, resources: rep.resources };
    if (rep.resources && rep.resources.missing && rep.resources.missing.length) info.warnings.push(`${c}: language resources missing: ${rep.resources.missing.join('; ')}`);
    if (ownManual) {
      const ma = ['--source', args.manual, '--lang', c, '--langs', langs.filter((x) => x === 'en' || fs.existsSync(path.join(WORK, x, x + '.manual.tm.json'))).join(','), '--out', path.join(BUILDS, 'manual-' + c)];
      if (args.base) ma.push('--base', args.base);
      if (args.noindex) ma.push('--noindex');
      if (c !== 'en') ma.push('--tm', mtm, '--page-tm', tm);
      if (args.draft) ma.push('--draft');
      const m = JSON.parse(run('build-manual.mjs', ma));
      cp(path.join(BUILDS, 'manual-' + c, 'index.html'), path.join(dir, 'manual', 'index.html'));
      info.pages[c].manual = m.stats;
    } else info.warnings.push(`${c}: no manual TM, so the page links to the English manual`);
  }
  // the English manual's other files, the release notes, llms.txt, fonts
  for (const f of ['manual/LICENSE.txt', 'manual/scope-manual-og.png', 'scope-release-notes.json', 'llms.txt']) if (fs.existsSync(path.join(REPO, f))) cp(path.join(REPO, f), path.join(stage, f)); else info.warnings.push('not in --repo: ' + f + (f === 'scope-release-notes.json' ? ' (over http the language selector reads languages.json only where the release notes answer: it stays hidden)' : ''));
  if (fs.existsSync(path.join(REPO, 'fonts'))) cp(path.join(REPO, 'fonts'), path.join(stage, 'fonts'));
  // the tour: the English folder without its maintenance-only parts, the engine patched for languages, then each language's files
  const tdir = path.join(stage, 'tour');
  const patched = path.join(BUILDS, 'tour-patched');
  execFileSync(process.execPath, [path.join(here, '..', 'tour-i18n', 'patch-english-tour', 'patch-tour-engine.mjs'), '--tour', path.join(REPO, 'tour'), '--out', patched], { encoding: 'utf8' });
  cp(patched, tdir);
  // the audio-unavailable notice (tour-audio-toast/patch-tour-audio-toast.mjs): applied to the patched engine, re-minified; a no-op on an
  // engine that already carries it
  const toast = path.join(here, '..', 'tour-audio-toast', 'patch-tour-audio-toast.mjs');
  if (FIXED['tour-notice'] === true) info.tour_notice = 'carried by the release (scope-fix:tour-notice): not applied again';
  else if (fs.existsSync(toast)) execFileSync(process.execPath, [toast, path.join(tdir, 'scope-tour.src.js'), path.join(tdir, 'scope-tour.src.js'), '--json', path.join(tdir, 'scope-tour.json'), path.join(tdir, 'scope-tour.json'), '--minify', path.join(tdir, 'scope-tour.js')], { encoding: 'utf8' });
  // the tour's language menu in its first dialog (tour-language-menu/patch-tour-language-menu.mjs; it reads the page's ScopeLanguages)
  const tmenu = path.join(here, '..', 'tour-language-menu', 'patch-tour-language-menu.mjs');
  if (fs.existsSync(tmenu)) execFileSync(process.execPath, [tmenu, path.join(tdir, 'scope-tour.src.js'), path.join(tdir, 'scope-tour.src.js'), '--json', path.join(tdir, 'scope-tour.json'), path.join(tdir, 'scope-tour.json'), '--minify', path.join(tdir, 'scope-tour.js')], { encoding: 'utf8' });
  // scope-fix:rtl (#790): the tour engine of the tree lays out right to left on a right-to-left page (its stylesheet in logical properties,
  // the arrow keys following the buttons); internationalization/rtl-layout/rtl-layout.mjs, idempotent (marker scope-fix:rtl)
  const trtl = path.join(here, '..', 'rtl-layout', 'rtl-layout.mjs');
  if (fs.existsSync(trtl)) execFileSync(process.execPath, [trtl, '--tour', path.join(tdir, 'scope-tour.src.js'), path.join(tdir, 'scope-tour.src.js'), '--minify', path.join(tdir, 'scope-tour.js')], { encoding: 'utf8' });
  fs.rmSync(path.join(tdir, 'audio-segments', 'generated'), { recursive: true, force: true });
  for (const f of ['claude-code-prompt.md', 'rebuild-audio-shell-command.md', 'rebuild-audio.py', 'scope-tour-audio-clips.zip', 'stamp-clip-versions.py']) fs.rmSync(path.join(tdir, f), { force: true });   // maintenance only: the site does not serve them
  const tourDirs = String(args['lang-tour'] || '').split(',').filter(Boolean);
  for (const c of langs.slice(1)) {
    const src = tourDirs.map((p) => p.replace(/\{lang\}/g, c)).find((p) => fs.existsSync(path.join(p, `scope-tour.${c}.json`)));
    if (!src) { info.warnings.push(`${c}: no tour text (the language page plays the English tour)`); continue; }
    cp(path.join(src, `scope-tour.${c}.json`), path.join(tdir, `scope-tour.${c}.json`));
    if (fs.existsSync(path.join(src, `scope-tour.${c}.js`))) cp(path.join(src, `scope-tour.${c}.js`), path.join(tdir, `scope-tour.${c}.js`));
    const audio = path.join(src, c);
    if (fs.existsSync(path.join(audio, 'scope-tour.mp3'))) cp(audio, path.join(tdir, c)); else info.warnings.push(`${c}: no tour audio yet (the tour runs silent and timed in this language)`);
    const hr = path.join(src, `human-readable-narration.${c}.txt`);
    if (fs.existsSync(hr)) cp(hr, path.join(stage, LANGS[c].path, `human-readable-narration.${c}.txt`)); else info.warnings.push(`${c}: no human-readable-narration.${c}.txt in ${src}`);
    info.pages[c].tour = { from: path.relative(path.dirname(OUT), src), audio: fs.existsSync(path.join(tdir, c)) };
  }
  // #725: each language's privacy policy and terms of use (build-privacy.mjs), beside its calculator
  if (args.privacy) for (const c of langs.slice(1)) {
    const pdir = String(args.privacy).replace(/\{lang\}/g, c);
    for (const f of ['privacy.html', 'terms.html']) {
      if (fs.existsSync(path.join(pdir, f))) cp(path.join(pdir, f), path.join(stage, LANGS[c].path, f));
      else info.warnings.push(`${c}: no ${f} in ${pdir} (its banner links the English page)`);
    }
  }
  // the published languages (lib/site-manifest.mjs; schema 1 of the MCP server's stage_languages.mjs): the owner's list (--publish, default
  // every built language; D1 2026-12-20: es, it, fr, ja published and indexed), each with its number format and the MCP view's words
  const { manifest, warnings: mw } = buildManifest({ stage, langs, tourDir: tdir, publish: args.publish, reviewed: args.reviewed, viewText: VIEW_TEXT });
  info.warnings.push(...mw);
  fs.writeFileSync(path.join(stage, 'languages.json'), JSON.stringify(manifest, null, 1) + '\n');
  fs.writeFileSync(path.join(stage, 'SITE-TREE.json'), JSON.stringify(info, null, 1));
  if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
  fs.renameSync(stage, OUT);
} catch (e) { fs.rmSync(stage, { recursive: true, force: true }); throw e; }
finally { fs.rmSync(BUILDS, { recursive: true, force: true }); }
console.log(JSON.stringify({ out: OUT, langs, warnings: info.warnings }, null, 1));

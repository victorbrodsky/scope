// Item 1 of 2026-12-18: the pipeline takes its language table and termbases from ../scripts-v2/, and from ../scripts-v1/ only when
// scripts-v2 is absent; the v2 table's English names and the v2 termbase's page labels (resources.labels) are used.
//   node tests/test-scripts-v2.mjs <English tour folder> <translation-state.json of es> <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { checker, run, ROOT, testEnv } from './helpers.mjs';
import { resolveScripts, loadLangs, termbasePath, englishName, termbaseLabels, applyLabels } from '../lib/scripts.mjs';
import { pageLabels, glossEntryLabel } from '../lib/translate.mjs';
import { tourJson } from '../lib/outputs.mjs';

const [tourDir, statePath, work] = process.argv.slice(2);
if (!tourDir || !statePath || !work) { console.error('usage: node tests/test-scripts-v2.mjs <English tour folder> <translation-state.json of es> <scratch folder>'); process.exit(2); }
const C = checker();
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
const INTL = path.join(ROOT, '..');

// 1. resolution
const s = resolveScripts(INTL);
C.rec('the real tree resolves to scripts-v2', s && s.name === 'scripts-v2', s && s.dir);
const t1 = path.join(work, 'tree-v1'), t2 = path.join(work, 'tree-v2');
for (const [t, names] of [[t1, ['scripts-v1']], [t2, ['scripts-v1', 'scripts-v2']]]) for (const n of names) { fs.mkdirSync(path.join(t, n, 'lib'), { recursive: true }); fs.mkdirSync(path.join(t, n, 'termbase'), { recursive: true }); fs.copyFileSync(path.join(INTL, n, 'lib', 'langs.mjs'), path.join(t, n, 'lib', 'langs.mjs')); fs.copyFileSync(path.join(INTL, n, 'termbase', 'es.json'), path.join(t, n, 'termbase', 'es.json')); }
C.rec('a tree without scripts-v2 falls back to scripts-v1', resolveScripts(t1).name === 'scripts-v1');
C.rec('a tree with both takes scripts-v2', resolveScripts(t2).name === 'scripts-v2');
fs.mkdirSync(path.join(t1, 'scripts-v2'), { recursive: true });
C.rec('an empty scripts-v2 folder (no lib/langs.mjs) counts as absent', resolveScripts(t1).name === 'scripts-v1');
C.rec('no table at all: null (the pipeline stops with a message)', resolveScripts(path.join(work, 'nothing')) === null);

// 2. the v2 table and termbase
const LANGS = await loadLangs(s);
C.rec('the v2 table gives English names (enName)', LANGS.yue.enName === 'Cantonese' && englishName('yue', LANGS.yue) === 'Cantonese' && englishName('ja', LANGS.ja) === 'Japanese', `${englishName('yue', LANGS.yue)}, ${englishName('ja', LANGS.ja)}`);
C.rec('without enName (v1 table) the name comes from Intl', englishName('ja', { name: '日本語' }) === 'Japanese');
C.rec('the default termbase is scripts-v2/termbase/<lang>.json', termbasePath(s, 'es') === path.join(INTL, 'scripts-v2', 'termbase', 'es.json'));
const tb = JSON.parse(fs.readFileSync(termbasePath(s, 'es'), 'utf8'));
const labs = termbaseLabels(tb);
C.rec('the v2 Spanish termbase maps "95% UI" to "II 95%" (resources.labels)', labs.some(([f, t]) => f === '95% UI' && t === 'II 95%'), JSON.stringify(labs));
const tour = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour.json'), 'utf8'));
const pl = pageLabels(tour, null, tb);
C.rec('page labels for the tooltips include the termbase label (no translation memory needed)', pl.some((l) => l.en === '95% UI' && l.forms[0] === 'II 95%'), JSON.stringify(pl));
C.rec('the glossary entry label comes from the termbase', glossEntryLabel({ tb }) === 'II 95%');
C.rec('a page given that keeps "95% UI" wins over the termbase (null: nothing to look for)', glossEntryLabel({ tb, pageHtml: "x symbol: '95% UI' y" }) === null);
const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const tj = tourJson({ english: tour, lang: 'es', L: LANGS.es, langName: 'Spanish', state: st, audio: {}, isEnglish: false, labels: labs });
C.rec('the tour file writes the page label into the tooltip, as the builder does on the page', tj.steps.totalCohort.text.includes('**II 95%**') && !tj.steps.totalCohort.text.includes('95% UI'), tj.steps.totalCohort.text.slice(0, 160));
C.rec('the narration is never touched by the labels', Object.keys(tj.steps).every((id) => tj.steps[id].narration === st.narration[id].tr));
C.rec('applyLabels replaces every occurrence', applyLabels('a 95% UI b 95% UI', labs) === 'a II 95% b II 95%');

// 3. the command line, in place and in a copied tree with scripts-v1 only
const env = testEnv({ home: path.join(work, 'home') });
fs.mkdirSync(path.join(work, 'home'), { recursive: true });
let r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', path.join(work, 'out'), '--lang', 'es', '--estimate'], env);
C.rec('the pipeline says it reads ../scripts-v2/', r.code === 0 && /Language table and termbases: \.\.\/scripts-v2\//.test(r.out), r.out.split('\n')[0]);
const copy = path.join(t1, 'tour-i18n');
fs.rmSync(path.join(t1, 'scripts-v2'), { recursive: true, force: true });
spawnSync('cp', ['-R', ROOT, copy]);
r = await new Promise((resolve) => { import('node:child_process').then(({ spawn }) => { const ch = spawn(process.execPath, [path.join(copy, 'tour-i18n.mjs'), '--input', tourDir, '--output', path.join(work, 'out1'), '--lang', 'es', '--estimate'], { env }); let o = ''; ch.stdout.on('data', (d) => (o += d)); ch.stderr.on('data', (d) => (o += d)); ch.on('close', (code) => resolve({ code, out: o })); }); });
C.rec('a copy beside scripts-v1 only runs on ../scripts-v1/ and says that v2 is absent', r.code === 0 && /\.\.\/scripts-v1\/ \(scripts-v2 is absent\)/.test(r.out), r.out.split('\n')[0]);

// 4. the model gets the translation memory's labels, never the termbase's own (the json stage applies those mechanically; the prompt
//    keeps "95% UI" unchanged): one display field to translate, a stand-in claude, a two-unit memory
const { fakeClaude } = await import('./helpers.mjs');
const out4 = path.join(work, 'out4'), st4Dir = path.join(out4, 'i18n-work', 'es');
fs.mkdirSync(st4Dir, { recursive: true });
const st4 = JSON.parse(JSON.stringify(st)); const kept = st4.display['steps.totalCohort.text'].tr; delete st4.display['steps.totalCohort.text'];
fs.writeFileSync(path.join(st4Dir, 'translation-state.json'), JSON.stringify(st4, null, 2));
const tmFile = path.join(work, 'tm.json');
fs.writeFileSync(tmFile, JSON.stringify({ units: { a: { en: 'Assistive', tr: 'Asistivo' }, b: { en: 'Hybrid', tr: 'Híbrido' } } }));
const fc = fakeClaude(path.join(work, 'fake-claude'), [{ steps: { totalCohort: { text: kept } } }]);
r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out4, '--lang', 'es', '--stages', 'translate', '--page-tm', tmFile], testEnv({ home: path.join(work, 'home'), claudeBin: fc.bin }));
const calls = fc.calls(), pay = calls[0] ? JSON.parse(calls[0].input) : {};
C.rec('one display call; its pageLabels hold the memory\'s labels (Asistivo, Híbrido) and not the termbase\'s "95% UI"', r.code === 0 && calls.length === 1 && pay.pageLabels.some((l) => l.en === 'Assistive' && l.tr === 'Asistivo') && pay.pageLabels.some((l) => l.en === 'Hybrid') && !pay.pageLabels.some((l) => l.en === '95% UI'), JSON.stringify(pay.pageLabels));
const st4b = JSON.parse(fs.readFileSync(path.join(st4Dir, 'translation-state.json'), 'utf8'));
C.rec('the state keeps the translator\'s text ("95% UI"); the page form is applied only when the tour file is written', st4b.display['steps.totalCohort.text'].tr === kept && kept.includes('**95% UI**'));
C.done();

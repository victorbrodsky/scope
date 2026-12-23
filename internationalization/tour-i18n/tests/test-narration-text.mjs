// Item 4 of 2026-12-18: human-readable-narration.<lang>.txt in the language's output folder: one line per stop, in order, "<n>. "
// followed by exactly the text the speech stage sends (tags included), UTF-8, a final newline, nothing else. Written by the
// narration-text stage (from the state alone: no model call, no request) and by the json stage beside the tour files.
//   node tests/test-narration-text.mjs <English tour folder> <Spanish tour output folder (with i18n-work/es/originals)> <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { checker, run, treeHashes, sameTree, fakeClaude, testEnv, mockEleven } from './helpers.mjs';
import { narrationText, stopsOf } from '../lib/narration.mjs';

const [tourDir, esOut, work] = process.argv.slice(2);
if (!tourDir || !esOut || !work) { console.error('usage: node tests/test-narration-text.mjs <English tour folder> <Spanish tour output folder> <scratch folder>'); process.exit(2); }
const C = checker();
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, 'home'), { recursive: true });
const esBefore = treeHashes(esOut);
const spec = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour-narration.json'), 'utf8'));
const clips = spec.clips.slice().sort((a, b) => a.n - b.n);
const out = path.join(work, 'out'), stDir = path.join(out, 'i18n-work', 'es');
fs.mkdirSync(stDir, { recursive: true });
fs.copyFileSync(path.join(esOut, 'i18n-work', 'es', 'translation-state.json'), path.join(stDir, 'translation-state.json'));
const st = JSON.parse(fs.readFileSync(path.join(stDir, 'translation-state.json'), 'utf8'));
const claude = fakeClaude(path.join(work, 'fake-claude'));
const mock = await mockEleven(path.join(work, 'mock'));
const env = testEnv({ home: path.join(work, 'home'), claudeBin: claude.bin, base: mock.base });
const file = path.join(out, 'human-readable-narration.es.txt');

// 1. a dry run writes nothing
const b0 = treeHashes(out);
let r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'es', '--stages', 'narration-text', '--dry-run'], env);
C.rec('a dry run of narration-text says it would write the file, and writes nothing', r.code === 0 && /would be written/.test(r.out) && sameTree(b0, treeHashes(out)) && !fs.existsSync(file));

// 2. the stage
r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'es', '--stages', 'narration-text'], env);
const buf = fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0);
const txt = buf.toString('utf8');
const L = txt.split('\n');
C.rec('narration-text writes human-readable-narration.es.txt in the output folder', r.code === 0 && fs.existsSync(file), r.out.split('\n').find((l) => /narration text/.test(l)));
C.rec('UTF-8 (the bytes decode and re-encode unchanged), no byte-order mark', Buffer.from(txt, 'utf8').equals(buf) && buf[0] !== 0xef);
C.rec('one final newline and nothing after it', txt.endsWith('\n') && !txt.endsWith('\n\n') && L[L.length - 1] === '');
C.rec('one line per stop, nothing else: 50 lines', L.length - 1 === clips.length, `${L.length - 1} lines`);
C.rec('each line: the stop number, a period, a space, then exactly the line sent to the speech model, in tour order', clips.every((c, k) => L[k] === `${c.n}. ${st.narration[c.id].tr}`));
C.rec('tags included: line 1 begins "1. [warmly] ¡Bienvenido a /skoʊp/"', L[0].startsWith('1. [warmly] ¡Bienvenido a /skoʊp/'), L[0].slice(0, 60));
C.rec('no model call, no request to the speech API', claude.calls().length === 0 && mock.log.length === 0);
C.rec('the text equals the library\'s (the approval hash covers exactly it)', txt === narrationText(stopsOf(spec, st)));
// a line that holds a line break cannot be written (it would break the one-line-per-stop format)
const st2 = JSON.parse(JSON.stringify(st)); st2.narration.toc.tr = 'El menú abre\nla tabla.';
let threw = false; try { narrationText(stopsOf(spec, st2)); } catch (e) { threw = /line break/.test(e.message); }
C.rec('a line holding a line break is refused, not written', threw);
// English
r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'en', '--stages', 'narration-text'], env);
const enTxt = fs.existsSync(path.join(out, 'human-readable-narration.en.txt')) ? fs.readFileSync(path.join(out, 'human-readable-narration.en.txt'), 'utf8') : '';
C.rec('English: human-readable-narration.en.txt holds the English spec\'s lines', r.code === 0 && enTxt === clips.map((c) => `${c.n}. ${c.text}`).join('\n') + '\n');

// 3. the json stage writes it too (beside the tour files), from the clips already made (--backend none: no request)
fs.rmSync(file);
spawnSync('cp', ['-Rp', path.join(esOut, 'i18n-work', 'es', 'originals'), path.join(stDir, 'originals')]);
fs.copyFileSync(path.join(esOut, 'i18n-work', 'es', 'tts-manifest.json'), path.join(stDir, 'tts-manifest.json'));
r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'es', '--backend', 'none', '--stages', 'audio,json'], env);
C.rec('the json stage writes the same file beside scope-tour.es.json', r.code === 0 && fs.existsSync(path.join(out, 'scope-tour.es.json')) && fs.existsSync(file) && fs.readFileSync(file, 'utf8') === txt, r.out.split('\n').filter((l) => /tour files|error/.test(l)).join(' / '));
const tj = JSON.parse(fs.readFileSync(path.join(out, 'scope-tour.es.json'), 'utf8'));
C.rec('the file matches the tour file\'s narration, stop by stop', clips.every((c, k) => L[k] === `${c.n}. ${tj.steps[c.id].narration}`));
C.rec('…and the json stage made no request and no model call', claude.calls().length === 0 && mock.log.length === 0);
mock.close();
C.rec('the Spanish output folder given was only read', sameTree(esBefore, treeHashes(esOut)));
C.done();

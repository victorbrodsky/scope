// The mechanical checks of the translation stage on a known-good fixture (a language's translation state) and on injected faults:
// a check that rejects a correct translation costs a retranslation, a check that misses a fault ships it (#748, lesson 3).
//   node tests/test-validators.mjs <English tour folder> <translation-state.json of a language> [<lang>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDisplay, checkNarration, displayFields } from '../lib/translate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [tourDir, statePath, lang = 'es'] = process.argv.slice(2);
if (!tourDir || !statePath) { console.error('usage: node tests/test-validators.mjs <English tour folder> <translation-state.json> [lang]'); process.exit(2); }
const tour = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour.json'), 'utf8'));
const spec = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour-narration.json'), 'utf8'));
const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const conf = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'config', 'languages.json'), 'utf8'));
const cfg = conf.languages[lang], brand = conf.defaults.brand_ipa;
const clips = spec.clips.slice().sort((a, b) => a.n - b.n);
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };

// 1. the known-good fixture passes
const en = displayFields(tour);
const dispErr = Object.keys(en).map((p) => [p, checkDisplay(p, en[p], st.display[p] && st.display[p].tr)]).filter(([, e]) => e.length);
rec(`display: all ${Object.keys(en).length} translated fields pass`, !dispErr.length, dispErr.slice(0, 3).map(([p, e]) => `${p}: ${e.join('; ')}`).join(' | '));
const lines = Object.fromEntries(clips.map((c) => [c.id, st.narration[c.id] && st.narration[c.id].tr]));
const good = checkNarration(clips, lines, { cfg, brand, isEnglish: false });
rec(`narration: all ${clips.length} lines pass, whole-tour checks pass`, !Object.keys(good.errs).length && !good.tourErrs.length, JSON.stringify(good.errs).slice(0, 300) + ' ' + good.tourErrs.join('; '));
const enLines = Object.fromEntries(clips.map((c) => [c.id, c.text]));
const enChk = checkNarration(clips, enLines, { cfg: conf.languages.en, brand, isEnglish: true });
rec('narration: the English spec itself passes (identity)', !Object.keys(enChk.errs).length && !enChk.tourErrs.length, JSON.stringify(enChk.errs).slice(0, 300));

// 2. injected faults are caught
const d = (p, f) => checkDisplay(p, en[p], f(st.display[p].tr)).length > 0;
rec('display: a lost bold span is rejected', d('steps.phase.text', (t) => t.replace(/\*\*/, '')));
rec('display: a changed key cap is rejected', d('modal.keys', (t) => t.replace('[[Esc]]', '[[Escape]]')));
rec('display: a lost {total} is rejected', d('ui.stepOf', (t) => t.replace('{total}', 'total')));
rec('display: a changed number is rejected', d('steps.references.text', (t) => t.replace('450', '45')));
rec('display: an em-dash is rejected', d('steps.welcome.text', (t) => t.replace(/, /, ' — ')));
rec('display: a translated symbol in bold is rejected', d('steps.stepper.text', (t) => t.replace('**+**', '**más**')));
const n = (id, f) => { const L = { ...lines, [id]: f(lines[id]) }; const r = checkNarration(clips, L, { cfg, brand, isEnglish: false }); return !!(r.errs[id] || r.tourErrs.length); };
rec('narration: digits are rejected', n('references', (t) => t.replace(/cuatrocientas cincuenta/i, '450')));
rec('narration: a missing [warmly] on stop 1 is rejected', n('welcome', (t) => t.replace('[warmly] ', '')));
rec('narration: a tag outside the list is rejected', n('power', (t) => '[whispers] ' + t));
rec('narration: a tag in the target language is rejected', n('finish', (t) => t.replace('[excited]', '[emocionada]')));
rec('narration: an em-dash is rejected', n('mode', (t) => t.replace(':', ' —')));
rec('narration: a broken continued sentence is rejected', n('perfMetric', (t) => t.replace(/…\s*$/, '.')));
rec('narration: a capital at the start of a continuing line is rejected', n('multTest', (t) => t.charAt(0).toUpperCase() + t.slice(1)));
rec('narration: bare SCOPE is rejected', n('safety', (t) => t.replace(brand, 'SCOPE')));
rec('narration: S.C.O.P.E. with dots is rejected', n('safety', (t) => t.replace(brand, 'S.C.O.P.E.')));
rec('narration: a line far too long is rejected', n('toc', (t) => (t + ' ').repeat(5)));
rec('narration: an unbalanced IPA slash is rejected', n('welcome', (t) => t.replace(brand, brand.slice(0, -1))));

console.log(`\n${pass + fail} checks: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;

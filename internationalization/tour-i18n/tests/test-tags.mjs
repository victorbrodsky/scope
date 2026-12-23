// Item 3 of 2026-12-18 (owner's decision 5): every narration line's audio tags come from the allowed list, at most one per line, at
// the start of the line or of a sentence or clause, never at the end of a line or before a number or a symbol; the narration
// validator rejects a breach and its repair round sends the reason back; the prompt tells the model where a tag goes in the
// language's own word order; the report lists every tagged line. The repair round runs against a stand-in claude (no model cost).
//   node tests/test-tags.mjs <English tour folder> <translation-state.json of es> <scratch folder>
import fs from 'node:fs';
import path from 'node:path';
import { checker, run, fakeClaude, testEnv } from './helpers.mjs';
import { tagPlacement, checkNarration, systemPrompts, ALLOWED_TAGS } from '../lib/translate.mjs';
import { reportMd } from '../lib/outputs.mjs';
import { taggedLines, stopsOf } from '../lib/narration.mjs';
import { resolveScripts, loadLangs } from '../lib/scripts.mjs';

const [tourDir, statePath, work] = process.argv.slice(2);
if (!tourDir || !statePath || !work) { console.error('usage: node tests/test-tags.mjs <English tour folder> <translation-state.json of es> <scratch folder>'); process.exit(2); }
const C = checker();
fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(path.join(work, 'home'), { recursive: true });
const HERE_ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const conf = JSON.parse(fs.readFileSync(path.join(HERE_ROOT, 'config', 'languages.json'), 'utf8'));
const spec = JSON.parse(fs.readFileSync(path.join(tourDir, 'scope-tour-narration.json'), 'utf8'));
const clips = spec.clips.slice().sort((a, b) => a.n - b.n);
const st = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const brand = conf.defaults.brand_ipa, cfg = conf.languages.es;
const lines = Object.fromEntries(clips.map((c) => [c.id, st.narration[c.id].tr]));

// 1. placement, one line at a time
const ok = (t, script) => tagPlacement(t, { script }).length === 0;
const has = (t, re, script) => tagPlacement(t, { script }).some((e) => re.test(e));
C.rec('at the start of the line, before ¡ or ¿: accepted', ok('[warmly] ¡Bienvenido a /skoʊp/!') && ok('[curious] ¿Tiene menos casos?'));
C.rec('after a period, comma, colon or ellipsis: accepted', ok('Listo. [confident] Esta sección calcula.') && ok('Bien, [curious] ¿qué falta?') && ok('Modo: [confident] autónomo.') && ok('Y luego… [excited] la cifra.'));
C.rec('before an IPA spelling: accepted', ok('[excited] /skoʊp/ está listo.'));
C.rec('Japanese after 。 or 、, Arabic after ، or ؟, Hindi after ।: accepted', ok('ようこそ。[curious]これは何でしょう？') && ok('まず、[confident]プリセットを選びます。') && ok('مرحبا، [warmly] أهلا بك.') && ok('क्या आप तैयार हैं। [excited] चलिए।'));
C.rec('Thai: after a space (Thai separates clauses with spaces) accepted; glued inside a run of letters rejected', ok('สวัสดี [curious]นี่คืออะไร', 'Thai') && has('สวัสดี[curious]นี่คือ', /inside a clause/, 'Thai'));
C.rec('inside a clause: rejected', has('Esta sección [curious] calcula hacia atrás.', /inside a clause/));
C.rec('at the end of a line: rejected', has('Fin de la visita. [excited]', /ends the line/) && has('Fin de la visita, [excited].', /ends the line/));
C.rec('before a number: rejected', has('Ahora, [confident] 450 referencias.', /before a number/) && has('Ahora, [confident] ٤٥٠ مرجع', /before a number/));
C.rec('before a symbol: rejected', has('Ahora: [confident] … y más.', /before a symbol/) && has('Ahora: [confident] % y más.', /before a symbol/));
C.rec('two tags in one line: rejected (the first and last lines included)', has('[warmly] [excited] ¡Hola!', /at most one tag per line/) && has('[warmly] ¡Hola! Bien. [curious] ¿Listo?', /at most one tag per line/));

// 2. the validator on whole narrations
const good = checkNarration(clips, lines, { cfg, brand, isEnglish: false, script: 'Latn' });
C.rec('the Spanish narration passes every check, the new tag rules included', !Object.keys(good.errs).length && !good.tourErrs.length, JSON.stringify(good.errs).slice(0, 300));
const en = checkNarration(clips, Object.fromEntries(clips.map((c) => [c.id, c.text])), { cfg: conf.languages.en, brand, isEnglish: true });
C.rec('the English narration passes (identity)', !Object.keys(en.errs).length && !en.tourErrs.length, JSON.stringify(en.errs).slice(0, 300));
const inj = (id, f) => { const r = checkNarration(clips, { ...lines, [id]: f(lines[id]) }, { cfg, brand, isEnglish: false, script: 'Latn' }); return (r.errs[id] || []).join('; '); };
C.rec('injected: [curious] moved inside its clause (the English position carried over) is rejected', /inside a clause/.test(inj('limited', () => '¿Tiene menos casos? Esta sección [curious] calcula hacia atrás a partir de lo que tiene.')));
C.rec('injected: a second tag on the first line is rejected', /at most one tag per line/.test(inj('welcome', (t) => t.replace('Empecemos', '[excited] Empecemos'))));
C.rec('injected: a tag at the end of the last line is rejected', /ends the line/.test(inj('finish', (t) => t + ' [excited]')));
C.rec('injected: a translated tag is rejected and the message says tags are never translated', /never translated/.test(inj('finish', (t) => t.replace('[excited]', '[emocionada]'))));
C.rec('injected: a line break inside a line is rejected (one line per stop)', /line break/.test(inj('toc', (t) => t.replace(' ', '\n'))));

// 3. the prompt
const s = resolveScripts(path.join(HERE_ROOT, '..'));
const LANGS = await loadLangs(s);
const pr = systemPrompts({ here: HERE_ROOT, L: LANGS.ja, langName: 'Japanese', tb: null, model: 'eleven_v4', brand }).narration;
C.rec('the narration prompt: tags only from the list, in English, never translated', pr.includes('never translated') && ALLOWED_TAGS.every((t) => pr.includes(`[${t}]`)));
C.rec('…placed before the words whose delivery they set, in the language\'s word order, not the English position', /immediately before the words whose delivery it sets/.test(pr) && /Follow Japanese's word order, not the English position/.test(pr));
C.rec('…only where the tone changes (welcome, curiosity, confidence, excitement)', /only where the tone clearly changes in Japanese: curiosity/.test(pr) && /\[warmly\] \(the welcome\)/.test(pr) && /confidence/.test(pr) && /excitement/.test(pr));
C.rec('…never at the end of a line, inside a clause, or before a number, a symbol or another tag', /Never at the end of a line, never in the middle of a clause, never directly before a number, a symbol or another tag/.test(pr));

// 4. the repair round, end to end (translate stage, stand-in claude): a misplaced tag is sent back with its reason and fixed
const out = path.join(work, 'out'), stDir = path.join(out, 'i18n-work', 'es');
fs.mkdirSync(stDir, { recursive: true });
const st2 = JSON.parse(JSON.stringify(st)); delete st2.narration.limited;   // one line to write
fs.writeFileSync(path.join(stDir, 'translation-state.json'), JSON.stringify(st2, null, 2));
const bad = '¿Tiene menos casos? Esta sección [curious] calcula hacia atrás a partir de lo que tiene.';
const fixed = '[curious] ¿Tiene menos casos? Esta sección calcula hacia atrás a partir de lo que tiene.';
const claude = fakeClaude(path.join(work, 'fake-claude'), [{ lines: { limited: bad }, flags: [] }, { lines: { limited: fixed }, flags: [] }]);
const r = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'es', '--stages', 'translate'], testEnv({ home: path.join(work, 'home'), claudeBin: claude.bin }));
const calls = claude.calls();
const after = JSON.parse(fs.readFileSync(path.join(stDir, 'translation-state.json'), 'utf8'));
const repairPayload = calls[1] ? JSON.parse(calls[1].input) : null;
C.rec('two model calls: the line, then one repair round', r.code === 0 && calls.length === 2, `exit ${r.code}, ${calls.length} call(s)`);
C.rec('the repair round sends the rejected line with the tag rule as its "fix"', repairPayload && repairPayload.stops[0].id === 'limited' && repairPayload.stops[0].rejected === bad && repairPayload.stops[0].fix.some((m) => /tag \[curious\] is inside a clause/.test(m)), repairPayload && JSON.stringify(repairPayload.stops[0].fix));
C.rec('the system prompt sent carries the strengthened tag rule for Spanish', calls[0] && /Follow Spanish's word order, not the English position/.test(calls[0].system));
C.rec('the repaired line is kept, status machine', after.narration.limited.tr === fixed && after.narration.limited.status === 'machine', JSON.stringify(after.narration.limited).slice(0, 200));
C.rec('the run lists that every line now passes the current checks', /every line passes the current checks \(the tag rules included\)/.test(r.out));

// 5. the report lists every tagged line
const stops = stopsOf(spec, after);
const tagged = taggedLines(stops);
const md = reportMd({ lang: 'es', langName: 'Spanish', rep: { backend: 'elevenlabs', voice: 'v', model: 'eleven_v4', characters: 1, totalSeconds: 1, englishTotalSeconds: 1, estimatedRunSeconds: 1, englishRunSeconds: 1, level: { medianI: -16, englishMedianI: -16, deltaMedianLU: 0, englishRangeI: [-17, -15], tolerance: 1.5, combined: null }, gains: [], formats: [], rows: [], checks: [], tagged } });
C.rec('the report has an "Audio tags" section with every tagged line (1, 29 and 50 in Spanish)', /## Audio tags/.test(md) && tagged.length === 3 && tagged.every((t) => md.includes(`- ${t.n}. ${t.text}`)) && tagged.map((t) => t.n).join() === '1,29,50', tagged.map((t) => t.n).join(','));
const nt = await run('tour-i18n.mjs', ['--input', tourDir, '--output', out, '--lang', 'es', '--stages', 'narration-text', '--dry-run'], testEnv({ home: path.join(work, 'home'), claudeBin: claude.bin }));
C.rec('the narration-text stage prints every tagged line', /audio tags: 3 tagged line\(s\)/.test(nt.out) && tagged.every((t) => nt.out.includes(`${t.n}. ${t.text}`)));
C.done();

#!/usr/bin/env node
// The notice "Audio content is not available." in a language's tour files, written as the tour pipeline (tour-i18n.mjs) writes
// them, for a staged language until its next pipeline run writes the same field from its translation state.
//
//   node add-notice-to-language-tour.mjs <in scope-tour.<lang>.json> <out folder> [--text "..."] [--state <in state.json> <out state.json>]
//     writes <out folder>/scope-tour.<lang>.json and <out folder>/scope-tour.<lang>.js (the file:// copy), each with ui.audioUnavailable
//     as the last interface string (the English file's order). The wording of es, it, fr and ja is built in (written natively);
//     --text gives another language's, or replaces the built-in one.
//     --state also writes the language's translation state with the same text as a reviewed translation ("status": "reviewed",
//     its English hash as the pipeline computes it), so the pipeline keeps it and never sends it to the model.
//   Refused (nothing written) when the input is not in the pipeline's format (it must re-serialize byte for byte), when its .js
//   copy beside it does not hold the same text, or when the field is already there with another text.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const NOTICE_EN = 'Audio content is not available.';
export const NOTICE = {
  es: 'El contenido de audio no está disponible.',
  it: 'Il contenuto audio non è disponibile.',
  fr: "Le contenu audio n'est pas disponible.",
  ja: '音声コンテンツは利用できません。'
};
const argv = process.argv.slice(2);
const val = (k, n = 1) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv.slice(i + 1, i + 1 + n) : null; };
const positional = []; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--text') { i += 1; continue; } if (a === '--state') { i += 2; continue; } positional.push(a); }
const [inJson, outDir] = positional;
const fail = (m, code = 1) => { console.error(m); process.exit(code); };
if (!inJson || !outDir) fail('usage: node add-notice-to-language-tour.mjs <in scope-tour.<lang>.json> <out folder> [--text "..."] [--state <in state.json> <out state.json>]', 2);
const m = /scope-tour\.([a-z]{2,3})\.json$/.exec(path.basename(inJson));
if (!m) fail('the input must be named scope-tour.<lang>.json', 2);
const lang = m[1];
const text = (val('text') || [])[0] || NOTICE[lang];
if (!text) fail(`no built-in wording for ${lang}: give it with --text`, 2);
if (/—/.test(text) || /’/.test(text)) fail('the text must use no em-dash and straight apostrophes', 2);

const raw = fs.readFileSync(inJson, 'utf8');
const j = JSON.parse(raw);
if (JSON.stringify(j, null, 2) + '\n' !== raw) fail(`${inJson} is not in the pipeline's format (2-space JSON with a final newline): nothing written`);
if (j.lang !== lang || !j.ui || typeof j.ui !== 'object') fail(`${inJson} is not the tour file of ${lang}: nothing written`);
// the pipeline's file:// copy (lib/outputs.mjs writeShim)
const shim = (obj) => `/*! S.C.O.P.E. guided tour text (${lang}), made by tour-i18n.mjs from scope-tour.${lang}.json: the copy the tour reads in a calculator opened as a file (file://), where it cannot fetch JSON */\n(window.ScopeTourContent = window.ScopeTourContent || {})[${JSON.stringify(lang)}] = ${JSON.stringify(obj)};\n`;
const jsIn = inJson.replace(/\.json$/, '.js');
if (fs.existsSync(jsIn) && fs.readFileSync(jsIn, 'utf8') !== shim(j)) fail(`${jsIn} does not hold the same text as ${inJson}: nothing written`);
if (typeof j.ui.audioUnavailable === 'string' && j.ui.audioUnavailable !== text) fail(`${inJson} already has ui.audioUnavailable = ${JSON.stringify(j.ui.audioUnavailable)}: nothing written`);

const out = JSON.parse(raw);
const ui = {}; for (const k of Object.keys(out.ui)) if (k !== 'audioUnavailable') ui[k] = out.ui[k];
ui.audioUnavailable = text; out.ui = ui;
const atomic = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); const t = p + '.tmp-' + process.pid; fs.writeFileSync(t, s); fs.renameSync(t, p); };
// a state entry exactly as the pipeline keeps a reviewer's correction (lib/translate.mjs: enHash = sha256(en).slice(0, 16))
let stateOut = null;
const st = val('state', 2);
if (st) {
  if (st.length !== 2) fail('--state takes <in state.json> <out state.json>', 2);
  const s = JSON.parse(fs.readFileSync(st[0], 'utf8'));
  if (s.lang && s.lang !== lang) fail(`${st[0]} is the state of ${s.lang}, not ${lang}: nothing written`);
  s.display = s.display || {};
  const cur = s.display['ui.audioUnavailable'];
  if (cur && cur.status === 'reviewed' && cur.tr !== text) fail(`${st[0]} already has a reviewed ui.audioUnavailable with another text: nothing written`);
  s.display['ui.audioUnavailable'] = { en: NOTICE_EN, enHash: crypto.createHash('sha256').update(NOTICE_EN).digest('hex').slice(0, 16), tr: text, status: 'reviewed', reviewer: 'native wording, tour-audio-toast (2026-12-18)', at: new Date().toISOString() };
  stateOut = JSON.stringify(s, null, 2) + '\n';
}
atomic(path.join(outDir, `scope-tour.${lang}.json`), JSON.stringify(out, null, 2) + '\n');
atomic(path.join(outDir, `scope-tour.${lang}.js`), shim(out));
if (stateOut) atomic(st[1], stateOut);
console.log(`${lang}: ui.audioUnavailable = ${JSON.stringify(text)} -> ${path.join(outDir, `scope-tour.${lang}.json`)} and .js${stateOut ? ', and the state ' + st[1] : ''}`);

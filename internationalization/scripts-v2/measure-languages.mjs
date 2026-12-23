#!/usr/bin/env node
// Measure what one language costs relative to another: translate the same fixed sample of units into each language and record the
// tokens and time of each call. The full cost of a language = the measured full Spanish run x (its sample tokens / Spanish sample tokens).
//
//   node measure-languages.mjs --catalog <catalog.en.json> --langs es,de,ja,... --out <dir> [--chars 6000] [--model claude-opus-5-5]
//                              [--effort medium] [--concurrency 4]
// The sample: every k-th unit of the catalog (units under 1,500 characters), in source order, until --chars characters; the same for
// every language. No termbase (only the keep-list), so languages are compared on equal terms; writes <out>/measure-languages.json.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { validateUnit } from './lib/validate.mjs';
import { LANGS } from './lib/langs.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
const MODEL = args.model || 'claude-opus-5-5', EFFORT = args.effort || 'medium', CHARS = +(args.chars || 6000), CONC = +(args.concurrency || 4);
const here = path.dirname(new URL(import.meta.url).pathname);
const cat = JSON.parse(fs.readFileSync(args.catalog, 'utf8'));
const pool = cat.units.filter((u) => u.text.length < 1500);
const k = Math.max(1, Math.floor(pool.length / 80));
const sample = []; let n = 0;
for (let i = 0; i < pool.length && n < CHARS; i += k) { sample.push(pool[i]); n += pool[i].text.length; }
const items = JSON.stringify(sample.map((u, i) => ({ i: String(i), t: u.text, c: String(u.ctx || '').replace(/^js /, '').slice(0, 48) })));
const tmpl = fs.readFileSync(path.join(here, 'prompts', 'translate.system.md'), 'utf8');
const keep = JSON.parse(fs.readFileSync(path.join(here, 'termbase', 'es.json'), 'utf8')).keep;
function call(lang) {
  const L = LANGS[lang];
  const sys = tmpl.replace(/\{LANG_NAME\}/g, lang === 'es' ? 'Spanish' : L.name + ' (' + lang + ')').replace(/\{VARIANT\}/g, L.variant)
    .replace('{TERMS}', '(use the standard terms of the field in this language)\nKeep unchanged: ' + keep.join(', ') + '.').replace('{STYLE}', '- No em-dash as sentence punctuation.');
  const f = path.join(os.tmpdir(), `scope-measure-${lang}-${process.pid}.md`); fs.writeFileSync(f, sys);
  return new Promise((resolve) => {
    const t0 = Date.now();
    const ch = spawn('claude', ['-p', '--model', MODEL, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--setting-sources', '', '--system-prompt-file', f, '--effort', EFFORT], { stdio: ['pipe', 'pipe', 'pipe'], cwd: os.tmpdir() });
    let out = ''; ch.stdout.on('data', (d) => (out += d));
    ch.on('close', () => {
      fs.rmSync(f, { force: true });
      let j = null; try { j = JSON.parse(out); } catch (e) { /* */ }
      const s = String((j && j.result) || ''); let ans = {}; try { ans = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch (e) { /* */ }
      const valid = sample.filter((u, i) => !validateUnit(u, ans[String(i)], { lang }).length).length;
      const outChars = Object.values(ans).join('').length;
      const u = (j && j.usage) || {};
      resolve({ lang, name: L.name, output_tokens: u.output_tokens, input_tokens: (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), cost_usd: j && j.total_cost_usd, seconds: (Date.now() - t0) / 1000, valid, items: sample.length, out_chars: outChars, error: !j || j.is_error });
    });
    ch.stdin.end(items);
  });
}
const langs = String(args.langs).split(',');
const res = []; let next = 0;
await Promise.all(Array.from({ length: CONC }, async () => { while (next < langs.length) { const l = langs[next++]; const r = await call(l); res.push(r); console.log(JSON.stringify(r)); } }));
res.sort((a, b) => langs.indexOf(a.lang) - langs.indexOf(b.lang));
const es = res.find((r) => r.lang === 'es');
for (const r of res) r.ratio_to_es = es && es.output_tokens ? +(r.output_tokens / es.output_tokens).toFixed(2) : null;
fs.mkdirSync(args.out, { recursive: true });
fs.writeFileSync(path.join(args.out, 'measure-languages.json'), JSON.stringify({ model: MODEL, effort: EFFORT, sample_units: sample.length, sample_chars: n, results: res }, null, 1));
console.log(JSON.stringify({ sample_units: sample.length, sample_chars: n, ratios: Object.fromEntries(res.map((r) => [r.lang, r.ratio_to_es])) }));

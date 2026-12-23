// Unit checks of the engine helpers the #748 patch changes (no browser): the original and the patched scope-tour.src.js are read,
// the helper definitions are evaluated from each, and the patched ones must give the original's result on every English input and
// the right result on the other languages' formats.
//   node tests/test-engine-helpers.mjs <original tour folder> <patched tour folder>
import fs from 'node:fs';
import path from 'node:path';

const [orig, patched] = process.argv.slice(2);
if (!orig || !patched) { console.error('usage: node tests/test-engine-helpers.mjs <original tour folder> <patched tour folder>'); process.exit(2); }
let pass = 0, fail = 0;
const rec = (id, ok, d = '') => { console.log(`  ${ok ? '✓' : '✗'} ${id}${d ? ' — ' + d : ''}`); ok ? pass++ : fail++; };

// pull "const NAME = ...;" (possibly multi-line, ending at a line that closes the definition) out of a source
function grab(src, name) {
  const i = src.indexOf(`  const ${name} = `);
  if (i < 0) return null;
  let j = src.indexOf('\n', i);
  if (/[{(]\s*$/.test(src.slice(i, j)) || src.slice(i, j).trim().endsWith('=> {')) j = src.indexOf('\n  };\n', i) + 5;
  return src.slice(i, j);
}
function load(dir, names) {
  const src = fs.readFileSync(path.join(dir, 'scope-tour.src.js'), 'utf8');
  const code = names.map((n) => grab(src, n)).filter(Boolean).join('\n');
  // eslint-disable-next-line no-new-func
  return new Function(code + `\nreturn { ${names.filter((n) => grab(src, n)).join(', ')} };`)();
}
const O = load(orig, ['words', 'parsePct']);
const P = load(patched, ['words', 'DIGIT0', 'normDigits', 'parsePct', 'countOf']);
const el = (t) => ({ textContent: t });

// 1. English inputs: identical results
const enPct = ['80%', '80.5%', '90.0%', '79.9 %', 'Power 80.5% (n = 1,234)', '—', '', '100%', '0.5%', '12,345.6%', 'Achievable power: 81.2%'];
rec('parsePct: identical on English texts', enPct.every((t) => Object.is(O.parsePct(el(t)), P.parsePct(el(t)))), enPct.map((t) => `${t} -> ${P.parsePct(el(t))}`).join('; '));
const tour = JSON.parse(fs.readFileSync(path.join(orig, 'scope-tour.json'), 'utf8'));
const enTexts = Object.values(tour.steps).flatMap((s) => [s.narration, s.text + ' ' + ((s.tip && s.tip.text) || '')]);
rec('words: identical on every English narration and tooltip', enTexts.every((t) => O.words(t) === P.words(t)), `${enTexts.length} texts`);
// the old Required parse and the new one agree on English counts
const oldReq = (t) => parseFloat(String(t).replace(/[^\d.]/g, ''));
const reqs = ['188', '1,234', '12,345', '3', '1,000,000'];
rec('Required count: identical on English whole counts', reqs.every((t) => oldReq(t) === P.countOf(t)), reqs.map((t) => `${t} -> ${P.countOf(t)}`).join('; '));

// 2. other languages' formats
const cases = [['80,5 %', 80.5], ['%80,5', 80.5], ['٨٠٫٥٪', 80.5], ['۸۰٫۵٪', 80.5], ['८०.५%', 80.5], ['৮০.৫%', 80.5], ['๘๐.๕%', 80.5], ['80,5 %', 80.5]];
rec('parsePct: decimal comma, percent first, native digits', cases.every(([t, v]) => P.parsePct(el(t)) === v), cases.map(([t]) => `${t} -> ${P.parsePct(el(t))}`).join('; '));
const groups = [['1.234', 1234], ['1 234', 1234], ['1 234', 1234], ['12,34,567', 1234567], ['۱٬۲۳۴', 1234]];
rec('Required count: German, French, Hindi and Persian grouping', groups.every(([t, v]) => P.countOf(t) === v), groups.map(([t]) => `${t} -> ${P.countOf(t)}`).join('; '));
const zh = '然后，您的研究据以评判的指标……';
rec('words: Chinese text gets reading time (was 1 word)', O.words(zh) === 1 && P.words(zh) > 8, `original ${O.words(zh)}, patched ${P.words(zh)}`);
const th = 'จากนั้นคือตัวชี้วัดที่ใช้ตัดสินการศึกษาของคุณ';
rec('words: Thai text gets reading time', O.words(th) === 1 && P.words(th) > 5, `original ${O.words(th)}, patched ${P.words(th)}`);
const es = 'Luego, la métrica con que se juzga su estudio…';
rec('words: Spanish counts as before (spaces)', O.words(es) === P.words(es), String(P.words(es)));

console.log(`\n${pass + fail} checks: ${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;

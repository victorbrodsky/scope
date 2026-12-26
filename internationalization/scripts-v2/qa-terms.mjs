#!/usr/bin/env node
// Terminology compliance of a translation memory: for each enforced termbase entry, how many translations of English texts that contain
// the term also contain the approved target term (by its stem, so inflected forms count). Lists the misses for the reviewers.
//   node qa-terms.mjs --tm es.tm.json --termbase termbase/es.json [--out qa-terms-es.json] [--lang xx]
import fs from 'node:fs';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1]]); return a; }, []));
const tm = JSON.parse(fs.readFileSync(args.tm, 'utf8')).units;
const tb = JSON.parse(fs.readFileSync(args.termbase, 'utf8'));
const strip = (s) => String(s).replace(/<[^>]+>|⟦\d+⟧/g, ' ').toLowerCase();
const stems = (w) => w.split(/\s+/).filter((x) => x.length > 2).map((x) => (x.length > 5 ? x.slice(0, Math.max(4, x.length - 2)) : x));   // every content word, by its stem
// #798 item 8: Slavic languages inflect more than a two-letter stem allows (Ukrainian і/о in a closed syllable, к/ц, г/з, х/с before the dative
// and locative ending; Russian е/ё; short inflected words such as стиль / стиле, каппа / каппы). For them both the term and the translation
// are folded and a word's stem is its first max(4, length - 3) letters (four for a word of five letters), matched at the start of a word of
// the translation; every other language counts as before. The language is the TM's (or --lang).
const LANG = String(args.lang || (JSON.parse(fs.readFileSync(args.tm, 'utf8')).lang) || '').toLowerCase().split('-')[0];
const SLAVIC = new Set(['ru', 'uk', 'be', 'pl', 'cs', 'sk', 'bg', 'sr', 'hr', 'bs', 'sl', 'mk']);
const FOLD = { uk: [[/[іо]/g, 'о'], [/[кц]/g, 'к'], [/[гзґ]/g, 'г'], [/[хс]/g, 'х'], [/ї/g, 'ї']], ru: [[/ё/g, 'е']], be: [[/ё/g, 'е'], [/[кц]/g, 'к'], [/[гз]/g, 'г']], pl: [[/ó/g, 'o'], [/[ąę]/g, 'e'], [/[kc]/g, 'k'], [/[gz]/g, 'g'], [/[łl]/g, 'l']] };
const fold = (t) => { let x = String(t).normalize('NFC').replace(/[’ʼ]/g, "'"); for (const [re, r] of (FOLD[LANG] || [])) x = x.replace(re, r); return x; };
const slavic = SLAVIC.has(LANG);
const stemsSl = (w) => w.replace(/\([^)]*\)/g, ' ').split(/[\s/«»„“"]+/).filter((x) => x.length > 2).map(fold).map((x) => (x.length > 5 ? x.slice(0, Math.max(4, x.length - 3)) : (x.length === 5 ? x.slice(0, 4) : x)));
const rows = [];
for (const [en, tr, enforce] of tb.terms) {
  if (!enforce) continue;
  const enKey = en.replace(/\s*\([^)]*\)\s*$/, '').trim();   // 'part (pathology)' matches as 'part'
  const re = new RegExp('(?<![\\p{L}\\p{N}])' + enKey.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u');
  const hits = Object.values(tm).filter((u) => re.test(strip(u.en)));
  const want = slavic ? stemsSl(tr.toLowerCase()) : stems(tr.toLowerCase().normalize('NFC'));
  const whole = tr.toLowerCase().normalize('NFC').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const cjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/.test(whole);   // no spaces between words: the whole term as a substring
  const ok = hits.filter((u) => { const t = strip(u.tr).normalize('NFC'); if (cjk) return t.includes(whole); if (slavic) { const ft = fold(t), at = (w) => new RegExp('(?<![\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'u').test(ft); return want.length ? want.every(at) : at(fold(whole)); } return want.length ? want.every((w) => t.includes(w)) : new RegExp('(?<![\\p{L}\\p{N}])' + whole.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'u').test(t); });
  rows.push({ en, tr, units: hits.length, compliant: ok.length, rate: hits.length ? +(ok.length / hits.length).toFixed(3) : null, misses: hits.filter((u) => !ok.includes(u)).slice(0, 5).map((u) => ({ en: u.en.slice(0, 160), tr: u.tr.slice(0, 160) })) });
}
rows.sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1));
const total = rows.reduce((a, r) => a + r.units, 0), comp = rows.reduce((a, r) => a + r.compliant, 0);
if (args.out) fs.writeFileSync(args.out, JSON.stringify({ overall: +(comp / Math.max(1, total)).toFixed(3), rows }, null, 1));
console.log(JSON.stringify({ overall: +(comp / Math.max(1, total)).toFixed(3), checked: total, lowest: rows.filter((r) => r.units >= 5).slice(0, 8).map((r) => `${r.en} -> ${r.tr}: ${r.compliant}/${r.units}`) }, null, 1));

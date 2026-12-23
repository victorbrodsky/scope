#!/usr/bin/env node
// The translation-memory entries that the pre-i18n fix bundle needs in each language: five English units of the page changed (three
// en-text corrections, the glossary entry of the subgroup minimum, the Hybrid label's explicit closing tags, and a template whose
// glossary mark became literal), so their keys changed. Their translations need no new wording but the one glossary clause: each new
// entry is the old translation with the same mechanical change (written natively for the glossary clause), so a language build finds
// every unit again. Nothing is sent to a model.
//
//   node make-tm-additions.mjs --old-catalog <work>/work-en/catalog.en.json (before the bundle) --new-catalog <catalog after the bundle>
//        --tm-dir <work folder with <lang>/<lang>.tm.json> --out <dir> [--langs es,it,fr,ja]
// Writes <out>/tm-additions.<lang>.json (the TM "units" format; merge with Object.assign(tm.units, additions)) and refuses when a unit
// it expects is missing, when an old translation does not hold the text it changes, or when the new catalog holds other new units.
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1]]); return a; }, []));
for (const k of ['old-catalog', 'new-catalog', 'tm-dir', 'out']) if (!args[k]) { console.error('missing --' + k); process.exit(2); }
const langs = String(args.langs || 'es,it,fr,ja').split(',');
const die = (m) => { console.error('make-tm-additions: ' + m); process.exit(1); };
const units = (f) => JSON.parse(fs.readFileSync(f, 'utf8')).units;
const oldU = units(args['old-catalog']), newU = units(args['new-catalog']);
const oldK = new Map(oldU.map((u) => [u.key, u])), newK = new Map(newU.map((u) => [u.key, u]));
const gone = oldU.filter((u) => !newK.has(u.key)), added = newU.filter((u) => !oldK.has(u.key));
// each changed unit: how to find the old and the new English, and how the translation changes
const GLOSS = { es: ['por clase (positivos)', 'por clase o por etiqueta (positivos)'], it: ['per classe (positivi)', 'per classe o per etichetta (positivi)'],
  fr: ['par classe (positifs)', 'par classe ou par étiquette (positifs)'], ja: ['クラスごとの陽性例', 'クラスまたはラベルごとの陽性例'] };
const RULES = [
  { what: 'en-text: classes', old: (t) => t.includes('balanced across ⟦1⟧ classs)'), conv: (en) => en.replace('classs)', 'classes)'), tr: (t) => t },
  { what: 'en-text: 1 selection is also encoded', old: (t) => t.startsWith('{N, plural, one {⟦0⟧ study-design selection not applicable to this combination are also encoded'),
    conv: (en) => en.replace('selection not applicable to this combination are also encoded', 'selection not applicable to this combination is also encoded'), tr: (t) => t },
  { what: 'gloss: the entry of the subgroup minimum', old: (t) => t.includes('per continuous bin, per class (positives), or per monitoring part'),
    conv: (en) => en.replace('per class (positives)', 'per class or per label (positives)'),
    tr: (t, l) => { const [a, b] = GLOSS[l] || []; if (!a || t.split(a).length !== 2) die(`${l}: the glossary clause "${a}" is not once in the old translation`); return t.replace(a, b); } },
  { what: 'hybrid-label: closing tags', old: (t) => t.startsWith('<x1/><g2></g2><g3>Hybrid (Autonomous for some, Assistive for others)'),
    conv: (en) => en.replace(/α \/ K_active by default\.<\/g5>$/, 'α / K_active by default.</g5></g4></g3>'),
    tr: (t, l) => { if (!/<\/g5>\s*$/.test(t)) die(`${l}: the Hybrid label's translation does not end with </g5>`); return t.replace(/<\/g5>(\s*)$/, '</g5></g4></g3>$1'); } },
  { what: 'gloss: the per-class natural block (its glossary mark is literal now)', old: (t) => t.includes('<g8>Per-⟦3⟧ min positives</g8>') && t.includes('<g16>⟦12⟧</g16>'),
    conv: (en) => en.replace(/⟦(\d+)⟧/g, (m, n) => (+n >= 12 ? '⟦' + (+n - 1) + '⟧' : m)),
    tr: (t) => t.replace(/⟦(\d+)⟧/g, (m, n) => (+n >= 12 ? '⟦' + (+n - 1) + '⟧' : m)) }
];
const pairs = [];
for (const r of RULES) {
  const o = gone.filter((u) => r.old(u.text));
  if (o.length !== 1) die(`${r.what}: ${o.length} old units match (1 expected)`);
  const n = added.filter((u) => u.text === r.conv(o[0].text));
  if (n.length !== 1) die(`${r.what}: the new catalog does not hold the converted unit once (${n.length})`);
  pairs.push({ what: r.what, rule: r, oldKey: o[0].key, newKey: n[0].key, en: n[0].text });
}
const left = added.filter((u) => !pairs.some((p) => p.newKey === u.key));
if (left.length) die('the new catalog has other new units: ' + left.map((u) => u.key + ' ' + u.text.slice(0, 80)).join(' | '));
fs.mkdirSync(args.out, { recursive: true });
const at = new Date().toISOString();
for (const l of langs) {
  const tm = JSON.parse(fs.readFileSync(path.join(args['tm-dir'], l, l + '.tm.json'), 'utf8')).units, out = {};
  for (const p of pairs) {
    const old = tm[p.oldKey]; if (!old || !old.tr) die(`${l}: no translation of ${p.oldKey} (${p.what})`);
    out[p.newKey] = { en: p.en, tr: p.rule.tr(old.tr, l), status: old.status, model: old.model, at, reviewer: old.reviewer || null, reviewed_at: old.reviewed_at || null,
      note: `pre-i18n fixes: ${p.what}; carried from ${p.oldKey} (the same translation${p.what.startsWith('gloss: the entry') ? ' with "or per label" added natively' : ''})`, from: p.oldKey };
  }
  fs.writeFileSync(path.join(args.out, `tm-additions.${l}.json`), JSON.stringify(out, null, 1) + '\n');
  console.log(`${l}: ${Object.keys(out).length} entries`);
}
console.log(JSON.stringify(pairs.map((p) => ({ what: p.what, from: p.oldKey, to: p.newKey })), null, 1));

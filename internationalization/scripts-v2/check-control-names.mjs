#!/usr/bin/env node
// A check of a language's TMs against the names of the page's options (#759): wherever an explanation, a glossary entry or the manual
// names an option (a radio or checkbox of the calculator), it must use the option's translated name, as the control shows it.
//
//   node check-control-names.mjs --english <english page.html> --page <language page.html> --lang xx --tm <xx.tm.json>
//        [--manual-tm <xx.manual.tm.json>] [--termbase <xx.json>] [--out <report.json>]
//
// The options and their names come from the two built pages, paired by input name and value: the English label (".label-text" without
// its <small> explanation, or the label's own text) and the language's label. An option's short name is its label's first word when that
// word has four or more letters (the explanations say "the Detect objective" for "Detect a drift of Δ_drift"); its translated short name is
// the label's first word too, or its first two words where a short name is one word in English and two in the language.
// Findings, per TM entry:
//   english-name   (an error) the translation still holds the option's English name or English short name, as a whole word, while the
//                  option itself is translated: "l'obiettivo Detect" beside the control "Rileva una deriva"; quoted English titles and
//                  citations are skipped
//   label-mismatch (an error) the English quotes a whole option label ("Re-establish the claim at Δ_drift") and the translation quotes
//                  something that is not the option's translated label
// Exit code 1 when an entry has an error. The report lists every finding with the key, the English, the translation and the option.
import fs from 'node:fs';
import { parse } from 'parse5';
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => { if (x.startsWith('--')) a.push([x.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]); return a; }, []));
for (const k of ['english', 'page', 'lang', 'tm']) if (!args[k]) { console.error('usage: node check-control-names.mjs --english <en.html> --page <xx.html> --lang xx --tm <xx.tm.json> [--manual-tm <xx.manual.tm.json>] [--out report.json]'); process.exit(2); }
const text = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes || []).map(text).join(''));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
function options(file) {
  const doc = parse(fs.readFileSync(file, 'utf8')); const byId = new Map(), out = new Map(), labels = [];
  (function walk(n, inLabel) {
    if (n.tagName === 'label') inLabel = n, labels.push(n);
    if (n.tagName === 'input') { const a = Object.fromEntries((n.attrs || []).map((x) => [x.name, x.value])); if ((a.type === 'radio' || a.type === 'checkbox') && a.name && inLabel) out.set(a.name + '=' + (a.value || 'on'), inLabel); if (a.id) byId.set(a.id, a); }
    for (const k of n.childNodes || []) if (k.nodeName !== 'script' && k.nodeName !== 'style') walk(k, inLabel);
  })(doc, null);
  const named = new Map();
  for (const [key, lab] of out) {
    let span = null; (function f(n) { if (span) return; if ((n.attrs || []).some((x) => x.name === 'class' && /\blabel-text\b/.test(x.value))) { span = n; return; } for (const k of n.childNodes || []) f(k); })(lab);
    const src = span || lab; const s = norm((src.childNodes || []).filter((k) => k.tagName !== 'small' && k.tagName !== 'input').map(text).join(''));
    if (s) named.set(key, s);
  }
  return named;
}
const en = options(args.english), lg = options(args.page);
// #798 item 7: a short name that is the proper name of a method the termbase keeps as it is (its "keep" list: Hillis, Holm, Wilson, EWMA,
// Boyd-Eng-Page, ...) is no English word left in the translation: the explanations cite the method by its name in every language.
// The termbase is scripts-v2/termbase/<lang>.json, or --termbase.
const KEEP = (() => { try { const tbf = args.termbase && args.termbase !== true ? args.termbase : new URL('./termbase/' + String(args.lang).split('-')[0] + '.json', import.meta.url);
  const k = new Set(); for (const e of JSON.parse(fs.readFileSync(tbf, 'utf8')).keep || []) { const x = String(e).trim(); k.add(x); for (const w of x.split(/[\s(),;/]+/)) if (/^\p{Lu}[\p{L}-]*$/u.test(w)) k.add(w); } return k; } catch (e) { return new Set(); } })();
const keptName = (nm) => KEEP.has(nm) && /^\p{Lu}[\p{L}-]*$/u.test(nm);
const opts = [];
for (const [key, l] of en) { const t = lg.get(key); if (!t || t === l) continue; const w = l.split(' ')[0], tw = t.split(' ');
  opts.push({ key, en: l, tr: t, enShort: /^\p{L}[\p{L}-]{3,}$/u.test(w) ? w : null, trShort: tw[0], trShort2: tw.slice(0, 2).join(' ') }); }
const lab = (t) => norm(t).replace(/_/g, '');   // "Δ_drift" in prose is the label's Δ<sub>drift</sub>
const QUOTE = /["“«‘']([^"”»’']{3,80})["”»’']/g;
// a reference as the manual and §09 list it (authors, title, journal, year;volume) or a citation: its English title is quoted as published
const REFERENCE = /^\s*(?:<g\d+>)?(?:[A-Z][\p{L}'’-]+ [A-Z]{1,3}[,.]|CLSI\.|FDA\.|ISO )/u;   // a reference list entry ("Carkeet A. …", "CLSI. EP15-A3 …"): titles quoted as published
const strip = (s) => String(s).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/?g\d+>|<x\d+\/>|⟦\d+⟧/g, ' ');   // HTML comments are code
const findings = [];
for (const [which, file] of [['page', args.tm], ['manual', args['manual-tm']]]) {
  if (!file) continue;
  const tm = JSON.parse(fs.readFileSync(file, 'utf8')).units;
  for (const [key, e] of Object.entries(tm)) {
    if (!e || typeof e.tr !== 'string' || typeof e.en !== 'string' || key.includes('@')) continue;
    const en1 = strip(e.en), tr1 = strip(e.tr);
    for (const o of opts) {
      // the option's English label, or its English short name used as a name in the English, left English in the translation
      for (const nm of [o.en, o.enShort].filter(Boolean)) {
        if (keptName(nm)) continue;   // #798 item 7: a method's proper name the termbase keeps
        const q = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('(^|[^\\p{L}-])' + q + '(?![\\p{L}-])', 'u');
        // a short name counts where the English uses it as a name: quoted, or before a word that names a choice ("the Detect objective",
        // "a CAP Detect check"), or after "choose", "select", "pick", "set to"; never inside a longer capitalized term ("Integrated
        // Discrimination Improvement") or a reference
        const named = (nm === o.en && /\s/.test(o.en)) ? re :   // a one-word label ("Linear") is named only in a naming context, as a short name is
          new RegExp('(["“«‘\'](?:' + q + ')[^"”»’\']{0,40}["”»’\'])|(\\b' + q + '\\s+(objective|option|check|checks|rule|style|mode|setting|button|choice|path|route|framework|branch|variant)\\b)|(\\b(choose|chooses|choosing|select|selects|selecting|pick|set to|opens on|opened on|opened as)\\s+(the\\s+)?' + q + '(?![\\p{L}-]))'
          // or capitalized in the middle of a sentence ("with the FDA Re-establish objective", "a CAP Detect check"), never as the first word
          // of a longer capitalized term ("Integrated Discrimination Improvement", "Expected Calibration Error")
          + '|([\\p{Ll},;(]\\s+(?:[A-Z]{2,}\\s+)?' + q + '(?![\\p{L}-])(?!\\s+[\\p{Lu}]))', 'u');
        if (REFERENCE.test(e.en)) continue;
        if (!named.test(en1)) continue;
        // the English name in the translation, outside a citation (an author list with initials and a year: titles are quoted as published)
        const hitAt = []; const g = new RegExp(re.source, 'gu'); let h;
        while ((h = g.exec(tr1))) { const w = tr1.slice(Math.max(0, h.index - 220), h.index + 220); if (!(/[A-Z][\p{L}'’-]+ [A-Z]{1,3}[,.]/u.test(w) && /\b(1[89]|20)\d\d[;.)]/.test(w))) hitAt.push(h.index); }
        if (!hitAt.length) continue;
        // the language's own label keeps the word as a whole word (an acronym, a product name); "Detectar" does not keep "Detect"
        // (boundaries by Latin letters only: Japanese writes "EWMA指数重み付け" with no space, and that label keeps "EWMA")
        // (a hyphen joins the name to the language's word in a compound: German "Hillis-Näherung", "EWMA-Exponentialgewichtung" keep the name)
        if (new RegExp('(^|[^\\p{Script=Latin}])' + q + '(?![\\p{Script=Latin}])', 'iu').test(o.tr)) continue;
        findings.push({ kind: 'english-name', tm: which, key, option: o.key, name: nm, optionLabel: o.tr, en: e.en.slice(0, 400), tr: e.tr.slice(0, 400), at: tr1.slice(Math.max(0, hitAt[0] - 90), hitAt[0] + 90) });
        break;
      }
      // (review) the English names a whole multi-word option label in running text, in any case ("With labels on patches (the default
      // ...)"), and the translation does not hold the option's translated label: listed for a person (grammar may inflect it)
      if (o.en.split(' ').length >= 2 && o.en.length >= 10 && !REFERENCE.test(e.en)) {
        const lre = new RegExp('(^|[^\\p{L}])' + lab(o.en).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'iu');
        if (lre.test(lab(en1)) && !lab(tr1).toLowerCase().includes(lab(o.tr).toLowerCase())) findings.push({ kind: 'review', tm: which, key, option: o.key, name: o.en, optionLabel: o.tr, en: e.en.slice(0, 400), tr: e.tr.slice(0, 400) });
      }
      // a quoted whole option label in the English must be quoted as the translated label
      let m; QUOTE.lastIndex = 0;
      while ((m = QUOTE.exec(en1))) if (lab(m[1]) === lab(o.en)) { if (!lab(tr1).includes(lab(o.tr))) findings.push({ kind: 'label-mismatch', tm: which, key, option: o.key, name: o.en, optionLabel: o.tr, en: e.en.slice(0, 400), tr: e.tr.slice(0, 400) }); }
    }
  }
}
const uniq = []; const seen = new Set(); for (const f of findings) { const k = f.kind + f.tm + f.key + f.option; if (!seen.has(k)) { seen.add(k); uniq.push(f); } }
const rep = { lang: args.lang, options: opts.length, findings: uniq, counts: { 'english-name': uniq.filter((f) => f.kind === 'english-name').length, 'label-mismatch': uniq.filter((f) => f.kind === 'label-mismatch').length, review: uniq.filter((f) => f.kind === 'review').length } };
if (args.out) fs.writeFileSync(args.out, JSON.stringify(rep, null, 1));
console.log(JSON.stringify({ lang: args.lang, options: opts.length, counts: rep.counts }));
for (const f of uniq) console.log(`${f.kind}\t${f.tm}\t${f.key}\t${f.name} -> ${f.optionLabel}\t${(f.at || f.tr).replace(/\s+/g, ' ').slice(0, 180)}`);
process.exitCode = uniq.some((f) => f.kind !== 'review') ? 1 : 0;   // a review finding is listed, not an error

#!/usr/bin/env node
// Prepare a new language of S.C.O.P.E. (the 10-language ticket: de, he, zh, ru, uk, pt, hi, yue, ko, ar): what the pipeline already
// knows about it, what a person must decide or research first, the size of the work, and the exact commands, stage by stage. It calls no
// model and no speech service, and with --dry-run writes nothing (it prints the termbase skeleton it would write).
//
//   node add-language.mjs --lang de [--catalog <catalog.en.json>] [--source <English page with the selector>] [--work <dir>]
//        [--write-termbase] [--dry-run] [--json <report.json>]
//
//   --catalog   the English page's catalog (extract.mjs) for the sizes (units, characters, count-before-noun texts); default the
//               newest one found under work-93.40/pipeline
//   --source    the English page, for the right-to-left scan of its stylesheet (physical left/right properties)
//   --write-termbase  write scripts-v2/termbase/<lang>.json from the skeleton (refused if it exists); the skeleton is a starting point
//               for the research: every term the Spanish termbase enforces, as English headwords with an empty translation and a "TODO"
//               source; the keep list; the offer line from lib/lang-offers.json; the number format the locale needs
// What it checks, from the files of this folder (read-only): the language table (lib/langs.mjs), the CLDR plural categories
// (Intl.PluralRules) and whether count-before-noun work is needed, the number locale against en-US (build.mjs refuses one that prints
// otherwise) and the format to set, right to left, the offer line, the tour's voice configuration (tour-i18n/config/languages.json), the
// consent banner's texts (#725), the 404 page's languages (#756), the MCP view's strings (mcp-i18n), and a cost estimate.
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const V2 = path.join(HERE, 'scripts-v2');
const { LANGS } = await import(path.join(V2, 'lib', 'langs.mjs'));
const argv = process.argv.slice(2);
const one = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const LANG = one('lang'), DRY = argv.includes('--dry-run'), WRITE = argv.includes('--write-termbase');
if (!LANG) { console.error('usage: node add-language.mjs --lang <code> [--catalog f] [--source f] [--write-termbase] [--dry-run]'); process.exit(2); }
const L = LANGS[LANG];
if (!L) { console.error(`${LANG} is not in scripts-v2/lib/langs.mjs: add its row first (enName, name, path, htmlLang, hreflang, ogLocale, dir, numLocale, script, variant)`); process.exit(1); }
const newest = (dir, name) => { const hits = []; const walk = (d, depth) => { if (depth > 5 || !fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory() && !/node_modules|site|inputs/.test(e.name)) walk(p, depth + 1); else if (e.name === name) hits.push(p); } }; walk(dir, 0); return hits.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || null; };
const CAT = one('catalog', newest(path.join(HERE, 'work-93.40', 'pipeline'), 'catalog.en.json'));
const SRC = one('source', null);
const R = { lang: LANG, table: L, checks: {}, decisions: [], work: {}, commands: [] };

// 1. plurals (#752): the categories the translator must write; count-before-noun texts outside plural units
const cats = new Intl.PluralRules(L.htmlLang).resolvedOptions().pluralCategories;
const rich = cats.some((c) => ['two', 'few', 'many', 'zero'].includes(c));
R.checks.plural = { categories: cats, rich };
// 2. numbers: build.mjs accepts a locale that prints exactly as en-US; otherwise the termbase sets resources.numberFormat (point-space)
const f = (l) => { try { return new Intl.NumberFormat(l, { maximumFractionDigits: 3 }).format(-12345.678) + '|' + new Intl.NumberFormat(l, { maximumFractionDigits: 3 }).format(1234567.891) + '|' + new Intl.NumberFormat(l).format(0.05) + '|' + (0.5).toLocaleString(l, { style: 'percent' }); } catch (e) { return 'unavailable'; } };
const parts = new Intl.NumberFormat(L.numLocale).formatToParts(-12345.6);
const dec = (parts.find((p) => p.type === 'decimal') || {}).value, grp = (parts.find((p) => p.type === 'group') || {}).value;
const latin = parts.filter((p) => p.type === 'integer' || p.type === 'fraction').every((p) => /^[0-9]+$/.test(p.value));
const asEn = f(L.numLocale).replace(/[\u200e\u200f\u061c]/g, '') === f('en-US');   // he-IL: a bidi mark before the minus only (he NEEDS N2)
const numberFormat = asEn ? null : 'point-space';
R.checks.numbers = { numLocale: L.numLocale, prints: f(L.numLocale), likeEnUS: asEn, decimal: dec, group: grp, latinDigits: latin, set: numberFormat ? { numberFormat, numberInput: 'parser' } : 'none (the locale prints like en-US)' };
if (!latin) R.decisions.push(`numbers: ${L.numLocale} writes non-Latin digits by default; point-space keeps Latin digits (0.95, 1 775). Decide whether readers expect native digits (a later "native" mode would need the text layer to support them)`);
// 3. direction
R.checks.direction = L.dir;
if (L.dir === 'rtl' && SRC && fs.existsSync(SRC)) {
  const css = [...fs.readFileSync(SRC, 'utf8').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/url\([^)]*\)/g, '');
  const phys = { 'margin-left/right': /margin-(left|right)\s*:/g, 'padding-left/right': /padding-(left|right)\s*:/g, 'left:/right:': /(^|[;{\s])(left|right)\s*:/g, 'text-align left/right': /text-align\s*:\s*(left|right)/g, 'float left/right': /float\s*:\s*(left|right)/g, 'border-left/right': /border-(left|right)\b/g };
  R.checks.rtlCss = Object.fromEntries(Object.entries(phys).map(([k, re]) => [k, (css.match(re) || []).length]));
}
// 4. the texts that already exist for it (read-only)
const offers = JSON.parse(fs.readFileSync(path.join(V2, 'lib', 'lang-offers.json'), 'utf8')).offers || {};
R.checks.offerLine = offers[LANG] ? { text: offers[LANG].offer, review: offers[LANG].review || null } : 'missing';
const tourCfg = (() => { try { const c = JSON.parse(fs.readFileSync(path.join(HERE, 'tour-i18n', 'config', 'languages.json'), 'utf8')); return (c.languages || c)[LANG]; } catch (e) { return null; } })();
R.checks.tourVoice = tourCfg ? { voice: tourCfg.voice_name || tourCfg.voice_id || null, tts: tourCfg.tts_language_code || null, alternates: (tourCfg.alternates || []).length } : 'not configured';
const banner = path.join(HERE, 'analytics-725', 'overlay', 'payload', 'mcp', 'deploy', 'site-analytics', 'i18n', LANG + '.json');
R.checks.consentBanner = fs.existsSync(banner) ? 'texts present (machine drafts, #725)' : 'missing';
const s404 = path.join(HERE, 'site-404', 'apply-site-404.mjs');
R.checks.page404 = fs.existsSync(s404) ? (fs.readFileSync(s404, 'utf8').includes("'" + LANG + "'") || fs.readFileSync(s404, 'utf8').includes('"' + LANG + '"') ? 'listed by apply-site-404.mjs' : 'carried by --languages all (27); its link leads to the English root until the language is published') : 'site-404 not found';
const termbase = path.join(V2, 'termbase', LANG + '.json');
R.checks.termbase = fs.existsSync(termbase) ? 'exists' : 'missing (research it first: the skeleton below)';
// 5. sizes and cost
if (CAT && fs.existsSync(CAT)) {
  const units = JSON.parse(fs.readFileSync(CAT, 'utf8')).units;
  const chars = units.reduce((a, u) => a + u.text.length, 0);
  // a count printed before a noun outside a plural unit ("⟦0⟧ cases", "N = ⟦0⟧ patients", "⟦0⟧ tissue blocks"): count-neutral in English, wrong
  // in ru/uk/pl/ar/he. #798 item 3: the nouns Russian found (new5/ru/NEEDS.md N1) and up to two modifiers; a unit reviewed as printing no count
  // before its noun (a name, a symbol, a row number, a verb, a quantile, or a #782 unit-text row kept count-neutral by design) is listed in
  // scripts-v2/lib/cbn-reviewed.json and not counted (a changed English text has a new key and is counted again)
  const CBN = new RegExp('⟦\\d+⟧\\s+(?:[a-z-]+\\s+){0,2}(?:cases|patients|parts|readers|events|labels|classes|bins|strata|units|samples|slides|cells|objects|reads|checks|draws|months|weeks|days|blocks|patches|claims|subjects|positives|negatives|charts|points|degrees|sites|predictors|images|pairs|rows|endpoints|levels|iterations|values|statistics|looks|categories|tiles|participants|raters|items|grades|components|years|hours|minutes|seconds|variables|parameters|windows|specimens|shapes|tables|calls|ranges|groups|arms|routes|tests|counts)\\b');
  let reviewed = new Set(); try { reviewed = new Set(JSON.parse(fs.readFileSync(path.join(V2, 'lib', 'cbn-reviewed.json'), 'utf8')).units.map((x) => x.key)); } catch (e) { /* no reviewed list: every match counts */ }
  const cbn = units.filter((u) => u.kind !== 'plural' && CBN.test(u.text) && !reviewed.has(u.key)).length;
  R.work = { catalog: CAT, units: units.length, characters: chars, pluralUnits: units.filter((u) => u.kind === 'plural').length, countBeforeNoun: cbn,
    costEstimateUsd: { model: 'about 100 (measured: it 99, fr 100, ja 123 for the page, manual, review and tour text in 93.39; CJK and right-to-left languages at the upper end)', speech: 'ElevenLabs credits for about 51 clips (about 1,500 to 1,800 credits per language at the 93.39 length, plus about 20% re-takes)' } };
  if (rich) R.decisions.push(`plurals: ${LANG} has ${cats.join(', ')}; ${cbn} texts print a count before a noun outside a plural unit: convert the visible ones to plural phrases (#752 count-before-noun) before translating, or accept count-neutral wording`);
}
if (L.dir === 'rtl') R.decisions.push('right to left: the page gets dir="rtl" from the builder; check the layout (sticky bar, cards, formulas stay left to right inside <math>, tooltips, the language panel, the tour tooltips) at desktop and phone in both modes, and the physical left/right CSS counted above');
if (LANG === 'pt') R.decisions.push('Portuguese: pt-BR or pt-PT (langs.mjs says Brazilian, owner to confirm; hreflang pt or pt-BR)');
if (LANG === 'yue') R.decisions.push('Cantonese: written Cantonese (yue-Hant-HK) or standard written Chinese for Hong Kong readers (zh-Hant-HK); hreflang zh-HK either way');
if (LANG === 'ko') R.decisions.push('Korean: the methods paragraph in 한다체 (a register set, as Japanese である調): add "registers": {"methods": {...}} to the termbase and run register-sets.mjs');
if (LANG === 'zh') R.decisions.push('Chinese: Simplified (zh-Hans); the CJK line breaking and lining figures of build.mjs apply');
if (LANG === 'hi') R.decisions.push('Hindi: Devanagari digits or Latin digits (Indian medical usage keeps Latin digits and English technical terms)');
// 6. the termbase skeleton
const es = JSON.parse(fs.readFileSync(path.join(V2, 'termbase', 'es.json'), 'utf8'));
const skeleton = {
  lang: LANG, status: 'skeleton written by add-language.mjs: research every term (sources: the field\'s guidance in this language, regulators, journals), then a pilot of about 40 units read by a person',
  keep: es.keep,
  terms: es.terms.filter((t) => t[2] === true).map((t) => [t[0], '', true, 'TODO: source']),
  style: ['TODO: register (formal address), the field\'s usual terms, abbreviations such as "95% UI" and "95% CI"', 'No em-dash as sentence punctuation.'],
  resources: Object.assign({ offer: offers[LANG] ? offers[LANG].offer : 'TODO', go: offers[LANG] ? offers[LANG].go : 'TODO', no: offers[LANG] ? offers[LANG].no : 'TODO', pctUnitWords: [], labels: { '95% UI': 'TODO', '95% CI': 'TODO' } }, numberFormat ? { numberFormat, numberInput: 'parser' } : {}),
};
R.termbaseSkeleton = { file: termbase, enforcedTerms: skeleton.terms.length };
if (WRITE) {
  if (fs.existsSync(termbase)) R.termbaseSkeleton.written = 'refused: the termbase exists';
  else if (DRY) R.termbaseSkeleton.written = 'dry run: not written';
  else { fs.writeFileSync(termbase, JSON.stringify(skeleton, null, 1) + '\n'); R.termbaseSkeleton.written = termbase; }
}
// 7. the commands, in order (run-language.mjs stops before speech; audio after a person approves the narration)
const W = one('work', '<work>'), REL = '<release tree>';
R.commands = [
  `research ${termbase} first (terms with sources, style, keep, resources): add-language.mjs --write-termbase writes the skeleton`,
  `node run-language.mjs --lang ${LANG} --work ${W} --release ${REL} --stages english,gate          # free: the pseudo build, 60/60 parity`,
  `node run-language.mjs --lang ${LANG} --work ${W} --release ${REL} --stages translate,review,manual,privacy`,
  `node run-language.mjs --lang ${LANG} --work ${W} --release ${REL} --stages tour,site,verify      # text-only tour, the site with English and ${LANG}`,
  `read ${W}/${LANG}-tour/human-readable-narration.${LANG}.txt; then tour-i18n/generate-approved-audio.mjs --approve ${LANG}, --voice-test, --full --voice ${LANG}=<id>`,
  `node scripts-v2/english-languages.mjs --calculator <source> <out> --manual <manual> <out> --langs en,<published>,${LANG} --tms "<work>/{lang}/{lang}.tm.json"   # D3: the English source names the new language`,
  `node build-languages-93.40.mjs --langs <published>,${LANG} ... (the release chain: build, minify, verify)`,
  `node site-404/apply-site-404.mjs --repo <copy> --ticket <n> --languages all   # the 404 page's link for ${LANG} leads to its page once published`,
  `make-site-tree.mjs writes languages.json (code, name, htmlLang, hreflang, dir, manual, tour); the MCP staging (mcp-i18n: prepare_static --languages) qualifies it; add the view's strings ("view") to its entry (D13)`,
  `the consent banner (#725): ${R.checks.consentBanner}; the privacy policy and terms of use: run-language --stages privacy`,
];
const out = one('json', null);
if (out && !DRY) fs.writeFileSync(out, JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
if (DRY && WRITE && !fs.existsSync(termbase)) console.log('\n--- the termbase skeleton (dry run; not written) ---\n' + JSON.stringify(skeleton, null, 1).slice(0, 1500) + '\n...');

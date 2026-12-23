#!/usr/bin/env node
// #748 i18n readiness: makes the English S.C.O.P.E. page translatable in the places where its code built sentences from English pieces, without
// changing a single character the English page shows. Apply it to the 93.39 English source BEFORE add-switcher.mjs:
//
//   node patch-i18n-readiness.mjs <in.html> <out.html> [--check] [--any-base]
//
// What it changes (README.md has each change before and after, why, and how it was verified):
//   1. the Limited-sample row words: the shortage toggle's two labels whole per row term, and the intro's row noun, plural and "a class" /
//      "an ordinal level" from one table of literal words (_I18N_ROW_WORDS); TERM stays the code the program compares;
//   2. the monitoring event's plural: getEventLabel(phase, prefix, plural) returns it; the callers stop appending "s";
//   3. English morphology built from pieces: word${n === 1 ? '' : 's'} becomes ${n === 1 ? 'word' : 'words'}, "the claim${m ? 's detect' :
//      ' detects'}" the whole verb phrase, "a" / "an 80% chance" a whole phrase;
//   4. the note of the binned aggregation formula is passed to the MathML row as text, so the MathML stays untranslated;
//   5. the Results card and sticky labels that name the row unit ("Per-class minimum", "Per-label collection target", ...) are whole phrases
//      from one table (_I18N_UNIT_LABELS); the unit word stays the phrase key's code;
//   6. radio values printed as text (the weight scheme, the Hybrid sampling) become display alternatives;
//   7. the unbounded Monte-Carlo interval: one note builder for both Total printers and their typed record (#749), and one display word for
//      "unbounded" in every printer and in the records it writes (on a language page the record kept the English note, so the sticky copy
//      could not strip it, and the derived cards printed "unbounded" beside a translated Total);
//   8. CJK readiness: the tooltip auto-hide timers count reading length for scripts written without spaces, and a :lang(ja|zh|ko) block
//      drops the tracking of the small upper-case labels and synthetic italics;
//   9. count plurals (#752): every phrase whose English wording depends on a count is one call, _i18n_pl(n, isOne, vals, one, other) for
//      a phrase that shows the count ("{0} case" / "{0} cases") or _i18n_pl1(...) for one that means exactly one ("that bin is" /
//      "those bins are"); English keeps each site's own test, so the English page never consults Intl, and a language build fills
//      _I18N_PLURALS with its CLDR forms (Intl.PluralRules on the page's html lang), so Russian, Polish, Arabic and the other languages of
//      the plan say "21 случай", "22 случая", "25 случаев";
//  10. glossary labels drawn by code: the labels of the minimum targets name their glossary entry (data-v9339-gloss), so a language page
//      keeps their "?" icon (the English text found the entry only through the glossary's English aliases).
//
// Every edit names an exact anchor and the number of times it must occur; the first anchor that does not match stops the run and nothing is
// written. A file that already carries the marker is left as it is ("no change"). After the edits every inline script is compiled (nothing
// runs), the static DOM-keyword count of compute_n_kernel may not grow, every _i18n_ / _I18N_ name the patch uses must be defined, and the
// output is written through a temporary file and a rename.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

const BASE_SHA = '0ffa4b3cae1dd36fa8268db9804d9779b7ef89e474c1e2f46edc05b84b91ef1b';   // 93.39 source (development-notes/internationalization/93.39/en/source.html)
const MARKER = '/* #748 i18n readiness applied */';
const die = (m) => { console.error('patch-i18n-readiness: ' + m); process.exit(1); };
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const [inPath, outPath] = args.filter((a) => !a.startsWith('--'));
if (!inPath || (!outPath && !flags.has('--check'))) die('usage: node patch-i18n-readiness.mjs <in.html> <out.html> [--check] [--any-base]');
const src = fs.readFileSync(inPath, 'utf8');
if (src.indexOf(MARKER) >= 0) {
  if (src.indexOf('function _i18n_pl(') < 0) die('the input carries an older #748 readiness patch (no count plurals): start again from the 93.39 source');
  console.log('the input already carries the #748 i18n readiness patch (marker found): no change'); process.exit(0);
}
const sha = crypto.createHash('sha256').update(src).digest('hex');
if (sha !== BASE_SHA && !flags.has('--any-base')) die('the input is not the expected base (sha256 ' + sha + '; expected ' + BASE_SHA + ')');

// --- the helpers, defined once at the top level of the main script (beside getShortageRowTerm, so the kernel's worker has them too) -------
const HELPERS = `
// #748 i18n readiness. The words below are literal text a language build translates (the extractor reads the values of "singular",
// "plural", "text" and "label" as words, and any value of two words or more); the keys and the codes beside them stay English. On the
// English page every helper returns exactly the text the code wrote before.
// The Limited-sample row words: singular, plural, the row named with its indefinite article (the "If a class actually has fewer ..."
// sentences), the row noun of those sentences, of the bottom line and of the trade-off slider's lead (row: "ordinal level"; binding: its
// plural there, "strata"), and the shortage toggle's two labels. TERM (getShortageRowTerm)
// stays the code the program compares.
var _I18N_ROW_WORDS = {
  CLASS: { singular: 'class', plural: 'classes', text: 'a class', row: { singular: 'class', plural: 'classes' }, binding: { plural: 'classes' },
    toggleTarget: 'USING PER-CLASS COLLECTION TARGET, SWITCH TO PER-CLASS MINIMUM', toggleMin: 'USING PER-CLASS MINIMUM, SWITCH TO PER-CLASS COLLECTION TARGET' },
  LABEL: { singular: 'label', plural: 'labels', text: 'a label', row: { singular: 'label', plural: 'labels' }, binding: { plural: 'labels' },
    toggleTarget: 'USING PER-LABEL COLLECTION TARGET, SWITCH TO PER-LABEL MINIMUM', toggleMin: 'USING PER-LABEL MINIMUM, SWITCH TO PER-LABEL COLLECTION TARGET' },
  BIN: { singular: 'bin', plural: 'bins', text: 'a bin', row: { singular: 'bin', plural: 'bins' }, binding: { plural: 'bins' },
    toggleTarget: 'USING PER-BIN COLLECTION TARGET, SWITCH TO PER-BIN MINIMUM', toggleMin: 'USING PER-BIN MINIMUM, SWITCH TO PER-BIN COLLECTION TARGET' },
  ORDINAL: { singular: 'ordinal', plural: 'ordinals', text: 'an ordinal level', row: { singular: 'ordinal level', plural: 'ordinal levels' }, binding: { plural: 'ordinal levels' },
    toggleTarget: 'USING PER-ORDINAL COLLECTION TARGET, SWITCH TO PER-ORDINAL MINIMUM', toggleMin: 'USING PER-ORDINAL MINIMUM, SWITCH TO PER-ORDINAL COLLECTION TARGET' },
  STRATUM: { singular: 'stratum', plural: 'stratums', text: 'a stratum', row: { singular: 'stratum', plural: 'stratums' }, binding: { plural: 'strata' },
    toggleTarget: 'USING PER-STRATUM COLLECTION TARGET, SWITCH TO PER-STRATUM MINIMUM', toggleMin: 'USING PER-STRATUM MINIMUM, SWITCH TO PER-STRATUM COLLECTION TARGET' }
};
function _i18n_rowWords(outcome) { return _I18N_ROW_WORDS[getShortageRowTerm(outcome)] || _I18N_ROW_WORDS.CLASS; }
// The Results card and sticky labels that name the row unit, whole phrases; the unit word (_classWord, _v9336_cardUnitWord) stays the
// phrase key's code ('min.class', 'coll.label'). A word the table does not hold is written as before (English).
var _I18N_UNIT_LABELS = {
  'class': { min: 'Per-class minimum', coll: 'Per-class collection target', winMin: 'Per-class window min',
    winMinCard: 'Per-class window minimum', winTarget: 'Per-class window target', trainTarget: 'Per-class target (training)',
    sameAsMin: 'same as per-class minimum (training)', matches: 'matches Per-class minimum card',
    rarest: 'of the rarest class', procure: 'to actually procure, per class' },
  'label': { min: 'Per-label minimum', coll: 'Per-label collection target', winMin: 'Per-label window min',
    winMinCard: 'Per-label window minimum', winTarget: 'Per-label window target', trainTarget: 'Per-label target (training)',
    sameAsMin: 'same as per-label minimum (training)', matches: 'matches Per-label minimum card',
    rarest: 'of the rarest label', procure: 'to actually procure, per label' },
  'ordinal-level': { min: 'Per-ordinal-level minimum', coll: 'Per-ordinal-level collection target', rarest: 'of the rarest ordinal-level', procure: 'to actually procure, per ordinal-level' },
  'segment': { min: 'Per-segment minimum', coll: 'Per-segment collection target', rarest: 'of the rarest segment', procure: 'to actually procure, per segment' },
  'stratum': { min: 'Per-stratum minimum', coll: 'Per-stratum collection target', rarest: 'of the rarest stratum', procure: 'to actually procure, per stratum' }
};
function _i18n_unitLabel(word, kind) {
  const t = _I18N_UNIT_LABELS[word];
  if (t && t[kind] != null) return t[kind];
  const c = _I18N_UNIT_LABELS['class'][kind];
  return (c == null) ? word : c.replace('class', word);   // a word the table does not hold: the English phrase, as the code wrote it
}
// An unbounded Monte-Carlo interval: the upper limit's word and the note of the draws that required an unattainable design, one builder
// for the printed text and the typed record (#749) that names it, so the record's words are the page's words in every language.
var _I18N_CI_WORDS = { unbounded: { text: 'unbounded' } };
function _i18n_unattNote(c) { return (c ? _v9336_n(c.unattainable) : '?') + '/' + (c ? _v9336_n(c.attempted) : '?') + ' draws unattainable'; }
// Reading length for a tooltip's auto-hide timer in any script: words separated by spaces count as before; Chinese, Japanese and Thai, written
// without spaces between words, count one word per two characters, so their tooltips stay up about as long as the English ones.
var _I18N_NOSPACE_RE = /[\\u0E00-\\u0E7F\\u3040-\\u30FF\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF]/g;
function _i18n_readingWords(text) {
  const t = String(text || ''), n = (t.match(_I18N_NOSPACE_RE) || []).length;
  return t.replace(_I18N_NOSPACE_RE, ' ').split(/\\s+/).filter(Boolean).length + Math.ceil(n / 2);
}
// #752 count plurals. A site writes _i18n_pl(n, isOne, vals, one, other) for a phrase that shows a count ("{0} case" / "{0} cases"), or
// _i18n_pl1(...) for a phrase that means "exactly one" against "more" (its singular shows no count: "that bin is" / "those bins are").
// n is the count (a number, or a string as toFixed writes it, whose decimals count), isOne the site's own English test, vals the values
// the forms show as {0}, {1}, ... (null for none), one and other the English forms, whole phrases. On the English page _I18N_PLURALS is
// null and the result is the site's English choice, so English never consults Intl. A language build sets _I18N_PLURALS = { lang, forms }
// (its html lang, and per plural text its forms in that language's CLDR cardinal categories, with "=1" for an exactly-one phrase) and
// passes each site's key as a sixth argument; a missing category falls back to "other", a site without a table entry to its translated
// pair. Pure (no DOM): the kernel's Web Worker runs the same script.
var _I18N_PLURALS = null;
var _I18N_PLURAL_RULES = {};
function _i18n_pluralCat(n) {
  var x = n, fd = 0;
  if (typeof n === 'string') { var s = n.trim(); if (/^-?\\d+(\\.\\d+)?$/.test(s)) fd = (s.split('.')[1] || '').length; x = parseFloat(s); }
  x = Number(x);
  if (!isFinite(x)) return 'other';
  var C = _I18N_PLURAL_RULES || (_I18N_PLURAL_RULES = {}), r = C[fd];
  if (!r) {
    try { r = new Intl.PluralRules((_I18N_PLURALS && _I18N_PLURALS.lang) || 'en', fd ? { minimumFractionDigits: fd, maximumFractionDigits: fd } : undefined); }
    catch (e) { r = { select: function () { return 'other'; } }; }
    C[fd] = r;
  }
  return r.select(x);
}
function _i18n_pl(n, isOne, vals, one, other, key) {
  var P = _I18N_PLURALS, t = (P && P.forms && key) ? P.forms[key] : null, f = null;
  if (t) {
    var x = Number(typeof n === 'string' ? parseFloat(n) : n);
    f = (x === 1 && t['=1'] != null) ? t['=1'] : t[_i18n_pluralCat(n)];
    if (f == null) f = t.other;
  }
  if (f == null) f = isOne ? one : other;
  return vals ? String(f).replace(/\\{(\\d+)\\}/g, function (m, i) { return (+i < vals.length) ? String(vals[+i]) : m; }) : f;
}
function _i18n_pl1(n, isOne, vals, one, other, key) { return _i18n_pl(n, isOne, vals, one, other, key); }
`;

const CSS = `
/* #748 i18n readiness: Chinese, Japanese and Korean have no letter case and no italic faces. On those pages the small upper-case labels
   lose their tracking (letter-spacing spreads ideographs apart) and no text is slanted by a synthetic italic; bold may still be
   synthesized. An English page (lang="en") is unaffected. The selectors are the page's upper-case labels that set letter-spacing
   (CSS upper case, or capitals written in the text). */
:is(:lang(ja), :lang(zh), :lang(ko)) { font-synthesis: weight; }
:is(:lang(ja), :lang(zh), :lang(ko)) :is(@@PLAIN@@),
:is(:lang(ja), :lang(zh), :lang(ko)) [style*="text-transform: uppercase"], :is(:lang(ja), :lang(zh), :lang(ko)) [style*="text-transform:uppercase"] { letter-spacing: normal !important; }
@@PSEUDO@@ { letter-spacing: normal !important; }
`;
// the page's upper-case labels that set letter-spacing (work/css-scan.mjs on the 93.39 source: 81 selectors)
const UPPER_LS = [".label-mono-9", ".section-label-link", ".tooltip-mono-uppercase-faint", ".tooltip-strong-border-row", ".pilot-corr-headers > div", ".pilot-corr-row .pilot-corr-cell-label", ".pilot-corr-row-label", ".title-strong-light", ".title-strong-red", ".value-subtitle", ".uppercase-link-strong", ".tooltip-mono-uppercase-mb", ".tooltip-strong-border-row-08", ".eyebrow", "header .onboarding-callout-title", ".scope-tour-btn", "header .meta", ".back-to-top-label", ".release-version-features-label", ".release-badge", ".release-entry-tag", ".ai-add-title", ".ai-add-group", "#glossaryTooltip .glossary-tooltip-title", "#unlockNormalizeModal .modal-button", "#vcModal .modal-button", "#shareOversizeModal .modal-button", ".info-callout-label", ".ci-config-category-header", ".selector-label", ".output-eyebrow", "#nTotalLabel[data-mode-badge]::after", ".number-card .label", ".non-eval-binding-badge", ".cp-bound-badge", ".binding-criterion-badge .badge-label", ".per-stratum-breakdown td[data-label]::before", "#perBinBreakdownContent td[data-label]::before", "#perOrdinalBreakdownContent td[data-label]::before", "#perClassNaturalBreakdownContent td[data-label]::before", "#perStratumAllocationExplainer td[data-label]::before", "body.readability-mode .per-stratum-breakdown td[data-label]::before", "#perRowHybridBreakdownContent td[data-label]::before", "#hybridPerArmAllocContent td[data-label]::before", "#readerCorrectBinCallout td[data-label]::before", ".mon-chart-table td[data-label]::before", "body.readability-mode #perClassNaturalBreakdownContent td[data-label]::before", "body.readability-mode #perClassNaturalBreakdownNewMetricContent td[data-label]::before", "body.readability-mode #perRowHybridBreakdownContent td[data-label]::before", ".per-stratum-breakdown table:has(tr > :nth-child(9)) td[data-label]::before", "#v9259ArmPlanTable td[data-label]::before", ".per-stratum-breakdown .breakdown-title", ".per-stratum-breakdown th", ".subgroup-cell-check-indicator th", ".strata-title", ".strata-mode-label", ".tradeoff-vs-avail-label", ".strata-row-headers", ".strata-row::before", ".strata-row .comp-cell-label", ".strata-table th", ".effective-pit-display .effective-pit-label", ".strata-table td::before", ".sticky-tile-label", ".formula-box .formula-label", ".shortage-controls button", ".shortage-card.prognostic-shortage-card .shortage-cell-label", ".shortage-card-title .pill", ".composition-headers > div", ".cp-label-text", ".lock-indicator", ".composition-row .lock-indicator", "button#addCompositionRowBtn", "button#addStratumRowBtn", "button.add-composition-row-btn", ".comp-cell-label", ".toggle-button", ".floor-elevator-button", ".composition-row::before", ".tradeoff-label", ".tradeoff-live-pair .live-cell .live-cell-label"];
// labels written in capitals in the HTML (no text-transform) that set letter-spacing: "PRESET:", "AVAILABLE SAMPLE BUDGET:" (inherits from
// .preset-combobox-label) and the slider axis words "← TOO EARLY", "DEFENSIBLE RANGE" (work/cjk-caps-probe.cjs on the patched page)
const CAPS_TEXT_LS = ['.preset-combobox-label', '.tradeoff-axis'];
const plainSel = UPPER_LS.filter((s) => s.indexOf('::') < 0).concat(CAPS_TEXT_LS), pseudoSel = UPPER_LS.filter((s) => s.indexOf('::') >= 0);
const CSS_TEXT = CSS.replace('@@PLAIN@@', plainSel.join(', '))
  .replace('@@PSEUDO@@', pseudoSel.map((s) => ':is(:lang(ja), :lang(zh), :lang(ko)) ' + s).join(',\n'));

// #752: the count plurals, one edit per site, anchored on the text the edits above leave (work/plural-edits.txt; README "9. Count plurals")
const PLURAL_EDITS = [
 {
  "id": "p01 floor-by-events",
  "find": "' than the floor by <strong>' + diff.toLocaleString(SCOPE_NUM_LOCALE) + '</strong> ' + (diff === 1 ? 'event' : 'events'));",
  "replace": "' than the floor by ' + _i18n_pl(diff, diff === 1, ['<strong>' + diff.toLocaleString(SCOPE_NUM_LOCALE) + '</strong>'], '{0} event', '{0} events'));",
  "count": 1
 },
 {
  "id": "p02 total-with-it",
  "find": "' and the Total with ' + ((L.length === 1) ? 'it.' : 'them.')",
  "replace": "' and the Total with ' + _i18n_pl1(L.length, L.length === 1, null, 'it.', 'them.')",
  "count": 1
 },
 {
  "id": "p03 every-days",
  "find": "`every ${d} ${d === 1 ? 'day' : 'days'}`",
  "replace": "_i18n_pl(d, d === 1, [d], 'every {0} day', 'every {0} days')",
  "count": 1
 },
 {
  "id": "p04 every-weeks",
  "find": "`every ${w} ${w === 1 ? 'week' : 'weeks'}`",
  "replace": "_i18n_pl(w, w === 1, [w], 'every {0} week', 'every {0} weeks')",
  "count": 1
 },
 {
  "id": "p05 every-months",
  "find": "`every ${m} ${m === 1 ? 'month' : 'months'}`",
  "replace": "_i18n_pl(m, m === 1, [m], 'every {0} month', 'every {0} months')",
  "count": 1
 },
 {
  "id": "p06 q-days",
  "find": "return `q ${d} ${d === 1 ? 'day' : 'days'}`;",
  "replace": "return _i18n_pl(d, d === 1, [d], 'q {0} day', 'q {0} days');",
  "count": 1
 },
 {
  "id": "p07 q-weeks",
  "find": "return `q ${w} ${w === 1 ? 'week' : 'weeks'}`;",
  "replace": "return _i18n_pl(w, w === 1, [w], 'q {0} week', 'q {0} weeks');",
  "count": 1
 },
 {
  "id": "p08 q-months",
  "find": "return `q ${m} ${m === 1 ? 'month' : 'months'}`;",
  "replace": "return _i18n_pl(m, m === 1, [m], 'q {0} month', 'q {0} months');",
  "count": 1
 },
 {
  "id": "p09 detection-days",
  "find": "formattedLong = `${d} ${d === 1 ? 'day' : 'days'}`;",
  "replace": "formattedLong = _i18n_pl(d, d === 1, [d], '{0} day', '{0} days');",
  "count": 1
 },
 {
  "id": "p10 detection-weeks",
  "find": "formattedLong = `${w} ${w === 1 ? 'week' : 'weeks'}`;",
  "replace": "formattedLong = _i18n_pl(w, w === 1, [w], '{0} week', '{0} weeks');",
  "count": 1
 },
 {
  "id": "p11 detection-months",
  "find": "formattedLong = `${m} ${parseFloat(m) === 1 ? 'month' : 'months'}`;",
  "replace": "formattedLong = _i18n_pl(m, parseFloat(m) === 1, [m], '{0} month', '{0} months');",
  "count": 1
 },
 {
  "id": "p12 charts",
  "find": "across the ${D.charts.length} ${D.charts.length === 1 ? 'chart' : 'charts'} (long-run rate)",
  "replace": "across the ${_i18n_pl(D.charts.length, D.charts.length === 1, [D.charts.length], '{0} chart', '{0} charts')} (long-run rate)",
  "count": 1
 },
 {
  "id": "p13 detector-threshold",
  "find": "${nCh === 1 ? 'The detector\\'s threshold A is' : 'Each detector\\'s threshold A is'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'The detector\\'s threshold A is', 'Each detector\\'s threshold A is')}",
  "count": 1
 },
 {
  "id": "p14 detector-its",
  "find": "${nCh === 1 ? 'its' : 'that detector\\'s'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'its', 'that detector\\'s')}",
  "count": 1
 },
 {
  "id": "p15 chart-limit",
  "find": "${nCh === 1 ? 'The chart\\'s limit is' : 'Each chart\\'s limit is'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'The chart\\'s limit is', 'Each chart\\'s limit is')}",
  "count": 1
 },
 {
  "id": "p16 chart-its",
  "find": "${nCh === 1 ? 'its' : 'that chart\\'s'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'its', 'that chart\\'s')}",
  "count": 1
 },
 {
  "id": "p17 limit-was",
  "find": "${nCh === 1 ? 'the limit was' : 'each limit was'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'the limit was', 'each limit was')}",
  "count": 1
 },
 {
  "id": "p18 each-chart-its",
  "find": "${nCh === 1 ? 'its' : 'each chart\\'s'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, null, 'its', 'each chart\\'s')}",
  "count": 1
 },
 {
  "id": "p19 across-charts",
  "find": "${nCh === 1 ? 'The' : 'Across the ' + nCh + ' charts the'}",
  "replace": "${_i18n_pl1(nCh, nCh === 1, [nCh], 'The', 'Across the {0} charts the')}",
  "count": 1
 },
 {
  "id": "p20 step-specimens",
  "find": "every ${opts.stepSize.toFixed(0)} ${opts.stepSize === 1 ? 'specimen' : 'specimens'}",
  "replace": "${_i18n_pl(opts.stepSize.toFixed(0), opts.stepSize === 1, [opts.stepSize.toFixed(0)], 'every {0} specimen', 'every {0} specimens')}",
  "count": 1
 },
 {
  "id": "p21 step-cases",
  "find": "up to ${(opts.stepSize - 1).toFixed(0)} ${opts.stepSize === 2 ? 'case' : 'cases'} later",
  "replace": "up to ${_i18n_pl((opts.stepSize - 1).toFixed(0), opts.stepSize === 2, [(opts.stepSize - 1).toFixed(0)], '{0} case', '{0} cases')} later",
  "count": 1
 },
 {
  "id": "p22 apshape-checks",
  "find": "((add.length > 1) ? 'their checks' : 'its check')",
  "replace": "_i18n_pl1(add.length, !(add.length > 1), null, 'its check', 'their checks')",
  "count": 1
 },
 {
  "id": "p23 apshape-ratios",
  "find": "'shapes with the positive scores more spread (ratio' + ((sh.length > 1) ? 's ' : ' ') + _v9336_apListTxt(",
  "replace": "'shapes with the positive scores more spread (' + _i18n_pl1(sh.length, !(sh.length > 1), null, 'ratio', 'ratios') + ' ' + _v9336_apListTxt(",
  "count": 1
 },
 {
  "id": "p24 parts-per-patient",
  "find": "const parts = 'at ' + m.toLocaleString(SCOPE_NUM_LOCALE) + (m === 1 ? ' part' : ' parts') + '/patient (m̄)';",
  "replace": "const parts = 'at ' + _i18n_pl(m, m === 1, [m.toLocaleString(SCOPE_NUM_LOCALE)], '{0} part', '{0} parts') + '/patient (m̄)';",
  "count": 1
 },
 {
  "id": "p25 parts-per-patient-units",
  "find": "+ m.toLocaleString(SCOPE_NUM_LOCALE) + (m === 1 ? ' part' : ' parts') + '/patient (m̄)') : parts;",
  "replace": "+ _i18n_pl(m, m === 1, [m.toLocaleString(SCOPE_NUM_LOCALE)], '{0} part', '{0} parts') + '/patient (m̄)') : parts;",
  "count": 1
 },
 {
  "id": "p26 units-card-parts",
  "find": "' patients at ' + f(mb) + ' ' + (mb === 1 ? 'part' : 'parts') + ' per patient'",
  "replace": "' patients at ' + _i18n_pl(mb, mb === 1, [f(mb)], '{0} part', '{0} parts') + ' per patient'",
  "count": 1
 },
 {
  "id": "p27 per-arm-reader-claims",
  "find": "${Kr === 1 ? 'the reader-assisted claim at the full α' : `the ${Kr} reader-assisted claims at α<sub>Bonf</sub> = α/${Math.max(1, Kr)}`}",
  "replace": "${_i18n_pl1(Kr, Kr === 1, [Kr, Math.max(1, Kr)], 'the reader-assisted claim at the full α', 'the {0} reader-assisted claims at α<sub>Bonf</sub> = α/{1}')}",
  "count": 1
 },
 {
  "id": "p28 per-arm-autonomous-claims",
  "find": "${Kau === 1 ? 'the autonomous claim' : `each of the ${Kau} autonomous claims`}",
  "replace": "${_i18n_pl1(Kau, Kau === 1, [Kau], 'the autonomous claim', 'each of the {0} autonomous claims')}",
  "count": 1
 },
 {
  "id": "p29 assistive-claims",
  "find": "${Ku} assistive ${Ku === 1 ? 'claim' : 'claims'})`",
  "replace": "${_i18n_pl(Ku, Ku === 1, [Ku], '{0} assistive claim', '{0} assistive claims')})`",
  "count": 1
 },
 {
  "id": "p30 autonomous-arm-claims",
  "find": "Autonomous arm (${cm.K_auto} ${cm.K_auto === 1 ? 'claim' : 'claims'}, the Autonomous",
  "replace": "Autonomous arm (${_i18n_pl(cm.K_auto, cm.K_auto === 1, [cm.K_auto], '{0} claim', '{0} claims')}, the Autonomous",
  "count": 1
 },
 {
  "id": "p31 reader-arm-claims",
  "find": "Reader arm (${cm.K_reader} ${cm.K_reader === 1 ? 'claim' : 'claims'}, one per bin",
  "replace": "Reader arm (${_i18n_pl(cm.K_reader, cm.K_reader === 1, [cm.K_reader], '{0} claim', '{0} claims')}, one per bin",
  "count": 2
 },
 {
  "id": "p32 workflow-claims",
  "find": "' + r.K_active + ' ' + (r.K_active === 1 ? 'claim' : 'claims') + '): '",
  "replace": "' + _i18n_pl(r.K_active, r.K_active === 1, [r.K_active], '{0} claim', '{0} claims') + '): '",
  "count": 1
 },
 {
  "id": "p33 wide-bins",
  "find": "(_wide322.length === 1 ? 'that bin' : 'those bins')",
  "replace": "_i18n_pl1(_wide322.length, _wide322.length === 1, null, 'that bin', 'those bins')",
  "count": 1
 },
 {
  "id": "p34 floor-bins-raised",
  "find": "${(L.length === 1) ? 'that bin is' : 'those bins are'} raised to it",
  "replace": "${_i18n_pl1(L.length, L.length === 1, null, 'that bin is', 'those bins are')} raised to it",
  "count": 1
 },
 {
  "id": "p35 floor-total-with",
  "find": "', and the Total with ' + ((L.length === 1) ? 'it' : 'them')",
  "replace": "', and the Total with ' + _i18n_pl1(L.length, L.length === 1, null, 'it', 'them')",
  "count": 1
 },
 {
  "id": "p36 floor-other-bins",
  "find": "'. The other ' + ((_bs9335.K - L.length === 1) ? 'bin follows its own rule' : 'bins follow their own rules')",
  "replace": "'. The other ' + _i18n_pl1(_bs9335.K - L.length, _bs9335.K - L.length === 1, null, 'bin follows its own rule', 'bins follow their own rules')",
  "count": 1
 },
 {
  "id": "p37 mrmc-raw-cases",
  "find": "<strong>${_rawN.toLocaleString(SCOPE_NUM_LOCALE)}</strong> ${_rawN === 1 ? 'case' : 'cases'}, which is below",
  "replace": "${_i18n_pl(_rawN, _rawN === 1, [`<strong>${_rawN.toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} case', '{0} cases')}, which is below",
  "count": 1
 },
 {
  "id": "p38 endpoint-checks",
  "find": "${_mTot} endpoint ${_mTot > 1 ? 'checks' : 'check'}",
  "replace": "${_i18n_pl(_mTot, !(_mTot > 1), [_mTot], '{0} endpoint check', '{0} endpoint checks')}",
  "count": 2
 },
 {
  "id": "p39 bonferroni-times",
  "find": "<strong>K ${(_kT.indexOf('.') >= 0) ? '≈' : '='} ${_kT}</strong> ${K === 1 ? 'time' : 'times'}${kSource}",
  "replace": "${_i18n_pl(_kT, K === 1, [`<strong>K ${(_kT.indexOf('.') >= 0) ? '≈' : '='} ${_kT}</strong>`], '{0} time', '{0} times')}${kSource}",
  "count": 1
 },
 {
  "id": "p40 monitoring-events",
  "find": "across K ${(_kT.indexOf('.') >= 0) ? '≈' : '='} ${_kT} monitoring ${K === 1 ? 'event' : 'events'} per year",
  "replace": "across ${_i18n_pl(_kT, K === 1, [`K ${(_kT.indexOf('.') >= 0) ? '≈' : '='} ${_kT}`], '{0} monitoring event', '{0} monitoring events')} per year",
  "count": 1
 },
 {
  "id": "p41 stepped-bins",
  "find": "(L.length === 1 ? 'That bin is' : 'Those bins are')",
  "replace": "_i18n_pl1(L.length, L.length === 1, null, 'That bin is', 'Those bins are')",
  "count": 1
 },
 {
  "id": "p42 stepped-keeps",
  "find": "(Kp.length === 1 ? 'keeps the count its own rule needs.' : 'keep the counts their own rules need.')",
  "replace": "_i18n_pl1(Kp.length, Kp.length === 1, null, 'keeps the count its own rule needs.', 'keep the counts their own rules need.')",
  "count": 1
 },
 {
  "id": "p43 contributing-factors",
  "find": "Contributing ${drivers.length > 1 ? 'factors' : 'factor'} detected:",
  "replace": "${_i18n_pl1(drivers.length, !(drivers.length > 1), null, 'Contributing factor detected:', 'Contributing factors detected:')}",
  "count": 1
 },
 {
  "id": "p44 events-more-fewer",
  "find": "by <strong>${diff.toLocaleString(SCOPE_NUM_LOCALE)}</strong> ${diff === 1 ? 'event' : 'events'}. ` +",
  "replace": "by ${_i18n_pl(diff, diff === 1, [`<strong>${diff.toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} event', '{0} events')}. ` +",
  "count": 1
 },
 {
  "id": "p45 events-at-T",
  "find": "events at T = ${T_v} ${T_v === 1 ? 'year' : 'years'}",
  "replace": "events at T = ${_i18n_pl(T_v, T_v === 1, [T_v], '{0} year', '{0} years')}",
  "count": 2
 },
 {
  "id": "p46 strata-count",
  "find": "<strong>${_G_disp}</strong> ${_G_disp === 1 ? 'stratum' : 'strata'}, the effective",
  "replace": "${_i18n_pl(_G_disp, _G_disp === 1, [`<strong>${_G_disp}</strong>`], '{0} stratum', '{0} strata')}, the effective",
  "count": 1
 },
 {
  "id": "p47 patients-difference",
  "find": "<strong>${diff.toLocaleString(SCOPE_NUM_LOCALE)}</strong> ${diff===1?'patient':'patients'} (bounded",
  "replace": "${_i18n_pl(diff, diff===1, [`<strong>${diff.toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} patient', '{0} patients')} (bounded",
  "count": 1
 },
 {
  "id": "p48 rounding-samples-post",
  "find": "<strong>${(_sumCeil_post - _cohortCeil_post).toLocaleString(SCOPE_NUM_LOCALE)}</strong> ${_sumCeil_post - _cohortCeil_post === 1 ? 'sample' : 'samples'} is the rounding overhead",
  "replace": "${_i18n_pl(_sumCeil_post - _cohortCeil_post, _sumCeil_post - _cohortCeil_post === 1, [`<strong>${(_sumCeil_post - _cohortCeil_post).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} sample', '{0} samples')} is the rounding overhead",
  "count": 1
 },
 {
  "id": "p49 hyb-auto-claims",
  "find": "(${_hybridResult.K_auto_active} autonomous ${_hybridResult.K_auto_active === 1 ? 'claim' : 'claims'})",
  "replace": "(${_i18n_pl(_hybridResult.K_auto_active, _hybridResult.K_auto_active === 1, [_hybridResult.K_auto_active], '{0} autonomous claim', '{0} autonomous claims')})",
  "count": 1
 },
 {
  "id": "p50 hyb-reader-claims",
  "find": "(${_hybridResult.K_mrmc_active} reader ${_hybridResult.K_mrmc_active === 1 ? 'claim' : 'claims'},",
  "replace": "(${_i18n_pl(_hybridResult.K_mrmc_active, _hybridResult.K_mrmc_active === 1, [_hybridResult.K_mrmc_active], '{0} reader claim', '{0} reader claims')},",
  "count": 1
 },
 {
  "id": "p51 hybord-auto-claims",
  "find": "(${_hybridOrdResult.K_auto_active} autonomous ${_hybridOrdResult.K_auto_active === 1 ? 'claim' : 'claims'})",
  "replace": "(${_i18n_pl(_hybridOrdResult.K_auto_active, _hybridOrdResult.K_auto_active === 1, [_hybridOrdResult.K_auto_active], '{0} autonomous claim', '{0} autonomous claims')})",
  "count": 1
 },
 {
  "id": "p52 hybord-reader-claims",
  "find": "(${_hybridOrdResult.K_kappaAssist_active} reader ${_hybridOrdResult.K_kappaAssist_active === 1 ? 'claim' : 'claims'},",
  "replace": "(${_i18n_pl(_hybridOrdResult.K_kappaAssist_active, _hybridOrdResult.K_kappaAssist_active === 1, [_hybridOrdResult.K_kappaAssist_active], '{0} reader claim', '{0} reader claims')},",
  "count": 1
 },
 {
  "id": "p53 hybcs-auto-claims",
  "find": "(${_hybridCSResult.K_auto_active} autonomous ${_hybridCSResult.K_auto_active === 1 ? 'claim' : 'claims'})",
  "replace": "(${_i18n_pl(_hybridCSResult.K_auto_active, _hybridCSResult.K_auto_active === 1, [_hybridCSResult.K_auto_active], '{0} autonomous claim', '{0} autonomous claims')})",
  "count": 1
 },
 {
  "id": "p54 hybcs-reader-claims",
  "find": "(${_hybridCSResult.K_cs_active} reader ${_hybridCSResult.K_cs_active === 1 ? 'claim' : 'claims'},",
  "replace": "(${_i18n_pl(_hybridCSResult.K_cs_active, _hybridCSResult.K_cs_active === 1, [_hybridCSResult.K_cs_active], '{0} reader claim', '{0} reader claims')},",
  "count": 1
 },
 {
  "id": "p55 hybcc-auto-claims",
  "find": "(${_hybridCCResult.K_auto_active} autonomous ${_hybridCCResult.K_auto_active === 1 ? 'claim' : 'claims'})",
  "replace": "(${_i18n_pl(_hybridCCResult.K_auto_active, _hybridCCResult.K_auto_active === 1, [_hybridCCResult.K_auto_active], '{0} autonomous claim', '{0} autonomous claims')})",
  "count": 1
 },
 {
  "id": "p56 hybcc-reader-claims",
  "find": "(${_hybridCCResult.K_cc_active} reader ${_hybridCCResult.K_cc_active === 1 ? 'claim' : 'claims'},",
  "replace": "(${_i18n_pl(_hybridCCResult.K_cc_active, _hybridCCResult.K_cc_active === 1, [_hybridCCResult.K_cc_active], '{0} reader claim', '{0} reader claims')},",
  "count": 1
 },
 {
  "id": "p57 mrmc-floor-units",
  "find": "× ${units} ${units === 1 ? 'unit' : 'units'} = ${perUnit * units};",
  "replace": "× ${_i18n_pl(units, units === 1, [units], '{0} unit', '{0} units')} = ${perUnit * units};",
  "count": 1
 },
 {
  "id": "p58 divisibility-classes-units",
  "find": "(${classes} ${classes === 1 ? 'class' : 'classes'}${units > 1 ? ` × ${units} ${units === 1 ? 'unit' : 'units'}` : ''}",
  "replace": "(${_i18n_pl(classes, classes === 1, [classes], '{0} class', '{0} classes')}${units > 1 ? ` × ${_i18n_pl(units, units === 1, [units], '{0} unit', '{0} units')}` : ''}",
  "count": 3
 },
 {
  "id": "p59 divisibility-overhead",
  "find": "The difference of <strong>${finalN - rN}</strong> ` +\n            `${finalN - rN === 1 ? 'sample' : 'samples'} is the divisibility overhead.`",
  "replace": "The difference of ` +\n            `${_i18n_pl(finalN - rN, finalN - rN === 1, [`<strong>${finalN - rN}</strong>`], '{0} sample', '{0} samples')} is the divisibility overhead.`",
  "count": 1
 },
 {
  "id": "p60 floor-units-samples",
  "find": "applied across <strong>${units}</strong> ${units === 1 ? 'unit' : 'units'} requires ` +\n            `<strong>${perUnit * units}</strong> total ${perUnit * units === 1 ? 'sample' : 'samples'}. ` +",
  "replace": "applied across ${_i18n_pl(units, units === 1, [`<strong>${units}</strong>`], '{0} unit', '{0} units')} requires ` +\n            `${_i18n_pl(perUnit * units, perUnit * units === 1, [`<strong>${perUnit * units}</strong>`], '{0} total sample', '{0} total samples')}. ` +",
  "count": 1
 },
 {
  "id": "p61 paired-claims",
  "find": "_ks9323 + ' paired ' + (_ks9323 === 1 ? 'claim' : 'claims') + ' of the strata routed to readers)'",
  "replace": "_i18n_pl(_ks9323, _ks9323 === 1, [_ks9323], '{0} paired claim', '{0} paired claims') + ' of the strata routed to readers)'",
  "count": 1
 },
 {
  "id": "p62 rounding-samples",
  "find": "`<strong>${(sumCeil - cohortCeil).toLocaleString(SCOPE_NUM_LOCALE)}</strong> ` +\n    `${sumCeil - cohortCeil === 1 ? 'sample' : 'samples'} is the rounding overhead, bounded ` +",
  "replace": "`${_i18n_pl(sumCeil - cohortCeil, sumCeil - cohortCeil === 1, [`<strong>${(sumCeil - cohortCeil).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} sample', '{0} samples')} is the rounding overhead, bounded ` +",
  "count": 1
 },
 {
  "id": "p63 budget-reserve",
  "find": "` The other ${fmt(_sl)} budgeted ${_sl === 1 ? 'case is' : 'cases are'} held in reserve: the exact",
  "replace": "` ${_i18n_pl(_sl, _sl === 1, [fmt(_sl)], 'The other {0} budgeted case is held in reserve', 'The other {0} budgeted cases are held in reserve')}: the exact",
  "count": 1
 },
 {
  "id": "p64 stratum-events",
  "find": "const _evN = (n) => n.toLocaleString(SCOPE_NUM_LOCALE) + (n === 1 ? ' event' : ' events');",
  "replace": "const _evN = (n) => _i18n_pl(n, n === 1, [n.toLocaleString(SCOPE_NUM_LOCALE)], '{0} event', '{0} events');",
  "count": 1
 },
 {
  "id": "p65 negative-cases",
  "find": "' at '+_v9231_fx(_M.ratioNP,2)+' negative case'+(Math.abs(_M.ratioNP-1)<1e-9?'':'s')+' per positive case'",
  "replace": "' at '+_i18n_pl(_v9231_fx(_M.ratioNP,2), Math.abs(_M.ratioNP-1)<1e-9, [_v9231_fx(_M.ratioNP,2)], '{0} negative case', '{0} negative cases')+' per positive case'",
  "count": 1
 },
 {
  "id": "p66 risk-strata",
  "find": "' With '+K+' risk strat'+(K===1?'um':'a')+' routed to the assisted arm, '+(K===1?'the paired claim is one':('the paired claims are '+K))+' of the workflow",
  "replace": "' With '+_i18n_pl(K, K===1, [K], '{0} risk stratum', '{0} risk strata')+' routed to the assisted arm, '+_i18n_pl1(K, K===1, [K], 'the paired claim is one', 'the paired claims are {0}')+' of the workflow",
  "count": 1
 },
 {
  "id": "p67 failure-modes",
  "find": "' labelled non-evaluable examples ('+G+' failure mode'+(G===1?'':'s')+'; n_neval,cat '",
  "replace": "' labelled non-evaluable examples ('+_i18n_pl(G, G===1, [G], '{0} failure mode', '{0} failure modes')+'; n_neval,cat '",
  "count": 1
 },
 {
  "id": "p68 methods-parts-per-patient",
  "find": "' patients at '+(Math.round(mb*100)/100).toLocaleString(SCOPE_NUM_LOCALE)+' part'+(mb===1?'':'s')+' per patient.'",
  "replace": "' patients at '+_i18n_pl(Math.round(mb*100)/100, mb===1, [(Math.round(mb*100)/100).toLocaleString(SCOPE_NUM_LOCALE)], '{0} part', '{0} parts')+' per patient.'",
  "count": 1
 },
 {
  "id": "p69 methods-per-arm-reader",
  "find": "(_Kr===1?'the reader-assisted claim at the full α':('the '+_Kr+' reader-assisted claims at α/'+Math.max(1,_Kr)+' (Bonferroni 1936; Dunn 1961)'))",
  "replace": "_i18n_pl1(_Kr, _Kr===1, [_Kr, Math.max(1,_Kr)], 'the reader-assisted claim at the full α', 'the {0} reader-assisted claims at α/{1} (Bonferroni 1936; Dunn 1961)')",
  "count": 1
 },
 {
  "id": "p70 methods-per-arm-autonomous",
  "find": "(_Kau===1?'the autonomous claim':'each autonomous claim')",
  "replace": "_i18n_pl1(_Kau, _Kau===1, null, 'the autonomous claim', 'each autonomous claim')",
  "count": 1
 },
 {
  "id": "p71 entered-not-applied",
  "find": "parts.push('The entered '+_list9303(_na9302)+' '+(_na9302.length>1?'describe':'describes')+' the autonomous evaluation and '+(_na9302.length>1?'were':'was')+' not applied to the '+_who9308+' '+_unitR9303+'.');",
  "replace": "parts.push(_i18n_pl1(_na9302.length, !(_na9302.length>1), [_list9303(_na9302), _who9308, _unitR9303], 'The entered {0} describes the autonomous evaluation and was not applied to the {1} {2}.', 'The entered {0} describe the autonomous evaluation and were not applied to the {1} {2}.'));",
  "count": 1
 },
 {
  "id": "p72 methods-revalidations",
  "find": "' and K = '+_v9231_fx(c.K,2)+' re-validation'+(Math.abs(c.K-1)<1e-9?'':'s')+' per year, the chance",
  "replace": "' and K = '+_i18n_pl(_v9231_fx(c.K,2), Math.abs(c.K-1)<1e-9, [_v9231_fx(c.K,2)], '{0} re-validation', '{0} re-validations')+' per year, the chance",
  "count": 1
 },
 {
  "id": "p73 methods-endpoint-checks",
  "find": "'. With '+mT+' endpoint check'+(mT>1?'s per re-validation, taken as independent':' per re-validation')+kTxt",
  "replace": "'. With '+_i18n_pl(mT, !(mT>1), [mT], '{0} endpoint check', '{0} endpoint checks')+(mT>1?' per re-validation, taken as independent':' per re-validation')+kTxt",
  "count": 1
 },
 {
  "id": "p74 budget-line-reserve",
  "find": "'; ' + _v9298_fmtInt(_sl9323) + (_sl9323 === 1 ? ' case is' : ' cases are') + ' held in reserve, because",
  "replace": "'; ' + _i18n_pl(_sl9323, _sl9323 === 1, [_v9298_fmtInt(_sl9323)], '{0} case is held in reserve', '{0} cases are held in reserve') + ', because",
  "count": 1
 },
 {
  "id": "p75 rows-hold",
  "find": "short.length + ' row' + (short.length > 1 ? 's hold' : ' holds')",
  "replace": "_i18n_pl(short.length, !(short.length > 1), [short.length], '{0} row holds', '{0} rows hold')",
  "count": 1
 },
 {
  "id": "p76 reader-cases",
  "find": "≈ ${n.toLocaleString(SCOPE_NUM_LOCALE)} reader ${n === 1 ? 'case' : 'cases'} at the per-claim α",
  "replace": "≈ ${_i18n_pl(n, n === 1, [n.toLocaleString(SCOPE_NUM_LOCALE)], '{0} reader case', '{0} reader cases')} at the per-claim α",
  "count": 2
 },
 {
  "id": "p77 lc-unit-flag",
  "find": "const _u9320s = (last._v9319_tile && last._v9319_tile.applies && last._v9319_tile.labels === 'tile') ? ['part', 'parts'] : ['sample', 'samples'],",
  "replace": "const _tl9320s = !!(last._v9319_tile && last._v9319_tile.applies && last._v9319_tile.labels === 'tile'), _u9320s = _tl9320s ? ['part', 'parts'] : ['sample', 'samples'],",
  "count": 1
 },
 {
  "id": "p78 lc-with-only",
  "find": "With only ${d.available.toLocaleString(SCOPE_NUM_LOCALE)} ${Number(d.available) === 1 ? _u9320s[0] : _u9320s[1]} (vs",
  "replace": "With only ${_tl9320s ? _i18n_pl(Number(d.available), Number(d.available) === 1, [d.available.toLocaleString(SCOPE_NUM_LOCALE)], '{0} part', '{0} parts') : _i18n_pl(Number(d.available), Number(d.available) === 1, [d.available.toLocaleString(SCOPE_NUM_LOCALE)], '{0} sample', '{0} samples')} (vs",
  "count": 1
 },
 {
  "id": "p79 available-cases",
  "find": "<strong>${Number(d.available).toLocaleString(SCOPE_NUM_LOCALE)}</strong> available ${Number(d.available) === 1 ? 'case' : 'cases'}",
  "replace": "${_i18n_pl(Number(d.available), Number(d.available) === 1, [`<strong>${Number(d.available).toLocaleString(SCOPE_NUM_LOCALE)}</strong>`], '{0} available case', '{0} available cases')}",
  "count": 2
 },
 {
  "id": "p80 available-cases-txt",
  "find": "<strong>${_availTxt}</strong> available ${Number(d.available) === 1 ? 'case' : 'cases'}",
  "replace": "${_i18n_pl(Number(d.available), Number(d.available) === 1, [`<strong>${_availTxt}</strong>`], '{0} available case', '{0} available cases')}",
  "count": 1
 },
 {
  "id": "p81 share-hidden-selections",
  "find": "' (' + _sdHidden + ' study-design ' + (_sdHidden === 1 ? 'selection' : 'selections') + ' not applicable to this combination are also encoded for exact restore)'",
  "replace": "' (' + _i18n_pl(_sdHidden, _sdHidden === 1, [_sdHidden], '{0} study-design selection not applicable to this combination are also encoded for exact restore', '{0} study-design selections not applicable to this combination are also encoded for exact restore') + ')'",
  "count": 1
 },
 {
  "id": "p82 share-default-values",
  "find": "' (' + _compSame9323 + ' composition or strata ' + (_compSame9323 === 1 ? 'value' : 'values') + ' equal to this combination\\'s defaults ' + (_compSame9323 === 1 ? 'is' : 'are') + ' also encoded for exact restore)'",
  "replace": "' (' + _i18n_pl(_compSame9323, _compSame9323 === 1, [_compSame9323], '{0} composition or strata value equal to this combination\\'s defaults is also encoded for exact restore', '{0} composition or strata values equal to this combination\\'s defaults are also encoded for exact restore') + ')'",
  "count": 1
 },
 {
  "id": "p83 version-check-span",
  "find": "span = _u + (_VC.gapMs >= 60000 ? ' minute' : ' second') + (_u === 1 ? '' : 's');",
  "replace": "span = (_VC.gapMs >= 60000) ? _i18n_pl(_u, _u === 1, [_u], '{0} minute', '{0} minutes') : _i18n_pl(_u, _u === 1, [_u], '{0} second', '{0} seconds');",
  "count": 1
 },
 {
  "id": "p84 formula-labels",
  "find": "      ['activeFormulaLabel', 'formulaText', 'Active formula', 'Active formulas'],   // 93.39 (#749): the plural is a phrase of its own\n      ['semanticFormulaLabel', 'semanticFormulaText', 'Semantic formula', 'Semantic formulas'],\n      ['semanticFormulaWithValuesLabel', 'semanticFormulaWithValuesText', 'Semantic formula with current values', 'Semantic formulas with current values'],\n      ['frequencyActiveFormulaLabel', 'frequencyFormulaText', 'Active formula', 'Active formulas'],\n      ['frequencySemanticFormulaLabel', 'frequencySemanticText', 'Semantic formula', 'Semantic formulas'],\n      ['frequencySemanticValuesFormulaLabel', 'frequencySemanticValuesText', 'Semantic formula with current values', 'Semantic formulas with current values'],\n    ];\n    for (const [labelId, containerId, singular, plural9339] of pairs) {\n      // v91.98 HP-4: pass IDs directly (kernel-pure)\n      const n = countFormulas(containerId);\n      let newText;\n      if (n > 1) {\n        // Pluralize \"formula\" → \"formulas\" (preserve trailing modifier text like \"with current values\")\n        newText = plural9339;\n      } else {\n        newText = singular;\n      }",
  "replace": "      ['activeFormulaLabel', 'formulaText', (n) => _i18n_pl1(n, !(n > 1), null, 'Active formula', 'Active formulas')],   // 93.39 (#749): the plural is a phrase of its own; #752: chosen by the count\n      ['semanticFormulaLabel', 'semanticFormulaText', (n) => _i18n_pl1(n, !(n > 1), null, 'Semantic formula', 'Semantic formulas')],\n      ['semanticFormulaWithValuesLabel', 'semanticFormulaWithValuesText', (n) => _i18n_pl1(n, !(n > 1), null, 'Semantic formula with current values', 'Semantic formulas with current values')],\n      ['frequencyActiveFormulaLabel', 'frequencyFormulaText', (n) => _i18n_pl1(n, !(n > 1), null, 'Active formula', 'Active formulas')],\n      ['frequencySemanticFormulaLabel', 'frequencySemanticText', (n) => _i18n_pl1(n, !(n > 1), null, 'Semantic formula', 'Semantic formulas')],\n      ['frequencySemanticValuesFormulaLabel', 'frequencySemanticValuesText', (n) => _i18n_pl1(n, !(n > 1), null, 'Semantic formula with current values', 'Semantic formulas with current values')],\n    ];\n    for (const [labelId, containerId, label9339] of pairs) {\n      // v91.98 HP-4: pass IDs directly (kernel-pure)\n      const n = countFormulas(containerId);\n      // #752: the label for this count, whole (\"Active formula\" for one or none, \"Active formulas\" for more; a translated page by its own rules)\n      const newText = label9339(n);",
  "count": 1
 }
];
// #752 (coordinator's item): labels drawn by code that found their glossary entry only by their English text (work/gloss-edits.txt)
const GLOSS_EDITS = [
 {
  "id": "g01 per-bin-min-label",
  "find": "<label for=\"perBinMinTarget\" class=\"pste-field-label\">Recommended minimum samples per bin</label>",
  "replace": "<label data-v9339-gloss=\"perSubgroupMinTarget\" for=\"perBinMinTarget\" class=\"pste-field-label\">Recommended minimum samples per bin</label>",
  "count": 1
 },
 {
  "id": "g02 per-ordinal-min-label",
  "find": "<label for=\"perOrdinalMinTarget\" class=\"pste-field-label\">Recommended minimum samples per ordinal level</label>",
  "replace": "<label data-v9339-gloss=\"perSubgroupMinTarget\" for=\"perOrdinalMinTarget\" class=\"pste-field-label\">Recommended minimum samples per ordinal level</label>",
  "count": 2
 },
 {
  "id": "g03 per-class-nat-min-label",
  "find": "<label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${(outcome === 'multi') ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "replace": "<label data-v9339-gloss=\"${(outcome === 'multi') ? '' : 'perSubgroupMinTarget'}\" for=\"perClassNatMinTarget\" class=\"pste-field-label\">${(outcome === 'multi') ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "count": 1
 },
 {
  "id": "g04 per-class-nat-min-label-nm",
  "find": "<label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v911nm_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "replace": "<label data-v9339-gloss=\"${_v911nm_isMulti ? '' : 'perSubgroupMinTarget'}\" for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v911nm_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "count": 1
 },
 {
  "id": "g05 per-class-nat-min-label-uniform",
  "find": "<label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v9160D_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "replace": "<label data-v9339-gloss=\"${_v9160D_isMulti ? '' : 'perSubgroupMinTarget'}\" for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v9160D_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>",
  "count": 1
 }
];

// --- the edits, in order; each anchor must occur exactly `count` times -------------------------------------------------------------------
const E = (id, find, replace, count = 1) => ({ id, find, replace, count });
const GEN = {
  "suffix": [
  {
  "id": "plural day",
  "find": "day${d === 1 ? '' : 's'}",
  "replace": "${d === 1 ? 'day' : 'days'}",
  "count": 1
  },
  {
  "id": "plural week",
  "find": "week${w === 1 ? '' : 's'}",
  "replace": "${w === 1 ? 'week' : 'weeks'}",
  "count": 1
  },
  {
  "id": "plural month",
  "find": "month${parseFloat(m) === 1 ? '' : 's'}",
  "replace": "${parseFloat(m) === 1 ? 'month' : 'months'}",
  "count": 1
  },
  {
  "id": "plural chart",
  "find": "chart${D.charts.length === 1 ? '' : 's'}",
  "replace": "${D.charts.length === 1 ? 'chart' : 'charts'}",
  "count": 1
  },
  {
  "id": "plural specimen",
  "find": "specimen${opts.stepSize === 1 ? '' : 's'}",
  "replace": "${opts.stepSize === 1 ? 'specimen' : 'specimens'}",
  "count": 1
  },
  {
  "id": "plural case",
  "find": "case${opts.stepSize === 2 ? '' : 's'}",
  "replace": "${opts.stepSize === 2 ? 'case' : 'cases'}",
  "count": 1
  },
  {
  "id": "plural part",
  "find": "part' + (mb === 1 ? '' : 's')",
  "replace": "' + (mb === 1 ? 'part' : 'parts')",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${Ku === 1 ? '' : 's'}",
  "replace": "${Ku === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${cm.K_auto === 1 ? '' : 's'}",
  "replace": "${cm.K_auto === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${cm.K_reader === 1 ? '' : 's'}",
  "replace": "${cm.K_reader === 1 ? 'claim' : 'claims'}",
  "count": 2
  },
  {
  "id": "plural claim",
  "find": "claim' + (r.K_active === 1 ? '' : 's')",
  "replace": "' + (r.K_active === 1 ? 'claim' : 'claims')",
  "count": 1
  },
  {
  "id": "plural case",
  "find": "case${_rawN === 1 ? '' : 's'}",
  "replace": "${_rawN === 1 ? 'case' : 'cases'}",
  "count": 1
  },
  {
  "id": "plural check",
  "find": "check${_mTot > 1 ? 's' : ''}",
  "replace": "${_mTot > 1 ? 'checks' : 'check'}",
  "count": 2
  },
  {
  "id": "plural factor",
  "find": "factor${drivers.length > 1 ? 's' : ''}",
  "replace": "${drivers.length > 1 ? 'factors' : 'factor'}",
  "count": 1
  },
  {
  "id": "plural year",
  "find": "year${T_v === 1 ? '' : 's'}",
  "replace": "${T_v === 1 ? 'year' : 'years'}",
  "count": 2
  },
  {
  "id": "plural patient",
  "find": "patient${diff===1?'':'s'}",
  "replace": "${diff===1?'patient':'patients'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridResult.K_auto_active === 1 ? '' : 's'}",
  "replace": "${_hybridResult.K_auto_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridResult.K_mrmc_active === 1 ? '' : 's'}",
  "replace": "${_hybridResult.K_mrmc_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridOrdResult.K_auto_active === 1 ? '' : 's'}",
  "replace": "${_hybridOrdResult.K_auto_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridOrdResult.K_kappaAssist_active === 1 ? '' : 's'}",
  "replace": "${_hybridOrdResult.K_kappaAssist_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridCSResult.K_auto_active === 1 ? '' : 's'}",
  "replace": "${_hybridCSResult.K_auto_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridCSResult.K_cs_active === 1 ? '' : 's'}",
  "replace": "${_hybridCSResult.K_cs_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridCCResult.K_auto_active === 1 ? '' : 's'}",
  "replace": "${_hybridCCResult.K_auto_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim${_hybridCCResult.K_cc_active === 1 ? '' : 's'}",
  "replace": "${_hybridCCResult.K_cc_active === 1 ? 'claim' : 'claims'}",
  "count": 1
  },
  {
  "id": "plural unit",
  "find": "unit${units === 1 ? '' : 's'}",
  "replace": "${units === 1 ? 'unit' : 'units'}",
  "count": 5
  },
  {
  "id": "plural class",
  "find": "class${classes === 1 ? '' : 'es'}",
  "replace": "${classes === 1 ? 'class' : 'classes'}",
  "count": 3
  },
  {
  "id": "plural sample",
  "find": "sample${finalN - rN === 1 ? '' : 's'}",
  "replace": "${finalN - rN === 1 ? 'sample' : 'samples'}",
  "count": 1
  },
  {
  "id": "plural sample",
  "find": "sample${perUnit * units === 1 ? '' : 's'}",
  "replace": "${perUnit * units === 1 ? 'sample' : 'samples'}",
  "count": 1
  },
  {
  "id": "plural claim",
  "find": "claim' + (_ks9323 === 1 ? '' : 's')",
  "replace": "' + (_ks9323 === 1 ? 'claim' : 'claims')",
  "count": 1
  },
  {
  "id": "plural case",
  "find": "case${n === 1 ? '' : 's'}",
  "replace": "${n === 1 ? 'case' : 'cases'}",
  "count": 2
  },
  {
  "id": "plural case",
  "find": "case${Number(d.available) === 1 ? '' : 's'}",
  "replace": "${Number(d.available) === 1 ? 'case' : 'cases'}",
  "count": 3
  },
  {
  "id": "plural selection",
  "find": "selection' + (_sdHidden === 1 ? '' : 's')",
  "replace": "' + (_sdHidden === 1 ? 'selection' : 'selections')",
  "count": 1
  },
  {
  "id": "plural value",
  "find": "value' + (_compSame9323 === 1 ? '' : 's')",
  "replace": "' + (_compSame9323 === 1 ? 'value' : 'values')",
  "count": 1
  }
  ],
  "unbounded": [
  {
  "id": "unbounded L44982",
  "find": "        const ciText = '95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(hi) ? hi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded');   // v93.23 (RES-16): a per-stratum planning interval",
  "replace": "        const ciText = '95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(hi) ? hi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text);   // v93.23 (RES-16): a per-stratum planning interval",
  "count": 1
  },
  {
  "id": "unbounded L44984",
  "find": "        _v9339_put(ciDiv, _v9339_ci(lo, isFinite(hi) ? hi : Infinity, lo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(hi) ? hi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded', { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "replace": "        _v9339_put(ciDiv, _v9339_ci(lo, isFinite(hi) ? hi : Infinity, lo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(hi) ? hi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text, { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L45010",
  "find": "          _setText(aDiv, '95% CI: ' + aLo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(aHi) ? aHi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded'));",
  "replace": "          _setText(aDiv, '95% CI: ' + aLo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(aHi) ? aHi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text));",
  "count": 1
  },
  {
  "id": "unbounded L45011",
  "find": "          _v9339_put(aDiv, _v9339_ci(aLo, aHi, aLo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(aHi) ? aHi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded', { pfx: '95% CI: ' }));",
  "replace": "          _v9339_put(aDiv, _v9339_ci(aLo, aHi, aLo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(aHi) ? aHi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text, { pfx: '95% CI: ' }));",
  "count": 1
  },
  {
  "id": "unbounded L72359",
  "find": "      else { const _lo = Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0); _txt = _pfx + _lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – unbounded' + (trueMcResult.median === Infinity ? '; median unbounded' : '') + ' (' + (_c ? _v9336_n(_c.unattainable) : '?') + '/' + (_c ? _v9336_n(_c.attempted) : '?') + ' draws unattainable)'; }",
  "replace": "      else { const _lo = Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0); _txt = _pfx + _lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + _I18N_CI_WORDS.unbounded.text + (trueMcResult.median === Infinity ? '; median unbounded' : '') + ' (' + _i18n_unattNote(_c) + ')'; }",
  "count": 1
  },
  {
  "id": "unbounded L72362",
  "find": "        _v9339_put(_ciEl, _isUnavail ? { ci: { lo: null, hi: null, pfx: _pfx } } : (_isInc ? _v9339_incompleteRec(_rT, _pfx) : _v9339_ci(Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0), Infinity, (Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0)).toLocaleString(SCOPE_NUM_LOCALE), 'unbounded', { pfx: _pfx, note: _v9339_unbNote(trueMcResult) })));   // 93.39 (#749)",
  "replace": "        _v9339_put(_ciEl, _isUnavail ? { ci: { lo: null, hi: null, pfx: _pfx } } : (_isInc ? _v9339_incompleteRec(_rT, _pfx) : _v9339_ci(Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0), Infinity, (Math.max(1, Math.floor(isFinite(trueMcResult.lo) ? trueMcResult.lo : 1)) + ((targetCiId === 'nTotalCIValue') ? _v9335_totalShift(_prTmc) : 0)).toLocaleString(SCOPE_NUM_LOCALE), _I18N_CI_WORDS.unbounded.text, { pfx: _pfx, note: _v9339_unbNote(trueMcResult) })));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L72501",
  "find": "    return _v9339_ci(lo, hi, lo.toLocaleString(SCOPE_NUM_LOCALE), (hi === Infinity) ? 'unbounded' : hi.toLocaleString(SCOPE_NUM_LOCALE), { pfx: pfx, note: note });",
  "replace": "    return _v9339_ci(lo, hi, lo.toLocaleString(SCOPE_NUM_LOCALE), (hi === Infinity) ? _I18N_CI_WORDS.unbounded.text : hi.toLocaleString(SCOPE_NUM_LOCALE), { pfx: pfx, note: note });",
  "count": 1
  },
  {
  "id": "unbounded L72521",
  "find": "    const lo = rs.lo === Infinity ? 'unbounded' : Math.floor(rs.lo).toLocaleString(SCOPE_NUM_LOCALE);",
  "replace": "    const lo = rs.lo === Infinity ? _I18N_CI_WORDS.unbounded.text : Math.floor(rs.lo).toLocaleString(SCOPE_NUM_LOCALE);",
  "count": 1
  },
  {
  "id": "unbounded L72522",
  "find": "    const hi = rs.hi === Infinity ? 'unbounded' : Math.ceil(rs.hi).toLocaleString(SCOPE_NUM_LOCALE);",
  "replace": "    const hi = rs.hi === Infinity ? _I18N_CI_WORDS.unbounded.text : Math.ceil(rs.hi).toLocaleString(SCOPE_NUM_LOCALE);",
  "count": 1
  },
  {
  "id": "unbounded L72525",
  "find": "    return pfx + (rs.lo === Infinity ? 'unbounded' : lo + ' – ' + hi)",
  "replace": "    return pfx + (rs.lo === Infinity ? _I18N_CI_WORDS.unbounded.text : lo + ' – ' + hi)",
  "count": 1
  },
  {
  "id": "unbounded L72579",
  "find": "    const hi = isFinite(cond.hi) ? Math.ceil(cond.hi).toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded';",
  "replace": "    const hi = isFinite(cond.hi) ? Math.ceil(cond.hi).toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text;",
  "count": 1
  },
  {
  "id": "unbounded L72604",
  "find": "      txt = '95% UI: ' + (isFinite(uLo) ? uLo.toLocaleString(SCOPE_NUM_LOCALE) : '1') + ' – unbounded' + (medUnb ? '; median unbounded' : '')",
  "replace": "      txt = '95% UI: ' + (isFinite(uLo) ? uLo.toLocaleString(SCOPE_NUM_LOCALE) : '1') + ' – ' + _I18N_CI_WORDS.unbounded.text + (medUnb ? '; median unbounded' : '')",
  "count": 1
  },
  {
  "id": "unbounded L72606",
  "find": "      m9339 = _v9339_ci(isFinite(uLo) ? uLo : 1, Infinity, isFinite(uLo) ? uLo.toLocaleString(SCOPE_NUM_LOCALE) : '1', 'unbounded', { pfx: '95% UI: ', note: (c ? _v9336_n(c.unattainable) : '?') + '/' + (c ? _v9336_n(c.attempted) : '?') + ' draws unattainable' });   // 93.39 (#749)",
  "replace": "      m9339 = _v9339_ci(isFinite(uLo) ? uLo : 1, Infinity, isFinite(uLo) ? uLo.toLocaleString(SCOPE_NUM_LOCALE) : '1', _I18N_CI_WORDS.unbounded.text, { pfx: '95% UI: ', note: _i18n_unattNote(c) });   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L74113",
  "find": "      R('setText', { id: ciId, value: (isFinite(lo) && (isFinite(hi) || hi === Infinity)) ? (_v9323_ciPfx(ciId) + fmt(lo) + ' – ' + (hi === Infinity ? 'unbounded' : fmt(hi))) : '',",
  "replace": "      R('setText', { id: ciId, value: (isFinite(lo) && (isFinite(hi) || hi === Infinity)) ? (_v9323_ciPfx(ciId) + fmt(lo) + ' – ' + (hi === Infinity ? _I18N_CI_WORDS.unbounded.text : fmt(hi))) : '',",
  "count": 1
  },
  {
  "id": "unbounded L74114",
  "find": "        v9339: _ok9339 ? _v9339_ci(_l9339.n, _h9339 ? _h9339.n : Infinity, _l9339.t, _h9339 ? _h9339.t : 'unbounded', { lq: _l9339.q, hq: _h9339 ? _h9339.q : null, pfx: _v9323_ciPfx(ciId) }) : null });",
  "replace": "        v9339: _ok9339 ? _v9339_ci(_l9339.n, _h9339 ? _h9339.n : Infinity, _l9339.t, _h9339 ? _h9339.t : _I18N_CI_WORDS.unbounded.text, { lq: _l9339.q, hq: _h9339 ? _h9339.q : null, pfx: _v9323_ciPfx(ciId) }) : null });",
  "count": 1
  },
  {
  "id": "unbounded L74251",
  "find": "      el.textContent = _v9323_ciPfx('nLCCIValue') + iv.lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(iv.hi) ? iv.hi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded');",
  "replace": "      el.textContent = _v9323_ciPfx('nLCCIValue') + iv.lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (isFinite(iv.hi) ? iv.hi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text);",
  "count": 1
  },
  {
  "id": "unbounded L74252",
  "find": "      _v9339_put(el, _v9339_ci(iv.lo, isFinite(iv.hi) ? iv.hi : Infinity, iv.lo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(iv.hi) ? iv.hi.toLocaleString(SCOPE_NUM_LOCALE) : 'unbounded', { pfx: _v9323_ciPfx('nLCCIValue') }));   // 93.39 (#749)",
  "replace": "      _v9339_put(el, _v9339_ci(iv.lo, isFinite(iv.hi) ? iv.hi : Infinity, iv.lo.toLocaleString(SCOPE_NUM_LOCALE), isFinite(iv.hi) ? iv.hi.toLocaleString(SCOPE_NUM_LOCALE) : _I18N_CI_WORDS.unbounded.text, { pfx: _v9323_ciPfx('nLCCIValue') }));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L74292",
  "find": "      el.textContent = '95% UI: ' + _l36.toLocaleString(SCOPE_NUM_LOCALE) + ' – unbounded';   // v93.35 (#538 item 1), v93.36 (#622 item 1): _v9336_scaledLimits",
  "replace": "      el.textContent = '95% UI: ' + _l36.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + _I18N_CI_WORDS.unbounded.text;   // v93.35 (#538 item 1), v93.36 (#622 item 1): _v9336_scaledLimits",
  "count": 1
  },
  {
  "id": "unbounded L74293",
  "find": "      _v9339_put(el, _v9339_ci(_l36, Infinity, _l36.toLocaleString(SCOPE_NUM_LOCALE), 'unbounded', { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "replace": "      _v9339_put(el, _v9339_ci(_l36, Infinity, _l36.toLocaleString(SCOPE_NUM_LOCALE), _I18N_CI_WORDS.unbounded.text, { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L74306",
  "find": "        el.textContent = '95% UI: ' + _nl36.toLocaleString(SCOPE_NUM_LOCALE) + ' – unbounded'; _v9339_put(el, _v9339_ci(_nl36, Infinity, _nl36.toLocaleString(SCOPE_NUM_LOCALE), 'unbounded', { pfx: '95% UI: ' })); _v9335_syncShadowText('trainingNonEventsCIValue', el.textContent); try { if (typeof _v9220_inlineCiMarker === 'function') _v9220_inlineCiMarker(el); } catch (_i) {} }",
  "replace": "        el.textContent = '95% UI: ' + _nl36.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + _I18N_CI_WORDS.unbounded.text; _v9339_put(el, _v9339_ci(_nl36, Infinity, _nl36.toLocaleString(SCOPE_NUM_LOCALE), _I18N_CI_WORDS.unbounded.text, { pfx: '95% UI: ' })); _v9335_syncShadowText('trainingNonEventsCIValue', el.textContent); try { if (typeof _v9220_inlineCiMarker === 'function') _v9220_inlineCiMarker(el); } catch (_i) {} }",
  "count": 1
  },
  {
  "id": "unbounded L74314",
  "find": "        el.textContent = _v9323_ciPfx(m[0]) + f(e.lo) + ' – ' + (isFinite(e.hi) ? f(e.hi) : 'unbounded'); _v9339_put(el, _v9339_ci(m[3] ? _v9339_shown(e.lo, m[3]) : Math.round(e.lo), isFinite(e.hi) ? (m[3] ? _v9339_shown(e.hi, m[3]) : Math.round(e.hi)) : Infinity, f(e.lo), isFinite(e.hi) ? f(e.hi) : 'unbounded', { pfx: _v9323_ciPfx(m[0]) })); _v9335_syncShadowText(m[0], el.textContent);",
  "replace": "        el.textContent = _v9323_ciPfx(m[0]) + f(e.lo) + ' – ' + (isFinite(e.hi) ? f(e.hi) : _I18N_CI_WORDS.unbounded.text); _v9339_put(el, _v9339_ci(m[3] ? _v9339_shown(e.lo, m[3]) : Math.round(e.lo), isFinite(e.hi) ? (m[3] ? _v9339_shown(e.hi, m[3]) : Math.round(e.hi)) : Infinity, f(e.lo), isFinite(e.hi) ? f(e.hi) : _I18N_CI_WORDS.unbounded.text, { pfx: _v9323_ciPfx(m[0]) })); _v9335_syncShadowText(m[0], el.textContent);",
  "count": 1
  },
  {
  "id": "unbounded L74451",
  "find": "        const txt = (f.hi === Infinity) ? ('95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – unbounded') : ('95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE));",
  "replace": "        const txt = (f.hi === Infinity) ? ('95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + _I18N_CI_WORDS.unbounded.text) : ('95% UI: ' + lo.toLocaleString(SCOPE_NUM_LOCALE) + ' – ' + (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE));",
  "count": 1
  },
  {
  "id": "unbounded L74453",
  "find": "        if (stEl) _v9339_put(stEl, _v9339_ci(lo, (f.hi === Infinity) ? Infinity : Math.ceil(f.hi) + _d35q, lo.toLocaleString(SCOPE_NUM_LOCALE), (f.hi === Infinity) ? 'unbounded' : (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE), { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "replace": "        if (stEl) _v9339_put(stEl, _v9339_ci(lo, (f.hi === Infinity) ? Infinity : Math.ceil(f.hi) + _d35q, lo.toLocaleString(SCOPE_NUM_LOCALE), (f.hi === Infinity) ? _I18N_CI_WORDS.unbounded.text : (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE), { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L74454",
  "find": "        _v9339_put(el, _v9339_ci(lo, (f.hi === Infinity) ? Infinity : Math.ceil(f.hi) + _d35q, lo.toLocaleString(SCOPE_NUM_LOCALE), (f.hi === Infinity) ? 'unbounded' : (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE), { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "replace": "        _v9339_put(el, _v9339_ci(lo, (f.hi === Infinity) ? Infinity : Math.ceil(f.hi) + _d35q, lo.toLocaleString(SCOPE_NUM_LOCALE), (f.hi === Infinity) ? _I18N_CI_WORDS.unbounded.text : (Math.ceil(f.hi) + _d35q).toLocaleString(SCOPE_NUM_LOCALE), { pfx: '95% UI: ' }));   // 93.39 (#749)",
  "count": 1
  },
  {
  "id": "unbounded L81440",
  "find": "    if(_rs && _rs.n>0) s+='; the interval conditional on the '+_v9336_n(_rs.n)+' draws that resolved is '+(_rs.lo===Infinity?'unbounded':(_lo9335(_rs.lo)+' – '+(_rs.hi===Infinity?'unbounded':_hi9335(_rs.hi))))+(_un9336m>0?(' ('+_v9336_n(_un9336m)+' of them required an unattainable design and are counted as unbounded)'):'')+' and is a planning sensitivity summary of the stated priors';",
  "replace": "    if(_rs && _rs.n>0) s+='; the interval conditional on the '+_v9336_n(_rs.n)+' draws that resolved is '+(_rs.lo===Infinity?_I18N_CI_WORDS.unbounded.text:(_lo9335(_rs.lo)+' – '+(_rs.hi===Infinity?_I18N_CI_WORDS.unbounded.text:_hi9335(_rs.hi))))+(_un9336m>0?(' ('+_v9336_n(_un9336m)+' of them required an unattainable design and are counted as unbounded)'):'')+' and is a planning sensitivity summary of the stated priors';",
  "count": 1
  },
  {
  "id": "unbounded L81449",
  "find": "    var _m = (ci && typeof ci === 'object' && ci.lt) ? [null, ci.lt, ci.unb ? 'unbounded' : ci.ht] : null;   // v93.36 (#641); 93.39 (#749): the recorded interval",
  "replace": "    var _m = (ci && typeof ci === 'object' && ci.lt) ? [null, ci.lt, ci.unb ? _I18N_CI_WORDS.unbounded.text : ci.ht] : null;   // v93.36 (#641); 93.39 (#749): the recorded interval",
  "count": 1
  },
  {
  "id": "unattainable note L72605",
  "find": "          + ' (' + (c ? _v9336_n(c.unattainable) : '?') + '/' + (c ? _v9336_n(c.attempted) : '?') + ' draws unattainable)';   // v93.36 (#617 item 3)",
  "replace": "          + ' (' + _i18n_unattNote(c) + ')';   // v93.36 (#617 item 3)",
  "count": 1
  }
  ]
  };   // work/author.mjs on the 93.39 source: the suffix plurals and the printers of an unbounded upper limit
const EDITS = [
  // the helpers, after getShortageRowTermLower
  E('helpers', "function getShortageRowTermLower(outcome) {\n  const t = getShortageRowTerm(outcome);\n  return t.toLowerCase();\n}\n",
    "function getShortageRowTermLower(outcome) {\n  const t = getShortageRowTerm(outcome);\n  return t.toLowerCase();\n}\n" + HELPERS),
  // 1. the Limited-sample row words
  E('1 row words', "  const term = getShortageRowTermLower(last.outcome);\n  const termPlural = (TERM === 'CLASS') ? 'classes' : (term + 's');",
    "  const _rw748 = _i18n_rowWords(last.outcome);   // #748: the display words of this row term (TERM stays the code)\n  const term = _rw748.singular;\n  const termPlural = _rw748.plural;"),
  E('1 toggle labels', "        ? `USING PER-${TERM} COLLECTION TARGET, SWITCH TO PER-${TERM} MINIMUM`\n        : `USING PER-${TERM} MINIMUM, SWITCH TO PER-${TERM} COLLECTION TARGET`;",
    "        ? _rw748.toggleTarget   // #748: whole labels per row term\n        : _rw748.toggleMin;"),
  E('1 a/an row', "${/^[aeiou]/.test(_v9302_rowNoun(last.outcome)) ? 'an' : 'a'} ${_v9302_rowNoun(last.outcome)}", '${_rw748.text}', 2),
  E('1 row noun', "reports the accuracy that ${_v9302_rowNoun(last.outcome)}'s samples", "reports the accuracy that ${_rw748.row.singular}'s samples"),
  E('1 bottom line', "_v9322_paintBottomLine({ kind: 'rows', term: (term === 'ordinal') ? 'ordinal level' : term, termPlural: (term === 'ordinal') ? 'ordinal levels' : termPlural,",
    "_v9322_paintBottomLine({ kind: 'rows', term: _rw748.row.singular, termPlural: _rw748.row.plural,"),
  E('1 rowNoun', "function _v9302_rowNoun(outcome) { const n = (typeof getShortageRowTermLower === 'function') ? getShortageRowTermLower(outcome) : 'class'; return (n === 'ordinal') ? 'ordinal level' : n; }",
    "function _v9302_rowNoun(outcome) { return _i18n_rowWords(outcome).row.singular; }   // #748: the display noun from the row-word table"),
  E('1 bindingLead nouns', "  const noun0 = contextNoun || ((typeof getShortageRowTermLower === 'function') ? getShortageRowTermLower(outcome) : 'class');\n  const noun = (noun0 === 'ordinal') ? 'ordinal level' : noun0;\n  const nouns = (noun === 'ordinal level') ? 'ordinal levels' : _v9302_nounPlural(noun);",
    "  const _rw748 = _i18n_rowWords(outcome);   // #748: the row's display words (a caller's contextNoun is the row noun it showed)\n  const noun = contextNoun || _rw748.row.singular;\n  const nouns = (noun === _rw748.row.singular) ? _rw748.binding.plural : _v9302_nounPlural(noun);"),
  E('1 ordinal code', "const _tn9323 = (term === 'ordinal') ? 'ordinal level' : term;", 'const _tn9323 = _rw748.row.singular;   // #748: the display noun (TERM decides)'),
  // 2. the monitoring event's plural
  E('2 getEventLabel', "function getEventLabel(phase, includePerPrefix = false) {\n  let bare;\n  if (phase === 'validation') bare = 're-validation';\n  else if (phase === 'verification-samd' || phase === 'verification-ivd') bare = 're-verification';\n  else bare = 'event';\n  return includePerPrefix ? `per ${bare}` : bare;\n}",
    "function getEventLabel(phase, includePerPrefix = false, plural = false) {   // #748: plural = true gives the plural (the callers wrote `${eventLabel}s`)\n  let bare;\n  if (phase === 'validation') bare = plural ? 're-validations' : 're-validation';\n  else if (phase === 'verification-samd' || phase === 'verification-ivd') bare = plural ? 're-verifications' : 're-verification';\n  else bare = plural ? 'events' : 'event';\n  return includePerPrefix ? `per ${bare}` : bare;\n}"),
  E('2 plural const', '    const eventLabel = getEventLabel(phase);  // "re-validation" | "re-verification" | "event"',
    '    const eventLabel = getEventLabel(phase);  // "re-validation" | "re-verification" | "event"\n    const eventLabelPlural = getEventLabel(phase, false, true);   // #748: "re-validations" | "re-verifications" | "events"'),
  E('2 between', 'parts between ${eventLabel}s', 'parts between ${eventLabelPlural}', 2),
  E('2 per year', '${_K9309.toFixed(2)} ${eventLabel}s${_cadWhere9319}', '${_K9309.toFixed(2)} ${eventLabelPlural}${_cadWhere9319}'),
  // 3. English morphology built from pieces (the suffix plurals are GEN.suffix, applied below)
  E('3 claim detects', "so the claim${_poolMulti9311a ? 's detect' : ' detects'} a wider", "so the ${_poolMulti9311a ? 'claims detect' : 'claim detects'} a wider"),
  // 3 (second list): whole sentences for the article and for "lowers" / "rises", the training unit as a choice the extractor reads, and
  // 5: the label-or-class sentences of the natural per-class breakdown (generated by work/author-748b.mjs from the 93.39 source)
  E("3 article test", "    const art = (pt) => /^(8|11|18)/.test(String(pt)) ? 'an' : 'a';   // \"an 80% chance\", \"a 90% chance\"",
    "    const _an748 = (pt) => /^(8|11|18)/.test(String(pt));   // #748: \"an 80% chance\" or \"a 90% chance\" picks the whole sentence"),
  E("3 article lbpower", "    if (k === 'lbpower') return head(ptsSev(t, a)) + `with the recommended ${R} ${unit} the study has ${art(pctTxt(t))} ${pctTxt(t)} chance of confirming that the AI is right for at least ${per(I.pmin)} of every 100 cases in each ${rowWord}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.`;",
    "    if (k === 'lbpower') return head(ptsSev(t, a)) + (_an748(pctTxt(t)) ? `with the recommended ${R} ${unit} the study has an ${pctTxt(t)} chance of confirming that the AI is right for at least ${per(I.pmin)} of every 100 cases in each ${rowWord}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.` : `with the recommended ${R} ${unit} the study has a ${pctTxt(t)} chance of confirming that the AI is right for at least ${per(I.pmin)} of every 100 cases in each ${rowWord}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.`);"),
  E("3 article power", "    if (k === 'power') return head(ptsSev(t, a)) + `with the recommended ${R} ${unit} the study has ${art(pctTxt(t))} ${pctTxt(t)} chance of confirming the planned claim${I.row ? ' (for stratum ' + (typeof _v9276_escText === 'function' ? _v9276_escText(String(I.row)) : I.row) + ')' : ''}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.`;",
    "    if (k === 'power') return head(ptsSev(t, a)) + (_an748(pctTxt(t)) ? `with the recommended ${R} ${unit} the study has an ${pctTxt(t)} chance of confirming the planned claim${I.row ? ' (for stratum ' + (typeof _v9276_escText === 'function' ? _v9276_escText(String(I.row)) : I.row) + ')' : ''}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.` : `with the recommended ${R} ${unit} the study has a ${pctTxt(t)} chance of confirming the planned claim${I.row ? ' (for stratum ' + (typeof _v9276_escText === 'function' ? _v9276_escText(String(I.row)) : I.row) + ')' : ''}; with your ${N} ${unit} that chance falls to ${pctTxt(a)}, so an AI that performs as anticipated would often fail to show it.`);"),
  E("3 rho direction", "          const _rhoDir = (d.achievableRho0 < last.rhoThreshold) ? 'lowers' : 'rises';",
    "          const _rhoLower = (d.achievableRho0 < last.rhoThreshold);   // #748: picks the whole sentence (\"lowers\" or \"rises\")"),
  E("3 rho sentence", "            : `${_v9318_gt('rho', 'Acceptance threshold')} ρ₀ ${_rhoDir} from ${tgtStr} to ${achStr}: with n = ${d.available.toLocaleString(SCOPE_NUM_LOCALE)}${_v9309_evTxt}, the study can only show that the correlation exceeds ${achStr} at the target power.${_pw9309}`;",
    "            : (_rhoLower ? `${_v9318_gt('rho', 'Acceptance threshold')} ρ₀ lowers from ${tgtStr} to ${achStr}: with n = ${d.available.toLocaleString(SCOPE_NUM_LOCALE)}${_v9309_evTxt}, the study can only show that the correlation exceeds ${achStr} at the target power.${_pw9309}` : `${_v9318_gt('rho', 'Acceptance threshold')} ρ₀ rises from ${tgtStr} to ${achStr}: with n = ${d.available.toLocaleString(SCOPE_NUM_LOCALE)}${_v9309_evTxt}, the study can only show that the correlation exceeds ${achStr} at the target power.${_pw9309}`);"),
  E("3 training unit const", "  const _unit9320 = _tile9320 ? 'parts' : 'samples';\n",
    ""),
  E('3 training unit uses', '${_unit9320}', "${_tile9320 ? 'parts' : 'samples'}", 4),   // the choice written where the extractor reads it
  E("5 footnote", "          ? `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per ${_v911nm_labelOrClass} (including shared negatives${_v911nm_isMulti ? ', if positives are mutually exclusive' : ''})\" column shows, for each row, the sum of that row's positives collection target plus that row's shared negatives collection target. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every ${_v911nm_labelOrClass} (the cohort is the same set; positives + negatives partition it).</p>`",
    "          ? (_v911nm_isMulti ? `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per label (including shared negatives, if positives are mutually exclusive)\" column shows, for each row, the sum of that row's positives collection target plus that row's shared negatives collection target. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every label (the cohort is the same set; positives + negatives partition it).</p>` : `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per class (including shared negatives)\" column shows, for each row, the sum of that row's positives collection target plus that row's shared negatives collection target. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every class (the cohort is the same set; positives + negatives partition it).</p>`)"),
  E("5 intro", "        const _v911nm_intro = `<strong>Per-${_v911nm_labelOrClass} sample-size breakdown (${_v911nm_metricUpper}, natural prevalence).</strong> Each row shows that ${_v911nm_labelOrClass}'s contribution to the shared OvR cohort. The binding row is the most-extreme prevalence ${_v911nm_labelOrClass}, which drives the cohort size. Sourced from result.perClass.`;",
    "        const _v911nm_intro = _v911nm_isMulti ? `<strong>Per-label sample-size breakdown (${_v911nm_metricUpper}, natural prevalence).</strong> Each row shows that label's contribution to the shared OvR cohort. The binding row is the most-extreme prevalence label, which drives the cohort size. Sourced from result.perClass.` : `<strong>Per-class sample-size breakdown (${_v911nm_metricUpper}, natural prevalence).</strong> Each row shows that class's contribution to the shared OvR cohort. The binding row is the most-extreme prevalence class, which drives the cohort size. Sourced from result.perClass.`;"),
  E("5 footnote labelOrClass", "            ? `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per ${labelOrClass} (including shared negatives${(outcome === 'multi') ? ', if positives are mutually exclusive' : ''})\" column shows, for each row, the sum of that row's <em>${(outcome === 'multi') ? 'positives collection target' : 'positives collection target'}</em> plus the same row's <em>shared negatives collection target</em>. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every ${labelOrClass} (the cohort is the same set; positives + negatives partition it), so each row shows the same number. This footnote is hidden if the per-row totals differ; that would indicate meaningful per-row variation worth scrutinizing.</p>`",
    "            ? ((outcome === 'multi') ? `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per label (including shared negatives, if positives are mutually exclusive)\" column shows, for each row, the sum of that row's <em>${(outcome === 'multi') ? 'positives collection target' : 'positives collection target'}</em> plus the same row's <em>shared negatives collection target</em>. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every label (the cohort is the same set; positives + negatives partition it), so each row shows the same number. This footnote is hidden if the per-row totals differ; that would indicate meaningful per-row variation worth scrutinizing.</p>` : `<p class=\"callout-intro fs-12p5\" style=\"margin-top: 8px; color: rgba(var(--bg-rgb), 0.62); font-style: italic\">Footnote: the \"Total per class (including shared negatives)\" column shows, for each row, the sum of that row's <em>${(outcome === 'multi') ? 'positives collection target' : 'positives collection target'}</em> plus the same row's <em>shared negatives collection target</em>. For natural-prevalence sampling, that sum mathematically equals the Total Cohort for every class (the cohort is the same set; positives + negatives partition it), so each row shows the same number. This footnote is hidden if the per-row totals differ; that would indicate meaningful per-row variation worth scrutinizing.</p>`)"),
  E("5 min positives labelOrClass", "                <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">Recommended minimum positives per ${labelOrClass}</label>",
    "                <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${(outcome === 'multi') ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>"),
  E("5 inflate labelOrClass", "                <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">Inflate total cohort to meet the planned minimum in every ${labelOrClass}</span>",
    "                <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">${(outcome === 'multi') ? 'Inflate total cohort to meet the planned minimum in every label' : 'Inflate total cohort to meet the planned minimum in every class'}</span>"),
  E("5 min positives _v911nm_labelOrClass", "              <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">Recommended minimum positives per ${_v911nm_labelOrClass}</label>",
    "              <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v911nm_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>"),
  E("5 inflate _v911nm_labelOrClass", "              <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">Inflate total cohort to meet the planned minimum in every ${_v911nm_labelOrClass}</span>",
    "              <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">${_v911nm_isMulti ? 'Inflate total cohort to meet the planned minimum in every label' : 'Inflate total cohort to meet the planned minimum in every class'}</span>"),
  E("5 min positives _v9160D_labelOrClass", "              <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">Recommended minimum positives per ${_v9160D_labelOrClass}</label>",
    "              <label for=\"perClassNatMinTarget\" class=\"pste-field-label\">${_v9160D_isMulti ? 'Recommended minimum positives per label' : 'Recommended minimum positives per class'}</label>"),
  E("5 inflate _v9160D_labelOrClass", "              <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">Inflate total cohort to meet the planned minimum in every ${_v9160D_labelOrClass}</span>",
    "              <span class=\"pste-toggle-label\" id=\"perClassNatMinTargetEnforceToggleLabel\">${_v9160D_isMulti ? 'Inflate total cohort to meet the planned minimum in every label' : 'Inflate total cohort to meet the planned minimum in every class'}</span>"),
  E("5 uniform intro", "          <p class=\"callout-intro\">Per-${_v9160D_labelOrClass} sample-size (${_v9160D_metricUpper}, natural prevalence, balanced across ${_v9160D_K} ${_v9160D_labelOrClass}s). ${_v9160D_isMulti ? `Each label is positive in ≈ ${_v9160D_perClassCount.toLocaleString(SCOPE_NUM_LOCALE)} samples (n_total × L<sub>per part</sub> / K; labels are not mutually exclusive)` : `Each class receives ≈ ${_v9160D_perClassCount.toLocaleString(SCOPE_NUM_LOCALE)} samples (n_total / K)`}. Per-${_v9160D_labelOrClass} breakdown table is omitted because prevalences are uniform — but you can still toggle enforcement of the minimum-per-${_v9160D_labelOrClass} target below.</p>",
    "          ${_v9160D_isMulti ? `<p class=\"callout-intro\">Per-label sample-size (${_v9160D_metricUpper}, natural prevalence, balanced across ${_v9160D_K} labels). Each label is positive in ≈ ${_v9160D_perClassCount.toLocaleString(SCOPE_NUM_LOCALE)} samples (n_total × L<sub>per part</sub> / K; labels are not mutually exclusive). Per-label breakdown table is omitted because prevalences are uniform — but you can still toggle enforcement of the minimum-per-label target below.</p>` : `<p class=\"callout-intro\">Per-class sample-size (${_v9160D_metricUpper}, natural prevalence, balanced across ${_v9160D_K} classs). Each class receives ≈ ${_v9160D_perClassCount.toLocaleString(SCOPE_NUM_LOCALE)} samples (n_total / K). Per-class breakdown table is omitted because prevalences are uniform — but you can still toggle enforcement of the minimum-per-class target below.</p>`}"),
  // 4. the binned aggregation note outside the MathML
  E('4 mathRow signature', 'function _v9335_mathRow(r) {', 'function _v9335_mathRow(r, extNote) {   // extNote (#748): a closing note given as text, outside the MathML'),
  E('4 mathRow note', "  let note = ''; const m = /<mtext>((?:&#160;|\\s)*\\([^<]*\\))<\\/mtext>\\s*$/.exec(r);",
    "  let note = (typeof extNote === 'string') ? extNote : ''; const m = note ? null : /<mtext>((?:&#160;|\\s)*\\([^<]*\\))<\\/mtext>\\s*$/.exec(r);"),
  E('4 wrapAddendum signature', 'function _v9335_wrapAddendum(html) {', 'function _v9335_wrapAddendum(html, note) {   // note (#748): the closing note of a one-row addendum, as text'),
  E('4 wrapAddendum note', 'function (m, inner) { return _v9335_mathRow(inner); }', 'function (m, inner) { return _v9335_mathRow(inner, note); }'),
  E('4 _wrap', "      const _wrap = (m) => _v9335_wrapAddendum('<div class=\"formula-mrmc-floor-addendum formula-dropout-addendum formula-bin-addendum\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\" display=\"block\"><mrow>' + m + '</mrow></math></div>');",
    "      const _wrap = (m, note) => _v9335_wrapAddendum('<div class=\"formula-mrmc-floor-addendum formula-dropout-addendum formula-bin-addendum\"><math xmlns=\"http://www.w3.org/1998/Math/MathML\" display=\"block\"><mrow>' + m + '</mrow></math></div>', note);"),
  E('4 _aggS note', "'<mspace width=\"0.4em\"/><mtext>(each bin recruited to its own requirement)</mtext>');", "'<mspace width=\"0.4em\"/>');   // #748: its note is passed as text below"),
  E('4 _aggS call', 'value: _wrap(_recS + _aggS) }', "value: _wrap(_recS + _aggS, _nat ? undefined : '(each bin recruited to its own requirement)') }"),
  // 5. the Results card and sticky labels that name the row unit
  E('5 card min', 'value: `Per-${_classWord} minimum`', "value: _i18n_unitLabel(_classWord, 'min')", 2),
  E('5 card coll', 'value: `Per-${_classWord} collection target`', "value: _i18n_unitLabel(_classWord, 'coll')", 2),
  E('5 rarest', '`${_plural} of the rarest ${_classWord}`', "`${_plural} ${_i18n_unitLabel(_classWord, 'rarest')}`"),
  E('5 procure', '`${_plural} to actually procure, per ${_classWord}`', "`${_plural} ${_i18n_unitLabel(_classWord, 'procure')}`"),
  E('5 sticky min', "_win9336 ? ('Per-' + _uw9336 + ' window min') : ('Per-' + _uw9336 + ' minimum')", "_i18n_unitLabel(_uw9336, _win9336 ? 'winMin' : 'min')"),
  E('5 sticky coll', "isTraining(phase) ? ('Per-' + _uw9336 + ' target (training)') : (_win9336 ? ('Per-' + _uw9336 + ' window target') : ('Per-' + _uw9336 + ' collection target'))",
    "_i18n_unitLabel(_uw9336, isTraining(phase) ? 'trainTarget' : (_win9336 ? 'winTarget' : 'coll'))"),
  E('5 prog sticky min', "value: 'Per-' + _v9336_cardUnitWord(inputs.outcome) + ' minimum'", "value: _i18n_unitLabel(_v9336_cardUnitWord(inputs.outcome), 'min')"),
  E('5 prog sticky coll', "value: 'Per-' + _v9336_cardUnitWord(inputs.outcome) + ' collection target'", "value: _i18n_unitLabel(_v9336_cardUnitWord(inputs.outcome), 'coll')"),
  E('5 same as', "'same as per-' + _v9336_cardUnitWord(outcome) + ' minimum (training)'", "_i18n_unitLabel(_v9336_cardUnitWord(outcome), 'sameAsMin')"),
  E('5 matches', '(matches Per-${_v9336_cardUnitWord(inputs.outcome)} minimum card)', "(${_i18n_unitLabel(_v9336_cardUnitWord(inputs.outcome), 'matches')})", 5),
  E('5 card window min', "('Per-' + _cardUnit9335 + ' window minimum')", "_i18n_unitLabel(_cardUnit9335, 'winMinCard')"),
  E('5 card min 2', "('Per-' + _cardUnit9335 + ' minimum')", "_i18n_unitLabel(_cardUnit9335, 'min')", 2),
  E('5 window target', "'Per-' + _cardUnit9335 + ' window target'", "_i18n_unitLabel(_cardUnit9335, 'winTarget')", 2),
  E('5 coll 2', "'Per-' + _cardUnit9335 + ' collection target'", "_i18n_unitLabel(_cardUnit9335, 'coll')", 2),
  E('5 sticky window min', "('Per-' + _cardUnit9335 + ' window min')", "_i18n_unitLabel(_cardUnit9335, 'winMin')"),
  // 6. radio values printed as text
  E('6 weight scheme', 'Weight scheme: <strong>${weightScheme}</strong>', "Weight scheme: <strong>${weightScheme === 'quadratic' ? 'quadratic' : (weightScheme === 'linear' ? 'linear' : weightScheme)}</strong>"),
  E('6 hybrid sampling', 'two-arm workflow (${_sc} sampling)', "two-arm workflow (${_sc === 'enriched' ? 'enriched sampling' : 'natural sampling'})"),
  // 7. the unbounded interval: the record's note from the shared builder (the printers are GEN.unbounded, applied first)
  E('7 record note', "function _v9339_unbNote(r) { const c = r && r.counts; return (c ? _v9336_n(c.unattainable) : '?') + '/' + (c ? _v9336_n(c.attempted) : '?') + ' draws unattainable'; }",
    "function _v9339_unbNote(r) { return _i18n_unattNote(r && r.counts); }   // #748: the printers' own note builder"),
  // 8. CJK readiness
  E('8 glossary timer', "  const wordCount = entry.body.replace(/<[^>]+>/g, ' ').split(/\\s+/).filter(Boolean).length;",
    "  const wordCount = _i18n_readingWords(entry.body.replace(/<[^>]+>/g, ' '));   // #748: reading length in any script"),
  E('8 help timer', "      const wordCount = (tooltip.textContent || '').split(/\\s+/).filter(Boolean).length;",
    "      const wordCount = _i18n_readingWords(tooltip.textContent || '');   // #748: reading length in any script"),
  E('8 css', '#assistiveEndpointsGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; }\n</style>',
    '#assistiveEndpointsGrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; }' + CSS_TEXT + '</style>'),
];

function count(hay, needle) { let n = 0, i = 0; while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; } return n; }
let out = src;
const report = [];
const apply = (list, label) => {
  let reps = 0;
  for (const e of list) {
    const n = count(out, e.find);
    if (n !== e.count) die(label + ' / ' + e.id + ': anchor found ' + n + ' time(s), expected ' + e.count + '\n  anchor: ' + JSON.stringify(e.find.slice(0, 200)));
    out = out.split(e.find).join(e.replace); reps += n;
  }
  report.push(label + ': ' + list.length + ' edits, ' + reps + ' replacements');
};
apply(GEN.unbounded, '7 unbounded printers (generated)');   // whole lines first: the edits below change no line they anchor on
apply(EDITS, 'edits');
apply(GEN.suffix, '3 plural suffixes (generated)');
apply(PLURAL_EDITS, '9 count plurals (#752)');
apply(GLOSS_EDITS, '10 glossary labels drawn by code');
// the marker, once, beside the #749 marker
{
  const a = "var SCOPE_NUM_LOCALE = 'en-US'; /* #749 typed values applied */";
  if (count(out, a) !== 1) die('marker anchor not found exactly once');
  out = out.replace(a, a + ' ' + MARKER);
}
// every inline script compiles (nothing runs)
{
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m, n = 0, bad = 0;
  while ((m = re.exec(out))) {
    if (/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1] || '')) continue;
    n++;
    try { new vm.Script(m[2], { filename: 'inline@' + m.index }); } catch (e) { bad++; console.error('syntax error in the script at line ' + out.slice(0, m.index).split('\n').length + ': ' + e.message); }
  }
  if (bad) die(bad + ' inline script(s) do not compile');
  report.push('scripts ' + n + ', bad 0');
}
// the plural helper behaves (run in a sandbox: English choices, then a Russian table)
{
  const sb = {}; vm.createContext(sb);
  vm.runInContext(HELPERS.slice(HELPERS.indexOf('var _I18N_PLURALS = null;')), sb);
  const t = (expr) => vm.runInContext(expr, sb);
  const en = [t("_i18n_pl(1, true, [1], '{0} case', '{0} cases')"), t("_i18n_pl(0, false, ['<b>0</b>'], '{0} case', '{0} cases')"), t("_i18n_pl1(2, false, null, 'that bin is', 'those bins are')")];
  if (en.join('|') !== '1 case|<b>0</b> cases|those bins are') die('plural helper self-test (English): ' + en.join('|'));
  t("_I18N_PLURALS = { lang: 'ru', forms: { k: { one: '{0} случай', few: '{0} случая', many: '{0} случаев', other: '{0} случая' }, e: { '=1': 'тот интервал', one: 'эти {0}', few: 'эти {0}', many: 'эти {0}', other: 'эти {0}' } } }");
  const ru = [1, 21, 22, 25, 111, '1.5', 0].map((n) => t("_i18n_pl(" + JSON.stringify(n) + ", false, [" + JSON.stringify(n) + "], 'x', 'y', 'k')")).concat([t("_i18n_pl1(1, true, [1], 'x', 'y', 'e')"), t("_i18n_pl1(21, false, [21], 'x', 'y', 'e')")]);
  if (ru.join('|') !== '1 случай|21 случай|22 случая|25 случаев|111 случаев|1.5 случая|0 случаев|тот интервал|эти 21') die('plural helper self-test (Russian table): ' + ru.join('|'));
  report.push('plural helper self-test: English choices and a Russian table (one, few, many, other, =1) as expected');
}
// the kernel's static DOM keywords may not grow
function kernelCounts(text) {
  const i = text.indexOf('function compute_n_kernel'); if (i < 0) die('compute_n_kernel not found');
  const j = text.indexOf('\n};', i); if (j < 0) die('end of compute_n_kernel not found');
  const k = text.slice(i, j), c = (re) => (k.match(re) || []).length;
  return { getElementById: c(/getElementById/g), querySelector: c(/querySelector/g), innerHTML: c(/\.innerHTML\s*=(?!=)/g), textContent: c(/\.textContent\s*=(?!=)/g), title: c(/document\.title\s*=(?!=)/g) };
}
{
  const kb = kernelCounts(src), ka = kernelCounts(out);
  for (const k of Object.keys(kb)) if (ka[k] > kb[k]) die('compute_n_kernel gained ' + k + ' (' + kb[k] + ' -> ' + ka[k] + ')');
  report.push('kernel static DOM keywords unchanged: ' + JSON.stringify(ka));
}
// every _i18n_ / _I18N_ name used is defined
{
  const used = new Set(), def = new Set(); let m;
  const ur = /(^|[^.\w$'"])(_i18n_\w+|_I18N_\w+)\b(?!\s*:)/gm; while ((m = ur.exec(out))) used.add(m[2]);
  const dr = /(?:function\s+|(?:var|let|const)\s+)(_i18n_\w+|_I18N_\w+)/g; while ((m = dr.exec(out))) def.add(m[1]);
  const missing = [...used].filter((x) => !def.has(x));
  if (missing.length) die('helper(s) used but never defined: ' + missing.join(', '));
  report.push('helpers used ' + used.size + ', all defined');
}
const outSha = crypto.createHash('sha256').update(out).digest('hex');
report.push('bytes ' + src.length + ' -> ' + out.length + '; output sha256 ' + outSha);
if (flags.has('--check')) { console.log(report.join('\n')); console.log('check only: nothing written'); process.exit(0); }
const tmp = outPath + '.tmp-' + process.pid;
fs.writeFileSync(tmp, out);
fs.renameSync(tmp, outPath);
console.log(report.join('\n'));
console.log('written ' + outPath);

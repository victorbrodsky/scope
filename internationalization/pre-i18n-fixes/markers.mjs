// The fixes of the pre-internationalization bundle (apply-pre-i18n-fixes.mjs) and how to see that a file carries each one. Shared by the
// bundle and by the language pipeline (run-language.mjs, scripts-v2/make-site-tree.mjs), which take --applied <ids>, detect the
// markers themselves, skip the steps those fixes already did, and refuse a contradiction (an id given as applied whose marker is absent).
//
// Each fix leaves the marker scope-fix:<id> in the file it changes (a /*! ... */ or // comment in code, an HTML comment in markup).
// Four fixes reuse a script of the language pipeline, whose own marker also counts: a file that went through that script without the
// bundle carries the same change.
export const FIXES = [
  { id: 'readiness', file: 'calculator', ticket: '#752', after: [], own: '/* #748 i18n readiness applied */' },
  { id: 'num-hook', file: 'calculator', ticket: '#753', after: ['readiness'], own: '/* i18n number format applied */' },
  { id: 'i18n-prose', file: 'calculator', ticket: '#763 (the English-identical part)', after: ['readiness'] },
  { id: 'typed-decimal', file: 'calculator', ticket: 'new', after: ['num-hook'] },
  { id: 'hybrid-label', file: 'calculator', ticket: 'new', after: [] },
  { id: 'en-text', file: 'calculator', ticket: '#752 (found, left alone)', after: ['readiness'] },
  { id: 'gloss', file: 'calculator', ticket: '#752 (found, left alone)', after: ['readiness'] },
  { id: 'ci-ratio', file: 'calculator', ticket: '#760 (source part)', after: ['readiness'] },
  { id: 'joiners', file: 'calculator', ticket: 'joiners (the English-identical source part)', after: ['readiness'] },
  { id: 'tour-loader', file: 'calculator', ticket: '#755 Part B', after: [], own: 'function savedTreePage()' },
  { id: 'manual-toc', file: 'manual', ticket: '#748 (found)', after: [], structural: true },
  { id: 'manual-rn-file', file: 'manual', ticket: '#754 (found)', after: [] },
  { id: 'tour-notice', file: 'tour', ticket: '#755 Part A', after: [], own: 'function audioNotice(' },
  // #774, applied by its own script (fix-file-manual-probe.mjs, after this bundle), not by apply-pre-i18n-fixes.mjs: the calculator's
  // file:// manual probe and the manual's responder; `also` lists the other file that carries the marker (detect checks it when given)
  { id: 'file-manual-probe', file: 'calculator', also: ['manual'], ticket: '#774 (fix-file-manual-probe.mjs)', after: [], script: 'fix-file-manual-probe.mjs' },
  // #776, applied by its own script (fix-manual-file-links.mjs): the manual's folder links point at index.html on file://
  { id: 'manual-file-links', file: 'manual', ticket: '#776 (fix-manual-file-links.mjs)', after: [], script: 'fix-manual-file-links.mjs' },
  // #778, applied by its own script (fix-count-words.mjs): each count of score shapes and its noun are one phrase, singular for one shape
  // (the #752 plural helper), and no development tag in a formula; the marker is a top-level /*! */ comment, kept by the minifier
  { id: 'count-words', file: 'calculator', ticket: '#778 (fix-count-words.mjs)', after: ['readiness'], script: 'fix-count-words.mjs' },
  // #780, applied by its own script (fix-row-words.mjs): each row word and each count with its unit noun that code inserts into a
  // translated text is one whole phrase per row kind (_i18n_byRow, _i18n_countOf, the #752 plural helper); the English page keeps its
  // words; the marker is a top-level /*! */ comment, kept by the minifier
  { id: 'row-words', file: 'calculator', ticket: '#780 (fix-row-words.mjs)', after: ['readiness', 'count-words'], script: 'fix-row-words.mjs' },
  // #782, applied by its own script (fix-unit-words.mjs): each unit noun of a unit inside a part and of the Diagnostic unit field, and each
  // possessive after a row word, that code inserts into a translated text is a whole phrase chosen by the unit's or the row's code
  // (_i18n_unitKey, _i18n_unitWord, _i18n_unitCount, _i18n_totalHead, _i18n_rowCodeOf); the texts _v9335_unitText rewrote after they
  // were built (Results count cards, sticky labels, cohort explainer, monitoring card) read their unit's text from one table of their
  // writers' texts (_I18N_UNIT_TEXT_ROWS, _i18n_unitTextKeyed); the methods floor sentences of a unit plan are one message per unit and
  // the clustered check's words are phrases by its kind; the English page keeps its words; the retired _v9200_perMinTargetRecompute is
  // removed; the marker is a top-level /*! */ comment, kept by the minifier
  { id: 'unit-words', file: 'calculator', ticket: '#782 (fix-unit-words.mjs)', after: ['readiness', 'count-words', 'row-words'], script: 'fix-unit-words.mjs' },
  // #767 (93.40), applied by its own script (development-notes/hand-off-93-39-materials/767/patch-767-formula-words.mjs): number words and the
  // words inside MathML formulas as translation units; English byte-identical
  { id: 'formula-words', file: 'calculator', ticket: '#767 (patch-767-formula-words.mjs)', after: ['joiners', 'count-words', 'row-words', 'unit-words'], script: 'patch-767-formula-words.mjs' },
  // #783 (93.40), development-notes/hand-off-93-40-materials/783/fix-monitor-words.mjs: monitoring chart names, one-SE sentences, readouts,
  // the binned explainer headers, the binding lead and the row possessives as whole phrases; English byte-identical
  { id: 'monitor-words', file: 'calculator', ticket: '#783 (fix-monitor-words.mjs)', after: ['unit-words', 'formula-words'], script: 'fix-monitor-words.mjs' },
  // #785 (93.40), development-notes/hand-off-93-40-materials/785/fix-legacy-probe.cjs: the Legacy Archive probe and link name the site root
  { id: 'legacy-probe', file: 'calculator', ticket: '#785 (fix-legacy-probe.cjs)', after: ['monitor-words'], script: 'fix-legacy-probe.cjs' },
  // 93.40 (#790 owner decision, #752 helper), internationalization/work-93.40/infraA/fix-plural-phrases.mjs: every count printed before a
  // noun outside a plural phrase is one whole plural phrase (_i18n_pl(null, false, [value], one, other)); _i18n_plNum reads a printed
  // count; English byte-identical; the marker is a top-level /*! */ comment, kept by the minifier
  { id: 'plural-phrases', file: 'calculator', ticket: '#790 / #752 (fix-plural-phrases.mjs)', after: ['monitor-words', 'legacy-probe'], script: 'fix-plural-phrases.mjs' },
  // #798 agent B (93.40 re-release), pre-i18n-fixes/fix-798b.mjs: the methods opening sentence one template per
  // variant, the counts before the nouns the add-language rule did not list as plural phrases, "misses" in the drift formulas
  // (_i18n_missP), the full stops written by code (_i18n_period) and the reader-study slider's axis arrows (_i18n_axisArrow); English
  // byte-identical; the marker is a top-level /*! */ comment, kept by the minifier (per-site markers scope-fix:798b-<item> in the source)
  { id: '798b', file: 'calculator', ticket: '#798 (fix-798b.mjs)', after: ['plural-phrases'], script: 'fix-798b.mjs' },
  // #775, applied by its own script (../site-icons/fix-site-icons.mjs): the calculator and the manual no longer link the site's icon files
  // (the deployment writes the five links into the pages it serves); the marker is in an HTML comment of each (not in the minified page)
  { id: 'site-icons', file: 'calculator', also: ['manual'], ticket: '#775 (site-icons/fix-site-icons.mjs)', after: [], script: '../site-icons/fix-site-icons.mjs' },
  // #798 agent A (93.40 re-release), pre-i18n-fixes/fix-798a.mjs: the Limited-sample (§06) sentences whole per row
  // kind (_i18n_rowT), the count of a §06 sentence with the words of its grammatical slot (_i18n_lssAt, _i18n_belowHead, _i18n_rowsClaims,
  // _i18n_countPerRow), the row names and sentences joined in the page language (_i18n_nameList, _i18n_nameSeq, _i18n_join); English
  // byte-identical (item 15, the feasibility appendix per row kind, only with --with-item15: an English change for the owner); the marker is a
  // top-level /*! */ comment, kept by the minifier
  { id: '798a', file: 'calculator', ticket: '#798 agent A (fix-798a.mjs)', after: ['plural-phrases'], script: 'fix-798a.mjs' },
  // #798 (coordinator, from the Korean agent's N8): the design and status words beside a reads total chosen by key (_i18n_readsDesign);
  // English byte-identical; marker scope-fix:798c in a source comment (not in the minified page)
  { id: '798c', file: 'calculator', ticket: '#798 (fix-798c-reads-design.py)', after: ['798b'], script: 'fix-798c-reads-design.py' },
  // #798 agent A (fix-798e.mjs): the Limited-sample banner head one message per row kind and floor kind, its glossary-linked term inside
  // the message (_i18n_glossWrap); English byte-identical; top-level /*! */ marker kept by the minifier
  { id: '798e', file: 'calculator', ticket: '#798 agent A (fix-798e.mjs)', after: ['798a'], script: 'fix-798e.mjs' },
  // #798 agent B (fix-798d.mjs): a row count with its slot words one plural message (_i18n_rowCountAt), the joiners written by code in
  // the page language (_i18n_punct, _i18n_listSep); English byte-identical; top-level /*! */ marker kept by the minifier
  { id: '798d', file: 'calculator', ticket: '#798 agent B (fix-798d.mjs)', after: ['798b'], script: 'fix-798d.mjs' },
  // #798 (coordinator, fix-798f-alpha-and-danda.py): the reader-study level phrase whole (_i18n_alpha2, _i18n_ie); the Hindi danda in
  // _i18n_period; English byte-identical; marker in a source comment (not in the minified page)
  { id: '798f', file: 'calculator', ticket: '#798 (fix-798f-alpha-and-danda.py)', after: ['798b'], script: 'fix-798f-alpha-and-danda.py' },
  // #798 agent B (fix-798g.mjs): possessives inside their count's message, the total-cohort note whole per claim (largerThan), a label
  // lower-cased mid-sentence only where the page's language does so (_i18n_lcFirst); English byte-identical
  { id: '798g', file: 'calculator', ticket: '#798 agent B (fix-798g.mjs)', after: ['798f'], script: 'fix-798g.mjs' }
];
export const IDS = FIXES.map((f) => f.id);
export const byId = (id) => FIXES.find((f) => f.id === id);
export const marker = (id) => 'scope-fix:' + id;

// the manual's table of contents: the three section links (design, methods, results) close before their nested lists
const tocClosed = (s) => ['design', 'methods', 'results'].every((id) => new RegExp('<li><a href="#' + id + '">[^<\\n]+</a>\\n\\s*<ol>').test(s));

// true when the text carries the fix: its scope-fix marker or, for a reused script, that script's own marker (structural for the TOC)
export function carries(id, text) {
  const f = byId(id); if (!f) throw new Error('unknown fix id ' + id);
  if (text == null) return false;
  if (text.includes(marker(id))) return true;
  if (f.own && text.includes(f.own)) return true;
  if (f.structural && id === 'manual-toc') return tocClosed(text);
  return false;
}

// { id: true|false } for the files given ({ calculator, manual, tour } as texts; tour = scope-tour.src.js); a file not given reports null;
// a fix that also marks other files (`also`) is present only when each of those that is given carries it too
export function detect(texts) {
  const out = {};
  for (const f of FIXES) {
    if (texts[f.file] == null) { out[f.id] = null; continue; }
    out[f.id] = carries(f.id, texts[f.file]) && (f.also || []).every((g) => texts[g] == null || carries(f.id, texts[g]));
  }
  return out;
}

// parse "--applied a,b" (or "all"); refuses an unknown id
export function parseIds(v) {
  if (v == null || v === true || v === '') return [];
  const ids = String(v).split(',').map((x) => x.trim()).filter(Boolean);
  if (ids.length === 1 && ids[0] === 'all') return IDS.slice();
  const bad = ids.filter((x) => !IDS.includes(x));
  if (bad.length) throw new Error('unknown fix id(s): ' + bad.join(', ') + ' (known: ' + IDS.join(', ') + ')');
  return ids;
}

// the contradictions of a list of ids said to be applied, against what the files carry: [ 'id: marker absent in <file>' ]
export function contradictions(applied, texts) {
  const d = detect(texts), out = [];
  for (const id of applied) {
    const f = byId(id); if (d[id] !== false) continue;
    const miss = [f.file].concat(f.also || []).filter((g) => texts[g] != null && !carries(id, texts[g]));
    out.push(`${id}: given as applied, but ${miss.join(' and ')} ${miss.length > 1 ? 'do' : 'does'} not carry ${marker(id)}`);
  }
  return out;
}

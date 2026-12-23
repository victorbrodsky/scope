# S.C.O.P.E. internationalization: the page and manual pipeline (scripts v2)

These scripts build one self-contained HTML file per language from the English calculator, plus that language's user manual. Everything runs on working copies: nothing here changes the repository's calculator, and nothing is committed. The tour has its own pipeline beside this one (`../tour-i18n/`, ticket #751).

**v2** is the #748 prototype (`../scripts-v1/`) with three sets of changes:
- Astra's verified hardening;
- the adaptations to release 93.39 (#747 and #749);
- what the 93.39 Spanish run found.

The changes are listed at the end.

**Install:** `npm ci` here. The dependencies are pinned: parse5 7.2.1, acorn 8.14.0, acorn-walk 8.3.4, html-minifier-terser 7.2.0.

**Prerequisites:**
- Playwright resolves from `<repo>/test-suite/node_modules`.
- The model calls run the Claude Code CLI headless (`claude -p`) on the account's plan.

## How it works

1. **The source.** The English source stays the only file anyone edits.
2. **Extraction.** `extract.mjs` finds every reader-facing text in it:
   - HTML text;
   - user-visible attributes;
   - JavaScript strings, templates and `+` concatenations;
   - CSS `content:` text.

   Each text becomes a *unit*. Inline markup becomes short codes (`<g1>…</g1>`, `<x2/>`) and program values become holes (`⟦0⟧`).
3. **The translation memory (TM).** A unit is keyed by the hash of its English text. One translation serves every occurrence, and an unchanged text is never translated again.
4. **Translation.** `translate.mjs` sends only the texts, in source order, with a termbase. `lib/validate.mjs` checks every answer: codes, tag nesting, the multiset of numbers, entities, a length range per script, and no em-dash.
5. **Review.** `review.mjs` is an independent review. An item counts as reviewed only when the reviewer lists it as checked. A repaired major error is reviewed again before it counts.
6. **Build.** `build.mjs` splices the translations into the source at their exact offsets. Code, CSS, fonts and numbers stay byte-identical. It then adds the page-level changes and the language resources (below).
7. **Count plurals (#752).** Every phrase whose English depends on a count is one call in the source, `_i18n_pl(n, isOne, vals, one, other)` (the phrase shows the count, "{0} case") or `_i18n_pl1(...)` (exactly one against more, "that bin is"). The extractor makes one *plural unit* of it, an ICU-like message: `{N, plural, one {⟦0⟧ case} other {⟦0⟧ cases}}`. `translate.mjs` asks for exactly the target language's CLDR cardinal categories (`Intl.PluralRules(<html lang>).resolvedOptions().pluralCategories`, plus `=1` for an exactly-one phrase) and sends the sentence the phrase sits in; `lib/validate.mjs` refuses a missing or extra category and checks the codes of each form; `build.mjs` writes the forms into the page's table `_I18N_PLURALS` and gives each site its key. English never consults Intl. `lib/plural.mjs` holds the format and the category tables; `--pseudo` writes every category as `⁅[few] … ⁆`, so a test can read which form a page chose.
8. **Formula words (#767).** The Semantic formulas are MathML that the scripts build as strings, which the passes above keep as code. `lib/mathml-units.mjs` (pass M of the extractor) makes a unit (kind `mtext`) of the text inside each `<mtext>` that a person reads as words, and only of that text: the builder replaces it in place, escaped for its literal, or, where expressions sit inside it, as one expression that evaluates each of them once, in source order. A symbol name stays as it is: one bare word (`cohort`, `power`, `total`, `logit`), a function name (`max`, `min`, `Var`) and any text in a subscript or superscript, because code reads several of them back and the glossary links a formula's symbols by their text. A word chosen by a condition inside such a text ("fixed-stratum" or "multinomial" before "covariance") is translated in place. Each unit carries the formula's other texts in order (`sentence`), which `translate.mjs` sends as "s" with the flag "m"; `lib/validate.mjs` keeps the brackets that open and close a formula text (a note "(…)" is moved out of the formula by its parentheses; Chinese and Japanese may use full-width ones). The English source decides by keys wherever code reads a formula's words (`_i18n_chainEnd` for the label that ends a chain at the Total Cohort card; a calculation flag for the prognostic procurement step): `hazards.json` lists `formula-words-read-back` for any search string or regular expression that holds three consecutive words of a translated formula text, and the list must be empty. `tests/formula-words-left.cjs` lists, design by design, the formula texts with words that a language page still shows in English, and compares the two pages' machine views.

## Scripts

| Script | Use |
|---|---|
| `../i18n-lang-selector/patch-lang-selector.mjs --calculator in out` and `--manual in out` | Adds the language selector and the suggester to the English page and manual ([README](../i18n-lang-selector/README.md)); each page shows only the languages it can reach: over http those `languages.json` lists, on `file://` the pages found beside it in the tree. Every calculator language link carries the plan as a share link, for modified clicks too; a plan that cannot be serialized keeps the page and says so. `add-switcher.mjs in out` is kept as a wrapper of `--calculator`. |
| `extract.mjs source outdir [--freeze-words]` | Writes `catalog.en.json` and `hazards.json`. `--freeze-words` records every capitalized single-word decision in `lib/single-words.json`, so extraction no longer depends on the operating system's word list. A word that file does not decide is listed in `undecided-single-words.json`. |
| `register-sets.mjs english.html <catalog dir>` | Writes `register-sets.json` beside the catalog: the units of the methods paragraph, found by the functions that build it (below). Run it after `extract.mjs`, on the same page. |
| `translate.mjs --catalog … --lang xx --tm xx.tm.json [--concurrency 5] [--doc manual --ref-tm page.tm.json] [--max-cost-usd N] [--call-timeout-min 15] [--sets file] [--retranslate]` | Translation with one repair round and a token log. `--doc manual --ref-tm` gives the manual's batches the page's own translations of the control names they mention. `--retranslate` rewrites units the TM already holds, each from its current translation (with `--keys`, only those). |
| `review.mjs --catalog … --lang xx --tm … --scope all\|changed\|high [--set methods]` | The review. Run `--scope all` twice: the second run takes only what is blocked or unchecked. `--set` reviews one register set alone. |
| `check-tm.mjs --catalog … --tm … --lang xx` | Re-validates a TM against a catalog, for example after a validator change, and a register set against its forbidden forms. |
| `qa-terms.mjs --tm … --termbase termbase/xx.json` | Measures compliance with the termbase's enforced terms. |
| `build.mjs --source switch.html --lang xx --tm xx.tm.json --out dir --langs en,xx,… [--own-manual] [--tms "<work>/{lang}/{lang}.tm.json"] [--base URL] [--noindex] [--preview-prefix /p/] [--draft] [--replace]` | Builds the language page (readable and minified). It refuses an incomplete TM unless given `--draft`, refuses to overwrite unless given `--replace`, and refuses a number locale that does not print like en-US. `--number-format point-space\|native\|en` and `--number-input parser\|browser` override the termbase's number format (below). |
| `build-manual.mjs --source manual-switch.html --lang xx --tm xx.manual.tm.json --out dir --langs …` | Builds the language manual (`<lang>/manual/`), with the selector's language table and offer lines. |
| `make-site-tree.mjs --langs en,es,… --work <dir> --source switch.html --manual manual.html --repo <release tree> --out <dir> [--lang-tour "<dir with {lang}>"]` | Assembles the whole `/scope/` folder for several languages, laid out as served: pages, manuals, the tour with every language's files, and `human-readable-narration.<lang>.txt`. |
| `check-scripts.mjs page.html` | Parses every inline script of a page. |
| `english-languages.mjs --calculator in out [--manual in out] --langs en,es,it,fr,ja --tms "<work>/{lang}/{lang}.tm.json" [--check-cli]` | D3 (93.40): the English SOURCE carries the selector, its language table, the language folders of the version check, every listed language's pilot-provenance default and the hreflang alternates, exactly as `build.mjs --lang en` (and `build-manual.mjs --lang en`) write them, so `index.html` stays minify(source) and the site tree's English page is the release's. Marker `<!-- scope-fix:lang-links ... -->`; checks: the hreflang set, the table, the version check (twice), the defaults, the offers, every script compiles, the kernel's DOM count, no English text changed but the selector's, the fixpoint (a site build of the output is byte-identical), `--check-cli` the project's minifier command. `--verify` checks a file and writes nothing. |
| `merge-tm.mjs --into tm --out new [--from tm-or-additions]... [--edits edits.json]... [--on-conflict stop\|keep\|take]` | Merges TM additions into a copy (a conflict stops by default) and applies keyed edits a person decided (`before` must match; marked reviewed by the decision). |
| `minify-site.mjs <site tree> [--keep-readable dir] [--release-index index.html] [--check]` | D11: minifies every manual of a site tree (comments removed but `<!--!` and `/*!`), checks every `index.html` against its readable page and the English one against the release's. |
| `check-control-names.mjs --english en.html --page xx.html --lang xx --tm xx.tm.json [--manual-tm ...]` | #759: the control names the help, glossary and manual cite match the page's own labels. |
| `tests/test-mathml-units.mjs [english.html]` | #767, no browser: the formula-word rule, the literal map, the three renderings of an mtext unit evaluated against their English; with a page, no read-back hazard and an identity build whose scripts compile. |
| `tests/formula-words-left.cjs english.html language.html out.json [--only a,b]` | #767: the formula texts with words left in English on a language page, design by design (60 designs of #749), with the machine view of both pages compared. |
| `update.mjs --old en-before.html --new en-after.html --lang xx --tm xx.tm.json --out <new dir>` | Pushes an English update into a language. It works in a staged copy of the TM, and the updated TM is written to `<out>/translation-memory.json`. On a failure the stage is kept as `<out>.failed-<time>`, so nothing already paid for is lost. |
| `tests/parity-lang.cjs english.html language.html outdir --lang xx [--liveci 0] [--only a,b]` | Runs the 60 designs of #749 (every pathway family and 14 presets) on both pages. Every number and state that the Download, `SCOPE_API`, the title and the budget record must be identical. It also lists the visible text left in English and, on a page with a number format, the visible numbers not in that format (`number-leftovers.txt`); the tab title's numbers are compared as the English page prints them. |
| `verify-build.cjs <base url> xx outdir [--quick]` | Over http: no script error, `lang` kept, overflow at desktop and phone in both modes, screenshots, the switcher both ways with the plan, and the offer line. |
| `bisect-break.cjs`, `measure-languages.mjs`, `make-test-updates.mjs`, `make-site.sh` | As in v1. |

## Register sets: the methods paragraph in the language's written style

The methods paragraph (§05, "Sample-size justification and methods") is pasted into protocols and papers. Some languages write papers in another register than an interface: Japanese uses the plain style (である調) there and です/ます on the page, and Korean, German and others meet the same question.
- **The set.** `register-sets.mjs` finds the paragraph's units by code, not by words: the functions reachable from `_v9231_buildMethodsParagraph` that no other code calls. A unit written inside them belongs to the set. A text that the interface also prints in another context gets a context variant (`<key>@<ctxhash>`, which `build.mjs` already prefers). A text printed by the same line of code in both places stays in the interface register and is listed under `conflicts`.
- **Text printed by shared code.** Some sentences come from helpers that a callout also calls: the monitoring stream and the one-standard-error example, the AUPRC shape check, and the horizon note. One line of code serves both places, so no context can separate them. `register-sets.json` lists their units under `shared`. A TM entry `<key>@register:<set>` holds the set's wording, with the same holes and codes in the same order. In a language build that has such entries, `build.mjs` wraps the set's root function and rewrites the finished paragraph at run time: the interface wording becomes a pattern, and its holes and codes match anything. Builds without such entries are byte-identical to before.
- **The language.** A set applies only to a language whose termbase has `"registers": {"methods": {"style": [...], "forbid": "<regex>"}}`. `translate.mjs` and `review.mjs` then send the set's units in batches of their own, whose system prompt adds the set's style lines. An answer that matches `forbid` is rejected like any validator error, and so is a stored one in `check-tm.mjs`. Both scripts read `<catalog dir>/register-sets.json`, or the file given by `--sets`.
- **An existing language.** To move its paragraph to the new register:
  1. `check-tm.mjs --out bad.json` lists every set unit whose text breaks the set's `forbid` rule, register variants included.
  2. `translate.mjs --keys <those keys> --retranslate --context` rewrites each current translation in the new register. The earlier text stays in the entry as `tr_before_register`.
  3. `review.mjs --set methods --scope all`, run twice.

  Japanese, 93.39: 609 units, $4.60 to translate and $3.31 to review.
- **Seeing the set.** `build.mjs --pseudo --tag-keys` writes `⟪key⟫` before every unit, so a test can list the units a region of the page shows, design by design.

## The language resources a build carries

#749 made every machine read independent of words. A few inputs are still compared with text, and the termbase's `resources` gives each language's words for them:
- **`offer`, `go`, `no`:** the offer line, written in the offered language. Every build lists every language's line.
- **`pctUnitWords`:** what a reader may type for "percentage points" in the margin-unit field. These words go into `_V9339_PCT_UNIT_RE`.
- **The pilot-provenance default** ("Illustrative default set; not pilot data"): a field's default value. It is translated, and its translation in every listed language goes into `_V9339_PILOT_ILLUS_TEXTS` (taken from each TM through `--tms`). A plan saved in one language therefore opens as illustrative in every other.
- **`labels`:** labels that program code writes as fixed text, such as `{"95% UI": "II 95%"}`. They are applied to the whole page. Nothing reads these labels back since #749.

The builder also makes these changes:
- `<html lang>`, `og:locale`, the canonical address, hreflang for every listed language, and JSON-LD;
- the paths of shared files (llms.txt, the release notes, the tour loader, the legacy archive) for a page one folder down;
- the version check treats `/scope/<lang>/` as the official address (otherwise a language page would ask the reader before checking for a newer version);
- `SCOPE_NUM_LOCALE`: the language's own locale only when it prints numbers exactly as en-US does (es-MX, ja-JP and others), else en-US. The inputs still parse only the decimal point (#748, choice 8).
- **`numberFormat`** (a termbase resource; French and Italian: `"point-space"`): the language's number format, set in `SCOPE_NUM_FORMAT`
  (the hook of `../i18n-number-format/patch-number-format.mjs`, which the English working copy must carry, or the build stops).
  `point-space` prints a decimal point and a narrow no-break space (U+202F) between groups of three (0.95, 1 775); `native` prints the
  language's own format (`Intl.NumberFormat` of its `numLocale`: fr-FR 0,95 and 1 775; it-IT 0,95 and 10.000), by a text layer of the
  page. The translations keep the English numbers (the validator checks them); `lib/numfmt.mjs` converts the grouped numbers of each
  translated text after the validator and the typography (point-space; in native the page converts its own text, and the manual is
  converted here). **`numberInput`** (`"parser"`, the default with a format, or `"browser"`): with the parser, the page's number fields
  read either decimal separator and grouping spaces, and flag an entry that two conventions read differently (1,775 or 1.775) unless the
  field's range or its whole-number rule decides. The builder refuses `native` for a locale with other digits or separators, and
  `native` with a decimal comma without the parser.

## One language, from nothing

The commands below take these variables:
- `S`: this folder;
- `W`: the work folder;
- `E`: the English working copy, made once per release with `patch-lang-selector.mjs --calculator` (and the manual's with `--manual`);
- `M`: the English manual.

```bash
node $S/extract.mjs $E $W/work-en --freeze-words      # once per release
node $S/register-sets.mjs $E $W/work-en               # the methods paragraph's units (for a termbase with "registers"); then the free gate:
node $S/build.mjs --source $E --lang xx --pseudo --no-minify --out $W/pseudo-xx --langs en,xx
node $S/tests/parity-lang.cjs $E $W/pseudo-xx/pathology-ai-sample-size-calculator.xx.html $W/parity-pseudo --lang xx --liveci 0   # 60/60 identical
# termbase/xx.json (terms, style, keep, sources, resources), a pilot of about 40 units read by a person, then:
node $S/translate.mjs --catalog $W/work-en/catalog.en.json --lang xx --tm $W/xx/xx.tm.json --concurrency 5
node $S/check-tm.mjs --catalog $W/work-en/catalog.en.json --tm $W/xx/xx.tm.json --lang xx
node $S/review.mjs --catalog $W/work-en/catalog.en.json --lang xx --tm $W/xx/xx.tm.json --scope all; node $S/review.mjs ... --scope all
node $S/extract.mjs $M $W/work-manual
node $S/translate.mjs --catalog $W/work-manual/catalog.en.json --lang xx --tm $W/xx/xx.manual.tm.json --doc manual --ref-tm $W/xx/xx.tm.json
node $S/review.mjs --catalog $W/work-manual/catalog.en.json --lang xx --tm $W/xx/xx.manual.tm.json --scope all
node $S/make-site-tree.mjs --langs en,xx --work $W --source $E --manual $M --repo <release tree> --out <site> --lang-tour "$W/{lang}/tour"
node $S/tests/parity-lang.cjs $E <site>/xx/pathology-ai-sample-size-calculator.xx.html $W/parity-xx --lang xx --liveci 0
NODE_PATH=<repo>/test-suite/node_modules node $S/verify-build.cjs http://localhost:PORT/scope/ xx $W/verify-xx
```

**The tour text** of the language comes from `../tour-i18n/tour-i18n.mjs --stages translate,sheet,narration-text`, with `--page-tm $W/xx/xx.tm.json`. Its audio is made only after the narration is approved (`generate-approved-audio.mjs` there).

**A preview on the live site** is a folder outside the live `/scope/`:
- `../preview-hosting/preview-hosting.mjs add --prefix <path> --dir <site> --copy-live /scope/` adds it. The new hosting version is a clone of the live one, so every other file and the whole configuration stay byte for byte as they were, and the preview gets a noindex header.
- `remove --prefix <path>` deletes it.
- `rollback --version <id>` restores the version it replaced.

Build the preview with `--base <its address> --noindex --preview-prefix <path>`. A normal site deployment (`mcp/deploy/deploy-gcloud.sh`) replaces the whole site and so removes any preview. Run `add` again afterwards if the preview should stay.

## Measured (93.39)

**Spanish (93.38 TM brought to 93.39):**
- 31 new texts: $0.05 to translate, $0.05 to review;
- the manual: 514 texts, 268,000 characters, $6.04 to translate and $3.10 to review (2 major findings fixed, 17 minor);
- the pseudo gate: 60/60 designs identical, after one builder fix that it found (below);
- the real Spanish build: 60/60 identical (two timing differences under load were identical when re-run alone).

## What changed from v1, and why

**Adopted from Astra's review (#748, comment 2), each checked:**
- the expression holes are evaluated once, in source order;
- overlapping ranges and a script that does not parse stop the extraction;
- exact tag nesting and the multiset of numbers are checked;
- `<` is escaped in generated JavaScript strings;
- an incomplete build is refused;
- builds are staged and promoted atomically;
- a rejected major repair stays blocked;
- a malformed review answer approves nothing;
- the update works on a staged TM;
- a failed plan serialization keeps the page;
- the number-locale guard.

**Changed while adopting them:**
- **A malformed review batch no longer aborts the whole run.** It is logged and picked up by the next run, which saves the finished batches.
- **Nesting:** a code whose element has no end tag in the source (HTML closes it implicitly) may stay open. Without this, one correct Spanish translation was rejected.
- **A failed update keeps its stage.** v1 deleted it, losing the translations already paid for.
- **The number-locale guard** allows a locale that prints exactly like en-US, rather than en-US alone.

**For 93.39 (#747, #749):**
- `_v9339_key` is a code call;
- `patch-number-locale.mjs` is no longer needed, because 93.39 contains `SCOPE_NUM_LOCALE`;
- the pilot-provenance default and the margin-unit words are language resources;
- `LISTED_TEXTS` and `TEXT_VALUE_IDS` let the pilot default be translated even though the code compares it, because the comparison goes through the list.

**Found by the 93.39 runs:**
- **The pseudo gate caught a real defect.** A pseudo page showed a pseudo pilot default that was not in the list, so 7 reader-study designs lost their "illustrative" flag. Every build now lists its own default.
- **Language pages and the version check.** A language page counted as "elsewhere" for the version check, and its legacy-archive probe looked one folder too shallow. Both are now fixed in the builder.
- **"95% UI" had a Spanish abbreviation in the texts but stayed "95% UI" on the cards.** That label is now a language resource.
- **CJK lengths:** the length range is set per script (lesson 3 of #748).
- **Deterministic extraction:** single words are decided by a frozen list.
- **A second robots tag:** the preview's noindex now replaces the page's own robots meta instead of adding a second one.

**Later in the 93.39 runs (Italian, French and Japanese leads, the extractor and readiness work):**
- **The extractor**, `lib/units.mjs`, now extracts:
  - prose that looked like CSS selectors or code;
  - single words in text sinks;
  - words chosen by a condition inside a text;
  - display helpers, listed by function;
  - prose under key-like properties;
  - all-caps labels;
  - "K moves";
  - text attributes inside HTML strings, `aria-valuetext` included.

  It keeps class names, state keys and record helpers as code. The 93.38 Spanish memory had translated the state key `'Enforce'`, which silently disabled the minimum-target enforcement control of the prototype's Spanish page.
- **`lib/typography.mjs`** (French): narrow no-break spaces, and « » for curly quotes, applied after validation. The builder passes every text it injects for code to compare (the pilot default) through the same typography. Without this, 8 reader-study designs lost their "illustrative" flag on the French page.
- **`review.mjs`:**
  - gives the reviewer the termbase's keep list, and the ±2 neighbouring pieces with their translations as read-only context;
  - keeps whole texts in its findings;
  - names its report after the TM.
- **The validator:**
  - a digit may stand for an English number word (one to twelve), once per word;
  - the em-dash check covers CJK dashes and the horizontal bar.
- **The builder:**
  - rebuilds the lifted "95% UI" card label in the language's order (`_v9280_uiLabelHtml` composes it from pieces);
  - keeps references out of the label map;
  - on CJK pages, adds lining figures and, for Japanese, phrase-aware line breaking.
- **`tests/lib749.cjs`:** a code is printable ASCII without spaces, so a Japanese sentence is no longer taken for one.
- **The English working copy** is patched first by `../i18n-readiness/patch-i18n-readiness.mjs`, then by `../i18n-lang-selector/patch-lang-selector.mjs --calculator` (the manual by `--manual`). The readiness patch makes code-built wording into whole phrases (card unit words, plurals, articles, radio values, the unattainable-draws note, CJK timers and CSS), and keeps every English text and machine record identical (#752).
- **`../run-language.mjs`** runs one language through every step, from the English working copy to the verified site check, and stops before any speech.

**Known limits** (tickets; see #748):
- **Code that reshapes the page's own English wording** (199 places in the #749 inventory) leaves English unit words inside translated labels, for example "Mínimo por class" in the sticky bar. These need the readiness pass in the English source.
- **No other model family reviews yet:** `review.mjs` still calls the same provider. A provider adapter is on #748.

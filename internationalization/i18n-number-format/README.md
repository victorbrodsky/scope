# Number format of the French and Italian pages (and of any decimal-comma language)

French and Italian readers read "1,775" as 1.775 (one point seven seven five): on their pages the English grouping comma is a
thousandfold misreading. This folder holds the tested patch of the English working copy that lets a language build print numbers in
another format and read what a person types in the number fields.

Nothing here is committed or deployed. The pipeline side (`scripts-v2`) is delivered as `pipeline.diff` in
`internationalization/work-2026-12-18b/numbers/`, with the tests, the reports and the ticket draft.

## The two formats (chosen per language at build time)

| Mode | Decimals | Groups of three | Where the numbers are converted | Release |
|---|---|---|---|---|
| `point-space` | point: 0.95 | narrow no-break space U+202F: 1 775, 1 234 567 | `toLocaleString(SCOPE_NUM_LOCALE)` at run time; the grouped numbers of the translated texts at build time | recommended now |
| `native` | the language's: 0,95 | the language's (CLDR, `Intl.NumberFormat`): fr-FR 1 775; it-IT 1775 and 10.000 (minimum grouping digits 2) | a text layer at run time (every text node of the page, the title, placeholders) | tested option |

`point-space` is the SI and ISO 80000-1 style (BIPM SI Brochure, 9th edition, 5.4.4: groups of three separated by a thin space, never by
a point or a comma) that the OECD French style guide also uses. A French or Italian reader cannot misread it, and it needs no change to
the page's code: the code still writes English numbers, and one formatter adds the spaces.

`native` is what French and Italian readers write themselves. The page's code keeps working in the English format; a text layer shows
each number of the page's text in the native format and gives the code back the text it wrote, so no comparison, record or reader of
the page sees anything but the English form. The layer wraps the text API of the DOM (`textContent`, `innerHTML`, `nodeValue`, `data`,
`innerText`, `cloneNode`, `createTextNode`, `append` and its siblings, `document.title`, an input's `placeholder`); it installs only on a
native page, never in the kernel's Worker, and leaves alone the references (§09, glossary references), code views, text areas and
`[translate="no"]`, versions (93.39, v93.39), DOIs and addresses, dotted section numbers and lists written without spaces. Its gaps are in
the REPORT (the numbers the layer does not reach, the cost).

## The number fields (`input: 'parser'`, the default with either mode)

Browsers read a typed "0,95" differently (measured, `work-2026-12-18b/numbers/typing/`): Chromium and WebKit with an English browser
language read it as 95, with a French one as 0.95; Firefox follows the page's language (0.95 on a French page, nothing on an English
page). On a page with a number format, the number fields become text fields (`data-scope-num`, `inputmode` decimal or numeric) that the
page reads itself (`_scopeNumParse`):

- either decimal separator: 0,95 and 0.95 are both 0.95;
- groups of three separated by spaces (any of U+0020, U+00A0, U+202F, U+2009, U+2007), or by the separator that is not the decimal one
  (1.234,5 and 1,234.5 are both 1234.5; 1.234.567 and 1,234,567 are both 1234567);
- an exponent (1e-4), a sign (+, -, U+2212);
- **an entry that two conventions read differently is never guessed:** a single separator followed by exactly three digits, after one
  to three digits that do not start with 0 (1,775, 1.775, 10.000). The field decides when it can: a whole-number field (domain `count`
  or `inputmode="numeric"`) reads the whole number; a field whose supported range holds only one of the two readings reads that one
  (the design effect, 1 to 5: 1,775 is 1.775). Otherwise the field is outlined, its tooltip and the field check say "Design effect:
  "1,775" can be read as 1 775 or as 1,775; type 1775 or 1,7750." and the value stays empty (as a browser's number field does for a
  text it cannot read).

The code, the Download, the share link and `SCOPE_API` read canonical values (decimal point, no grouping), exactly as from a number
field: each converted field keeps `value`, `type` ('number'), `valueAsNumber`, `stepUp` and `stepDown` (done by a number field built for
the call, so the step semantics are the browser's own), the arrow keys step it, and after an entry it shows the value as the page read
it (0.95 typed on a native French page shows 0,95). A value the code writes is trusted as canonical.

## Use

```bash
node patch-number-format.mjs <in.html> <out.html> [--check]
```

Apply it to the English working copy after the readiness patch (#752) and before the language-selector patch:

1. `development-notes/internationalization/93.39/en/source.html` (the release source)
2. `i18n-readiness/patch-i18n-readiness.mjs`
3. **`i18n-number-format/patch-number-format.mjs`**
4. the language-selector patch (today `scripts-v2/add-switcher.mjs`)

A language then gets its format from its termbase (`scripts-v2/termbase/<lang>.json`, `resources.numberFormat`: `"point-space"` or
`"native"`; `resources.numberInput`: `"parser"` (default) or `"browser"`), or from `build.mjs --number-format ... --number-input ...`.
A language without the setting keeps the English format (es, ja). The builder refuses a format on a source without the hook, `native`
for a locale with non-Latin digits or another separator, and `native` with a decimal comma unless the fields use the parser.

## What the patch changes in the English working copy

On the English page `SCOPE_NUM_FORMAT` stays `{ mode: 'en' }`: no wrapper, text layer or field change is installed, and every helper the
patch calls returns its input unchanged.

| # | Change | Anchor (exact, counted) |
|---|---|---|
| 1 | The runtime (`files/number-format-runtime.js`, `files/number-format-text-layer.js`, 27 KB), on the line after the definition of `SCOPE_NUM_LOCALE`; the marker `/* i18n number format applied */` at that line's end | `var SCOPE_NUM_LOCALE = 'en-US';` (1) |
| 2 | Every selector `input[type="number"]` / `input[type=number]` of the styles and scripts also matches a converted field: `input:is([type="number"],[data-scope-num])` (same specificity) | the selector text (37 + 3) |
| 2b | The style rules written for text fields do not reach a converted field: `input[type="text"]:where(:not([data-scope-num]))` (zero added specificity), inside the style blocks only | (9 + 2) |
| 3 | The readers of printed numbers read through `_scopeNumCanon`: the tab title's check of a card number, `_v9325_tileNumber`, the methods' printed Total, per-row count and training-set size, the unused `_parseNum` | 6 short expressions (1, 1, 1, 2, 1, 1) |
| 4 | The field check names an ambiguous entry (`_scopeNumAmbiguityMessage`); the five field-check call sites read a converted field's own text when the page cannot read it (`_scopeNumEntry`) | 5 expressions |
| 4c | The outline of an unreadable converted field (`input[data-scope-num-bad]`), after the field-error rule | 1 |
| 4d | The methods' Copy button copies the markup as shown (on a native page, the native numbers; the code reads the English text) | 1 |

Each edit is an exact anchor with its count; the first anchor that does not match stops the run and nothing is written. A second run
reports "no change". After the edits every inline script compiles, the static DOM-keyword count of `compute_n_kernel` is unchanged, and
the output is written through a temporary file and a rename. The input's SHA-256 is not checked. None of the anchors is a whole line in
the ranges the plurals update of #752 rewrites (the methods sentences of lines 81578 to 81599 are anchored on the number expression).

The one new text, the ambiguity message, is translated in `tm-additions.<lang>.json` (es, fr, it, ja; each passes the pipeline's
validator).

## Tests (2026-12-18; details in `work-2026-12-18b/numbers/` and the ticket draft there)

- `tests/unit-pure.cjs`: the parser, the formats and the readers, in every mode (no browser): 155/155.
- English unchanged: 60 designs and the 9 with live intervals (`en-identity.cjs`); nothing installs on English, es or ja (page and
  Worker); kernel purity DO 21/21 (English, fr point-space, fr native), EA63 5/5, T07 10/10.
- Machine view identical to English on 60 designs: fr and it, point-space and native, 60/60 each (timing records re-run alone).
- Visible numbers on 60 designs: point-space 12,985 grouped with U+202F and 0 with a comma; native 0 English groupings, the English
  decimals left are section numbers, versions and the like (kept on purpose).
- Typing in Chromium, Firefox and WebKit; Download, Upload, share link and Reset round trips (17/17 per build); the 40 visible number
  fields keep their boxes on desktop and phone, Standard and Readability; es and ja builds differ from today's only by the inert hook;
  the MCP language test 18/18 on fr (with the test reading a space-grouped Total); `calculate()` +2.9% (point-space, translation
  included) and +7.6% (native) over English on 10 heavy designs.

# Pre-internationalization and pre-analytics fixes of 93.39 (one script)

The language work (#748, #751 to #755) and the analytics work (#725) found defects in the released 93.39 calculator, its manual and its
guided tour. This folder fixes all of them in one tested script, so that 93.39 can be released again, free of the known defects, before
any language or analytics is added. The script adds **no** internationalization (no language selector, no language page, no translation,
no build change) and **no** analytics. The ticket is `internationalization/work-2026-12-18b/prefix/ticket-draft.md`.

## Use

```bash
# a copy of the release tree, patched in place (refused on a checkout of main, v93.39 or v93.36-publication: make a branch, or use --out)
node apply-pre-i18n-fixes.mjs --repo <tree>
# the release tree copied (its tracked files) to a new folder, then patched there
node apply-pre-i18n-fixes.mjs --repo .claude/worktrees/v9339 --out <new folder>
# single files (any subset); the tour folder is patched in place
node apply-pre-i18n-fixes.mjs --calculator <in.html> <out.html> --manual <in.html> <out.html> --tour <tour folder> [--minified <index.html>] [--tests <test-suite/tests>]
# options
--only a,b   --skip a,b   --check (a dry run: nothing written)   --list (the fixes, their order and prerequisites)
```

With `--repo` it writes `pathology-ai-sample-size-calculator.html`, `index.html` (minified again with html-minifier-terser 7.2.0, the
command of CLAUDE.md), `manual/index.html`, `tour/scope-tour.src.js`, `tour/scope-tour.js` (terser 5.51.2), `tour/scope-tour.json`, and
two tests whose locked behaviour a fix changes on purpose (EA192 and EA613 simulate a served manual with `window.__SCOPE_PROBE_LOCAL`, as
#703 did for the calculator). It prints the fixes applied and those already present. A second run applies nothing.

Every fix works by exact, counted anchors (the first mismatch stops the run and nothing is written), is idempotent and leaves the marker
`scope-fix:<id>`. After the edits every inline script of the calculator and the manual compiles and the static DOM-keyword count of
`compute_n_kernel` is unchanged; the outputs are written through temporary files and renames once every step has succeeded.

## The fixes (in the order they apply)

| id | file | what it fixes | how |
|---|---|---|---|
| `readiness` | calculator | #752: code that builds English wording from pieces, count plurals, glossary-label marks (English identical) | runs `i18n-readiness/patch-i18n-readiness.mjs` (`--any-base` when the input is not the 93.39 base), marker beside its own |
| `num-hook` | calculator | #753, the English part: the number-format hook, inert on English (fr and it switch it on at build time) | runs `i18n-number-format/patch-number-format.mjs`; needs `readiness` |
| `i18n-prose` | calculator | #763, the English-identical part: the §05 methods producer wrote English words and joins into its sentences (`validate`, `class`, `enriched`, `of … cases`, `because`), and the preset intro its planning levels (`one-sided`, `power =`); translations could not reorder them | runs Astra's reviewed `methods/patch-methods.mjs` and `patch-preset-prose.mjs` unchanged on a throwaway copy (copies and their SHA-256 in `files/i18n-prose/`), keeps only the source edits, and keeps 93.39's English row noun in the Hybrid per-arm sentence; English byte-identical (60 designs and 17 short-budget designs); needs `readiness` |
| `joiners` | calculator | English joiners written by code between program values (" and ", " to ", " per ", " in ", " of ", " at ", " with "): 30 sites, among them the floor-field labels, whose regular expressions matched only English | runs `i18n-readiness/patch-joiners.mjs` (English identical; the language part, CONTEXT_TEXTS and TM entries, is 93.40) |
| `typed-decimal` | calculator | a typed "0,95" read as 95 (Chromium and WebKit with an English browser language; nothing in Firefox) | `files/typed-decimal.js` after the number-format runtime; two lines in that runtime; needs `num-hook` |
| `hybrid-label` | calculator | the Hybrid mode radio left two spans open (and a stray `</small>`) | closed where the browser closed them: the same DOM |
| `en-text` | calculator | "balanced across 3 classs", "1 study-design selection ... are also encoded", "0 endpoint check" | the three English conditions or words; needs `readiness` |
| `gloss` | calculator | (a) "Recommended minimum positives per label" had no glossary entry; (b) the minimum-target labels lost their "?" after the render flush (7 of the 60 test designs) | (a) alias, label marks, the entry names labels; (b) an icon pass after the flush of `calculate()` and after the automatic flush of the tasks scheduled once it returned (`_v9207_autoDrainMicrotask`, which writes those blocks again); needs `readiness` |
| `tour-loader` | calculator | #755 Part B: a calculator saved alone printed a console line from its tour loader | runs `tour-audio-toast/patch-calculator-tour-loader.mjs --ticket 755` |
| `manual-toc` | manual | three table-of-contents links left open (sections 4, 7, 9) | runs `i18n-readiness/patch-manual-readiness.mjs` |
| `manual-rn-file` | manual | the manual on file:// printed 2 errors (Chromium) or 2 errors and 2 page errors (WebKit) from its release-notes probe | `if (location.protocol === 'file:' && !window.__SCOPE_PROBE_LOCAL) return;` as the calculator since #703 |
| `tour-notice` | tour | #755 Part A: no word when the narration cannot be played; 52 failing requests; a stop that ended at once | runs `tour-audio-toast/patch-tour-audio-toast.mjs --ticket 755` (engine and `scope-tour.json`), marker in the `/*!` header, minified again |

`typed-decimal` in detail: in a number field that accepts fractions and where a grouping comma cannot apply (a fractional step, or a
supported range below 1000), a typed or pasted comma becomes the decimal point (a `keydown` handler, because WebKit with an English browser
language sends no `beforeinput` for the comma key, plus `beforeinput` for phone keypads and `paste`; the text goes in through the
browser's own editing, `execCommand('insertText')`, so undo and the input events work as for a key). Whole-number fields (a count, or
`inputmode="numeric"`) are left to the browser, which reads "1,775" there as 1775. An entry that two conventions read differently
("1,775" where the range holds 1775 and 1.775) is never guessed: the field check says `<field>: "1,775" can be read as 1,775 or as 1.775;
type 1775 or 1.7750.` (the language pages' own message, already translated) and the design waits for a correction. The fields stay
`type="number"`. A field that a French or Italian page turned into a text field (`data-scope-num`) is read by that page's parser and left
alone.

## Markers and the language and analytics scripts

`markers.mjs` lists the fixes and detects them (`detect`, `carries`, `contradictions`, `parseIds`). The pipeline's own scripts are no-ops
on the bundle's output: the readiness, number-format, tour-loader and tour-notice scripts find their own markers (kept beside
`scope-fix:<id>`), the manual readiness script finds the closed links, and the selector's manual patch skips its file:// guard when
`scope-fix:manual-rn-file` is there. `run-language.mjs` and `scripts-v2/make-site-tree.mjs` take `--applied <ids>|all`, detect the markers
themselves, skip those steps and stop on a contradiction (`work-2026-12-18b/prefix/pipeline.diff`). The analytics script
(`analytics-725/apply-site.mjs`) applies none of these fixes and relies on none.

A language build needs five translation-memory entries per language after the bundle (five English units changed: three `en-text`
corrections, the glossary entry, the Hybrid label's explicit closing tags, and a template whose glossary mark became literal):
`make-tm-additions.mjs` writes them from the existing translations (no model call); the four of es, it, fr and ja are in the work folder.

## Tests (`tests/`)

| Script | What it checks | Result on 93.39 + the bundle (2026-12-18) |
|---|---|---|
| `identity-pre.cjs` + `classify-identity.py` | English against 93.39, 60 designs (and 9 with live intervals): every visible text and attribute, the tab title, the machine view; every difference classified | 60/60 and 9/9 identical but the expected: the glossary clause (every design) and the restored "?" (7 designs); 0 other |
| `gloss-icons.cjs` | every label that names a glossary entry has its "?" (60 designs) | 7 designs lost one before, 0 after |
| `hybrid-dom.mjs` | the same DOM (spec parser, comments removed) | identical |
| `typing-matrix.cjs`, `paste-check.cjs` | typing and pasting a decimal comma: 3 engines × en-US, fr-FR × the 93.39 page, the patched page, a French build | see the ticket's table: every engine reads "0,93" as 0.93 on the patched page; "1,775" in a wide decimal field is named |
| `file-console.cjs` | the lone saved calculator and manual on file://, console lines before and after | Chromium manual 2 → 0, "Save Page As" calculator 1 → 0 |
| `EA664_v93_39_pre_i18n_fixes.js` | the regression test (copied into `test-suite/tests/` with `--repo`) | 17/17 on both builds |
| `run-tests.sh` | runs listed suite tests one at a time on one build | 65/66 on each build (the one: `validation_v84.js` T12, stale, fails on 93.39 too) |
| `smoke.cjs`, `probe-gloss.cjs` | a quick load-and-type check; the trace that found where the blocks are written again | |

The tour scenarios and the notice's details are the tour-toast tests (`work-2026-12-18b/tour-toast/tests/`, run on a copy in
`work-2026-12-18b/prefix/tour-tests/`). Results, logs and the downstream chain: `work-2026-12-18b/prefix/results/` and the ticket draft.

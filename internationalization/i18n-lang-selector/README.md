# The language selector and the language suggester (calculator and manual)

`patch-lang-selector.mjs` adds the language selector and the language suggester to a working copy of the English calculator and of the English manual. Every language build is built from that copy (`scripts-v2/build.mjs`, `build-manual.mjs`), so every language has the same controls. It replaces `scripts-v2/add-switcher.mjs` (kept as a wrapper).

```
node patch-lang-selector.mjs --calculator <readiness output.html> <switch.html>
node patch-lang-selector.mjs --manual     <manual/index.html>     <manual-switch.html>
```

`--langs en,es,...` writes a language table into the copy. The default is English alone, so the patched English source shows and asks nothing.

For each build, the builders rewrite:
- the language table;
- the button's own language name;
- the suggester's lines of all 27 languages, from `scripts-v2/lib/lang-offers.json`, where each language's termbase `resources.offer/go/no` wins.

## What a reader sees

| Where | Selector | Suggester |
|---|---|---|
| Calculator | the top-line button "🌐 English ▾" and its in-flow panel (as decided on #748), and the table-of-contents selector: a new select without an id beside the v27 stub `#i18nLang`. The stub stays hidden, with its one English option, because every select with an id is part of the plan's state (Download, share link, reset). | a bubble under the top-line button, in the offered language |
| Manual | a small "🌐 English ▾" button at the top right of the masthead, above the title, with a menu of links (the same section opens in the other manual) | a bubble under that button |

- Shown only for the languages the page can reach. A page saved alone shows neither, and makes no error of its own in Chromium or Firefox.
- Revealed once, complete. The list never fills entry by entry.
- The suggester appears when the browser prefers a reachable language other than the page's own.
  - Its line is written in the language it offers. Every page carries the lines of all 27 languages (`scripts-v2/lib/lang-offers.json`; right to left for ar, he and fa). The lines other than es, it, fr and ja await a native review.
  - It overlays the page, so its late arrival moves nothing.
  - It never shows on a tour address (`?tour`, `#tour`).
- **It closes by itself 2 s after it appears.**
  - The count runs only while the tab is visible.
  - The pointer over the bubble, or focus inside it, pauses the count; leaving starts 2 s again.
  - It fades out (0.3 s), except under `prefers-reduced-motion`, where it hides at once.
  - A hidden status line (`#langOfferStatus`, `role="status"`) announces it once, in the offered language.
- **Memory:**
  - Any close counts as seen (sessionStorage `scope-lang-offer-seen`), so a browser session shows it once.
  - "No, thanks" (`scope-lang-offer-no`) lasts for the session (sessionStorage).
  - Where the reader has consented to analytics, "No, thanks" lasts 18 months (localStorage `{ v: 1, until }`, its expiry checked on read).
  - The consent is read only from the analytics script's contract:
    - `<html data-scope-analytics-consent="granted|denied|unset">`, set in `<head>`;
    - the event `scope-consent-change` on `document`, with `detail.analytics` true or false.
  - No attribute (no analytics, a saved copy, offline, `file://`) means the session only.
  - A consent given later in the same session lengthens an earlier "No, thanks" to 18 months. A withdrawn consent removes the 18-month one; the session's stays.
- **For tests:** `window.__SCOPE_LANG_OFFER_MS` sets another delay, for example to hold the bubble for a screenshot. The page never redirects.
- **The calculator's links carry the plan, or have no address at all (#761).** A language link of the calculator has no `href` until a share link of the current plan is ready (`role="link"`, `tabindex="0"`, `aria-disabled="true"`, the list `aria-busy`). So a middle click, Ctrl/Cmd-click, Shift-click, a drag or the browser's context menu can never open the defaults.
  - **Preparation.** Opening the menu prepares the links; so do hovering or focusing a link when none is ready.
    - Each link's address is the share link with its own language path and the current `#fragment`.
    - After 300 ms the panel says "Preparing language links that preserve your plan…" (`role="status"`), and after 2.5 s "Still preparing your plan…".
  - **A change of the plan.** A change by the reader (a trusted `input` or `change` outside the panel) removes every address at once. A change by script is caught when a link is about to be followed: on pointerdown, on the context menu and on a modified click, the plan is read again (`SCOPE_API.valueSet()`) and compared; a modified click reuses the reading of its own pointerdown. Hovering or focusing a link never reads it.
  - **A plain click or Enter** switches at once: it waits in the same queue and carries the plan read when its turn comes.
  - **A failure** (rejected, thrown, too long, no `input`) leaves the links without an address, with the alert "Language not changed because this plan could not be preserved. Download the plan, then try again." (`role="alert"`). Hovering does not retry; a change of the plan or an action on a link does. On a phone the sticky results bar covers the panel's last line, where the alert is written: the page scrolls just enough to show it above the bar.
  - **One queue.** The menu's preparation, a click, the table-of-contents selector, `ScopeLanguages.go` and the tour's menu share it: never two share transactions (reset and restore) at once. A switch's 2.5 s limit counts from the start of its own transaction (at most 10 s in all).
  - The code is Astra's v6 (`development-notes/astra-i18n-review-2026-12-18/patch-selector-links.mjs`) with the review's six changes: `patch-selector-links.mjs` here, already applied to `lang-selector-client.mjs`.
- **The panel's note (D1, owner 2026-12-20):** the calculator's panel and the manual's menu say that the English page (manual) is the reference version and: "The translations were generated by AI; feedback and recommendations for refinement are welcome.", with "feedback" linking the public issue tracker (https://github.com/victorbrodsky/scope/issues, a new tab). A page text: each language's memory translates it; `selector-messages-d1.mjs` writes es, it, fr and ja (unreviewed, for `review.mjs`). The English source carries the selector and its table since 93.40 (`../scripts-v2/english-languages.mjs`, D3).
- Hidden in the assistant view (`?embed=mcp`) and in print. Language names are in their own language and marked `translate="no"`.

## The public API: `window.ScopeLanguages` (version 1)

For other scripts on the page, first the guided tour's language menu. It reads the same availability result and tab cache as the top-line menu, so it never probes again. It is there on every calculator and manual page that carries the selector, from the end of the page's HTML on.

| Member | What it does |
|---|---|
| `version` | `1` |
| `ready([cb])` | A Promise of `list()`; `cb(list)` is called too. It resolves once, when the page knows its reachable languages (at once from the tab's cache). It resolves to `[]` in the assistant view (`?embed=mcp`) or when the page's language is unknown, and to the current page alone when nothing else is reachable (a lone copy). |
| `list()` | `[{ code, name, lang, dir, current, href }]`: the reachable languages, this page's own included (`current: true`). `href` is the folder address over http(s) and `.../index.html` on `file://`; it carries no plan, so a script that switches the calculator's language calls `go` and never links to `href`. It is `[]` before `ready`. |
| `go(code, { keep: [], silent: false })` | A Promise of `{ ok: true }` when it navigates. Otherwise `{ ok: false, reason, message }`, where reason is `not-reachable`, `is-current`, or (calculator) `plan-not-carried`, `plan-too-long`, `plan-timeout` or `no-share-link`, and `message` is the page's own message in its language. |

**What `go` does:**
- **The plan:** the calculator carries it as a share link.
- **Kept:** every parameter of the current address, above all `tour`, and its `#hash`.
- **Dropped:** `input`, which the current plan replaces, and `preset`, whose values are in the plan, unless `keep` lists it.
- **`silent: true`** leaves the calculator's panel closed when the plan cannot travel, for a caller that shows `message` itself (the tour's dialog would cover the panel).

```js
ScopeLanguages.ready().then(function (list) {
  if (list.length < 2) return;                 // nothing else to offer
  list.forEach(function (l) { /* l.name (in its own language), l.current, l.dir */ });
});
ScopeLanguages.go('es', { keep: ['tour'], silent: true }).then(function (r) { if (!r.ok) showInDialog(r.message); });
```

## How a page finds the languages it can reach

| Where the page is | How | Requests |
|---|---|---|
| this tab, again | the cached result for the tree (sessionStorage, 30 minutes) | none; shown from the first paint |
| its own site (the origin of its canonical address, previews included) | the tree's `languages.json`, at once | one small JSON |
| any other http(s) host | `languages.json`, only after the page's release-notes probe found `scope-release-notes.json` at the same root | none for a page copied alone |
| `file://` | each candidate page in a hidden sandboxed frame; the page answers by postMessage and stops loading | one frame per candidate, four at a time, 3 s each, 15 s in all |

- **`languages.json`** is the manifest that `scripts-v2/make-site-tree.mjs` and the MCP staging (`stage_languages.mjs`) write beside the English `index.html`. Its schema 1 is used as it is: `code`, `name`, `htmlLang`, `hreflang`, `dir` and `manual`. The manual lists only the languages with `manual: true`.
- **The probe marker** is `#scope-lang-probe=<nonce>`. The answering script is the first in `<head>`, right after `<meta charset>` (`<script id="scope-lang-probe">`). It posts `{scopeLangProbe, kind, lang}` to the parent and calls `window.stop()`, so nothing else of the probed page runs: no tour, no storage, no analytics, no calculation. The frame is sandboxed (`allow-scripts`, opaque origin).
- **Before any probe on `file://`:**
  - The page's own file name must be one the tree uses: `index.html`, or `pathology-ai-sample-size-calculator[.xx].html`. A copy saved under its title is a lone page and asks nothing.
  - A language page asks for the English page first and stops if it is absent.

## Files

| File | What it is |
|---|---|
| `patch-lang-selector.mjs` | The patch (calculator and manual modes). Exact, counted anchors; refuses on any mismatch; a second run is a no-op; every inline script must compile; atomic write. |
| `lang-selector-client.mjs` | The browser code. Each function is copied into the page as its source text: `headClient` (part 1, in `<head>`), `bodyClient` (part 2, the last script), and `calculatorUi` or `manualUi`. |
| `patch-selector-links.mjs` | #761: the plan-bearing links. Stage 1 is Astra's v6, unchanged; stage 2 the review's six changes. `node patch-selector-links.mjs <client> <NEW output>`: refuses an existing output and any anchor mismatch, checks the syntax, is a no-op on its own output, and also upgrades a v6 output. Already applied to `lang-selector-client.mjs`; Astra's v6 on that file changes nothing, so the ordered applicator's step 8 stays harmless. |
| `tests/test-lang-selector.cjs` | The browser tests on a built tree (Chromium, Firefox, WebKit). |
| `tests/test-761.cjs` | #761 on a built tree: the race (held, delayed, rejected, too long, thrown share link), modified clicks, the context menu, a changed plan, plain clicks, keyboard, the API, the table-of-contents selector, one transaction at a time, hover cost, a queued switch's limit, retries after a failure, the failure alert (also on a phone, above the sticky results bar). `--expect bug` shows the defect on a build without the fix; `--page` picks the readable build. |
| `tests/tour-menu-761.cjs` | #761 with the tour's language menu (#757): the switch from the tour's dialog keeps the plan, alone and during a preparation. |
| `tests/shots-761.cjs` | Screenshots of the menu's #761 states (preparing, still preparing, ready, failed): desktop and phone, Standard and Readability, English and Spanish. |
| `../scripts-v2/lib/lang-offers.json`, `lang-offers.mjs` | The suggester's line for each of the 27 languages, and the reader the builders and this patch use (a termbase's resources win). |
| `tests/screens.cjs` | Screenshots: desktop and phone (WebKit iPhone 13), Standard and Readability, light and dark, the selector open and the suggester. |
| `tests/serve.cjs` | A static server for the tests (HEAD, Range, 404, overrides). |

## Anchors (each must occur exactly once)

**Calculator:**
- `<meta charset="UTF-8">\n`
- the CSS line `@media print { .eyebrow-ai-btn, .ai-add-panel { display: none !important; } }`
- `<div class="eyebrow">` and its first `</div>`
- the line of `<div id="addToAiPanel"`
- `  applyTranslations('en');\n`
- the v27 stub's `<select id="i18nLang" aria-label="Select interface language" class="form-input-inline-full">` line and the next `</select>`
- the v27 stub's `const i18nSelect = document.getElementById('i18nLang'); ...` block
- `_releaseNotesAvailable = !!probe.ok;`
- `</body>`

**Manual:**
- `<meta charset="utf-8">\n`
- the CSS line `  footer{...}`
- `<header class="masthead" id="top">\n`
- `</header>\n`
- the release-notes probe's `if (!sentence || typeof fetch !== 'function') return;` line, where the `file://` guard is added. The edit is skipped when the manual already has it: the 93.39 fix bundle's base fix, marker `scope-fix:manual-rn-file`, or any `file:` test in that script.
- `probe().then(function (ok) { if (ok) reveal(); })`, the probe's result
- The manual may first pass `../i18n-readiness/patch-manual-readiness.mjs`; tested.
- The calculator may carry `../tour-audio-toast/patch-calculator-tour-loader.mjs` before or after this patch; tested both ways.
- `</body>`

## Tests

```
node patch-lang-selector.mjs --calculator <en>/source-748.html out/switch.html
node patch-lang-selector.mjs --manual <en>/manual-source.html out/manual-switch.html
node ../scripts-v2/make-site-tree.mjs --langs en,es,it,fr,ja --work <work> --source out/switch.html --manual out/manual-switch.html --repo <release> --out tree/scope --lang-tour "<dev>/{lang}-tour"
node tests/test-lang-selector.cjs tree/scope runs/x [--engines chromium,firefox,webkit] [--only lone-file,tree-file,...] [--baseline <unpatched English page>]
node tests/screens.cjs tree/scope shots/
node tests/test-761.cjs tree/scope runs/761 [--engines chromium,firefox,webkit] [--expect fixed|bug] [--plain navigate] [--page pathology-ai-sample-size-calculator.html]
node tests/tour-menu-761.cjs tree [--engines ...]          # the folder that holds scope/, with the tour engine that has the language menu (#757)
node tests/shots-761.cjs tree/scope shots-761/
```

The two status messages of #761 need their translations in each calculator memory: `development-notes/astra-i18n-review-2026-12-18/patch-selector-messages.mjs <source with the selector> <TM root> <NEW TM root> <scripts-v2>` (es, it, fr, ja; keys `522a77dd181f`, `296d52de2019`). The review's changes add no message.

The manual's three new texts need their translations in each manual memory: `tm-additions.<lang>.manual.json` in the selector's work folder (es, it, fr, ja).

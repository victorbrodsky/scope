# The guided tour's start dialog: a language menu

The tour's start dialog lists the languages the calculator can reach, at the bottom: a globe and the page's own language, for example "🌐 English ▾" or "🌐 Italiano ▾". Choosing another language opens the calculator in that language with the same dialog open there, in that language: the `?tour` flag and every other address parameter are kept, and the plan travels as a share link.

| File | What it does |
|---|---|
| `patch-tour-language-menu.mjs` | Patches the tour engine (`tour/scope-tour.src.js`). With `--json`, also the English text file (`tour/scope-tour.json`). With `--minify`, also writes `scope-tour.js` (terser 5.51.2, `-c -m --comments '/^!/'`). |
| `add-language-label.mjs` | Adds the menu's name (`modal.language`) to a language's `scope-tour.<lang>.json` and `.js`, exactly as the tour pipeline writes them. `--state` also writes the language's translation state with the same text as a reviewed entry. `--notice` adds the audio notice's reviewed entry (`ui.audioUnavailable`) when the state lacks it. |

```bash
node patch-tour-language-menu.mjs <in scope-tour.src.js> <out scope-tour.src.js> \
     --json <in scope-tour.json> <out scope-tour.json> --minify <out scope-tour.js> [--ticket N] [--dry-run]
node add-language-label.mjs <tour>/scope-tour.<lang>.json <out folder> [--text "..."] \
     [--state <in translation-state.json> <out translation-state.json> --notice]
```

## Where the list comes from

- **The source.** The calculator's own list, from the language selector's API `window.ScopeLanguages`, version 1 (`../i18n-lang-selector/`):
  - `ready([cb])` gives a Promise of the list, and calls `cb(list)` too;
  - `list()` gives `[{code, name, lang, dir, current, href}]`: the reachable languages, the page's own included;
  - `go(code, { keep, silent })` gives a Promise of `{ok: true}`, or of `{ok: false, reason, message}`.

  The tour never probes for a language itself.
- **When there is no menu:**
  - there is no API (a page without the language selector);
  - the list has fewer than two languages (a page saved on its own, the assistant view `?embed=mcp`);
  - the list lacks the page's language.
- **The current language** is the page's own `<html lang>`, never the address.

## How it works

- **The control.** A button in the dialog's last row: a globe, the current language's own name (in its `lang`, `translate="no"`) and a caret.
  - On a short screen (at most 520 px tall: a phone held sideways), the button ends the sound toggle's row instead, so it shows without scrolling the dialog. Its list and message still open in flow under that row.
  - Its name is "Language: English", and its tooltip gives the same text.
  - The label "Language" is `modal.language`, translated in each language's tour file.
- **The list (version 2, 2026-12-18): every name at once wherever the screen allows.**
  - **Where it opens.** It opens under the button when the dialog can show both and the list has six rows at most (5 languages on a desktop or tablet). Otherwise it opens in the **language view**:
    - the view takes the dialog's place, up to 680 px wide;
    - the menu button stays above the list and the close button is kept;
    - the view lasts until a language is chosen, the menu closes, or Escape is pressed.
  - **Columns.** Their number follows the longest name. If the list is still taller than the screen, it takes more, narrower columns; a long name ("Bahasa Indonesia") then wraps between its words, never inside one.
  - **Small phones.** Where even that does not fit, the list scrolls under the menu, which stays in view. The dialog itself never scrolls with the list open. Three cues show that there are more names, because a phone draws a scroll bar only while a finger moves the list:
    - the list is cut through a row, so partly shown names say there are more;
    - a round arrow at its foot, which nods three times, stays until the end is reached;
    - desktop browsers that allow it keep a styled scroll bar visible.
  - **Names.** Each language appears in its own name and `lang`.
    - A name written in the other direction (Hebrew, Arabic, Persian on a left-to-right page; a left-to-right name on a right-to-left page) ends where the longest name of its column ends. It begins, on its own side, at that name's edge, not at the cell's far edge.
    - The current language is marked (`aria-current`).
  - **Turning the phone.** The list is laid out again; the result equals the list opened in the new orientation.
  - **Version 1.** It opened in flow: a list of at most 264 px that scrolled inside a dialog that could scroll too, so a phone showed about ten of 27 names at a time. An engine patched with version 1 is upgraded: version 1's changes are removed exactly, then version 2 is applied. The result is byte-identical to version 2 applied to the original.
- **What shows at once, with 27 languages** (measured, `../work-2026-12-18b/tour-menu-v2/tests/lang-menu-v2.cjs`):
  - every name, in Standard mode: desktops and tablets (4 columns), the iPhone 13 and 15 Pro Max upright (3 columns), and the SE (3rd gen) and 15 Pro Max held sideways (6 columns);
  - 12 to 24 names, with the cues: the smaller phones, and phones in Readability mode (16 px names). The table per viewport is on #757.
- **Sizes.** Targets are 34 px, or 44 px on touch screens. Names are 14 px, and 16 px in Readability mode, which the calculator turns on by itself on a phone held upright. They are buttons, not text fields, so iOS does not zoom when one is tapped. Hover colours apply only where a pointer hovers, so iOS keeps no "sticky hover".
- **Keyboard.**
  - Tab reaches the menu. The dialog's focus trap now skips a disabled button: the greyed sound toggle of a text-only tour used to stop Tab there.
  - Enter or Space opens the list, with focus on the first other language.
  - The arrow keys (wrapping), Home and End move through the list; Enter chooses.
  - Escape closes the list; a second Escape closes the dialog, as before.
- **Choosing.** `go(code, { keep: ['tour'], silent: true })`, with the dialog's `?tour` flag set first.
  - `silent` keeps the calculator's own panel closed: the panel would sit behind the dialog.
  - When `go()` answers `{ok: false, message}`, for example when the plan cannot travel, the message appears under the menu (`role="alert"`). The list closes, focus returns to the menu, and the page stays.
  - The current language just closes the list.
- **Closing.** The list goes with the dialog, whether the dialog closes by its X, the backdrop, Escape or a tour start.

## Inputs, order, safety

- **Engines it accepts:**
  - the 93.39 English engine, or the one with the #748 language changes (`../tour-i18n/patch-english-tour/patch-tour-engine.mjs`). Either order gives a byte-identical result (tested);
  - an engine with or without the audio notice (#755: `../tour-audio-toast/patch-tour-audio-toast.mjs`, or the 93.39 fix bundle, marker `scope-fix:tour-notice`). The run states which.
- **Safety:**
  - every anchor must occur exactly once, or the script refuses and writes nothing;
  - a second run is a no-op;
  - the output must parse; each file is written atomically.
- **What it checks.** These stay byte-identical: `placeTooltip`, `buildTooltip`, `fillTooltip` and the stops (`STEPS`). The built-in English copy may change only by `modal.language`. With `--json`, the built-in copy and `scope-tour.json` must agree on `modal` and `ui` (EA645).
- **Anchors**, each exactly once:
  - the header line "The tour never changes the calculator's code paths ...";
  - `"loadingAudio": "Loading narration…"` in the built-in copy;
  - `const ICON = {`;
  - the stylesheet's `@media print{.layer{display:none}}`;
  - the "8. Engine" banner;
  - `layer.appendChild(backdropEl); layer.appendChild(modalEl);`;
  - the head of `handleAct` and its `case 'modal-close'`;
  - the dialog branch of `onKey` (its Escape line);
  - the dialog's focus-trap line `const f = $$('button', modalEl); ...`.
  - In `scope-tour.json`: `"loadingAudio": ...` and the end of `_readme`.

## Translation

- **The pipeline.** `modal.language` is an ordinary start-dialog string, so tour-i18n translates it for every language. The next translate stage of a language sends that one field (`display text: 136 fields, 1 to translate`). The display prompt describes it (`pipeline-language-menu.diff` in the work folder).
- **es, it, fr, ja.** Written natively: "Idioma", "Lingua", "Langue", "言語". They are stored as reviewed entries of the translation states, so the model is not called. With those states, the pipeline's json stage writes files byte-identical to this script's.
- **The other languages.** The endonyms come from the calculator's language table (the selector's `SCOPE_LANGS`), not from the tour.

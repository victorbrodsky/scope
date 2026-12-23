# The guided tour without its audio: a silent tour and a short notice

When a person starts the narrated tour ("Play the narrated tour") with the sound on and the narration cannot be played, the tour shows no error. It goes on silently, on its timed path, and a notice says so for 2 seconds:

> Audio content is not available.

The notice comes in the tour's language: es "El contenido de audio no está disponible.", it "Il contenuto audio non è disponibile.", fr "Le contenu audio n'est pas disponible.", ja "音声コンテンツは利用できません。".

The folder also holds a second, separate fix: the calculator's tour loader in a copy of the calculator that was saved on its own and opened as a file (`patch-calculator-tour-loader.mjs`, below).

## Contents

| File | What it does |
|---|---|
| `patch-tour-audio-toast.mjs` | Patches the tour engine (`tour/scope-tour.src.js`), and with `--json` the English text file (`tour/scope-tour.json`); with `--minify` it also writes `scope-tour.js` (terser 5.51.2, `-c -m --comments '/^!/'`). |
| `add-notice-to-language-tour.mjs` | Adds the notice to a language's `scope-tour.<lang>.json` and `.js`, exactly as the tour pipeline writes them. With `--state`, it also adds the notice to that language's translation state as a reviewed entry. |
| `patch-calculator-tour-loader.mjs` | The calculator's tour loader on `file://`: a page saved on its own makes no request for a `tour/` folder it does not have. |

The tests, screenshots and results are in `../work-2026-12-18b/tour-toast/` (`REPORT.md`).

## 1. The engine: `patch-tour-audio-toast.mjs`

```bash
node patch-tour-audio-toast.mjs <in scope-tour.src.js> <out scope-tour.src.js> \
     --json <in scope-tour.json> <out scope-tour.json> --minify <out scope-tour.js> [--ticket N] [--dry-run]
```

**Inputs it accepts.** The 93.39 English engine, or the engine that carries the #748 language changes (`../tour-i18n/patch-english-tour/patch-tour-engine.mjs`). The two patches can run in either order: no anchor of one overlaps the other's, and both orders give byte-identical output (tested).

**Safety.**
- Every anchor must occur exactly once. On any mismatch the script refuses and writes nothing.
- A second run is a no-op.
- The output must parse (`node --check`). Each file is written atomically.
- `--ticket N` writes `#N` into the code comments.

**What it checks.** These must stay byte-identical: the tooltip-positioning code (`placeTooltip`, `buildTooltip`, `fillTooltip`) and the stop definitions (`STEPS`). The built-in English copy may change only by the new string. With `--json`, the built-in copy and `scope-tour.json` must agree on `modal` and `ui`, which EA645 requires.

**What changes:**
1. **The notice.** A toast inside the tour's shadow DOM.
   - Accessibility: `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, `dir="auto"`. It is created when the tour starts, so a screen reader announces its text. It never takes focus.
   - Clicks: a click on it does nothing. It neither leaves the tour nor reaches the page.
   - Placement: centred on the bottom edge of the screen, or on the top edge, whichever leaves the tooltip clear (then the highlighted control). The choice is checked again while the notice shows, and it keeps clear of the iPhone's safe areas.
   - Style: the tour's own light card, with the accent rule on top. Its text is 14 px, or 16 px in Readability mode.
   - Timing: it fades in, stays 2 s, then fades out. There is no fade under reduced motion. It goes away at once when the tour ends.
2. **When it shows.** Only in a narrated tour that the person started with the sound on, by their own choice. (The dialog also turns the sound off when the narration is unreachable, so the engine keeps the person's own choice apart.) It shows:
   - at a stop whose narration cannot be played: no narration at all, a text-only language, a clip missing or undecodable, or playback refused;
   - once per tour start, and again only if the narration has worked since.

   It never shows in a self-paced tour, in a tour started with the sound off, or when the person muted the narration.
3. **No request that is known to fail.**
   - When the first clip fails, the other clips wait for the combined file's verdict, and are not requested when it failed too. For a missing audio folder this brings 52 failing requests (and 52 console lines) down to 3.
   - When every clip so far has failed, two or more, the rest are not requested. In that case the clip folder is missing, and the combined file narrates.
   - A clip missing in the middle still loads all the others, as before.
   - A text-only tour requests no audio, as before.
4. **A stop without its own clip.** If the combined file is not in memory yet, such a stop is no longer "played" from the previous stop's clip. That seek went past the clip's end and ended the stop after about 1.3 s, unnarrated. The stop now keeps its timed length, silent, and the notice says so.

**The new interface string** is `ui.audioUnavailable`. It sits in the built-in copy and in `scope-tour.json`, after `ui.stepOf`. `scope-tour.json` also gains one `_readme` line about it.

## 2. The languages: `add-notice-to-language-tour.mjs`

```bash
node add-notice-to-language-tour.mjs <in scope-tour.<lang>.json> <out folder> [--text "..."] \
     [--state <in translation-state.json> <out translation-state.json>]
```

- It writes `<out folder>/scope-tour.<lang>.json` and `.js` with `ui.audioUnavailable` as the last interface string, in the pipeline's format (2-space JSON, the pipeline's `file://` copy).
- It refuses a file that is not in that format, or whose `.js` copy disagrees with it.
- **Wording.** es, it, fr and ja are built in. `--text` gives another language's text, or replaces a built-in one.
- **`--state`** adds the same text to the language's translation state, as the pipeline keeps a reviewer's correction: `status: "reviewed"`, with the English hash as `lib/translate.mjs` computes it. The pipeline then keeps the text and never sends it to the model.
- **Check.** For it, fr and ja (`--stages json`) and for es (`--stages audio,json`), the pipeline's output from those states is byte-identical to this script's files.

**Other languages.** The pipeline translates `ui.audioUnavailable` like any other interface string. The next translate stage of each language sends that one field (`display text: 135 fields, 1 to translate`). The display prompt describes the string (`pipeline.diff`).

## 3. The calculator's tour loader on file://: `patch-calculator-tour-loader.mjs`

```bash
node patch-calculator-tour-loader.mjs <in calculator .html> <out .html> [--ticket N] [--dry-run]
```

**The problem.** On `file://` no request can probe a local file, so the loader's probe for the tour is the script tag itself (#700). In a copy saved on its own, the tag misses, and every browser prints one console line:
- Chromium: `Failed to load resource: net::ERR_FILE_NOT_FOUND`;
- Firefox: `Loading failed for the <script> with source ...`;
- WebKit: `Not allowed to load local resource: ...`.

**The fix.** On `file://`, only a page that keeps a file name of the site's tree looks for its `tour/` folder: `index.html`, `pathology-ai-sample-size-calculator.html`, or a language's `pathology-ai-sample-size-calculator.<lang>.html`.
- A page under any other name makes no request. "Save Page As" names the file after the page's title, so such a copy prints nothing. It also drops a `?tour` flag, as a missing folder does.
- Over http(s), nothing changes.
- In a saved tree (the repository, the archive, a downloaded site), the tour works as before.

**What is left.** A copy saved on its own under a tree name (for example `index.html` downloaded alone) still prints its one line. A probe that is silent for a missing local file exists in no browser: a hidden iframe is silent in Chromium and Firefox but not in WebKit, and it would need an answering page in `tour/`.

**Inputs and order.** It works on the unminified calculator at any step of the English chain (`source.html`, `source-748.html`, `switch.html`) and on a built language page, whose loader reads `../tour/`. Minify afterwards.
- It does not touch the line `var SRC = './tour/scope-tour.js'`, which `scripts-v2/build.mjs` rewrites for the language folders.
- Its anchor is the loader's `function load()` head, checked to sit inside the tour loader.
- Every inline script must still compile.

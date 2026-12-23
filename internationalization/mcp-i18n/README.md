# SCOPE for AI assistants in the person's language (#748): the MCP server, its view and the skill

Everything here works on copies. Nothing in a git branch, the main checkout or the v9339 worktree was changed, and nothing was
committed, pushed or deployed.

## In one paragraph

An assistant shows SCOPE in the person's language by **pointing them to the language's own page**, not by computing on it. Every
tool takes an optional `language` (a site code such as `es`; a tag such as `es-MX` or a name such as `Español` also resolves).
With a published language, the addresses of the result are on that language's page: the share link and the section links
(`/scope/es/?input=...#section-04`), the calculator view (`embed=mcp` on `/scope/es/`), the manual (`/scope/es/manual/` where it is
published, else the English manual) and the glossary, references and release-notes links. The tools still compute and read on the
English page, so every number, card, formula and text of a result is SCOPE's English reference version, and the language page opened
at the returned link shows the same plan with the same numbers (tested: 5 designs, the real Spanish build). The server learns which
languages exist from a manifest, `languages.json`, that the staging step writes after it has checked each language build; a language
that is not published answers with the English page and a note. Without a `language` argument every result is what it is today
(all 14 tools compared with the unpatched server; only an export's time-stamped file name, size and checksum differ, as between
any two runs).

## What the patch changes, file by file

`node patch-mcp-languages.mjs <mcpDir> [<integrationsDir>] [--dry-run]` (the `files/` folder must stay beside the script).

| File | Change |
|:---|:---|
| `mcp/src/languages.mjs` (new) | Reads `STATIC_DIR/languages.json` once and keeps a language only when its page `<code>/index.html` is staged with the declared `<html lang>`, the page interface, the English page's calculator version, and no load-time reset of `<html lang>`. Resolves a requested language (code, `<html lang>`/hreflang tag, name in English or in itself, primary language: `es-MX` -> `es`, `nb` -> `no`; `zh-TW` never falls back to Simplified Chinese). Builds the language's addresses, the `language` record and note of a result, the parameter's description (with the published codes) and one paragraph of the server's instructions. Also the English source of the view's own words (`VIEW_TEXT_EN`). |
| `mcp/scripts/stage_languages.mjs` (new) | Stages the languages that a source folder's `languages.json` lists: `<code>/index.html` (+ readable copy), `<code>/manual/`, `tour/scope-tour.<code>.json` and `.js`, `tour/<code>/`. Stops on any problem: `<html lang>` (declared, and not reset at load), `window.SCOPE_API`, the same calculator version as English, a self-canonical address, every relative link and script path of the page (and of its manual) that stays on the site must be a staged file, the manual keeps every anchor of the English manual's headings, both tour files. Writes `languages.json` (with each page's version and SHA-256). |
| `mcp/test/languages.test.mjs` (new) | The regression test (18 tests): manifest reading and resolution, the result decoration and its absence, staging and its 12 refusals, the hreflang checks, the sitemap; end to end on a staged site (see "How to test"). |
| `mcp/src/tools.mjs` | Every tool's input schema gains `language` (injected in `add`, one place); the handler's result is decorated with `language` only when one is asked for (or a share link given as `state`/`shareUrl` is on a language page). `sharePart`/`resultData` build the links on the language's base (link length and "too long" recomputed); `scope_about` (addresses, and `languages` when there are any), `scope_list_study_designs`, `scope_glossary`, `scope_references`, `scope_share_link`, `scope_release_notes`, `scope_manual` and `scope_show_calculator` use the language's addresses. Two descriptions gain one sentence. |
| `mcp/src/server.mjs` | The instructions gain one paragraph when the site has languages (none otherwise). |
| `mcp/src/view.html` | The view's 11 own strings come from `language.viewText` when the result carries a published language with reviewed strings (each key checked; English for any missing one); `<html lang>`/`dir` follow them; the model context says in which language the page is shown (`scope.language`). Nothing changes without a language. |
| `mcp/scripts/prepare_static.mjs` | `--languages <folder>` (or `SCOPE_LANGUAGES_DIR`, or a `languages.json` in `--repo`) runs `stageLanguages` before the site check; returns `languages`. |
| `mcp/scripts/site_refs.mjs` | `<link rel="alternate" hreflang>` addresses are collected: staged mode, each must be a staged file and the versions must be reciprocal (each page names itself, and every page it names names it back); live mode fetches them with HEAD (not 26 full 6 MB pages). Pages without hreflang (today's English page) are checked as before. |
| `mcp/README.md`, `mcp/docs/CONTRACT.md` | The languages, the parameter, the manifest, the staging, the view. |
| `integrations/skills/scope-sample-size-planning/SKILL.md` and `references/tools.md` (and their three package copies, kept identical) | A section "The person's language" and the `language` parameter. |
| `integrations/gemini-extension/GEMINI.md`, `integrations/README.md` | One rule; one sentence. |

The edits are exact anchors in `files/edits.spec` (67 applications in 17 files, plus 3 new files). The script computes every new file
in memory, refuses to write anything when an anchor is found a number of times other than expected (in either form), when a new
file exists with other content, when the skill copies would differ, or when a patched `.mjs` file or an inline script of the view
fails to parse; then it writes each file atomically (temporary file and rename, mode kept). A second run reports "no change". In
`edits.spec`, `@U0027@` stands for the six characters `'` of a JavaScript string (an editor can silently turn that escape into a
quote, which breaks the anchor; it happened while writing this patch).

Not changed, on purpose: `engine.mjs`, `state.mjs`, `catalog.mjs`, `http.mjs` (serves `/scope/es/` and redirects `/scope/es` already),
`config.mjs` (no new variable), `site_index.mjs` (lists language pages already), `deploy/deploy-gcloud.sh` (passes the environment
through: `SCOPE_LANGUAGES_DIR=<folder> bash mcp/deploy/deploy-gcloud.sh ...`).

## The questions

### 1. Which tools take a language, with what name and values?

**All 14, as `language`.** Every tool returns at least one address of the page: `shareUrl` and `sectionUrls` (get_inputs, calculate,
limited_sample, explain, share_link, export_plan, open_plan, list_study_designs), `embedUrl`/`openUrl` (show_calculator), `manualUrl`
and section links (about, manual), `glossaryUrl`, `referencesUrl`, `releaseNotesUrl` (CONTRACT section 3; `src/tools.mjs:245-246`
derives the manual and release-notes addresses from one `base`, and `src/state.mjs:48-60` builds every plan link from one base). One
rule for the assistant ("pass `language` on every call") is easier to follow than a list of tools. The name `language` is the plain
word; `lang`/`locale` suggest a tag format. Values: the site code (`es`, `zh`, `yue`, `no`: the folder, `lib/langs.mjs` of the
prototype), and, resolved by the server, an `<html lang>` or hreflang tag (`zh-Hans`, `zh-HK`, `nb`), a primary-language tag
(`es-MX` -> `es`, said in the note), or the language's name. It is a free string (1 to 40 characters), not an enum: an enum would turn
an unpublished language into a schema error instead of the English page with a note.

### 2. Tool texts in English, or from the language page?

**Recommended: English (option A).** The numbers do not depend on the page's language (measured), the language page shows SCOPE's
reviewed translation to the person, and the assistant talks to the person in their language anyway.

| Option | For | Against |
|:---|:---|:---|
| **A. Compute and read on the English page; only the addresses change** (implemented) | No change to the engine, the catalog, the budget or the cache (the language is not part of the call key: one computation serves every language). Numbers identical by construction, and verified on the language page. The assistant quotes SCOPE's reference text; the person sees the reviewed translation on the page. A translation that is not qualified never reaches the model as SCOPE's words. | The methods paragraph in the chat is English; a person who wants it in their language reads it on the page (`sectionUrls.justification`) or gets the assistant's own translation, labelled as such. |
| B. Open the language page in the engine | The tool texts are the reviewed translation, verbatim. | The engine and the tools recognize the page's outcomes by English words: the share-link toast `/value set loaded|invalid share link|.../i` (`src/engine.mjs:304`, `:311`; the Spanish page says "Conjunto de valores cargado.", `es/build/pathology-ai-sample-size-calculator.es.html:91154`), so every call with a plan would fail with `invalid_state`; also the upload toasts and review buttons (`:604`, `:606`, `:619`), the locked-dial tip (`:518`), the Limited-sample card text (`src/tools.mjs:227`, `:234`), the reopen checks (`:481`, `:491`), the test helper (`test/helpers.mjs:68`). A catalog (glossary, manual, references, designs) per language (`scripts/build_catalog.mjs:37-79` reads one page and one manual), each built with a browser at start. Option labels accepted as values (`engine.mjs:347`) would be translated. Every test per language. Astra's assessment on #748: the prototype is not ready to be the source of statistical text. |
| C. Compute on English, and on request also read selected texts (methods paragraph, card titles) from the language page | Verbatim reviewed text where it matters most (the methods paragraph for a protocol), with a built-in parity check (the two pages' numbers must agree). | A second page load per such call (a 6 MB page; here one calculation and two page reads of a plan took 13 to 20 s together, so it fits the 50 s budget, but it holds a second page of the pool of two); still needs a language-neutral "plan applied" signal (the CONTRACT's proposed `ready()` and `notices()` of interface version 2). Worth doing once a language is qualified: ticket it then. |

Evidence that the language page's `SCOPE_API` gives identical numbers: `test/languages.test.mjs` opens each returned Spanish link and the
English link of the same plan in a separate browser and compares, for 5 designs (CAP default with W 0.04, FDA-style Se/Sp, Assistive
reader study, Hybrid, multi-label): the Total as shown, the sticky Total, the raw `_publishedResult.nTotal`, the status, every result
card's `valueNumeric`, the Study design, and the plan the page shares again (`shareLink().payload`). All equal on the 93.38 prototype
Spanish build (es-MX number format), with no script error.

### 3. How does the server know which languages exist?

**Recommended: a manifest written by the staging step, verified again by the server.**

| Option | For | Against |
|:---|:---|:---|
| **Manifest `languages.json` beside `index.html`** (implemented) | Explicit: the owner lists the qualified languages, as Astra asks ("qualification must be explicit, not inferred from the existence of a built file"). Carries what a probe cannot: the name, the tag, the direction, whether a manual and a tour are published, the view's reviewed strings. Written by the same step that stages and checks the files, so it cannot list what is not staged. The server's static folder is the hosted folder (`deploy/deploy-gcloud.sh:284-285`), so it is always in step. | One more file; the language builds must provide it. |
| Probe `STATIC_DIR/<code>/index.html` | Nothing to write. | Existence is not qualification; no names, no manual or tour facts; a stray folder would be offered. |
| A list in the configuration (`SCOPE_LANGUAGES=es,fr`) | Simple. | Kept by hand beside the deployment, so it goes stale; same missing facts. |
| The page's own `SCOPE_LANGS` (the switcher's list) | One source with the page. | Absent from the 93.39 page; it is what a build declared, not what was deployed and checked. |

The server keeps a listed language only when its page is in `STATIC_DIR` with the declared `<html lang>`, `window.SCOPE_API`, the
English page's calculator version (never an older engine) and no load-time reset of `<html lang>`; otherwise it logs the reason
once and does not offer it. A language that is not published (or not resolvable) gets the English addresses, `language.available:
false` and a note naming the published languages.

### 4. A language choice in the view, or only the tool's argument?

**Recommended: follow the tool's argument; translate the view's own words; no menu of its own.** The page's switcher hides itself in
the assistant's view (`internationalization/scripts-v1/add-switcher.mjs:104`), and a menu in the view would open a page whose
addresses the assistant does not know (the view cannot read the cross-origin frame's address), so the assistant's links and the
person's page would disagree. The person asks the assistant, which calls `scope_show_calculator` with the language. The view now
writes its 11 strings in the language (from the manifest's reviewed `view` strings; English for any missing one), declares that
language, and tells the model which language the page is in. Alternative (a page change, not in this patch): let the page's own
switcher work inside the view by keeping `embed=mcp` on its target and adding the page's `lang` to the `scope:state` report; then the
view needs no menu and the model hears of the switch.

### 5. What the skill and the descriptions tell the assistant

The skill's new section "The person's language" (and `references/tools.md`, `GEMINI.md`): use the language the person writes in, or
asks for; when `scope_about` lists it, pass its code as `language` to every tool; when it is not published, the tools say so: tell the
person once and go on with the English page; a share link on a language page keeps its language; the tools' texts stay English:
report numbers as returned, quote the methods paragraph as returned and give the link to section 05 of the language page, where
SCOPE shows its own translation; a translation made in the chat is the assistant's, and it says so. The parameter's description
lists the published codes (`en (English), es (Español)`), and the server's instructions add one paragraph with the same rule when
the site has languages. `check_integrations.py` passes on the patched folder (no em dash, curly quote or British spelling; copies
identical).

### 6. Staging and checking the language folders, tours and manuals

- `prepare_static.mjs` today copies `manual/`, `tour/` and `fonts/` of `--repo`, only the files git tracks (`:58`), and nothing in
  language folders; then `checkStaged` stops on an address of the site that a page's head names and that is not staged (`:131-133`).
  Patched: `--languages <folder>` (or `SCOPE_LANGUAGES_DIR`) stages the languages `languages.json` lists, with the checks above
  (`stage_languages.mjs`), before that site check, and writes the manifest the server reads.
- `site_refs.mjs` reads only `<head>` (`:37`) and collects the canonical, the manifest and the icons (`:56-58`), not
  `rel="alternate" hreflang`. Patched: those are checked as pages of the site (staged; live with HEAD), and must be reciprocal. The
  English page of 93.39 has no hreflang, so nothing changes for it.
- `site_index.mjs` needs no change: it walks every folder under the base (`:91-103`) and lists each self-canonical, indexable page
  (`:112-118`), so `/scope/es/` and `/scope/es/manual/` are listed and the readable copies are not (tested). hreflang in the sitemap
  is not needed when the pages carry it.
- The tour files of a language go to `tour/` beside the English ones (`tour/scope-tour.<code>.json`, `.js`, `tour/<code>/`); a missing
  audio folder is a warning (the tour then runs silent).

### 7. What else the language pages break (found while testing)

1. **`<html lang>` is reset to "en" at load** by the v27 stub's `applyTranslations('en')`, which the 93.39 English source still calls
   (`pathology-ai-sample-size-calculator.html:94188`; the function sets the attribute, `:15429-15431`). A language built from a source
   that keeps the call announces itself as English to screen readers and to the tour engine. The prototype's `add-switcher.mjs:81`
   retires it; the staging and the server now refuse a page that still calls it.
2. **The legacy archive from a language folder**: the page links `../legacy/scope/` and probes `'../legacy/scope/index.html'`
   (`:15207`, `:95017`); from `/scope/es/` that is `/scope/legacy/scope/`, which does not exist, so the Spanish page never shows its
   legacy-archive link. The prototype builder rewrites `manual/`, `llms.txt`, the release notes and the tour paths (`build.mjs:87-93`)
   but not this one: it must become `../../legacy/scope/`. The staging check found it on the real Spanish build.
3. **A language manual in `<code>/manual/`** must reach the shared release notes at `'../../scope-release-notes.json'` (the English
   manual has `'../scope-release-notes.json'`, `manual/index.html:753`), and keep the English headings' ids (the server links manual
   sections by them). The prototype page links the English manual (`../manual/`); with a Spanish manual the builder should link
   `manual/`. Both are staging checks now.
4. **A language page of another calculator version is refused** (the 93.38 Spanish build against the 93.39 English page:
   "its page is calculator version 93.380, the English page 93.390: rebuild the language from this release"). Every release needs the
   language rebuilt (cheap with the prototype's translation memory) before staging.
5. **The engine and the test helper recognize outcomes by English words** (option B above); only relevant if a tool ever opens a
   language page. The new test waits for the share link by the toast's class (`value-set-toast preset-toast-success`), not its words.
6. **The skill ZIPs are stale** after the skill edit: `integrations/scope-sample-size-planning.zip` and `scope-sample-size-plugin.zip`
   (and their staged copies) are rebuilt by `development-notes/hand-off-93-36-materials/688/build_skill_zip.py`; the plugin and listing
   checks of #688 apply. `llms.txt` (repository root) should mention the language pages too: outside this patch.
7. The tool list grows by one optional parameter per tool (see the size below); the cache, the version check (English `index.html`
   only), the view's frame domain (same origin) and the HTTP server need nothing.

## Order of the scripts

1. The English release as today (#747, #749 are in 93.39).
2. Each language build from that release's English source: `add-switcher.mjs` (retires `applyTranslations('en')`), `build.mjs` (with
   the two path fixes above), `check-scripts.mjs`, `verify-build.cjs`; the tour (`tour-i18n.mjs`) and, when there is one, the
   language manual. Then write the language folder: `languages.json`, `<code>/index.html` (+ readable copy), `<code>/manual/`,
   `tour/scope-tour.<code>.json`, `.js`, `tour/<code>/`.
3. **This patch, once,** on `mcp/` and `integrations/` (it is code, independent of any language build; a second run changes nothing).
   Then rebuild the skill ZIPs.
4. `npm test` in `mcp/` (with a staged site, `SCOPE_LANG_STATIC_DIR=<site>` runs the language test on it).
5. The staging and the deployment: `SCOPE_LANGUAGES_DIR=<language folder> bash mcp/deploy/deploy-gcloud.sh --public <tree> ...`
   (`prepare_static` stages and checks the languages and writes `languages.json` into the image's static folder and the hosted site;
   `site_refs` checks the hreflang links; `site_index` lists the pages).
6. After the deployment: `site_refs.mjs --live` (fetches the hreflang pages with HEAD) and `scope_about` lists the languages.

## How to test

```bash
cd internationalization/mcp-i18n
bash tests/reset-work.sh                                    # work/ = the unpatched copies
node patch-mcp-languages.mjs work/mcp work/integrations     # applies; run it again: "no change"
python3 work/integrations/check_integrations.py
(cd work/mcp && STATIC_DIR=$PWD/static npm test)            # every suite, the new one on a synthetic language site
node tests/make-lang-site.mjs                               # English + Spanish staged by the patched prepare_static
(cd work/mcp && SCOPE_LANG_STATIC_DIR=$PWD/../lang-test/site STATIC_DIR=$PWD/static node --test test/languages.test.mjs)
node --test tests/compare-english.test.mjs                  # unpatched vs patched, no language: identical
```

`tests/run-all.sh` runs these in order (about 12 minutes). Results of the run of 2026-12-17: see "Test results".

## Test results

The final run, `bash tests/run-all.sh` on fresh copies, 2026-12-17 (`run-all.log` and the logs it names): **ALL PASSED**.

| Step | Result |
|:---|:---|
| Baseline: the unpatched server's `npm test` (93.39 static) | 57 / 57 pass, 202 s (`baseline-orig-npm-test.log`) |
| The patch (67 edits in 17 files, 3 new files) | applied; `check_integrations.py`: all checks passed |
| The patch run a second time | "no change. Every edit is already applied (67 edit applications)" |
| The patch on a changed anchor, a differing skill copy, a conflicting new file | REFUSED, nothing written (checked by file hashes); mcp only, then mcp + integrations: completes the rest |
| The patched server's `npm test` (93.39 static; the new suite on its synthetic language site) | 75 / 75 pass (the 57 + 18 new), 324 s (`run-npm-test-patched.log`) |
| Staging English + the real Spanish build with the patched `prepare_static --languages` | staged; `site_refs` 30 addresses, 0 problems; the sitemap lists `/scope/`, `/scope/es/`, `/scope/es/manual/`, `/scope/manual/` |
| Staging the unfixed prototype Spanish page | refused: `../legacy/scope/` and `../legacy/scope/index.html` resolve to `/scope/legacy/scope/`, not staged |
| Staging the 93.38 Spanish page beside the 93.39 English page | refused: calculator version 93.380 against 93.390 |
| `test/languages.test.mjs` on the real Spanish build (`SCOPE_LANG_STATIC_DIR`) | 18 / 18 pass, 118 s (`run-lang-real.log`) |
| Unpatched vs patched, no `language`, every tool (`tests/compare-english.test.mjs`) | 6 / 6 pass: on the 93.39 English site every result and the instructions identical; on the English + Spanish site every result identical except `scope_about`'s added `languages` (and its one line), instructions plus one paragraph |

The five parity checks on the real Spanish page (page title "...: Validación" against "...: Validation"), each the language page and
the English page opened at the same returned plan, every value equal:

| Design | Total shown | Raw `nTotal` | Numeric cards compared |
|:---|:---|:---|:---|
| CAP default, W 0.04 | 542 | 541.6542252419443 | 5 (per class 234, collection target 271, Total 542, patients 542, W 0.04) |
| FDA-style Se/Sp | 674 | 673.8947368421053 | 6 (adds achievable δ 0.05, power 0.904) |
| Assistive reader study | 550 | 550 | 8 (power 0.801, η 0.339, Δ Se 0.05, Δ Sp 0) |
| Hybrid workflow | 1,674 | 1674 | 5 (power 0.8) |
| Multi-label | 572 | 570.2104611856566 | 5 (W 0.05) |

Also equal on both pages in each design: the sticky Total, the status, the Study design and the plan the page shares again. The view
test showed the Spanish page in the view (`<html lang="es">`, Total 542), the view's Spanish words and its fallback, and the model
context "shown in Español (es): pass language="es"" with the page's own Spanish share link.

Size of the tool list (what a client loads into the model): 21,150 characters unpatched, 25,384 patched on a site without languages,
24,861 with English and Spanish (one optional parameter per tool, about 1,000 tokens).

## What I could not verify

- **A real host.** The view was tested in the suite's fake MCP Apps host (another origin, as before); not in Claude, ChatGPT or
  Gemini. The view's language strings are the test's own Spanish (no reviewed strings exist yet).
- **Builds on 93.39.** `internationalization/93.39/scope/` did not exist; the language tests used the 93.38 prototype builds (English
  with the switcher, Spanish), staged with the 93.39 shared files. `tests/make-lang-site.mjs` prefers the 93.39 builds when they
  appear: re-run it then. The parity of `SCOPE_API` card values on a 93.39 language page (after #749) is therefore not measured.
- **A Spanish manual.** None exists: the manual tests used a stand-in (the English manual declared `lang="es"`, its canonical and
  release-notes path moved). They prove the links, anchors and staging checks, not a translation.
- **The deployment.** Not run (forbidden here): Firebase's serving of `/scope/es/` and the live hreflang check were tested only against
  the local server. `deploy-gcloud.sh` is unchanged and passes `SCOPE_LANGUAGES_DIR` through the environment; a `--stage-only` run
  with it would confirm the staged hosting folder.
- **Right-to-left languages, CJK names in descriptions, and many languages at once**: the code handles `dir: rtl` and any code of
  2 or 3 letters, but only Spanish was exercised.

## Open questions for the owner

1. **Option C later?** Reading the reviewed methods paragraph from the language page on request (a second page load), once a
   language is qualified and `SCOPE_API` has a language-neutral `ready()`.
2. **The view's strings**: should the translation pipeline add the 11 strings (`VIEW_TEXT_EN` in `src/languages.mjs`) to each
   language's catalog and write them into `languages.json`? Without them the view's frame stays English around a translated page.
3. **The page's switcher inside the view** (keep `embed=mcp`, report `lang` in `scope:state`): a page change for a later release?
4. **Language manuals**: will each language have its manual at `/scope/<code>/manual/`? The prototype links the English one.
5. **Who writes `languages.json`**: the owner by hand (the qualification record), or the builder with a "qualified" flag the owner
   sets? The staging takes it from the language folder either way.

## Re-tested on the 93.39 builds of five languages (2026-12-18, coordinator)
**Inputs.** The language source was the local staging `internationalization/93.39/scope/` (written by `scripts-v2/make-site-tree.mjs`): English with the switcher, and Spanish, Italian, French and Japanese, each with its own manual and tour.

**Three corrections, found by staging it:**
1. **A defect of this patch** (`stage_languages.mjs`). It checked each language's links while staging that language. Every manual's language line names the manuals of the languages listed after it, so the first language's manual was refused. The link checks now run after every listed language is staged.
2. **The test helper's English tree** took `og/` from the server's `static/`, where `prepare_static` refuses a committed current card. `og/` is now left out, as a deployment stages it from `--assets`.
3. **The English manual of a site with languages** must be the one `make-site-tree.mjs` builds, with its language line and its hreflang links to every manual. Otherwise `site_refs` correctly reports hreflang links that are not reciprocal. The test helper now takes it from the staging. **A deployment with languages must do the same.**

**Results after the corrections:**
- staging: es, it, fr and ja (manual and tour each); `site_refs` checked 59 addresses with 0 problems; the sitemap lists 10 pages;
- `npm test`: 75/75;
- `test/languages.test.mjs` on the staged site: 18/18;
- `tests/compare-english.test.mjs` (no language asked: unchanged): 6/6;
- a second run of the patch: "no change".

# SCOPE for AI assistants: the contracts (page interface, MCP tools, state, UI)

This folder stages everything that lets an AI assistant (Claude, ChatGPT, Gemini, Grok, any MCP client) use the SCOPE calculator. Nothing
here is applied to the calculator until `apply_mcp_integration.py` runs in the fifth build of 93.36 (see the GitHub ticket).

## 1. The page interface: `window.SCOPE_API` (version 1, a script block of `pathology-ai-sample-size-calculator.html`)

Read-only snapshots of the page; the server makes every change the way a person does (real clicks and typing through Playwright), then
reads the page through this interface. Main thread only, a separate `<script>` block, outside `compute_n_kernel`; it changes no input,
no result and no display (EA610 locks this).

| Call | Returns |
|:---|:---|
| `info()` | `{ api: 1, scopeVersion, release, generatedAtUtc, sections: { studyDesign: 'section-01', inputs: 'section-02', intervals: 'section-03', results: 'section-04', justification: 'section-05', limitedSample: 'section-06', glossary: 'section-07', patients: 'section-08', references: 'section-09', safety: 'section-10' } }` |
| `design()` | every Study-design radio group: `{ name, title, letter, visible, value, options: [{ value, label, explainer, checked, disabled, disabledReason, glossary }] }` |
| `inputs()` | `{ fields, radios, checkboxes, composition, dials }`: the fields the current design shows (section 02 and the page-header Diagnostic unit menu): `{ id, section, name, symbol, symbolHtml, glossary, type, value, htmlDefault, edited, min, max, step, range, explainer, domain, disabled, options? }`; the section-02 radio groups as in `design()`; `composition: { rowCount, columns, rows: [{ index, cells: [field + { field }] }] }`; `dials`: the section-03 uncertainty-interval dials the design reads, and the two simulation-budget fields |
| `results()` | `{ status, statusLine, cards, callouts, tables, formulas: { active, semantic, withValues, frequency }, formulaGlossary: [slug], sticky: { total }, multiplicity, referenceModel }`; `cards` are the JSON Download's card records (value, unit, interval with method and limits; the power card adds `jointSuccess` where the probability that all the claims succeed together can be computed exactly: two-class sensitivity and specificity, the bins of a binned output, selective prediction and fixed-reader studies; it carries the displayed text, the value and its factors, and `powerBasis`, how its power is computed: the exact power of the committed whole-number rule at the committed counts (for a binned output, of each bin's test at its committed count, the lowest bin), or the design's own sizing inverted at the cohort) |
| `justification()` | `{ paragraph, references }` (the methods paragraph of section 05 and the references it cites) |
| `limitedSample()` | `{ visible, budget: { id: 'shortageBudgetInput', value, placeholder }, rows: [{ id: 'shortageAvail_i', value, card }], sliders: [{ id, label, min, max, step, value, cells: [{ label, value, notes }], readout }], cards, text }`; `card`, `readout` and `text` read as a person reads them (a space at each block boundary, a field's value in place of the field, no button labels); `label` is the slider's visible heading; each cell is a traded quantity with its value and its protocol target or level |
| `glossary(slugs?)` | glossary entries (all when no slug): `{ slug, symbol, name, aliases, text, references: [{ text, urls }] }` |
| `references()` | section 09: `[{ text (AMA), urls }]` |
| `valueSet()` | the JSON Download (inputs and outputs) |
| `shareLink(base?)` | `Promise<{ url, payload, length, tooLong }>`: the link the Share button copies, on the given public address (`?input=<payload>`) |
| `settled({ intervals = true, timeoutMs = 45000 })` | `Promise<{ settled, intervalsFinal, intervalState, elapsedMs, timedOut?, timeLimit? }>`: the calculation has finished and its results are painted; with `intervals` also the Total's Monte-Carlo planning interval (or its run stopped at the page's time limit: `intervalState: 'stopped-at-time-limit'`, `intervalsFinal: false`, `timeLimit: { seconds, draws }`; the page runs it again only when the limit, the draws or the design change or the marker is pressed), which needs Live CI on (load the page with `?liveci=1`: with Live CI off the marker stays "approximate" until the timeout). With `?input=`, the page applies the share link about 360 ms after load, so wait for the "Value set loaded." notice before `settled()` |
| `snapshot()` | `{ info, design, inputs, results, justification, limitedSample }` |

Embed bridge: with `?embed=mcp` in the address and after the parent window posts `{ type: 'scope:hello' }`, the page posts
`{ type: 'scope:state', api, scopeVersion, design, edited, budget, available, headline: { total, interval, status } }` to that parent after
each settled change. It never acts on a message and never sends without both the parameter and the hello.

How a person's change is made (the server's engine): Study-design and section-02 radios by clicking their `label.radio-option`, in the
order phase, mode, timing, continuousMethod, style, outcome, sampling, perfMetric, prognosticEndpoint, multTest (a disabled option is
refused with its `disabledReason`); fields by typing the value and leaving the field (Tab); the Diagnostic unit and other menus by
selecting the option; checkboxes by clicking; composition cells by typing; the budget (`#shortageBudgetInput`) and the Available counts
(`#shortageAvail_i`) by typing; trade-off sliders by setting the range input. After each step: `settled({ intervals: false })`; at the end
`settled({ intervals: waitForIntervals })`.

Proposed for interface version 2 (not built): `ready()`, resolving after a share link or value set is applied, with its outcome; and `notices()`, the value-set notices and recent toasts, so that the server no longer needs its own observer of toasts.

## 2. State: the share link

Every tool is stateless. The state of a plan is the page's own share payload (the `input` parameter of a share link). Tools take
`state` (a share link, or its payload alone) and return the new `state` together with `shareUrl` on the public calculator address and
`sectionUrls` (the same link opened at each section). A plan can also be opened from a JSON Download (`valueSet`). When a link would be
too long for a browser, the result says so and offers the JSON Download instead.

## 3. The MCP tools (server: `server/`, final place `mcp/`)

All tools: `annotations: { title, readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true }`; names 64
characters or fewer; every result has a text summary (`content`) and the data (`structuredContent`).

**Endpoints.** One server answers at `<base>mcp` (Claude and every other client) and at `<base>mcp/chatgpt`, under the base path of the calculator (`/scope/mcp` and `/scope/mcp/chatgpt` for `https://example.com/scope/`; `/mcp` when the calculator is at the site root), so one address names the page and the server. They differ only in the view resource's
`_meta.ui.domain`: at `<base>mcp` the first 32 hex characters of SHA-256 of the exact server URL followed by `.claudemcpcontent.com`
(https://claude.com/docs/connectors/building/mcp-apps/getting-started.md); at `<base>mcp/chatgpt` an origin, also as
`_meta["openai/widgetDomain"]` (https://developers.openai.com/plugins/reference.md).

**Time limit and long intervals.** A call returns within `CALL_TIMEOUT_MS` (50 s; Firebase Hosting ends a request to Cloud Run at 60 s). A
call whose Monte-Carlo interval is not final by then returns `intervalsFinal: false`, `pending` and `retryAfterSeconds`; its page keeps
computing in the background (up to `BACKGROUND_CAP_MS`, at most `BACKGROUND_MAX_JOBS` such pages), and an identical call attaches to it or
is answered from the in-memory cache (`RESULT_CACHE_TTL_MS`, 10 minutes; result field `reuse`). A retry that arrives before the job ends
gets a non-error `in_progress` result. Extra optional parameters: `acceptReview` and `waitForIntervals` (`scope_open_plan`),
`waitForIntervals` (`scope_export_plan`), `limit` (`scope_glossary`, `scope_references`). The page locks its Monte-Carlo dials
(`cicfg_mcIterations`, `cicfg_mcTimeoutSec`) while it computes an interval, so a call that sets a dial is configured with Live CI off and
switches it on after its changes (the page computes one interval, the final design's, with the dials' values); a dial still locked by a
computation is waited for within the call budget and otherwise returns the retryable error `busy` (`details.reason`
`locked-while-computing`, `retryAfterSeconds`), never `disabled_field`, which means the design itself disables the dial.

**A run stopped at the page's time limit.** When the page's Monte-Carlo run of the Total reaches its time limit (`cicfg_mcTimeoutSec`, 180 s
by default) before its draws finish, `settled()` reports `intervalState: 'stopped-at-time-limit'` at once. The server then starts no
background job: the call returns with `intervalsFinal: false`, `intervalState: 'stopped-at-time-limit'`, `intervalTimeLimit: { seconds,
draws }` and a note to call again with a larger `cicfg_mcTimeoutSec` (at most 3,600 s) or fewer `cicfg_mcIterations`; such a result is
not cached. A background job that meets the stop ends at once as well.

**Languages (#748).** Every tool also takes `language`, the language of the SCOPE page that the result's addresses open: a site code
(`es`), a language tag (`es-MX`, `zh-Hans`) or a language name (`Spanish`, `Español`). The languages are those that the staged
`languages.json` lists and whose pages are staged (`<base><code>/`, with the declared `<html lang>` and the English page's calculator
version); `scope_about` lists them (`languages`, only when there are languages other than English). With a published language the
result's `shareUrl`, `sectionUrls`, `url`, the view's `embedUrl` and `openUrl`, the manual, glossary, references and release-notes
addresses are on that language's page (`<base><code>/`, its manual at `<base><code>/manual/` where published, else the English manual),
and the result carries `language` (`requested`, `code`, `name`, `htmlLang`, `dir`, `available`, `matchedBy`, `url`, `manualUrl`,
`manualLanguage`, `textLanguage: 'en'`, `note`; `scope_show_calculator` adds `viewText`, the view's reviewed strings) with the note
appended to the text. Without `language`, a share link given as `state` (or `shareUrl`) on a language page keeps that language. A
language that is not published answers with the English addresses and `available: false`. The language never changes what the tools
compute or read: every tool works on the English page, so numbers, cards, formulas, the methods paragraph and the catalog texts are
the English reference version, and the same plan opened on the language page shows the same numbers. Without a language every
result is exactly as before.

| Tool | Parameters | Returns |
|:---|:---|:---|
| `scope_about` | none | version, release, what the server can do, the calculator, manual and release-notes addresses, the workflow in brief |
| `scope_list_study_designs` | `state?` | the Study-design groups and options with explainers, the current choice, and a short note per group on how to choose |
| `scope_get_inputs` | `design?` (`{ groupName: value }`), `state?`, `withGlossary?` | the inputs the design shows (fields, radios, checkboxes, composition table, interval dials) with ids, symbols, values (the design's defaults unless edited), ranges, explainers and glossary text; `state`, `shareUrl` |
| `scope_calculate` | `state?`, `design?`, `inputs?` (`{ id: value }`), `composition?` (`[{ index, values: { field: value } }]`), `dials?`, `waitForIntervals?` (default true), `include?` | Results (status, cards with intervals, call-outs, formulas), the justification paragraph, and on request the inputs and the Limited-sample section; `state`, `shareUrl`, `sectionUrls`, `intervalsFinal` |
| `scope_limited_sample` | `state`, `budget?`, `available?` (`[n]` by row or `{ id: n }`), `sliders?` (`{ id: value }`) | section 06: the bottom line, each row's card, each slider with its readout; `state`, `shareUrl` |
| `scope_explain` | `state?`, `terms?` | the three formulas, the glossary entries for the formulas' symbols and for the shown inputs (or for `terms`), the references the justification cites, each in AMA format with its links |
| `scope_glossary` | `query` | glossary entries matching a term, symbol or slug |
| `scope_references` | `query?` | section-09 references (AMA) with links |
| `scope_share_link` | `state?`, `design?`, `inputs?`, `section?` | the share link (and the link opened at a section) |
| `scope_export_plan` | `state?`, `design?`, `inputs?` | the JSON Download (inputs and outputs) as an embedded `application/json` resource, with its suggested file name |
| `scope_open_plan` | `shareUrl?` or `valueSet?` | the plan's design, every input it sets (default or not), its results and justification, and whether it opened exactly |
| `scope_release_notes` | `count?` (default 3), `version?`, `kind?` (NEW, FIX, IMPROVED) | release-notes entries |
| `scope_manual` | `query?`, `section?` | manual sections matching the query (text and link) |
| `scope_show_calculator` | `state?`, `section?` (studyDesign, inputs, results, justification, limitedSample, glossary, references) | the live calculator at that section in the chat (MCP App view `ui://scope/calculator.html`); the link as text where the host has no UI |

## 4. The view: `ui://scope/calculator.html` (MCP Apps, `text/html;profile=mcp-app`)

Self-contained HTML (no external scripts). It speaks the MCP Apps bridge (JSON-RPC over postMessage: `ui/initialize`,
`ui/notifications/initialized`, `ui/notifications/tool-result`, `ui/request-display-mode`, `ui/notifications/size-changed`,
`ui/update-model-context`), embeds the calculator from `structuredContent.embedUrl` (the public address with `?input=…&embed=mcp#section-0x`)
in an iframe, sends the calculator `scope:hello`, and forwards each `scope:state` message to the model with `ui/update-model-context`
(when the host offers it). Resource `_meta.ui`: `csp: { frameDomains: [PUBLIC_ORIGIN] }`, `domain` (by endpoint, section 3),
`prefersBorder: true`, on the resources/read content item and on the resources/list entry. When no `scope:state` arrives within about
8 seconds of the frame's load (a host that does not allow the embedded site), the view hides the frame and shows a button that opens
`structuredContent.openUrl` through `ui/open-link`, and the share link as text. With `structuredContent.language` (#748) the view
writes its own words from `language.viewText` (each key checked; English for a missing one), declares `language.htmlLang`, and tells
the model in which language the page is shown (`scope.language` in the structured context). The calculator is served with no `X-Frame-Options` and
no restrictive `frame-ancestors`. The calculator is
served from the same registrable domain as the MCP server (`https://example.com/scope/` and `https://example.com/scope/mcp`).

## 5. Configuration and addresses

`PUBLIC_BASE_URL` (the public calculator, e.g. `https://example.com/scope/`), the MCP endpoint `https://example.com/scope/mcp` (Streamable
HTTP, no sign-in; `/scope/mcp/chatgpt` for ChatGPT), `/healthz` (also `/scope/healthz`), `/llms.txt`, `/.well-known/openai-apps-challenge` (`OPENAI_APPS_CHALLENGE`);
locally the server can also serve the calculator itself (`SERVE_STATIC=1`). Environment: `PUBLIC_BASE_URL`, `PORT`, `POOL_SIZE`,
`CALL_TIMEOUT_MS`, `BACKGROUND_CAP_MS`, `BACKGROUND_MAX_JOBS`, `RESULT_CACHE_TTL_MS`, `STATIC_DIR`, `CATALOG_DIR`, `SERVE_STATIC`,
`CLAUDE_MCP_URL`, `OPENAI_WIDGET_DOMAIN`, `OPENAI_APPS_CHALLENGE`, `LOG_LEVEL`. The languages come from `STATIC_DIR/languages.json`
(#748; written by `scripts/prepare_static.mjs`). Tool arguments are never logged. The catalog
(`catalog/`, glossary, references, release notes, manual sections, design groups) is built from the calculator files and never committed.

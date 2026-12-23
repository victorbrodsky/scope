# SCOPE MCP tools: parameters and results

Every tool is read-only and stateless. Each result has a short text summary and the data (`structuredContent`). The plan's state
is the calculator's share payload: pass the `state` of the last result to the next call.

## Common parameters

| Parameter | Meaning |
|:---|:---|
| `state` | A share link, or its `input` payload alone. Omit it to start from SCOPE's default page. |
| `design` | Study-design choices as `{ groupName: value }`, for example `{ "phase": "validation", "mode": "autonomous", "style": "fda" }`. Group names and values come from `scope_list_study_designs`. Groups you leave out keep their current value. |
| `inputs` | Field values as `{ id: value }`, for example `{ "Se": 0.92, "Sp": 0.90, "delta": 0.05 }`. Ids come from `scope_get_inputs`. A section-02 radio group is set by its `name` and option `value`, a checkbox by its `id` and `true` or `false`, a dial by its `id`. A field the design does not show is refused: check the design first. |
| `composition` | Rows of the composition table: `[{ "index": 0, "values": { "compTitle": "Benign", "compPrev": 0.7 } }]`, indexed from 0. Field names come from the `cells` of each row in `scope_get_inputs`. The number of rows follows a count field of the design (for example `N`, the number of classes): set that field in `inputs` in the same call. |
| `dials` | Section-03 uncertainty-interval dials as `{ id: value }`. Leave them alone unless the person asks. |
| `section` | One of `studyDesign`, `inputs`, `results`, `justification`, `limitedSample`, `glossary`, `references`. |
| `language` | Every tool takes it: the language of the SCOPE page that the result's links and the calculator view open, as a code that `scope_about` lists under `languages` (for example `es`). Default English. A language that SCOPE does not publish opens the English page, and the result's `language` says so (`available: false`, with a `note`). It never changes a number, and the tools' texts stay in English. |

The server applies the choices in this order: phase, mode, timing, continuousMethod, style, outcome, sampling, perfMetric,
prognosticEndpoint, multTest, then the fields, the composition table and the dials. A disabled option is refused with its reason.

## Tools

### `scope_about`
Parameters: `language?`. Returns the SCOPE version and release, what the server can do, the addresses of the calculator, the manual
and the release notes (in that language when it is published), the workflow in brief, and, when the calculator is published in other
languages, `languages` (each with its `code`, `name`, `url` and `manualUrl`).

### `scope_list_study_designs`
Parameters: `state?`. Returns each Study-design group: `name`, `title`, `letter`, `visible`, the current `value`, and `options`
(`value`, `label`, `explainer`, `checked`, `disabled`, `disabledReason`, `glossary`), with a short note per group on how to choose.

### `scope_get_inputs`
Parameters: `design?`, `state?`, `withGlossary?`. Returns the inputs the design shows:

- `fields`: `id`, `name`, `symbol`, `value` (the design's default unless edited), `edited`, `min`, `max`, `step`, `range` (as the
  page prints it), `explainer`, `domain`, `disabled`, `options` for menus, `glossary` (slug, and the entry when `withGlossary`);
- `radios` and `checkboxes` of section 02;
- `composition`: `rowCount`, `columns`, and `rows` with their `cells` (each cell has its `field` name);
- `dials`: the section-03 dials the design reads, plus the two simulation-budget fields (draws and time limit);
- `state`, `shareUrl`.

### `scope_calculate`
Parameters: `state?`, `design?`, `inputs?`, `composition?`, `dials?`, `waitForIntervals?` (default true), `include?` (add
`inputs` or `limitedSample` to the reply). Returns:

- `results`: `status` (with `code`: ok, invalid, incomplete, unattainable, unavailable or unsupported, and its `reasons`),
  `statusLine`, `cards`, `callouts`, `tables`, `formulas` (`active`, `semantic`, `withValues`, `frequency`), `formulaGlossary`,
  `sticky`, `multiplicity`, `referenceModel`;
- `justification`: `paragraph` and its `references`;
- `state`, `shareUrl`, `sectionUrls` (the same plan opened at each section), `intervalsFinal`.

Each card is the JSON Download's record: `title`, `value`, `valueNumeric`, `unit`, and `confidenceInterval` with `level`,
`intervalType` (`uncertainty` for a planning interval, `confidence` for a confidence interval) and `primary` (`method`:
`closed-form`, `fast-estimate`, `Monte-Carlo`; `lower`, `upper`, `lowerText`, `upperText`; an unbounded upper limit is
`{ "kind": "unbounded" }`; a `note` such as the count of unattainable draws).

Each call has a time budget (about 50 seconds by default; `scope_about` states it). When the Monte-Carlo planning interval is not final within it, the result says so in
`pending` (a message and `retryAfterSeconds`) and the server finishes the simulation in the background. Call the same tool again with
exactly the same arguments after that wait: the reply then carries the finished result (`reuse` says it was finished in the
background). Changing any argument starts a new calculation.

### `scope_limited_sample`
Parameters: `state` (required), `budget?` (a total count), `available?` (`[n, n, ...]` by row, or `{ "shortageAvail_0": n }`),
`sliders?` (`{ id: value }`). Returns the section's bottom line and text, each row (`id`, `value`, `card`), each slider (`id`,
`label`, `min`, `max`, `step`, `value`, `readout`), the budget field, `state` and `shareUrl`.

### `scope_explain`
Parameters: `state?`, `terms?` (glossary slugs or words). Returns the three formulas, the glossary entries of the formulas' symbols
and of the shown inputs (or of `terms`), and the references the justification cites, each in AMA format with its links.

### `scope_glossary`
Parameters: `query` (a term, symbol or slug). Returns matching entries: `slug`, `symbol`, `name`, `aliases`, `text`, `references`.

### `scope_references`
Parameters: `query?`. Returns section-09 references: `text` (AMA) and `urls`.

### `scope_share_link`
Parameters: `state?`, `design?`, `inputs?`, `section?`. Returns the share link (`url`, its `length`, and `tooLong` when a browser
may not open it) and the link opened at the section.

### `scope_export_plan`
Parameters: `state?`, `design?`, `inputs?`. Returns the JSON Download as an embedded `application/json` resource with its suggested
file name. The file records every input, every output card with its interval and method, the version and a SHA-256 checksum.

### `scope_open_plan`
Parameters: `shareUrl?` or `valueSet?` (the JSON object or its text). Returns the plan's design, every input it sets (default or
not), its results and justification, whether it opened exactly, and a `state` to continue from.

### `scope_release_notes`
Parameters: `count?` (default 3), `version?`, `kind?` (NEW, FIX or IMPROVED). Returns release-notes entries, newest first.

### `scope_manual`
Parameters: `query?`, `section?`. Returns matching manual sections with their text and links.

### `scope_show_calculator`
Parameters: `state?`, `section?`, `language?`. Shows the live calculator, opened on the plan at that section, in the chat where the
host shows interactive views (MCP Apps), on the page in that language when it is published. Elsewhere it returns the link as text.
In the view the person can change the page themselves. Where
the host passes the view's updates to you, they name the design, the edited inputs, the budget and the headline; your `state` is
then out of date, so rebuild it with `scope_calculate` from those values, or ask the person for the page's share link.

## Errors

A tool error says what was wrong (for example an unknown field id, a value outside its range, or a disabled option with its
reason). Fix the call and try again once. If it fails again, tell the person what failed and do not guess the result.

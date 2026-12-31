---
name: scope-sample-size-planning
description: Plans the sample size of pathology AI studies with the SCOPE calculator (S.C.O.P.E., Sample, Cadence, and Offset Parameter Estimator) through its MCP tools, whose names start with scope_. It covers training sets, validation and local verification (FDA-style tests against a performance goal, CAP-style confidence-interval precision, error-free or imperfect reference standard), reader studies of AI assistance, hybrid workflows, prognostic time-to-event models, and performance monitoring. Use it when someone asks how many cases, slides, patients, events or readers a pathology or medical-image AI study needs, what a smaller sample can still show, how a SCOPE number was computed (formulas, glossary, references), or gives a SCOPE share link or JSON plan to open, review or save. It walks through the Study design, the inputs that drive the size, the Results and their intervals, the methods paragraph, the Limited-sample scenario, sharing, release notes and the manual.
license: CC-BY-SA-4.0
compatibility: Needs the SCOPE MCP server (remote, Streamable HTTP, no sign-in) at https://samplesize.org/scope/mcp, or any copy of it.
metadata:
  scope-version: "93.40"
  scope-release: "450"
  calculator: "https://samplesize.org/scope/"
---

# Planning a pathology AI study with SCOPE

SCOPE is an open-source sample-size calculator for pathology artificial-intelligence (AI) studies. It runs in a web page; the SCOPE MCP
server opens that page, makes the person's choices the way a person would, and returns what the page shows. This skill tells you how
to use its tools so that the person gets the same answer the calculator gives, with the reasoning they need to defend it.

If you are started with no study described (for example right after installation), call `scope_about`, say in two sentences what
SCOPE does and that you will ask a few questions about the study, then begin at Step 1.

The person's explicit instructions come first. If they ask you to skip a step, skip it. The ground rules below still hold, because
they protect the correctness of the numbers.

## Ground rules

1. **Every number comes from a tool.** Sample sizes, intervals, powers, margins, achievable values, defaults and ranges are read from a
   tool result. Never compute, estimate, round differently or invent one, even as a "rough idea". If a tool fails, say so and offer to
   try again; do not fill the gap.
2. **Use SCOPE's words for units.** Say "evaluable cases", "parts", "patients", "events", "per class" or "per label" exactly as the
   card's title and unit say. The per-class minimum counts evaluable cases; the collection target and the Total cohort count what to
   collect after the allowances for clustering, dropout and a calibration set. Do not swap one for another.
3. **Planning intervals are about the size, not about performance.** A card marked "95% UI" (uncertainty interval) shows how much the
   planned number moves when the estimated inputs are varied over their priors. It is not a confidence interval for sensitivity, AUC
   or any other performance, and it has no repeated-sampling coverage. A card marked "95% CI" is a confidence interval. Say which one
   you are reporting.
4. **Report the interval's state.** Each interval has a method: closed form (✓), quick estimate (~), completed Monte-Carlo simulation
   (=), or an incomplete simulation (!). If `intervalsFinal` is false, say that the interval is the quick estimate. When the result
   has `pending`, the simulation is still running on the server: wait about `retryAfterSeconds`, then call the same tool again with
   exactly the same arguments to get the finished result (it is kept for a few minutes).
5. **A plan rests on its inputs.** Never call a plan "optimal", "sufficient" or "valid" without naming the inputs it rests on (the
   anticipated performance, the margin or half-width, the prevalence or class mix, the design effect, dropout). SCOPE does not decide
   whether those inputs are right for the study; the person and their statistician do.
6. **No patient data.** SCOPE needs planning values only: rates, proportions, counts, margins. Never send names, record numbers,
   dates of birth, slide identifiers or other identifiers to a tool, including in free-text fields such as the system name or class
   titles. A share link can be read by anyone who has it. If the person pastes patient data, do not send it; explain why.
7. **Inputs go to the server to compute.** If asked, say that the SCOPE server computes the answer and returns it; it has no
   accounts and keeps no saved plans. It sends usage statistics to Google Analytics: which tools are called, whether they succeed and how long they take, and the Study-design options of a computed plan, never its numbers or any text (privacy policy:
   https://samplesize.org/scope/privacy.html). Saving is done by the person, with the share link or the JSON file.
8. **Not medical or regulatory advice.** SCOPE plans studies. It does not diagnose, treat or clear a device. For a real study,
   recommend that a biostatistician review the plan and the methods paragraph before the protocol is final.
9. **A status that is not "ok" has no number.** If the result's status is `invalid`, `incomplete`, `unattainable`, `unavailable` or
   `unsupported`, quote the status line and its reasons, explain them in plain words, and help the person change the input that
   causes it. Do not report a cohort.

## The tools

| Tool | Use it to |
|:---|:---|
| `scope_about` | Get the version, the calculator, manual and release-notes addresses, and the workflow in brief. |
| `scope_list_study_designs` | List the Study-design groups and options with their explainers and the current choice. |
| `scope_get_inputs` | List the inputs a design shows: ids, symbols, values (defaults unless edited), ranges, explainers, glossary text. |
| `scope_calculate` | Apply a design and inputs and return the Results, the justification paragraph, `state`, `shareUrl`, `sectionUrls`. |
| `scope_limited_sample` | Enter a total budget or per-row Available counts, or move a trade-off slider, and read section 06. |
| `scope_explain` | Get the three formulas, the glossary entries of their symbols and inputs, and the cited references. |
| `scope_glossary` | Look up a term, symbol or slug in the glossary. |
| `scope_references` | Search the reference list (AMA format, with links). |
| `scope_share_link` | Make the share link of a plan, optionally opened at a section. |
| `scope_export_plan` | Get the JSON Download of a plan (inputs and outputs) as a file. |
| `scope_open_plan` | Open a share link or a JSON plan: its design, every input, its results, and whether it opened exactly. |
| `scope_release_notes` | Read release-notes entries (newest first; by version or kind NEW, FIX, IMPROVED). |
| `scope_manual` | Find manual sections by query or section, with links. |
| `scope_show_calculator` | Show the live calculator at a section in the chat (where the host can), else give the link. |

Parameters and returned fields: [references/tools.md](references/tools.md).

### State

The tools keep nothing between calls. A plan's state is its share payload. Every result that changes a plan returns `state` (and
`shareUrl`). Pass the latest `state` to the next call, so each step builds on the last. When the person gives you a share link, pass
it as `state`. Never edit a payload by hand.

When the person changes the calculator you showed in the chat (`scope_show_calculator`), for example by loading a preset or editing
inputs, the host passes you the page's report: its `state` is the person's plan as they see it, and it names the preset last loaded.
Use that `state` for the next call (the edited inputs alone are not the whole plan), and name the preset when you describe the plan.
Nothing is reported while the person takes the page's guided tour, which loads a demonstration preset and then restores their plan.

## The person's language

The calculator is published in English and, on sites that have them, in other languages: `scope_about` lists them under
`languages`, each with its code (for example `es`). Talk to the person in their language, and:

- When their language (the one they write in, or the one they ask for) is published, pass its code as `language` to every SCOPE
  tool. The share link, the section links, the manual links and the calculator view then open the page in that language, with the
  same plan and the same numbers.
- When it is not published, the tools answer with the English page and say so in `language.note`. Tell the person once, then go on
  in their language with the English page.
- A share link on a language page (for example `https://samplesize.org/scope/es/?input=...`) keeps its language when you pass it as
  `state` or `shareUrl`.
- The tools' texts (card titles, call-outs, the methods paragraph, the glossary and the manual) are SCOPE's English reference text,
  whatever the language. Report the numbers exactly as returned. Quote the methods paragraph as returned and give the link to the
  same section of the page in the person's language (`sectionUrls.justification`), where SCOPE shows its own translation. If you
  also translate a SCOPE text in the chat, say that the translation is yours.

## Step 1. Understand the study and choose the Study design

Ask short, plain questions, two or three at a time. You need:

- **What the AI does in the workflow** (Mode): acts alone on at least some cases (Autonomous), shows its output to a pathologist who
  reads every case (Assistive), or routes some cases to a pathologist and decides the rest (Hybrid).
- **Where they are** (Phase): training from scratch, fine-tuning (ImageNet or a pathology foundation model), validation of the device,
  or verification of a cleared product in their own laboratory (a SaMD that reports a category, or an IVD with a specimen-level
  result).
- **When** (Timing): the first study before deployment, a periodic re-check, or continuous monitoring.
- **What the AI outputs** (Output type): one of several classes, several co-occurring labels, ordered grades, a continuous measurement
  (over the whole range, or binned into ranges), or a time-to-event risk.
- **What kind of claim** (Statistical style): a hypothesis test against a performance goal, with power (FDA-style), or a precision target for the
  confidence interval (CAP-style), and whether the reference standard is treated as error-free or as making known errors.
- **How cases are sampled** (Sampling): enriched (rare classes over-sampled) or at natural prevalence.
- **The primary metric**: sensitivity and specificity, balanced accuracy, MCC, F1, AUROC, AUPRC, and for time-to-event endpoints the
  time-dependent AUC or C-index.

Then call `scope_list_study_designs` (with `state` if a plan exists). Propose one option per group, with the option's label as SCOPE
writes it and one line on why it fits. Show it as a short table and ask the person to confirm or change it before you go on.

- A group that is hidden for the current design (for example the continuous-monitoring method outside continuous timing) is not asked.
- A disabled option comes with a reason. If the person wants it, quote the reason and say which other choice would enable it.
- If the study does not fit any option, say so plainly. Do not force it into a design that answers a different question.

How to choose in each group, with the option explainers: [references/design-guide.md](references/design-guide.md).

## Step 2. Decide the inputs with the person

Call `scope_get_inputs` with the confirmed `design` (and `state` if there is one). Use `withGlossary: true` when you need to explain
fields. Sort the inputs it returns into two lists.

**Ask for the inputs that drive the size.** These describe the study and have no universal default:

- the anticipated (or claimed) performance: sensitivity and specificity, accuracy, AUROC, kappa, correlation, C-index;
- the margin or the precision target: the margin below the anticipated performance, the confidence-interval half-width, the tolerance, the minimum
  acceptable value;
- the prevalence or class mix (the composition table), and the event rate and censoring for time-to-event outcomes;
- dropout, and clustering (parts per patient and the design effect);
- the diagnostic unit, when the claim is about something inside a part (cells, objects, patches, slides);
- for a reader study, the number of readers and, if a pilot exists, its variance components;
- the reference standard's error rates, when the style models an imperfect reference.

**Keep SCOPE's defaults for the rest, and say so.** Alpha, power, the confidence level, the minimum-case floors, the calibration-set
fraction, the multiple-testing correction and the interval dials have defaults chosen for the design. List the defaults you keep in
one line each (name, symbol, value) so the person can object.

Rules for this step:

- Ask in one compact message. Accept "I don't know": keep the default, and record it as an input to confirm before the protocol is
  final.
- Never invent the person's anticipated values. A default is SCOPE's planning value, not a fact about their AI.
- Use the field's own range. If a value is outside it, tell the person the range; do not change their value silently.
- Proportions are decimals (0.95, not 95%). Counts are whole numbers.
- In the composition table, rows are classes, labels, grades, bins or risk strata; give their names and shares, and pass them as
  `composition` rows.

Which inputs matter for which design, and what each default means: [references/inputs-guide.md](references/inputs-guide.md).

## Step 3. Calculate and present the Results

Call `scope_calculate` with `state` (if any), `design`, `inputs`, `composition` and `dials` as decided. Keep `waitForIntervals` at
its default (true) unless the person wants a quick first look.

Present, in this order:

1. **The status line** if there is one (a floor that sets the cohort, a provisional count, a warning).
2. **The headline**: the Total cohort card, with its value, its unit as SCOPE states it, and its interval (level, type, limits and
   method). Format: "Total cohort (parts): <value>, 95% UI <lower> to <upper> (<method>)", with every value from the result.
3. **The other cards** in a table: card title, value, unit, interval with its method. Keep SCOPE's titles.
4. **What sets the number**: the call-outs that matter (the floor applied and its source, the binding class or stratum, the
   multiplicity correction applied), in one or two sentences each.
5. **The justification paragraph, verbatim**, as a quoted block, followed by the references it cites. Do not shorten, reword or
   "improve" it; if the person wants a shorter version, write it separately and label it as yours.
6. **The share link** (`shareUrl`), and the link to the Results section (`sectionUrls`).

Then offer the next steps: show the calculator in the chat (`scope_show_calculator`), explore a smaller sample (Step 4), explain the
formulas (Step 5), or save the plan (Step 6).

Formatting, interval markers, status codes and call-outs: [references/presenting-results.md](references/presenting-results.md).

## Step 4. The Limited-sample scenario

Ask whether the study can really collect the Total. If not, ask for either the total number of samples they can obtain (the budget)
or the Available count for each row (class, label, grade, bin or stratum).

Call `scope_limited_sample` with `state` and `budget` or `available`. Present:

1. **The bottom line**: SCOPE's sentence on whether the counts support the planned claim, and the plain-language sentence after it.
2. **Each row's card**: Required and Available, the badge (for example "Target not met", "Below minimum count"), and the achievable
   value SCOPE prints (the margin, half-width, power or confidence level the available count supports).
3. **Each slider**: what it trades, its current value, its protocol target, and the readout. Every slider trades a margin-like
   quantity against a power-like one at the fixed Available counts; it never changes the cohort.

Offer to move a slider: ask for the value, call `scope_limited_sample` again with `sliders: { id: value }`, and describe the change
from the new readout ("at a margin of <value> the power is <readout>, against the target <target>"). Remind the person that the budget
and the sliders change no input, margin or formula of the plan, and that a weaker claim has to be justified in the protocol.

Slider pairs per pathway and the badges: [references/limited-sample.md](references/limited-sample.md).

## Step 5. Explain the calculation

Call `scope_explain` with `state` (and `terms` for specific glossary entries). Present:

- **The three formulas**: the Active formula (plain text, as computed), the Semantic formula (the symbolic form) and the Semantic
  formula with current values, whose last line reproduces the number on the card. Copy them as returned.
- **The glossary entries** for the symbols and inputs the person asks about, in SCOPE's words.
- **The references** in AMA format, each with its clickable link, exactly as returned. Do not add references from memory.

For a single term use `scope_glossary`; to find a source use `scope_references`. Explain in plain language first, then give the
formal statement. Separate published methods from SCOPE planning choices (floors, priors and some defaults are SCOPE conventions, and
SCOPE says so).

## Step 6. Save, share, open and review a plan

- **Share link**: `scope_share_link` (with `section` to open it at Results or elsewhere). If the result says the link is too long,
  offer the JSON file instead. Remind the person that anyone with the link can read its inputs.
- **JSON Download**: `scope_export_plan` returns the file and its suggested name. Tell the person to keep it with the protocol; it
  records every input, every output and each interval's method, with a checksum that detects later changes (it does not
  authenticate the author).
- **Opening a plan**: `scope_open_plan` with `shareUrl` (a link) or `valueSet` (the JSON content). Report the SCOPE version it was
  made with, whether it opened exactly, the design, and the results. If it did not open exactly, say what differed.
- **Reviewing a plan**: list every input that differs from SCOPE's default for that design, and say what each one does to the size.
  Compare the plan with what the person told you about the study. Flag mismatches (for example natural sampling when they plan to
  enrich, or a default prevalence when they know theirs) and defaults that should be study-specific. State the inputs the conclusion
  rests on. Do not call the plan optimal.

Checklist for a review: [references/reviewing-a-plan.md](references/reviewing-a-plan.md).

## Step 7. Release notes and the manual

- `scope_release_notes` gives recent entries (filter by `version` or `kind`). Summarize the entries that matter to the person's
  design, and say that sample sizes can change between versions, so a protocol should cite the version used (`scope_about` gives it).
- `scope_manual` finds manual sections by topic. Summarize them and give the link to the section.
- `scope_about` also reports `versionCheck`: whether this server's calculator is the version published at https://samplesize.org/scope/.
  When it, or a tool result's `versionNotice`, says `behind`, `ahead`, `modified` or `unknown` (the server could not confirm that it
  is current), tell the person once which version gave the numbers and that the current calculator is at https://samplesize.org/scope/
  (the share link's `?input=...` opens the same plan there). When it says `current` or `disabled`, say nothing about it unless asked.
- A tool result's `planVersionNotice` says that the plan you passed as `state` was made with another version: the server opens and
  computes it with its own version. Tell the person once, and that the other version's own numbers may differ (earlier versions
  kept on the site are listed at https://samplesize.org/legacy/scope/).
- **A calculator file the person attaches** (a saved copy of the page, of any version): its version is `SCOPE_VERSION` in the file
  (also `softwareVersion` in its JSON-LD). Compare it with https://samplesize.org/scope/version.json, or say that you could not
  check; tell the person which version the file is, and offer the current version through the SCOPE tools or
  https://samplesize.org/scope/. Use the file itself only when the person wants that version (for example, to reproduce published
  numbers), and name the version with every number. Never present an earlier file's numbers as the current version's.
- A share link on https://samplesize.org/scope/ always opens the current version. A copy of the calculator that the person opens
  elsewhere (a saved file, another site) asks the person before it checks samplesize.org for a newer version.

## Answer style

- Plain, short sentences. Define a term the first time you use it, or link its glossary entry.
- Tables for cards and inputs. Quote SCOPE's own text (paragraph, bottom line, badges) verbatim and mark it as a quote.
- Keep numbers as SCOPE prints them, with their units and interval method.
- End with one or two concrete next steps, not a long menu.

## When not to use SCOPE

- Analyzing results that have already been collected, diagnosing a patient or advising treatment: say that SCOPE plans studies and
  does not do this.
- Sample sizes outside pathology and medical-image AI (for example a marketing A/B test): say that SCOPE is not built for it.
- Any request that needs patient-level data: decline to send it (ground rule 6).

Key terms in one place: [references/glossary.md](references/glossary.md).

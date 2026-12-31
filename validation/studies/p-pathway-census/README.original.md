# Pathway census of SCOPE 93.36 (Study design, section 01)

A census of every reachable combination of the Study design radio buttons of SCOPE 93.36 (runtime `SCOPE_VERSION` "93.370", tag `v93.370`), at the page's default inputs for that combination. It answers three questions for the manuscript:

1. how many formula pathways the Study design section offers;
2. which calculation engine (row of the engine table of the supplement) each pathway uses;
3. whether every pathway returns a count, or a stated reason, at its default inputs, identically on the minified and the readable build, on a fresh page, and after a saved plan is reopened.

Nothing here edits the calculator. The scripts only load the two builds (`index.html`, minified, and `pathology-ai-sample-size-calculator.html`, readable) in headless Chromium with `?liveci=0`. The run read the frozen pair of `freeze/calculator-93.37/` after `freeze/verify_freeze.sh` had confirmed that the files at the repository root are the frozen ones; `raw/builds-read.json` holds the SHA-256 of both files, and `summary.md` quotes it. `protocol.md` was written before the walk and states the checks and their criteria; `summary.md` holds the results.

## Files

| File | Content |
|---|---|
| `protocol.md` | aims, units, methods, measures and pass criteria, written before the run |
| `summary.md` | the results, the manuscript paragraph, the manuscript-ready tables and the properties of the defaults |
| `pathway-census.csv` | one row per pathway: the ten radio values, status, Total (raw and as the card shows it), labels, engine, primary reference, identifiers, the first 200 characters of the Active formula and of the methods paragraph |
| `pathway-counts.csv` | counts by mode x phase group x timing x output, by engine and by each radio (primary pathways and the full product) |
| `study-design-radios.csv` | the ten radio groups of section 01, every option with its label and where it is offered |
| `non-ok-pathways.csv` | every pathway whose status at the default inputs is not `ok`, with the reason SCOPE states |
| `leaf-product.csv` | every chart-method and correction variant against the row at the first options |
| `build-comparison.csv` | the readable-build re-run of the sample, row by row |
| `engine-check.csv` | engine by family of Active formula (used to check the engine rules) |
| `consistency-check.json`, `consistency-failures.csv` | the per-pathway consistency checks (sticky Total against Results Total, status against Total, stated reasons, training pathways without timing) |
| `census-stats.json` | the counts and the internal checks printed by `build_tables.py` |
| `raw/` | the raw walk files (`*.jsonl.gz`, one JSON record per line), the default-page radio dump, the sample lists, the results of the checks on fresh pages (`fresh-check-index.json`, `hidden-radio-check-index.json`, `reopen-check-index.json`, `apply-only-summary.json`), the logs and the working analysis |
| `census_lib.js`, `walk.js`, `dump_radios.js` | the walk |
| `fresh_check.js`, `hidden_radio_check.js`, `reopen_check.js` | the checks on fresh pages |
| `correction_note_check.js` | the note under the Multiple-testing correction card and the Total under each of the four procedures, for one design per mode and output that shows the card (`raw/correction-note-index.json`) |
| `design_texts.js` | the complete Active formula, methods paragraph, Results cards and visible default inputs of the designs that the tables of `summary.md` describe (`raw/design-texts-index.json`) |
| `build_tables.py`, `make_leaf_targets.py`, `make_sample.py`, `consistency_check.py`, `summarize_apply.py`, `analyze.py`, `write_summary.py`, `make_sup_tables.py` | the tables, the target lists, the consistency checks, the summary and the two supplementary table fragments (`tables/sup-phase-defaults.md`, `tables/sup-roles.md`) |
| `record_builds.py` | writes the SHA-256 of the two builds a run reads (`raw/builds-read.json`) |
| `make_clean_targets.py` | lists the pathways that a pass read while a leaf group hidden by the design held a value other than the page default (a chart method other than CUSUM under initial or periodic timing, a correction other than Bonferroni where the correction card is hidden), for a re-read on pages on which that group never moved (`raw/walk-minified-clean-*.jsonl`, merged into `raw/walk-minified-refresh.jsonl`) |
| `refresh_rows.sh`, `make_refresh_targets.py` | re-read the pathways that match given radio values on both builds and rebuild every table and the summary (the re-read rows replace the rows with the same signature) |
| `refresh_round.py` | brings the census to the frozen build of a later registration round (`preregister_studies.py`) under a dated deviation of `protocol.md`: walks again the pathways that the deviation's selectors name, compares the others with that build on the readable-build and fresh-page samples (a mode x output x phase group in which one differs is walked again in full), runs every other check again on that build and rebuilds the tables and the summary (`raw/walk-minified-<round>.jsonl`, `raw/<round>-refresh.json`; the rows record the round in the column `read_round`) |

**The released build.** The census read a build of release 93.40 that preceded the release (commit 4b859f3e). `release-build-check/` repeats its 1,983 pathways (each at the first option of the chart and correction groups) on the released build (commit 9f598895, SHA-256 of `index.html` dff4edb9..., walked on 2026-12-31 UTC; the walks of 2026-12-28 and 2026-12-30 on the two builds before it, 76fa5d46... and 912bbdc0..., gave the same): `compare.py` finds the same total, card and status for 1,983 of 1,983 (`release-build-check.csv`).

## How to re-run

From the repository root (Node with the Playwright of `validation/node_modules`, Python 3). The walk files of this run are kept compressed in `raw/`; `build_tables.py` and `consistency_check.py` read them as they are, so the tables can be rebuilt without walking again.

```bash
D=validation/studies/p-pathway-census
B=$PWD/validation/freeze/calculator-93.37   # the frozen pair of builds
MIN=$B/index.html; READ=$B/pathology-ai-sample-size-calculator.html
VS=<an empty folder for the saved plans>; AP=<an empty folder for the output of the apply tool>
export NODE_PATH=$PWD/validation/node_modules
python3 $D/record_builds.py $MIN $READ                              # SHA-256 of the two builds -> raw/builds-read.json
node $D/dump_radios.js $MIN > $D/raw/radios-default.json            # the radio groups of the default page
node $D/walk.js --build $MIN --conc 2 --leafEvery 24                # first pass -> raw/walk-minified.jsonl (resumable)
python3 $D/build_tables.py                                          # tables from the first pass
python3 $D/make_leaf_targets.py                                     # every chart-method and correction variant the first pass left out
python3 $D/make_sample.py                                           # non-ok pathways + 5 per mode x output x phase -> raw/sample-signatures.json
node $D/walk.js --build $MIN --out $D/raw/walk-minified-leaf.jsonl --targets $D/raw/leaf-missing-signatures.json --conc 2   # second pass
node $D/walk.js --build $READ --out $D/raw/walk-readable-sample.jsonl --targets $D/raw/sample-signatures.json --valueSets $VS --conc 2
python3 $D/build_tables.py && python3 $D/make_clean_targets.py      # pathways read while a hidden leaf group held another value -> raw/clean-signatures-*.json
node $D/walk.js --build $MIN --out $D/raw/walk-minified-clean-correction.jsonl --targets $D/raw/clean-signatures-correction.json --conc 2
node $D/walk.js --build $MIN --out $D/raw/walk-minified-clean-chart.jsonl --targets $D/raw/clean-signatures-chart.json --conc 2
cat $D/raw/walk-minified-clean-chart.jsonl $D/raw/walk-minified-clean-correction.jsonl > $D/raw/walk-minified-refresh.jsonl   # the re-reads replace the first reads
python3 $D/build_tables.py && python3 $D/consistency_check.py       # the complete census and its consistency checks
python3 $D/make_sample.py --remaining-nonok                         # non-ok pathways of the second pass -> raw/sample-signatures-nonok-rest.json (empty in this run)
# where that list is not empty: node $D/walk.js --build $READ --out $D/raw/walk-readable-sample-nonok-rest.jsonl --targets $D/raw/sample-signatures-nonok-rest.json --valueSets $VS --conc 2
node $D/fresh_check.js --build $MIN --n 45                          # 45 pathways on fresh pages against the walk
node $D/hidden_radio_check.js --build $MIN                          # hidden radio groups do not change a design's result
node $D/design_texts.js --build $MIN                                # complete texts and default inputs of the designs in the tables of summary.md
node $D/correction_note_check.js --build $MIN                       # the note under the correction card of a one-claim design
node $D/reopen_check.js --build $MIN --valueSets $VS                # saved plans reopened on the minified build against the walk
node test-suite/tools/param_sweep.js --html $MIN --virtualDir $VS --applyOnly --out $AP   # Upload path, the project's own tool
python3 $D/summarize_apply.py $VS $AP                               # several pairs of folders may be given: a plan whose page load timed out in the tool is run again from a folder of its own
python3 $D/build_tables.py && python3 $D/analyze.py && python3 $D/write_summary.py && python3 $D/make_sup_tables.py

# later: read some rows again (here every FDA-style AUPRC design under natural sampling) on the two builds at the repository root and rebuild
bash $D/refresh_rows.sh style=fda perfMetric=auprc sampling=natural
# a later frozen build of the release (a registration round of preregister_studies.py): the dated deviation, committed on its own before the
# registration, then the run after it (refresh_rows.sh would replace raw/walk-minified-refresh.jsonl, which holds the re-reads of the
# hidden-leaf step, and refuses once they exist)
python3 $D/refresh_round.py deviation --round r6 --select ordinal     # also --select auprc, --select binned, --select auroc-cap, --select auroc-cap-imperfect, or name=value[,name=value]
python3 $D/refresh_round.py run --round r6                           # starts and finishes the run record (preregister_studies.py start p / finish p)
```

`walk.js` uses one browser and keeps at most two pages open (`--conc`, at most 3). A stopped walk continues where it stopped (finished groups are skipped), and `reopen_check.js` likewise continues `raw/reopen-check-index.json`; a new run therefore starts from a `raw/` folder without the walk files (`*.jsonl`, `*.jsonl.gz`) and without that index.

**Run time of this run** (12-core Mac shared with other jobs; load average between about 3 and 41): first pass 2,421 pathways in 30 minutes (two pages); second pass 6,567 pathways in 42 minutes (two pages); re-read of 1,500 pathways read with a hidden leaf value in 9 minutes; readable-build sample 307 pathways in 8 minutes; fresh-page check 45 pages in 3 minutes; hidden-radio check 71 cases in 13 minutes; design texts 171 designs in 8 minutes; note under the correction card 8 designs in 1 minute; saved plans 307 in 17 minutes (`reopen_check.js`) and 17 minutes (project tool). Per page, the time per pathway (page load included) ranged from 0.5 s (Autonomous single-label groups) to 11 s (prognostic training groups, four pathways each, whose page loads and horizon calculations dominate).

## Method

- **Radio groups.** `dump_radios.js` lists every radio group of the page with the section it lives in. Ten groups live in section 01: Phase, Mode, Timing, Continuous monitoring method, Statistical style, Output type, Sampling design, Primary endpoint performance metric, the prognostic endpoint of a reader study, and Multiple-testing correction. The other 35 radio groups live in section 02 (Input parameters) and are not part of this census; they stay at their defaults.
- **A pathway** is a combination of the ten groups that the page displays after real clicks. An option is clicked only where it is visible and enabled, and a combination counts only when the read-back of every visible group equals the target. A group that a design hides is recorded as `n/a` (it is not a choice in that design). A disabled option that the page moves away from is therefore not a pathway.
- **The walk.** One fresh page per mode x output x phase (126 groups), so no design inherits radio state, auto-switch memory or edited-field flags from another group. Inside a group every value of timing x sampling x style x metric (x endpoint for a prognostic output) is attempted, in up to three click passes (an option can become available only after another radio moves). Targets that cannot be reached are logged with the reason (`unreachable` records of the raw file).
- **Default inputs.** No input field is edited, so every field holds the page's default for the design on display (phase, style and output defaults are applied by the page itself).
- **Reading the result.** A radio click recalculates synchronously. The walk therefore reads the result right after the click, polls while a simulated count (`_v9322_ordSim`, `_v9322_apSim`) or the natural-reference sum (`_v9327_natPending`) is pending (a simulated count that the design does not use, which an Assistive reader study records with the terminal status `skip`, is not waited for; a pending count that the page marks as not read by the design, `_v9336_simInert`, would be recorded as `simInert` and not waited for), and confirms every 20th pathway by an explicit `calculate()` and a second read 350 ms later.
- **Deferred minimum counts.** One input default is not written synchronously: after a click on Phase or Output type the page writes the minimum counts of the new design (positive, negative, total) into three input fields by a deferred task and recalculates. `walk.js` waits for it after the clicks that define a group (`census_lib.waitDefaults`: until the three fields hold the values the page deduces for the design on display). The counts depend on phase and output only, which are fixed inside a group, so nothing is deferred between the pathways of a group.
- **The two leaf groups.** The monitoring-chart method (shown under continuous timing) and the multiple-testing correction (shown for the Study designs that can carry a family of claims, whatever the number of claims at the default inputs) stay at their first option (CUSUM, Bonferroni) in the first pass, and the options each design offers are recorded with every pathway. The full product is the sum over the primary pathways of (chart methods offered) x (corrections offered). The first pass walks the full cross for every 24th pathway that shows a leaf group; a second pass then walks every remaining combination. The first option of each leaf group is the one the page selects when a design opens (`design_texts.js` reaches its designs without clicking the correction and records the procedure the page holds), so the primary row is the design as the page opens it.
- **Hidden leaf values inside a page.** A leaf group that a design hides keeps the value of the combination visited before it on the same page. Every pathway that a pass read while a hidden chart method was not CUSUM or a hidden correction was not Bonferroni is read again on pages on which that group never moved (`make_clean_targets.py`), and the census holds the re-read; `build_tables.py` compares each re-read with the first read (`census-stats.json`, `re_read`).
- **Consistency checks.** `consistency_check.py` reads every walked record: the sticky Total equals the Results Total; a status of `ok` comes with a finite positive Total and a number on the card; any other status comes with a stated reason; no page error was thrown; a training or fine-tuning pathway shows no Timing choice and no chart method.
- **History check.** `fresh_check.js` opens a fresh page for each of 45 randomly drawn pathways (seed 20261122), clicks straight to it, runs an explicit `calculate()` and waits for a stable read; signature, Total, card and status must equal the walk's.
- **Build comparison.** The pathways whose status is not `ok`, plus five randomly drawn pathways per mode x output x phase group (seed 20261122; drawn from the pathways of the first pass, so that the run can start while the second pass walks), are re-run on the readable build; status, Total (full double precision) and the card text must be identical.
- **Hidden radios.** `hidden_radio_check.js` first selects a non-default value in a group, then moves to a design that hides the group, and compares the complete result (status, Total, card, labels, sticky Total, visible Results cards, Active formula, methods paragraph, timing identifiers, options offered) with the same design reached on a fresh page without the detour. It covers every output in each training and fine-tuning phase after Continuous and after Periodic timing, and the other groups a design can hide. Four further cases (set `exploratory`, designed after the results of a walk were seen and specified in `protocol.md` before the run) select Holm for the concordance endpoint of a prognostic reader design and then move to the management-decision endpoint, which hides the correction card.
- **Saved plans.** The value set (the Download JSON) of each sampled pathway is saved from the readable build and applied through the Upload path on the minified build: with the project's own tool (`param_sweep.js --applyOnly`, which reports acceptance) and with `reopen_check.js` (a fresh page per plan; the design displayed, status, Total and card must equal the walk's).
- **What "default inputs" hides.** The census runs every pathway at its defaults only. It shows that each pathway computes and which engine it uses; it does not test the engines (the concordance, reproduction and simulation layers of the publication do), and inputs away from the defaults can reach statuses the census never sees (invalid, unattainable, incomplete).

## Engine-assignment rules

`build_tables.py` assigns each pathway the rows of the engine table of the supplement from its radio values and the identifiers the published result carries. `engine_primary` is the engine that sets the cohort of the design named by the radios (for a Hybrid workflow, the AI-only arm's engine; the reader arm's engine is listed after it). `modifiers` lists the multiplicity engine (where the correction group is shown) and the monitoring engine (periodic or continuous timing). The planning-interval and budget engines apply to every pathway and are not listed per row.

| Design | Engine row |
|---|---|
| any output, training or fine-tuning phase | Learning curve (a prognostic output also applies the events-per-parameter floor) |
| Autonomous, single- or multi-label, Se/Sp, FDA-style | Exact one-sided binomial design |
| the same, CAP-style | Wilson half-width; plus Imperfect-reference correction when the result carries the reference-error model |
| the same, a drift-sized periodic check (`driftSized`) | Exact one-sided binomial design (the drift test) |
| Autonomous, single- or multi-label, BA, MCC, F1 or AUROC | FDA-style: Balanced accuracy, AUROC, MCC, F1 tests; CAP-style (a CAP-style drift check included, which is sized on the interval): Balanced accuracy and metric intervals; plus Imperfect-reference correction as above |
| Autonomous, single- or multi-label, AUPRC | AUPRC test and interval |
| Autonomous, ordinal | Ordinal weighted κ (CAP-style with an imperfect reference adds the grade-error correction) |
| Autonomous, continuous binned | FDA-style: Binned agreement (limits of agreement, TOST); CAP-style or a drift-sized check: Mean precision and drift (t) |
| continuous (whole range), every mode | Correlation (Fisher-z) |
| Autonomous, prognostic, validation | Calibration slope at the horizon, O/E ratio, C-statistic precision; FDA-style adds the Paired tdAUC test |
| Autonomous, prognostic, verification | O/E ratio and the verification events floor |
| Assistive, single-label, multi-label or ordinal | Reader study, integrated power of the planned analysis (Obuchowski-Rockette test with Hillis degrees of freedom, random readers) |
| Assistive, continuous binned | Binned reader study (mean absolute error) |
| Assistive, prognostic | Uno C and risk-reclassification endpoints; the management-decision endpoint is a McNemar design (Management-decision reader study) |
| Hybrid | the Autonomous rows for the AI-only arm, then the Assistive row for the reader arm (with the management-decision endpoint, one pooled McNemar claim on the routed patients) |

`engine-check.csv` cross-tabulates the assigned engine with the opening of the Active formula; it was read to confirm that each rule matches the formula the page prints.

Engines that no Study design radio selects (they are reached through section 02 inputs and so do not appear in the census): Units inside a part and the Exact clustered check (Diagnostic unit); fixed readers, fixed cases, reader-nested and case-nested designs and the Hillis approximation to the reader power (Reader inference, Reader-case design and Power of the planned reader test radios; the default page has six random readers in a fully crossed design, sized by the exact power of the planned test); Calibration and R² with its drift tests, and the reader claim on the mean signed error (Continuous claim radio); Multi-rater agreement (Agreement study type radio); the opt-in development criteria; Net-benefit precision; the periodic and continuous objectives (Detect / Re-estimate / Re-establish; Validate / Re-test).

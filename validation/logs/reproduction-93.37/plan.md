# Re-measuring the 93.36 validation package on 93.37 (plan; from the survey of 2026-12-06)

Paths are relative to a worktree root; $PUB = development-notes/publication-93.36, $V = $PUB/validation.
Worktrees: <scratch>/t937/cmp/wt1..wt4, each at commit f94b1078 (93.37: readable SHA-256 bf6aa0d2..., minified ecfaefb3...),
with node_modules symlinked and the JS literal '93.360' already changed to '93.370' in the 20 reader scripts listed in
../version-literal-files.txt (scratch only). Run the node readers DIRECTLY, never the registered wrappers (run_c.sh, run_c2.sh,
run_d2/d3.sh final, examples/run_all.sh without TRIAL=1, refresh_round.py without --dev --unfrozen, b_design.R) and never
preregister_studies.py. Never commit, never push, never touch the main checkout or rel937.

Stored results come from two builds: c, c2, d, d2, d3, g, k, p, x, L3 on the frozen 93.36 (af45e6a9/21be6acb, round r6); b, e, q, t,
L1, L2 on the fifth build (862e9cc5/5b412123, round "final"). If b, e, q, t or L1 differ, A/B the one script against the frozen
copies (a worktree whose root files are copied from $PUB/freeze/calculator-93.36/) before calling it a 93.37 shift.
L2 (scope_source.js consumers) is proven unchanged: the 43 extracted bodies are byte-identical in 93.37, 93.36 and the fifth build.

Expected non-number differences: versions, SHAs, timestamps, timings; Download fields calculatorVersion 93.370, releaseNumber 447,
checksum, baseUrl; share links (decode); screenshots; the wording "CLSI EP12-A2 of 2008" (and the 2023 values) in IVD-verification
methods and notes (#689: x 02-life-cycle/methods-verification-ivd-*.txt, census rows with the "EP12-A2 covers binary results only"
note). The version check never fires in an automated browser.

| Study | Calculator-reading commands | Outputs | Stored time | Downstream (pure functions of SCOPE numbers) |
|---|---|---|---|---|
| b | b_scope_page.js index.html $R/page-plans-input.json $R/scope-page-plans-min.json; same with the readable build -> -src.json; b_scope_predict.js <build> <in> <out> for scope-function-level-{cells-min,cells-src,solve-min}.json (give it the stored rows as input) | those JSON | 20-40 min | b R scripts |
| c | scope_values.js four times (readable, minified; SAMPLING=enriched readable and minified; as run_c.sh does); default_floors.js; compare_builds.py (93.37 readable vs minified) | four scope-values*.json, default-floors.json | ~15 min per read | kappa_sim.R, large_sample_count_power.R (skip planner_time.js) |
| c2 | drift_values.js pathology-ai-sample-size-calculator.html $V/c2-kappa-robustness/results/drift-values.json | drift-values.json; c2 scope-values.json vs the new c read | 28 min | c2_sim.R |
| d | node $V/d-metric-tests/scope_values.js; scope_ap_interval.js; (cd $V/d-metric-tests && Rscript verify_implementations.R) | scope-values.json, scope-ap-interval.json, code-verification.csv | ~44 min | simulate.R etc. |
| d2/d3 | D2_OUT=$V/d2-auprc-robustness/results node .../d2_values.js; same for d3 with D3_OUT | scope-values.json | <15 min | d2_sim.R, d3_sim.R |
| e | scope_values.js index.html; scope_values.js pathology-ai-sample-size-calculator.html | scope-values.json, scope-values-source.json | 15-25 min | simulations |
| g | mv results/draws aside, then bash .../scripts/run_all.sh (full run: pilot, run500, parity, extend to 5,000, analysis); quicker: interval_stability.js reread / recheck | draws/*.json, parity.json, unresolved-branch-check.json, analysis CSV/JSON | 50-75 min | analysis only |
| k | node .../scripts/scope_values.js; followup-566/read_plans.js pathology-ai-sample-size-calculator.html .../plans-after.json (stored on an unfrozen build 1de34967) | scope-values.json/.csv, methods-text.txt (ignore its SHA line), plans-after.json | 10-20 min | k_sim.R etc. |
| p | all 8,988 signatures of pathway-census.csv -> p-all.json; walk.js --build $PWD/index.html --targets p-all.json --out p937.jsonl --conc 2; then the readable sample (walk.js on the readable build, --targets raw/sample-signatures.json --valueSets ...), fresh_check, hidden_radio_check, design_texts, correction_note_check, reopen_check, param_sweep.js --applyOnly + summarize_apply.py (delete raw/*-index.json first: they resume) | each walk record vs its census row with refresh_round.compare() (Total at full precision, status, card, label, unit, formula and methods openings); check indexes | walk 72 min; checks ~70 min | tables only |
| q | scope_values.js readable; scope_values.js index.html - scope-values-minified.json; scope_functions.js; hybrid_identities.js readable; hybrid_identities.js index.html hybrid-identities-minified.csv totals; hybrid_prognostic_corrections.js both builds (minified -> -minified.csv); compare_builds.py | those files | 45-60 min | sim_q.R |
| t | bash $V/t-training-pathways/run_page_reads.sh; python3 .../check_stored_inputs.py HEAD | defaults-*.json, inputs-shown.json, prognostic-training-cards.json, grid-scope*.csv, phase-contrasts.json, planning-interval-defaults.json, sensitivity | 36 min | independent_training.R, simulate_observed_events.R |
| x | TRIAL=1 bash $PUB/examples/run_all.sh (56 designs, time_interval.js, scripts/capture_interface.js; compares with the readable build) | results-*.json, plan-*.json, share links (decoded), methods-*, formula-*, round-trip-*, figure-1-interface-capture.json, tables/sup-examples.md, tables/main-table-2.md; check_run.js exit status | 95-115 min | Main Table 2, sup examples |
| L1 | scripts/browser9334.js, browser9334b.js, browser9334c.js, estimator.js | results/browser.json, browser9334.json, browser9334c.json, browser-estimator.json | 15-25 min | reference9334.R, published9334.R, multiplicity9334.R, v9330_cstat_nb_reproduce.R, v9334_riley_part1.R, figures |
| L3 | scripts/browser653.js | results/scope653.json | ~5 min | compare653.R |
| L2 | proven; optionally the page part of v9332_binned_nested_sim.js with B=200 | v9332-binned-nested-context.json; in -sim.json only N, n, planned, plannedSize | ~5 min | simulations |

Comparison: python3 ../compare_repro.py --exclude-from ../version-literal-files.txt --report <file> [paths]
(pairs each changed tracked output with `git show HEAD:<path>`, the stored 93.36 value; ignores provenance keys). A page computation that
hit its time limit under load (an interval stopped at the limit, simWait not ok) is re-run alone. Every remaining difference is either
an intended 93.37 text change (point above) or a finding: report it precisely (file, key, both values, and whether it reproduces alone).

# Validation study (c): weighted kappa for a graded (ordinal) output

Simulates studies of a graded output in R (100,000 per cell) to check the type I error and the power of the weighted-kappa test that SCOPE plans, at the counts SCOPE plans, under natural and under enriched recruitment.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`scripts/compare_builds.py`, `scripts/default_floors.js`, `scripts/kappa_sim.R`, `scripts/large_sample_count_power.R`, `scripts/make_summary.R`, `scripts/make_summary_md.py`, `scripts/planner_time.js`, `scripts/run_c.sh`, `scripts/scope_values.js`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/verify_freeze.sh` (`scripts/run_c.sh`); `test-data/` (`scripts/make_summary_md.py`); `test-data/scope-500-ordinal-simulation-validation.json` (`scripts/make_summary_md.py`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `R-session.txt` | the R session of the run |
| `results-93.38/README.md` | result |
| `results-93.38/build-comparison.txt` | result |
| `results-93.38/default-floors.json` | result |
| `results-93.38/scope-values-enriched-minified-build.json` | result |
| `results-93.38/scope-values-enriched.json` | result |
| `results-93.38/scope-values-minified-build.json` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/build-comparison.txt` | result |
| `results-93.39/default-floors.json` | result |
| `results-93.39/scope-values-enriched-minified-build.json` | result |
| `results-93.39/scope-values-enriched.json` | result |
| `results-93.39/scope-values-minified-build.json` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/build-comparison.txt` | result |
| `results-93.40/default-floors.json` | result |
| `results-93.40/scope-values-enriched-minified-build.json` | result |
| `results-93.40/scope-values-enriched.json` | result |
| `results-93.40/scope-values-minified-build.json` | result |
| `results-93.40/scope-values.json` | result |
| `results/build-comparison.txt` | result |
| `results/cells.csv` | result |
| `results/compare_builds.log` | result |
| `results/compare_previous_run.log` | result |
| `results/comparison-with-previous-run.txt` | result |
| `results/critical-value-grid.csv` | result |
| `results/critical-value-sensitivity.csv` | result |
| `results/default-floors.json` | result |
| `results/implementation-checks.txt` | result |
| `results/kappa_sim.log` | result |
| `results/kappa_sim_check.log` | result |
| `results/large-sample-count-power.csv` | result |
| `results/large-sample-count-power.log` | result |
| `results/make_summary.log` | result |
| `results/make_summary_md.log` | result |
| `results/per-design.csv` | result |
| `results/per-design.md` | result |
| `results/planner-time-minified.log` | result |
| `results/planner-time-readable.log` | result |
| `results/planner-time.csv` | result |
| `results/run-record-final.json` | result |
| `results/run-record.json` | result |
| `results/run-times.json` | result |
| `results/scope-values-enriched-minified-build.json` | result |
| `results/scope-values-enriched-minified-build.log` | result |
| `results/scope-values-enriched.json` | result |
| `results/scope-values-enriched.log` | result |
| `results/scope-values-minified-build.json` | result |
| `results/scope-values-minified-build.log` | result |
| `results/scope-values.json` | result |
| `results/scope-values.log` | result |
| `results/sensitivity.csv` | result |
| `results/summary.csv` | result |
| `results/table.md` | result |
| `results/textbook-test.csv` | result |
| `results/verify-freeze.txt` | result |
| `scripts/compare_builds.py` | script |
| `scripts/default_floors.js` | script |
| `scripts/designs.json` | result |
| `scripts/kappa_sim.R` | script |
| `scripts/large_sample_count_power.R` | script |
| `scripts/make_summary.R` | script |
| `scripts/make_summary_md.py` | script |
| `scripts/planner_time.js` | script |
| `scripts/run_c.sh` | script |
| `scripts/scope_values.js` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- The registered protocol: it names a ticket of the development tracker and a file of the development repository that this repository does not hold: `protocol.md`
- Compares with the previous run in the history of the development repository: `scripts/compare_previous_run.py`
- Writes a supplementary-table fragment of the article (tables/), which this repository does not hold: `scripts/make_sup_table.py`

## Published methods and values it relies on

- Fleiss JL, Cohen J, Everitt BS. Large sample standard errors of kappa and weighted kappa. *Psychol Bull*. 1969;72(5):323-327. doi:10.1037/h0028106. [https://doi.org/10.1037/h0028106](https://doi.org/10.1037/h0028106)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)

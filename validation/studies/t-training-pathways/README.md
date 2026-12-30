# Validation study (t): training and fine-tuning pathways

Documents the learning-curve model of the training and fine-tuning phases for the six outputs, recomputes SCOPE's Totals with an independent implementation in R over a grid of designs, and contrasts the validation, verification and monitoring phases.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (`protocol.md`, as registered).

## Re-running it

From the root of the repository: `bash validation/studies/t-training-pathways/run_all.sh`.

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/manifest-v93.400.tsv` (`make_summary.py`); `freeze/verify_freeze.sh` (`run_all.sh`, `run_page_reads.sh`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `README.original.md` | this study's own notes |
| `check_stored_inputs.py` | script |
| `figure-data.csv` | result |
| `independent-check.csv` | result |
| `independent_training.R` | script |
| `make_summary.py` | script |
| `make_summary_tables.py` | script |
| `make_tables.py` | script |
| `phase-contrasts.csv` | result |
| `protocol.md` | the registered protocol, byte for byte |
| `results-93.38/README.md` | result |
| `results-93.38/builds-read.json` | result |
| `results-93.38/contrasts.log` | result |
| `results-93.38/defaults-minified.json` | result |
| `results-93.38/defaults-minified.log` | result |
| `results-93.38/defaults-readable.json` | result |
| `results-93.38/defaults-readable.log` | result |
| `results-93.38/figure-data.csv` | result |
| `results-93.38/grid-scope-A.csv` | result |
| `results-93.38/grid-scope-B.csv` | result |
| `results-93.38/grid-scope-C.csv` | result |
| `results-93.38/grid-scope-D.csv` | result |
| `results-93.38/grid-scope-E.csv` | result |
| `results-93.38/grid-scope-F.csv` | result |
| `results-93.38/grid-scope-G.csv` | result |
| `results-93.38/grid-scope.csv` | result |
| `results-93.38/grid.log` | result |
| `results-93.38/inputs-shown.json` | result |
| `results-93.38/inputs.log` | result |
| `results-93.38/phase-contrasts.json` | result |
| `results-93.38/planning-interval-defaults.json` | result |
| `results-93.38/prog-cards.log` | result |
| `results-93.38/prognostic-training-cards.json` | result |
| `results-93.38/sensitivity.csv` | result |
| `results-93.38/sensitivity.log` | result |
| `results-93.38/stored-inputs-check.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/builds-read.json` | result |
| `results-93.39/contrasts.log` | result |
| `results-93.39/defaults-minified.json` | result |
| `results-93.39/defaults-minified.log` | result |
| `results-93.39/defaults-readable.json` | result |
| `results-93.39/defaults-readable.log` | result |
| `results-93.39/figure-data.csv` | result |
| `results-93.39/grid-scope-A.csv` | result |
| `results-93.39/grid-scope-B.csv` | result |
| `results-93.39/grid-scope-C.csv` | result |
| `results-93.39/grid-scope-D.csv` | result |
| `results-93.39/grid-scope-E.csv` | result |
| `results-93.39/grid-scope-F.csv` | result |
| `results-93.39/grid-scope-G.csv` | result |
| `results-93.39/grid-scope.csv` | result |
| `results-93.39/grid.log` | result |
| `results-93.39/inputs-shown.json` | result |
| `results-93.39/inputs.log` | result |
| `results-93.39/phase-contrasts.json` | result |
| `results-93.39/planning-interval-defaults.json` | result |
| `results-93.39/prog-cards.log` | result |
| `results-93.39/prognostic-training-cards.json` | result |
| `results-93.39/sensitivity.csv` | result |
| `results-93.39/sensitivity.log` | result |
| `results-93.39/stored-inputs-check.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/builds-read.json` | result |
| `results-93.40/contrasts.log` | result |
| `results-93.40/defaults-minified.json` | result |
| `results-93.40/defaults-minified.log` | result |
| `results-93.40/defaults-readable.json` | result |
| `results-93.40/defaults-readable.log` | result |
| `results-93.40/figure-data.csv` | result |
| `results-93.40/grid-scope-A.csv` | result |
| `results-93.40/grid-scope-B.csv` | result |
| `results-93.40/grid-scope-C.csv` | result |
| `results-93.40/grid-scope-D.csv` | result |
| `results-93.40/grid-scope-E.csv` | result |
| `results-93.40/grid-scope-F.csv` | result |
| `results-93.40/grid-scope-G.csv` | result |
| `results-93.40/grid-scope.csv` | result |
| `results-93.40/grid.log` | result |
| `results-93.40/inputs-shown.json` | result |
| `results-93.40/inputs.log` | result |
| `results-93.40/phase-contrasts.json` | result |
| `results-93.40/planning-interval-defaults.json` | result |
| `results-93.40/prog-cards.log` | result |
| `results-93.40/prognostic-training-cards.json` | result |
| `results-93.40/sensitivity.csv` | result |
| `results-93.40/sensitivity.log` | result |
| `results-93.40/stored-inputs-check.json` | result |
| `results/R-session.txt` | the R session of the run |
| `results/builds-read.json` | result |
| `results/comparison-with-previous-run.txt` | result |
| `results/contrasts.log` | result |
| `results/defaults-minified.json` | result |
| `results/defaults-minified.log` | result |
| `results/defaults-readable.json` | result |
| `results/defaults-readable.log` | result |
| `results/grid-scope-A.csv` | result |
| `results/grid-scope-B.csv` | result |
| `results/grid-scope-C.csv` | result |
| `results/grid-scope-D.csv` | result |
| `results/grid-scope-E.csv` | result |
| `results/grid-scope-F.csv` | result |
| `results/grid-scope-G.csv` | result |
| `results/grid-scope.csv` | result |
| `results/grid.log` | result |
| `results/headline-numbers.json` | result |
| `results/independent.log` | result |
| `results/inputs-shown.json` | result |
| `results/inputs.log` | result |
| `results/observed-events-sim.csv` | result |
| `results/observed-events-sim.json` | result |
| `results/phase-contrasts.json` | result |
| `results/planning-interval-defaults.json` | result |
| `results/prog-cards.log` | result |
| `results/prognostic-training-cards.json` | result |
| `results/run-record.json` | result |
| `results/run_all.log` | result |
| `results/run_page_reads.log` | result |
| `results/sensitivity.log` | result |
| `results/simulate.log` | result |
| `results/stored-inputs-check.json` | result |
| `results/tables.log` | result |
| `results/tables.md` | result |
| `run_all.sh` | script |
| `run_contrasts.js` | script |
| `run_defaults.js` | script |
| `run_grid.js` | script |
| `run_inputs.js` | script |
| `run_page_reads.sh` | script |
| `run_prog_cards.js` | script |
| `run_sensitivity.js` | script |
| `scope_lib.js` | script |
| `sensitivity.csv` | result |
| `simulate_observed_events.R` | script |
| `summary.md` | the results, written by the scripts |
| `training-pathways.csv` | result |

Left out of this repository (the archive keeps them):

- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `make_sup_tables.py`

## Published methods and values it relies on

- Campanella G, Hanna MG, Geneslaw L, et al. Clinical-grade computational pathology using weakly supervised deep learning on whole slide images. *Nat Med*. 2019;25(8):1301-1309. doi:10.1038/s41591-019-0508-1. [https://doi.org/10.1038/s41591-019-0508-1](https://doi.org/10.1038/s41591-019-0508-1)
- Chen RJ, Ding T, Lu MY, et al. Towards a general-purpose foundation model for computational pathology. *Nat Med*. 2024;30(3):850-862. doi:10.1038/s41591-024-02857-3. [https://doi.org/10.1038/s41591-024-02857-3](https://doi.org/10.1038/s41591-024-02857-3)
- Cho J, Lee K, Shin E, Choy G, Do S. How much data is needed to train a medical image deep learning system to achieve necessary high accuracy?. 2015. doi:10.48550/arXiv.1511.06348. [https://doi.org/10.48550/arXiv.1511.06348](https://doi.org/10.48550/arXiv.1511.06348)
- Figueroa RL, Zeng-Treitler Q, Kandula S, Ngo LH. Predicting sample size required for classification performance. *BMC Med Inform Decis Mak*. 2012;12(1):8. doi:10.1186/1472-6947-12-8. [https://doi.org/10.1186/1472-6947-12-8](https://doi.org/10.1186/1472-6947-12-8)
- Riley RD, Snell KIE, Ensor J, et al. Minimum sample size for developing a multivariable prediction model: Part I - continuous outcomes. *Stat Med*. 2019;38(7):1262-1275. doi:10.1002/sim.7993. [https://doi.org/10.1002/sim.7993](https://doi.org/10.1002/sim.7993)
- Riley RD, Snell KIE, Ensor J, et al. Minimum sample size for developing a multivariable prediction model: Part II - binary and time-to-event outcomes. *Stat Med*. 2019;38(7):1276-1296. doi:10.1002/sim.7992. [https://doi.org/10.1002/sim.7992](https://doi.org/10.1002/sim.7992)

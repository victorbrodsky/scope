# Validation study (q): the remaining pathways

Checks ten pathway families that the other studies do not cover, by independent simulation and exact computation in R, and checks that the Hybrid workflow reproduces the single-mode designs.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (`protocol.md`, as registered).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`compare_builds.py`, `exploratory_checks.R`, `exploratory_reader_level.R`, `hybrid_identities.js`, `hybrid_prognostic_corrections.js`, `make_summary.py`, `scope_functions.js`, `scope_values.js`, `sim_q.R`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

## Files

| File | What it is |
|---|---|
| `R-session.txt` | the R session of the run |
| `compare_builds.py` | script |
| `exploratory_checks.R` | script |
| `exploratory_reader_level.R` | script |
| `hybrid_identities.js` | script |
| `hybrid_prognostic_corrections.js` | script |
| `make_summary.py` | script |
| `protocol.md` | the registered protocol, byte for byte |
| `results-93.38/README.md` | result |
| `results-93.38/build-comparison.csv` | result |
| `results-93.38/hybrid-identities-minified.csv` | result |
| `results-93.38/hybrid-identities.csv` | result |
| `results-93.38/hybrid-prognostic-corrections-minified.csv` | result |
| `results-93.38/hybrid-prognostic-corrections.csv` | result |
| `results-93.38/scope-functions.json` | result |
| `results-93.38/scope-values-minified.json` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/build-comparison.csv` | result |
| `results-93.39/hybrid-identities-minified.csv` | result |
| `results-93.39/hybrid-identities.csv` | result |
| `results-93.39/hybrid-prognostic-corrections-minified.csv` | result |
| `results-93.39/hybrid-prognostic-corrections.csv` | result |
| `results-93.39/scope-functions.json` | result |
| `results-93.39/scope-values-minified.json` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/build-comparison.csv` | result |
| `results-93.40/hybrid-identities-minified.csv` | result |
| `results-93.40/hybrid-identities.csv` | result |
| `results-93.40/hybrid-prognostic-corrections-minified.csv` | result |
| `results-93.40/hybrid-prognostic-corrections.csv` | result |
| `results-93.40/scope-functions.json` | result |
| `results-93.40/scope-values-minified.json` | result |
| `results-93.40/scope-values.json` | result |
| `results/R-session-part-1-2.txt` | the R session of the run |
| `results/R-session-part-10.txt` | the R session of the run |
| `results/R-session-part-3.txt` | the R session of the run |
| `results/R-session-part-4.txt` | the R session of the run |
| `results/R-session-part-5-6-7-8.txt` | the R session of the run |
| `results/R-session-part-6.txt` | the R session of the run |
| `results/build-comparison.csv` | result |
| `results/exploratory-reader-level.csv` | result |
| `results/exploratory-repeat-simulations.csv` | result |
| `results/hybrid-identities-minified.csv` | result |
| `results/hybrid-identities.csv` | result |
| `results/hybrid-prognostic-corrections-minified.csv` | result |
| `results/hybrid-prognostic-corrections.csv` | result |
| `results/reader-corr-calibration.json` | result |
| `results/run-record.json` | result |
| `results/scope-functions.json` | result |
| `results/scope-values-minified.json` | result |
| `results/scope-values.json` | result |
| `results/selective-prediction-averaged-primary.csv` | result |
| `results/selective-prediction-ba-conditional-power.csv` | result |
| `results/selective-prediction-expected-count-claims.csv` | result |
| `results/selective-prediction-requirements.csv` | result |
| `results/selective-prediction-whole-design.csv` | result |
| `results/software-node.txt` | result |
| `results/summary-part-1-2.csv` | result |
| `results/summary-part-10.csv` | result |
| `results/summary-part-3.csv` | result |
| `results/summary-part-4.csv` | result |
| `results/summary-part-5-6-7-8.csv` | result |
| `results/summary-part-6.csv` | result |
| `results/summary.csv` | result |
| `results/tables.md` | result |
| `scope_functions.js` | script |
| `scope_values.js` | script |
| `sim_q.R` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `make_sup_tables.py`

## Published methods and values it relies on

- Carkeet A. Exact parametric confidence intervals for Bland-Altman limits of agreement. *Optom Vis Sci*. 2015;92(3):e71-e80. doi:10.1097/OPX.0000000000000513. [https://doi.org/10.1097/OPX.0000000000000513](https://doi.org/10.1097/OPX.0000000000000513)
- Hanley JA, McNeil BJ. The meaning and use of the area under a receiver operating characteristic (ROC) curve. *Radiology*. 1982;143(1):29-36. doi:10.1148/radiology.143.1.7063747. [https://doi.org/10.1148/radiology.143.1.7063747](https://doi.org/10.1148/radiology.143.1.7063747)
- Hillis SL, Schartz KM. Multireader sample size program for diagnostic studies: demonstration and methodology. *J Med Imaging (Bellingham)*. 2018;5(4):045503. doi:10.1117/1.JMI.5.4.045503. [https://doi.org/10.1117/1.JMI.5.4.045503](https://doi.org/10.1117/1.JMI.5.4.045503)
- Meng XL, Rosenthal R, Rubin DB. Comparing correlated correlation coefficients. *Psychol Bull*. 1992;111(1):172-175. doi:10.1037/0033-2909.111.1.172. [https://doi.org/10.1037/0033-2909.111.1.172](https://doi.org/10.1037/0033-2909.111.1.172)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)
- Pencina MJ, D'Agostino RB, D'Agostino RB, Vasan RS. Evaluating the added predictive ability of a new marker: from area under the ROC curve to reclassification and beyond. *Stat Med*. 2008;27(2):157-172. doi:10.1002/sim.2929. [https://doi.org/10.1002/sim.2929](https://doi.org/10.1002/sim.2929)
- Shieh G. The appropriateness of Bland-Altman’s approximate confidence intervals for limits of agreement. *BMC Med Res Methodol*. 2018;18(1):45. doi:10.1186/s12874-018-0505-y. [https://doi.org/10.1186/s12874-018-0505-y](https://doi.org/10.1186/s12874-018-0505-y)

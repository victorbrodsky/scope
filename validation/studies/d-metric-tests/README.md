# Validation study (d): the metric claims (balanced accuracy, MCC, F1, AUROC, AUPRC)

Checks by independent simulation and enumeration the tests and intervals SCOPE plans for balanced accuracy, the Matthews correlation coefficient, F1, the area under the ROC curve and the area under the precision-recall curve (Autonomous mode, single-label output, two classes, error-free reference): type I error, power and coverage at the counts SCOPE plans.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`auroc_wald_check_proc.R`, `exploratory.R`, `lib_metrics.R`, `report.R`, `scope_ap_interval.js`, `scope_values.js`, `simulate.R`, `verify_implementations.R`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

## Files

| File | What it is |
|---|---|
| `R-session.txt` | the R session of the run |
| `auroc_wald_check_proc.R` | script |
| `exploratory.R` | script |
| `lib_metrics.R` | script |
| `report.R` | script |
| `results-93.38/README.md` | result |
| `results-93.38/code-verification.csv` | result |
| `results-93.38/scope-ap-interval.json` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/code-verification.csv` | result |
| `results-93.39/scope-ap-interval.json` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/code-verification.csv` | result |
| `results-93.40/scope-ap-interval.json` | result |
| `results-93.40/scope-values.json` | result |
| `results/auprc-cap-range.csv` | result |
| `results/auroc-wald-check-proc.csv` | result |
| `results/ba-enumeration.csv` | result |
| `results/build.txt` | result |
| `results/code-verification.csv` | result |
| `results/exact-enumeration.csv` | result |
| `results/exploratory.csv` | result |
| `results/facts.txt` | result |
| `results/halfwidth-at-anticipated.csv` | result |
| `results/protocol.sha256` | result |
| `results/raw-cells.csv` | result |
| `results/run-record-final.json` | result |
| `results/run-record.json` | result |
| `results/scope-ap-interval.json` | result |
| `results/scope-values.json` | result |
| `results/summary.csv` | result |
| `results/tables.md` | result |
| `scope_ap_interval.js` | script |
| `scope_values.js` | script |
| `simulate.R` | script |
| `summary.md` | the results, written by the scripts |
| `verify_implementations.R` | script |
| `logs/README.md` | where the scripts write their logs |

Left out of this repository (the archive keeps them):

- The run logs of the development machine (they name its folders): `logs/exploratory.log`, `logs/proc.log`, `logs/report.log`, `logs/scope_ap_interval.log`, `logs/scope_values.log`, `logs/simulate-2026-12-01.log`, `logs/simulate-93.36.log`, `logs/simulate-natural.log`, `logs/simulate-r6.log`, `logs/simulate.log`, `logs/verify.log`
- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `make_sup_tables.py`
- The registered protocol: it names a ticket of the development tracker: `protocol.md`

## Published methods and values it relies on

- DeLong ER, DeLong DM, Clarke-Pearson DL. Comparing the areas under two or more correlated receiver operating characteristic curves: a nonparametric approach. *Biometrics*. 1988;44(3):837-845. doi:10.2307/2531595. [https://doi.org/10.2307/2531595](https://doi.org/10.2307/2531595)
- Farrington CP, Manning G. Test statistics and sample size formulae for comparative binomial trials with null hypothesis of non-zero risk difference or non-unity relative risk. *Stat Med*. 1990;9(12):1447-1454. doi:10.1002/sim.4780091208. [https://doi.org/10.1002/sim.4780091208](https://doi.org/10.1002/sim.4780091208)
- Hanley JA, McNeil BJ. The meaning and use of the area under a receiver operating characteristic (ROC) curve. *Radiology*. 1982;143(1):29-36. doi:10.1148/radiology.143.1.7063747. [https://doi.org/10.1148/radiology.143.1.7063747](https://doi.org/10.1148/radiology.143.1.7063747)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)
- Price RM, Bonett DG. An improved confidence interval for a linear function of binomial proportions. *Comput Stat Data Anal*. 2004;45(3):449-456. doi:10.1016/S0167-9473(03)00007-0. [https://doi.org/10.1016/S0167-9473(03)00007-0](https://doi.org/10.1016/S0167-9473(03)00007-0)

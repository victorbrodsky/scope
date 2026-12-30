# Validation study (c2): weighted kappa when the grade shares or the pattern of disagreement differ from the planning table

Simulates studies of a graded output in R (100,000 per cell) whose true table departs from the table the plan was made for, to check whether the planned test keeps its type I error and how its power changes.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`scripts/c2_sim.R`, `scripts/drift_values.js`, `scripts/make_summary.py`, `scripts/paper_text.py`, `scripts/run_c2.sh`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/manifest-v93.400.tsv` (`scripts/c2_sim.R`); `freeze/verify_freeze.sh` (`scripts/run_c2.sh`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `results-93.38/README.md` | result |
| `results-93.38/drift-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/drift-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/drift-values.json` | result |
| `results/R-session.txt` | the R session of the run |
| `results/c2_check.log` | result |
| `results/c2_sim.log` | result |
| `results/cells.csv` | result |
| `results/drift-values.json` | result |
| `results/drift-values.log` | result |
| `results/implementation-checks.txt` | result |
| `results/make_summary.log` | result |
| `results/paper-text.json` | result |
| `results/paper_text.log` | result |
| `results/per-cell.csv` | result |
| `results/per-departure.csv` | result |
| `results/run-record.json` | result |
| `results/run-times.json` | result |
| `results/scope-values.json` | result |
| `results/scope-values.log` | result |
| `results/secondary-cells.csv` | result |
| `results/summary.csv` | result |
| `results/summary.json` | result |
| `results/sup-kappa-robustness.md` | result |
| `results/tables.csv` | result |
| `results/tables.json` | result |
| `results/verify-freeze.txt` | result |
| `scripts/c2_sim.R` | script |
| `scripts/drift_values.js` | script |
| `scripts/make_summary.py` | script |
| `scripts/paper_text.py` | script |
| `scripts/run_c2.sh` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- The registered protocol: it names a ticket of the development tracker and a file of the development repository that this repository does not hold and a folder of the development repository: `protocol.md`
- A development run (fewer simulated studies; the folder says it holds no results): `results-dev/DEVELOPMENT-RUN-NOT-RESULTS.txt`, `results-dev/R-session.txt`, `results-dev/c2_check.log`, `results-dev/c2_sim.log`, `results-dev/cells.csv`, `results-dev/implementation-checks.txt`, `results-dev/make_summary.log`, `results-dev/paper-text.json`, `results-dev/paper_text.log`, `results-dev/per-cell.csv`, `results-dev/per-departure.csv`, `results-dev/run-record-dev.json`, `results-dev/run-times.json`, `results-dev/scope-values.json`, `results-dev/scope-values.log`, `results-dev/summary-dev.md`, `results-dev/summary.csv`, `results-dev/summary.json`, `results-dev/sup-kappa-robustness.md`, `results-dev/tables.csv`, `results-dev/tables.json`, `results-dev/verify-freeze.txt`

## Published methods and values it relies on

- Fleiss JL, Cohen J, Everitt BS. Large sample standard errors of kappa and weighted kappa. *Psychol Bull*. 1969;72(5):323-327. doi:10.1037/h0028106. [https://doi.org/10.1037/h0028106](https://doi.org/10.1037/h0028106)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)

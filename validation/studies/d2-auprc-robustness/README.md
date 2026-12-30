# Validation study (d2): AUPRC claims when the scores do not follow the planning model

Simulates studies in R (20,000 per null cell, 10,000 per other cell) whose scores depart from the binormal planning model, to check the type I error, the power and the coverage of the AUPRC test and interval that SCOPE plans.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`scripts/d2_sim.R`, `scripts/d2_values.js`, `scripts/make_summary.py`, `scripts/paper_text.py`, `scripts/run_d2.sh`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/verify_freeze.sh` (`scripts/run_d2.sh`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `results-93.38/README.md` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/scope-values.json` | result |
| `results/R-session.txt` | the R session of the run |
| `results/cells.csv` | result |
| `results/code-checks.csv` | result |
| `results/paper-text.json` | result |
| `results/run-record.json` | result |
| `results/scope-values.json` | result |
| `results/sup-auprc-robustness.md` | result |
| `scripts/d2_sim.R` | script |
| `scripts/d2_values.js` | script |
| `scripts/make_summary.py` | script |
| `scripts/paper_text.py` | script |
| `scripts/run_d2.sh` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- The registered protocol: it names a ticket of the development tracker and a file of the development repository that this repository does not hold: `protocol.md`

## Published methods and values it relies on

- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)

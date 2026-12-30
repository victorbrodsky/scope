# Validation study (k): claims on units inside a part

Checks the plans for claims on units inside a part (for example cells or patches within a slide) against the exact clustered test and the clustered score test with the within-part correlation known: type I error and power at the parts SCOPE plans.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository: `bash validation/studies/k-clustered-units/scripts/run_all.sh`.

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/manifest-v93.400.tsv` (`scripts/make_summary_md.py`); `tables/fragments` (`scripts/k_summary.R`, `scripts/make_summary_md.py`); `test-data/scope-501-class-yield-design-effect-validation.json` (`scripts/k_summary.R`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `R-session-joint.txt` | the R session of the run |
| `R-session-more-parts.txt` | the R session of the run |
| `R-session.txt` | the R session of the run |
| `followup-566/cells-after.csv` | result |
| `followup-566/cells-before.csv` | result |
| `followup-566/make_cells.py` | script |
| `followup-566/plans-after.json` | result |
| `followup-566/plans-before.json` | result |
| `followup-566/power-after.csv` | result |
| `followup-566/power-before.csv` | result |
| `followup-566/read_plans.js` | script |
| `followup-566/run.sh` | script |
| `followup-566/sim_outside.R` | script |
| `results-93.38/README.md` | result |
| `results-93.38/followup-566/plans-after.json` | result |
| `results-93.38/methods-text.txt` | result |
| `results-93.38/scope-values.csv` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/followup-566/plans-after.json` | result |
| `results-93.39/methods-text.txt` | result |
| `results-93.39/scope-values.csv` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/followup-566/plans-after.json` | result |
| `results-93.40/methods-text.txt` | result |
| `results-93.40/scope-values.csv` | result |
| `results-93.40/scope-values.json` | result |
| `results/comparison-with-previous-run.txt` | result |
| `results/k-cells.csv` | result |
| `results/k-checks.txt` | result |
| `results/k-exact-known-rho.csv` | result |
| `results/k-headline.json` | result |
| `results/k-joint-cells.csv` | result |
| `results/k-joint.csv` | result |
| `results/k-main.csv` | result |
| `results/k-mechanisms.csv` | result |
| `results/k-more-parts-first.csv` | result |
| `results/k-more-parts.csv` | result |
| `results/k-record-54-cells.csv` | result |
| `results/k-sawtooth.csv` | result |
| `results/k-table-manuscript.md` | result |
| `results/k-tables.md` | result |
| `results/methods-text.txt` | result |
| `results/run-record-final.json` | result |
| `results/run-record.json` | result |
| `results/scope-values.csv` | result |
| `results/scope-values.json` | result |
| `results/summary.csv` | result |
| `scripts/bbtail.c` | script |
| `scripts/k_sim.R` | script |
| `scripts/k_summary.R` | script |
| `scripts/make_summary_md.py` | script |
| `scripts/run_all.sh` | script |
| `scripts/scope_values.js` | script |
| `summary.md` | the results, written by the scripts |
| `logs/README.md` | where the scripts write their logs |

Left out of this repository (the archive keeps them):

- The run logs of the development machine (they name its folders): `logs/check.log`, `logs/comparison-with-previous-run.txt`, `logs/joint.log`, `logs/main.log`, `logs/more-parts.log`, `logs/part1.log`, `logs/scope-values.log`, `logs/shlib.log`, `logs/summary.log`, `logs/tables.log`
- The registered protocol: it names a ticket of the development tracker: `protocol.md`
- Compares with the previous run in the history of the development repository: `scripts/compare_previous_run.py`
- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `scripts/make_sup_tables.py`

## Published methods and values it relies on

- Berger RL. Multiparameter hypothesis testing and acceptance sampling. *Technometrics*. 1982;24(4):295-300. doi:10.2307/1267823. [https://doi.org/10.2307/1267823](https://doi.org/10.2307/1267823)
- Chernick MR, Liu CY. The saw-toothed behavior of power versus sample size and software solutions: single binomial proportion using exact methods. *Am Stat*. 2002;56(2):149-155. doi:10.1198/000313002317572835. [https://doi.org/10.1198/000313002317572835](https://doi.org/10.1198/000313002317572835)
- Clopper CJ, Pearson ES. The use of confidence or fiducial limits illustrated in the case of the binomial. *Biometrika*. 1934;26(4):404-413. doi:10.1093/biomet/26.4.404. [https://doi.org/10.1093/biomet/26.4.404](https://doi.org/10.1093/biomet/26.4.404)
- Donner A, Klar N. Design and Analysis of Cluster Randomization Trials in Health Research. 2000.
- Genders TSS, Spronk S, Stijnen T, Steyerberg EW, Lesaffre E, Hunink MGM. Methods for calculating sensitivity and specificity of clustered data: a tutorial. *Radiology*. 2012;265(3):910-916. doi:10.1148/radiol.12120509. [https://doi.org/10.1148/radiol.12120509](https://doi.org/10.1148/radiol.12120509)
- Hu F, Schucany WR, Ahn C. Nonparametric sample size estimation for sensitivity and specificity with multiple observations per subject. *Drug Inf J*. 2010;44(5):609-616. doi:10.1177/009286151004400508. [https://doi.org/10.1177/009286151004400508](https://doi.org/10.1177/009286151004400508)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)
- Newcombe RG. Two-sided confidence intervals for the single proportion: comparison of seven methods. *Stat Med*. 1998;17(8):857-872. doi:10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E. [https://doi.org/10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E](https://doi.org/10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E)
- Rao JNK, Scott AJ. A simple method for the analysis of clustered binary data. *Biometrics*. 1992;48(2):577-585. doi:10.2307/2532311. [https://doi.org/10.2307/2532311](https://doi.org/10.2307/2532311)
- Wilson EB. Probable inference, the law of succession, and statistical inference. *J Am Stat Assoc*. 1927;22(158):209-212. doi:10.1080/01621459.1927.10502953. [https://doi.org/10.1080/01621459.1927.10502953](https://doi.org/10.1080/01621459.1927.10502953)

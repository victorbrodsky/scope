# Validation study (e): imperfect-reference designs under conditional independence

Simulates studies whose reference standard makes errors, independently of the AI given the true class, to check the coverage, the attainment of the target half-width, the bias, the type I error and the power of the designs SCOPE plans with an imperfect reference.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (`protocol.md`, as registered).

## Re-running it

From the root of the repository: `bash validation/studies/e-imperfect-reference/scripts/run_all.sh`.

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/manifest-v93.400.tsv` (`scripts/make_summary_md.py`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `R-session.txt` | the R session of the run |
| `protocol.md` | the registered protocol, byte for byte |
| `results-93.38/README.md` | result |
| `results-93.38/scope-values-source.json` | result |
| `results-93.38/scope-values.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/scope-values-source.json` | result |
| `results-93.39/scope-values.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/scope-values-source.json` | result |
| `results-93.40/scope-values.json` | result |
| `results/dgm-check.csv` | result |
| `results/exact-enumeration.csv` | result |
| `results/exploratory-size-check.csv` | result |
| `results/model-check.csv` | result |
| `results/run-record.json` | result |
| `results/scope-values-source.json` | result |
| `results/scope-values.json` | result |
| `results/sim-main.csv` | result |
| `results/sim-sensitivity.csv` | result |
| `results/sim-simultaneous.csv` | result |
| `results/summary.csv` | result |
| `results/tables.md` | result |
| `scripts/exploratory_size_check.R` | script |
| `scripts/make_summary.R` | script |
| `scripts/make_summary_md.py` | script |
| `scripts/make_tables.py` | script |
| `scripts/run_all.sh` | script |
| `scripts/scope_values.js` | script |
| `scripts/sim_imperfect_reference.R` | script |
| `summary.md` | the results, written by the scripts |
| `logs/README.md` | where the scripts write their logs |

Left out of this repository (the archive keeps them):

- The run logs of the development machine (they name its folders): `logs/comparison-with-previous-run.txt`, `logs/exploratory-size-check.log`, `logs/md5-run1.txt`, `logs/md5-run2.txt`, `logs/run-all.log`, `logs/scope-values-min.log`, `logs/scope-values-source.log`, `logs/sim-run1.log`, `logs/sim-run2.log`
- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `scripts/make_sup_tables.py`

## Published methods and values it relies on

- Dean N, Pagano M. Evaluating confidence interval methods for binomial proportions in clustered surveys. *J Surv Stat Methodol*. 2015;3(4):484-503. doi:10.1093/jssam/smv024. [https://doi.org/10.1093/jssam/smv024](https://doi.org/10.1093/jssam/smv024)
- Franco C, Little RJA, Louis TA, Slud EV. Comparative study of confidence intervals for proportions in complex sample surveys. *J Surv Stat Methodol*. 2019;7(3):334-364. doi:10.1093/jssam/smy019. [https://doi.org/10.1093/jssam/smy019](https://doi.org/10.1093/jssam/smy019)
- Gart JJ, Buck AA. Comparison of a screening test and a reference test in epidemiologic studies. II. A probabilistic model for the comparison of diagnostic tests. *Am J Epidemiol*. 1966;83(3):593-602. doi:10.1093/oxfordjournals.aje.a120610. [https://doi.org/10.1093/oxfordjournals.aje.a120610](https://doi.org/10.1093/oxfordjournals.aje.a120610)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)
- Zou GY, Donner A. Construction of confidence limits about effect measures: a general approach. *Stat Med*. 2008;27(10):1693-1702. doi:10.1002/sim.3095. [https://doi.org/10.1002/sim.3095](https://doi.org/10.1002/sim.3095)

# Validation study (b): reader-study power against simulated rating data

Simulates fully crossed reader studies (every reader reads every case with and without AI) from the Roe-Metz model and analyzes each one with the Obuchowski-Rockette F test with the Hillis degrees of freedom, as a real study would be analyzed, to check that the case counts SCOPE plans reach the power SCOPE states and that the false-positive rate of the analysis follows the rate SCOPE reports. The analysis is also checked against the R package MRMCaov.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`scripts/b_calibrate.R`, `scripts/b_design.R`, `scripts/b_diagnostic.R`, `scripts/b_equivalence.R`, `scripts/b_fill_protocol.py`, `scripts/b_lib.R`, `scripts/b_scope_page.js`, `scripts/b_scope_predict.js`, `scripts/b_simulate.R`, `scripts/b_summarise.R`, `scripts/b_write_summary.py`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/calculator-93.40/` (`scripts/b_design.R`); `freeze/calculator-93.40/pathology-ai-sample-size-calculator.html` (`scripts/b_write_summary.py`); `freeze/manifest-v93.400.tsv` (`scripts/b_design.R`, `scripts/b_write_summary.py`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `R-session.txt` | the R session of the run |
| `results-93.38/README.md` | result |
| `results-93.38/scope-function-level-cells-min.json` | result |
| `results-93.38/scope-function-level-cells-src.json` | result |
| `results-93.38/scope-function-level-solve-min.json` | result |
| `results-93.38/scope-page-plans-min.json` | result |
| `results-93.38/scope-page-plans-src.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/scope-function-level-cells-min.json` | result |
| `results-93.39/scope-function-level-cells-src.json` | result |
| `results-93.39/scope-function-level-solve-min.json` | result |
| `results-93.39/scope-page-plans-min.json` | result |
| `results-93.39/scope-page-plans-src.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/scope-function-level-cells-min.json` | result |
| `results-93.40/scope-function-level-cells-src.json` | result |
| `results-93.40/scope-function-level-solve-min.json` | result |
| `results-93.40/scope-page-plans-min.json` | result |
| `results-93.40/scope-page-plans-src.json` | result |
| `results/build-parity.csv` | result |
| `results/build-sha256.txt` | result |
| `results/calibration-components.csv` | result |
| `results/calibration-log.txt` | result |
| `results/design-cells.csv` | result |
| `results/design-log.txt` | result |
| `results/design-table.md` | result |
| `results/diagnostic-log.txt` | result |
| `results/diagnostic-numerator-denominator.csv` | result |
| `results/equivalence-log.txt` | result |
| `results/equivalence-with-mrmcaov-datasets.csv` | result |
| `results/equivalence-with-mrmcaov.csv` | result |
| `results/exact-vs-hillis.csv` | result |
| `results/fixed-readers.rds` | result |
| `results/page-min-log.txt` | result |
| `results/page-plans-input.json` | result |
| `results/page-src-log.txt` | result |
| `results/protocol-sha256.txt` | result |
| `results/reproducibility-check-comparison.csv` | result |
| `results/reproducibility-check-log.txt` | result |
| `results/reproducibility-check.csv` | result |
| `results/results-wide.csv` | result |
| `results/run-record.json` | result |
| `results/scope-function-level-cells-min.json` | result |
| `results/scope-function-level-cells-src.json` | result |
| `results/scope-function-level-solve-min.json` | result |
| `results/scope-page-plans-min.json` | result |
| `results/scope-page-plans-src.json` | result |
| `results/scope-page-plans.csv` | result |
| `results/simulation-cells.csv` | result |
| `results/simulation-log.txt` | result |
| `results/simulation-runs.csv` | result |
| `results/summary.csv` | result |
| `results/tables.md` | result |
| `scripts/b_calibrate.R` | script |
| `scripts/b_design.R` | script |
| `scripts/b_diagnostic.R` | script |
| `scripts/b_equivalence.R` | script |
| `scripts/b_fill_protocol.py` | script |
| `scripts/b_lib.R` | script |
| `scripts/b_scope_page.js` | script |
| `scripts/b_scope_predict.js` | script |
| `scripts/b_simulate.R` | script |
| `scripts/b_summarise.R` | script |
| `scripts/b_write_summary.py` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- The registered protocol: it names a folder of the development repository: `protocol.md`
- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `scripts/b_write_sup_tables.py`

## Published methods and values it relies on

- Gallas BD. One-shot estimate of MRMC variance: AUC. *Acad Radiol*. 2006;13(3):353-362. doi:10.1016/j.acra.2005.11.030. [https://doi.org/10.1016/j.acra.2005.11.030](https://doi.org/10.1016/j.acra.2005.11.030)
- Hillis SL. A comparison of denominator degrees of freedom methods for multiple observer ROC analysis. *Stat Med*. 2007;26(3):596-619. doi:10.1002/sim.2532. [https://doi.org/10.1002/sim.2532](https://doi.org/10.1002/sim.2532)
- Hillis SL, Schartz KM. Multireader sample size program for diagnostic studies: demonstration and methodology. *J Med Imaging (Bellingham)*. 2018;5(4):045503. doi:10.1117/1.JMI.5.4.045503. [https://doi.org/10.1117/1.JMI.5.4.045503](https://doi.org/10.1117/1.JMI.5.4.045503)
- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)
- Roe CA, Metz CE. Dorfman-Berbaum-Metz method for statistical analysis of multireader, multimodality receiver operating characteristic data: validation with computer simulation. *Acad Radiol*. 1997;4(4):298-303. doi:10.1016/S1076-6332(97)80032-3. [https://doi.org/10.1016/S1076-6332(97)80032-3](https://doi.org/10.1016/S1076-6332(97)80032-3)
- Smith BJ, Hillis SL. Multi-reader multi-case analysis of variance software for diagnostic performance comparison of imaging modalities. *Proc SPIE Int Soc Opt Eng*. 2020;11316:113160K. doi:10.1117/12.2549075. [https://doi.org/10.1117/12.2549075](https://doi.org/10.1117/12.2549075)

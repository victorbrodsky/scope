# Validation study (p): census of the Study design pathways

Walks every reachable combination of the Study design radio buttons in a headless browser at the default inputs, counts the pathways, assigns each one its calculation engine, and checks that every pathway returns a count or a stated reason, identically on both builds, on a fresh page and after a saved plan is reopened.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository, run the scripts of this folder in the order its `summary.md` and its protocol give (`analyze.py`, `build_tables.py`, `census_lib.js`, `consistency_check.py`, `correction_note_check.js`, `design_texts.js`, `dump_radios.js`, `fresh_check.js`, `hidden_radio_check.js`, `make_clean_targets.py`, `make_leaf_targets.py`, `make_refresh_targets.py`, `make_sample.py`, `record_builds.py`, `refresh_round.py`, `refresh_rows.sh`, `release-build-check/compare.py`, `reopen_check.js`, `summarize_apply.py`, `walk.js`, `write_summary.py`).

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/calculator-93.40/` (`refresh_round.py`); `freeze/rounds/manifest-` (`refresh_round.py`); `test-suite/tools/param_sweep.js` (`summarize_apply.py`, `write_summary.py`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `README.original.md` | this study's own notes |
| `analyze.py` | script |
| `build-comparison.csv` | result |
| `build_tables.py` | script |
| `census-stats.json` | result |
| `census_lib.js` | script |
| `consistency-check.json` | result |
| `consistency-failures.csv` | result |
| `consistency_check.py` | script |
| `correction_note_check.js` | script |
| `design_texts.js` | script |
| `dump_radios.js` | script |
| `engine-check.csv` | result |
| `fresh_check.js` | script |
| `hidden_radio_check.js` | script |
| `leaf-product.csv` | result |
| `make_clean_targets.py` | script |
| `make_leaf_targets.py` | script |
| `make_refresh_targets.py` | script |
| `make_sample.py` | script |
| `non-ok-pathways.csv` | result |
| `pathway-census.csv` | result |
| `pathway-counts.csv` | result |
| `raw/analysis.txt` | result |
| `raw/apply-only-summary.json` | result |
| `raw/builds-read-r6.json` | result |
| `raw/builds-read-r937.json` | result |
| `raw/builds-read-r937f.json` | result |
| `raw/builds-read-r938.json` | result |
| `raw/builds-read-r939.json` | result |
| `raw/builds-read-r940.json` | result |
| `raw/builds-read-r940f.json` | result |
| `raw/builds-read.json` | result |
| `raw/clean-signatures-chart.json` | result |
| `raw/clean-signatures-correction.json` | result |
| `raw/correction-note-index.json` | result |
| `raw/correction-note.log` | result |
| `raw/design-texts-index.json` | result |
| `raw/design-texts.log` | result |
| `raw/fresh-check-index.json` | result |
| `raw/fresh-check.log` | result |
| `raw/hidden-radio-check-index.json` | result |
| `raw/hidden-radio-check.log` | result |
| `raw/leaf-missing-signatures.json` | result |
| `raw/r6-logs/analyze.log` | result |
| `raw/r6-logs/apply-only.log` | result |
| `raw/r6-logs/build_tables-1.log` | result |
| `raw/r6-logs/build_tables-2.log` | result |
| `raw/r6-logs/build_tables-3.log` | result |
| `raw/r6-logs/consistency.log` | result |
| `raw/r6-logs/correction-note.log` | result |
| `raw/r6-logs/design-texts.log` | result |
| `raw/r6-logs/fresh-check.log` | result |
| `raw/r6-logs/hidden-radio.log` | result |
| `raw/r6-logs/make_sup_tables.log` | result |
| `raw/r6-logs/reopen-check.log` | result |
| `raw/r6-logs/summarize-apply.log` | result |
| `raw/r6-logs/walk-minified.log` | result |
| `raw/r6-logs/walk-readable.log` | result |
| `raw/r6-logs/walk-widened.log` | result |
| `raw/r6-logs/write_summary.log` | result |
| `raw/r6-refresh.json` | result |
| `raw/r6-signatures-readable.json` | result |
| `raw/r6-signatures-widened.json` | result |
| `raw/r6-signatures.json` | result |
| `raw/r937-logs/apply-only.log` | result |
| `raw/r937-logs/correction-note.log` | result |
| `raw/r937-logs/design-texts.log` | result |
| `raw/r937-logs/fresh-check.log` | result |
| `raw/r937-logs/hidden-radio.log` | result |
| `raw/r937-logs/reopen-check.log` | result |
| `raw/r937-logs/summarize-apply.log` | result |
| `raw/r937-logs/walk-min.log` | result |
| `raw/r937-logs/walk-readable.log` | result |
| `raw/r937-refresh.json` | result |
| `raw/r937f-logs/walk-min.log` | result |
| `raw/r937f-logs/walk-readable.log` | result |
| `raw/r937f-refresh.json` | result |
| `raw/r938-refresh.json` | result |
| `raw/r939-refresh.json` | result |
| `raw/r940-refresh.json` | result |
| `raw/r940f-refresh.json` | result |
| `raw/radios-default.json` | result |
| `raw/reopen-check-index.json` | result |
| `raw/reopen-check.log` | result |
| `raw/rounds.json` | result |
| `raw/sample-signatures-nonok-rest.json` | result |
| `raw/sample-signatures.json` | result |
| `raw/walk-minified-clean-chart.jsonl.gz` | result |
| `raw/walk-minified-clean-chart.log` | result |
| `raw/walk-minified-clean-correction.jsonl.gz` | result |
| `raw/walk-minified-clean-correction.log` | result |
| `raw/walk-minified-leaf.jsonl.gz` | result |
| `raw/walk-minified-leaf.log` | result |
| `raw/walk-minified-r6-widened.jsonl` | result |
| `raw/walk-minified-r6.jsonl` | result |
| `raw/walk-minified-r937.jsonl.gz` | result |
| `raw/walk-minified-r937f.jsonl.gz` | result |
| `raw/walk-minified-r938.jsonl.gz` | result |
| `raw/walk-minified-r939.jsonl.gz` | result |
| `raw/walk-minified-r940.jsonl.gz` | result |
| `raw/walk-minified-r940f.jsonl.gz` | result |
| `raw/walk-minified-refresh.jsonl.gz` | result |
| `raw/walk-minified.jsonl.gz` | result |
| `raw/walk-minified.log` | result |
| `raw/walk-readable-r6.jsonl` | result |
| `raw/walk-readable-r937.jsonl` | result |
| `raw/walk-readable-r937f.jsonl` | result |
| `raw/walk-readable-r938.jsonl` | result |
| `raw/walk-readable-r939.jsonl` | result |
| `raw/walk-readable-r940.jsonl` | result |
| `raw/walk-readable-r940f.jsonl` | result |
| `raw/walk-readable-sample.jsonl.gz` | result |
| `raw/walk-readable-sample.log` | result |
| `record_builds.py` | script |
| `refresh_round.py` | script |
| `refresh_rows.sh` | script |
| `release-build-check/compare.py` | script |
| `release-build-check/primary-signatures.json` | result |
| `release-build-check/release-build-check.csv` | result |
| `release-build-check/walk.jsonl.gz` | result |
| `reopen_check.js` | script |
| `results/run-record-final.json` | result |
| `results/run-record.json` | result |
| `study-design-radios.csv` | result |
| `summarize_apply.py` | script |
| `summary.md` | the results, written by the scripts |
| `walk.js` | script |
| `write_summary.py` | script |

Left out of this repository (the archive keeps them):

- Writes the supplementary-table fragments of the article (tables/), which this repository does not hold: `make_sup_tables.py`
- The registered protocol: it names a ticket of the development tracker and a file of the development repository that this repository does not hold: `protocol.md`

## Published methods and values it relies on

- Boyd K, Eng KH, Page CD. Area under the precision-recall curve: point estimates and confidence intervals. *Machine Learning and Knowledge Discovery in Databases: European Conference, ECML PKDD 2013, Proceedings, Part III*. 2013:451-466. doi:10.1007/978-3-642-40994-3_29. [https://doi.org/10.1007/978-3-642-40994-3_29](https://doi.org/10.1007/978-3-642-40994-3_29)
- Carkeet A. Exact parametric confidence intervals for Bland-Altman limits of agreement. *Optom Vis Sci*. 2015;92(3):e71-e80. doi:10.1097/OPX.0000000000000513. [https://doi.org/10.1097/OPX.0000000000000513](https://doi.org/10.1097/OPX.0000000000000513)
- Clopper CJ, Pearson ES. The use of confidence or fiducial limits illustrated in the case of the binomial. *Biometrika*. 1934;26(4):404-413. doi:10.1093/biomet/26.4.404. [https://doi.org/10.1093/biomet/26.4.404](https://doi.org/10.1093/biomet/26.4.404)
- Cohen J. Weighted kappa: nominal scale agreement with provision for scaled disagreement or partial credit. *Psychol Bull*. 1968;70(4):213-220. doi:10.1037/h0026256. [https://doi.org/10.1037/h0026256](https://doi.org/10.1037/h0026256)
- Farrington CP, Manning G. Test statistics and sample size formulae for comparative binomial trials with null hypothesis of non-zero risk difference or non-unity relative risk. *Stat Med*. 1990;9(12):1447-1454. doi:10.1002/sim.4780091208. [https://doi.org/10.1002/sim.4780091208](https://doi.org/10.1002/sim.4780091208)
- Figueroa RL, Zeng-Treitler Q, Kandula S, Ngo LH. Predicting sample size required for classification performance. *BMC Med Inform Decis Mak*. 2012;12(1):8. doi:10.1186/1472-6947-12-8. [https://doi.org/10.1186/1472-6947-12-8](https://doi.org/10.1186/1472-6947-12-8)
- Fisher RA. On the “probable error” of a coefficient of correlation deduced from a small sample. *Metron*. 1921;1:3-32. [https://hdl.handle.net/2440/15169](https://hdl.handle.net/2440/15169)
- Gart JJ, Buck AA. Comparison of a screening test and a reference test in epidemiologic studies. II. A probabilistic model for the comparison of diagnostic tests. *Am J Epidemiol*. 1966;83(3):593-602. doi:10.1093/oxfordjournals.aje.a120610. [https://doi.org/10.1093/oxfordjournals.aje.a120610](https://doi.org/10.1093/oxfordjournals.aje.a120610)
- Golub GH, Welsch JH. Calculation of Gauss quadrature rules. *Math Comput*. 1969;23(106):221-230. doi:10.1090/S0025-5718-69-99647-1. [https://doi.org/10.1090/S0025-5718-69-99647-1](https://doi.org/10.1090/S0025-5718-69-99647-1)
- Hanley JA, McNeil BJ. A method of comparing the areas under receiver operating characteristic curves derived from the same cases. *Radiology*. 1983;148(3):839-843. doi:10.1148/radiology.148.3.6878708. [https://doi.org/10.1148/radiology.148.3.6878708](https://doi.org/10.1148/radiology.148.3.6878708)
- Hillis SL. A comparison of denominator degrees of freedom methods for multiple observer ROC analysis. *Stat Med*. 2007;26(3):596-619. doi:10.1002/sim.2532. [https://doi.org/10.1002/sim.2532](https://doi.org/10.1002/sim.2532)
- Hsieh FY, Lavori PW. Sample-size calculations for the Cox proportional hazards regression model with nonbinary covariates. *Control Clin Trials*. 2000;21(6):552-560. doi:10.1016/S0197-2456(00)00104-5. [https://doi.org/10.1016/S0197-2456(00)00104-5](https://doi.org/10.1016/S0197-2456(00)00104-5)
- McNemar Q. Note on the sampling error of the difference between correlated proportions or percentages. *Psychometrika*. 1947;12(2):153-157. doi:10.1007/BF02295996. [https://doi.org/10.1007/BF02295996](https://doi.org/10.1007/BF02295996)
- Meng XL, Rosenthal R, Rubin DB. Comparing correlated correlation coefficients. *Psychol Bull*. 1992;111(1):172-175. doi:10.1037/0033-2909.111.1.172. [https://doi.org/10.1037/0033-2909.111.1.172](https://doi.org/10.1037/0033-2909.111.1.172)
- Newcombe RG. Two-sided confidence intervals for the single proportion: comparison of seven methods. *Stat Med*. 1998;17(8):857-872. doi:10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E. [https://doi.org/10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E](https://doi.org/10.1002/(SICI)1097-0258(19980430)17:8<857::AID-SIM777>3.0.CO;2-E)
- Newcombe RG. Confidence intervals for an effect size measure based on the Mann–Whitney statistic. Part 2: asymptotic methods and evaluation. *Stat Med*. 2006;25(4):559-573. doi:10.1002/sim.2324. [https://doi.org/10.1002/sim.2324](https://doi.org/10.1002/sim.2324)
- Obuchowski NA, Rockette HE. Hypothesis testing of diagnostic accuracy for multiple readers and multiple tests: an ANOVA approach with dependent observations. *Commun Stat Simul Comput*. 1995;24(2):285-308. doi:10.1080/03610919508813243. [https://doi.org/10.1080/03610919508813243](https://doi.org/10.1080/03610919508813243)
- Obuchowski NA. Sample size calculations in studies of test accuracy. *Stat Methods Med Res*. 1998;7(4):371-392. doi:10.1177/096228029800700405. [https://doi.org/10.1177/096228029800700405](https://doi.org/10.1177/096228029800700405)
- Olsson U. Maximum likelihood estimation of the polychoric correlation coefficient. *Psychometrika*. 1979;44(4):443-460. doi:10.1007/BF02296207. [https://doi.org/10.1007/BF02296207](https://doi.org/10.1007/BF02296207)
- Pencina MJ, D'Agostino RB, D'Agostino RB, Vasan RS. Evaluating the added predictive ability of a new marker: from area under the ROC curve to reclassification and beyond. *Stat Med*. 2008;27(2):157-172. doi:10.1002/sim.2929. [https://doi.org/10.1002/sim.2929](https://doi.org/10.1002/sim.2929)
- Price RM, Bonett DG. An improved confidence interval for a linear function of binomial proportions. *Comput Stat Data Anal*. 2004;45(3):449-456. doi:10.1016/S0167-9473(03)00007-0. [https://doi.org/10.1016/S0167-9473(03)00007-0](https://doi.org/10.1016/S0167-9473(03)00007-0)
- Riley RD, Debray TPA, Collins GS, et al. Minimum sample size for external validation of a clinical prediction model with a binary outcome. *Stat Med*. 2021;40(19):4230-4251. doi:10.1002/sim.9025. [https://doi.org/10.1002/sim.9025](https://doi.org/10.1002/sim.9025)
- Riley RD, Collins GS, Ensor J, et al. Minimum sample size calculations for external validation of a clinical prediction model with a time-to-event outcome. *Stat Med*. 2022;41(7):1280-1295. doi:10.1002/sim.9275. [https://doi.org/10.1002/sim.9275](https://doi.org/10.1002/sim.9275)
- Schuirmann DJ. A comparison of the two one-sided tests procedure and the power approach for assessing the equivalence of average bioavailability. *J Pharmacokinet Biopharm*. 1987;15(6):657-680. doi:10.1007/BF01068419. [https://doi.org/10.1007/BF01068419](https://doi.org/10.1007/BF01068419)
- Shieh G. The appropriateness of Bland-Altman’s approximate confidence intervals for limits of agreement. *BMC Med Res Methodol*. 2018;18(1):45. doi:10.1186/s12874-018-0505-y. [https://doi.org/10.1186/s12874-018-0505-y](https://doi.org/10.1186/s12874-018-0505-y)
- Staquet M, Rozencweig M, Lee YJ, Muggia FM. Methodology for the assessment of new dichotomous diagnostic tests. *J Chronic Dis*. 1981;34(12):599-610. doi:10.1016/0021-9681(81)90059-X. [https://doi.org/10.1016/0021-9681(81)90059-X](https://doi.org/10.1016/0021-9681(81)90059-X)
- Uno H, Cai T, Pencina MJ, D'Agostino RB, Wei LJ. On the C-statistics for evaluating overall adequacy of risk prediction procedures with censored survival data. *Stat Med*. 2011;30(10):1105-1117. doi:10.1002/sim.4154. [https://doi.org/10.1002/sim.4154](https://doi.org/10.1002/sim.4154)
- Wilson EB. Probable inference, the law of succession, and statistical inference. *J Am Stat Assoc*. 1927;22(158):209-212. doi:10.1080/01621459.1927.10502953. [https://doi.org/10.1080/01621459.1927.10502953](https://doi.org/10.1080/01621459.1927.10502953)
- Zou GY, Donner A. Construction of confidence limits about effect measures: a general approach. *Stat Med*. 2008;27(10):1693-1702. doi:10.1002/sim.3095. [https://doi.org/10.1002/sim.3095](https://doi.org/10.1002/sim.3095)

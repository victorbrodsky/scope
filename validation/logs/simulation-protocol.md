# Protocol of the stand-alone simulation and enumeration studies and of the supplementary figures

Date: 2026-11-26 (the design of 2026-11-22, amended before the runs of 2026-11-25 and before the runs of 2026-11-26, before the re-reading of the build of that date on 2026-11-26, and before the re-reading of the build under test on 2026-11-27; the amendments are sections 13 to 16). Build under test: SCOPE 93.36 (tag `v93.360`, runtime `SCOPE_VERSION` "93.360"; SHA-256 of the readable build `c52e3de78c62f361183569cbd7ce03bb529e9cee39c7358c7a128cc51d4471ba`, as in `freeze/manifest-v93.360.tsv`, commit cf107246). The scripts read the readable build, `pathology-ai-sample-size-calculator.html`; the SHA-256 of the file each script measured is written to `results/simulation-run-record.json`. Every script is run from the repository root. Simulations use at most two processor cores; their results do not depend on the number of cores (fixed seeds, fixed random-number streams).

Each study below states its aim, data-generating mechanism, estimand, method (the analysis that SCOPE names for the design, at the count SCOPE plans), performance measures, number of simulated studies, seeds and criterion. A simulated rate is reported with its Monte Carlo standard error, √(p(1 − p)/B); exact enumeration carries numerical tolerance only. Results that miss a criterion are kept and reported. Analyses added after looking at results are listed in the last section and labeled exploratory.

## 1. A precision plan for a proportion (exact enumeration)

- *Aim:* a plan for a stated half-width of a Wilson interval promises an interval of that width. How often does the planned study cover the true value, and how often does it reach the half-width?
- *Designs:* (a) 12 plans: anticipated proportion 0.50, 0.80, 0.95, 0.99 × target half-width 0.025, 0.05, 0.10 (script `scripts/reference9334.R` of the comparison layer; result `results/wilson-oc.csv`). (b) 50 plans: anticipated proportion 0.50 to 0.99 in steps of 0.01, half-width 0.05 (script `scripts/figures9334.R`; result `results/wilson-dense.csv`). The planned count is SCOPE's (`_v9308_wilsonHalfWidthN`, rounded up), read from the page by `scripts/browser9334.js`.
- *Method:* the 95% Wilson interval (`binom::binom.confint`, method "wilson") of every possible outcome 0 to n.
- *Estimands:* the probability that the interval contains the true proportion (coverage), and the probability that its half-width is at most the target (a tolerance of 10^−12 is added to the target), both summed over the binomial distribution at the anticipated proportion. For two endpoints planned alike (sensitivity and specificity) the probability that both half-widths are met is the square.
- *Criterion:* none; the study is descriptive. The values are exact (no Monte Carlo error).

## 2. The exact test of a proportion (enumeration and simulation)

- *Aim:* do the exact binomial designs SCOPE returns have the type I error and the power they state?
- *Designs:* null value 0.70 or 0.90 × difference 0.03 or 0.05 × target power 0.80 or 0.90 (8 designs), one-sided α 0.025. The count n and the rejection threshold c are SCOPE's (`_v9276_designOneSampleBinomial`, test "exact").
- *Data-generating mechanism:* binomial counts with n cases at the null value and at the alternative.
- *Method:* reject when at least c cases are correct.
- *Performance measures:* exact type I error and power (binomial tails); the same from 100,000 simulated studies per design and condition, seed 20261118 (`scripts/reference9334.R`; result `results/binomial-simulation.csv`).
- *Criteria:* every exact type I error is at most 0.025; every exact power is at least its target; every simulated value lies within 3 Monte Carlo standard errors of the exact value.

## 3. Reader studies: the power of the planned analysis, by numerical integration and by simulation

Script `scripts/v9334_exact_power_sim.js`; result `results/v9334-exact-power-check.csv`.

- *Aims:* (i) Is the power that SCOPE computes for the planned Obuchowski-Rockette / Hillis analysis (its default for every number of random readers: an integral over the sampling distributions of the quantities the analysis estimates) the rejection rate of that analysis in simulated studies, and is the false-positive rate SCOPE reports with it right? (ii) Does a study of the count SCOPE plans by default reach the target power of 0.80? (iii) How far short is a study of the count the Hillis approximation gives?
- *What SCOPE names:* "the exact power of the planned Obuchowski-Rockette / Hillis analysis". Exact means numerical integration under the stated model. It does not make the analysis a test of exactly the nominal level; the attained (model-based) false-positive rate is reported with every count. By default SCOPE plans the smallest count at which this power reaches the target, searched from the count of the Hillis approximation in either direction, so the default count can lie above or below the Hillis count.
- *Data-generating mechanism:* the Obuchowski-Rockette model for the reader-level figures of merit of two reading conditions. Reader-by-condition effects are normal with variance σ²_TR (reader-nested design: reader effects within condition, variance σ²_R + σ²_TR). Case-level errors are multivariate normal with the Obuchowski-Rockette covariance pattern (variance σ²_ε, Cov1 same reader and different condition, Cov2 different readers and same condition, Cov3 different readers and different conditions), scaled by c/n from the pilot case count c to the study count n. The study's estimate of the case covariance matrix is a Wishart draw with n − 1 degrees of freedom (Bartlett decomposition); it is independent of the reader means, as under the normal model.
- *Method (the planned analysis):* in each simulated study, the Obuchowski-Rockette F statistic with Ĉov2 and Ĉov3 the pattern averages of the estimated matrix, the denominator MS(T×R) + J·max(Ĉov2 − Ĉov3, 0) (the design-specific forms for the split-plot, case-nested and reader-nested designs), and the Hillis denominator degrees of freedom recomputed from the study's own mean square and denominator; rejection at the two-sided 0.05 level. The critical value is the F quantile at real-valued degrees of freedom; SCOPE's interpolation of it is compared with R `qf` in `logs/simulation-fcrit-check.txt`.
- *Scenarios (42 rows; rows 0 to 11 are the points with which this study was first specified and keep their seeds):*
  - Van Dyke et al pilot components as published by Hillis and Schartz (their Figure 9 inputs: σ²_TR 0.00020040, σ²_ε 0.00080229, Cov1 to Cov3 0.00034661, 0.00034407, 0.00023903, 114 pilot cases, difference in the area under the curve 0.05), fully crossed design, 4 to 12 readers: at the count of the Hillis approximation and at the count SCOPE plans by default, for every number of readers (a count that both methods return is simulated once);
  - the same components, four readers, other designs: paired split-plot with two blocks, case-nested within test, reader-nested with σ²_R 0.00005, and fully crossed with ρ2 = ρ3 = 0.30: at the Hillis count and at the default count where a count exists, and at the fixed counts 600, 400 and 300 of the first design;
  - a fixture on a residual scale (σ²_TR 0.04, σ²_ε 0.25, ρ1 0, ρ2 0.36, ρ3 0, 50 pilot cases, difference 1 unit), 4, 6 and 10 readers, at the Hillis count and at the default count;
  - the reader-nested design at the inputs of Figure 15 of Hillis and Schartz (the Van Dyke components with σ²_R 0.001535): the four published program counts (7, 8, 9, 10 readers per condition at 749, 261, 172, 135 cases), and the Hillis and default counts SCOPE plans with 12 and 15 readers per condition.
  A row whose count equals that of an earlier row is not simulated twice. The counts are returned by SCOPE's solver (`_v9276_orHillisSolveN` with `powerMethod` "hillis" or "exact"), read from the page source by `scripts/scope_source.js`; the counts of the fully crossed Van Dyke rows are also compared with those the comparison layer read in Chromium (`results/browser9334c.json`). In a design read in blocks the count is the solver's count rounded up to whole blocks, as the page recruits it (paired split-plot with G blocks: a multiple of G; case-nested within test: a multiple of 2, one half per reading condition), so that every simulated study has a whole number of cases in each block; the solver's own count is recorded beside it. The page also rounds a reader study to whole cases per class, which depends on the case mix and is outside this model.
- *Estimands and performance measures:* the rejection probability at the planned effect (power) and at no effect (false-positive rate), each from 200,000 simulated studies; Monte Carlo standard error at most 0.0011 for power and about 0.0005 for the false-positive rate.
- *Seeds:* mulberry32; power 20261121 + 2 × row, false-positive rate 20261121 + 2 × row + 1 (rows numbered from 0 in the order of the result file).
- *Criteria:*
  1. *Agreement.* Each value SCOPE computes by integration (power and false-positive rate, every row) lies within 3 Monte Carlo standard errors of the simulated value. With about 80 comparisons, one value beyond 3 standard errors has a probability of about 0.2 under perfect agreement, so a row with a value beyond 3 standard errors is simulated a second time with the seeds 20270101 + 2 × row (and + 1), and both runs are reported; agreement fails if the second run is also beyond 3 standard errors on the same side.
  2. *The default plan.* At every count SCOPE plans by default, the power by integration is at least 0.80 and the simulated power is not below 0.80 by more than 3 Monte Carlo standard errors.
  3. *The Hillis approximation* (descriptive): the power by integration and the simulated power at its count, against the 0.80 it promises.
  4. *False-positive rate* (descriptive against the nominal 0.05): the model-based rate and the simulated rate at every count.
  5. *Reproducibility:* the simulated values of every row whose count is the one simulated on 2026-11-22 equal those of that run to the last digit (same count, same seeds, same generator); rows 0 to 11 also equal the first run of these points.

## 4. The reader-nested design with rating data (Roe and Metz model)

Script `scripts/v9332_nested_sim.R`; result `results/v9332-nested-roemetz.csv` (components of the calibration in `results/v9332-nested-roemetz-components.csv`).

- *Aim:* SCOPE's variance of the difference between two independent groups of readers gives half the noncentrality that reproduces the published program output of Figure 15 of Hillis and Schartz. Which prediction do simulated rating studies follow, and does the test keep its level?
- *Data-generating mechanism:* Roe and Metz ratings. Each case has a rating under each condition from each of that condition's r readers: truth × (μ_i + reader effect, SD 0.25) + case effect (variance 0.30) + condition-by-case effect (0.20) + reader-by-case effect (0.20) + error (0.30); μ1 = 1.40, μ2 = 1.80 under the alternative and 1.40 under the null; half of the cases are positive. Different readers read under the two conditions.
- *Method:* the area under the curve of each reader (trapezoidal), jackknife covariances of the 2r reader-level estimates, and the reader-nested Obuchowski-Rockette test F = d̂² / [(2/r)(MS_R(T) + r·max(Ĉov2 − Ĉov3, 0))] with Hillis degrees of freedom 2(r − 1)(denominator / MS_R(T))², two-sided level 0.05.
- *Design:* r = 5, 10, 20 readers per condition × 100, 300, 1,000 cases (9 cells); 2,000 simulated studies per cell under the alternative and under the null. The Obuchowski-Rockette components of the generator are calibrated in 3,000 pilot studies with 10 readers per condition and 200 cases.
- *Predictions compared:* (a) SCOPE's default, the power of the planned analysis by numerical integration, and its model-based false-positive rate (SCOPE's functions from the page source, at the calibrated components); (b) the Hillis approximation of the same model, computed in R and by SCOPE (the two must agree to 10^−9); (c) the formula with twice the noncentrality, which reproduces the published Figure 15 counts.
- *Seeds and streams:* L'Ecuyer-CMRG, seed 20261119; ten fixed streams, as in the first run of this study (the schedule of `parallel::mclapply` with ten workers), run two at a time. The simulated values must therefore equal those of the first run to the last digit.
- *Criteria:* (1) the simulated type I error lies within 3 Monte Carlo standard errors (0.015) of 0.05 in every cell; (2) the simulated power lies within 0.03 of SCOPE's default prediction in every cell; (3) descriptive: the difference between the simulated power and the doubled-noncentrality formula. The criteria were fixed before this run; the design is that of the first run.

## 5. Fixed readers and reader-nested counts: independent R formulas and model simulation

Script `scripts/v9330_fixed_nested_tables.R`; results `results/v9330-fixed-readers-vandyke.csv`, `results/v9330-fixed-readers-simulation.csv`, `results/v9330-nested-random-vandyke.csv`.

- *Aim:* an R implementation written from the formulas of Hillis and Schartz (fixed readers, their model M2; the reader-nested design with random and with fixed readers) must return the counts SCOPE returns, for 3 to 10 readers (fixed readers; the published Figure 10) and for 3 to 30 readers per condition (reader-nested, Hillis approximation). SCOPE's default counts for the reader-nested design (the power of the planned analysis) are recorded beside the approximation.
- *Simulation:* fixed readers, 5 and 10 readers, factorial and reader-nested: reader-level figures of merit from the Obuchowski-Rockette model with fixed reader effects, the chi-square test with known case covariances (the analysis of model M2 as SCOPE sizes it), 20,000 simulated studies per design and condition, seed 479.
- *Criteria:* the R counts equal SCOPE's counts (Hillis approximation for random readers) for every number of readers, and the eight published Figure 10 counts; each simulated type I error and power lies within 3 Monte Carlo standard errors of the stated value.

## 6. The reader-nested design of the binned measurement reader study

Script `scripts/v9332_binned_nested_sim.js`; result `results/v9332-binned-nested-sim.json`.

- *Aim:* does the reader-nested design of an Assistive reader study on a measurement reported in two ranges reach the power SCOPE states, and does the test have the false-positive rate SCOPE reports?
- *Plans (read from the page in Chromium, default inputs otherwise):* Assistive, Continuous output in bins, reader-case design reader-nested; readers per condition and reader spread CV_MAE: (20, 0.08), (30, 0.08), (30, 0.04), (12, 0.04). For each plan the script reads the cohort, the cases and the model components of the binding bin, the power and the model-based false-positive rate SCOPE states for that bin's claim, the power method, and the sentence of the methods paragraph that names the analysis.
- *Data-generating mechanism:* for the binding bin, reader-level mean absolute errors from the Obuchowski-Rockette model with the bin's components (reader variance within condition σ²_R + σ²_TR; case-level errors with variance σ²_ε·c/n, Cov2 within a condition and Cov3 across conditions), and the study's estimate of the case covariance matrix as a Wishart draw with n − 1 degrees of freedom.
- *Method:* the reader-nested Obuchowski-Rockette test with the estimated Ĉov2 − Ĉov3 (truncated at 0) and Hillis degrees of freedom recomputed in each study, at the two-sided level per bin that the page uses.
- *Performance measures:* power and false-positive rate from 20,000 simulated studies per plan and condition; seeds 12345 + 2 × row (power) and + 1 (false-positive rate).
- *Criteria:* each simulated power lies within 3 Monte Carlo standard errors of the power SCOPE states and is not below 0.80 by more than 3 standard errors; each simulated false-positive rate lies within 3 standard errors of the rate SCOPE reports.

## 7. The C-statistic criterion under censoring

Script `scripts/v9330_cstat_tte_sim.R`; result `results/v9330-cstat-tte-simulation.csv`.

- *Aim:* SCOPE applies the C-statistic precision criterion of Riley et al (their equation 11, with the standard error of Newcombe), derived for a binary outcome, to the patients whose status at the horizon is observed. How precise is the time-dependent area under the curve of the planned cohort under censoring?
- *Data-generating mechanism:* linear predictor normal with variance 0.55 or 1.75; exponential event times with hazard λ0·exp(linear predictor), 18% of patients with the event by the horizon; independent exponential censoring so that 0%, 10% or 30% of patients are censored before the horizon and before their event (6 settings).
- *Planned count:* the count for a 95% interval of half-width 0.05 at the true time-dependent area under the curve (found by simulation of 400,000 patients) and event share 0.18, divided by one minus the censored share. The count must equal SCOPE's (`_v9330_cstatN`, from the page source).
- *Methods:* the area under the curve at the horizon among patients with observed status, and the estimator weighted by the inverse probability of censoring (Kaplan-Meier weights).
- *Performance measures:* the standard deviation and the bias of each estimator over 2,000 simulated cohorts per setting; the ratio of the standard deviation to the planned standard error. The standard error of a ratio of this kind is about 1.6% of its value (2,000 cohorts).
- *Seeds and streams:* L'Ecuyer-CMRG, seed 478, ten fixed streams run two at a time, as in the first run of this study; the values must equal those of the first run.
- *Criterion:* the realized standard deviation of the weighted estimator is at most 1.05 times the planned standard error in every setting (the plan does not understate the uncertainty), and each bias is at most 0.005 in absolute value.

## 8. Monitoring charts for units inside a part

Values `results/browser9334c.json` (`charts`), computed by `scripts/browser9334c.js` of the comparison layer in Chromium; table `tables/sup-part-charts.md`.

- *Aim:* does a chart that reads one observation per part have the run lengths SCOPE's Markov chains state?
- *Design:* 13 units of the monitored class per part; sensitivity 0.95 in control and 0.90 after the drift; within-part correlation 0.02, 0.10, 0.40; cumulative sum, exponentially weighted moving average (λ 0.10) and Shiryaev-Roberts detector, each calibrated to 730 parts.
- *Performance measures:* the average run length in control and after the drift, from 20,000 seeded runs each (seed 20251121), against SCOPE's value.
- *Criterion:* every simulated average run length lies within 3 Monte Carlo standard errors of SCOPE's value.

## 9. Splitting a fixed number of cases among claims

Values `results/browser9334.json` (`budget`, `budget4`), computed by `scripts/browser9334.js`; written to `results/v9332-budget-allocator.csv` and drawn by `scripts/figures9334.R`.

- *Aim:* does SCOPE's allocator find the split of a fixed budget that makes the weakest claim as strong as possible?
- *Design:* exact one-sided binomial claims (α 0.025, margin 0.05 below the true sensitivity, at least 30 cases per claim); three claims (0.95, 0.92, 0.88; 25 budgets from 300 to 1,500 in steps of 50) and four claims (plus 0.85; 7 budgets from 300 to 600 in steps of 50).
- *Method:* SCOPE's allocator against the best split found by checking every split, and against an equal split.
- *Criterion:* at every budget the power of the weakest claim under SCOPE's split equals that of the best split (tolerance 10^−9).

## 10. Supplementary figures

Scripts `scripts/figures9334.R` (calibration slope, budget, multiplicity; also the data files `results/mrmc-dense-check.csv` and `results/wilson-dense.csv` of the main figures), `scripts/figure_s4_9334.R` (reader models), `scripts/figure_s5_9334.R` (continuous calibration), `scripts/figure_s6_9334.R` (few readers), `scripts/palette_check_9331.R`.

- Every plotted value is read from a result file of this folder; no value is typed into a figure script except published values taken from the source papers.
- *Color roles, the same in every figure:* blue with a solid line and filled circles, what SCOPE plans by default; black open marks, published values, complete enumeration or simulated studies (with 95% Monte Carlo intervals); gray, targets and nominal levels; further series (other designs, other procedures, an approximation) take vermillion, bluish green, reddish purple, orange and sky blue, each with its own line type and shape, so that no series is identified by color alone.
- *Check:* `scripts/palette_check_9331.R` computes, for the colors used together in each figure, the smallest color difference (Euclidean distance in CIELAB) under simulated deuteranopia, protanopia and tritanopia (`colorspace`) and in grayscale. Criterion: at least 10 under each simulated color-vision deficiency. Grayscale differences are reported; series close in grayscale are separated by shape or line type.
- The few-readers figure shows, for every number of readers from 4 to 12, the count of the Hillis approximation and the count SCOPE plans by default, the power by integration at both counts, and the model-based false-positive rate at the default count, with the simulated studies of section 3.

## 11. What is recorded

`results/simulation-run-record.json`: per script, the SHA-256 of the build measured, the release, the date and the program versions. `logs/`: the log of each run. The R session is appended to `logs/simulation-R-session.txt`.

## 12. Additions made after the first results of this date

These do not change a design, a seed or a criterion above. Each is labeled exploratory.

1. *Decimals of the values SCOPE computes (section 3).* The result file first carried five decimals for the three columns SCOPE computes. Two counts of the Hillis approximation have a power by integration within 0.00002 of 0.80 (reader-nested, 12 and 15 readers per condition), so these columns were written again with seven decimals. The simulated columns were not touched.
2. *Every count below the default count (exploratory; script `scripts/v9334_default_count_scan.js`, result `results/v9334-default-count-scan.csv`; design of 2026-11-25, section 13).* SCOPE finds its default count by steps and bisection from the count of the Hillis approximation, which assumes that the power does not fall back below the target once reached. To show that the count it returns is the smallest at which the power by integration reaches 0.80, the power is evaluated at every count from 2 (the smallest count with one case of each kind) to one below the default count, for every scenario of section 3 that has a default count. Enumeration; no Monte Carlo error.
3. *A larger run of one binned plan (exploratory; script `scripts/v9332_binned_nested_explore.js`, result `results/v9332-binned-nested-exploratory.json`).* In section 6 the simulated power of the plan with 30 readers per condition and CV_MAE 0.08 was 2.6 Monte Carlo standard errors below the planned power (inside the criterion). To tell chance from a bias of the calculation, that plan is simulated again with 200,000 studies and another seed (777001 + row).
4. *Page reads without simulation (section 6).* The script also records what the page returns with 6 and 10 readers per condition at CV_MAE 0.08 and with 30 fixed readers (`results/v9332-binned-nested-context.json`); the table's footnote quotes them.
5. *Processor time of the solver for the split-plot design (exploratory, reported to the developers, not a result of the paper).* The time SCOPE's solver needs for the paired split-plot design under the default power method was measured in node with the page's own functions.

## 13. Amendment of 2026-11-25 (before the runs of that date)

The build under test is SCOPE 93.36. The aims, data-generating mechanisms, analyses, seeds, numbers of simulated studies and criteria above are unchanged, with these changes of design:

1. *Section 3, default counts.* SCOPE's default count is the smallest count at which the power by integration reaches the target, searched from the count of the Hillis approximation in either direction. In the scenario with ρ2 = ρ3 = 0.30 the default count lies below the Hillis count, so the two rows of that scenario (rows 25 and 26) now have different counts and both are simulated (row 26 with its own seeds, 20261121 + 2 × 26 and + 1).
2. *Section 3, designs read in blocks.* The counts of the paired split-plot and case-nested-within-test rows are the solver's counts rounded up to whole blocks (section 3). Rows 6, 20 and 21 are simulated at the rounded counts with their own seeds; the fixed count of row 5 (600) is already whole blocks.
3. *Section 3, every other row* is simulated again with its own seeds; where the count is the same, the simulated values must equal those of 2026-11-22 to the last digit (criterion 5).
4. *Section 12, item 2* covers every count from 2 to one below the default count, in every scenario with a default count (the split-plot scenario included), instead of the counts between the Hillis count and the default count; in a design read in blocks it records the smallest count of any size and the smallest whole-block count that reach the target.
5. *Sections 4 to 7 and 10* are run again unchanged on the build under test, and SCOPE's predictions and plans are read again from this build. Where the plan or count a simulation uses is the same as on 2026-11-22, its simulated values must equal those of that run to the last digit (same seeds and streams); where a plan read from the page differs, it is simulated at the new plan with the seeds of section 6.

## 14. Amendment of 2026-11-26 (before the runs of that date)

The build under test was the readable build recorded in `freeze/manifest-v93.360.tsv` of that date (commit dec0a1f9, SHA-256 `360a0494…`); `bash freeze/verify_freeze.sh` is run first. The aims, data-generating mechanisms, analyses, seeds, numbers of simulated studies and criteria above are unchanged. Every script of sections 2 to 10 and 12 is run again on this build: every count, power, false-positive rate, plan and methods sentence SCOPE returns is read again from it. Criterion 5 of section 3 and the reproducibility requirements of sections 4 to 7 apply to the run of 2026-11-25: where every value SCOPE returns for a row or plan is the same to the last digit, its simulated values must equal those of that run to the last digit (same counts, seeds, streams and generator); a row or plan whose SCOPE value differs is simulated at the new value with its own seeds and reported with both values. The supplementary figures are drawn again only from result files whose values differ; the palette check is then run again.

## 15. Second amendment of 2026-11-26 (before the re-reading of the build of that date)

The build re-read was the readable build recorded in `freeze/manifest-v93.360.tsv` of that date (commit aff1c7cc, SHA-256 `6b928ba2…`); `bash freeze/verify_freeze.sh` is run first. No simulation, enumeration or figure is run or drawn under this amendment. The functions and variables that `scripts/scope_source.js` cuts from the build (the SCOPE side of sections 2 to 7) are compared, character by character, with those of the build of section 14; the plans of section 6 and their context are read again from the page (the reading part of `scripts/v9332_binned_nested_sim.js`, without its simulation); and the SCOPE side of section 3 (the count of the solver for every row, and the Hillis power, the power of the planned analysis and its false-positive rate at that count) is computed again on this build by `scripts/v9334_exact_power_sim.js` with the stored simulated values merged in (`MERGE`, every row listed in `ROWS`, output to a scratch file), so that no study is simulated; the scratch file must equal `results/v9334-exact-power-check.csv` to the last digit, and the solver's counts are written to `results/v9334-exact-power-counts.json` with the SHA-256 of this build. Where every function and every value read is identical to the last digit, the results of section 14 stand for this build and only the recorded SHA-256 values and stored page texts are updated; a value that differs is reported with both values, and the row or plan is not recomputed under this amendment.

## 16. Amendment of 2026-11-27 (before the re-reading of the build under test)

The build under test is the readable build with the SHA-256 value of the header (`freeze/manifest-v93.360.tsv`, commit cf107246); `bash freeze/verify_freeze.sh` is run first. No simulation, enumeration or figure is run or drawn under this amendment. The functions and variables that `scripts/scope_source.js` cuts from the build (the SCOPE side of sections 2 to 7) are compared, character by character, with those of the build of section 15; the plans of section 6 and their context are read again from the page (the reading part of `scripts/v9332_binned_nested_sim.js`, without its simulation); and the SCOPE side of section 3 (the count of the solver for every row, and the Hillis power, the power of the planned analysis and its false-positive rate at that count) is computed again on this build by `scripts/v9334_exact_power_sim.js` with the stored simulated values merged in (`MERGE`, every row listed in `ROWS`, output to a scratch file), so that no study is simulated; the scratch file must equal `results/v9334-exact-power-check.csv` to the last digit, and the solver's counts are written to `results/v9334-exact-power-counts.json` with the SHA-256 of this build. Where every function and every value read is identical to the last digit, the results of section 14 stand for this build and only the recorded SHA-256 values and stored page texts are updated; a value that differs is reported with both values, and the row or plan is not recomputed under this amendment.

## Registration of the final run (2026-12-01)

Written and committed before any page reading, simulation or exact computation of this study on the build named here, the frozen release of `freeze/manifest-v93.360.tsv` (SHA-256 `862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341` readable, `5b412123f17272a36cfa3e01b18695a34c8bae7fcbee50b05f6a8ef4100f66e7` minified).

1. Every cell of the design above is run again in full on this build, with its seed rule, its numbers of simulated studies and its acceptance criterion unchanged, and every SCOPE number a cell uses is read again from the page.
2. Each value is compared with the value of the previous run (the files of the commit before this registration), and every difference is reported with its size. No cell, criterion or analysis is changed after this registration; an analysis added after the results are seen is labelled exploratory.
3. The run writes a run record (the build's SHA-256, the registered SHA-256 of this protocol, the start and end times in UTC, the commit it ran from and the software versions).
4. This protocol, as registered, has the SHA-256 listed in `logs/preregistration-93.36.md`; it was committed and tagged (`prereg-93.36-final`) before the run. A change after the registration is a dated section headed "Deviation of", committed on its own.

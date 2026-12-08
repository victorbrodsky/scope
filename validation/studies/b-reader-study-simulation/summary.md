# Validation study (b): reader-study power against simulated rating data. Summary

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count, power and check equals the reading this summary reports, which was taken on the fifth build of 93.36; the texts differ only in the version and in the Active formula, whose "(fully-crossed; exact)" reads "(fully-crossed)" since the sixth build of 93.36. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

SCOPE 93.36 (`SCOPE_VERSION` "93.360", tag `v93.360`; SHA-256 of the builds measured, equal to `freeze/manifest-v93.360.tsv`: `index.html` `5b412123f17272a36cfa3e01b18695a34c8bae7fcbee50b05f6a8ef4100f66e7`; `pathology-ai-sample-size-calculator.html` `862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341`). Protocol in `protocol.md` (SHA-256 when the simulation of this run started `6f108a2bcc7cf19437b1fee79f9e5fc75b174ac56e9d70d52c668443cca4e205`, unchanged since); scripts in `scripts/`, raw results in `results/`. Every SCOPE value in this summary was read from that build.

## Table Sx (random readers). Planned against simulated power and type I error of the Obuchowski-Rockette analysis, random readers and random cases

**Title for the manuscript:** In 1,080,000 simulated reader studies analyzed as a real study would be, studies with the case count that SCOPE plans for a power of 0.80 reached a power of 0.815 to 0.826 with random readers, and the false-positive rate of the analysis followed the rate SCOPE reports.

Each row is one fully crossed study design (every reader reads every case with and without AI; half of the cases diseased). Ratings were simulated from the Roe-Metz model and each simulated study was analyzed with the Obuchowski-Rockette F test of the empirical AUC difference with the Hillis degrees of freedom (two-sided α 0.05), once with the jackknife and once with the unbiased covariance estimator; 20,000 simulated studies per value. SCOPE's values were computed by SCOPE from the variance components of the simulation model. "Count set by" names the power calculation and the target that fixed the number of cases: the exact power of the planned analysis is SCOPE's default; the Hillis approximation is the calculation of the published programs, which SCOPE offers as an option.

| Variance structure | Readers | Count set by | Cases | SCOPE: Hillis approximation | SCOPE: exact power of the planned analysis | Simulated power, jackknife | Simulated power, unbiased | SCOPE: exact false-positive rate | Simulated type I error, jackknife | Simulated type I error, unbiased |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | exact power, 0.80 | 308 | 0.815 | 0.801 | 0.816 | 0.816 | 0.0539 | 0.0558 | 0.0563 |
| A | 4 | Hillis approximation, 0.80 | 290 | 0.801 | 0.788 | 0.808 † | 0.809 † | 0.0537 | 0.0527 | 0.0531 |
| A | 5 | exact power, 0.80 | 240 | 0.806 | 0.800 | 0.824 † | 0.825 † | 0.0516 | 0.0477 | 0.0479 |
| A | 5 | Hillis approximation, 0.80 | 236 | 0.801 | 0.796 | 0.818 † | 0.819 † | 0.0516 | 0.0461 | 0.0469 |
| A | 6 | exact power, 0.80 | 214 | 0.804 | 0.801 | 0.820 † | 0.821 † | 0.0511 | 0.0486 | 0.0490 |
| A | 6 | Hillis approximation, 0.80 | 212 | 0.801 | 0.798 | 0.816 | 0.817 † | 0.0511 | 0.0493 | 0.0500 |
| A | 6 | exact power, 0.50 | 92 | 0.502 | 0.502 | 0.498 | 0.503 | 0.0524 | 0.0486 | 0.0501 |
| A | 10 | exact power, 0.80 | 180 | 0.804 | 0.804 | 0.824 † | 0.826 † | 0.0512 | 0.0466 | 0.0472 |
| A | 10 | Hillis approximation, 0.80 | 178 | 0.801 | 0.800 | 0.819 † | 0.821 † | 0.0512 | 0.0517 | 0.0526 |
| B | 4 | exact power or Hillis approximation, 0.80 | 600 ‡ | 0.762 | 0.756 | 0.770 | 0.770 | 0.0637 | 0.0651 | 0.0651 |
| B | 5 | exact power, 0.80 | 230 | 0.810 | 0.801 | 0.817 | 0.817 | 0.0584 | 0.0556 | 0.0558 |
| B | 5 | Hillis approximation, 0.80 | 218 | 0.801 | 0.792 | 0.802 | 0.802 | 0.0583 | 0.0556 | 0.0557 |
| B | 6 | exact power, 0.80 | 144 | 0.810 | 0.803 | 0.818 | 0.818 | 0.0553 | 0.0540 | 0.0542 |
| B | 6 | Hillis approximation, 0.80 | 138 | 0.800 | 0.793 | 0.804 | 0.805 | 0.0553 | 0.0529 | 0.0532 |
| B | 6 | exact power, 0.50 | 50 | 0.500 | 0.500 | 0.489 | 0.492 | 0.0563 | 0.0519 | 0.0524 |
| B | 10 | exact power, 0.80 | 76 | 0.811 | 0.808 | 0.815 | 0.816 | 0.0530 | 0.0527 | 0.0537 |
| B | 10 | Hillis approximation, 0.80 | 74 | 0.803 | 0.800 | 0.804 | 0.806 | 0.0531 | 0.0519 | 0.0530 |

## Table Sx (fixed readers). The same comparison when the conclusions are limited to the study readers (fixed readers, random cases; chi-square test)

| Variance structure | Readers | Cases | SCOPE: power of the chi-square test | Simulated power, jackknife | Simulated power, unbiased | Simulated type I error, jackknife (nominal 0.05) | Simulated type I error, unbiased (nominal 0.05) |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | 150 | 0.802 | 0.824 † | 0.829 † | 0.0474 | 0.0499 |
| A | 5 | 178 | 0.804 | 0.822 | 0.826 † | 0.0498 | 0.0516 |
| A | 6 | 174 | 0.802 | 0.816 | 0.820 | 0.0491 | 0.0503 |
| A | 6 | 86 | 0.506 | 0.507 | 0.518 | 0.0457 | 0.0486 |
| A | 10 | 154 | 0.805 | 0.823 † | 0.827 † | 0.0482 | 0.0496 |
| B | 4 | 86 | 0.803 | 0.802 | 0.812 | 0.0445 | 0.0476 |
| B | 5 | 74 | 0.810 | 0.809 | 0.819 | 0.0483 | 0.0522 |
| B | 6 | 64 | 0.806 | 0.808 | 0.818 | 0.0478 | 0.0518 |
| B | 6 | 40 | 0.607 | 0.585 † | 0.610 | 0.0486 | 0.0568 |
| B | 10 | 64 | 0.803 | 0.795 | 0.805 | 0.0522 | 0.0558 |

*Footnote.* AUC, area under the receiver operating characteristic curve; SCOPE, the calculator under test. Variance structure A: low reader variance and high case correlation, unaided AUC 0.85 and AI-aided AUC 0.91 (true difference 0.06). Structure B: high reader variance and low case correlation, AUC 0.80 and 0.88 (true difference 0.08); the component values are in `protocol.md`. Cases were set by rule before the simulation: the count SCOPE plans, in whole cases per class and at least 20 per class, for a power of 0.80 (or 0.50 for the last 6-reader row of each structure). ‡ Capped at 600 cases, where SCOPE states a power of 0.756 (SCOPE plans 2,522 cases for 0.80 with the exact power and 1,948 with the Hillis approximation). For fixed readers one set of readers was drawn per row and held for all its simulated studies. Monte Carlo standard errors: 0.0027 to 0.0035 for power and 0.0015 to 0.0017 for the type I error. SCOPE's exact power and false-positive rate are numerical integrals and carry no Monte Carlo error. † The value missed the acceptance criterion fixed in advance, |simulated - SCOPE| ≤ 3 Monte Carlo standard errors + 0.010, where SCOPE is the exact power (random readers) or the chi-square power (fixed readers), and for the type I error SCOPE's exact false-positive rate (random readers) or the nominal 0.05 (fixed readers); 89 of 108 values met it. Sources: `results/results-wide.csv`, `results/summary.csv`; scripts `b_calibrate.R`, `b_design.R`, `b_scope_page.js`, `b_scope_predict.js`, `b_simulate.R`, `b_summarise.R`.

## The exact plan against the Hillis approximation (aim 2)

For each design, the two counts for a power of 0.80, what SCOPE states at each, and what the simulation gave (unbiased covariance estimator; the jackknife values are in the first table).

| Variance structure | Readers | Cases: Hillis approximation | Cases: exact power (SCOPE default) | Additional cases | At the Hillis-sized count: the approximation states | SCOPE: exact power | Simulated power | At the exact-plan count: SCOPE: exact power | Simulated power |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 4 | 290 | 308 | 18 (6.2%) | 0.801 | 0.788 | 0.809 | 0.801 | 0.816 |
| A | 5 | 236 | 240 | 4 (1.7%) | 0.801 | 0.796 | 0.819 | 0.800 | 0.825 |
| A | 6 | 212 | 214 | 2 (0.9%) | 0.801 | 0.798 | 0.817 | 0.801 | 0.821 |
| A | 10 | 178 | 180 | 2 (1.1%) | 0.801 | 0.800 | 0.821 | 0.804 | 0.826 |
| B | 4 | 600 ‡ | 600 ‡ |  | 0.762 | 0.756 | 0.770 | 0.756 | 0.770 |
| B | 5 | 218 | 230 | 12 (5.5%) | 0.801 | 0.792 | 0.802 | 0.801 | 0.817 |
| B | 6 | 138 | 144 | 6 (4.3%) | 0.800 | 0.793 | 0.805 | 0.803 | 0.818 |
| B | 10 | 74 | 76 | 2 (2.7%) | 0.803 | 0.800 | 0.806 | 0.808 | 0.816 |

‡ Both counts exceed the cap of 600 cases; the design was simulated once, at 600. Monte Carlo standard error of each simulated power at most 0.0030. Source: `results/exact-vs-hillis.csv`.

## Findings (for the Results)

1. **Studies with the count SCOPE plans delivered the planned power or slightly more.** Over the 7 random-reader designs planned for 0.80 by the exact power (14 values, two covariance estimators), the simulated power was 0.815 to 0.826; simulated minus SCOPE's exact power was +0.015 to +0.024 in structure A and +0.007 to +0.017 in structure B. In the design capped at 600 cases SCOPE states 0.756 and the simulation gave 0.770.
2. **The exact plan against the Hillis approximation.** For the same target of 0.80 the approximation gave fewer cases: 4 readers, 290 against 308; 5 readers, 236 against 240 and 218 against 230; 6 readers, 212 against 214 and 138 against 144; 10 readers, 178 against 180 and 74 against 76. At the Hillis-sized count SCOPE's exact power was 0.7878 to 0.7997 where the approximation states 0.8000 to 0.8026; that is, the approximation overstated the power of the planned analysis by 0.013 with 4 readers; 0.006 and 0.009 with 5 readers; 0.003 and 0.007 with 6 readers; 0.001 and 0.003 with 10 readers. In the simulated rating data the Hillis-sized counts gave a power of 0.802 to 0.821 (none of 14 values below 0.80), and the exact-plan counts 0.815 to 0.826 (none of 14 values below 0.80). For the design that was capped at 600 cases, SCOPE plans 2,522 cases with the exact power and 1,948 with the approximation.
3. **At a power near 0.50 the prediction was accurate** (simulated minus SCOPE -0.011 to +0.001 over the two random-reader designs and -0.022 to +0.012 over the two fixed-reader designs planned for 0.50).
4. **The false-positive rate followed the rate SCOPE reports.** With random readers the simulated type I error was 0.046 to 0.065; it differed from SCOPE's exact false-positive rate by -0.0055 to +0.0024, and it was highest where SCOPE says it is highest (4 readers, structure B, 600 cases: 0.065 simulated against 0.064 from SCOPE and 0.050 nominal). With fixed readers it was 0.044 to 0.057 against the nominal 0.05.
5. **The two covariance estimators gave nearly the same result with random readers** (largest difference in power 0.005). With fixed readers the unbiased estimator rejected more often than the jackknife (power higher by 0.004 to 0.025), most at the smallest case counts.
6. **Acceptance criterion:** 89 of 108 values met it: 54 of 54 type I values and 35 of 54 power values. Of the 19 power values that missed it, 18 were above SCOPE's value (the study had more power than stated; 10 designs, all in structure A; differences +0.018 to +0.027) and 1 was below it (fixed readers, structure B, 40 cases, 6 readers, jackknife: 0.585 simulated against 0.607). By family: exact-plan cells with random readers 34 of 40 values; Hillis-sized cells 21 of 28; fixed readers 34 of 40.

**Suggested sentences for the Results:** *"When 1,080,000 reader studies were simulated from the Roe-Metz rating model and analyzed with the Obuchowski-Rockette test, studies with the count that SCOPE plans for a power of 0.80 reached 0.815 to 0.826 with random readers and 0.795 to 0.829 with fixed readers, and the false-positive rate of the random-reader analysis (0.046 to 0.065) followed the rate SCOPE reports rather than the nominal 0.05 (Table Sx). The exact plan needed 2 to 18 more cases (0.9% to 6.2%) than a count set by the Hillis approximation; under the model of the analysis the power at the Hillis-sized counts was 0.7878 to 0.7997, and in the simulated rating data it was 0.802 to 0.821."*

## Every discrepancy, explained

**(1) In the designs sized for 0.80 the simulated power was above SCOPE's value: with random readers by 0.020 on average in structure A and 0.012 in structure B, with fixed readers by 0.020 and 0.003 (18 values outside the criterion on this side, 13 with random and 5 with fixed readers; all 18 in structure A).** The power calculation, in its exact and in its approximate form, treats the estimated AUC difference as normal and independent of its estimated error. For an empirical AUC neither holds exactly: the variance of an AUC falls as the AUC rises, so the estimated difference and the estimated error move together, and the difference is slightly skewed. The exploratory analysis of protocol section 8 (`scripts/b_diagnostic.R`; 20,000 further studies per design and hypothesis, random readers, unbiased estimator) first checked the mapping to SCOPE's inputs: the simulated standard deviation of the difference was within 1.2% of the value the components imply, and the mean of the estimated F denominator within 0.7% of its model value. It then gave every study the estimated error term of another, independent study, which restores the independence the calculation assumes:

| Design (structure, readers, cases) | Correlation of the estimated difference with its estimated error term | Skewness of the estimated difference | Rejection rate as analyzed | Rejection rate with an independent error term | SCOPE: exact power | SCOPE: Hillis approximation |
|---|---:|---:|---:|---:|---:|---:|
| A, 4, 308 | +0.21 | +0.11 | 0.818 | 0.798 | 0.801 | 0.815 |
| A, 5, 240 | +0.28 | +0.15 | 0.819 | 0.798 | 0.800 | 0.806 |
| A, 6, 214 | +0.33 | +0.09 | 0.824 | 0.803 | 0.801 | 0.804 |
| A, 10, 180 | +0.40 | +0.11 | 0.823 | 0.799 | 0.804 | 0.804 |
| B, 4, 600 ‡ | +0.10 | +0.09 | 0.768 | 0.756 | 0.756 | 0.762 |
| B, 5, 230 | +0.12 | +0.12 | 0.812 | 0.797 | 0.801 | 0.810 |
| B, 6, 144 | +0.15 | +0.08 | 0.822 | 0.801 | 0.803 | 0.810 |
| B, 10, 76 | +0.22 | +0.09 | 0.819 | 0.800 | 0.808 | 0.811 |

With an independent error term the rejection rate differed from SCOPE's exact power by -0.007 to +0.002 (Monte Carlo standard error at most 0.0030; the largest departure, -0.0074, in the design with 76 cases, where the scaling from the pilot count alone accounts for -0.0031), against +0.011 to +0.023 as analyzed. Under the independence it assumes, SCOPE's exact power therefore describes the analysis to within 0.007 in these designs, and the additional power comes from the dependence between an AUC and its own variance, which works in the study's favor when the AI-aided AUC is the higher one (the correlation of the two terms was 0.10 to 0.40 here). Under the null hypothesis the correlation of the difference with its error term was -0.01 to +0.01, and that of the absolute difference +0.03 to +0.11. There the rejection rate as analyzed differed from SCOPE's exact false-positive rate by -0.0033 to +0.0015, and with an independent error term by +0.0007 to +0.0059. The exploratory analysis covers random readers only; the fixed-reader test divides the same numerator by an error term estimated from the same cases, and the same explanation is offered for its excess without a separate test. (Unbiased estimator; source `results/diagnostic-numerator-denominator.csv`.)

**(2) Fixed readers, structure B, 6 readers, 40 cases, jackknife: 0.585 simulated against 0.607 from SCOPE (below the criterion).** This design sits at the minimum of 20 cases per class. The jackknife overestimates the variance of an AUC in small samples, so the fixed-reader test, whose denominator is that variance alone, rejects less often (type I error 0.049 with the jackknife, against 0.057 with the unbiased estimator, whose power was 0.610). SCOPE's chi-square power is a large-sample value; over the fixed-reader designs with at least 64 cases the simulated power differed from it by -0.007 to +0.027.

**(3) Type I error against SCOPE's exact false-positive rate (34 of 34 values within the criterion).** Of the 34 random-reader values, 27 were below SCOPE's rate (by up to 0.0055) and 7 above it (by up to 0.0024). The exact rate is computed under the normal model; the direction and the size of the departure from 0.05 were as SCOPE reports (mean absolute difference from SCOPE's rate 0.0023, from the nominal level 0.0037).

## Checks that support the comparison

- **The count is the one the page plans.** For every design the inputs were typed into the page of each build (28 plans per build: the 20 designs, and the 8 random-reader designs for 0.80 again with the Hillis approximation selected). In every design that is not capped the page planned the count used here, and the page's solver on the grid of even counts gave the same count; in every design that is neither capped nor at the minimum of 20 cases per class it is the smallest even count at which the power by the method that set the count reaches the target (a scan of every even count from 40). The page checks its solution at the count it solved and then lifts that count to whole cases per class (in 7 of the 18 random-reader plans by one case); its exact power, Hillis value and false-positive rate at the solved count, and the power it reports at the planned count, equaled the values of its power function to 1e-9 (`results/scope-page-plans.csv`, `results/design-cells.csv`). The methods paragraph and the Active formula of every plan are saved in `results/scope-page-plans-min.json` and `results/scope-page-plans-src.json`.
- **The analysis code equals MRMCaov.** On 240 simulated studies (both structures; 4, 5 and 6 readers; 40, 60 and 100 cases) the direct implementation used for the grid and `MRMCaov::mrmc()` 0.3.1 differed by at most 2.8e-13 (relative) in F, 3.5e-14 in the denominator degrees of freedom, 4.6e-15 in the random-reader p value, 2.8e-13 (relative) in the fixed-reader X² and 4.7e-15 in its p value, for both estimators; 0 decisions at 0.05 differed (`results/equivalence-with-mrmcaov.csv`).
- **The components fed to SCOPE are right.** The calibrated components (10,000 calibration studies of 10 readers at 200 cases; reader-by-test variance from 2,000,000 simulated readers) agreed with the closed-form values of Hillis (2018, `MRMCaov::RMH_to_OR`) within 0.8%; the true effect is known in closed form (`results/calibration-components.csv`).
- **Sensitivity to the pilot-size scaling.** Recomputing SCOPE's exact power from the closed-form components at each design's own case count changed it by at most 0.007 (at 50 cases; at most 0.0008 in the designs with 170 cases or more).
- **Both builds.** The minified and the readable build gave the same function-level predictions for every design (largest difference 0), the same planned counts on the page, and the same page-level values (largest difference 0); the methods paragraphs of the 28 plans were identical on the two builds.
- **Every cell simulated in this run (protocol section 5).** The simulated studies of a cell depend only on its count, the components of its model and its seed, not on SCOPE. All 54 cell-hypotheses (27 cells) were simulated in this run from their seeds; no stored result was kept (`results/simulation-runs.csv`). The calibration run was repeated and reproduced the components whose SHA-256 the protocol records byte for byte, and 16 cell-hypotheses of 8 cells simulated a second time (`results/reproducibility-check.csv`) equaled the main run in every column but the run time (16 of 16; `results/reproducibility-check-comparison.csv`). The results of the exploratory analysis are of the same counts and SCOPE values.
- **Reproducibility.** L'Ecuyer-CMRG streams, one per chunk of 500 studies, so the results do not depend on the number of cores; seeds in `results/simulation-cells.csv`; R session in `R-session.txt`.

## Deviations from the protocol

None. The analysis of discrepancy (1) is the exploratory analysis announced in protocol section 8; it changes no cell and is reported separately from the acceptance criterion.

## What this study does and does not show

- It shows that, in the designs sized for a power of 0.80, the planned analysis run on rating data rather than on normally distributed figures of merit had SCOPE's stated power plus 0.005 to 0.024 with random readers, and SCOPE's stated power -0.007 to +0.027 with fixed readers, for the fully crossed design with 4 to 10 readers and 40 to 600 cases, two variance structures and AUCs of 0.80 to 0.91.
- It shows the size of the difference between the two power calculations in these designs: under the model of the analysis, a count set by the Hillis approximation for 0.80 has a power of 0.7878 to 0.7997; the exact plan adds 2 to 18 cases.
- It does not cover AUCs above 0.91, ordinal (tied) ratings, unequal numbers of diseased and non-diseased cases, or figures of merit other than the empirical AUC. The additional power of the rating data depends on the design (on average 0.020 in structure A, with an AI-aided AUC of 0.91, and 0.012 in structure B, with 0.88) and should not be relied on to reduce a planned count.
- The analysis itself is not calibrated: its false-positive rate with random readers was 0.046 to 0.065 for a nominal 0.05, as SCOPE reports; sizing by the exact power does not change that.

## Limitations of the plan seen in this study

- **The case-level components are scaled from the pilot count.** SCOPE scales the error variance and the covariances by the ratio of the pilot count to the planned count; the true components of an AUC do not scale exactly so. The effect on the stated power was at most 0.007 here (the sensitivity analysis above).

## Implication for the manuscript

SCOPE's exact power is the power of the planned analysis under the Obuchowski-Rockette model, and it is the default for every number of readers. Under that model a count set by the Hillis approximation falls short of the target, by 0.012 with 4 readers; 0.004 and 0.008 with 5 readers; 0.002 and 0.007 with 6 readers; less than 0.001 in both designs with 10 readers. With simulated rating data the power of the analysis in the designs sized for 0.80 was SCOPE's exact power plus 0.005 to 0.024, so the realized power at the Hillis-sized counts was 0.802 to 0.821 and at the exact-plan counts 0.815 to 0.826. The accurate statement is therefore: the exact plan is the cautious plan, it costs 2 to 18 additional cases in these designs, and these simulations do not show that studies sized by the approximation are underpowered in practice when the figure of merit is an empirical AUC of 0.88 to 0.91.

## How to re-run

From the repository root, with `export NODE_PATH=$PWD/validation/node_modules OPENBLAS_NUM_THREADS=1` and `S=validation/studies/b-reader-study-simulation/scripts`:

1. `Rscript $S/b_calibrate.R` (components of the simulation model; fixed reader sets)
2. `Rscript $S/b_equivalence.R` (the analysis code against MRMCaov)
3. `Rscript $S/b_design.R` (the plans read from the page of the frozen minified build; predictions at each count from both frozen builds; the design table)
4. `python3 $S/b_fill_protocol.py` (design table into the protocol, or, for a registered protocol, the check that its section 7 equals the design table; its SHA-256)
5. `Rscript $S/b_simulate.R` (the main simulation; a stored result with the same count and seed is kept, so remove `results/simulation-cells.csv`, `results/reproducibility-check.csv` and `results/diagnostic-numerator-denominator.csv` first to simulate every cell) and `B_OUT=results/reproducibility-check.csv B_CELLS=M2-B-J4-p80,M2-B-J5-p80,M2-B-J6-p80,M2-B-J6-p50,M2-B-J10-p80,M1-B-J10-p80,M1-B-J10-h80,M1-A-J6-p50 Rscript $S/b_simulate.R` (the reproducibility check)
6. `node $S/b_scope_page.js validation/freeze/calculator-93.36/pathology-ai-sample-size-calculator.html $S/../results/page-plans-input.json $S/../results/scope-page-plans-src.json` (the same plans on the readable build)
7. `Rscript $S/b_diagnostic.R` (exploratory analysis)
8. `Rscript $S/b_summarise.R`, `python3 $S/b_write_summary.py`, `python3 $S/b_write_sup_tables.py` (result tables, this summary, the two supplementary-table fragments)

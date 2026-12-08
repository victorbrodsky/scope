# Validation study (k): claims on units inside a part

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count equals the reading this summary reports (the frozen 93.36 release), and the 36 plans of `followup-566/` reopen to the same counts; the methods differ only in the version they print. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

SCOPE 93.36 (runtime 93.360, tag v93.360). Values and methods text were read from the readable build `pathology-ai-sample-size-calculator.html` (SHA-256 `af45e6a915097546f9d5e6563dee278c0a62e1528b221b284e992824460b7278`) and from the minified build `index.html` (SHA-256 `21be6acb6befb14739bd5eabb42bf7043dfd3199db5275b3a8302b13e5f9dc74`), the files of the release (`freeze/manifest-v93.360.tsv`), with identical results. Every simulation and exact computation of the study was run in full on this build, with the seeds and numbers of simulated studies of the protocol, at the plans read from it: every plan at which a cell was simulated (48 cells of part 3, 24 cells of part 2, 12 rows of exact values of the planned tests, 6 starting plans of the exploratory grid) equals the plan read (`results/k-headline.json`, `plans_simulated_equal_plans_read`). Protocol: `protocol.md` (ADEMP; dated 2026-11-22, written before the simulations, with amendments of 2026-11-24 for the check of the plan and of 2026-11-25, 2026-11-26 and 2026-11-27 for the build the values are read on; registered, committed and tagged on 2026-12-01 before the final run of the fifth build, `logs/preregistration-93.36.md`; with a deviation of 2026-12-03 registered with the studies of the sixth build (`prereg-93.36-r6`, `logs/preregistration-93.36-r6.md`) before this run; run record `results/run-record.json`; the record of the run on the fifth build is kept as `results/run-record-final.json`). Supplementary tables: `tables/sup-units-exact.md`, `tables/sup-units-joint.md` and `tables/sup-units-estimated.md`; every table of the study: `results/k-tables.md`.

## Outcome against the prespecified criterion

The criterion is applied to the test SCOPE plans, which takes the within-part correlation ρ_u as known: the exact clustered test for the exact rule, the clustered score test for the score rule (type I error at most 0.025 + 3 Monte Carlo SE + 0.005 and power at least 0.80 − 3 Monte Carlo SE − 0.02).

- **Part 1 (one claim, one class per part; exact values).** At the parts SCOPE plans the exact clustered test had a type I error of 0.0172 to 0.0241 and a power of 0.811 to 0.828; all 5 rows met the criterion (type I error at most 0.025, power at least 0.78). The plan is never below the exact requirement and within 6 parts of it; the design effect alone would plan one part fewer at ρ_u = 0.02 (power 0.796), which SCOPE's check of the plan adds.
- **Part 2 (two classes planned together, classes mixed within parts).** 32 of the 32 endpoints planned with the true class clustering met the criterion: 16 of 16 under the exact rule and 16 of 16 under the score rule.
- **Part 3 (five mechanisms).** Primary claim: 24 of the 24 cells inside SCOPE's stated model (mechanisms 1, 2, 4 and 5) met the criterion, 12 of 12 under the exact rule and 12 of 12 under the score rule; 5 of the 12 cells with informative yields, which SCOPE does not model, met it. Secondary claim: 12 of 12.
- **The extension (ρ_u estimated; outside what SCOPE plans).** Of the 36 primary cells, both bounds were met by the cluster-robust Wald test in 0, by the same test on the logit scale in 2, by the exact clustered test with ρ̂ in 12 and by the clustered score test with ρ̂ in 16.

## What was done

- **Claim.** Sensitivity per unit above 0.90 when it is truly 0.95 (secondary: above 0.75 when 0.85); one-sided α 0.025; power 0.80; 25 units per part. In part 2 the same claim is also made for specificity and both are planned together.
- **Plans.** n₀ is 217 (score rule) or 231 (exact rule) independent units per class, times the design effect of the endpoint, in whole parts of 25 units (`results/scope-values.csv`).
- **Part 1.** One claim with 25 eligible units of one class in every part and ρ_u known (in SCOPE: Class clustering within parts = 1). Exact enumeration by SCOPE and by independent R code, and 100,000 simulated studies per row, at ρ_u = 0, 0.02, 0.10, 0.40 and 1.
- **Part 2.** Two equal classes mixed within parts; class counts per part beta-binomial with class clustering ρ_mix = 0.25 (SCOPE's default) or 0; ρ_u = 0, 0.02, 0.10 and 0.40; both rules; the planned test of each endpoint with ρ_u known; 20,000 studies per cell and hypothesis. Eight further cells enter a class clustering that is too low.
- **Part 3.** Five mechanisms, each at ρ_u = 0.02, 0.10 and 0.40 and for both rules: (1) the planning model; (2) variable yields (CV 0.5, entered in SCOPE); (3) informative yields (3a larger parts less accurate, 3b more accurate; error odds × 1.65 or 0.61 per SD of part size); (4) both classes in every part (class clustering 0.20, entered in SCOPE); (5) logit-normal clustering with the same correlation. 20,000 studies per cell and hypothesis; 36 primary cells and 12 secondary cells (mechanisms 1 and 2). Each study is analyzed with the planned test (ρ_u known) and, as an extension, with four analyses that estimate ρ_u.
- **Check of the simulation.** For mechanism 1 the simulated type I error and power of the two planned tests equaled their exact values within 3.2 Monte Carlo SE in all 48 comparisons.

## Results

### Part 1: one claim, one class per part, correlation known

| ρ_u | Parts SCOPE plans | Exact power at those parts | Parts needed by the exact clustered test | Exact type I error | Exact power | Simulated type I error | Simulated power |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 10 | 0.811 | 10 | 0.0175 | 0.811 | 0.0170 | 0.813 |
| 0.02 | 15 | 0.825 | 15 | 0.0172 | 0.825 | 0.0177 | 0.825 |
| 0.1 | 32 | 0.826 | 30 | 0.0208 | 0.800 | 0.0211 | 0.803 |
| 0.4 | 98 | 0.828 | 92 | 0.0242 | 0.804 | 0.0237 | 0.804 |
| 1 | 231 | 0.816 | 231 | 0.0239 | 0.816 | 0.0237 | 0.816 |

- SCOPE's exact clustered test and the independent R code gave the same part counts and thresholds, and the same type I error and power to nine decimal places.
- Every simulated value lies within 1.8 Monte Carlo SE of its exact value.
- Treating the 25 units of a part as independent would plan 10 parts; at ρ_u = 0.10 that test has a type I error of 0.133 and a power of 0.715.
- The page plans sensitivity and specificity together: with Class clustering within parts = 1 its Parts card shows 20, 30, 64, 196 and 462 parts for the five rows (both classes).

### Part 2: sensitivity and specificity planned together, classes mixed within parts, correlation known

| Rule | ρ_mix | ρ_u | Parts | D_e | Empirical / model design effect (Se / Sp) | Type I error (Se / Sp) | Power (Se / Sp) | Supports the plan (Se / Sp) |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| exact | 0.25 | 0.00 | 20 | 1.00 | 1.02 / 1.01 | 0.020 / 0.018 | 0.809 / 0.819 | yes / yes |
| exact | 0.25 | 0.02 | 26 | 1.30 | 1.01 / 1.01 | 0.020 / 0.020 | 0.830 / 0.831 | yes / yes |
| exact | 0.25 | 0.10 | 48 | 2.50 | 1.01 / 1.01 | 0.021 / 0.023 | 0.833 / 0.836 | yes / yes |
| exact | 0.25 | 0.40 | 130 | 7.00 | 1.03 / 1.00 | 0.026 / 0.024 | 0.828 / 0.831 | yes / yes |
| exact | 0.00 | 0.00 | 20 | 1.00 | 1.00 / 1.00 | 0.020 / 0.019 | 0.820 / 0.817 | yes / yes |
| exact | 0.00 | 0.02 | 24 | 1.24 | 0.99 / 0.99 | 0.019 / 0.019 | 0.814 / 0.816 | yes / yes |
| exact | 0.00 | 0.10 | 42 | 2.20 | 1.01 / 1.00 | 0.022 / 0.023 | 0.824 / 0.833 | yes / yes |
| exact | 0.00 | 0.40 | 108 | 5.80 | 1.00 / 1.01 | 0.024 / 0.024 | 0.830 / 0.827 | yes / yes |
| score | 0.25 | 0.00 | 20 | 1.00 | 1.04 / 1.00 | 0.020 / 0.018 | 0.821 / 0.818 | yes / yes |
| score | 0.25 | 0.02 | 26 | 1.30 | 1.01 / 1.00 | 0.019 / 0.019 | 0.820 / 0.821 | yes / yes |
| score | 0.25 | 0.10 | 46 | 2.50 | 1.01 / 0.99 | 0.016 / 0.017 | 0.791 / 0.789 | yes / yes |
| score | 0.25 | 0.40 | 134 | 7.00 | 1.01 / 1.00 | 0.018 / 0.017 | 0.808 / 0.806 | yes / yes |
| score | 0.00 | 0.00 | 20 | 1.00 | 1.00 / 1.00 | 0.021 / 0.019 | 0.818 / 0.824 | yes / yes |
| score | 0.00 | 0.02 | 24 | 1.24 | 1.01 / 0.98 | 0.018 / 0.019 | 0.810 / 0.812 | yes / yes |
| score | 0.00 | 0.10 | 42 | 2.20 | 1.00 / 1.00 | 0.017 / 0.015 | 0.802 / 0.810 | yes / yes |
| score | 0.00 | 0.40 | 110 | 5.80 | 1.02 / 0.99 | 0.018 / 0.019 | 0.802 / 0.804 | yes / yes |

- **Design effect.** With ρ_u above 0 the empirical design effect was 0.97 to 1.03 times D_e (mean 1.002; 48 endpoint values under the null and the alternative), inside the 10% band fixed in advance.
- **Exact rule, ρ_u above 0.** Type I error 0.019 to 0.026, power 0.814 to 0.836; 12 of 12 endpoints met the criterion.
- **Score rule, ρ_u above 0.** Type I error 0.015 to 0.019, power 0.789 to 0.821; 12 of 12 endpoints met the criterion.
- **ρ_u = 0 (independent units, D = 1).** The units of a class are a random count (SD 11 to 30 units around a mean of 250), and SCOPE applies the rule at the expected count. Power 0.809 to 0.824 (exact rule 0.809 to 0.820; score rule 0.818 to 0.824); 8 of 8 endpoints met the criterion.
- **Both endpoints together.** The probability that both tests reject under the alternative was 0.623 to 0.694 at ρ_u above 0; SCOPE states the power per endpoint.
- **Class clustering entered too low (outside the criterion).** Planned at 0 when the truth is 0.25: empirical design effect 1.12 to 1.23 times the planned one, power 0.710 to 0.785. Planned at the default 0.25 when the truth is 0.50: 1.12 to 1.19 times, power 0.733 to 0.794.

### Part 3: the planned test (ρ_u known) under the five mechanisms, primary claim

| Mechanism | Exact rule: type I error | Exact rule: power | Cells meeting the criterion | Score rule: type I error | Score rule: power | Cells meeting the criterion |
|---|---:|---:|---:|---:|---:|---:|
| 1. Planning model | 0.017 to 0.025 | 0.822 to 0.834 | 3 of 3 | 0.015 to 0.019 | 0.803 to 0.821 | 3 of 3 |
| 2. Variable yields (CV 0.5 entered) | 0.021 to 0.024 | 0.818 to 0.843 | 3 of 3 | 0.016 to 0.020 | 0.814 to 0.826 | 3 of 3 |
| 3a. Informative yields, larger parts less accurate | 0.045 to 0.081 | 0.801 to 0.812 | 0 of 3 | 0.037 to 0.077 | 0.787 to 0.810 | 0 of 3 |
| 3b. Informative yields, larger parts more accurate | 0.017 to 0.037 | 0.782 to 0.852 | 2 of 3 | 0.010 to 0.032 | 0.790 to 0.824 | 3 of 3 |
| 4. Both classes in every part (ρ_mix 0.20 entered) | 0.021 to 0.026 | 0.829 to 0.833 | 3 of 3 | 0.017 to 0.019 | 0.805 to 0.829 | 3 of 3 |
| 5. Logit-normal clustering | 0.018 to 0.025 | 0.825 to 0.831 | 3 of 3 | 0.015 to 0.019 | 0.801 to 0.828 | 3 of 3 |

- Ranges are over ρ_u = 0.02, 0.10 and 0.40. The Monte Carlo SE is at most 0.0024 for a type I error and 0.0034 for a power.
- Secondary claim (0.85 against 0.75; mechanisms 1 and 2): exact rule type I error 0.022 to 0.025 and power 0.816 to 0.839; score rule 0.020 to 0.022 and 0.800 to 0.822; 12 of 12 cells met the criterion.

### Part 3, the extension: the correlation estimated from the study (exact-rule plan, primary claim)

| Analysis, ρ_u estimated | Mechanisms 1, 2 and 5: type I error | power | 3a: type I error | power | 3b: type I error | power | 4: type I error | power |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Cluster-robust Wald test, t critical value | 0.043 to 0.062 | 0.842 to 0.869 | 0.070 to 0.111 | 0.761 to 0.787 | 0.044 to 0.055 | 0.798 to 0.898 | 0.048 to 0.058 | 0.859 to 0.880 |
| Cluster-robust Wald test, logit scale | 0.025 to 0.036 | 0.706 to 0.753 | 0.040 to 0.067 | 0.617 to 0.645 | 0.021 to 0.030 | 0.626 to 0.810 | 0.026 to 0.033 | 0.748 to 0.762 |
| Exact beta-binomial test with ρ̂ | 0.029 to 0.048 | 0.793 to 0.825 | 0.060 to 0.093 | 0.758 to 0.786 | 0.023 to 0.025 | 0.681 to 0.824 | 0.025 to 0.038 | 0.808 to 0.812 |
| Clustered score test with ρ̂ | 0.027 to 0.044 | 0.762 to 0.809 | 0.049 to 0.090 | 0.733 to 0.745 | 0.017 to 0.020 | 0.627 to 0.775 | 0.025 to 0.033 | 0.773 to 0.793 |
| Parts ignored (negative control) | 0.052 to 0.304 | not relevant | 0.136 to 0.334 | | 0.080 to 0.290 | | 0.035 to 0.232 | |

- Ranges are over ρ_u = 0.02, 0.10 and 0.40 at the parts of the exact-rule plan. The score-rule plans, the secondary claim and the test with a normal critical value are in `results/k-tables.md`.
- **Part 2 designs (two classes together, ρ_u above 0) analyzed the same way:** cluster-robust Wald test type I error 0.044 to 0.059 and power 0.852 to 0.879; logit scale 0.021 to 0.034 and 0.738 to 0.763; exact beta-binomial test with ρ̂ 0.021 to 0.038 and 0.793 to 0.824; clustered score test with ρ̂ 0.021 to 0.034 and 0.763 to 0.792.

### Exploratory: more parts than planned (mechanisms 1 and 2, exact-rule plan; not part of the criterion)

The first part count on the grid (the plan × 1.00, 1.15, 1.30, 1.50, 1.75, 2.00) at which each analysis reached a power of 0.80, with its type I error there. These are values for the stated scenarios only.

| Mechanism | ρ_u | Parts planned | Robust Wald, logit scale: parts (power; type I error) | Exact beta-binomial with ρ̂: parts (power; type I error) | Clustered score test with ρ̂: parts (power; type I error) |
|---|---:|---:|---|---|---|
| 1. Planning model | 0.02 | 15 | 18 (0.822; 0.024) | 15 (0.824; 0.029) | 15 (0.808; 0.029) |
| 1. Planning model | 0.10 | 32 | 42 (0.845; 0.030) | 37 (0.852; 0.043) | 37 (0.823; 0.038) |
| 1. Planning model | 0.40 | 98 | 113 (0.811; 0.027) | 98 (0.809; 0.040) | 113 (0.826; 0.029) |
| 2. Variable yields (CV 0.5 entered) | 0.02 | 15 | 20 (0.838; 0.029) | 18 (0.859; 0.030) | 18 (0.837; 0.029) |
| 2. Variable yields (CV 0.5 entered) | 0.10 | 38 | 44 (0.807; 0.034) | 38 (0.820; 0.043) | 44 (0.831; 0.034) |
| 2. Variable yields (CV 0.5 entered) | 0.40 | 122 | 141 (0.808; 0.033) | 122 (0.822; 0.035) | 141 (0.832; 0.028) |

- The cluster-robust Wald test on the proportion scale kept a type I error of 0.042 to 0.060 at every larger part count (0.042 to 0.051 at twice the planned parts): more parts do not remove its excess.
- Full table: `results/k-tables.md`; data: `results/k-more-parts.csv`.

## Findings (for the Results)

1. **One claim, correlation known.** SCOPE's plan was never below the parts the exact clustered test needs and within 6 parts of them; at ρ_u = 0.02 the design effect alone gave one part fewer (power 0.796), and SCOPE's check of the plan adds it. Simulation reproduced the exact values within 1.8 Monte Carlo SE.
2. **Exact rule, correlation known.** In the 12 primary cells inside SCOPE's model (the planning model, variable yields entered, both classes in every part with the class clustering entered, another clustering model) the planned exact clustered test had a type I error of 0.017 to 0.026 and a power of 0.818 to 0.843; all 12 met the criterion.
3. **Score rule, correlation known.** In the same 12 cells the planned clustered score test had a type I error of 0.015 to 0.020 and a power of 0.801 to 0.829; 12 met the criterion. With variable yields (CV 0.5 entered) the clustered check does not run, and SCOPE sizes the score rule from its large-sample count (239 independent units in place of 217, times the design effect); the power was then 0.814 to 0.826 (exact rule 0.818 to 0.843). The count for independent units is a peak of the saw-toothed power curve of the rule: the score rule has 0.800 at 217 units (attained type I error 0.0257) but 0.714 at one unit fewer and a mean of 0.761 within 12 units on either side (`results/k-sawtooth.csv`). For clustered units the design effect, which scales the variance, does not by itself restore the power; the check of the plan adds the parts that do, and where that check does not run the large-sample count of the score rule does.
4. **Each endpoint's design effect.** With both classes in every part the variance of each estimate was 0.97 to 1.03 times the value implied by D_e (ρ_u above 0), so the formula holds for the default class clustering and for classes mixed at random.
5. **A random class count.** With classes mixed within parts the units of a class cannot be fixed, and SCOPE applies the rule at the expected count. At ρ_u = 0, where nothing else is approximated, the power was 0.809 to 0.820 under the exact rule and 0.818 to 0.824 under the score rule; the exact rule has 0.816 at its planned 231 units, 0.737 at one unit fewer and a mean of 0.781 within 12 units on either side.
6. **Class clustering entered too low.** The power fell to 0.710 to 0.794 when the true class clustering was 0.25 points above the entered value.
7. **Informative yields** (not modeled by SCOPE). When larger parts were less accurate the planned test rejected a true null in 4.5% to 8.1% of studies (exact rule) and 3.7% to 7.7% (score rule).
8. **The correlation estimated (extension).** At the parts of the exact-rule plan, in mechanisms 1, 2 and 5, the cluster-robust Wald test reached a power of 0.84 to 0.87 but rejected a true null in 4.3% to 6.2% of studies; on the logit scale it kept 2.5% to 3.6% with a power of 0.71 to 0.75; the exact beta-binomial test with ρ̂ had 2.9% to 4.8% and 0.79 to 0.82. No analysis met both bounds in more than 16 of the 36 primary cells.

## Limitations of the plan, with their measured size

- **Score rule and clustered units.** For independent units the score rule's 217 units have an attained null rejection probability of 0.0257 and a power of 0.800. With one class per part and ρ_u known, the clustered score test at the parts SCOPE plans has an exact type I error of 0.0172, 0.0172 and 0.0179 and an exact power of 0.825, 0.805 and 0.802 (ρ_u = 0.02, 0.10 and 0.40).
- **Variable yields.** SCOPE checks a unit plan against the planned clustered test only when every part holds the same number of units. With variable yields (CV 0.5 entered) it sizes the score rule from its large-sample count (239 independent units in place of 217, times the design effect) and the exact rule by the design effect alone, and says so; the power was then 0.814 to 0.826 under the score rule and 0.818 to 0.843 under the exact rule.
- **Designs whose plan was the design effect alone or a large-sample count (exploratory, outside this protocol; `followup-566/`).** The planned analysis on the clustered units (each count at its effective size, ρ_u known) was simulated at the parts SCOPE plans, for ρ_u = 0.02, 0.10 and 0.40 and CV_u 0 and 0.5 (200,000 studies per cell for the drift tests, 100,000 for MCC and F1, 20,000 otherwise; below the target means more than three Monte Carlo standard errors under 0.80). Unchanged: an imperfect reference (the corrected sensitivity) 0.795 to 0.803, balanced accuracy 0.798 to 0.828. Before the follow-up of #566 the drift test of a periodic check had 0.796 to 0.805 (Autonomous) and 0.786 to 0.805 (Hybrid with Q = 0), MCC 0.791 to 0.809 and F1 at the share of the observed table 0.771 to 0.851, below the target in 8 of 24 cells; after it (the AI-only arm checked as the Autonomous design is; with a varying number of units per part the plan also held to the exact clustered check at equal yields with the same design effect; MCC and F1 at their large-sample count and, with a varying number of units per part, at the planned share) 0.799 to 0.826, 0.799 to 0.828, 0.811 to 0.853 and 0.809 to 0.853, below the target in 0 of 24 cells.
- **A random class count.** With classes mixed within parts the rule is applied at the expected number of units of a class. At ρ_u = 0 the power was 0.809 to 0.820 under the exact rule (0.816 at a fixed 231 units) and 0.818 to 0.824 under the score rule (0.800 at a fixed 217).
- **Power for both endpoints.** SCOPE states the power per endpoint. The probability that sensitivity and specificity both succeed was 0.623 to 0.694 in part 2 (ρ_u above 0).
- **Class clustering is an input.** The default of 0.25 is illustrative. A value 0.25 below the truth left the plan with a power of 0.710 to 0.794.
- **Informative yields are not modeled.** When larger parts were less accurate, the planned test had a type I error of 0.045 to 0.081 (exact rule) and every analysis that estimates the correlation exceeded 0.025 as well.
- **The correlation is taken as known.** A study that estimates it faces the results of the extension above.
- **Scope of the study.** Two equal classes, 25 units per part, sensitivity and specificity near 0.95 or 0.85, enriched sampling. Three or more classes, unequal class shares and natural sampling are covered by the calculator's own validation record (below), not by this study.

## What the paper may and may not claim

- **May claim.** With the within-part correlation known, the planned parts gave the planned clustered test a type I error of at most 0.025 (within Monte Carlo error) and a power of 0.814 to 0.843 under the exact rule and 0.789 to 0.829 under the score rule in every scenario inside SCOPE's model in which SCOPE checks the plan (every part holds the same number of units), for one class per part and for both classes in every part. The class-specific design effect reproduced the simulated variance within 0.97 to 1.03.
- **Must qualify.** With variable yields the clustered check does not run; SCOPE then sizes the score rule from its large-sample count and the exact rule by the design effect alone, and says so; the power was then 0.814 to 0.826 under the score rule and 0.818 to 0.843 under the exact rule. With classes mixed within parts and independent units the units of a class are a random count; the power was then 0.809 to 0.820 under the exact rule (0.816 at a fixed count) and 0.818 to 0.824 under the score rule (0.800 at a fixed count). The power is per endpoint.
- **May not claim.** That the planned parts suffice for an analysis that estimates the correlation, or under informative yields.
- **Results wording.** "With the correlation within a part known, the planned number of parts gave the test for clustered units of the selected rule a type I error of at most 2.5% and a power of 0.79 to 0.84, whether each part held one class or both. When the number of units varied from part to part, SCOPE sized the score rule from its large-sample count, and the score rule then reached a power of 0.81 to 0.83. A study that estimates the correlation is outside what SCOPE plans: at the same number of parts a test with a cluster-robust variance had a power of 0.84 to 0.87 but rejected a true null hypothesis in 4.3% to 6.2% of studies, and on the logit scale it kept 2.5% to 3.6% with a power of 0.71 to 0.75."
- **Discussion wording.** "The count for a claim on units inside a part is the number of parts needed when the correlation within a part is known and the test for clustered units of the selected rule is used. A study that will estimate that correlation should plan its own clustered analysis from pilot data, with a sensitivity analysis over the correlation and the class mix or a simulation of the analysis it has prespecified."

## The calculator's own validation record (not re-run here)

The calculator repository holds, in its `test-data/` folder, a validation record of the class-specific design effect (a JSON file, SHA-256 `02383b61d28f24e717006b343419b41f681ff5e8f8a9b212520200283a3e4b5e`; R script inside the record; 10,000 studies per cell; extracted to `results/k-record-54-cells.csv`). It covers 54 cells: two and three classes, enriched and natural sampling, 5, 25 and 26 units per part, class clustering 0, 0.3 and 1, and plans under the exact rule only. Its own summary reports:

- empirical over model design effect 0.963 to 1.110 (mean 1.005; 224 endpoints);
- two classes with ρ_u above 0 (35 cells): power of the binding endpoints 0.792 to 0.840 for the exact clustered test and 0.781 to 0.801 for the clustered score test; type I error at most 0.027 and 0.023;
- two classes with ρ_u = 0 (9 cells): power 0.759 to 0.803 (exact test) and 0.759 to 0.812 (score test), the random class count described above;
- three classes (8 cells): power 0.876 to 1.000 for every endpoint, because SCOPE applies an upper bound there.

This study used the same kind of generator with its own seeds, the default class clustering of 0.25, plans under both rules and 20,000 studies per cell; its results agree with the record where the two overlap.

## Deviations from the protocol

- The expectation written in the protocol, that the plan would hold in mechanisms 1, 2, 4 and 5 and in part 2 at ρ_u above 0, was met under both rules; with variable yields (mechanism 2) the sixth build sizes the score rule from its large-sample count (#566), the change for which this run was made under the deviation of the protocol. The criterion and the analyses were not changed.
- The search of part 1 extends the convolution by one part at a time instead of recomputing it for every part count; the results are identical.
- The simulations were started twice and stopped before any result had been written, to shorten the computation (the skipped convolutions described in the protocol, and the change of the search above). Seeds are fixed per cell, so the results do not depend on this.
- The exploratory analysis of more parts runs the analyses that estimate the correlation and the negative control; the planned tests were not repeated there.
- The Rao & Scott 1992 paper was not at hand; the variance form was confirmed against `sandwich` and `geepack`.
- The compiled `bbtail.so` is not kept; `scripts/run_all.sh` compiles it.

## Files

`protocol.md`, `summary.md`, `R-session.txt`, `R-session-joint.txt`, `R-session-more-parts.txt`, `scripts/` (`scope_values.js`, `bbtail.c`, `k_sim.R`, `k_summary.R`, `make_sup_tables.py`, `make_summary_md.py`, `run_all.sh`), `results/` (`scope-values.json`, `scope-values.csv`, `methods-text.txt`, `k-checks.txt`, `k-exact-known-rho.csv`, `k-main.csv`, `k-mechanisms.csv`, `k-joint.csv`, `k-more-parts.csv`, `summary.csv`, `k-cells.csv`, `k-joint-cells.csv`, `k-more-parts-first.csv`, `k-headline.json`, `k-sawtooth.csv`, `k-tables.md`, `k-table-manuscript.md`, `k-record-54-cells.csv`), `logs/`. Part 1: `../../scripts/v9332_units_sim.R`, `../../results/v9332-units-within-parts.csv`, `../../results/v9332-units-naive.csv`, `../../tables/fragments/plan-table-S11.md`.


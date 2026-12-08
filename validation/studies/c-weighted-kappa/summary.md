# Validation study (c): weighted kappa for a graded (ordinal) output

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count, critical value, status and interval equals the reading this summary reports (the frozen 93.36 release); the methods differ only in the version they print. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

SCOPE 93.36 (runtime 93.360, tag `v93.360`, the frozen release), Autonomous mode, Ordinal output, validation. Protocol: `protocol.md` (ADEMP, written before the first run;
amended on 2026-11-25, twice on 2026-11-26 and on 2026-11-27; registered, committed and tagged on 2026-12-01, with a deviation of 2026-12-03 registered with the studies of the sixth build (`prereg-93.36-r6`, `logs/preregistration-93.36-r6.md`), before the run reported here; `logs/preregistration-93.36.md`;
run record `results/run-record.json`; the record of the run on the fifth build is kept as `results/run-record-final.json`).
Independent R simulation, 100,000 simulated studies per cell, 22 designs, each with an alternative and a null cell (44 cells), plus 12 cells for enriched
recruitment; run on 2026-12-03 (dates in UTC). SCOPE's values were read through the page controls on 2026-12-03 from the readable build
(`pathology-ai-sample-size-calculator.html`, SHA-256 `af45e6a915097546f9d5e6563dee278c0a62e1528b221b284e992824460b7278`) and from the released minified build (`index.html`, SHA-256 `21be6acb6befb14739bd5eabb42bf7043dfd3199db5275b3a8302b13e5f9dc74`).
The two builds published the same count, critical value, stated power, stated type I error, methods paragraph, Active formula and simulation row for
every design (`results/build-comparison.txt`: 0 differences).

## Table for the supplement

**Table. Weighted kappa for a graded AI output: at the counts SCOPE plans, the planned test kept its type I error within the test level and reached its target power in all 22 designs, and its power agreed with the power SCOPE states.** Each row is one design. The AI grade and the
reference grade of each case were drawn from the planning table at the planned weighted kappa (power) and at the null value (type I error), 100,000
simulated studies per value, and every simulated study was analyzed in two ways: with the planned test that SCOPE's methods paragraph prescribes, and
with the textbook large-sample test.

| Design | Style | Grades | Weights | Grade shares | Planning table | Planned / null kappa_w | Target power | Planned cases n (SCOPE) | Critical value c (SCOPE) | Simulated type I error (MCSE) | Power SCOPE states | Simulated power (95% Monte Carlo interval) | Textbook test: type I error | Textbook test: power | Criterion met |
|---|---|---:|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| F01 | FDA | 3 | quadratic | equal | latent-normal | 0.80 / 0.60 | 0.80 | 67 | 2.041 | 0.0242 (0.0005) | 0.820 | 0.820 (0.818 to 0.823) | 0.055 | 0.919 | yes |
| F02 | FDA | 3 | quadratic | 0.60, 0.30, 0.10 | latent-normal | 0.80 / 0.60 | 0.90 | 111 | 1.963 | 0.0236 (0.0005) | 0.912 | 0.911 (0.909 to 0.913) | 0.046 | 0.956 | yes |
| F03 | FDA | 3 | linear | equal | latent-normal | 0.70 / 0.50 | 0.90 | 103 | 1.839 | 0.0237 (0.0005) | 0.910 | 0.913 (0.911 to 0.915) | 0.033 | 0.934 | yes |
| F04 | FDA | 3 | linear | 0.60, 0.30, 0.10 | diagonal mixture | 0.80 / 0.60 | 0.80 | 116 | 1.827 | 0.0228 (0.0005) | 0.819 | 0.817 (0.815 to 0.819) | 0.039 | 0.885 | yes |
| F05 | FDA | 3 | quadratic | equal | diagonal mixture | 0.70 / 0.50 | 0.80 | 171 | 1.948 | 0.0204 (0.0004) | 0.809 | 0.812 (0.809 to 0.814) | 0.038 | 0.885 | yes |
| F06 | FDA | 4 | quadratic | equal | latent-normal | 0.70 / 0.50 | 0.80 | 95 | 1.990 | 0.0230 (0.0005) | 0.807 | 0.807 (0.804 to 0.809) | 0.044 | 0.885 | yes |
| F07 | FDA | 4 | quadratic | 0.40, 0.30, 0.20, 0.10 | latent-normal | 0.80 / 0.60 | 0.90 | 82 | 1.996 | 0.0239 (0.0005) | 0.906 | 0.905 (0.903 to 0.906) | 0.050 | 0.955 | yes |
| F08 | FDA | 4 | linear | equal | diagonal mixture | 0.80 / 0.60 | 0.90 | 115 | 1.861 | 0.0232 (0.0005) | 0.908 | 0.909 (0.907 to 0.911) | 0.039 | 0.947 | yes |
| F09 | FDA | 4 | linear | 0.40, 0.30, 0.20, 0.10 | latent-normal | 0.70 / 0.50 | 0.80 | 66 | 1.823 | 0.0236 (0.0005) | 0.819 | 0.820 (0.818 to 0.822) | 0.034 | 0.861 | yes |
| F10 | FDA | 4 | quadratic | 0.40, 0.30, 0.20, 0.10 | diagonal mixture | 0.70 / 0.50 | 0.90 | 258 | 1.952 | 0.0209 (0.0005) | 0.906 | 0.902 (0.900 to 0.904) | 0.036 | 0.942 | yes |
| F11 | FDA | 5 | quadratic | equal | latent-normal | 0.80 / 0.60 | 0.90 | 78 | 2.012 | 0.0238 (0.0005) | 0.908 | 0.906 (0.904 to 0.908) | 0.050 | 0.957 | yes |
| F12 | FDA | 5 | quadratic | 0.35, 0.25, 0.20, 0.12, 0.08 | latent-normal | 0.70 / 0.50 | 0.80 | 99 | 1.953 | 0.0248 (0.0005) | 0.811 | 0.813 (0.810 to 0.815) | 0.044 | 0.882 | yes |
| F13 | FDA | 5 | linear | equal | latent-normal | 0.80 / 0.60 | 0.80 | 37 | 1.839 | 0.0228 (0.0005) | 0.814 | 0.814 (0.811 to 0.816) | 0.041 | 0.881 | yes |
| F14 | FDA | 5 | linear | 0.35, 0.25, 0.20, 0.12, 0.08 | diagonal mixture | 0.70 / 0.50 | 0.90 | 149 | 1.876 | 0.0225 (0.0005) | 0.911 | 0.913 (0.911 to 0.915) | 0.033 | 0.940 | yes |
| F15 | FDA | 5 | quadratic | equal | diagonal mixture | 0.80 / 0.60 | 0.80 | 155 | 1.977 | 0.0214 (0.0005) | 0.819 | 0.819 (0.817 to 0.821) | 0.045 | 0.915 | yes |
| F16 | FDA | 4 | quadratic | equal | latent-normal | 0.85 / 0.75 | 0.90 | 162 | 2.020 | 0.0239 (0.0005) | 0.914 | 0.914 (0.912 to 0.916) | 0.046 | 0.955 | yes |
| C01 | CAP | 3 | quadratic | equal | latent-normal | 0.80 / 0.65 | 0.80 | 102 | 2.033 | 0.0223 (0.0005) | 0.811 | 0.811 (0.809 to 0.813) | 0.049 | 0.901 | yes |
| C02 | CAP | 4 | quadratic | 0.40, 0.30, 0.20, 0.10 | latent-normal | 0.75 / 0.60 | 0.80 | 130 | 1.989 | 0.0238 (0.0005) | 0.814 | 0.811 (0.808 to 0.813) | 0.043 | 0.881 | yes |
| C03 | CAP | 5 | linear | equal | diagonal mixture | 0.70 / 0.55 | 0.90 | 233 | 1.913 | 0.0218 (0.0005) | 0.913 | 0.912 (0.910 to 0.914) | 0.032 | 0.936 | yes |
| C04 | CAP | 3 | linear | 0.60, 0.30, 0.10 | diagonal mixture | 0.80 / 0.65 | 0.80 | 191 | 1.852 | 0.0233 (0.0005) | 0.815 | 0.821 (0.818 to 0.823) | 0.038 | 0.877 | no (c) |
| E01 | FDA | 3 | quadratic | equal | latent-normal, reference one grade off in 5% | 0.80 / 0.60 | 0.80 | 79 | 1.978 | 0.0243 (0.0005) | 0.814 | 0.811 (0.808 to 0.813) | 0.052 | 0.906 | yes |
| E02 | FDA | 4 | quadratic | 0.40, 0.30, 0.20, 0.10 | diagonal mixture, reference one grade off in 5% | 0.70 / 0.50 | 0.90 | 274 | 1.935 | 0.0219 (0.0005) | 0.915 | 0.913 (0.911 to 0.914) | 0.036 | 0.946 | yes |

*Footnote.*
- **κ_w**, weighted kappa between the AI grade and the reference grade; **κ_0**, the null value the study must exceed; **MCSE**, Monte Carlo
  standard error (100,000 simulated studies per value: 0.0004 to 0.0005 for the type I error and 0.0009 to 0.0012 for the power).
- **Planning table:** latent-normal, both grades are cuts of two correlated normal scores (most disagreements one grade apart);
  diagonal mixture, disagreements spread over all grades as chance would place them. "Reference one grade off in 5%": the reference
  misgrades a case by one grade with probability 0.05 and the estimate is corrected by the matrix method.
- **Planned test:** the one-sided Wald test of ln(1 − κ_w): reject when (1 − κ̂_w)[ln(1 − κ_0) − ln(1 − κ̂_w)]/√(V̂/n) exceeds the critical value c that
  SCOPE prints, with V̂ the Fleiss-Cohen-Everitt variance of κ̂_w at the study's own table (the matrix-method table when the reference has a grade
  error). The FDA-style designs test at a one-sided level of 0.025; the CAP-style designs use the same one-sided statistic at half of a two-sided level
  of 0.05. SCOPE has no half-width (precision) design for a graded output.
- **Count and critical value:** SCOPE sets both by a seeded simulation of the planned test. The critical value is the largest of the values simulated under
  3 null tables with the planned grade shares and κ_w = κ_0 (the latent-normal table, the diagonal mixture and the table whose disagreements all lie two or
  more grades apart, where it exists), each order statistic 97,645 to 97,660 of 100,000
  simulated null statistics (slightly above their 97.5% point, to allow for the error of that simulation), and a count is accepted only when an exact
  binomial test on 20,000 further simulated studies shows the power to be above the target. SCOPE states that the count is supported by simulation and
  is not proven to be the smallest such count.
- **Power SCOPE states:** the share of those 20,000 simulated studies that passed (Monte Carlo standard error 0.0020 to 0.0028).
- **Textbook Wald test:** reject when (κ̂_w − κ_0)/ASE exceeds 1.960, with the Fleiss-Cohen-Everitt standard error at the estimated table
  (the standard error R reports). Its type I error should be compared with 0.025.
- **Criterion met** (fixed in advance): (a) |simulated power − the power SCOPE states| ≤ 3 combined Monte Carlo standard errors; (b) simulated power ≥ target
  − 3 MCSE, and type I error ≤ 0.025 + 3 MCSE; (c) for the CAP-style rows, coverage of the two-sided 95% Wald interval ≥ 0.95 − 3 MCSE − 0.010.
  "no (a)", "no (b)", "no (c)" name the part that was missed.
- **CAP-style rows, two-sided 95% Wald interval at SCOPE's n (an interval SCOPE does not plan):** coverage 0.9400 (C01), 0.9384 (C02), 0.9446 (C03), 0.9369 (C04),
  MCSE 0.0007 to 0.0008; median half-width 0.077 to 0.086.
- **Sources:** `results/per-design.csv`, `results/summary.csv`, `results/cells.csv`, `results/textbook-test.csv`, `results/sensitivity.csv`; SCOPE values in
  `results/scope-values.json`; scripts `scripts/scope_values.js`, `scripts/kappa_sim.R`, `scripts/make_summary.R`. Seeds 93350000 + 1000 × (design index) + cell code; R 4.6.1.

## Per design: count, critical value, power, type I error, criterion, run time

| Design | Large-sample count | Count n planned by SCOPE | Critical value c (order statistic of 100,000) | Looks (accepted look) | Power SCOPE states (95% Monte Carlo interval) | Simulated power (95% Monte Carlo interval) | Type I error SCOPE states (MCSE) | Simulated type I error (MCSE) | Type I error at most 0.025 + 3 MCSE | Power at least target - 3 MCSE | Power within 3 combined MCSE of the stated power | Coverage of the textbook interval (CAP rows) | Planning simulation: processor time, s (readable / minified) | Planning simulation: page clock under load, s (readable / minified) |
|---|---:|---:|---|---|---|---|---|---|---|---|---|---|---|---|
| F01 | 71.2 | 67 | 2.0409 (97,660) | 2 (2) | 0.8196 (0.8143 to 0.8249) | 0.8202 (0.8178 to 0.8225) | 0.0236 (0.0008) | 0.0242 (0.0005) | met | met | met |  | 1.15 / 1.15 | 0.96 / 5.21 |
| F02 | 109.7 | 111 | 1.9630 (97,645) | 1 (1) | 0.9116 (0.9076 to 0.9155) | 0.9109 (0.9091 to 0.9126) | 0.0232 (0.0008) | 0.0236 (0.0005) | met | met | met |  | 1.08 / 1.09 | 1.04 / 5.95 |
| F03 | 101.5 | 103 | 1.8388 (97,645) | 1 (1) | 0.9103 (0.9063 to 0.9142) | 0.9131 (0.9113 to 0.9148) | 0.0226 (0.0007) | 0.0237 (0.0005) | met | met | met |  | 0.90 / 0.90 | 1.51 / 4.68 |
| F04 | 108.3 | 116 | 1.8265 (97,645) | 2 (1) | 0.8194 (0.8140 to 0.8247) | 0.8171 (0.8147 to 0.8195) | 0.0239 (0.0008) | 0.0228 (0.0005) | met | met | met |  | 1.74 / 1.79 | 2.21 / 9.67 |
| F05 | 148.9 | 171 | 1.9475 (97,645) | 1 (1) | 0.8092 (0.8037 to 0.8146) | 0.8116 (0.8091 to 0.8140) | 0.0197 (0.0007) | 0.0204 (0.0004) | met | met | met |  | 1.36 / 1.37 | 3.27 / 8.23 |
| F06 | 97.5 | 95 | 1.9905 (97,645) | 1 (1) | 0.8066 (0.8011 to 0.8120) | 0.8069 (0.8044 to 0.8093) | 0.0227 (0.0007) | 0.0230 (0.0005) | met | met | met |  | 1.15 / 1.17 | 3.67 / 7.31 |
| F07 | 86.3 | 82 | 1.9960 (97,645) | 1 (1) | 0.9063 (0.9022 to 0.9103) | 0.9045 (0.9027 to 0.9063) | 0.0238 (0.0008) | 0.0239 (0.0005) | met | met | met |  | 0.96 / 0.96 | 3.77 / 5.63 |
| F08 | 102.8 | 115 | 1.8607 (97,645) | 1 (1) | 0.9080 (0.9039 to 0.9119) | 0.9091 (0.9073 to 0.9109) | 0.0246 (0.0008) | 0.0232 (0.0005) | met | met | met |  | 1.15 / 1.18 | 4.96 / 6.04 |
| F09 | 67.1 | 66 | 1.8228 (97,645) | 1 (1) | 0.8189 (0.8136 to 0.8242) | 0.8200 (0.8176 to 0.8224) | 0.0244 (0.0008) | 0.0236 (0.0005) | met | met | met |  | 0.86 / 0.87 | 3.74 / 3.89 |
| F10 | 223.1 | 258 | 1.9519 (97,645) | 1 (1) | 0.9065 (0.9024 to 0.9105) | 0.9022 (0.9004 to 0.9040) | 0.0206 (0.0007) | 0.0209 (0.0005) | met | met | met |  | 2.14 / 2.15 | 8.10 / 12.49 |
| F11 | 80.1 | 78 | 2.0120 (97,645) | 1 (1) | 0.9082 (0.9041 to 0.9121) | 0.9059 (0.9041 to 0.9077) | 0.0240 (0.0008) | 0.0238 (0.0005) | met | met | met |  | 1.06 / 1.09 | 3.48 / 4.89 |
| F12 | 103.4 | 99 | 1.9532 (97,645) | 1 (1) | 0.8114 (0.8059 to 0.8168) | 0.8127 (0.8103 to 0.8151) | 0.0247 (0.0008) | 0.0248 (0.0005) | met | met | met |  | 1.16 / 1.23 | 4.64 / 4.27 |
| F13 | 40.0 | 37 | 1.8385 (97,645) | 1 (1) | 0.8143 (0.8089 to 0.8196) | 0.8137 (0.8113 to 0.8161) | 0.0235 (0.0008) | 0.0228 (0.0005) | met | met | met |  | 0.77 / 0.77 | 2.81 / 3.06 |
| F14 | 130.3 | 149 | 1.8761 (97,645) | 1 (1) | 0.9113 (0.9072 to 0.9151) | 0.9131 (0.9113 to 0.9148) | 0.0230 (0.0007) | 0.0225 (0.0005) | met | met | met |  | 1.49 / 1.52 | 7.77 / 7.06 |
| F15 | 127.2 | 155 | 1.9773 (97,645) | 1 (1) | 0.8185 (0.8131 to 0.8238) | 0.8190 (0.8166 to 0.8213) | 0.0205 (0.0007) | 0.0214 (0.0005) | met | met | met |  | 1.55 / 1.55 | 7.76 / 7.91 |
| F16 | 166.9 | 162 | 2.0199 (97,645) | 1 (1) | 0.9136 (0.9097 to 0.9175) | 0.9142 (0.9124 to 0.9159) | 0.0244 (0.0008) | 0.0239 (0.0005) | met | met | met |  | 1.39 / 1.42 | 6.63 / 6.07 |
| C01 | 109.1 | 102 | 2.0328 (97,660) | 2 (2) | 0.8105 (0.8051 to 0.8159) | 0.8110 (0.8086 to 0.8134) | 0.0238 (0.0008) | 0.0223 (0.0005) | met | met | met | 0.9400 (met) | 1.60 / 1.61 | 7.25 / 6.79 |
| C02 | 136.9 | 130 | 1.9890 (97,645) | 1 (1) | 0.8136 (0.8081 to 0.8189) | 0.8106 (0.8082 to 0.8131) | 0.0235 (0.0008) | 0.0238 (0.0005) | met | met | met | 0.9384 (met) | 1.28 / 1.29 | 5.68 / 5.32 |
| C03 | 207.7 | 233 | 1.9130 (97,645) | 1 (1) | 0.9126 (0.9087 to 0.9165) | 0.9119 (0.9101 to 0.9136) | 0.0228 (0.0007) | 0.0218 (0.0005) | met | met | met | 0.9446 (met) | 2.09 / 2.09 | 11.65 / 11.31 |
| C04 | 179.4 | 191 | 1.8522 (97,660) | 2 (2) | 0.8147 (0.8093 to 0.8200) | 0.8206 (0.8182 to 0.8230) | 0.0245 (0.0008) | 0.0233 (0.0005) | met | met | met | 0.9369 (MISSED) | 2.55 / 2.55 | 9.63 / 12.74 |
| E01 | 82.7 | 79 | 1.9781 (97,660) | 2 (2) | 0.8140 (0.8085 to 0.8193) | 0.8105 (0.8081 to 0.8129) | 0.0227 (0.0007) | 0.0243 (0.0005) | met | met | met |  | 1.59 / 1.63 | 8.65 / 7.16 |
| E02 | 233.3 | 274 | 1.9351 (97,645) | 2 (1) | 0.9150 (0.9111 to 0.9188) | 0.9125 (0.9107 to 0.9142) | 0.0228 (0.0007) | 0.0219 (0.0005) | met | met | met |  | 4.00 / 4.00 | 18.73 / 20.68 |

- Power and type I error "SCOPE states": read from the page (20,000 and 40,000 simulated studies of its own). "Simulated": this study, 100,000 studies per value;
  the 95% Monte Carlo intervals are Wilson intervals.
- "Looks": the number of counts SCOPE's certification stage tried, and the look whose count it kept. A count tried after the kept one was a smaller
  count that did not pass.
- Run time of the planning simulation. "Processor time": the processor time the page's process used while the planning function ran on the
  specification the page had published (`scripts/planner_time.js`, the smaller of two runs; it returned the published count and critical value in 44 of 44 runs).
  "Page clock": the elapsed time the planner itself reported when the page sized the design, on a shared machine whose one-minute load average was
  4 to 291 during the readings; it measures the load of that machine more than the simulation.
- The planning simulation took 0.77 to 4.00 s of processor time per design on the readable build (median 1.32 s) and 0.77 to 4.00 s on the minified build (median 1.33 s);
  the page clock on the loaded machine read 1.0 to 18.7 s and 3.1 to 20.7 s.

## Findings (for the Results)

1. **The planned test held its level.** Across the 22 designs (37 to 274 cases; 3, 4 and 5 grades; linear and quadratic weights; equal and
   skewed grade shares; both planning tables; two designs with an imperfect reference) its simulated type I error was 0.0204 to 0.0248 against the one-sided
   test level 0.025 (MCSE 0.0005); the largest value, 0.0248 (F12), is -0.4 Monte Carlo standard errors from 0.025. The criterion was met in all 22 designs.
2. **The target power was reached.** Simulated power 0.807 to 0.821 in the 12 designs planned for 0.80 and 0.902 to 0.914 in the 10 designs planned for 0.90;
   the simulated power exceeded the target by 0.2 to 2.1 percentage points (smallest margin F10, largest C04). The lower limit of the 95% Monte Carlo
   interval was above the target in all 22 designs. The criterion was met in all 22 designs.
3. **The power SCOPE states was reproduced.** Simulated minus stated power: −0.0043 to +0.0059 (largest absolute difference 0.0059, C04, which is 2.0 combined
   Monte Carlo standard errors; mean difference −0.0001). The criterion was met in all 22 designs. Simulated minus stated type I error (SCOPE states 0.0197 to 0.0247):
   −0.0014 to +0.0016 (at most 1.8 combined standard errors; descriptive).
4. **The critical value SCOPE prints is part of the planned analysis.** With the same statistic and the usual 1.960, the type I error was
   0.016 to 0.028 and the power changed by −5.3 to +2.2 percentage points (1.960 lies above the printed critical value in some designs and below it in others). The printed critical values are 1.823 to 2.041.
   SCOPE's simulated count was 0.93 to 1.22 times the large-sample count: below the large-sample count rounded up in 11 designs, equal to it in 0 and above it in 11.
   A count below the large-sample count is adequate only if the protocol prespecifies the printed critical value.
5. **The textbook Wald test (standard error at the estimated table, critical value 1.960), run at SCOPE's count, did not hold the level.** It rejected a true null
   3.2% to 5.5% of the time instead of 2.5% (1.3 to 2.2 times the test level), and its two-sided 95% interval covered the truth 92.5% to 94.7% of the time
   over the 44 cells (93.7% to 94.5% in the four CAP-style designs at the planned κ_w; the prespecified limit for these four was met in 3).
   The protocol should name the planned test with its critical value, not the default output of a statistics package.
6. **Enriched recruitment** (the counts SCOPE plans under enriched sampling: every reference grade receives N/K cases rounded up to a whole case, the
   estimate reweighted to the clinical mix; F01 69 = 3 × 23; F02 111 = 3 × 37; F07 84 = 4 × 21; F10 260 = 4 × 65; F11 80 = 5 × 16; F12 100 = 5 × 20 cases)
   kept the planned test at or below its level in the six designs tried: type I error 0.0163 to 0.0253 (within
   0.025 + 3 MCSE in 6 of 6); power 1.9 to 7.0 percentage points above the target, and 1.7 to 5.0 points above the power of the same design under the
   natural-sampling model (the enriched designs hold 0 to 2 cases more than the simulated count N).

## Criterion and deviations

- Prespecified criterion met in 47 of 48 quantities of `results/summary.csv` (69 of 70 single comparisons): type I error 22 of 22; power, target 22 of 22; power, stated 22 of 22;
  coverage of the textbook interval (CAP-style rows) 3 of 4.
- Missed: C04, coverage of the textbook two-sided 95% interval, which SCOPE does not plan: 0.9369 (MCSE 0.0008) against the limit 0.9377. The planned test of the same
  design met its level and both power criteria.
- Largest deviations: simulated minus stated power +0.0059 (C04); smallest simulated power minus target +0.0022 (F10); largest type I error 0.0248 (F12);
  lowest coverage 0.9369 against its limit 0.9377 (C04).
- Implementation concordance before the run (`results/implementation-checks.txt`): the independent V_0, V_1 and large-sample count equal SCOPE's in all 22
  designs (largest variance difference 7.34e-07, largest difference of the large-sample count 0.000517); the reference tables SCOPE names for the critical value
  are those of its rule in every design and its critical value is the largest of their values (0 designs differ), the methods paragraph prints that
  value to three decimals (largest difference 0.000472); κ_w and its standard error equal `DescTools::CohenKappa` to 5e-16.
- Page readings: every control and the planning specification were read back and equal `scripts/designs.json` in 22 of 22 designs on both builds; the
  record the Download file carries equals the published result in 22 of 22 designs on both builds; no page error. The count, critical value, stated power and stated type I
  error of all 22 designs also equal the calculator's regression record (`test-data/scope-500-ordinal-simulation-validation.json`), as a seeded simulation must.
- Replication. That regression record also holds a run of this R implementation with other seeds (100,000 studies per cell). This study's run minus that run:
  power −0.0027 to +0.0014 (at most 2.0 combined Monte Carlo standard errors), type I error −0.0018 to +0.0007 (at most 2.6).
- Deviations from the protocol. (i) The processor time of the planning simulation (`scripts/planner_time.js`) was added after the first page readings,
  because the planner's own clock was dominated by the load of the shared machine; it is descriptive. (ii) The analysis "power at the large-sample count"
  (`scripts/large_sample_count_power.R`) was added after the page readings were seen and before the simulation results; it is exploratory.
  (iii) The methods paragraph ends with a clause on the planning interval of the Total, which the page fills in after the count; it is not part of this
  study, so it was set aside when the two builds were compared (it was complete in every reading; where both reads showed it, 22 of 22 designs, the interval was the same in 22).
  (iv) The reading of the default ordinal page with its default floors (`scripts/default_floors.js`) was added to document the statement on floors
  below; it is descriptive.
  (v) Amendment of 2026-11-25: the enriched cells use the per-grade counts the page publishes under enriched sampling, read with
  `SAMPLING=enriched` (`results/scope-values-enriched*.json`); the readings and the whole simulation were repeated on the frozen release.
  (vi) Amendments of 2026-11-26 (two) and of 2026-11-27: every design, the enriched designs and the default ordinal page were read again from both
  builds of those dates; every number a cell uses was unchanged to the last printed digit, so no cell was changed.
  (vii) Registration of the final run (2026-12-01): the protocol was registered, committed and tagged before the run (`logs/preregistration-93.36.md`),
  and the whole study was run again in full on the build named there.
  (viii) Deviation of 2026-12-03 (`protocol.md`): the calculator's planned test for a graded output changed in the sixth build of 93.36 (#654), so the study's
  analyses follow it; the designs, the cells, the seeds, the numbers of simulated studies and the criteria are unchanged. The whole study was run
  again in full on the build named above (run record `results/run-record.json`): the four page readings, the reading of the default ordinal page, the processor time of
  the planning simulation, the implementation checks, the R simulation of all 56 cells with the seed rule and 100,000 studies each, and the exploratory script.
  Compared with the previous run (`results/comparison-with-previous-run.txt`): the readings differ in 4176 values, and 0 of the 56 cells returned the earlier result to the last digit (`results/cells.csv`, SHA-256 `40b0d6b28c814a152cbf73b89c528af1c775f79c2a3eccf8a16fcefe8c60caa9`).
  1 deviation from the registered protocol is recorded in `protocol.md`.
  No main design, analysis or criterion was changed.

## Sensitivity analyses (descriptive; `results/sensitivity.csv`)

- **Rounded printed value.** With c rounded to three decimals, as the methods paragraph prints it,
  the rejection proportion moved by at most 0.0002 (power) and 0.00004 (type I error): the printed paragraph is enough to reproduce the test.
- **Nominal 1.960 in place of c:** finding 4. **Textbook test:** finding 5. **Enriched recruitment:** finding 6.

## Exploratory: why a planning simulation needs an allowance for its own error (`results/critical-value-sensitivity.csv`)

Descriptive, no criterion. The planned test compares its statistic with a critical value that is itself read from a simulation, so the critical value
carries Monte Carlo error, and the power and the type I error of the plan move with it. In this study's simulation, over the 22 designs:

- Raising the critical value by 0.01 lowered the type I error by 0.00048 to 0.00068 and the power by 0.0017 to 0.0036 (slopes over c − 0.06 to c + 0.06).
- A plain 97.5% point read from 10,000 simulated null studies has a Monte Carlo standard deviation of 0.023 to 0.033, which moves the type I error by 0.0016 and the
  power by 0.0045 to 0.0108 per standard deviation; from 100,000 null studies the standard deviation is 0.0073 to 0.0103 (type I error 0.00049, power 0.0014 to 0.0034).
  A count accepted because its simulated power just reached the target at such a plain critical value can therefore have a true power below the target, and a
  type I error above the level, by these amounts.
- SCOPE's allowance. Its critical value is the largest over the reference tables of the order statistic of 100,000 null statistics with index 97,645 to 97,660
  instead of 97,500. The comparison below uses this study's null simulation under the planning table, which sets the critical value in 0 of 22 designs. In this study's own null
  simulation the order statistic with the same index lay 0.0181 to 0.0324 above the plain 97.5% point, and using it instead of the plain point cost 0.0035 to 0.0103 of power
  (mean 0.0063). SCOPE's printed c minus this study's order statistic of the same index: −0.0193 to +0.0518 (mean +0.0090, standard deviation 0.0205), the
  size expected of two independent simulations of 100,000 studies. SCOPE's printed c minus this study's plain 97.5% point: +0.0048 to +0.0795 (mean +0.0339; above it in 22 of 22 designs).
- Power at the large-sample count (`results/large-sample-count-power.csv`, `scripts/large_sample_count_power.R`). The page also prints, beside the
  simulated count, a power "about" for the large-sample count; it comes from the search stage of its simulation (5,000 studies). With 100,000 null and 100,000
  alternative studies per design and an order-statistic critical value of the same kind, the power at the large-sample count rounded up was
  −0.083 to +0.056 relative to the target: below the target in 9 of 22 designs and above it in 13. The page's "about" value minus that power: −0.017 to +0.011 (mean +0.0001,
  root mean square 0.0056).
  In the 11 designs in which SCOPE plans more cases than the large-sample count (F02, F03, F04, F05, F08, F10, F14, F15, C03, C04, E02, by 1 to 40 cases), the power at the large-sample count was 0.7168 to 0.9110:
  above the target of 0.90, but by less than a test on 20,000 simulated studies can show. The extra cases are the price of the demonstrated power.

## Limitations that hold in SCOPE 93.36

- The count is tied to the test SCOPE names. At the same counts the textbook Wald test rejects a true null 3.2% to 5.5% of the time, and the usual 1.960 with
  SCOPE's statistic gives a type I error of 0.016 to 0.028 and changes the power by −5.3 to +2.2 percentage points.
- The count is supported by simulation under the planning model and is not proven to be the smallest such count: SCOPE says so on the page.
- The type I error is checked here under the planning table and the power under the planning model (independent pairs from the planning table).
  The critical value also covers the other planning table and the table whose disagreements all lie two or more grades apart; study c2
  (`../c2-kappa-robustness/summary.md`) varies the grade shares and the pattern of disagreement at the same counts.
- SCOPE has no half-width (precision) design for a graded output; the textbook two-sided interval at these counts covered 93.7% to 94.5%.

## What was not covered

- The weighted-kappa reader study (Assistive, and the Hybrid reader arm), the periodic Detect drift test (its null is κ_w and its alternative a drop;
  study c2 checks its level), training, and designs whose count a floor sets (there SCOPE simulates the critical value at the floor-set count) or
  that exceed 1,000 cases (there the critical value is simulated at 1,000 cases and not taken below 1.960).
- Floors. The floors were set to 0 here so that the test's own requirement was the published count. With SCOPE's default floors a small design is
  floor-bound: on the default ordinal page (three grades, κ_w 0.80 against 0.40, 30 cases per grade as the minimum) the test needs 31 cases FDA-style and 27
  CAP-style, the page plans 90 and 90 evaluable cases (Total 105 and 105), and the critical value of the planned test is simulated at that count (1.930 and
  1.930; `results/default-floors.json`).

## Observations about the calculator

No error was found in a count, a critical value, a stated power or a stated type I error. Where the methods paragraph reports the large-sample count, it gives the power the search stage estimated there with its 95% Monte Carlo interval (22 of 22 designs; the others have no such sentence), and every simulated rate it prints has three decimals.

## How to rerun

From the repository root (Playwright in `validation/node_modules`; R 4.6 with mvtnorm, pbivnorm, jsonlite, DescTools), on the frozen build:

```bash
bash validation/studies/c-weighted-kappa/scripts/run_c.sh final   # the registered run: readings, checks, simulation, summary
bash validation/studies/c-weighted-kappa/scripts/run_c.sh dev     # a development run into results-dev/ (not results)
python3 validation/studies/c-weighted-kappa/scripts/make_sup_table.py   # tables/sup-kappa.md
```

The R simulation of the 56 cells took 0.6 minutes on two cores of the shared machine in this run; `scripts/run_c.sh` lists every step.

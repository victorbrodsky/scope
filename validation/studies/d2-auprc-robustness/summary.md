# Study d2: the AUPRC plans under other score shapes: summary

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count equals the reading this summary reports (the frozen 93.36 release); the methods differ only in the version they print. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

Protocol: `protocol.md`. Results: `results/cells.csv`; code checks `results/code-checks.csv`; SCOPE values `results/scope-values.json`.

- Planned test (testing route): type I error at most 0.0226 (N1, shape bl0.5; limit 0.0312); 67 of 67 criterion cells within the criterion.
- Planned interval (estimation route): coverage at least 0.9635 (C1, shape bl0.5; limit 0.9384); 47 of 47 criterion cells within the criterion.
- Power under the planning model 0.908 to 0.995; with positive scores half as spread as the negative scores 0.470 to 0.763.
- Stress shapes (no criterion): type I error at most 0.0242, coverage at least 0.9353.
- Shapes that cannot reach the AUPRC of a cell: C1 mixn0.05, C1 mixp0.15, C2 mixn0.05, C2 mixp0.15, E1 mixn0.05, E1 mixp0.15, E1B mixn0.05, E1B mixp0.15, N1 mixn0.05, N1 mixp0.15.

::: {.landscape}
: **Table {TS:auprc-robustness}.** The AUPRC test and interval that SCOPE plans, under score shapes other than the planning model. *Simulation.* At the counts, critical values and multipliers SCOPE publishes, the type I error and the power of the planned test (testing route) and the coverage of the planned interval (estimation route) were simulated under 17 score shapes. Each simulated study has the cases SCOPE plans and is analyzed with the planned test or interval; the AUPRC is held at the floor (type I error) or at the anticipated value (power, coverage) under each shape. The level held in 67 of 67 test cells and the coverage in 47 of 47 interval cells of the criterion set.

| Score shape | E1: type I error (power) | E1B: type I error (power) | E3: type I error (power) | N1: type I error (power) | C1: coverage (half-width at most W) | C2: coverage (half-width at most W) | C3: coverage (half-width at most W) |
|:---|---:|---:|---:|---:|---:|---:|---:|
| normal, positive SD 0.5 times the negative SD | 0.0146 (0.56) | 0.0192 (0.76) | 0.0158 (0.55) | 0.0108 (0.64) | 0.983 (0.28) | 0.992 (0.31) | 0.971 (0.11) |
| normal, positive SD 0.6 times the negative SD | 0.0104 (0.64) | 0.0161 (0.86) | 0.0197 (0.64) | 0.0063 (0.73) | 0.988 (0.36) | 0.989 (0.43) | 0.973 (0.19) |
| normal, positive SD 0.71 times the negative SD | 0.0068 (0.73) | 0.0132 (0.93) | 0.0183 (0.74) | 0.0037 (0.80) | 0.986 (0.47) | 0.991 (0.54) | 0.979 (0.32) |
| normal, positive SD 0.85 times the negative SD | 0.0031 (0.84) | 0.0088 (0.98) | 0.0170 (0.84) | 0.0015 (0.89) | 0.983 (0.63) | 0.990 (0.69) | 0.980 (0.51) |
| normal, equal spread | 0.0024 (0.91) | 0.0052 (1.00) | 0.0129 (0.91) | 0.0014 (0.93) | 0.985 (0.78) | 0.986 (0.76) | 0.982 (0.72) |
| normal, positive SD 1.41 times the negative SD | 0.0005 (0.99) | 0.0034 (1.00) | 0.0115 (0.98) | 0.0006 (0.95) | 0.980 (0.97) | 0.985 (0.73) | 0.981 (0.98) |
| normal, positive SD 2 times the negative SD | 0.0003 (1.00) | 0.0026 (1.00) | 0.0091 (0.99) | 0.0010 (0.90) | 0.980 (1.00) | 0.985 (0.49) | 0.978 (1.00) |
| logistic, positive SD 0.5 times the negative SD | 0.0199 (0.49) | 0.0215 (0.57) | 0.0124 (0.47) | 0.0226 (0.49) | 0.964 (0.24) | 0.973 (0.22) | 0.967 (0.06) |
| logistic, positive SD 0.6 times the negative SD | 0.0195 (0.52) | 0.0225 (0.65) | 0.0172 (0.53) | 0.0161 (0.53) | 0.978 (0.28) | 0.986 (0.25) | 0.965 (0.09) |
| logistic, positive SD 0.71 times the negative SD | 0.0144 (0.58) | 0.0209 (0.74) | 0.0204 (0.61) | 0.0124 (0.58) | 0.985 (0.33) | 0.990 (0.29) | 0.970 (0.16) |
| logistic, positive SD 0.85 times the negative SD | 0.0089 (0.66) | 0.0167 (0.82) | 0.0216 (0.70) | 0.0087 (0.67) | 0.989 (0.41) | 0.990 (0.36) | 0.974 (0.26) |
| logistic, equal spread | 0.0046 (0.74) | 0.0118 (0.89) | 0.0181 (0.78) | 0.0040 (0.73) | 0.987 (0.51) | 0.991 (0.43) | 0.979 (0.38) |
| logistic, positive SD 1.41 times the negative SD | 0.0015 (0.89) | 0.0046 (0.98) | 0.0150 (0.91) | 0.0008 (0.85) | 0.983 (0.76) | 0.989 (0.49) | 0.980 (0.74) |
| logistic, positive SD 2 times the negative SD | 0.0004 (0.97) | 0.0032 (1.00) | 0.0110 (0.98) | 0.0006 (0.86) | 0.981 (0.92) | 0.987 (0.36) | 0.980 (0.96) |
| bi-exponential | 0.0006 (1.00) | 0.0026 (1.00) | 0.0101 (0.99) | 0.0006 (0.82) | 0.980 (1.00) | 0.985 (0.23) | 0.980 (1.00) |
| normal, 15% of positives scored as negatives | 0.0013 (power not attainable) | 0.0044 (power not attainable) | 0.0135 (0.96) | 0.0005 (power not attainable) | not attainable | not attainable | 0.982 (0.93) |
| normal, 5% of negatives scored as positives | 0.0044 (power not attainable) | 0.0118 (power not attainable) | 0.0169 (0.76) | not attainable | not attainable | not attainable | 0.977 (0.28) |
| normal, positive SD 0.4 times the negative SD (stress) | 0.0167 (0.49) | 0.0196 (0.65) | 0.0094 (0.46) | 0.0152 (0.55) | 0.974 (0.21) | 0.987 (0.23) | 0.964 (0.07) |
| logistic, positive SD 0.4 times the negative SD (stress) | 0.0219 (0.44) | 0.0183 (0.51) | 0.0083 (0.40) | 0.0242 (0.47) | **0.935** (0.22) | 0.949 (0.19) | 0.961 (0.04) |
| normal, positive SD 3 times the negative SD (stress) | 0.0003 (0.99) | 0.0018 (1.00) | 0.0088 (0.99) | 0.0008 (0.80) | 0.980 (0.97) | 0.986 (0.19) | 0.978 (1.00) |

AUPRC, area under the precision-recall curve; SD, standard deviation. E1, AUPRC 0.97 against 0.87, enriched 1:1 (E1B: the Boyd-Eng-Page variance model, whose count sets the plan); E3, 0.88 against 0.80; N1, 0.97 against 0.87 under natural sampling with 20% positive cases; C1, AUPRC 0.97 with target half-width W = 0.05, enriched; C2, the same under natural sampling; C3, AUPRC 0.90. Planned counts: E1 92 + 92 cases, c = 3.110; E1B 146 + 146 cases, c = 2.707; E3 222 + 222 cases, c = 2.324; N1 465 cases, c = 3.013; C1 141 + 141 cases, q~U~ = 4.341, q~L~ = 2.087; C2 755 cases, q~U~ = 4.438, q~L~ = 2.201; C3 186 + 186 cases, q~U~ = 2.921, q~L~ = 2.072. Planned test: T = [logit(A) - logit(AUPRC~0~)] A(1 - A)/V^1/2^ with V the jackknife variance of the estimate, against the critical value c. Planned interval: [expit(logit A - q~U~S), expit(logit A + q~L~S)], S = V^1/2^/(A(1 - A)). Simulated studies per cell: 20,000 (type I error), 10,000 (power), 10,000 (coverage). Criterion fixed in advance: type I error at most 0.025 + 3 SE + 0.003; coverage at least 0.95 - 3 SE - 0.006; values outside it in bold. Stress shapes lie outside the range of the criterion set and carry no criterion. "Not attainable": the shape cannot reach the AUPRC of the cell. Source: `validation/d2-auprc-robustness/results/cells.csv`.

:::


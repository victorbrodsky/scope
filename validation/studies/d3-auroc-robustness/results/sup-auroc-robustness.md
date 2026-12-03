**Table {TS:auroc-robustness}.** The AUROC plans of SCOPE under score shapes other than the planning model. *Simulation.* At the counts and multipliers SCOPE publishes, the coverage of the planned interval (estimation route) and the type I error of the planned score-form test (testing route), under normal and logistic scores whose spreads differ by up to a factor of 2 and the bi-exponential shape. Each simulated study has the cases SCOPE plans and is analyzed with the planned interval or test; the AUROC is held at the anticipated value (coverage) or at the floor (type I error).

| Design | Evaluable cases | Multipliers q~U~ / q~L~ | Lowest coverage or highest type I error (shape) | Cells within the criterion | Earlier plan: cases; coverage |
|---|---|---|---|---|---|
| AUROC 0.97, W = 0.05 | 64 + 64 | 2.780 / 2.115 | 0.9593 (logistic, ratio 0.5) | 15 of 15 | 38 + 38; 0.942 to 0.976 |
| AUROC 0.97, W = 0.05, natural sampling (20% positive) | 270 cases | 3.480 / 2.115 | 0.9616 (logistic, ratio 2) | 15 of 15 | 178 cases; 0.953 to 0.999 |
| AUROC 0.90, W = 0.05 | 90 + 90 | 2.037 / 2.089 | 0.9588 (binormal, ratio 2) | 15 of 15 | 82 + 82; 0.941 to 0.967 |
| AUROC 0.80, W = 0.05 | 178 + 178 | 2.062 / 2.119 | 0.9629 (logistic, ratio 1.41) | 15 of 15 | 151 + 151; 0.938 to 0.954 |
| AUROC 0.97, W = 0.03 | 111 + 111 | 2.595 / 2.171 | 0.9614 (logistic, ratio 2) | 15 of 15 | 81 + 81; 0.958 to 0.984 |
| AUROC 0.90, W = 0.05, natural sampling (10% positive) | 700 cases | 2.429 / 2.148 | 0.9681 (logistic, ratio 1) | 15 of 15 | 699 cases; 0.941 to 1.000 |
| AUROC 0.97 against 0.87 | 44 + 44 | (test) | 0.0207 (logistic, ratio 0.5) | 15 of 15 | |
| AUROC 0.97 against 0.92 | 123 + 123 | (test) | 0.0227 (logistic, ratio 0.5) | 15 of 15 | |
| AUROC 0.97 against 0.87, natural sampling (20% positive) | 191 cases | (test) | 0.0215 (logistic, ratio 2) | 15 of 15 | |
| AUROC 0.85 against 0.75 | 105 + 105 | (test) | 0.0272 (binormal, ratio 2) | 15 of 15 | |

AUROC, area under the receiver operating characteristic curve; W, target half-width; SE, standard error. Planned interval: [expit(logit A - q~U~S), expit(logit A + q~L~S)], S = V^1/2^/(A(1 - A)) with V the DeLong variance[@DeLong1988] of the empirical AUROC; earlier plan (SCOPE before this revision): the logit interval with the large-sample Hanley-McNeil standard error at the estimate and z~0.975~[@Hanley1982], at the count of its closed form. Planned test: (A - AUROC~0~)/SE~0~ > z~0.975~ with the large-sample Hanley-McNeil standard error at the floor. Shapes: normal and logistic scores with the positive-score SD 0.5, 0.59, 0.71, 0.84, 1, 1.41 and 2 times the negative-score SD, and bi-exponential scores; 20,000 simulated studies per cell. Criteria fixed in advance: coverage at least 0.95 - 3 SE - 0.006; type I error at most 0.025 + 3 SE + 0.003. Source: `validation/d3-auroc-robustness/results/cells.csv`.

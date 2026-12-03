Produced on 2026-11-30 by `scripts/b_calibrate.R`, `scripts/b_equivalence.R` and `scripts/b_design.R`, before `scripts/b_simulate.R` was run. Both builds gave the same function-level predictions (largest difference 0).
The equivalence check of section 4 was run first: over 240 simulated studies, the direct implementation and `MRMCaov::mrmc()` differed by at most 2.8e-13 (relative) in F, 3.5e-14 (relative) in the degrees of freedom, 4.6e-15 in the random-reader p value, 2.8e-13 (relative) in X² and 4.7e-15 in the fixed-reader p value, with 0 decisions differing (`results/equivalence-with-mrmcaov.csv`). In 1 of the 240 studies the reader-averaged AUC difference was exactly zero; there the direct implementation gave F = X² = 0 and MRMCaov at most 1.7e-30, and a relative difference is not defined (largest absolute difference over all studies: 2.3e-13 in F, 9.6e-14 in X²).

**Calibrated components for random readers (pilot count 200 cases; the closed-form values of Hillis 2018 in parentheses).**

| Structure | Hypothesis | True difference d | σ²_TR | σ²_ε | Cov₁ | Cov₂ | Cov₃ |
|---|---|---:|---:|---:|---:|---:|---:|
| A | alternative | 0.0600 | 2.357e-04 (2.356e-04) | 5.527e-04 (5.541e-04) | 2.205e-04 (2.218e-04) | 2.877e-04 (2.886e-04) | 1.231e-04 (1.241e-04) |
| A | null | 0.0000 | 2.981e-04 (2.983e-04) | 7.094e-04 (7.075e-04) | 3.079e-04 (3.074e-04) | 3.774e-04 (3.763e-04) | 1.746e-04 (1.744e-04) |
| B | alternative | 0.0800 | 6.802e-04 (6.812e-04) | 7.473e-04 (7.476e-04) | 1.782e-04 (1.782e-04) | 1.212e-04 (1.212e-04) | 5.604e-05 (5.614e-05) |
| B | null | 0.0000 | 8.540e-04 (8.533e-04) | 9.409e-04 (9.403e-04) | 2.442e-04 (2.442e-04) | 1.589e-04 (1.588e-04) | 7.796e-05 (7.804e-05) |

The components of each fixed reader set are in `results/calibration-components.csv`.

**Cells, case counts and SCOPE's values.** M1, random readers; M2, fixed readers. The cells are listed in the order that sets their seeds. "Count the page plans" is the count read from the page of the minified build after the inputs were typed in. "SCOPE power" is the value the acceptance criterion uses: the exact power of the planned analysis (random readers) or the chi-square power (fixed readers) at the cell's count. "One step below" is the power, by the method that set the count, at two cases fewer.

| Cell | Structure | Readers J | Count set by | Cases N | Count the page plans | SCOPE power at N | Hillis approximation at N | Sizing power one step below | SCOPE type I value | Sensitivity: exact power from the closed-form components at N |
|---|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| M1-A-J4-p80 | A | 4 | exact power (the default) | 308 | 308 | 0.8008 | 0.8145 | 0.79946 | 0.0539 | 0.8017 |
| M1-A-J5-p80 | A | 5 | exact power (the default) | 240 | 240 | 0.8002 | 0.8062 | 0.79788 | 0.0516 | 0.8007 |
| M1-A-J6-p80 | A | 6 | exact power (the default) | 214 | 214 | 0.8009 | 0.8041 | 0.79806 | 0.0511 | 0.8012 |
| M1-A-J6-p50 | A | 6 | exact power (the default) | 92 | 92 | 0.5021 | 0.5020 | 0.49447 | 0.0524 | 0.4996 |
| M1-A-J10-p80 | A | 10 | exact power (the default) | 180 | 180 | 0.8036 | 0.8044 | 0.79972 | 0.0512 | 0.8036 |
| M1-B-J4-p80 | B | 4 | exact power (the default) | 600 (cap) | 2,522 | 0.7555 | 0.7617 | 0.75535 | 0.0637 | 0.7556 |
| M1-B-J5-p80 | B | 5 | exact power (the default) | 230 | 230 | 0.8005 | 0.8097 | 0.79921 | 0.0584 | 0.8004 |
| M1-B-J6-p80 | B | 6 | exact power (the default) | 144 | 144 | 0.8027 | 0.8096 | 0.79960 | 0.0553 | 0.8016 |
| M1-B-J6-p50 | B | 6 | exact power (the default) | 50 | 50 | 0.5002 | 0.4997 | 0.48766 | 0.0563 | 0.4928 |
| M1-B-J10-p80 | B | 10 | exact power (the default) | 76 | 76 | 0.8079 | 0.8108 | 0.79967 | 0.0530 | 0.8048 |
| M2-A-J4-p80 | A | 4 | chi-square power (fixed readers) | 150 | 150 | 0.8017 |  | 0.79639 | 0.0500 |  |
| M2-A-J5-p80 | A | 5 | chi-square power (fixed readers) | 178 | 178 | 0.8044 |  | 0.79996 | 0.0500 |  |
| M2-A-J6-p80 | A | 6 | chi-square power (fixed readers) | 174 | 174 | 0.8020 |  | 0.79750 | 0.0500 |  |
| M2-A-J6-p50 | A | 6 | chi-square power (fixed readers) | 86 | 86 | 0.5059 |  | 0.49672 | 0.0500 |  |
| M2-A-J10-p80 | A | 10 | chi-square power (fixed readers) | 154 | 154 | 0.8051 |  | 0.79997 | 0.0500 |  |
| M2-B-J4-p80 | B | 4 | chi-square power (fixed readers) | 86 | 86 | 0.8027 |  | 0.79346 | 0.0500 |  |
| M2-B-J5-p80 | B | 5 | chi-square power (fixed readers) | 74 | 74 | 0.8101 |  | 0.79944 | 0.0500 |  |
| M2-B-J6-p80 | B | 6 | chi-square power (fixed readers) | 64 | 64 | 0.8063 |  | 0.79380 | 0.0500 |  |
| M2-B-J6-p50 | B | 6 | chi-square power (fixed readers) | 40 | 40 | 0.6075 |  | 0.58559 | 0.0500 |  |
| M2-B-J10-p80 | B | 10 | chi-square power (fixed readers) | 64 | 64 | 0.8027 |  | 0.79020 | 0.0500 |  |
| M1-A-J4-h80 | A | 4 | Hillis approximation | 290 | 290 | 0.7878 | 0.8007 | 0.79906 | 0.0537 | 0.7886 |
| M1-A-J5-h80 | A | 5 | Hillis approximation | 236 | 236 | 0.7955 | 0.8014 | 0.79899 | 0.0516 | 0.7960 |
| M1-A-J6-h80 | A | 6 | Hillis approximation | 212 | 212 | 0.7981 | 0.8012 | 0.79826 | 0.0511 | 0.7983 |
| M1-A-J10-h80 | A | 10 | Hillis approximation | 178 | 178 | 0.7997 | 0.8006 | 0.79660 | 0.0512 | 0.7997 |
| M1-B-J5-h80 | B | 5 | Hillis approximation | 218 | 218 | 0.7922 | 0.8011 | 0.79957 | 0.0583 | 0.7920 |
| M1-B-J6-h80 | B | 6 | Hillis approximation | 138 | 138 | 0.7933 | 0.8000 | 0.79666 | 0.0553 | 0.7921 |
| M1-B-J10-h80 | B | 10 | Hillis approximation | 74 | 74 | 0.7997 | 0.8026 | 0.79393 | 0.0531 | 0.7964 |

Notes fixed with the design. 27 cells are simulated under the alternative and under the paired null: 27 cells x 2 hypotheses x 20,000 studies = 1,080,000 simulated studies, each analyzed with both covariance estimators.
Capped at 600 cases: M1-B-J4-p80 (SCOPE's power there: 0.7555). For this design the page plans 2,522 cases with the exact power and 1,948 with the Hillis approximation, both above the cap, so the cell stands for both counts.
At the page's minimum of 20 cases per class: M2-B-J6-p50 (SCOPE's power there: 0.6075).
Every model satisfies the covariance condition of section 2: 1 − ρ₁ + (J − 1)(ρ₂ − ρ₃) is at least 1.023 (alternative components) and 0.998 (null components).
In every cell that is neither capped nor at the minimum, the count is the smallest even count at which the sizing power reaches the target (the column "one step below" is under the target; a scan of every even count from 40).

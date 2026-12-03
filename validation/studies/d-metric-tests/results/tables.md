**Table S(d)-1. FDA-style metric claims at the counts SCOPE plans: type I error and power of the test SCOPE's methods paragraph names.**

| Metric | Design | Evaluable cases (positive + negative) | Planned test | Type I error stated by SCOPE | Simulated type I error (MCSE) | Power stated by SCOPE | Simulated power (MCSE) | Criterion met (type I error; power) |
|---|---|---:|---|---:|---:|---:|---:|---|
| Balanced accuracy | Se = Sp = 0.95, margin 0.05 | 146 + 146 | Farrington-Manning score test | 0.0242 | 0.0245 (0.00035) | 0.902 | 0.902 (0.0007) | yes; yes |
| Balanced accuracy | margin 0.03 | 358 + 358 | Farrington-Manning score test | 0.0253 | 0.0247 (0.00035) | 0.904 | 0.905 (0.0007) | yes; yes |
| Balanced accuracy | margin 0.05, natural sampling | 541 in total, 20% positive | Farrington-Manning score test | 0.0243 | 0.0238 (0.00034) | 0.901 | 0.902 (0.0007) | yes; yes |
| MCC | MCC 0.90 against 0.80 | 146 + 146 | Fisher-z Wald test | 0.0242 | 0.0241 (0.00034) | 0.902 | 0.903 (0.0007) | yes; yes |
| MCC | MCC 0.90 against 0.85 | 496 + 495 | Fisher-z Wald test | 0.0250 | 0.0248 (0.00035) | 0.902 | 0.902 (0.0007) | yes; yes |
| MCC | MCC 0.855 against 0.75, natural sampling | 502 in total, 20% positive | Fisher-z Wald test | 0.0214 | 0.0213 (0.00032) | 0.901 | 0.902 (0.0007) | yes; yes |
| F1 | F1 0.95 against 0.90 | 155 + 154 | logit Wald test | 0.0211 | 0.0210 (0.00032) | 0.903 | 0.904 (0.0007) | yes; yes |
| F1 | F1 0.95 against 0.92 | 371 + 370 | logit Wald test | 0.0221 | 0.0225 (0.00033) | 0.901 | 0.900 (0.0007) | yes; yes |
| F1 | F1 0.95 against 0.90, natural sampling | 833 in total, 20% positive | logit Wald test | 0.0209 | 0.0207 (0.00032) | 0.900 | 0.899 (0.0007) | yes; yes |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil SE at the floor | 0.0250 | 0.0111 (0.00047) | 0.900 | 0.927 (0.0012) | yes; **no** (above the stated power) |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | score-form test, Hanley-McNeil SE at the floor | 0.0250 | 0.0090 (0.00042) | 0.900 | 0.933 (0.0011) | yes; **no** (above the stated power) |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | score-form test, Hanley-McNeil SE at the floor | 0.0250 | 0.0031 (0.00025) | 0.900 | 0.946 (0.0010) | yes; **no** (above the stated power) |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | score-form test, Hanley-McNeil SE at the floor | 0.0250 | 0.0206 (0.00064) | 0.900 | 0.903 (0.0013) | yes; yes |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | 0.0014 | 0.0019 (0.00030) | 0.914 | 0.909 (0.0020) | yes; yes |
| AUPRC | AUPRC 0.97 against 0.92 | 213 + 213 | studentized logit test, jackknife SE, SCOPE's critical value | 0.0027 | 0.0026 (0.00036) | 0.909 | 0.906 (0.0021) | yes; yes |
| AUPRC | AUPRC 0.97 against 0.87, natural sampling | 465 in total, 20% positive | studentized logit test, jackknife SE, SCOPE's critical value | 0.0012 | 0.0015 (0.00028) | 0.930 | 0.932 (0.0018) | yes; yes |
| AUPRC | AUPRC 0.97 against 0.87; scores: binormal, positive SD twice the negative SD | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | 0.0014 | 0.0006 (0.00017) | 0.914 | 0.995 (0.0005) | robustness: within; **outside** (above the stated power) |
| AUPRC | AUPRC 0.97 against 0.87; scores: logistic | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | 0.0014 | 0.0053 (0.00051) | 0.914 | 0.742 (0.0031) | robustness: within; **outside** (below the target) |

**Table S(d)-2. CAP-style metric claims at the counts SCOPE plans: coverage of the interval SCOPE's methods paragraph names, its half-width at the anticipated value, and how often a study's own half-width is at most W.**

| Metric | Design | Evaluable cases (positive + negative) | Planned interval | Coverage stated by SCOPE | Simulated coverage (MCSE) | Half-width at the anticipated value | Share of studies with half-width at most W (MCSE) | Criterion met (coverage; half-width at the anticipated value) |
|---|---|---:|---|---:|---:|---:|---:|---|
| Balanced accuracy | Se = Sp = 0.95, W = 0.05 | 47 + 47 | Price-Bonett interval | 0.950 | 0.959 (0.0004) | 0.0500 | 0.499 (0.0011) | yes; yes |
| Balanced accuracy | W = 0.05, natural sampling | 155 in total, 20% positive | Price-Bonett interval | 0.950 | 0.979 (0.0003) | 0.0499 | 0.547 (0.0011) | yes; yes |
| MCC | MCC 0.90, W = 0.05 | 156 + 155 | Fisher-z interval | 0.960 | 0.960 (0.0004) | 0.0499 | 0.532 (0.0011) | yes; yes |
| MCC | MCC 0.855, W = 0.05, natural sampling | 598 in total, 20% positive | Fisher-z interval | 0.952 | 0.950 (0.0005) | 0.0500 | 0.527 (0.0011) | yes; yes |
| F1 | F1 0.95, W = 0.05 | 45 + 45 | logit interval | 0.954 | 0.954 (0.0005) | 0.0499 | 0.564 (0.0011) | yes; yes |
| F1 | F1 0.95, W = 0.05, natural sampling | 235 in total, 20% positive | logit interval | 0.961 | 0.959 (0.0004) | 0.0499 | 0.522 (0.0011) | yes; yes |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | DeLong logit interval, SCOPE's multipliers | 0.950 | 0.979 (0.0006) | 0.0476 | 0.823 (0.0017) | yes; yes |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | DeLong logit interval, SCOPE's multipliers | 0.950 | 0.983 (0.0006) | 0.0482 | 0.747 (0.0019) | yes; yes |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.984 (0.0012) | 0.0476 | 0.781 (0.0041) | yes; yes |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.985 (0.0012) | 0.0474 | 0.771 (0.0042) | yes; yes |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.981 (0.0014) | 0.0482 | 0.726 (0.0045) | yes; yes |
| AUROC | AUROC 0.97, W = 0.05; scores: binormal, positive SD twice the negative SD | 64 + 64 | DeLong logit interval, SCOPE's multipliers | 0.950 | 0.971 (0.0008) |  | 0.506 (0.0022) | robustness: within |
| AUROC | AUROC 0.97, W = 0.05; scores: bi-exponential | 64 + 64 | DeLong logit interval, SCOPE's multipliers | 0.950 | 0.964 (0.0008) |  | 0.420 (0.0022) | robustness: within |
| AUPRC | AUPRC 0.97, W = 0.05; scores: binormal, positive SD twice the negative SD | 141 + 141 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.979 (0.0014) |  | 0.996 (0.0006) | robustness: within |
| AUPRC | AUPRC 0.97, W = 0.05; scores: logistic | 141 + 141 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.988 (0.0011) |  | 0.526 (0.0050) | robustness: within |
| AUPRC | AUPRC 0.90, W = 0.05; scores: binormal, positive SD twice the negative SD | 186 + 186 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.978 (0.0015) |  | 1.000 (0.0001) | robustness: within |
| AUPRC | AUPRC 0.90, W = 0.05; scores: logistic | 186 + 186 | jackknife logit interval, SCOPE's multipliers | 0.950 | 0.978 (0.0015) |  | 0.387 (0.0049) | robustness: within |

**Table S(d)-3. AUROC against a floor: the planned score form of the test beside two Wald forms, at the counts SCOPE plans.**

| AUROC against the floor; evaluable cases (positive + negative) | Score distribution | Type I error: score-form test (the planned test) | Type I error: Wald test on the AUROC scale, DeLong SE | Type I error: Wald test on the logit scale, DeLong SE | Power: score-form test (the planned test) | Power: Wald test on the AUROC scale, DeLong SE | Power: Wald test on the logit scale, DeLong SE |
|---|---|---:|---:|---:|---:|---:|---:|
| 0.97 against 0.87; 44 + 44 | binormal, equal variances | 0.011 | 0.061 | 0.021 | 0.927 | 0.991 | 0.955 |
| 0.97 against 0.87; 44 + 44 | binormal, positive SD twice the negative SD | 0.018 | 0.069 | 0.023 | 0.901 | 0.972 | 0.852 |
| 0.97 against 0.87; 44 + 44 | bi-exponential | 0.015 | 0.066 | 0.023 | 0.891 | 0.965 | 0.819 |
| 0.97 against 0.92; 123 + 123 | binormal, equal variances | 0.009 | 0.050 | 0.022 | 0.933 | 0.990 | 0.970 |
| 0.97 against 0.87, natural sampling; 191 in total, 20% positive | binormal, equal variances | 0.003 | 0.062 | 0.031 | 0.946 | 0.997 | 0.982 |
| 0.85 against 0.75; 105 + 105 | binormal, equal variances | 0.021 | 0.036 | 0.023 | 0.903 | 0.941 | 0.912 |

**Table S(d)-4. AUPRC, CAP-style: the planned interval beside two bootstrap intervals, at the counts SCOPE plans, by score distribution.**

| Design | Evaluable cases (positive + negative) | Score distribution | Interval | Simulated coverage (MCSE) | Share of studies with half-width at most W (MCSE) | Studies without an interval |
|---|---:|---|---|---:|---:|---:|
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, equal variances | jackknife logit interval, SCOPE's multipliers | 0.984 (0.0012) | 0.781 (0.0041) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, equal variances | logit interval, binormal variance at the estimate | 0.951 (0.0022) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, equal variances | logit interval, bootstrap SE | 0.939 (0.0024) | 0.999 (0.0003) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, equal variances | percentile bootstrap interval | 0.914 (0.0028) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, positive SD twice the negative SD | jackknife logit interval, SCOPE's multipliers | 0.979 (0.0014) | 0.996 (0.0006) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, positive SD twice the negative SD | logit interval, binormal variance at the estimate | 0.973 (0.0016) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, positive SD twice the negative SD | logit interval, bootstrap SE | 0.948 (0.0022) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | binormal, positive SD twice the negative SD | percentile bootstrap interval | 0.937 (0.0024) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | logistic | jackknife logit interval, SCOPE's multipliers | 0.988 (0.0011) | 0.526 (0.0050) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | logistic | logit interval, binormal variance at the estimate | 0.865 (0.0034) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | logistic | logit interval, bootstrap SE | 0.902 (0.0030) | 0.956 (0.0020) | 0.0000 |
| AUPRC 0.97, W = 0.05 | 141 + 141 | logistic | percentile bootstrap interval | 0.867 (0.0034) | 0.986 (0.0012) | 0.0000 |
| AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | binormal, equal variances | jackknife logit interval, SCOPE's multipliers | 0.985 (0.0012) | 0.771 (0.0042) | 0.0000 |
| AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | binormal, equal variances | logit interval, binormal variance at the estimate | 0.942 (0.0023) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | binormal, equal variances | logit interval, bootstrap SE | 0.936 (0.0024) | 1.000 (0.0001) | 0.0000 |
| AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | binormal, equal variances | percentile bootstrap interval | 0.918 (0.0027) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, equal variances | jackknife logit interval, SCOPE's multipliers | 0.981 (0.0014) | 0.726 (0.0045) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, equal variances | logit interval, binormal variance at the estimate | 0.951 (0.0022) | 1.000 (0.0001) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, equal variances | logit interval, bootstrap SE | 0.941 (0.0024) | 0.991 (0.0010) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, equal variances | percentile bootstrap interval | 0.932 (0.0025) | 0.994 (0.0008) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, positive SD twice the negative SD | jackknife logit interval, SCOPE's multipliers | 0.978 (0.0015) | 1.000 (0.0001) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, positive SD twice the negative SD | logit interval, binormal variance at the estimate | 0.982 (0.0013) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, positive SD twice the negative SD | logit interval, bootstrap SE | 0.950 (0.0022) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | binormal, positive SD twice the negative SD | percentile bootstrap interval | 0.942 (0.0023) | 1.000 (0.0000) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | logistic | jackknife logit interval, SCOPE's multipliers | 0.978 (0.0015) | 0.387 (0.0049) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | logistic | logit interval, binormal variance at the estimate | 0.893 (0.0031) | 1.000 (0.0002) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | logistic | logit interval, bootstrap SE | 0.921 (0.0027) | 0.864 (0.0034) | 0.0000 |
| AUPRC 0.90, W = 0.05 | 186 + 186 | logistic | percentile bootstrap interval | 0.911 (0.0028) | 0.898 (0.0030) | 0.0000 |

**Table A. Comparison analyses and robustness cells (no criterion applies; for robustness cells of the planned analysis the last column says whether the value lies within the thresholds of the criterion).**

| Metric | Design | Evaluable cases | Analysis | Scores or table | Hypothesis | Quantity | Simulated (MCSE) | Role | Within the thresholds |
|---|---|---:|---|---|---|---|---:|---|---|
| Balanced accuracy | Se = Sp = 0.95, margin 0.05 | 146 + 146 | Farrington-Manning score test | binomial table | null (boundary: specificity lowered) | type I error | 0.0223 (0.00033) | robustness cell | within |
| MCC | MCC 0.90 against 0.80 | 146 + 146 | Fisher-z Wald test | binomial table | null (boundary: specificity lowered) | type I error | 0.0207 (0.00032) | robustness cell | within |
| F1 | F1 0.95 against 0.90 | 155 + 154 | logit Wald test | binomial table | null (boundary: specificity lowered) | type I error | 0.0212 (0.00032) | robustness cell | within |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.991 (0.0004) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.955 (0.0009) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | alternative | power | 0.920 (0.0012) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0610 (0.00107) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0205 (0.00063) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0099 (0.00044) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil SE at the floor | binormal, positive SD twice the negative SD | alternative | power | 0.901 (0.0013) | robustness cell | within |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, positive SD twice the negative SD | alternative | power | 0.972 (0.0007) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | binormal, positive SD twice the negative SD | alternative | power | 0.852 (0.0016) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, positive SD twice the negative SD | alternative | power | 0.893 (0.0014) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil SE at the floor | binormal, positive SD twice the negative SD | null (AUROC at the floor) | type I error | 0.0181 (0.00060) | robustness cell | within |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, positive SD twice the negative SD | null (AUROC at the floor) | type I error | 0.0686 (0.00113) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | binormal, positive SD twice the negative SD | null (AUROC at the floor) | type I error | 0.0232 (0.00067) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, positive SD twice the negative SD | null (AUROC at the floor) | type I error | 0.0166 (0.00057) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil SE at the floor | bi-exponential | alternative | power | 0.891 (0.0014) | robustness cell | within |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | bi-exponential | alternative | power | 0.965 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | bi-exponential | alternative | power | 0.819 (0.0017) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | bi-exponential | alternative | power | 0.883 (0.0014) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil SE at the floor | bi-exponential | null (AUROC at the floor) | type I error | 0.0150 (0.00054) | robustness cell | within |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the AUROC scale, DeLong SE (comparison) | bi-exponential | null (AUROC at the floor) | type I error | 0.0656 (0.00111) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | Wald test on the logit scale, DeLong SE (comparison) | bi-exponential | null (AUROC at the floor) | type I error | 0.0230 (0.00067) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87 | 44 + 44 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | bi-exponential | null (AUROC at the floor) | type I error | 0.0140 (0.00053) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.990 (0.0005) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.970 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | alternative | power | 0.932 (0.0011) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0498 (0.00097) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0220 (0.00066) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.92 | 123 + 123 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0088 (0.00042) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.997 (0.0002) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.982 (0.0006) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | alternative | power | 0.945 (0.0010) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0624 (0.00108) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0305 (0.00077) | comparison analysis |  |
| AUROC | AUROC 0.97 against 0.87, natural sampling | 191 in total, 20% positive | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0031 (0.00025) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.941 (0.0011) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | alternative | power | 0.912 (0.0013) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | alternative | power | 0.902 (0.0013) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | Wald test on the AUROC scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0356 (0.00083) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | Wald test on the logit scale, DeLong SE (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0228 (0.00067) | comparison analysis |  |
| AUROC | AUROC 0.85 against 0.75 | 105 + 105 | score-form test, Hanley-McNeil formula with finite-count terms (comparison) | binormal, equal variances | null (AUROC at the floor) | type I error | 0.0202 (0.00063) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.983 (0.0006) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.998 (0.0002) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.984 (0.0006) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.997 (0.0002) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.943 (0.0010) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.999 (0.0001) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | DeLong logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUROC | coverage | 0.971 (0.0008) | robustness cell | within |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | DeLong logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUROC | half-width at most W | 0.506 (0.0022) | robustness cell |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | coverage | 0.969 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | half-width at most W | 0.992 (0.0004) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | coverage | 0.970 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | half-width at most W | 0.991 (0.0004) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | coverage | 0.918 (0.0012) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUROC | half-width at most W | 0.966 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | DeLong logit interval, SCOPE's multipliers | bi-exponential | anticipated AUROC | coverage | 0.964 (0.0008) | robustness cell | within |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | DeLong logit interval, SCOPE's multipliers | bi-exponential | anticipated AUROC | half-width at most W | 0.420 (0.0022) | robustness cell |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | bi-exponential | anticipated AUROC | coverage | 0.963 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | bi-exponential | anticipated AUROC | half-width at most W | 0.988 (0.0005) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | bi-exponential | anticipated AUROC | coverage | 0.964 (0.0008) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | bi-exponential | anticipated AUROC | half-width at most W | 0.987 (0.0005) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | bi-exponential | anticipated AUROC | coverage | 0.912 (0.0013) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05 | 64 + 64 | logit interval, DeLong SE (comparison) | bi-exponential | anticipated AUROC | half-width at most W | 0.947 (0.0010) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.994 (0.0003) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, large-sample Hanley-McNeil SE (the earlier build, comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.983 (0.0006) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.994 (0.0003) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, Hanley-McNeil SE with finite-count terms (comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.982 (0.0006) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, DeLong SE (comparison) | binormal, equal variances | anticipated AUROC | coverage | 0.935 (0.0011) | comparison analysis |  |
| AUROC | AUROC 0.97, W = 0.05, natural sampling | 270 in total, 20% positive | logit interval, DeLong SE (comparison) | binormal, equal variances | anticipated AUROC | half-width at most W | 0.999 (0.0002) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | binormal, equal variances | alternative | power | 0.992 (0.0006) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | binormal, equal variances | null (AUPRC at the floor) | type I error | 0.0378 (0.00135) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | binormal, positive SD twice the negative SD | alternative | power | 0.995 (0.0005) | robustness cell | **outside** |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | binormal, positive SD twice the negative SD | alternative | power | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | binormal, positive SD twice the negative SD | null (AUPRC at the floor) | type I error | 0.0006 (0.00017) | robustness cell | within |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | binormal, positive SD twice the negative SD | null (AUPRC at the floor) | type I error | 0.0208 (0.00101) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.92 | 213 + 213 | the same statistic against z (comparison) | binormal, equal variances | alternative | power | 0.992 (0.0006) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.92 | 213 + 213 | the same statistic against z (comparison) | binormal, equal variances | null (AUPRC at the floor) | type I error | 0.0328 (0.00126) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87, natural sampling | 465 in total, 20% positive | the same statistic against z (comparison) | binormal, equal variances | alternative | power | 0.996 (0.0004) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87, natural sampling | 465 in total, 20% positive | the same statistic against z (comparison) | binormal, equal variances | null (AUPRC at the floor) | type I error | 0.0284 (0.00118) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.951 (0.0022) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.939 (0.0024) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 0.999 (0.0003) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.914 (0.0028) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | jackknife logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.979 (0.0014) | robustness cell | within |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | jackknife logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 0.996 (0.0006) | robustness cell |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.973 (0.0016) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.948 (0.0022) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.937 (0.0024) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.942 (0.0023) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.936 (0.0024) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0001) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.918 (0.0027) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05, natural sampling | 755 in total, 20% positive | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.951 (0.0022) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 1.000 (0.0001) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.941 (0.0024) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 0.991 (0.0010) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | coverage | 0.932 (0.0025) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | binormal, equal variances | anticipated AUPRC | half-width at most W | 0.994 (0.0008) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | logistic | alternative | power | 0.742 (0.0031) | robustness cell | **outside** |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | logistic | alternative | power | 0.917 (0.0020) | comparison analysis |  |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | studentized logit test, jackknife SE, SCOPE's critical value | logistic | null (AUPRC at the floor) | type I error | 0.0053 (0.00051) | robustness cell | within |
| AUPRC | AUPRC 0.97 against 0.87 | 92 + 92 | the same statistic against z (comparison) | logistic | null (AUPRC at the floor) | type I error | 0.0581 (0.00165) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | jackknife logit interval, SCOPE's multipliers | logistic | anticipated AUPRC | coverage | 0.988 (0.0011) | robustness cell | within |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | jackknife logit interval, SCOPE's multipliers | logistic | anticipated AUPRC | half-width at most W | 0.526 (0.0050) | robustness cell |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | logistic | anticipated AUPRC | coverage | 0.865 (0.0034) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, binormal variance at the estimate (comparison) | logistic | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | logistic | anticipated AUPRC | coverage | 0.902 (0.0030) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | logit interval, bootstrap SE (comparison) | logistic | anticipated AUPRC | half-width at most W | 0.956 (0.0020) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | logistic | anticipated AUPRC | coverage | 0.867 (0.0034) | comparison analysis |  |
| AUPRC | AUPRC 0.97, W = 0.05 | 141 + 141 | percentile bootstrap interval (comparison) | logistic | anticipated AUPRC | half-width at most W | 0.986 (0.0012) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | jackknife logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.978 (0.0015) | robustness cell | within |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | jackknife logit interval, SCOPE's multipliers | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0001) | robustness cell |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.982 (0.0013) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.950 (0.0022) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | coverage | 0.942 (0.0023) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | binormal, positive SD twice the negative SD | anticipated AUPRC | half-width at most W | 1.000 (0.0000) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | jackknife logit interval, SCOPE's multipliers | logistic | anticipated AUPRC | coverage | 0.978 (0.0015) | robustness cell | within |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | jackknife logit interval, SCOPE's multipliers | logistic | anticipated AUPRC | half-width at most W | 0.387 (0.0049) | robustness cell |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | logistic | anticipated AUPRC | coverage | 0.893 (0.0031) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, binormal variance at the estimate (comparison) | logistic | anticipated AUPRC | half-width at most W | 1.000 (0.0002) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | logistic | anticipated AUPRC | coverage | 0.921 (0.0027) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | logit interval, bootstrap SE (comparison) | logistic | anticipated AUPRC | half-width at most W | 0.864 (0.0034) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | logistic | anticipated AUPRC | coverage | 0.911 (0.0028) | comparison analysis |  |
| AUPRC | AUPRC 0.90, W = 0.05 | 186 + 186 | percentile bootstrap interval (comparison) | logistic | anticipated AUPRC | half-width at most W | 0.898 (0.0030) | comparison analysis |  |

**Table B. Enriched balanced accuracy, MCC and F1 designs: the probability of each simulated cell by enumeration of every table in R (numerical tolerance, no Monte Carlo error).**

| Design | Hypothesis | Cases (positive + negative) | Quantity | Exact, independent R code | Stated by SCOPE | Difference | Within 0.000001 of the value SCOPE prints |
|---|---|---:|---|---:|---:|---:|---|
| BA-F1 | alternative | 146 + 146 | power | 0.901934 | 0.901934 | 1.96e-13 | yes |
| BA-F1 | null (restricted-MLE table) | 146 + 146 | type I error | 0.024220 | 0.0250 (nominal) |  |  |
| BA-F1 | null (boundary: specificity lowered) | 146 + 146 | type I error | 0.022757 | 0.0250 (nominal) |  |  |
| BA-F2 | alternative | 358 + 358 | power | 0.903883 | 0.903883 | -4.77e-13 | yes |
| BA-F2 | null (restricted-MLE table) | 358 + 358 | type I error | 0.025253 | 0.0250 (nominal) |  |  |
| BA-C1 | anticipated table | 47 + 47 | coverage | 0.959848 | 0.9500 (nominal) |  |  |
| MCC-F1 | alternative | 146 + 146 | power | 0.902000 | 0.902000 | 1.88e-13 | yes |
| MCC-F1 | null (restricted-MLE table) | 146 + 146 | type I error | 0.024248 | 0.024248 | 4.86e-15 | yes |
| MCC-F1 | null (boundary: specificity lowered) | 146 + 146 | type I error | 0.020435 | 0.0250 (nominal) |  |  |
| MCC-F2 | alternative | 496 + 495 | power | 0.901670 | 0.901670 | -6.05e-13 | yes |
| MCC-F2 | null (restricted-MLE table) | 496 + 495 | type I error | 0.025041 | 0.025041 | -1.84e-14 | yes |
| MCC-C1 | anticipated table | 156 + 155 | coverage | 0.959990 | 0.959990 | 1.44e-15 | yes |
| F1-F1 | alternative | 155 + 154 | power | 0.902686 | 0.902686 | 3.28e-14 | yes |
| F1-F1 | null (restricted-MLE table) | 155 + 154 | type I error | 0.021052 | 0.021052 | 1.71e-15 | yes |
| F1-F1 | null (boundary: specificity lowered) | 155 + 154 | type I error | 0.021512 | 0.0250 (nominal) |  |  |
| F1-F2 | alternative | 371 + 370 | power | 0.900871 | 0.900871 | 2.83e-14 | yes |
| F1-F2 | null (restricted-MLE table) | 371 + 370 | type I error | 0.022145 | 0.022145 | -2.46e-16 | yes |
| F1-C1 | anticipated table | 45 + 45 | coverage | 0.953950 | 0.953950 | -1.68e-14 | yes |
| BA-F1 | null (boundary point with the largest rejection probability) | 146 + 146 | type I error | 0.024220 | 0.024220 | 4.85e-15 | yes |
| BA-F2 | null (boundary point with the largest rejection probability) | 358 + 358 | type I error | 0.025253 | 0.025253 | -1.31e-14 | yes |

**Table C. FDA-style balanced accuracy: the quantities SCOPE prints for its enumerated design, recomputed by enumeration in R.**

| Design | Quantity | Counts | Exact, independent R code | Stated by SCOPE | Difference | Criterion met | Note |
|---|---|---|---:|---:|---:|---|---|
| BA-F1 | power at the planned allocation | 146 + 146 | 0.901934 | 0.901934 | 1.96e-13 | yes |  |
| BA-F1 | power at the previous allocation | 145 + 145 | 0.875164 | 0.875164 | -6.99e-14 | yes |  |
| BA-F1 | lowest power among the next ten allocations | 147 + 147 to 156 + 156 | 0.881336 | 0.881336 | 1.81e-13 | yes |  |
| BA-F1 | largest rejection probability on the null boundary | 146 + 146 | 0.024220 | 0.024220 | 1.16e-13 | yes | attained at a false-positive rate of 0.10000 (SCOPE: 0.10000); alpha 0.0250 |
| BA-F1 | rejection probability at the restricted-MLE null table | 146 + 146 | 0.024220 |  |  |  | SCOPE prints no value for this table |
| BA-F1 | largest power among all smaller allocations (every one evaluated) | 1 + 1 to 145 + 145 | 0.888341 | 0.900000 |  | yes | 145 allocations; the largest power is at 140 + 140; SCOPE states that every smaller allocation falls short of the target 0.900 |
| BA-F2 | power at the planned allocation | 358 + 358 | 0.903883 | 0.903883 | -4.77e-13 | yes |  |
| BA-F2 | power at the previous allocation | 357 + 357 | 0.877322 | 0.877322 | 1.05e-13 | yes |  |
| BA-F2 | lowest power among the next ten allocations | 359 + 359 to 368 + 368 | 0.884559 | 0.884559 | -3.52e-13 | yes |  |
| BA-F2 | largest rejection probability on the null boundary | 358 + 358 | 0.025253 | 0.025253 | 7.74e-14 | yes | attained at a false-positive rate of 0.08000 (SCOPE: 0.08000); alpha 0.0250 |
| BA-F2 | rejection probability at the restricted-MLE null table | 358 + 358 | 0.025253 |  |  |  | SCOPE prints no value for this table |
| BA-F2 | largest power among all smaller allocations (every one evaluated) | 1 + 1 to 357 + 357 | 0.897486 | 0.900000 |  | yes | 357 allocations; the largest power is at 351 + 351; SCOPE states that every smaller allocation falls short of the target 0.900 |
| BA-F3 | power at the planned total (summed over the random class counts) | 541 in total | 0.901031 | 0.901031 | 1.63e-13 | yes |  |
| BA-F3 | power at one case fewer | 540 in total | 0.899842 | 0.899842 | -1.18e-13 | yes |  |
| BA-F3 | largest rejection probability on the null boundary, summed over the random class counts | 541 in total | 0.024320 | 0.024320 | 8.21e-12 | yes | attained at a false-positive rate of 0.18696 (SCOPE: 0.18696); alpha 0.0250 |
| BA-F3 | rejection probability, summed over the random class counts, at the boundary point SCOPE reports | 541 in total | 0.024320 | 0.024320 | 2.81e-15 | yes | the table of the largest-rejection null cell of the simulation |
| BA-F3 | largest rejection probability on the null boundary at the expected class counts | 108 + 433 | 0.026177 | 0.026177 | 3.94e-12 | yes | attained at a false-positive rate of 0.19003 (SCOPE: 0.19003); one pair of class counts, printed by SCOPE under its own label; alpha 0.0250 |
| BA-F3 | rejection probability at the restricted-MLE null table (random class counts) | 541 in total | 0.019813 |  |  |  | SCOPE prints no value for this table |

**Table D. AUPRC, CAP-style: the central 95% range of the simulated estimates (the planning check SCOPE describes beside its large-sample count). Under natural sampling the number of positive cases of each simulated study is binomial, in this simulation and in SCOPE's. The two ends of the range SCOPE states are order statistics of its simulated estimates placed just outside the percentiles (an allowance for the Monte Carlo error of its simulation); its half-width at the plain percentiles is shown beside it. The independent range uses plain percentiles of 20,000 simulated studies.**

| Design | Scores | Counts | Class counts of the simulated studies | Positive + negative cases (expected, when binomial) | Central 95% range, independent simulation | Half its width | SCOPE's stated range | SCOPE's stated half-width | SCOPE's half-width at the plain percentiles | Target W |
|---|---|---|---|---:|---|---:|---|---:|---:|---:|
| AUPRC-C1 | binormal, equal variances | planned evaluable counts | fixed | 141 + 141 | 0.950 to 0.985 | 0.0177 |  |  |  | 0.050 |
| AUPRC-C1 | binormal, equal variances | SCOPE's formula count | fixed | 141 + 141 | 0.950 to 0.985 | 0.0175 |  |  |  | 0.050 |
| AUPRC-C1 | binormal, positive SD twice the negative SD | planned evaluable counts | fixed | 141 + 141 | 0.953 to 0.984 | 0.0158 |  |  |  | 0.050 |
| AUPRC-C1 | binormal, positive SD twice the negative SD | SCOPE's formula count | fixed | 141 + 141 | 0.953 to 0.984 | 0.0157 |  |  |  | 0.050 |
| AUPRC-C2 | binormal, equal variances | planned evaluable total | binomial | 151 + 604 | 0.951 to 0.985 | 0.0172 |  |  |  | 0.050 |
| AUPRC-C2 | binormal, equal variances | SCOPE's formula count | binomial | 151 + 604 | 0.950 to 0.985 | 0.0173 |  |  |  | 0.050 |
| AUPRC-C3 | binormal, equal variances | planned evaluable counts | fixed | 186 + 186 | 0.864 to 0.931 | 0.0336 |  |  |  | 0.050 |
| AUPRC-C3 | binormal, equal variances | SCOPE's formula count | fixed | 186 + 186 | 0.864 to 0.932 | 0.0336 |  |  |  | 0.050 |
| AUPRC-C1 | logistic | planned evaluable counts | fixed | 141 + 141 | 0.941 to 0.989 | 0.0238 |  |  |  | 0.050 |
| AUPRC-C1 | logistic | SCOPE's formula count | fixed | 141 + 141 | 0.940 to 0.988 | 0.0240 |  |  |  | 0.050 |
| AUPRC-C3 | binormal, positive SD twice the negative SD | planned evaluable counts | fixed | 186 + 186 | 0.870 to 0.927 | 0.0282 |  |  |  | 0.050 |
| AUPRC-C3 | binormal, positive SD twice the negative SD | SCOPE's formula count | fixed | 186 + 186 | 0.871 to 0.926 | 0.0277 |  |  |  | 0.050 |
| AUPRC-C3 | logistic | planned evaluable counts | fixed | 186 + 186 | 0.857 to 0.937 | 0.0404 |  |  |  | 0.050 |
| AUPRC-C3 | logistic | SCOPE's formula count | fixed | 186 + 186 | 0.855 to 0.938 | 0.0413 |  |  |  | 0.050 |


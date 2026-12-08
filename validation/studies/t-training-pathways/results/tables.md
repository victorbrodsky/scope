## Supplementary table (c). Training and fine-tuning pathways: the model, its default inputs, the Total at the defaults and what each cited source supports

| Phase | Learning-curve constants (alpha_LC, beta_LC) | What the curve counts by default | Pretraining multiplier | Minimum per class (whole-range model) | Total at the page defaults: single-label, multi-label, ordinal, binned, whole range, prognostic (what sets it) | What the cited source supports, as SCOPE states it |
|---|---|---|---|---|---|---|
| Training, whole-slide | 6.85, 0.66 | slides (one label per part) | does not apply (no pretrained model) | 100 (500) | 1,556 (curve); 1,297 (curve); 360 (minimum); 778 (curve); 778 (curve); 2,625 (events floor) | SCOPE illustrative constants. The setting follows Campanella 2019 (weakly supervised whole-slide classification), who trained ImageNet-initialized networks on 100 to 8,000 prostate slides and reported the error at each size without fitting a curve. |
| Training, CNN on patches | 78.5, 1.17 | images (labels on patches, 100 per part, patch correlation 0.84: factor 0.8416) | does not apply (no pretrained model) | 100 (500) | 410 (curve); 342 (curve); 303 (minimum); 206 (curve); 600 (minimum); 2,625 (events floor) | SCOPE constants back-calculated to approximately reproduce two predictions SCOPE quotes from Cho 2015 (CT images of six anatomical classes, six training-set sizes from 5 to 200): about 98% accuracy at 1,000 and 99.5% at 4,092 images per class. The constants give 97.6% and 99.5%. Cho 2015 does not report the constants. |
| Fine-tuning, ImageNet | 6.85, 0.66 | slides (one label per part) | 1 | 50 (100) | 1,556 (curve); 1,297 (curve); 180 (minimum); 778 (curve); 778 (curve); 2,625 (events floor) | The whole-slide constants, because the study that motivates them already used ImageNet-initialized networks; the pretraining multiplier defaults to 1.0 (no reduction) and is lowered only on local evidence. |
| Fine-tuning, foundation model | 0.5, 0.5 | slides (one label per part) | 1 | 50 (100) | 120 (minimum); 100 (minimum); 180 (minimum); 120 (minimum); 120 (minimum); 2,625 (events floor) | SCOPE illustrative flatter constants. Chen 2024 (the UNI model) reports data-efficient fine-tuning but no learning-curve constants. |

*Footnote.* Totals are parts (patients for the prognostic model) at the page defaults: two classes, labels, bins or three ordinal levels, enriched sampling, target accuracy 0.95 (weighted kappa 0.80 for the ordinal model, concordance index 0.75 for the prognostic model), model-capacity multiplier 1.5, augmentation factor 4, design effect 1.2, parts floor 30; prognostic: 10 candidate parameters, 20 events per parameter counted in events observed by the horizon after censoring (censoring 0.10), three risk strata. "curve": the learning curve sets the Total; "minimum": the learning-curve minimum sets it; "events floor": the events-per-parameter floor sets it. In every phase the methods paragraph calls the result a projected training-set size and states that a curve fitted to the study's own pilot data should replace the constants (Figueroa 2012, whose three-parameter curve also has a minimum achievable error; SCOPE's two-parameter curve sets that error to zero). Source: `training-pathways.csv`, `results/defaults-readable.json`.

### Default Totals by phase and output (readable build)

| Phase | single-label | multi-label | ordinal | continuous, binned | continuous, whole range | prognostic (time to event) |
|---|---:|---:|---:|---:|---:|---:|
| Training, whole-slide | 1,556 (curve) | 1,297 (curve) | 360 (minimum) | 778 (curve) | 778 (curve) | 2,625 (events floor) |
| Training, CNN on patches | 410 (curve) | 342 (curve) | 303 (minimum) | 206 (curve) | 600 (minimum) | 2,625 (events floor) |
| Fine-tuning, ImageNet | 1,556 (curve) | 1,297 (curve) | 180 (minimum) | 778 (curve) | 778 (curve) | 2,625 (events floor) |
| Fine-tuning, foundation model | 120 (minimum) | 100 (minimum) | 180 (minimum) | 120 (minimum) | 120 (minimum) | 2,625 (events floor) |

What sets the Total at the defaults: the learning curve in 11 of 24 pathways, the learning-curve minimum in 9, the events-per-parameter floor in 4.

Minified build read for 24 pathways; identical status, published Total (full precision) and card in 24.

### Independent check

| Block | Designs | Total identical | Unrounded requirement within 1e-9 |
|---|---:|---:|---:|
| A single-label grid | 160 | 160 | 160 |
| B multi-label, ordinal, binned | 96 | 96 | 96 |
| C continuous | 24 | 24 | 24 |
| C prognostic | 24 | 24 | 24 |
| D non-evaluable examples | 12 | 12 | 12 |
| E four bins or levels | 16 | 16 | 16 |
| E prognostic, Riley criteria binding | 12 | 12 | 12 |
| F prognostic, events per predictor 20 to 1,000 | 40 | 40 | 40 |
| G prognostic, censoring | 32 | 32 | 32 |
| **All** | **416** | **416** | **416** |

Largest relative difference before rounding: 0. Statuses: ok.

## Supplementary table (d). Sensitivity of the training Total to the learning-curve constants, the target and the modifiers (single-label, two classes, page defaults; Total in parts, change from the default in parentheses)

| Quantity varied | Training, whole-slide | Training, CNN on patches | Fine-tuning, ImageNet | Fine-tuning, foundation model |
|---|---:|---:|---:|---:|
| Default Total | 1,556 | 410 | 1,556 | 120 |
| Default constants (alpha_LC, beta_LC) | 6.85, 0.66 | 78.5, 1.17 | 6.85, 0.66 | 0.5, 0.5 |
| 95% planning interval at the defaults (500 draws) | 358 to 11,438 | 190 to 1,860 | 358 to 11,438 | 116 to 406 |
| Inputs drawn for that interval | design effect, alpha_LC, beta_LC, augmentation factor | design effect, alpha_LC, beta_LC, patch correlation, augmentation factor | design effect, alpha_LC, beta_LC, augmentation factor | design effect, alpha_LC, beta_LC, augmentation factor |
| alpha_LC 20% lower | 1,110 (-29%) | 338 (-18%) | 1,110 (-29%) | 120 (+0%) |
| alpha_LC 20% higher | 2,050 (+32%) | 478 (+17%) | 2,050 (+32%) | 130 (+8%) |
| beta_LC 20% lower | 10,026 (+544%) | 1,968 (+380%) | 10,026 (+544%) | 286 (+138%) |
| beta_LC 20% higher | 450 (-71%) | 202 (-51%) | 450 (-71%) | 120 (+0%) |
| Target accuracy 0.90 | 544 (-65%) | 226 (-45%) | 544 (-65%) | 120 (+0%) |
| Target accuracy 0.95 (default) | 1,556 (+0%) | 410 (+0%) | 1,556 (+0%) | 120 (+0%) |
| Target accuracy 0.97 | 3,372 (+117%) | 632 (+54%) | 3,372 (+117%) | 250 (+108%) |
| Target accuracy 0.99 | 17,814 (+1045%) | 1,616 (+294%) | 17,814 (+1045%) | 2,250 (+1775%) |
| One label per part | 1,556 (+0%) | 486 (+19%) | 1,556 (+0%) | 120 (+0%) |
| Labels on patches, rho_patch 0.10 | 170 (-89%) | 60 (-85%) | 170 (-89%) | 60 (-50%) |
| Labels on patches, rho_patch 0.50 | 786 (-49%) | 246 (-40%) | 786 (-49%) | 62 (-48%) |
| Labels on patches, rho_patch 0.84 (default value) | 1,310 (-16%) | 410 (+0%) | 1,310 (-16%) | 102 (-15%) |
| Labels on patches, rho_patch 0.90 | 1,402 (-10%) | 438 (+7%) | 1,402 (-10%) | 110 (-8%) |
| Augmentation factor 1 (none) | 6,220 (+300%) | 1,634 (+299%) | 6,220 (+300%) | 360 (+200%) |
| Augmentation factor 2 | 3,110 (+100%) | 818 (+100%) | 3,110 (+100%) | 180 (+50%) |
| Augmentation factor 4 (default) | 1,556 (+0%) | 410 (+0%) | 1,556 (+0%) | 120 (+0%) |
| Augmentation factor 8 | 778 (-50%) | 206 (-50%) | 778 (-50%) | 120 (+0%) |
| Augmentation factor 20 | 312 (-80%) | 202 (-51%) | 312 (-80%) | 120 (+0%) |
| Pretraining multiplier 0.25 | 1,556 (+0%) | 410 (+0%) | 390 (-75%) | 120 (+0%) |
| Pretraining multiplier 0.50 | 1,556 (+0%) | 410 (+0%) | 778 (-50%) | 120 (+0%) |
| Pretraining multiplier 1.00 (default) | 1,556 (+0%) | 410 (+0%) | 1,556 (+0%) | 120 (+0%) |
| Model capacity 1.0 | 1,038 (-33%) | 274 (-33%) | 1,038 (-33%) | 120 (+0%) |
| Model capacity 3.0 | 3,110 (+100%) | 818 (+100%) | 3,110 (+100%) | 180 (+50%) |

Shown interval (marker pressed) against the direct call of the same engine: training-wsi: shown 358 – 11,438, direct 358 to 11,438; training-cnn: shown 190 – 1,860, direct 190 to 1,860; fine-tuning-imagenet: shown 358 – 11,438, direct 358 to 11,438; fine-tuning-foundation: shown 116 – 406, direct 116 to 406

Prior of each drawn input: training-wsi: DEFF lognormalExcess (scale 0.2), lc_alpha lognormal (scale 0.15), lc_beta lognormal (scale 0.1), augFactor lognormal (scale 0.35); training-cnn: DEFF lognormalExcess (scale 0.2), lc_alpha lognormal (scale 0.15), lc_beta lognormal (scale 0.1), rhoPatch fisherZ (scale 0.14359163172354764, pilot n 50), augFactor lognormal (scale 0.35); fine-tuning-imagenet: DEFF lognormalExcess (scale 0.2), lc_alpha lognormal (scale 0.15), lc_beta lognormal (scale 0.1), augFactor lognormal (scale 0.35); fine-tuning-foundation: DEFF lognormalExcess (scale 0.2), lc_alpha lognormal (scale 0.15), lc_beta lognormal (scale 0.1), augFactor lognormal (scale 0.35)

### Figure data (Total and 95% planning interval against the target accuracy)

| Target accuracy | Training, whole-slide | Training, CNN on patches | Fine-tuning, ImageNet | Fine-tuning, foundation model |
|---:|---:|---:|---:|---:|
| 0.80 | 240 (228 to 940) | 202 (176 to 484) | 192 (116 to 940) | 120 (114 to 130) |
| 0.85 | 296 (230 to 1,556) | 202 (176 to 640) | 296 (118 to 1,556) | 120 (114 to 130) |
| 0.90 | 544 (236 to 3,248) | 226 (180 to 948) | 544 (146 to 3,248) | 120 (114 to 132) |
| 0.92 | 764 (236 to 4,872) | 274 (182 to 1,176) | 764 (196 to 4,872) | 120 (114 to 142) |
| 0.94 | 1,180 (284 to 8,214) | 350 (188 to 1,552) | 1,180 (284 to 8,214) | 120 (114 to 260) |
| 0.95 | 1,556 (358 to 11,438) | 410 (190 to 1,860) | 1,556 (358 to 11,438) | 120 (116 to 406) |
| 0.96 | 2,182 (476 to 17,154) | 494 (196 to 2,334) | 2,182 (476 to 17,154) | 142 (116 to 678) |
| 0.97 | 3,372 (682 to 28,924) | 632 (202 to 3,128) | 3,372 (682 to 28,924) | 250 (118 to 1,324) |
| 0.98 | 6,234 (1,132 to 60,404) | 894 (230 to 4,726) | 6,234 (1,132 to 60,404) | 564 (138 to 3,496) |
| 0.99 | 17,814 (2,688 to 212,714) | 1,616 (380 to 9,352) | 17,814 (2,688 to 212,714) | 2,250 (448 to 18,028) |

## Supplementary table (b). The same design in validation, verification and monitoring: Totals at the page defaults and what changes

| Design (Autonomous, page defaults) | Statistical style on the page | Validation | Verification of a SaMD | Verification of an IVD | Periodic check (per check) | Continuous monitoring (window) | What changes, read from the page |
|---|---|---:|---:|---:|---:|---:|---|
| single-label Se/Sp | cap-imperfect | 350 | 176 | 176 | 788 | 350 | Verification: the reference-error rates start at 0 instead of 0.05 and no calibration set is reserved (0.10 in validation). IVD: minimums of 50 positive, 50 negative and 100 in total (CLSI EP12-A2, 2008; the 2023 edition asks for at least 20 samples in all) instead of 30, 30 and 60; not binding here. Periodic check: an exact test that detects a drop of 0.05 with power 0.80. Continuous: the window is the validation size (objective Validate) with a CUSUM chart calibrated to an in-control run length of 730. |
| single-label Se/Sp | fda | 674 | 268 | 268 | 588 | 674 | Verification: margin 0.07 instead of 0.05, power 0.80 instead of 0.90, no calibration reservation. IVD: the CLSI EP12-A2 minimums, not binding here. Periodic check: 279 per class detect a drop of 0.05 with power 0.90 (exact rule), no reservation. Continuous: the validation size and a chart. |
| continuous, binned | cap-imperfect | 114 | 104 | 104 | 188 | 114 | Verification: no calibration reservation; study-total minimum 40 (CLSI EP09c) instead of 60. Periodic check: detects a shift of the mean difference of 1 unit with power 0.80. Continuous: the validation size and a chart. |
| continuous, binned | fda | 120 | 244 | 244 | 244 | 120 | Validation: limits of agreement within the tolerance (power 0.90). Verification: a different claim, the mean difference within plus or minus 1 unit by two one-sided tests at an anticipated bias of 0 (power 0.80), which needs more cases. Periodic check: a bias drift of 1 unit, power 0.90. |
| prognostic | cap-gold | 5,007 | 1,554 | not offered | not offered | 5,007 | The imperfect-reference style is disabled for prognostic designs; the page switches to CAP-style with a gold reference. Verification of an IVD and periodic checks are not offered. Verification drops the calibration-slope, C-statistic and net-benefit criteria, widens the O/E half-width from 0.10 to 0.30 and adds a minimum of 100 events and 100 non-events; the user-specified events floor (200 events) sets the verification count. In validation the calibration slope sets the pooled requirement (714 events). |
| prognostic | fda | 7,688 | 1,554 | not offered | not offered | 7,688 | As above. The calibration slope sets the pooled validation requirement (714 events) in both styles; the FDA-style validation adds the paired test of the time-dependent AUC against a comparator, pooled and in each stratum, which raises the Total. |

*Footnote.* Totals are parts (patients for the prognostic design) to collect, with 5% dropout; two classes or bins, enriched sampling; prognostic: three risk strata. "Not offered": the page disables the option for this design. SaMD, software as a medical device; IVD, in vitro diagnostic; Se, sensitivity; Sp, specificity; O/E, observed-to-expected ratio; CUSUM, cumulative sum. Source: `phase-contrasts.csv`, `results/phase-contrasts.json`.

### Validation, verification and monitoring (detail)

| Role of the AI | Design | Style on page | Phase or timing | Reachable | Status | Total | Inputs changed against validation | Inputs newly shown | Radios changed |
|---|---|---|---|---|---|---:|---|---|---|
| autonomous | single-label Se/Sp | cap-imperfect | validation | yes | ok | 350 |  |  |  |
| autonomous | single-label Se/Sp | cap-imperfect | verification of a SaMD | yes | ok | 176 | epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00; pCalib: 0.10 -> 0.00 |  |  |
| autonomous | single-label Se/Sp | cap-imperfect | verification of an IVD | yes | ok | 176 | diagnosticUnitsFloor: 30 -> 50; diagnosticUnitsTotalCohortFloor: 60 -> 100; epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00; negativeDiagnosticUnitFloor: 30 -> 50; pCalib: 0.10 -> 0.00; positiveDiagnosticUnitFloor: 30 -> 50 |  |  |
| autonomous | single-label Se/Sp | cap-imperfect | periodic check | yes | ok | 788 | pCalib: 0.10 -> 0.00 | driftDelta = 0.05; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; power = 0.80; samplingFraction = 0.20; throughput = ; totalAccessions =  | capWidthObjective: expected -> None; periodicObjective: None -> detect; seSpAnalysisInterval: None -> exact |
| autonomous | single-label Se/Sp | cap-imperfect | continuous monitoring | yes | ok | 350 |  | arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| autonomous | single-label Se/Sp | fda | validation | yes | ok | 674 |  |  |  |
| autonomous | single-label Se/Sp | fda | verification of a SaMD | yes | ok | 268 | delta: 0.05 -> 0.07; pCalib: 0.10 -> 0.00; power: 0.90 -> 0.80 |  |  |
| autonomous | single-label Se/Sp | fda | verification of an IVD | yes | ok | 268 | delta: 0.05 -> 0.07; diagnosticUnitsFloor: 30 -> 50; diagnosticUnitsTotalCohortFloor: 60 -> 100; negativeDiagnosticUnitFloor: 30 -> 50; pCalib: 0.10 -> 0.00; positiveDiagnosticUnitFloor: 30 -> 50; power: 0.90 -> 0.80 |  |  |
| autonomous | single-label Se/Sp | fda | periodic check | yes | ok | 588 | pCalib: 0.10 -> 0.00 | driftDelta = 0.05; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | periodicObjective: None -> detect; seSpAnalysisInterval: wilson -> exact |
| autonomous | single-label Se/Sp | fda | continuous monitoring | yes | ok | 674 |  | arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| autonomous | continuous, binned | cap-imperfect | validation | yes | ok | 114 |  |  |  |
| autonomous | continuous, binned | cap-imperfect | verification of a SaMD | yes | ok | 104 | diagnosticUnitsTotalCohortFloor: 60 -> 40; pCalib: 0.10 -> 0.00 |  |  |
| autonomous | continuous, binned | cap-imperfect | verification of an IVD | yes | ok | 104 | diagnosticUnitsTotalCohortFloor: 60 -> 40; pCalib: 0.10 -> 0.00 |  |  |
| autonomous | continuous, binned | cap-imperfect | periodic check | yes | ok | 188 | pCalib: 0.10 -> 0.00 | driftDeltaBias = 1.0; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; power = 0.80; samplingFraction = 0.20; throughput = ; totalAccessions =  | periodicObjective: None -> detect |
| autonomous | continuous, binned | cap-imperfect | continuous monitoring | yes | ok | 114 |  | arl0Target = 730; arl1Target = 30; driftDeltaBias = 1.0; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| autonomous | continuous, binned | fda | validation | yes | ok | 120 |  |  |  |
| autonomous | continuous, binned | fda | verification of a SaMD | yes | ok | 244 | diagnosticUnitsTotalCohortFloor: 60 -> 40; mu_d: 1 -> 0; pCalib: 0.10 -> 0.00; power: 0.90 -> 0.80 | delta = 1.00; sdRatioTol =  |  |
| autonomous | continuous, binned | fda | verification of an IVD | yes | ok | 244 | diagnosticUnitsTotalCohortFloor: 60 -> 40; mu_d: 1 -> 0; pCalib: 0.10 -> 0.00; power: 0.90 -> 0.80 | delta = 1.00; sdRatioTol =  |  |
| autonomous | continuous, binned | fda | periodic check | yes | ok | 244 | pCalib: 0.10 -> 0.00 | driftDeltaBias = 1.0; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | periodicObjective: None -> detect |
| autonomous | continuous, binned | fda | continuous monitoring | yes | ok | 120 |  | arl0Target = 730; arl1Target = 30; driftDeltaBias = 1.0; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| autonomous | prognostic | cap-gold | validation | yes, under the style the page switches to (the requested style is disabled for this design) | ok | 5,007 |  |  |  |
| autonomous | prognostic | cap-gold | verification of a SaMD | yes, under the style the page switches to (the requested style is disabled for this design) | ok | 1,554 | OERatioPrecision: 0.10 -> 0.30; pCalib: 0.10 -> 0.00 | n_verify_min = 100 | nbCriterion: off -> None; perStratumCriteriaScope: discrimination-floor -> None |
| autonomous | prognostic | cap-gold | verification of an IVD | no (phase disabled) | ok |  |  |  |  |
| autonomous | prognostic | cap-gold | periodic check | no (timing disabled) | ok |  |  |  |  |
| autonomous | prognostic | cap-gold | continuous monitoring | yes, under the style the page switches to (the requested style is disabled for this design) | ok | 5,007 |  | arl0Target = 730; arl1Target = 30; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | continuousMethod: None -> cusum |
| autonomous | prognostic | fda | validation | yes | ok | 7,688 |  |  |  |
| autonomous | prognostic | fda | verification of a SaMD | yes | ok | 1,554 | OERatioPrecision: 0.10 -> 0.30; pCalib: 0.10 -> 0.00 | n_verify_min = 100 | multTest: bonferroni -> None; nbCriterion: off -> None; perStratumCriteriaScope: discrimination-floor -> None |
| autonomous | prognostic | fda | verification of an IVD | no (phase disabled) | ok |  |  |  |  |
| autonomous | prognostic | fda | periodic check | no (timing disabled) | ok |  |  |  |  |
| autonomous | prognostic | fda | continuous monitoring | yes | ok | 7,688 |  | arl0Target = 730; arl1Target = 30; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | continuousMethod: None -> cusum |
| assistive | single-label Se/Sp | cap-imperfect | validation | yes | ok | 550 |  |  |  |
| assistive | single-label Se/Sp | cap-imperfect | verification of a SaMD | yes | ok | 446 | epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00; mrmcMinPerUnit: 20 -> 30 |  |  |
| assistive | single-label Se/Sp | cap-imperfect | verification of an IVD | yes | ok | 446 | epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00 |  |  |
| assistive | single-label Se/Sp | cap-imperfect | periodic check | yes | ok | 550 |  | fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; readerDriftDelta = ; samplingFraction = 0.20; throughput = ; totalAccessions =  | readerSpClaim: noninferiority -> None |
| assistive | single-label Se/Sp | cap-imperfect | continuous monitoring | yes | ok | 550 |  | Se_aided = 0.95; Sp_aided = 0.95; arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| assistive | single-label Se/Sp | fda | validation | yes | ok | 704 |  |  |  |
| assistive | single-label Se/Sp | fda | verification of a SaMD | yes | ok | 446 | mrmcMinPerUnit: 20 -> 30; power: 0.90 -> 0.80 |  |  |
| assistive | single-label Se/Sp | fda | verification of an IVD | yes | ok | 446 | power: 0.90 -> 0.80 |  |  |
| assistive | single-label Se/Sp | fda | periodic check | yes | ok | 704 |  | fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; readerDriftDelta = ; samplingFraction = 0.20; throughput = ; totalAccessions =  | readerSpClaim: noninferiority -> None |
| assistive | single-label Se/Sp | fda | continuous monitoring | yes | ok | 704 |  | Se_aided = 0.95; Sp_aided = 0.95; arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| hybrid | single-label Se/Sp | cap-imperfect | validation | yes | ok | 1,674 |  |  |  |
| hybrid | single-label Se/Sp | cap-imperfect | verification of a SaMD | yes | ok | 1,264 | epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00; mrmcMinPerUnit: 20 -> 30; pCalib: 0.10 -> 0.00 |  |  |
| hybrid | single-label Se/Sp | cap-imperfect | verification of an IVD | yes | ok | 1,264 | diagnosticUnitsFloor: 30 -> 50; diagnosticUnitsTotalCohortFloor: 60 -> 100; epsSe: 0.05 -> 0.00; epsSp: 0.05 -> 0.00; negativeDiagnosticUnitFloor: 30 -> 50; pCalib: 0.10 -> 0.00; positiveDiagnosticUnitFloor: 30 -> 50 |  |  |
| hybrid | single-label Se/Sp | cap-imperfect | periodic check | yes | ok | 1,888 | pCalib: 0.10 -> 0.00 | driftDelta = 0.05; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; readerDriftDelta = ; samplingFraction = 0.20; throughput = ; totalAccessions =  | capWidthObjective: expected -> None; hybridWorkflowClaim: report -> None; periodicObjective: None -> detect; readerSpClaim: noninferiority -> None; seSpAnalysis |
| hybrid | single-label Se/Sp | cap-imperfect | continuous monitoring | yes | ok | 1,674 |  | arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |
| hybrid | single-label Se/Sp | fda | validation | yes | ok | 2,178 |  |  |  |
| hybrid | single-label Se/Sp | fda | verification of a SaMD | yes | ok | 1,264 | delta: 0.05 -> 0.07; mrmcMinPerUnit: 20 -> 30; pCalib: 0.10 -> 0.00; power: 0.90 -> 0.80 |  |  |
| hybrid | single-label Se/Sp | fda | verification of an IVD | yes | ok | 1,264 | delta: 0.05 -> 0.07; diagnosticUnitsFloor: 30 -> 50; diagnosticUnitsTotalCohortFloor: 60 -> 100; negativeDiagnosticUnitFloor: 30 -> 50; pCalib: 0.10 -> 0.00; positiveDiagnosticUnitFloor: 30 -> 50; power: 0.90 -> 0.80 |  |  |
| hybrid | single-label Se/Sp | fda | periodic check | yes | ok | 2,178 | pCalib: 0.10 -> 0.00 | driftDelta = 0.05; fractionApplicable = 1.0; maxMonitoringInterval = 12; partsPerAccession = 1.4; readerDriftDelta = ; samplingFraction = 0.20; throughput = ; totalAccessions =  | hybridWorkflowClaim: report -> None; periodicObjective: None -> detect; readerSpClaim: noninferiority -> None; seSpAnalysisInterval: wilson -> exact |
| hybrid | single-label Se/Sp | fda | continuous monitoring | yes | ok | 2,178 |  | arl0Target = 730; arl1Target = 30; driftDelta = 0.05; fractionApplicable = 1.0; partsPerAccession = 1.4; samplingFraction = 0.20; throughput = ; totalAccessions =  | chartLimits: None -> estimate; continuousMethod: None -> cusum; continuousObjective: None -> validate |

### Prognostic training over the entered range of the events-per-predictor minimum (10 predictor parameters, page defaults otherwise)

| Events per predictor parameter | Events floor (events) | Enriched sampling: Total, SCOPE | independent implementation | Natural sampling: Total, SCOPE | independent implementation | Phases with these Totals |
|---:|---:|---:|---:|---:|---:|---:|
| 20 | 200 | 2,625 | 2,625 | 1,455 | 1,455 | 4 of 4 |
| 100 | 1,000 | 13,122 | 13,122 | 7,275 | 7,275 | 4 of 4 |
| 200 | 2,000 | 26,244 | 26,244 | 14,547 | 14,547 | 4 of 4 |
| 400 | 4,000 | 52,488 | 52,488 | 29,091 | 29,091 | 4 of 4 |
| 1,000 | 10,000 | 131,218 | 131,218 | 72,729 | 72,729 | 4 of 4 |

The events floor sets the training set in every row, so the Total does not depend on the phase; it is proportional to the entered minimum up to the rounding of the per-stratum counts. Source: `independent-check.csv`, block F.

### Reader designs (single-label sensitivity and specificity): the same five phases and timings with the AI assisting a reader and in a Hybrid workflow

| Role of the AI | Statistical style on the page | Reader-power method | Validation | Verification of a SaMD | Verification of an IVD | Periodic check (per check) | Continuous monitoring (window) | What changes, read from the page |
|---|---|---|---:|---:|---:|---:|---:|---|
| Assistive | cap-imperfect | exact | 550 | 446 | 446 | 550 | 550 | Six readers, two-sided level 0.05, power 0.80. Verification: the reference-error rates start at 0 instead of 0.05; a reader study reserves no calibration set. Periodic check: the reader study is repeated, with the drift margin of the readers left at the planned advantage (0.05), so the count is that of the validation. Continuous: the validation size as the window, with a chart calibrated to an in-control run length of 730. |
| Assistive | fda | exact | 704 | 446 | 446 | 704 | 704 | One-sided level 0.025 (the same reader test, at a two-sided level of 0.05), power 0.90. Verification: power 0.80 instead of 0.90, which gives the count of the estimation route (the same test, power and reference-error rates). Periodic check and continuous: as in the estimation route, at the testing-route validation size. |
| Hybrid | cap-imperfect | exact | 1,674 | 1,264 | 1,264 | 1,888 | 1,674 | Half of the cases are routed to the readers. Verification: the reference-error rates start at 0 and no calibration set is reserved. Periodic check: the AI-only part detects a drop of 0.05 by an exact test and the reader part keeps the planned advantage as its drift margin; no calibration reservation. Continuous: the validation size and a chart. |
| Hybrid | fda | exact | 2,178 | 1,264 | 1,264 | 2,178 | 2,178 | Verification: margin 0.07 instead of 0.05, power 0.80 instead of 0.90, no calibration reservation. Periodic check: a drop of 0.05 by the exact rule, no reservation; the count equals that of the validation. Continuous: the validation size and a chart. |

Totals are cases to collect at the page defaults: six random readers who read every case with and without the AI, the exact power of the planned reader test, 5% dropout. Both statistical styles and all five phases or timings are offered for these designs. Source: `phase-contrasts.csv`.

### Prognostic training: the Results cards (10 predictor parameters)

| Phase | Design | Term that sets the training set | Total, patients | Events observed after censoring + non-events | Min total events card (floor ⇝ events observed after censoring) | Total, 95% planning interval | Events, interval | Non-events, interval | EPV achieved, interval |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| Training, whole-slide | page defaults (enriched) | the events floor | 2,625 | 240 + 2,385 | 200 ⇝ 240 | 1,876 to 4,131 | 226 to 255 | 1,645 to 3,835 | 20.0 to 20.0 |
| Training, whole-slide | natural, Riley 2019 criteria on, 1 event per parameter | the Riley 2019 development minimum | 1,095 | 180 + 915 | 10 ⇝ 180 | 1,031 to 1,172 | 117 to 252 | 821 to 1,014 | 9.9 to 20.8 |
| Training, whole-slide | natural, 1 event per parameter, C target 0.90 | the learning-curve requirement | 843 | 140 + 703 | 10 ⇝ 140 | 193 to 5,752 | 29 to 953 | 163 to 4,687 | 2.4 to 78.5 |
| Training, whole-slide | page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched) | the events floor | 2,605 | 240 + 2,365 | 200 ⇝ 240 | 1,863 to 4,111 | 225 to 255 | 1,631 to 3,814 | 20.0 to 20.0 |
| Training, CNN on patches | page defaults (enriched) | the events floor | 2,625 | 240 + 2,385 | 200 ⇝ 240 | 1,876 to 4,131 | 226 to 255 | 1,645 to 3,835 | 20.0 to 20.0 |
| Training, CNN on patches | natural, Riley 2019 criteria on, 1 event per parameter | the Riley 2019 development minimum | 1,095 | 180 + 915 | 10 ⇝ 180 | 1,031 to 1,168 | 117 to 252 | 821 to 1,009 | 9.9 to 20.8 |
| Training, CNN on patches | natural, 1 event per parameter, C target 0.90 | the learning-curve requirement | 369 | 62 + 307 | 10 ⇝ 62 | 97 to 2,115 | 15 to 341 | 84 to 1,709 | 1.2 to 29.0 |
| Training, CNN on patches | page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched) | the events floor | 2,605 | 240 + 2,365 | 200 ⇝ 240 | 1,863 to 4,111 | 225 to 255 | 1,631 to 3,814 | 20.0 to 20.0 |
| Fine-tuning, ImageNet | page defaults (enriched) | the events floor | 2,625 | 240 + 2,385 | 200 ⇝ 240 | 1,876 to 4,131 | 226 to 255 | 1,645 to 3,835 | 20.0 to 20.0 |
| Fine-tuning, ImageNet | natural, Riley 2019 criteria on, 1 event per parameter | the Riley 2019 development minimum | 1,095 | 180 + 915 | 10 ⇝ 180 | 1,031 to 1,172 | 117 to 252 | 821 to 1,014 | 9.9 to 20.8 |
| Fine-tuning, ImageNet | natural, 1 event per parameter, C target 0.90 | the learning-curve requirement | 843 | 140 + 703 | 10 ⇝ 140 | 193 to 5,752 | 29 to 953 | 163 to 4,687 | 2.4 to 78.5 |
| Fine-tuning, ImageNet | page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched) | the events floor | 2,605 | 240 + 2,365 | 200 ⇝ 240 | 1,863 to 4,111 | 225 to 255 | 1,631 to 3,814 | 20.0 to 20.0 |
| Fine-tuning, foundation model | page defaults (enriched) | the events floor | 2,625 | 240 + 2,385 | 200 ⇝ 240 | 1,876 to 4,131 | 226 to 255 | 1,645 to 3,835 | 20.0 to 20.0 |
| Fine-tuning, foundation model | natural, Riley 2019 criteria on, 1 event per parameter | the Riley 2019 development minimum | 1,095 | 180 + 915 | 10 ⇝ 180 | 1,031 to 1,167 | 117 to 252 | 821 to 1,007 | 9.9 to 20.8 |
| Fine-tuning, foundation model | natural, 1 event per parameter, C target 0.90 | the events floor | 75 | 12 + 63 | 10 ⇝ 12 | 54 to 117 | 11 to 13 | 42 to 102 | 1.0 to 1.0 |
| Fine-tuning, foundation model | page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched) | the events floor | 2,605 | 240 + 2,365 | 200 ⇝ 240 | 1,863 to 4,111 | 225 to 255 | 1,631 to 3,814 | 20.0 to 20.0 |

Intervals as the cards print them after the marker of the Total was pressed (500 draws, seed 42). Checks (each over 16 designs): "Min total events" card shows the events floor and names the term that sets the training set, 0 failures; events + non-events = Total with the same numbers in the unit line of the Total, 0; per-stratum table (observed events after censoring, nearest whole event, total = events card, equal observed events per stratum under enriched sampling), 0; the events, non-events and EPV achieved intervals are the quantiles of their own quantity over the reproduced draws and hold their values, and events + non-events = the training set in every draw, 0. Source: `results/prognostic-training-cards.json`.

### Aim 5. The events that a training set of the planned size observes, against the events floor

| Design | Sampling | Set by | Total, patients | Floor: effective events (observed events needed) | Expected observed events (exact) | Expected effective events: exact; simulated (MCSE) | P(reach the floor), mechanism 1: exact; simulated (MCSE) | P(reach the floor), mechanism 2: exact; simulated (MCSE) | 2.5th percentile of EPV achieved, mechanism 1 |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| page defaults (enriched) | enriched | the events floor | 2,625 | 200 (240) | 240.1 | 200.06; 200.19 (0.08) | 0.513; 0.519 (0.004) | 0.810; 0.817 (0.003) | 17.8 |
| natural, Riley 2019 criteria on, 1 event per parameter | natural | the Riley 2019 development minimum | 1,095 | 10 (12) | 180.7 | 150.56; 150.62 (0.07) | 1.000; 1.000 (0.000) | 1.000; 1.000 (0.000) | 13.1 |
| natural, 1 event per parameter, C target 0.90 | natural | the learning-curve requirement | 843 | 10 (12) | 139.1 | 115.91; 115.94 (0.06) | 1.000; 1.000 (0.000) | 1.000; 1.000 (0.000) | 9.8 |
| page defaults, censoring per stratum 0.05 / 0.10 / 0.30 (enriched) | enriched | the events floor | 2,605 | 200 (240) | 240.2 | 200.17; 200.26 (0.08) | 0.516; 0.519 (0.004) | 0.918; 0.921 (0.002) | 17.7 |
| 20 events per parameter | enriched | the events floor | 2,625 | 200 (240) | 240.1 | 200.06; 200.13 (0.08) | 0.513; 0.517 (0.004) | 0.810; 0.806 (0.003) | 17.8 |
| 100 events per parameter | enriched | the events floor | 13,122 | 1,000 (1,200) | 1,200.1 | 1,000.05; 999.98 (0.19) | 0.506; 0.508 (0.004) | 0.972; 0.973 (0.001) | 94.8 |
| 200 events per parameter | enriched | the events floor | 26,244 | 2,000 (2,400) | 2,400.1 | 2,000.10; 1,999.82 (0.26) | 0.504; 0.501 (0.004) | 0.996; 0.996 (0.000) | 192.8 |
| 400 events per parameter | enriched | the events floor | 52,488 | 4,000 (4,800) | 4,800.2 | 4,000.20; 4,000.20 (0.37) | 0.504; 0.503 (0.004) | 1.000; 1.000 (0.000) | 389.7 |
| 1,000 events per parameter | enriched | the events floor | 131,218 | 10,000 (12,000) | 12,000.2 | 10,000.20; 9,999.43 (0.58) | 0.502; 0.499 (0.004) | 1.000; 1.000 (0.000) | 983.7 |
| 20 events per parameter | natural | the events floor | 1,455 | 200 (240) | 240.1 | 200.06; 199.90 (0.08) | 0.513; 0.509 (0.004) | 0.801; 0.799 (0.003) | 17.8 |
| 100 events per parameter | natural | the events floor | 7,275 | 1,000 (1,200) | 1,200.4 | 1,000.31; 1,000.35 (0.19) | 0.510; 0.510 (0.004) | 0.967; 0.968 (0.001) | 94.9 |
| 200 events per parameter | natural | the events floor | 14,547 | 2,000 (2,400) | 2,400.3 | 2,000.21; 2,000.08 (0.26) | 0.506; 0.507 (0.004) | 0.995; 0.995 (0.001) | 192.8 |
| 400 events per parameter | natural | the events floor | 29,091 | 4,000 (4,800) | 4,800.0 | 4,000.01; 3,999.28 (0.37) | 0.503; 0.498 (0.004) | 1.000; 1.000 (0.000) | 389.7 |
| 1,000 events per parameter | natural | the events floor | 72,729 | 10,000 (12,000) | 12,000.3 | 10,000.24; 10,000.19 (0.59) | 0.503; 0.502 (0.004) | 1.000; 1.000 (0.000) | 983.7 |
| enriched, censoring 0 | enriched | the events floor | 2,363 | 200 (240) | 240.2 | 200.21; 200.29 (0.08) | 0.518; 0.525 (0.004) | 0.518; 0.525 (0.004) | 17.8 |
| enriched, censoring 0.30 | enriched | the events floor | 3,375 | 200 (240) | 240.1 | 200.11; 200.04 (0.09) | 0.514; 0.511 (0.004) | 0.998; 0.998 (0.000) | 17.7 |
| enriched, censoring per stratum 0.05 / 0.10 / 0.30 | enriched | the events floor | 2,605 | 200 (240) | 240.2 | 200.17; 200.19 (0.08) | 0.516; 0.519 (0.004) | 0.918; 0.919 (0.002) | 17.7 |
| enriched, per-stratum events target 100 switched on | enriched | per-stratum events target | 3,937 | 200 (240) | 360.0 | 300.04; 300.03 (0.10) | 1.000; 1.000 (0.000) | 1.000; 1.000 (0.000) | 27.2 |
| natural, censoring 0 | natural | the events floor | 1,311 | 200 (240) | 240.3 | 200.29; 200.22 (0.08) | 0.521; 0.520 (0.004) | 0.521; 0.519 (0.004) | 17.8 |
| natural, censoring 0.30 | natural | the events floor | 1,872 | 200 (240) | 240.2 | 200.20; 200.14 (0.09) | 0.517; 0.514 (0.004) | 0.998; 0.998 (0.000) | 17.7 |
| natural, censoring per stratum 0.05 / 0.10 / 0.30 | natural | the events floor | 1,686 | 200 (240) | 240.3 | 200.21; 200.31 (0.08) | 0.518; 0.520 (0.004) | 0.973; 0.975 (0.001) | 17.7 |
| natural, per-stratum events target 100 switched on | natural | per-stratum events target | 8,001 | 200 (240) | 1,320.2 | 1,100.14; 1,100.24 (0.20) | 1.000; 1.000 (0.000) | 1.000; 1.000 (0.000) | 104.6 |

Rows: the whole-slide training phase (the other phases give the same plans wherever the events floor or the Riley criteria set them; every design of every phase is in `results/observed-events-sim.csv`). Mechanism 1: the page's planning model, each patient observes an event by the horizon with probability π_g (1 − c_g); mechanism 2: exponential event and censoring times, the censoring rate set so that a fraction c_g of patients is censored before the horizon without the event. 20,000 simulated training sets per design and mechanism; MCSE, Monte Carlo standard error; exact values by convolution of the per-stratum binomial distributions (numerical tolerance). Where the events floor sets the training set the probability of reaching it is 0.502 to 0.594 under mechanism 1 and 0.518 to 1.000 under mechanism 2 (exact, 97 designs; with no censoring the two mechanisms coincide). Under mechanism 1, 2,824 patients (1.076 times the plan) reach the floor with probability 0.903 for the page defaults, and 1,566 (1.076 times) under natural sampling at 20 events per parameter. Patient-level check of mechanism 2 at the defaults (2,000 training sets): 252.6 observed events against the closed form 252.2 (MCSE 0.3). Criteria (mechanism 1, 124 designs): expected effective events below the floor, 0; simulated mean more than 3 MCSE from the exact expectation, 0 (mechanism 2: 0). Source: `results/observed-events-sim.csv`, `results/observed-events-sim.json`.


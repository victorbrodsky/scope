# Inputs: what to ask for and what to keep

`scope_get_inputs` lists only the fields the current design shows (one study shows a handful of the calculator's roughly 190
fields). Each field has an id, a symbol, its value (the design's default unless edited), its supported range and an explainer. A value
outside the range, a blank required field, or a zero margin or half-width is kept as entered and flagged: no size is produced until
it is fixed. The ids below are the common ones; always use the ids the tool returns.

Rule of thumb: **ask** for what describes the person's study; **keep** SCOPE's defaults for conventions, and list what you kept.

## 1. Performance targets, margin and precision (everyone)

| Ask for | Id (symbol) | Notes |
|:---|:---|:---|
| Anticipated or claimed sensitivity and specificity | `Se`, `Sp` | Per class. For a verification, the manufacturer's claimed values. Defaults 0.95 are planning values, not facts. |
| Performance-goal margin (FDA-style) | `delta` (δ) | The largest gap still acceptable. Default 0.05 for a validation, 0.07 for a verification; no guideline sets it, so it needs a clinical reason. Smaller margins need more cases. |
| Confidence-interval half-width (CAP-style) | `W` | Half the width of the reported interval. Default 0.05. |
| Other metric targets | per metric | AUROC as a pair (anticipated, floor); weighted κ; correlation; C-index or time-dependent AUC; training target accuracy `Atarget`. |

| Usually keep | Id | Default |
|:---|:---|:---|
| Type I error | `alpha` | One-sided 0.025 for FDA-style tests. |
| Power | `power` | 0.90 for an FDA-style validation; 0.80 for a verification and for CAP-style designs that use power. |
| Confidence level of the reported interval | `reportedCiLevel` | 0.95 (CAP-style). |
| Number of primary endpoints | `numberOfPrimaryEndpoints` | 1. Endpoints that must all succeed for one claim (Se and Sp of one test) count as 1. |
| Se/Sp analysis interval | `seSpAnalysisInterval` | Wilson score or exact (Clopper-Pearson). |
| Estimation target, half-width objective | `estimationTarget`, `capWidthObjective` | Two-sided half-width, met on average. "Lower bound" and "with assurance" are stricter options. |

## 2. Composition: classes, labels, grades, bins

| Ask for | Id | Notes |
|:---|:---|:---|
| Number of classes (or labels, grades, bins) | `N` (K) | Sets the number of composition rows. |
| Class names and shares | composition `compTitle`, `compPrev` | Shares sum to 1 for single-label designs (auto-normalized); multi-label shares need not. Names must not identify patients. |
| Population prevalence | `targetPrevalence` (or the composition's population column) | Needed under enriched sampling with an imperfect reference; blank uses the sampled share and SCOPE says so. |
| Coverage under selective prediction | composition `c_cov` | 1 means the AI answers every case. Lower values add the covered-case accuracy claim (target accuracy, lower bound, margin cells appear). |
| Labels per part (multi-label, enriched) | `labelsPerPartInput` | Must stay below the number of labels. |

## 3. Clustering, dropout and the calibration set (everyone)

| Ask for | Id (symbol) | Default and notes |
|:---|:---|:---|
| Dropout (samples that never reach the AI) | `dropRate` | 0.05. |
| Parts per patient | `partsPerPatient` (m̄) | 1 (training 1.5). Converts the cohort to the Approx. patients card and updates the design effect. |
| Design effect | `DEFF` | 1.0 (training 1.2). DEFF = 1 + (m̄ − 1)ρ for parts clustered in patients. |
| Calibration set | `pCalib`, `nCalMin`, `calibrationScheme` | pCalib 0.10 for a validation, 0 for a verification or a periodic check. Cross-conformal calibration (CV+) adds none. |
| AI non-evaluable rate | `p_neval` | 0. |
| Sites | `kSite`, between-site ICC | 1 site; an ICC above 0 across sites uses a cluster model. |

## 4. Diagnostic unit (units inside a part)

The Diagnostic unit menu (`diagnosticUnit`, in the page header) names what one observation is: Part (default), Tissue block, Slide,
Whole slide image, Image patch, Object / structure, Cell, Patient, Specimen, and others. When the claim is about a unit inside a part
(an object, cell, patch, slide, block), ask for:

- units per part (`unitsPerPart`, m_u, default 1), the within-part correlation of unit results (`unitICC`, ρ_u, default 1), and the
  variation in units per part (`unitsPerPartCV`, default 0);
- for a two-class sensitivity and specificity claim, the class clustering within parts (`unitClassICC`, ρ_mix, default 0.25, an
  illustrative value).

With the defaults the plan is the part-level plan. A pilot estimate of ρ_u below 1 can reduce the parts needed a lot; a value that
is too low leaves the study short of power. The Total then counts units and a Parts card shows the parts.

## 5. Reference standard

| Ask for | Id (symbol) | Notes |
|:---|:---|:---|
| How often the reference misses a true positive | `epsSe` (ε_Se) | 0.05 by default under the estimation route ("CAP-style") with an imperfect reference; 0 under the testing route ("FDA-style") and in a verification. |
| How often the reference calls a true negative positive | `epsSp` (ε_Sp) | As above. With three or more classes one rate ε is entered. |
| Ordinal: how often the reference is one grade off | `epsGrade` | Autonomous ordinal designs. |
| Continuous: reference reliability and error SD | `rhoRef`, `sigmaRef` | Continuous designs use these, not ε. |

With both rates at 0 the result equals the gold-standard variant. If the person does not know the rates, discuss choosing CAP-style
with a gold-standard reference, or keep the default and flag it.

## 6. Reader studies (Assistive, and the reader arm of Hybrid)

| Ask for | Id | Notes |
|:---|:---|:---|
| Number of readers | `n_readers` | Fewer than four random readers estimate reader variation poorly; SCOPE shows a note. |
| Anticipated performance with and without AI | for example `Se`, `Sp`, `Se_aided`, `Sp_aided`, `c_unaided`, `delta_c` | The effect the study must detect. |
| Pilot variance components, if a pilot exists | `rho_1`, `rho_2`, `rho_3`, `sigma2_TR`, `sigma2_eps`, `mrmcPilotCases`, `mrmcPilotProvenance` | The default set is illustrative; record the source of real estimates. |

| Usually keep | Id | Default |
|:---|:---|:---|
| Reader-case design | `mrmcDesign` | Fully crossed. Split-plot, reader-nested and case-nested designs are options. |
| Reader inference | `readerInference` | Random readers (the claim covers readers like these). |
| Power method | `readerPowerMethod` | Integrated (model-based) power of the planned analysis (`exact`), or the Hillis approximation (`hillis`). |
| Covariance estimator | `mrmcCovEstimator` | Recorded and printed in the methods; not used in the arithmetic. |
| Hybrid error family and routing | `hybridAlphaFamily`, composition `qa_quota` (Q) | One family over all claims; Q defaults to 0.5 in Hybrid. |

## 7. Prognostic (time-to-event)

| Ask for | Id | Notes |
|:---|:---|:---|
| Time horizon | `T_horizon` | Event rates are not rescaled when the horizon changes: enter rates for the chosen horizon. |
| Risk strata, their weights and event rates | `G_strata`, composition rows | Weights are the deployment case mix. Each stratum's event rate by the horizon. |
| Censoring | `C_censor` | Fraction censored before the horizon. |
| Number of predictors | `nPredictorsProg` | Sets the events-per-variable floor, a development heuristic. |
| Reader-study endpoint values | for example `c_unaided`, `delta_c`, `rho_c` | For a prognostic reader study. |

Keep: the calibration-slope and O/E precision (`calibSlopePrecision`, `OERatioPrecision`, 0.10 for a validation, 0.30 for a
verification), the per-stratum criteria scope (`perStratumCriteriaScope`, discrimination and events floor), unless the analysis plan
makes calibration claims within each stratum.

## 8. Training and fine-tuning

Ask for the target accuracy (`Atarget`), the kind of model (it is the Phase), and whether labels are per part or per patch
(`trainingLabels`). Keep the learning-curve constants (`lc_alpha`, `lc_beta`), the augmentation factor (`augFactor`, 4.0), the model
capacity (`modelCapacity`, 1.5), the pretraining multiplier (`pretrainMult`) and the patch correlation (`rhoPatch`, 0.84) unless the
person has evidence. Tell them these are illustrative SCOPE planning values, as SCOPE labels them.

## 9. Monitoring (periodic or continuous timing)

Ask for the drift to detect (`driftDelta`), the volume (`throughput`, `totalAccessions`, `partsPerAccession`), the share of cases the
AI applies to (`fractionApplicable`), the sampling fraction (`samplingFraction`) and the acceptable false-alarm run length
(`arl0Target`, with `arl1Target` for detection). The check objective (`periodicObjective` or `continuousObjective`) says what the
check proves; Detect is the FDA-style default.

## 10. Minimum-case floors (keep)

| Id | Default | Source |
|:---|:---|:---|
| `diagnosticUnitsFloor` | 30 per class | A SCOPE planning convention. |
| `positiveDiagnosticUnitFloor`, `negativeDiagnosticUnitFloor` | 30 each per class | SCOPE convention; 50 each for the IVD verification of a binary result (CLSI EP12, 2008 edition; the 2023 edition asks for about 10 per class, 20 in all, with less precision where the minimum sets the count). |
| `diagnosticUnitsTotalCohortFloor` | 60 in total | Borrowed by analogy from the CAP whole-slide-imaging guideline (Evans 2022); 100 for a binary IVD (CLSI EP12, 2008 edition; the 2023 edition: 20 in all); 40 for a quantitative IVD (CLSI EP09c). |

Every floor counts evaluable cases, before the design effect, dropout and the calibration set. Change a floor only when the
protocol names its own minimum.

## 11. Multiple testing and interval dials (keep)

- `multTest` is a Study-design group (Bonferroni by default). `rhoClaims` (the correlation between claims, default 0) is read only
  under Holm, Benjamini-Hochberg or Benjamini-Yekutieli.
- Section-03 dials set one prior per estimated input for the planning interval (500 draws and a 180-second limit by default). The
  priors are SCOPE planning choices. Change them only at the person's request.

## 12. Free text

The margin unit (`marginUnit`), the system name, the reference-standard description and similar text fields change only the methods
paragraph, never the numbers. They travel in the share link: keep identifiers out of them.

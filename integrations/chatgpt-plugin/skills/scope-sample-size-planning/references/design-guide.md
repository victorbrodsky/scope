# Choosing the Study design

The Study design (section 01 of the calculator) has up to ten radio groups. They steer the whole calculation: get them right and the
rest is fine-tuning. `scope_list_study_designs` returns the live list with each option's explainer; the summaries below help you ask
the right questions. Option labels are SCOPE's; values (in code font) are what you pass in `design`.

Some groups appear only for some designs (the continuous-monitoring method only under continuous timing; the prognostic endpoint only
for a prognostic reader study). Some options are disabled for some designs and carry a reason. When an option is disabled, SCOPE moves
the selection to the nearest available option and moves it back when the design allows it again, unless the person chose otherwise.

## A. Phase (`phase`): where the model is in its life cycle

| Value | Label | Use it when |
|:---|:---|:---|
| `training-wsi` | Training (WSI classification) | Building a whole-slide model from scratch. Learning-curve constants are illustrative SCOPE values. |
| `training-cnn` | Training (CNN; Radiology-derived) | Training a 2D network from scratch on tiles or patches, radiology-style. Steeper data-efficiency curve. |
| `fine-tuning-imagenet` | Fine-tuning (ImageNet pretrained) | Adapting a general ImageNet backbone. |
| `fine-tuning-foundation` | Fine-tuning (Pathology Foundation Model) | Adapting a pathology foundation model (for example UNI, Virchow, Phikon). Much smaller requirement. |
| `validation` | Validation | Testing a prespecified performance claim, for example for a regulatory submission. The default. |
| `verification-samd` | Verification of a SaMD | Confirming a manufacturer's claim in your own laboratory for software that reads images and reports a category. |
| `verification-ivd` | Verification of an IVD | Confirming a claim for an in vitro diagnostic with a specimen-level result: a positive or negative readout, or a measurement. |

Ask: "Are you building or adapting the model, proving it works, or confirming a cleared product's claim in your lab?" The SaMD or IVD
choice is a calculator design category, not a regulatory one: it sets different minimum-case floors (30 per class and 60 in total for
a SaMD, a SCOPE convention; 50 positive, 50 negative and 100 in total for a binary IVD result, following the 2008 edition of CLSI EP12 (its 2023 edition asks for at least 20 samples in all, which would give less precision where the minimum sets the count); 40 samples for a
quantitative IVD result, following CLSI EP09c). In a training or fine-tuning phase, Mode, Timing, Style, the metric and the
correction are hidden: the plan projects a learning curve to a target accuracy (Atarget), with no margin unit.

## B. Mode (`mode`): what the AI does in the workflow

| Value | Label | Use it when |
|:---|:---|:---|
| `autonomous` | Autonomous (Standalone) | The AI issues a result without expert confirmation for at least some cases, or a standalone performance claim is needed. |
| `assistive` | Assistive/Augmentative (Concurrent-read & Computer Assisted Detection, Quantification, Diagnosis CADe/CADq/CADx) | A pathologist reads every case with the AI output visible. Sized as a multi-reader multi-case (MRMC) reader study. |
| `hybrid` | Hybrid (Autonomous for some, Assistive for others) | Some cases are released by the AI, others are routed to a pathologist. Both arms must meet their targets. |

This is the most important fork, because it changes the claim. Autonomous: the AI's own accuracy. Assistive: readers with AI against
readers without AI (Obuchowski-Rockette and Hillis). Hybrid: the routing fraction Q sends a share of each row's cases to readers; with
Q = 0 everywhere it equals the Autonomous design, with Q = 1 the Assistive one. An assistive study is not always smaller than an
autonomous one: reader variance sets a floor that more cases cannot remove.

## C. Timing (`timing`): first study or monitoring

| Value | Label | Use it when |
|:---|:---|:---|
| `initial` | Initial deployment | The first validation or verification, or a re-establishment after a substantive change (new site, scanner, stain vendor, population, major update). |
| `periodic` | Periodic ongoing performance monitoring | Scheduled batch re-tests of a deployed AI against ground truth, to detect drift. |
| `continuous` | Continuous ongoing performance monitoring | Sequential drift detection on every incoming specimen (or every Nth); needs real-time ground truth. |

A periodic check has its own objective (detect a drift, re-establish, re-estimate, re-test); it appears among the inputs. Periodic
timing and IVD verification are not offered for prognostic outcomes.

## A3. Continuous monitoring method (`continuousMethod`), continuous timing only

| Value | Label | Use it when |
|:---|:---|:---|
| `cusum` | CUSUM | The default. Fastest detection of a known shift at a given false-alarm rate. |
| `sprt` | SPRT | Two concrete hypotheses (in control, drifted) and a two-decision test. |
| `ewma` | EWMA | Drift that builds gradually; the smoothing λ sets the memory. |
| `eprocess` | Confidence-sequence (e-process) | Anytime-valid monitoring with data-adaptive stopping; no calibration needed. |

Each chart is calibrated to the in-control average run length (ARL0) target.

## D. Statistical style (`style`): test or precision, and the reference standard

| Value | Label | Use it when |
|:---|:---|:---|
| `fda` | Testing route ("FDA-style") | A hypothesis test against a performance goal, with power (one-sided α 0.025 by default): "can I prove it is good enough?" Usual for a regulatory submission. |
| `cap-imperfect` | Estimation route ("CAP-style") with an imperfect reference | A confidence-interval half-width target, with the reference standard's error rates entered and corrected for. The default page. |
| `cap-gold` | Estimation route ("CAP-style") assuming a gold-standard reference | The same precision target with an error-free reference (panel-adjudicated or objectively confirmed). |

In plain terms: FDA-style asks "can I prove it is good enough?", CAP-style asks "how precisely can I measure it?". For the same margin
and level, FDA-style is larger because it adds power. Under FDA-style an imperfect reference is modeled by entering its error rates
(they start at 0). The imperfect-reference variant is not available for every design (AUPRC, prognostic outcomes, and reader
studies other than single-label sensitivity and specificity); there SCOPE selects the gold-standard variant, which sizes them
identically.

## E. Output type (`outcome`): what the AI predicts

| Value | Label | Use it when |
|:---|:---|:---|
| `single` | Single-label | One of N mutually exclusive diagnoses per part. With two classes, sensitivity and specificity are one claim. |
| `multi` | Multi-label | One or more co-occurring findings per part; each label is its own classifier. |
| `ordinal` | Ordinal (weighted κ) | Graded scales where order matters (Gleason patterns, HER2 0 to 3+, Bloom-Richardson). Weighted kappa. |
| `cont-segmented` | Continuous (binned into K ranges; Bland-Altman agreement) | A measurement (percent positive cells, intensity) judged per quantification range. Not image segmentation. |
| `cont-correlation` | Continuous | A measurement over the whole range: Pearson correlation by default, or calibration and R², or (reader study) mean signed error. |
| `prognostic-time-to-event` | Prognostic (time-to-event/survival) prediction | A risk of an event over time (recurrence, metastasis, death). Turns on the risk-strata table. |

## F. Sampling design (`sampling`)

| Value | Label | Use it when |
|:---|:---|:---|
| `enriched` | Enriched (balanced) | Rare classes are over-sampled so each class reaches its claim with the smallest total. The default. |
| `natural` | Natural prevalence | Cases arrive at their clinical frequency; the rarest class drives the total, often much larger. |

Ask: "Will you pick cases to fill each class, or take consecutive cases as they come?" Under enriched sampling with an imperfect
reference, SCOPE also needs the condition's prevalence in the source population (Target prevalence, or the composition table's
population column); left blank it uses the sampled share and says so. A rarer condition needs a larger cohort.

## G. Primary endpoint performance metric (`perfMetric`)

| Value | Label | Notes |
|:---|:---|:---|
| `sesp` | Sensitivity & Specificity - Joint (Se & Sp) | The default. Two scores; with two classes one claim (both must pass), with three or more classes each class is a claim. |
| `ba` | Balanced Accuracy: (Se + Sp) / 2 | One composite score. |
| `mcc` | Matthews Correlation Coefficient (MCC) | Robust to class imbalance. |
| `f1` | F1 score | Positive-class focused. |
| `auroc` | Area Under the Receiver Operating Characteristic (AUROC) Curve | Threshold-independent discrimination. |
| `auprc` | Area Under the Precision-Recall Curve (AUPRC) | For extreme imbalance; an autonomous sizing endpoint only. |
| `tdauc` | Time-dependent Area Under the Curve (tdAUC) | Prognostic outcomes only. |
| `c-index` | Concordance index (Harrell's C-index) | Prognostic outcomes only (training target). |

With three or more classes and AUROC or AUPRC, each class's one-vs-rest requirement is sized and the largest binds.

## G. Prognostic endpoint (`prognosticEndpoint`), prognostic reader studies

| Value | Label |
|:---|:---|
| `delta-c` | ΔC-statistic (the default) |
| `delta-idi` | ΔIDI (Integrated Discrimination Improvement) |
| `delta-nri` | ΔNRI (Net Reclassification Index) |
| `delta-tdauc` | Time-dependent ΔAUC (Heagerty-Zheng) |
| `mgmt-decision` | Management-decision reader study (McNemar): do treatment recommendations change with AI? |

## H. Multiple-testing correction (`multTest`)

| Value | Label | Notes |
|:---|:---|:---|
| `bonferroni` | Bonferroni | The default for every design: α divided by the number of claims. Most conservative. |
| `holm` | Holm step-down | Family-wise control like Bonferroni, more powerful; each claim sized for its power under the procedure. |
| `bh-fdr` | Benjamini-Hochberg False Discovery Rate (FDR) | Controls the false discovery rate under independence or positive dependence. |
| `by-fdr` | Benjamini-Yekutieli False Discovery Rate (FDR) | Benjamini-Hochberg made valid under any dependence. |

The panel appears only where a design has several claims (classes, labels, bins or strata). Keep Bonferroni unless the person's
analysis plan names another procedure. Where the panel is hidden, every claim uses Bonferroni.

## Common studies and their designs

| Study | Phase | Mode | Timing | Style | Output | Sampling | Metric |
|:---|:---|:---|:---|:---|:---|:---|:---|
| Regulatory validation of a two-class classifier | validation | autonomous | initial | fda | single | enriched | sesp |
| Lab verification of a cleared slide classifier | verification-samd | autonomous | initial | cap-gold or cap-imperfect | single | enriched | sesp |
| Lab verification of a binary IVD readout | verification-ivd | autonomous | initial | cap-gold | single | enriched | sesp |
| Reader study: does AI help pathologists grade? | validation | assistive | initial | fda | ordinal | enriched | (weighted κ) |
| AI releases negatives, flags the rest for review | validation | hybrid | initial | fda | single | natural or enriched | sesp |
| Quarterly re-check of a deployed model | validation or verification | autonomous | periodic | fda or cap-gold | as deployed | as deployed | as deployed |
| Ki-67 percentage against manual counts | validation | autonomous | initial | fda or cap-gold | cont-segmented or cont-correlation | natural | (agreement) |
| Recurrence-risk model | validation | autonomous | initial | fda | prognostic-time-to-event | natural or enriched | tdauc |
| Fine-tuning a foundation model for a new task | fine-tuning-foundation | (hidden) | (hidden) | (hidden) | single | enriched | (target accuracy) |

These rows are starting points for the conversation, not recommendations. Confirm every group with the person.

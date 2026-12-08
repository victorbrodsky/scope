# Study (t): training and fine-tuning pathways, and the contrasts between validation, verification and monitoring

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count equals the reading this summary reports, which was taken on the fifth build of 93.36 (`check_stored_inputs.py`: the 416 x 58 grid and the 16 card designs identical); the texts differ only in the version, the #689 wording in 16 explainers, and the "?" after the card labels and the joint-success sentences that the sixth build of 93.36 added. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

SCOPE 93.36 (runtime 93.360, tag `v93.360`). Readable build `pathology-ai-sample-size-calculator.html`, SHA-256 `862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341`; the minified build of the release, `index.html`, SHA-256 `5b412123f17272a36cfa3e01b18695a34c8bae7fcbee50b05f6a8ef4100f66e7`, read for the build comparison; both equal the values of `freeze/manifest-v93.360.tsv`. Protocol: `protocol.md` (2026-11-22, amended on 2026-11-25, twice on 2026-11-26 and on 2026-11-27; each written before the run it governs; registered, committed and tagged on 2026-12-01 before this run, `logs/preregistration-93.36.md`; run record `results/run-record.json`). Every step of the study was run in full on this build: every page reading, the independent recomputation of aim 2 and the simulation of aim 5, with the seeds and numbers of simulated training sets of the protocol. The page reads were made on 2026-12-01 (UTC). Tables: `results/tables.md`. Data: `training-pathways.csv`, `independent-check.csv`, `sensitivity.csv`, `figure-data.csv`, `phase-contrasts.csv`, `results/prognostic-training-cards.json`, `results/observed-events-sim.csv`. Every number below is in `results/headline-numbers.json` or in those files; this file is written by `make_summary.py`.

## Model

A training or fine-tuning design names no statistical test. Its methods paragraph states a **projected training-set size**: one learning curve in every phase, 1 − performance = α_LC · n^(−β_LC), inverted at the target and adjusted:

n = (α_LC/(1 − target))^(1/β_LC) · τ · M_cap / f_aug, then a minimum count, × DEFF 1.2, × a patch factor when labels are on patches.

- **Where the curve is read.** Once per class or label for single- and multi-label outputs (each class needs its own examples to reach the per-class accuracy), and once for the whole set for ordinal, binned and whole-range outputs and for the prognostic model (one model is trained on all levels or ranges).
- **The target.** An accuracy for single- and multi-label outputs, a weighted kappa for an ordinal output, a concordance index for the prognostic model. For a continuous output the field is labeled "Target normalized performance": a performance measure on a 0-to-1 scale that the user defines. It is not a correlation target and not a limits-of-agreement target, and the constants were not fitted to a continuous output.
- **Prognostic model.** The training set is the larger of the curve term and the events floor, and of the Riley 2019 development criteria when they are selected; × DEFF. The events floor counts the events observed by the horizon after censoring: n_EPV = EPV_min · K / (π_T,train (1 − c̄)), with c̄ the censoring of the training strata weighted by their share of the expected events (0.10 at the defaults). Under enriched sampling every stratum is planned to observe the same number of events after censoring (n_g ∝ 1/(π_g (1 − c_g)); with one censoring fraction, n_g ∝ 1/π_g). The entered events-per-predictor minimum is read over the whole range of its field (1 to 1,000).
- **What the page shows.** A training phase has no Timing choice, and the Margin unit field is not shown. The learning-curve card is labeled "includes the learning-curve minimum (100 per class) and the design effect; before the per-class minimum and rounding up; not the final cohort". It holds the curve term with the learning-curve minimum and the design effect, summed over the classes and rounded up once, before the rounding per class, the parts floor and the patch factor: at the defaults it reads 1,555 beside a Total of 1,556 for whole-slide training, 486 beside 410 for the CNN phase (labels on patches, factor 0.8416), and 120 beside 120 for the foundation-model phase (the learning-curve minimum of 50 per class).

| Phase | α_LC, β_LC | Default Totals: single-label / multi-label / ordinal / binned / whole range / prognostic |
|---|---|---|
| Training, whole-slide | 6.85, 0.66 | 1,556 / 1,297 / 360 / 778 / 778 / 2,625 |
| Training, CNN (labels on patches) | 78.5, 1.17 | 410 / 342 / 303 / 206 / 600 / 2,625 |
| Fine-tuning, ImageNet (τ = 1) | 6.85, 0.66 | 1,556 / 1,297 / 180 / 778 / 778 / 2,625 |
| Fine-tuning, foundation model | 0.5, 0.5 | 120 / 100 / 180 / 120 / 120 / 2,625 |

At the defaults the curve sets the Total in 11 of 24 pathways, the learning-curve minimum in 9, and the events-per-parameter floor in the 4 prognostic ones.

## Criteria fixed in the protocol, and the results

| Measure | Criterion | Result | |
|---|---|---|---|
| Independent check: same whole-number Total and unrounded requirement within 1e-9 (relative) | every design | 416 of 416 designs | met |
| Training pathways whose status is not `ok` at the defaults | 0 of 24 | 0 of 24 | met |
| Pathways whose status, published Total (full precision) or card differs on the minified build | 0 of 24 | 0 of 24 | met |
| Training pathways that show a Timing choice (or are calculated with a timing other than Initial) or the Margin unit field | 0 of 24 | Timing 0, Margin unit 0 | met |
| Training methods paragraphs that do not call the result a projected training-set size | 0 of 24 | 0 of 24 | met |
| Continuous training pathways whose target is not labeled Target normalized performance | 0 of 8 | 0 of 8 | met |
| Planning interval shown by the page equals the direct call of the same engine | 4 of 4 phases | 4 of 4 | met |
| Contrast scenarios with a page error, or that land on another design although the requested option is enabled | 0 | 0 page errors, 0 scenarios | met |
| Prognostic training: the "Min total events" card does not show the events floor or does not name the term that sets the training set | 0 of 16 | 0 of 16 | met |
| Prognostic training: events and non-events cards do not add up to the Total card (or the Total's unit line states other numbers) | 0 of 16 | 0 of 16 | met |
| Prognostic training: the events card differs from the per-stratum table's observed events, a row is not the nearest whole event, or (enriched) two strata differ by more than one observed event | 0 of 16 | 0 of 16 | met |
| Prognostic training: after the marker is pressed, the events, non-events or EPV achieved interval is not the quantiles of its own quantity over the 500 draws or does not hold its value, or events + non-events differ from the training set in a draw | 0 of 16 | 0 of 16 | met |
| Events observed by a training set of the planned size (planning model): expected effective events below the floor | 0 of 124 | 0 of 124 | met |
| The same: simulated mean more than 3 Monte Carlo standard errors from the exact expectation | 0 of 124 | 0 of 124 | met |

## Independent check

An R implementation written from the documented formulas, with no code of SCOPE, matched SCOPE on **416 of 416 designs**: identical Totals, and unrounded requirements with a largest relative difference of 0. Both sides are exact arithmetic in double precision, so the differences are numerical, not Monte Carlo. All 416 designs returned the status `ok`.

| Block of the grid | Designs that agree |
|---|---:|
| A single-label grid | 160 of 160 |
| B multi-label, ordinal, binned | 96 of 96 |
| C continuous | 24 of 24 |
| C prognostic | 24 of 24 |
| D non-evaluable examples | 12 of 12 |
| E four bins or levels | 16 of 16 |
| E prognostic, Riley criteria binding | 12 of 12 |
| F prognostic, events per predictor 20 to 1,000 | 40 of 40 |
| G prognostic, censoring | 32 of 32 |

**Prognostic training over the entered range of the events-per-predictor minimum** (10 predictor parameters; the same Totals in all four phases, because the events floor sets the training set):

| Events per predictor parameter | 20 | 100 | 200 | 400 | 1,000 |
|---|---:|---:|---:|---:|---:|
| Enriched sampling (equal observed events per stratum): Total, patients | 2,625 | 13,122 | 26,244 | 52,488 | 131,218 |
| Natural sampling: Total, patients | 1,455 | 7,275 | 14,547 | 29,091 | 72,729 |

The independent implementation gives the same 40 Totals.

## Prognostic training: what the Results cards show

Sixteen designs (four phases × four designs, 10 predictor parameters), each read on a fresh page and again after the marker of the Total was pressed (500 draws, seed 42). The events floor sets the training set in 9 designs (the page defaults and the design with censoring entered per stratum in every phase, and the foundation-model design at a target concordance index of 0.90, where the floor term is the largest), the Riley 2019 development criteria with natural sampling and 1 event per parameter in 4, and the learning curve at a target concordance index of 0.90 with 1 event per parameter in the other 3.

| Phase | Design | Term that sets the training set | Total, patients | Events observed after censoring + non-events | Min total events card | Total, 95% planning interval | Events, interval | Non-events, interval | EPV achieved, interval |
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

The "Min total events" card shows the events-per-parameter floor (events per parameter × parameters, in effective events: observed events divided by the design effect) and, after the arrow, the events the training set is expected to observe by the horizon after censoring; its unit line names the term that sets the training set. The training events card counts those observed events, the total of the per-stratum table's observed-events column, and with the non-events card it adds up to the Total. With censoring entered per stratum (0.05, 0.10, 0.30) the enriched plan gives the three strata 1,685, 593, 327 patients, which are expected to observe 80, 80, 80 events: the same number in every stratum.

After the marker is pressed, the training events, non-events and EPV achieved cards print the 2.5% and 97.5% quantiles of their own quantity over the 500 draws. The study reproduced the draws by calling the page's own draw functions with its seed; in all 16 designs the reproduced quantiles of the Total equal those of the page's engine, the three card intervals equal the quantiles of their own quantity, and events plus non-events equal the training set in every draw. The non-events interval is therefore not the Total's interval less the events' interval (at the defaults 1,645 to 3,835 against 1,876 to 4,131 less 226 to 255).

The line below the non-events card reads "the training patients less the events observed by T after censoring; interval: its percentiles over the planning draws (the quick estimate, ~, is the Total's limits less the events)" in all 16 designs, before and after the marker is pressed: it names the rule of the interval the card shows once the simulation has run (the percentiles of the non-events over the draws) and, separately, the rule of the quick estimate shown before it.

## Events observed by a training set of the planned size (aim 5)

The page plans a prognostic training set so that its **expected** number of events observed by the horizon, divided by the design effect, reaches the floor EPV_min × K. The study drew 20,000 training sets of the planned size for each of the 124 prognostic training designs of this run and counted the events they observe, under the page's planning model (mechanism 1: a patient observes an event with probability π_g (1 − c_g)) and under a time-to-event model (mechanism 2: exponential event and censoring times, a fraction c_g of patients censored before the horizon without the event); exact values come from the convolution of the per-stratum binomial distributions.

- **The expectation meets the floor.** In all 124 designs the expected effective observed events at the planned size are at least the floor (mechanism 1), and the simulated means lie within 3 Monte Carlo standard errors of the exact expectation (0 outside). At the defaults the 2,625 patients are expected to observe 240.1 events, 200.06 effective events against a floor of 200 (simulated 200.19, MCSE 0.08).
- **A training set of the planned size reaches the floor about half of the time.** Where the events floor sets the training set (97 designs) the probability of reaching it is 0.502 to 0.594 under the planning model (exact); at the defaults 0.513 (simulated 0.519, MCSE 0.004), and the 2.5th percentile of the EPV achieved is 17.8 events per parameter against the entered 20. Under the time-to-event model, where the page's yield π_g (1 − c_g) understates the events observed whenever patients are censored, the probability is 0.664 to 1.000 in the designs with censoring (defaults 0.810; it rises with the number of events the floor asks for); in the 8 designs without censoring the two models coincide. Where the Riley criteria, the learning curve or the per-stratum events target set the training set, the floor is reached with probability 1.000 to three decimals (exact).
- **The size that reaches the floor with probability 0.90.** Under the planning model, 2,824 patients (1.076 times the planned 2,625) for the defaults, and 1,566 (1.076 times the planned 1,455) under natural sampling at 20 events per parameter.
- **Check of mechanism 2.** A patient-level simulation of event and censoring times at the defaults (2,000 training sets) gave 252.6 observed events (MCSE 0.3) against the closed form 252.2, and censored fractions of 0.100, 0.100, 0.101 against the entered 0.10, 0.10, 0.10.

The floor is a planning rule on the expected count, and the page states it so ("expected to show ... observed events"); the simulation measures what that means for one training set. The design effect is applied as the page applies it (a divisor of the observed events); the simulation does not model the clustering behind it.

## Sensitivity (single-label, two classes)

- **Exponent.** β_LC 20% lower or higher moves the whole-slide Total from 1,556 to 10,026 or 450 (+544% / -71%); the CNN Total from 410 to 1,968 or 202. α_LC 20% lower or higher moves the whole-slide Total to 1,110 or 2,050 (-29% / +32%).
- **Target.** Accuracy 0.90 to 0.99 takes whole-slide training from 544 to 17,814 (33-fold), the CNN phase from 226 to 1,616, and the foundation phase from 120 (the minimum sets the Total up to a target of 0.95) to 2,250.
- **Modifiers.** Without augmentation the whole-slide set is 6,220 (4.0 times the default); with labels on patches at a within-part correlation of 0.10 it is 170.
- **Planning interval.** The 95% planning interval SCOPE prints at the defaults (500 draws of the constants and modifiers) is 358 to 11,438 (whole-slide), 190 to 1,860 (CNN), 358 to 11,438 (ImageNet) and 116 to 406 (foundation model).

## Validation, verification, monitoring (Totals: validation / SaMD verification / IVD verification / periodic check / continuous window)

| Role of the AI | Design | Style on the page | Totals |
|---|---|---|---|
| acts alone | single-label Se/Sp | CAP-style, imperfect reference (the page default) | 350 / 176 / 176 / 788 / 350 |
| acts alone | single-label Se/Sp | FDA-style | 674 / 268 / 268 / 588 / 674 |
| acts alone | continuous, binned | CAP-style, imperfect reference (the page default) | 114 / 104 / 104 / 188 / 114 |
| acts alone | continuous, binned | FDA-style | 120 / 244 / 244 / 244 / 120 |
| acts alone | prognostic | CAP-style, gold reference | 5,007 / 1,554 / not offered / not offered / 5,007 |
| acts alone | prognostic | FDA-style | 7,688 / 1,554 / not offered / not offered / 7,688 |
| assists a reader | single-label Se/Sp | CAP-style, imperfect reference (the page default) | 550 / 446 / 446 / 550 / 550 |
| assists a reader | single-label Se/Sp | FDA-style | 704 / 446 / 446 / 704 / 704 |
| Hybrid workflow | single-label Se/Sp | CAP-style, imperfect reference (the page default) | 1,674 / 1,264 / 1,264 / 1,888 / 1,674 |
| Hybrid workflow | single-label Se/Sp | FDA-style | 2,178 / 1,264 / 1,264 / 2,178 / 2,178 |

50 scenarios, each on a fresh page; reader designs with six random readers and the exact power of the planned reader test (the page default). The imperfect-reference style is disabled for the prognostic design, for which the page uses the CAP-style with a gold reference; an IVD verification and a periodic check are not offered for it. What changes between the phases is listed for every row in `results/tables.md`.

SaMD and IVD verification give the same Total wherever both are offered: they differ only in minimum counts that do not bind at these defaults. In the testing route a binned verification (244) is larger than its validation (120) because it is a different claim (two one-sided tests of the mean difference). A verification of a reader design needs the same count under both styles (446 cases with the AI assisting a reader, 1,264 in the Hybrid workflow), because both then use power 0.80 and reference-error rates of 0. A periodic check of the Assistive design repeats the reader study with the readers' drift margin left at the planned advantage, so it needs the validation count; a Hybrid check also re-tests the AI-only part for a drop of 0.05.

## What the paper may state

- **Evidence.** "For the training and fine-tuning pathways an independent implementation written from the documented formulas reproduced SCOPE's Total in 416 of 416 designs. This verifies the arithmetic, not the model."
- **Limitation.** "Training counts are projections from an assumed learning curve whose default constants are illustrative, which has no performance ceiling (unlike the three-parameter curve of Figueroa et al.), and whose predicted performance was not compared with models trained on sets of the planned size. Fit the curve to a pilot and treat the result as a starting budget."
- **Limitation (events floor).** "The events floor of a prognostic training set is met in expectation: a training set of the planned size reaches it with probability 0.51 at the defaults (planning model); 2,824 patients in place of 2,625 reach it with probability 0.90."
- **Reproducing the arithmetic does not validate the learning curve.** Two implementations of the same formulas agree; neither was compared with a trained model. How much the count depends on the assumed constants is measured above: an exponent 20% lower or higher moves the whole-slide Total from 1,556 to 10,026 or 450, and a target accuracy of 0.99 in place of 0.90 multiplies it 33-fold (544 to 17,814).

## Properties of the training model to state plainly (each measured on this release)

1. **ImageNet fine-tuning equals whole-slide training at the defaults.** The two phases share the constants and the pretraining multiplier defaults to 1: 1,556 and 1,556 for the single-label design.
2. **All four prognostic phases give the same Total, 2,625 patients, because the events floor sets it.** The floor is 2,187 patients before the design effect; the learning-curve term is 138 (whole-slide), 122 (CNN), 138 (ImageNet) and 2 (foundation model) patients, and the card says that the events floor, not this term, sets the training set.
3. **Enriched prognostic training is larger than natural.** With the same observed events planned in every stratum (one censoring fraction) the event fraction of the training set is the harmonic mean of the strata's fractions: 2,625 patients against 1,455 under natural sampling at 20 events per predictor parameter.
4. **Per class against whole set.** At a target of 0.95 a whole-slide single-label design with four classes needs 3,112 parts (the curve is read for each class), and a binned design with four ranges needs 780 (the curve is read once).
5. **Minimum counts, not the curve, set 9 of the 24 default Totals**, including every output of the foundation-model phase except the prognostic one; there the planned count is a minimum with its design effect, not a point on a learning curve.

## Analyses added after the results were seen

None. Every analysis above is in the protocol (aim 5 and the card checks of the amendment of 2026-11-26 were written before the run).


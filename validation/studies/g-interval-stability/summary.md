# Validation study (g): stability and status accounting of the planning interval. Summary

Software under test: SCOPE 93.36 (`SCOPE_VERSION` "93.360", tag `v93.360`). Files measured: compressed build `index.html`, SHA-256 `21be6acb6befb14739bd5eabb42bf7043dfd3199db5275b3a8302b13e5f9dc74`; readable build `pathology-ai-sample-size-calculator.html`, SHA-256 `af45e6a915097546f9d5e6563dee278c0a62e1528b221b284e992824460b7278` (`results/builds.json`; the values of `freeze/manifest-v93.360.tsv`). Protocol: `protocol.md` (design fixed on 2026-11-22; amendments of 2026-11-25, 2026-11-26 (two) and 2026-11-27, each written before the runs it governs; registered (tag `prereg-93.36-r6`, `logs/preregistration-93.36-r6.md`) before this run, under the dated deviation of the protocol for the sixth build of 93.36 (#654), which repeated every stage of the protocol in full on the files measured, starting 2026-12-03T03:20:15Z; run record `results/run-record.json`, with the start and end times in UTC; the record of the run on the fifth build is kept as `results/run-record-final.json`). Every number below is read from the result files of this run by `scripts/make_summary.py`; Tables A to E are those of `results/table.md`.

## What was run

- **Designs:** 19, at least one per pathway family, among them the default Assistive design (Total 550), the default Hybrid design (Total 1,674), a prognostic training set (Total 2,625) and three plans on units inside a part (Totals 1,796, 5,038, 7,556).
- **Stage 1, every design:** the page's own 500-draw run (the marker beside the Total, Live CI off), then draws 1 to 500 of two sequences (seeds 42 and 20261122) with the engine's own functions, every draw kept with its state and the kernel's reason.
- **Stage 2, every design:** draws 501 to 5,000 of both sequences.
- **Reproducibility runs:** readable build (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset); Hybrid workflow; Assistive reader study; objects in a part, within-part correlation 0.10; objects in a part, within-part correlation 0.40; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5)); background worker at 500 draws (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset); Hybrid workflow; Assistive reader study; objects in a part, within-part correlation 0.10; objects in a part, within-part correlation 0.40; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5)); background worker at 5,000 draws (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset)).
- **Draws evaluated for the tables:** 190,000 (188,772 finite, 1,228 unattainable, 0 unresolved, 0 failed).

## Criterion 1. Reproducibility at a fixed seed

- **Page against the repeated loop.** In 19 of 19 designs the page's own 500-draw run published exactly the endpoints, the status and the four counts of draws 1 to 500 of the page's sequence.
- **Readable against compressed build.** 7 of 7 designs gave the same Total and the same 500 draws, value by value and state by state (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset); Hybrid workflow; Assistive reader study; objects in a part, within-part correlation 0.10; objects in a part, within-part correlation 0.40; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5)).
- **Background worker against the page, 500 draws.** In 7 of 7 designs the worker published exactly the endpoints, the status, the counts and the printed text of the page's own run (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset); Hybrid workflow; Assistive reader study; objects in a part, within-part correlation 0.10; objects in a part, within-part correlation 0.40; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5)). The automatic run finished inside the default time limit of 180 s in 7 of 7 designs (default page (Se/Sp, CAP-style, imperfect reference) after 9 s; continuous binned agreement (Ki-67 breast preset) after 44 s; Hybrid workflow after 158 s; Assistive reader study after 107 s; objects in a part, within-part correlation 0.10 after 54 s; objects in a part, within-part correlation 0.40 after 59 s; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5) after 67 s).
- **Background worker with the draws field at 5,000.** In 2 of 2 designs the worker published exactly the endpoints, the status and the counts of draws 1 to 5,000 of the page's sequence (default page (Se/Sp, CAP-style, imperfect reference); continuous binned agreement (Ki-67 breast preset)).
- **A sequence continued on a fresh page.** In all 19 designs of stage 2, both sequences repeated their first 20 draws exactly before they were continued (the script stops otherwise).

**Criterion 1: met in every check that was run.**

## Criterion 2. Movement between two sequences of draws

**Table A. Movement of the planning interval between two sequences of draws, and between 500 and 5,000 draws.** For 19 designs, the Total cohort and its 95% planning interval from two sequences of random draws at 500 draws (SCOPE's default) and at 5,000 draws. The first sequence starts from seed 42, the seed SCOPE uses, so the first interval column is what the page displays. The Total is shown as the page displays it; where the card shows the counts of its rows, each rounded up, added, the interval of the unrounded total is moved by that rounding overhead (1 to 2 cases in 10 of the 19 designs of this study), as the page prints it. Intervals are shown as the page shows them (lower endpoint rounded down, upper rounded up, both moved by the overhead); differences are computed on the unrounded endpoints, as |a − b| divided by their mean, and the larger of the lower- and upper-endpoint difference is shown. The Monte Carlo SE of a 500-draw endpoint is the SD of that endpoint over 20 disjoint blocks of 500 draws, as a percentage of the endpoint.

| Design (how it is reached in SCOPE) | Total | 500 draws, the page's sequence | 500 draws, second sequence | 5,000 draws, the page's sequence | 5,000 draws, second sequence | Largest difference between sequences, 500 draws | Largest difference between sequences, 5,000 draws | Largest difference, 500 against 5,000 draws | Monte Carlo SE at 500 draws, lower / upper endpoint |
|---|---:|---|---|---|---|---:|---:|---:|---:|
| Se/Sp, CAP-style, imperfect reference (default page) | 350 | 285 to 577 | 282 to 566 | 285 to 561 | 285 to 557 | 2.0% | 0.6% | 2.9% | 1.6% / 2.1% |
| Se/Sp, FDA-style | 674 | 603 to 934 | 600 to 928 | 600 to 927 | 599 to 931 | 0.7% | 0.4% | 0.8% | 1.0% / 1.6% |
| MCC, FDA-style | 340 | 199 to 966 | 206 to 1,055 | 199 to 955 | 197 to 950 | 8.9% | 1.3% | 10.5% | 3.2% / 7.4% |
| AUROC, CAP-style, gold reference | 150 | 133 to 183 | 133 to 185 | 134 to 184 | 133 to 184 | 1.1% | 0.3% | 1.0% | 0.4% / 1.7% |
| Multi-label Se/Sp (page defaults) | 572 | 421 to 969 | 412 to 914 | 419 to 882 | 419 to 885 | 5.8% | 0.3% | 9.4% | 1.8% / 3.6% |
| Ordinal weighted kappa (Gleason preset) | 185 | 178 to 220 | 177 to 199 | 177 to 201 | 177 to 200 | **10.1%** | 0.4% | 9.3% | 0.2% / 3.4% |
| Continuous binned agreement (Ki-67 breast preset) | 742 | 261 to unbounded | 275 to unbounded | 270 to unbounded | 270 to unbounded | 4.9% | 0.0% | 3.1% | 4.4% / unbounded |
| Continuous, Pearson correlation | 64 | 62 to 65 | 62 to 65 | 62 to 65 | 62 to 65 | 0.1% | 0.1% | 0.2% | 0.1% / 0.2% |
| Continuous, calibration and R² | 409 | 293 to 576 | 289 to 572 | 290 to 560 | 293 to 563 | 1.4% | 0.7% | 2.9% | 1.8% / 2.2% |
| Prognostic validation (prostate preset) | 28,384 | 8,756 to unbounded | 8,379 to unbounded | 8,683 to unbounded | 8,349 to unbounded | 4.4% | **3.9%** | 0.8% | 4.7% / unbounded |
| Assistive reader study, Se/Sp, six readers | 550 | 328 to 1,534 | 346 to 1,582 | 338 to 1,518 | 336 to 1,572 | 5.3% | **3.5%** | 3.0% | 3.4% / 9.2% |
| Hybrid workflow, Se/Sp (default Hybrid page) | 1,674 | 1,044 to unbounded | 980 to unbounded | 1,068 to unbounded | 1,058 to unbounded | 6.3% | 0.9% | 7.7% | 3.4% / unbounded |
| Fine-tuning of a pathology foundation model | 120 | 116 to 406 | 114 to 328 | 114 to 366 | 114 to 372 | **21.3%** | 1.6% | 12.6% | 0.7% / 7.7% |
| Prognostic training set (page defaults, training on whole-slide images) | 2,625 | 1,876 to 4,131 | 1,769 to 3,986 | 1,819 to 4,003 | 1,806 to 3,931 | 5.9% | 1.8% | 3.1% | 2.4% / 2.2% |
| Periodic check, ordinal (ER preset) | 120 | 98 to 182 | 98 to 176 | 98 to 178 | 98 to 178 | 3.3% | 0.1% | 2.4% | 0.2% / 2.3% |
| Periodic check, Se/Sp (prostate detection preset) | 408 | 364 to 587 | 357 to 583 | 360 to 571 | 357 to 580 | 1.9% | 1.5% | 2.7% | 1.4% / 1.9% |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 1,796 | 1,608 to 2,487 | 1,599 to 2,471 | 1,601 to 2,469 | 1,596 to 2,479 | 0.7% | 0.4% | 0.8% | 1.0% / 1.6% |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 5,038 | 4,513 to 6,978 | 4,487 to 6,931 | 4,492 to 6,925 | 4,478 to 6,955 | 0.7% | 0.4% | 0.8% | 1.0% / 1.6% |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 7,556 | 6,342 to 10,904 | 6,427 to 10,615 | 6,449 to 10,807 | 6,413 to 10,672 | 2.7% | 1.3% | 1.7% | 1.0% / 1.8% |

*Footnote.* Bold: outside the threshold fixed in advance (10% between sequences at 500 draws; 3% at 5,000). "Unbounded": more than 2.5% of the draws describe a design that cannot reach its target at any size, so the 97.5% point is infinite; two unbounded endpoints count as agreeing. Second sequence: seed 20261122. Each sequence's 500-draw interval is its first 500 draws. Se, sensitivity; Sp, specificity; MCC, Matthews correlation coefficient; AUROC, area under the receiver operating characteristic curve; SE, standard error; SD, standard deviation. Sources: `results/interval-stability.csv`, `results/endpoint-stability.csv`, `results/block-endpoints.csv`.

- **500 draws (the default), 19 designs, 38 endpoints.** 36 of 38 endpoints agreed between the two sequences within 10%. Over the endpoints that are finite in both sequences (35), the difference had a median of 1.7% and a maximum of 21.3%; lower endpoints: median 1.4%, maximum 6.3%; upper endpoints: median 2.3%, maximum 21.3%.
- **5,000 draws, 19 designs, 38 endpoints.** 36 of 38 endpoints agreed within 3%. Over the finite endpoints (35): median 0.4%, maximum 3.9%; lower endpoints: median 0.3%, maximum 3.9%; upper endpoints: median 0.5%, maximum 3.5%. For the same 19 designs at 500 draws the median was 1.7% and the maximum 21.3%.
- **Monte Carlo standard error of an endpoint** (designs with 5,000 draws). At 500 draws, the standard deviation of the endpoint over 20 disjoint blocks, relative to the pooled endpoint: median 1.8%, maximum 9.2% (lower endpoints: median 1.4%, maximum 4.7%; finite upper endpoints: median 2.2%, maximum 9.2%). At 5,000 draws, the order-statistic estimate: median 0.6%, maximum 2.9%.
- **Outside a threshold: 4 endpoints.**
  - ordinal weighted kappa (Gleason preset), upper endpoint: 10.1% between sequences at 500 draws (threshold 10%). Cause: a long upper tail of the Total over the planning inputs.
  - prognostic validation (prostate preset), lower endpoint: 3.9% at 5,000 draws (threshold 3%). Cause: a long, thinly populated lower tail: the interval is very wide (its upper endpoint is unbounded, with 349 of 10,000 pooled draws unattainable).
  - Assistive reader study, upper endpoint: 3.5% at 5,000 draws (threshold 3%). Cause: a long upper tail of the Total over the planning inputs (15 of 10,000 pooled draws are unattainable).
  - fine-tuning of a foundation model, upper endpoint: 21.3% between sequences at 500 draws (threshold 10%). Cause: a long upper tail of the Total over the planning inputs.
- **Unbounded upper endpoints** (pooled draws): continuous binned agreement (Ki-67 breast preset), 579 of 10,000 draws unattainable, upper endpoint unbounded in 20 of 20 blocks of 500; prognostic validation (prostate preset), 349 of 10,000 draws unattainable, upper endpoint unbounded in 19 of 20 blocks of 500; Hybrid workflow, 285 of 10,000 draws unattainable, upper endpoint unbounded in 12 of 20 blocks of 500. Where the share of unattainable draws is close to 2.5%, a 500-draw interval can be bounded in one sequence and unbounded in another.

**Criterion 2: 36 of 38 endpoints at 500 draws inside 10%; 36 of 38 endpoints at 5,000 draws inside 3%.**

## Criterion 3. Status accounting

**Table B. Every draw is accounted for.** Draws by state, written finite / unattainable / unresolved / failed. Finite: the draw has a finite Total. Unattainable: no count reaches the target for that draw, and the draw is kept as an infinitely large Total. Unresolved: the search for the count stopped at its budget. Failed: the draw could not be evaluated. "Printed beside the Total" is the text of the page after its own 500-draw run. The share of unattainable draws is given with its 95% Wilson interval. "Draws below the Total" is the share of pooled draws whose Total is smaller than the unrounded Total of the plan (a description, not a criterion: the interval of the draws need not contain the Total).

| Design | Planning inputs drawn | The page's own 500 draws | Printed beside the Total | Second sequence, 500 draws | Pooled draws | Pooled draws by state | Share unattainable (95% interval) | Draws below the Total | All accounting checks hold |
|---|---:|---|---|---|---:|---|---:|---:|---|
| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 500 / 0 / 0 / 0 | 285 – 577 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 28% | yes |
| Se/Sp, FDA-style | 3 | 500 / 0 / 0 / 0 | 603 – 934 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 22% | yes |
| MCC, FDA-style | 3 | 500 / 0 / 0 / 0 | 199 – 966 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 47% | yes |
| AUROC, CAP-style, gold reference | 2 | 500 / 0 / 0 / 0 | 133 – 183 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 50% | yes |
| Multi-label Se/Sp (page defaults) | 5 | 500 / 0 / 0 / 0 | 421 – 969 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 44% | yes |
| Ordinal weighted kappa (Gleason preset) | 2 | 500 / 0 / 0 / 0 | 178 – 220 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 52% | yes |
| Continuous binned agreement (Ki-67 breast preset) | 3 | 465 / 35 / 0 / 0 | 261 – unbounded (35/500 draws unattainable) | 470 / 30 / 0 / 0 | 10,000 | 9,421 / 579 / 0 / 0 | 5.8% (5.3% to 6.3%) | 47% | yes |
| Continuous, Pearson correlation | 2 | 500 / 0 / 0 / 0 | 62 – 65 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 54% | yes |
| Continuous, calibration and R² | 3 | 500 / 0 / 0 / 0 | 293 – 576 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 50% | yes |
| Prognostic validation (prostate preset) | 7 | 482 / 18 / 0 / 0 | 8,756 – unbounded (18/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,651 / 349 / 0 / 0 | 3.5% (3.1% to 3.9%) | 49% | yes |
| Assistive reader study, Se/Sp, six readers | 9 | 498 / 2 / 0 / 0 | 328 – 1,534 | 499 / 1 / 0 / 0 | 10,000 | 9,985 / 15 / 0 / 0 | 0.1% (0.1% to 0.2%) | 36% | yes |
| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 485 / 15 / 0 / 0 | 1,044 – unbounded (15/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,715 / 285 / 0 / 0 | 2.9% (2.5% to 3.2%) | 33% | yes |
| Fine-tuning of a pathology foundation model | 4 | 500 / 0 / 0 / 0 | 116 – 406 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 22% | yes |
| Prognostic training set (page defaults, training on whole-slide images) | 6 | 500 / 0 / 0 / 0 | 1,876 – 4,131 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 46% | yes |
| Periodic check, ordinal (ER preset) | 2 | 500 / 0 / 0 / 0 | 98 – 182 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 50% | yes |
| Periodic check, Se/Sp (prostate detection preset) | 3 | 500 / 0 / 0 / 0 | 364 – 587 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 21% | yes |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 3 | 500 / 0 / 0 / 0 | 1,608 – 2,487 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 22% | yes |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 3 | 500 / 0 / 0 / 0 | 4,513 – 6,978 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 22% | yes |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 4 | 500 / 0 / 0 / 0 | 6,342 – 10,904 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 27% | yes |

- **All checks.** In 19 of 19 designs every accounting check held: the four counts add up to the draws requested in the page's run and in both sequences; the status is `ok` exactly when no draw is unresolved or failed; the page's counts equal those of the repeated loop; every draw that is not finite carries a kernel status or reason code of its state; the text beside the Total, the sticky bar and the methods paragraph give the printed limits (rounded outward and moved by the card's rounding overhead), with the counts when the interval is unbounded or conditional on the resolved draws; a finite interval with unattainable draws states their number in both marker tooltips and in the methods paragraph; no draw failed; every interval printed beside another count equals its rule recomputed from the draws, and every record of the published result agrees (below).
- **Unattainable draws** occurred in 4 designs: continuous binned agreement (Ki-67 breast preset) 579 of 10,000 (5.8%; 95% interval 5.3% to 6.3%); prognostic validation (prostate preset) 349 of 10,000 (3.5%; 95% interval 3.1% to 3.9%); Assistive reader study 15 of 10,000 (0.1%; 95% interval 0.1% to 0.2%); Hybrid workflow 285 of 10,000 (2.9%; 95% interval 2.5% to 3.2%). In the other 15 designs every draw was finite.
- **Unresolved draws:** none in any design.
- **Failed draws:** none in any design.
- **The printed limits and the card.** In 10 designs the Total card shows the counts of its rows, each rounded up, added, and the page moves both printed limits by that rounding overhead, so that the interval is on the scale of the number on the card: FDA-style MCC, card 340, unrounded Total 338.11, overhead 1; CAP-style AUROC, card 150, unrounded Total 148.21, overhead 1; multi-label Se/Sp, card 572, unrounded Total 570.21, overhead 1; ordinal weighted kappa (Gleason preset), card 185, unrounded Total 183.33, overhead 1; continuous binned agreement (Ki-67 breast preset), card 742, unrounded Total 739.44, overhead 2; prognostic validation (prostate preset), card 28,384, unrounded Total 28,381.10, overhead 2; periodic ordinal check (ER preset), card 120, unrounded Total 118.89, overhead 1; periodic Se/Sp check (prostate detection preset), card 408, unrounded Total 406.67, overhead 1; objects in a part, within-part correlation 0.10, card 1,796, unrounded Total 1,794.74, overhead 1; objects in a part, within-part correlation 0.40, card 5,038, unrounded Total 5,036.84, overhead 1. In the other 9 designs the card shows the unrounded Total rounded up and the printed limits are the endpoints of the draws rounded outward. In every design the Results tile, the sticky bar and the methods paragraph printed these limits.
- **A finite interval with unattainable draws** (Assistive reader study, 2 of 500 draws of the page's run): the text beside the Total reads "328 – 1,534"; the tooltip of its marker reads "Simulated empirical CI; 2 of 500 draws required an unattainable design (fewer than 2.5%, so the upper limit is finite)"; the tooltip of the sticky bar's marker reads "Simulated empirical CI: the total-cohort Monte-Carlo (simulated empirical) interval; 2 of 500 draws required an unattainable design (fewer than 2.5%, so the upper limit is finite). Shown in full in the Results section; click to scroll there."; the methods clause reads "the 95% uncertainty interval around the required cohort is 328 – 1,534 (input-perturbation Monte Carlo, K = 500 draws, seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF); 2 of the 500 draws required an unattainable design and are counted as unbounded, fewer than the 2.5% that would leave the upper limit unbounded.". Check held.
- **Reasons of the draws that are not finite** (both sequences; `results/status-reasons.csv`):

| Design | State | Kernel status | Reason code | Draws | Example of the kernel's message |
|---|---|---|---|---:|---|
| continuous binned agreement (Ki-67 breast preset) | unattainable | invalid | `contseg-delta-le-bias+divergence-flag` | 263 | contseg-delta-le-bias |
| continuous binned agreement (Ki-67 breast preset) | unattainable | unattainable | `contseg-delta-le-bias+divergence-flag` | 244 | contseg-delta-le-bias |
| continuous binned agreement (Ki-67 breast preset) | unattainable | invalid | `contseg-delta-le-bias` | 72 | Invalid configuration: clinical tolerance Δ doesn't exceed the precision margin |
| prognostic validation (prostate preset) | unattainable | unattainable | `tdauc-target-le-floor+divergence-flag` | 349 | tdauc-target-le-floor |
| Assistive reader study | unattainable | unattainable | `mrmc-unattainable` | 15 | no case count reaches the target power: every admissible count up to 1,000,000 falls short (best power found 77.5%, a sampled maximum; target 80%) and the Hillis degrees-of-freedom bound excludes every larger count; add readers or widen the margin |
| Hybrid workflow | unattainable | unattainable | `assistive-arm-unattainable` | 285 | The assistive reader arm for claim 1 cannot be powered: no case count reaches the target power: every admissible count up to 1,000,000 falls short (best power found 64.9%, a sampled maximum; target 80%) and the Hillis degrees-of-freedom bound excludes every la |

- **What the printed interval summarizes** (the page's own 500-draw run):
  - All draws (every draw has a finite Total): 15 designs (default page (Se/Sp, CAP-style, imperfect reference), printed "285 – 577"; FDA-style Se/Sp, printed "603 – 934"; FDA-style MCC, printed "199 – 966"; CAP-style AUROC, printed "133 – 183"; multi-label Se/Sp, printed "421 – 969"; ordinal weighted kappa (Gleason preset), printed "178 – 220"; Pearson correlation, printed "62 – 65"; calibration and R², printed "293 – 576"; fine-tuning of a foundation model, printed "116 – 406"; prognostic training set, printed "1,876 – 4,131"; periodic ordinal check (ER preset), printed "98 – 182"; periodic Se/Sp check (prostate detection preset), printed "364 – 587"; objects in a part, within-part correlation 0.10, printed "1,608 – 2,487"; objects in a part, within-part correlation 0.40, printed "4,513 – 6,978"; objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5), printed "6,342 – 10,904").
  - All draws, unattainable draws as infinitely large Totals; more than 2.5% are unattainable, so the upper endpoint is unbounded: 3 designs (continuous binned agreement (Ki-67 breast preset), printed "261 – unbounded (35/500 draws unattainable)"; prognostic validation (prostate preset), printed "8,756 – unbounded (18/500 draws unattainable)"; Hybrid workflow, printed "1,044 – unbounded (15/500 draws unattainable)").
  - All draws, unattainable draws as infinitely large Totals; fewer than 2.5% are unattainable, so both endpoints are finite: 1 design (Assistive reader study, printed "328 – 1,534").
- **The methods paragraph** says of every design: "The 95% uncertainty interval uses every attempted Monte-Carlo draw: a draw whose perturbed inputs make the design unattainable is kept as an unbounded cohort, a draw whose search stopped at its budget is counted separately as unresolved (not proven unattainable, not a failure), any unresolved or failed draw makes the unconditional interval unavailable (the simulation is reported as incomplete and the interval shown is conditional on the draws that resolved, with the excluded counts stated; no draw is dropped or replaced by a fresh random draw), and any feasible-only interval is labeled as conditional."
  - Its clause for the continuous binned agreement (Ki-67 breast preset): "the 95% uncertainty interval has lower limit 261 and an unbounded upper limit because 35 of 500 draws of the stated input distribution require an unattainable design; conditional on a feasible design (465/500 draws) the interval is 249 – 9,093 (seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF)."
  - Its clause for the prognostic validation (prostate preset): "the 95% uncertainty interval has lower limit 8,756 and an unbounded upper limit because 18 of 500 draws of the stated input distribution require an unattainable design; conditional on a feasible design (482/500 draws) the interval is 8,756 – 2,097,855 (seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF)."

### The intervals beside the other counts

**Table E. The intervals beside the other counts.** After the page's own 500-draw run, every interval printed beside a count other than the Total (the Results cards, their copies in the sticky bar and the rows of the per-stratum table) was recomputed from draws 1 to 500 of the page's sequence by the rule the page applies to that card: (a) a card computed from the number on the Total card takes its share of that number times the printed limits of the Total; (b) any other card scaled from the Total takes its share of the rounded-up Total times the limits of the Total's draws; (c) a card whose own quantity each draw records takes the 2.5% and 97.5% points of that quantity over the draws. "Records" are the limits the page keeps for the card's quantity in the result it publishes (`confidenceIntervals.sampleSize`). Intervals of quantities that are not counts (a power, a half-width, a margin, a reader-averaging factor) are not part of the check.

| Design | Count intervals printed | Equal to their rule | Records of the published result | Records equal to the rule | Cards with their own percentiles (rule c) | Intervals that are not counts (not checked) | Cards that differ |
|---|---:|---:|---:|---:|---:|---:|---|
| Se/Sp, CAP-style, imperfect reference (default page) | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Se/Sp, FDA-style | 6 | 6 | 3 | 3 | 0 | 2 | none |
| MCC, FDA-style | 6 | 6 | 3 | 3 | 0 | 2 | none |
| AUROC, CAP-style, gold reference | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Multi-label Se/Sp (page defaults) | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Ordinal weighted kappa (Gleason preset) | 6 | 6 | 3 | 3 | 0 | 2 | none |
| Continuous binned agreement (Ki-67 breast preset) | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Continuous, Pearson correlation | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Continuous, calibration and R² | 6 | 6 | 3 | 3 | 0 | 0 | none |
| Prognostic validation (prostate preset) | 15 | 15 | 7 | 7 | 6 | 1 | none |
| Assistive reader study, Se/Sp, six readers | 6 | 6 | 3 | 3 | 0 | 4 | none |
| Hybrid workflow, Se/Sp (default Hybrid page) | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Fine-tuning of a pathology foundation model | 7 | 7 | 4 | 4 | 1 | 0 | none |
| Prognostic training set (page defaults, training on whole-slide images) | 13 | 13 | 7 | 7 | 9 | 0 | none |
| Periodic check, ordinal (ER preset) | 6 | 6 | 3 | 3 | 0 | 2 | none |
| Periodic check, Se/Sp (prostate detection preset) | 6 | 6 | 3 | 3 | 0 | 1 | none |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 6 | 6 | 3 | 3 | 0 | 2 | none |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 6 | 6 | 3 | 3 | 0 | 2 | none |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 6 | 6 | 3 | 3 | 0 | 2 | none |

- **Printed intervals.** 131 intervals printed beside a count other than the Total in 19 designs were recomputed from draws 1 to 500 of the page's sequence: 81 by rule (a), 34 by rule (b) and 16 by rule (c), the percentiles of the card's own quantity. 131 of 131 equal the rule's value to the last printed digit.
- **Records of the published result.** Of these cards, 66 have a record of their quantity in the result the page publishes (`confidenceIntervals.sampleSize`); 66 of 66 records hold the rule's limits.
- **Rows of the per-stratum table beside an unbounded Total.** In prognostic validation (prostate preset) the 5 rows print their share of the number on the Total card times its printed lower limit, rounded down, and "unbounded" (for example "4,398 – unbounded" for 14,260 patients); 5 of 5 equal rule (a).
- **Intervals that are not counts** (recorded, not part of the check): achievable power (13 designs); achievable margin (5 designs); half-width W (3 designs); expected interval of the weighted kappa (2 designs); reader-averaging factor (1 design); reader effect on sensitivity (1 design); reader effect on specificity (1 design).

**Criterion 3: met in 19 of 19 designs.**

## Criterion 4. Plans on units inside a part

**Table C. Plans on units inside a part: the design effect of every draw.** The entered part-level design effect times the unit effect of the plan gives the combined effect that sizes the displayed Total. For each draw SCOPE draws the part-level effect, recomputes the unit effect from the drawn inputs and multiplies; the ranges are over the draws of the first and of the second sequence.

| Design | Total | Entered: part-level × unit = combined | Drawn part-level effect | Recomputed unit effect | Combined effect of the draws | Largest relative error of the product | 500-draw interval of the page | Criterion met |
|---|---:|---|---|---|---|---:|---|---|
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 1,796 | 1 × 2.66 = 2.66 | 1.00 to 1.00; 1.00 to 1.00 | 2.66 to 2.66; 2.66 to 2.66 | 2.66 to 2.66; 2.66 to 2.66 | 0.0e+0 | 1,608 to 2,487 | yes |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 5,038 | 1 × 7.47 = 7.47 | 1.00 to 1.00; 1.00 to 1.00 | 7.47 to 7.47; 7.47 to 7.47 | 7.47 to 7.47; 7.47 to 7.47 | 0.0e+0 | 4,513 to 6,978 | yes |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 7,556 | 1.5 × 7.47 = 11.21 | 1.22 to 2.06; 1.24 to 2.00 | 7.47 to 7.47; 7.47 to 7.47 | 9.09 to 15.40; 9.24 to 14.99 | 0.0e+0 | 6,342 to 10,904 | yes |

- In 6 of 6 runs (design × sequence; 30,000 draws in all) the combined design effect of every draw equaled the drawn part-level effect times the unit effect recomputed for that draw (largest relative difference 0.0e+00), and every drawn part-level effect lay between 1 and 5.
- Objects in a part, within-part correlation 0.10: entered part-level effect 1.00, unit effect 2.66, combined 2.66; Total 1,796; the page prints 1,608 to 2,487. Over the 10,000 draws, the part-level effect was 1.00 in every draw, the recomputed unit effect was 2.66 in every draw, and the combined effect was 2.66 in every draw (medians of the two sequences 2.66 and 2.66). 22% of the pooled draws had a Total below the unrounded Total of the plan.
- Objects in a part, within-part correlation 0.40: entered part-level effect 1.00, unit effect 7.47, combined 7.47; Total 5,038; the page prints 4,513 to 6,978. Over the 10,000 draws, the part-level effect was 1.00 in every draw, the recomputed unit effect was 7.47 in every draw, and the combined effect was 7.47 in every draw (medians of the two sequences 7.47 and 7.47). 22% of the pooled draws had a Total below the unrounded Total of the plan.
- Objects in a part, within-part correlation 0.40, two parts per patient (part-level design effect 1.5): entered part-level effect 1.50, unit effect 7.47, combined 11.21; Total 7,556; the page prints 6,342 to 10,904. Over the 10,000 draws, the part-level effect ranged from 1.22 to 2.06, the recomputed unit effect was 7.47 in every draw, and the combined effect ranged from 9.09 to 15.40 (medians of the two sequences 11.16 and 11.11). 27% of the pooled draws had a Total below the unrounded Total of the plan.
- The same claim on parts is the FDA-style Se/Sp design of this study (Total 674). Where the part-level effect is 1 and the unit effect is the same in every draw, the 500-draw endpoints of the unit plan divided by those of the plan on parts (lower and upper) are objects in a part, within-part correlation 0.10: 2.6632 and 2.6632 for a unit effect of 2.66; objects in a part, within-part correlation 0.40: 7.4742 and 7.4742 for a unit effect of 7.47. The interval of a unit plan is therefore on the scale of its Total.

**Criterion 4: met in 6 of 6 runs.**

## Described, not a criterion: where the Total lies among its draws

The Total is the design at the entered inputs; the interval is the central 95% of the Totals of the draws. Over the 19 designs, the share of pooled draws with a Total below the unrounded Total of the plan ranged from 21% to 54% (median 44%). The Total lay inside the page's 500-draw interval in every design.

## Run time

**Table D. Run time on the machine of this run.** The page's own run was timed with Live CI off, from pressing the marker beside the Total to the published interval, one page at a time; where the design reads power it also evaluates the power of the planned cohort on every draw. The second time column is the Total's draws alone. The machine was shared with other work during the run, so these times are upper bounds for this computer, not a benchmark.

| Design | Planning inputs drawn | The page's own 500-draw run (s) | 5,000 draws of the Total alone (s) | Basis |
|---|---:|---:|---:|---|
| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 7 | 19 | measured over 5,000 draws |
| Se/Sp, FDA-style | 3 | 7 | 22 | measured over 5,000 draws |
| MCC, FDA-style | 3 | 114 | 72 | measured over 5,000 draws |
| AUROC, CAP-style, gold reference | 2 | 7 | 23 | measured over 5,000 draws |
| Multi-label Se/Sp (page defaults) | 5 | 6 | 23 | measured over 5,000 draws |
| Ordinal weighted kappa (Gleason preset) | 2 | 20 | 21 | measured over 5,000 draws |
| Continuous binned agreement (Ki-67 breast preset) | 3 | 27 | 63 | measured over 5,000 draws |
| Continuous, Pearson correlation | 2 | 15 | 16 | measured over 5,000 draws |
| Continuous, calibration and R² | 3 | 5 | 28 | measured over 5,000 draws |
| Prognostic validation (prostate preset) | 7 | 71 | 61 | measured over 5,000 draws |
| Assistive reader study, Se/Sp, six readers | 9 | 87 | 67 | measured over 5,000 draws |
| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 128 | 72 | measured over 5,000 draws |
| Fine-tuning of a pathology foundation model | 4 | 6 | 17 | measured over 5,000 draws |
| Prognostic training set (page defaults, training on whole-slide images) | 6 | 12 | 34 | measured over 5,000 draws |
| Periodic check, ordinal (ER preset) | 2 | 40 | 25 | measured over 5,000 draws |
| Periodic check, Se/Sp (prostate detection preset) | 3 | 13 | 29 | measured over 5,000 draws |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 3 | 58 | 45 | measured over 5,000 draws |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 3 | 53 | 35 | measured over 5,000 draws |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 4 | 48 | 36 | measured over 5,000 draws |

The page's own 500-draw run took a median of 20 s (maximum 128 s) on the shared machine.

## Limitations

- **What the study measures.** The study measures the Monte Carlo error of the printed interval and the bookkeeping of its draws. It does not judge whether the planning distributions of section 03 describe a user's real uncertainty about the inputs.
- **One seed on the page.** SCOPE always starts from seed 42, which makes a reopened plan show the same interval, but a user cannot see on the page how far the interval would move with other random numbers. The second sequence of this study was produced by calling the engine's functions from a script. On the page, the only control of Monte Carlo error is the number of draws.
- **Two sequences.** The difference between two sequences is a single realization of the Monte Carlo error of each endpoint. The standard deviation over 20 disjoint blocks, available for the designs with 5,000 draws, is the steadier measure.
- **Upper endpoints beside an unbounded tail.** When the share of unattainable draws is near 2.5%, the same design can print a finite upper endpoint in one 500-draw run and "unbounded" in another. More draws settle which it is; they do not make the tail lighter.
- **Where the number of unattainable draws is stated.** When fewer than 2.5% of the draws are unattainable, the interval has two finite endpoints: the text beside the Total gives only the limits, and the number of unattainable draws is in the tooltips of the two markers and in the methods paragraph (in this run: Assistive reader study, 2 of 500 draws).
- **Thresholds.** The 10% and 3% thresholds are descriptive: they were fixed in advance to have something to report against, not derived from a requirement on the plan.
- **Run times.** The run shared its computer with other heavy work, so the times of Table D overstate the time on an idle computer by a factor that this study did not measure.

## Deviations from the protocol

- Stage 2 was run for every design.
- **Order of the runs** (`scripts/run_all.sh`): the pilot, stage 1, the readable-build and worker runs at 500 draws, stage 2, the worker runs at 5,000 draws, then the exploratory check. One page ran at a time. The order enters no result.
- **Added after the results had been seen (exploratory):** the comparison of the conditional interval in the tooltip and in the methods paragraph (below).

## Exploratory check: the unresolved branch

A run may contain no unresolved draw, so the runs above need not show what SCOPE does with one. The check stated in the protocol starts no Monte Carlo run (`scripts/unresolved_branch_check.js`, `results/unresolved-branch-check.json`). This run contained no unresolved draw (criterion 3 above).

- **Where the inputs of the check come from.** The planning inputs written out in the script are those of draw 4,598 of the second sequence (seed 20261122) of the default Hybrid design: regenerated with the page's own `_v9307_perturb`, they are identical to the listed inputs.
- **One kernel evaluation of the default Hybrid design** (Total 1,674) at those inputs: the kernel returned status `unattainable` and the reason code `assistive-arm-unattainable` ("The assistive reader arm for claim 1 cannot be powered: no case count reaches the target power: every admissible count up to 3,999,997 falls short (best power found 79.99%, a sampled maximum; target 80%) and the Hillis degrees-of-freedom bound excludes every larger count; add readers or widen the margin. Add readers, widen the margin, or route that claim entirely to the autonomous arm (Q = 0)"), and the draw was counted as **unattainable**; the same draw of stage 2 of this run was unattainable, so the check and the run agree.
- **The classifier on each reason code.** A result with the reason code `assistive-arm-search-limit`, `mrmc-search-limit`, `mrmc-floor-search-limit`, `sesp-search-limit`, `ba-search-limit`, `wk-search-limit` was counted as unresolved in 6 of 6 cases; with `assistive-arm-unattainable` as unattainable; without a declared reason as failed.
- **500 draws of which one is unresolved** (499 finite Totals): status `incomplete`; counts 499 finite, 0 unattainable, 1 unresolved, 0 failed; no unconditional interval; printed text "95% UI: 1,013 – 1,487 (conditional on the 499 of 500 draws that resolved; 1 stopped at the search budget (unresolved))"; title of the marker "Simulation incomplete: 499 of 500 draws resolved (1 stopped at the search budget); the interval shown is conditional on the resolved draws."
- **500 draws of which 2 are unattainable and one is unresolved** (497 finite Totals): status `incomplete`; counts 497 finite, 2 unattainable, 1 unresolved, 0 failed; printed text "95% UI: 1,013 – 1,487 (conditional on the 499 of 500 draws that resolved; 2 of the resolved draws required an unattainable design and are counted as unbounded (fewer than 2.5%, so the upper limit is finite); 1 stopped at the search budget (unresolved))"; title of the marker "Simulation incomplete: 499 of 500 draws resolved (1 stopped at the search budget); 2 of the resolved draws required an unattainable design and are counted as unbounded; the interval shown is conditional on the resolved draws."
- All 10 checks of the script held: yes.

## Exploratory observation: the conditional interval in the tooltip and in the methods paragraph

For an unbounded interval the page also gives the interval of the finite draws alone, in the tooltip of the Results tile and in the methods paragraph. In 3 of 3 designs with an unbounded interval the two texts give the same draws and the same limits:

| Design | Tooltip of the Results tile | Clause of the methods paragraph |
|---|---|---|
| continuous binned agreement (Ki-67 breast preset) | Conditional on a feasible design (465/500 draws): 249 – 9,093; seed 42 | the 95% uncertainty interval has lower limit 261 and an unbounded upper limit because 35 of 500 draws of the stated input distribution require an unattainable design; conditional on a feasible design (465/500 draws) the interval is 249 – 9,093 (seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF). |
| prognostic validation (prostate preset) | Conditional on a feasible design (482/500 draws): 8,756 – 2,097,855; seed 42 | the 95% uncertainty interval has lower limit 8,756 and an unbounded upper limit because 18 of 500 draws of the stated input distribution require an unattainable design; conditional on a feasible design (482/500 draws) the interval is 8,756 – 2,097,855 (seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF). |
| Hybrid workflow | Conditional on a feasible design (485/500 draws): 1,044 – 9,086; seed 42 | the 95% uncertainty interval has lower limit 1,044 and an unbounded upper limit because 15 of 500 draws of the stated input distribution require an unattainable design; conditional on a feasible design (485/500 draws) the interval is 1,044 – 9,086 (seed 42, 2.5th and 97.5th percentiles by inverse empirical CDF). |

## Files

`results/builds.json` (files measured), `results/pilot-timing.json`, `results/draws/<id>.json` (every draw), `results/interval-stability.csv`, `results/endpoint-stability.csv`, `results/block-endpoints.csv`, `results/status-accounting.csv`, `results/status-reasons.csv`, `results/unit-plan-draws.csv`, `results/derived-cards.csv` (the intervals beside the other counts), `results/parity.json`, `results/unresolved-branch-check.json`, `results/summary.csv`, `results/table.md`, `results/headline.json`, `results/run-log.txt` (the log of the run). Scripts: `scripts/run_all.sh` (the order of the run), `scripts/run_reread.sh` (the page reads of the second amendment of 2026-11-26 and of the amendment of 2026-11-27; not used by a run of every stage, such as this one), `scripts/interval_stability.js`, `scripts/unresolved_branch_check.js`, `scripts/analyze.js`, `scripts/make_summary.py`, `scripts/make_sup_table.py`.

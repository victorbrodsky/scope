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

**Table C. Plans on units inside a part: the design effect of every draw.** The entered part-level design effect times the unit effect of the plan gives the combined effect that sizes the displayed Total. For each draw SCOPE draws the part-level effect, recomputes the unit effect from the drawn inputs and multiplies; the ranges are over the draws of the first and of the second sequence.

| Design | Total | Entered: part-level × unit = combined | Drawn part-level effect | Recomputed unit effect | Combined effect of the draws | Largest relative error of the product | 500-draw interval of the page | Criterion met |
|---|---:|---|---|---|---|---:|---|---|
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 1,796 | 1 × 2.66 = 2.66 | 1.00 to 1.00; 1.00 to 1.00 | 2.66 to 2.66; 2.66 to 2.66 | 2.66 to 2.66; 2.66 to 2.66 | 0.0e+0 | 1,608 to 2,487 | yes |
| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 5,038 | 1 × 7.47 = 7.47 | 1.00 to 1.00; 1.00 to 1.00 | 7.47 to 7.47; 7.47 to 7.47 | 7.47 to 7.47; 7.47 to 7.47 | 0.0e+0 | 4,513 to 6,978 | yes |
| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 7,556 | 1.5 × 7.47 = 11.21 | 1.22 to 2.06; 1.24 to 2.00 | 7.47 to 7.47; 7.47 to 7.47 | 9.09 to 15.40; 9.24 to 14.99 | 0.0e+0 | 6,342 to 10,904 | yes |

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

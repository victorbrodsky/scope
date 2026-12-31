# Validation of SCOPE 93.40: other software, published results, simulation and every pathway

This folder holds the scripts, data and results of the evaluation that the accompanying paper reports, in two parts:

- **The comparisons** (`scripts/`, `results/`, `reference-inputs/`): SCOPE's values compared with other tools (R packages, base R
  code written from the definition of each method, the iMRMC program of the US Food and Drug Administration, pROC) and with the
  values printed in the papers and manuals that introduced the methods.
- **The studies** (`studies/`): simulation studies, exact computations and walks of the page that check the counts SCOPE plans
  against the power, type I error and coverage they deliver, and every pathway of the Study design section. Each study folder has its
  own README.

It holds numbers, citations, and our own code and text only.

## Results at a glance

| Question | Evidence | Result | File |
|---|---|---|---|
| Does SCOPE agree with other software? | 98 comparisons in 12 method families, each with a tolerance set in advance: published software (R packages; iMRMC at 24 reader-study designs), or R code written from the published definition | 98 of 98 within tolerance | `results/concordance.csv` |
| Does it reproduce the manuals of other programs? | 127 values of eight worked examples of PASS, SAS and Stata | 127 of 127 | `results/documented-examples.csv` |
| Does it reproduce published results? | 85 results: 77 printed in the papers that introduced the methods, 8 returned by the program of one of them | 75 exactly; 6 differ by 1 to 8 participants; 4 not reproduced | `results/published.csv`, `results/published-tally.csv` |
| Do studies of the planned size deliver what SCOPE states? | 566 type I error rates and powers with a criterion fixed in advance, simulated or enumerated | 541 met it; of the other 25, 22 had more power than stated and 3 differ from the stated value by at most 0.022 | each study's `summary.md`; the list is Supplementary Data 4 of the paper |
| Does every pathway return a result? | all 8,988 combinations of the Study design section, at their default inputs | 8,988 of 8,988 (a test of completeness, not of correctness) | `studies/p-pathway-census/` |

**The 6 that differ.** The source rounds an intermediate value (a standard error, or z = 1.96) and SCOPE does not. With the source's
rounding, SCOPE returns the printed number.

**The 4 that are not reproduced.** They are the case counts printed for one reader-study design, in which each reading condition has its
own readers (Hillis and Schartz 2018, Figure 15). The printed counts follow only if the noncentrality parameter of the test is twice the
value given by the variance of a difference between two independent groups of readers. In 200,000 studies simulated from the published
model with 10 readers per condition and 135 cases, the power was 0.511; SCOPE computes 0.510, and the formula that returns the printed
counts gives 0.801.

**The 3 that differ in the unfavorable direction.** Two are type I error rates: 0.055 for a nominal 0.05, for the Wilson rule of a lower
confidence limit, and 0.061 where SCOPE states 0.056 (nominal 0.05), for the test of a shift in the mean signed error of five readers (an
exploratory repeat with ten times as many simulated studies gave 0.056). One is a power: 0.585 where SCOPE states 0.607, for six fixed
readers and 40 cases analyzed with the jackknife. The exact McNemar test, which SCOPE does not plan, had less power than the asymptotic test
that it plans; study q reports it, and it is not among the 566.

**pROC is a contrast, not an agreement test.** pROC and SCOPE plan an AUROC claim with different variance formulas, so
`results/proc-comparison.csv` splits the difference into its parts. It is not among the 98.

## Which release each result comes from

The protocols were locked, and the studies run, on release 93.36. Release 93.40, the release of this repository, was then checked against
them. The table names each build by the first eight characters of the SHA-256 of its readable file; dates are in Coordinated Universal
Time.

| Date (2026) | Release and build | What was run |
|---|---|---|
| December 1 | 93.36, `862e9cc5` | after the first lock (tag `prereg-93.36-final`), every study planned at that time; the reported results of studies b, e, q and t and of the comparisons L1 and L2 come from this run |
| December 3 | 93.36, final build, `af45e6a9` | after a second lock (tag `prereg-93.36-r6`): the new studies c2, d2, d3 and L3; studies c, g and k again in full; in studies d and p, the parts that the final build changed; the worked examples |
| December 6 | 93.37, `bf6aa0d2` | the values that the studies read from SCOPE, and four simulated families of study q again (see below) |
| December 21 and 22 | 93.40, a build before the release, `739d7ee6` | every value that the studies and comparisons read from SCOPE, and the whole census; the planning-interval study (g) again in full |
| December 31 | 93.40 as released, `3271bf96` | one census reading of each of the 1,983 pathways (first control chart and correction), the comparisons with iMRMC, pROC and the manuals, the readings of 74 other software comparisons, and the ten worked examples |

L1 to L3 are the three parts of the comparisons.

**What changed.** Between the final build of 93.36 and 93.40, one kind of count changed, on purpose, in release 93.38: the audit sample of
the monitoring of a hybrid workflow under natural sampling rises by one case where rounding up each row adds one (for example 837 to 838;
it appears in designs of studies p, q and t). Every other planned count, power and interval of the evaluation is the same. One design of
study q (limits of agreement: mean 1, standard deviation 4, tolerance 10) had been read from the earlier build of 93.36, which planned 381
cases per bin; the final build of 93.36 and every later release plan 377, the smallest count whose exact power reaches 0.80. The simulated
families of study q that hold it were run again with 377. Fifty rows of the census had also been read from the earlier build; the census
here was read entirely on 93.40.

**What was not repeated.** Except for the families of study q named above, study g, and the simulations of exact tests and of several claims
that belong to the comparison scripts, the simulations were not run again after December 3. They take the planned counts from SCOPE as
inputs, and those counts are the same. Release 93.40 is therefore supported by simulations made for identical plans, not by new ones.

Releases 93.38 and 93.39 were checked in the same way as 93.40. The records are `logs/reproduction-93.37.md` to
`logs/reproduction-93.40.md`: each lists the runs, the builds, every kind of difference and
the readings that were taken again.

**The calculator files here.** `index.html` is byte for byte the frozen release that the archive holds. In
`pathology-ai-sample-size-calculator.html` the comments were removed; compressed, it gives the same `index.html`.

## What this evidence does not show

- It is the developer's own evaluation, and no independent group has reproduced it yet. The comparison and simulation code was written with
  the assistance of the same language models as SCOPE, so agreement between the two could miss a shared misreading of a method.
  The comparisons with published software and with printed results are the check on that.
- The simulated data follow stated models, which are simpler than real data. Among other things, they assume that the AI and the reference
  err independently given the truth (departures are reported in study e), and they include no differences between sites, scanners or
  patient groups.
- Every count depends on its planning inputs. A correct calculation from wrong inputs gives a wrong sample size.
- Some pathways rest on internal tests alone. The paper names the kind of evidence for each family of pathways.
- "FDA-style" and "CAP-style" name statistical conventions. Neither organization has reviewed or endorsed SCOPE.

## The studies

| Study | What it checks | Its protocol |
|---|---|---|
| [`b-reader-study-simulation`](studies/b-reader-study-simulation/) | reader-study power against simulated rating data | in the archive |
| [`c-weighted-kappa`](studies/c-weighted-kappa/) | weighted kappa for a graded (ordinal) output | in the archive |
| [`c2-kappa-robustness`](studies/c2-kappa-robustness/) | weighted kappa when the grade shares or the pattern of disagreement differ from the planning table | in the archive |
| [`d-metric-tests`](studies/d-metric-tests/) | the metric claims (balanced accuracy, MCC, F1, AUROC, AUPRC) | in the archive |
| [`d2-auprc-robustness`](studies/d2-auprc-robustness/) | AUPRC claims when the scores do not follow the planning model | in the archive |
| [`d3-auroc-robustness`](studies/d3-auroc-robustness/) | AUROC claims when the scores do not follow the planning model | in the archive |
| [`e-imperfect-reference`](studies/e-imperfect-reference/) | imperfect-reference designs under conditional independence | here, as locked |
| [`g-interval-stability`](studies/g-interval-stability/) | stability and status accounting of the planning interval | in the archive |
| [`k-clustered-units`](studies/k-clustered-units/) | claims on units inside a part | in the archive |
| [`p-pathway-census`](studies/p-pathway-census/) | census of the Study design pathways | in the archive |
| [`q-remaining-pathways`](studies/q-remaining-pathways/) | the remaining pathways | here, as locked |
| [`t-training-pathways`](studies/t-training-pathways/) | training and fine-tuning pathways | here, as locked |

## The protocols

Every protocol was locked before the run that it governs: committed to the development repository, tagged (`prereg-93.36-final`, `prereg-93.36-r6`, one tag per round), and its
SHA-256 value posted on the project's development tracker. File names and tags call this "registration"; it was not a registration in an
external public registry. A change to a protocol after its first lock is a dated section of the protocol, itself locked before the run it
governs. A protocol is copied here only as it was locked, byte for byte, so its SHA-256 value can be checked
(`shasum -a 256 <file>`), and only when it names nothing outside the published files; the others are in the archive, with the
registry of the SHA-256 values and the tag.

| Locked file | SHA-256 | Here |
|---|---|---|
| `logs/comparison-protocol.md` | `5806215edf0c91b9f97a8ef29c9b063a23d85e8adcc743136cbe628e1a4e2034` | in the archive only: the file at this release is not the registered one (its SHA-256 differs from the registry) |
| `logs/simulation-protocol.md` | `0ee8a874fae55d899720ba0938361b7422a197b0fdff7842d22f73d88b8853d3` | [`validation/logs/simulation-protocol.md`](logs/simulation-protocol.md) |
| `validation/b-reader-study-simulation/protocol.md` | `6f108a2bcc7cf19437b1fee79f9e5fc75b174ac56e9d70d52c668443cca4e205` | in the archive only: it names a folder of the development repository |
| `validation/c-weighted-kappa/protocol.md` | `fe912a2253a5848dfe1e42fe4407d1ab440cf25b4cf9186c7e73cf3de563e801` | in the archive only: it names a ticket of the development tracker and a file of the development repository that this repository does not hold |
| `validation/c2-kappa-robustness/protocol.md` | `3085667ad10be25ffea7eb1588a1950b685acede98c38dfe611a97b7f8e93000` | in the archive only: it names a ticket of the development tracker and a file of the development repository that this repository does not hold and a folder of the development repository |
| `validation/d-metric-tests/protocol.md` | `b83fbb0fecc6189bbd4fca48123bc9c2eb1f3c248b72c3d1c9ae77a4ed4991e1` | in the archive only: it names a ticket of the development tracker |
| `validation/d2-auprc-robustness/protocol.md` | `0ae2bc0b239626e2f662582e2464cc05705ad947b572a16635d51422fa99cd15` | in the archive only: it names a ticket of the development tracker and a file of the development repository that this repository does not hold |
| `validation/d3-auroc-robustness/protocol.md` | `7aeec3e99a7a847820805769043229ee0c00512f246bf8842e7a6590b84c077e` | in the archive only: it names a ticket of the development tracker |
| `validation/e-imperfect-reference/protocol.md` | `798422d63196f4ad97c55fa1936aea1b04daa11812005b4ccfc192d5884c3cb5` | [`validation/studies/e-imperfect-reference/protocol.md`](studies/e-imperfect-reference/protocol.md) |
| `validation/g-interval-stability/protocol.md` | `0611f0dad8c43610d0b374c77d54a9c7f31d3f22f74d66a6c177f10d26d8244a` | in the archive only: it names a ticket of the development tracker |
| `validation/k-clustered-units/protocol.md` | `f6fa459369a4e1054a530efb13ac7c2245175d7c1e198877f433e84d8d73bc19` | in the archive only: it names a ticket of the development tracker |
| `validation/p-pathway-census/protocol.md` | `1ed9e7a2d437c3c73a52be55564190819fb6638863252a8108bfb4c4769ae56e` | in the archive only: it names a ticket of the development tracker and a file of the development repository that this repository does not hold |
| `validation/q-remaining-pathways/protocol.md` | `542df4372ff7e013b02b4e7fc7646b2378d7f23c6ae38b1df0062c689a08902c` | [`validation/studies/q-remaining-pathways/protocol.md`](studies/q-remaining-pathways/protocol.md) |
| `validation/t-training-pathways/protocol.md` | `5ed691d0d58f1def5dc18cc84ee4c158fc8b1b24a64a78da03f2ee8fd99b0536` | [`validation/studies/t-training-pathways/protocol.md`](studies/t-training-pathways/protocol.md) |

The archive: https://doi.org/10.5281/zenodo.25439442 (version 93.40); https://doi.org/10.5281/zenodo.24771970 leads to the newest version.

## The comparisons

### What is here

**SCOPE's side: the values computed by the calculator's own code**

| File | What it holds |
|---|---|
| `scripts/browser9334.js` | SCOPE's values for the software comparisons (eleven method families) and for the published results, read with the page's own functions in Chromium on the readable and the minified build (results/browser.json) |
| `scripts/browser9334c.js` | SCOPE's values for the published reader-study designs, the calibration criteria of Archer 2021 and the continuous-outcome criteria of Riley 2019 Part I, with the reader-design curves and chart run lengths of the same run (results/browser9334c.json) |
| `scripts/estimator.js` | the reader study planned from the Van Dyke pilot data with the variance components of each covariance estimator (results/browser-estimator.json) |
| `scripts/browser653.js` | SCOPE's values for the comparisons with iMRMC, pROC and the worked examples of the PASS, SAS and Stata documentation (results/scope653.json) |
| `scripts/scope_source.js` | SCOPE's own functions cut unchanged from the readable build and evaluated in Node without a browser (used by scripts/explore653_normquantile.R) |

**The other side: the other tools, and the comparison**

| File | What it holds |
|---|---|
| `scripts/reference9334.R` | the eleven method families against R packages (presize, binom, RJafroc, pmsampsize, PowerTOST, spc, gsDesign) and base R written from each method's definition (results/concordance.csv and the files it names) |
| `scripts/published9334.R` | SCOPE against the values printed in the papers that introduced the methods, or returned by those papers' programs (results/published.csv, results/published-tally.csv) |
| `scripts/v9330_cstat_nb_reproduce.R` | the C statistic and net-benefit criteria of Riley 2021 against the paper and pmvalsampsize (results/v9330-cstat-reproduction.csv, results/v9330-netbenefit-reproduction.csv) |
| `scripts/v9334_riley_part1.R` | the continuous-outcome criteria of Riley 2019 Part I against pmsampsize and an R solution of the paper's equations (results/v9334-riley-part1.csv) |
| `scripts/estimator_components.R` | the variance components of the Van Dyke pilot data under each covariance estimator of MRMCaov, beside the published ones (results/estimator-components.csv) |
| `scripts/imrmc653.R` | runs the iMRMC application of the FDA on the Van Dyke data through the harness, and the iMRMC R package and MRMCaov on the same data (results/imrmc-*.csv, results/imrmc-*.json) |
| `scripts/ImrmcSizing.java` | the harness that calls the iMRMC application's own sizing code without opening its window (compiled against iMRMC-v4.0.3.jar) |
| `scripts/compare653.R` | SCOPE against iMRMC (agreement and contrasts), pROC (contrast with its decomposition) and the printed documentation values (results/imrmc-comparison.csv, imrmc-counts.csv, proc-comparison.csv, documented-examples.csv) |
| `scripts/explore653_normquantile.R` | exploratory, added after the comparison: the pROC decomposition with the normal quantile written out (results/explore-normquantile.csv) |
| `scripts/explore653_binormal.R` | exploratory, added after the comparison: a Monte Carlo check of the exact binormal variance of the empirical AUC |
| `scripts/v9332_units_sim.R` | study (k), part 1: one claim on units inside a part with the within-part correlation known, the exact clustered test computed in R at the parts SCOPE plans (reads studies/k-clustered-units/results/scope-values.json) |

**Inputs**

| File | What it holds |
|---|---|
| `reference-inputs/documented-examples-printed.csv` | the values printed in the PASS, SAS PROC POWER and Stata documentation (numbers only, each with its document and address) |

**Results**

| File | What it holds |
|---|---|
| `results/browser.json` | SCOPE's values (scripts/browser9334.js) |
| `results/browser9334c.json` | SCOPE's values (scripts/browser9334c.js) |
| `results/browser-estimator.json` | SCOPE's counts per covariance estimator (scripts/estimator.js) |
| `results/estimator-components.csv` | variance components per estimator (scripts/estimator_components.R) |
| `results/concordance.csv` | every software comparison: SCOPE, the reference, the difference, the tolerance, pass (scripts/reference9334.R) |
| `results/concordance-imrmc.csv` | the iMRMC rows of concordance.csv (after the sixth build) |
| `results/ba-enumeration-check.csv` | balanced accuracy: SCOPE's enumerated design against the R enumeration (scripts/reference9334.R) |
| `results/riley-reconciliation.csv` | prediction-model development: SCOPE against pmsampsize as called and with the exact Cox-Snell R squared (scripts/reference9334.R) |
| `results/tost-convention.csv` | two one-sided tests: the SD convention matched with PowerTOST (scripts/reference9334.R) |
| `results/wilson-oc.csv` | Wilson planning: coverage and width probability at SCOPE's counts (scripts/reference9334.R) |
| `results/binomial-simulation.csv` | exact binomial designs: a seeded simulation at SCOPE's counts (scripts/reference9334.R) |
| `results/kappa-paper-examples.csv` | the paper examples of Rotondi and Donner 2012 through kappaSize (scripts/reference9334.R) |
| `results/published.csv` | one row per published value: the printed value, SCOPE's value and the classification (scripts/published9334.R) |
| `results/published-tally.csv` | the tally of identical, near and not reproduced values (scripts/published9334.R) |
| `results/v9330-cstat-reproduction.csv` | C statistic criterion (scripts/v9330_cstat_nb_reproduce.R) |
| `results/v9330-netbenefit-reproduction.csv` | net-benefit criterion (scripts/v9330_cstat_nb_reproduce.R) |
| `results/v9334-riley-part1.csv` | continuous-outcome criteria (scripts/v9334_riley_part1.R) |
| `results/R-session.txt` | the R session and package versions of the comparisons (scripts/reference9334.R) |
| `results/scope653.json` | SCOPE's values (scripts/browser653.js) |
| `results/imrmc-pilot.json` | iMRMC's analysis of the Van Dyke data (scripts/imrmc653.R) |
| `results/imrmc-components-for-scope.json` | the iMRMC variance components entered into SCOPE (scripts/imrmc653.R) |
| `results/imrmc-designs.csv` | iMRMC's sizing quantities at the 24 designs (scripts/imrmc653.R) |
| `results/imrmc-count-search.csv` | iMRMC's power over the case counts searched (scripts/imrmc653.R) |
| `results/imrmc-input-check.csv` | iMRMC's variance components against MRMCaov (scripts/imrmc653.R) |
| `results/imrmc-app-vs-rpackage.csv` | the iMRMC application against the iMRMC R package (scripts/imrmc653.R) |
| `results/imrmc-comparison.csv` | SCOPE against iMRMC at the 24 designs (scripts/compare653.R) |
| `results/imrmc-counts.csv` | case counts for 3 to 10 readers (scripts/compare653.R) |
| `results/proc-comparison.csv` | SCOPE against pROC with the decomposition of the difference (scripts/compare653.R) |
| `results/documented-examples.csv` | SCOPE against the printed documentation values (scripts/compare653.R) |
| `results/explore-normquantile.csv` | exploratory (scripts/explore653_normquantile.R) |
| `results/R-session-653.txt` | the R session, package versions, Java runtime and iMRMC jar checksum of the iMRMC and pROC comparisons (scripts/imrmc653.R) |
| `results/v9332-units-within-parts.csv` | study (k), part 1: SCOPE's parts against the exact requirement, with the exact size and power (scripts/v9332_units_sim.R) |
| `results/v9332-units-naive.csv` | study (k), part 1: the naive plan that treats the units as independent (scripts/v9332_units_sim.R) |

Optional files of the package that this release does not hold: none.

### How to re-run the comparisons

Run every command from the root of the repository (the folder that holds `index.html`). Each script writes to
`validation/results/`, so work on a copy if you want to keep the shipped results for comparison.

**1. SCOPE's values** (Node.js 20 or later; Playwright 1.63.0 with Chromium):

```
npm install --prefix validation
npx --prefix validation playwright install chromium
node validation/scripts/browser9334.js
node validation/scripts/browser9334c.js
node validation/scripts/estimator.js
node validation/scripts/browser653.js
```

Each browser script opens the readable and the minified build with `?liveci=0` and no network, calls the page's own functions,
asserts that the two builds return the same values to the last bit, and writes its JSON file. `scripts/estimator.js` reads
`results/estimator-components.csv`; `scripts/browser653.js` reads `results/imrmc-components-for-scope.json`. The scripts check that
the page is SCOPE 93.40: to re-run them on that release, check out its tag (`git checkout v93.400`).

**2. The other tools and the comparisons** (R 4.6.1; the packages and versions of the original run: binom 1.1-2, gsDesign 3.11.0, iMRMC 2.1.0, jsonlite 2.0.0, kappaSize 1.2, MRMCaov 0.3.1, mvtnorm 1.4-2, pmsampsize 1.1.3, pmvalsampsize 0.1.0, PowerTOST 1.5-7, presize 0.3.11, pROC 1.19.1, RJafroc 2.1.2, spc 0.7.2):

```
Rscript validation/scripts/estimator_components.R
Rscript validation/scripts/reference9334.R
Rscript validation/scripts/published9334.R
Rscript validation/scripts/v9330_cstat_nb_reproduce.R
Rscript validation/scripts/v9334_riley_part1.R
IMRMC_JAVA=<folder holding java and javac> IMRMC_JAR=<path of iMRMC-v4.0.3.jar> Rscript validation/scripts/imrmc653.R
Rscript validation/scripts/compare653.R
Rscript validation/scripts/explore653_normquantile.R
Rscript validation/scripts/explore653_binormal.R
```

The iMRMC comparison runs the FDA's application `iMRMC-v4.0.3.jar` (shipped with its release `iMRMC-v2.1.0`,
https://github.com/DIDSR/iMRMC/releases; SHA-256 of the jar used: `bbbd83db5e883c4889ef8d719296ca6a3aae57b75aea0fb54a1ac39adb2d8d26`) with a Java runtime (openjdk version "17.0.21.1" 2026-11-17) through the harness
`scripts/ImrmcSizing.java`, which the script compiles. It writes the Van Dyke data in the iMRMC input format to
`reference-inputs/vandyke.imrmc`: the data come with the R package MRMCaov and are not copied into this package. Run
`scripts/imrmc653.R` before `scripts/browser653.js`, and both before `scripts/compare653.R`. `scripts/explore653_normquantile.R` calls
`scripts/scope_source.js`, which reads SCOPE's functions from the readable build without a browser.

Each R script reads SCOPE's values from the JSON files, runs the other tool on the same inputs, and writes its CSV files.
`results/concordance.csv` lists every software comparison with SCOPE's value, the reference value, the difference, the tolerance and
whether it passed; `results/published.csv` lists every published value with SCOPE's value and its classification.

## Where the published values come from

The values taken from papers and manuals are numbers (inputs, sample sizes, powers, intermediate quantities), each kept with its
source; no text, table or figure of a source is reproduced. The papers:

- Hillis SL, Schartz KM. Multireader sample size program for diagnostic studies: demonstration and methodology. *J Med Imaging (Bellingham)*. 2018;5(4):045503. doi:10.1117/1.JMI.5.4.045503. [https://doi.org/10.1117/1.JMI.5.4.045503](https://doi.org/10.1117/1.JMI.5.4.045503)
- Smith BJ, Hillis SL. Multi-reader multi-case analysis of variance software for diagnostic performance comparison of imaging modalities. *Proc SPIE Int Soc Opt Eng*. 2020;11316:113160K. doi:10.1117/12.2549075. [https://doi.org/10.1117/12.2549075](https://doi.org/10.1117/12.2549075)
- Archer L, Snell KIE, Ensor J, Hudda MT, Collins GS, Riley RD. Minimum sample size for external validation of a clinical prediction model with a continuous outcome. *Stat Med*. 2021;40(1):133-146. doi:10.1002/sim.8766. [https://doi.org/10.1002/sim.8766](https://doi.org/10.1002/sim.8766)
- Riley RD, Snell KIE, Ensor J, et al. Minimum sample size for developing a multivariable prediction model: Part I - continuous outcomes. *Stat Med*. 2019;38(7):1262-1275. doi:10.1002/sim.7993. [https://doi.org/10.1002/sim.7993](https://doi.org/10.1002/sim.7993)
- Riley RD, Snell KIE, Ensor J, et al. Minimum sample size for developing a multivariable prediction model: Part II - binary and time-to-event outcomes. *Stat Med*. 2019;38(7):1276-1296. doi:10.1002/sim.7992. [https://doi.org/10.1002/sim.7992](https://doi.org/10.1002/sim.7992)
- Riley RD, Ensor J, Snell KIE, et al. Calculating the sample size required for developing a clinical prediction model. *BMJ*. 2020;368:m441. doi:10.1136/bmj.m441. [https://doi.org/10.1136/bmj.m441](https://doi.org/10.1136/bmj.m441)
- Riley RD, Debray TPA, Collins GS, et al. Minimum sample size for external validation of a clinical prediction model with a binary outcome. *Stat Med*. 2021;40(19):4230-4251. doi:10.1002/sim.9025. [https://doi.org/10.1002/sim.9025](https://doi.org/10.1002/sim.9025)
- Rotondi MA, Donner A. A confidence interval approach to sample size estimation for interobserver agreement studies with multiple raters and outcomes. *J Clin Epidemiol*. 2012;65(7):778-784. doi:10.1016/j.jclinepi.2011.10.019. [https://doi.org/10.1016/j.jclinepi.2011.10.019](https://doi.org/10.1016/j.jclinepi.2011.10.019)
- Van Dyke CW, White RD, Obuchowski NA, Geisinger MA, Lorig RJ, Meziane MA. Cine MRI in the diagnosis of thoracic aortic dissection. Abstract. Presented at: 79th Scientific Assembly and Annual Meeting of the Radiological Society of North America; 1993; Chicago, IL.

The worked examples of software documentation (the values printed in these documents; the documents are not copied):

- Stata [PSS-2] power onemean, https://www.stata.com/manuals/pss-2poweronemean.pdf (PDF created 2026-11-03)
- Stata [PSS-2] power oneproportion, https://www.stata.com/manuals/pss-2poweroneproportion.pdf (PDF created 2026-11-03)
- PASS Chapter 100 Tests for One Proportion, https://www.ncss.com/wp-content/themes/ncss/pdf/Procedures/PASS/Tests_for_One_Proportion.pdf (PDF created 2023-11-01)
- PASS Chapter 420 Confidence Intervals for One Mean, https://www.ncss.com/wp-content/themes/ncss/pdf/Procedures/PASS/Confidence_Intervals_for_One_Mean.pdf (PDF created 2023-04-25)
- SAS/STAT 12.1 User Guide, The POWER Procedure, Getting Started: Computing Power for a One-Sample t Test (Figures 71.1 and 71.2), https://support.sas.com/documentation/cdl/en/statug/65328/HTML/default/statug_power_gettingstarted01.htm
- SAS/STAT 12.1 User Guide, The POWER Procedure, Example 71.2 The Sawtooth Power Function in Proportion Analyses (Output 71.2.5), https://support.sas.com/documentation/cdl/en/statug/65328/HTML/default/statug_power_examples02.htm

The names of the compared programs belong to their owners.

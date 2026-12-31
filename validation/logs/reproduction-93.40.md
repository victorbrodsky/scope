# The validation package measured again on SCOPE 93.40

Every script of the paper that reads the calculator was run again on release 93.40. Each output was compared with the same script's run on 93.39 (`results-93.39/` of each registered study, and the 93.39 readings of the census, the worked examples and the comparisons stored in this package before the run).

## The runs

- **Builds.** The runs read commit `4b859f3e`, readable SHA-256 `739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0` and minified `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`.
- **Later changes to the page.** The released build comes after that commit: a fix of a layout shift while the page loads (#793) and two sentences made whole messages for the language pages. None computes a value. What reads the page whatever the change is measured again on the released build after the tag: study 653 and Figure 1 (see "After the tag" below).
- **Scripts, seeds and design files.** The registered ones of 93.36, unchanged. When the package was copied (`hand-off-93-39-materials/940/make_package_940.py`, from `make_package_939.py`), only the version each reader checks was updated (`'93.390'` → `'93.400'`), with the release and the archive DOI the paper names (10.5281/zenodo.25314243 → 10.5281/zenodo.25439442) in the Methods, the data statement, the supplement (two places), reference SCOPE2026 and the cover letter.
- **When.** 2026-12-21, from 09:58 to 22:53 (US Central time), at load averages from about 15 to 930 (other work shared the computer). At most two browser pages were open at a time, so the runs went in two lanes of one page each (`hand-off-93-39-materials/940/remeasure_940.sh`): the census walks with one page (`walk.js --conc 1`), then studies g and t; and studies L3, L1, k, b, q, L2, e, d2, d3, d, c, c2, then the worked examples in one stream (`STREAMS=1`). The census checks that open two pages ran alone at the end. No new registration was made: these runs reproduce the registered studies on a later release.
- **Where the outputs are.**
  - Each registered study's run is kept in its own `validation/<study>/results-93.40/`, with a README naming the release, the builds and the commands. The registered `results/` are unchanged (the owner's decision on #717).
  - The census is filed as round `r940`, with the layer `r940f` (note 1).
  - The worked examples and the comparisons in `results/` are updated in place.
  - The L2 check at 200 studies is in `reproduction-93.40/v9332-binned-nested-sim-B200.json`, with its run record; the stored 20,000-study file and its record are kept (note 4).
- **Comparisons.**
  - `reproduction-93.40/studies-compared-with-93.39.md`: each study's 93.40 run against its 93.39 run with the comparator of `tools/compare_repro.py` (`compare_runs_940.py`).
  - `reproduction-93.40/studies-compared-with-93.39-normalized.md`: the same files after the release, SHA-256 values, dates, times and the build size are set aside, every remaining difference listed (`normalized_runs_940.py`, `textdiff_940.py`).
  - `reproduction-93.40/report-stream*.md`: the comparisons with the stored values, as on 93.39.
  - `reproduction-93.40/outputs-compared-with-93.39.md`: the regenerated paper against the paper of 93.39 (`tools/compare_outputs.py`).

## Result

**No number of the package moves on 93.40.** Every difference from the 93.39 run is one of these:
- **Provenance:** version and build (the methods paragraph's last sentence names version 93.400), read dates, run times, load averages, planner clocks, calculation counters, file names of the Downloads, the length of a share link (its payload is identical apart from the version), screenshots rendered again.
- **The intended changes of 93.40:**
  - #788: the eight binned designs of study q carry the cohort explainer chosen by its key (`_o9binExplainerKey`) and read "per-bin minimum × K" in place of "per-class minimum × N".
  - #763: the Limited-sample bottom line and the methods appendix of worked example 10 are whole messages ("Bottom line: Available: 200 cases. The design requires 350. …"); the numbers are the same.
- **Changes of the re-release of 93.39 (2026-12-19), which came after the 93.39 run:**
  - #781: a reader study's floor line reads "N_min^MRMC = 20 per class × 2 classes = 40 total" and its methods "the per-class floor" (study b, one plan).
  - #764: the "?" glossary icon of the ordinal minimum-target callout (two plans of example 07).
  - The Download's operating-point record of the predictive values carries `reasonMessages` (37 plans of the examples).
- **Readings taken under load** (notes 1 to 3): read again alone, each gave the 93.39 value.

No difference is unexplained.

| Study | Scripts run on 93.40 | Result against the 93.39 run |
|---|---|---|
| b, reader studies | `b_scope_page.js` on both builds; `b_scope_predict.js` ×3 | 28 page plans and 291 function-level rows: identical in every number; one plan's floor wording (#781) |
| c, weighted kappa | `scope_values.js` ×4; `compare_builds.py`; `default_floors.js` | 22 designs (6 enriched): identical; readable = minified; build size and planner clocks only |
| c2, its robustness | `drift_values.js` | 22 designs identical |
| d, other metrics | `scope_values.js`, `scope_ap_interval.js`, `verify_implementations.R` | identical |
| d2, d3 | `d2_values.js`, `d3_values.js` | identical |
| e, imperfect reference | `scope_values.js` on both builds | identical |
| g, the planning interval | the full `run_all.sh` | 19 designs: every draw, interval, endpoint, status count, derived card and text identical; run times only (the page's 500-draw run: median 13 s against 3 s, under load) |
| k, units inside a part | `scope_values.js`, `followup-566/read_plans.js` | identical; 36 plans reopen identically |
| p, the census | `walk.js` on all 8,988 pathways (25,792 s, one page), the readable sample (2,880 s), and every check of the study | see below |
| q, the remaining pathways | `scope_values.js` on both builds, `scope_functions.js`, `hybrid_identities.js`, `hybrid_prognostic_corrections.js`, `compare_builds.py` | identical numbers (2,964 quantities equal between the builds); #788 explainer; three methods sentences complete where 93.39 read them while computing |
| t, training pathways | `run_page_reads.sh`, `check_stored_inputs.py` | the 416 × 58 grid and the 16 card designs identical in every number; two monitoring designs read under load (note 2) |
| x, worked examples | `run_all.sh` in TRIAL mode on a manifest of the release candidate, one stream | 56 of 56 designs, no failure, no problem. No Total, interval or card number changes; 223 of 223 sticky tiles equal their cards |
| L1, L2, L3 | `browser9334.js`, `browser9334b.js`, `browser9334c.js`, `estimator.js`, `browser653.js`, the page part of `v9332_binned_nested_sim.js` | identical. The L2 check: note 4 |
| R scripts that read these results | `published9334.R`, `reference9334.R`, `v9330_cstat_nb_reproduce.R`, `v9334_riley_part1.R`, `figures9334.R`, `figure_s4_9334.R` to `figure_s6_9334.R`, `multiplicity9334.R`, `figures_main_journal.R` | all exit 0 (`multiplicity9334.R` 1,560 s, `reference9334.R` 722 s); every log identical to the stored one apart from provenance; every result file they write identical byte for byte; the figures they draw: PNG and SVG identical byte for byte, the PDFs written again with the same pixels (the committed PDFs are kept) |

**The census (p), read entirely on 93.40.** Every one of the 8,988 pathways was walked on the minified build, and `tools/census_r937.py --round r940` filed the walk as round `r940`.
- **Against 93.39:** 8,985 rows are identical in every field. Three rows were read while their AUPRC simulation was still pending (`apSim=pending`; note 1); read again alone (layer `r940f`), each equals its 93.39 row.
- **The study's checks all pass:**
  - fresh page: 45 of 45, a new random draw;
  - saved plans: 307 of 307 reopened, and 307 applied by the project tool;
  - hidden radios: 71 of 71 cases;
  - correction note: 8 of 8;
  - design texts: 171 designs, identical apart from the version;
  - the readable build equals the minified build on 307 of 307 pathways.
- **Second read:** one of 2,894 confirmation reads differed from its first read (the AUPRC verification pathway of note 1, first read 64 while the simulation was pending, then 342), so `summary.md` lists that criterion as missed; the row holds 342, the 93.39 value, and the pathway read alone confirms it.

**The paper.** Built again on the release candidate (`build/build.sh all`; `build/check.sh` passes every check). Against the paper regenerated on 93.39 (`reproduction-93.40/outputs-compared-with-93.39.md`), 111 of the 138 generated files are identical, 15 differ only in the release named and the archive DOI, and 12 (the manuscript in its two forms) differ in one more place: the number of test scripts, 751 → 766 (657 regression and 109 comprehensive tests). Every figure has the same pixels. The manuscript, the supplement and the cover letter name this release's archive (10.5281/zenodo.25439442) and the all-versions DOI (10.5281/zenodo.24771970), and no earlier archive.

## After the tag

Done on 2026-12-23 on the released commit `a6e18ed6` (tags `v93.400`, `v93.4`, `v93.40`): the readable calculator `b77d285ae6145ce55568170495ff8763d279cc8f1be1e015f41f0c22757eb583`, the compressed build `b1cb4222f259e3b81551f8b63c946bf82273334a8087b5735505afb432b558b9`. Its later changes after `4b859f3e` (the layout fix #793, whole phrases for the language pages #797, #800 and #767, the release time) compute no value.

- **The freeze:** `make_manifest.sh v93.400` (`freeze/manifest-v93.400.tsv`, the frozen copy `freeze/calculator-93.40/`), then `verify_freeze.sh`: the files are the frozen release.
- **Study 653** (`scripts/browser653.js`) read again on the released builds: the readable and the compressed build return identical values; `scripts/compare653.R` passes, and only the two build SHA-256 fields of `results/scope653.json` changed.
- **Figure 1** (`scripts/capture_interface.js`): its three captures on the released build are byte for byte the committed ones, so no figure was redrawn.
- **The test count** of the Methods is 766 for the released build (657 regression and 109 comprehensive tests; 758 at `4b859f3e`). `build/build.sh all` and `build/check.sh` (all checks passed) followed, and `tools/compare_outputs.py` (`reproduction-93.40/outputs-compared-with-93.39.md`): 138 files, 111 identical, 15 version-only, 12 differ, the manuscript in its two forms in the test count's line only.
- **The text fixes** of the final build reach no stored text of the package: the English text of the page is unchanged by them.

## After the re-release

Release 93.40 was re-released on 2026-12-25 (tags `v93.400`, `v93.4` and `v93.40` moved to commit `edc3bf7a`): the readable calculator `0f4bab12454e3e88a19c3ea57f74d830c54f3e8578c0d12e76c6602b6999d50a`, the compressed build `2dd9a28d872c398e32f453ac43553c101b1cb9977d58b75c5ec5c0f58a55a6f0`. The re-release adds five languages and whole sentences for the language pages; it computes no value differently (the English text is unchanged apart from one sentence of the methods appendix for an available sample below the requirement, which names its row kind and occurs in no stored reading of this package).

- **The freeze:** `make_manifest.sh v93.400` rewrote `freeze/manifest-v93.400.tsv` and `freeze/calculator-93.40/`; `verify_freeze.sh`: the files are the frozen release.
- **Study 653** (`scripts/browser653.js`) on the re-released builds: the two builds return identical values on all 7 families, and only the two build SHA-256 fields of `results/scope653.json` changed; `scripts/compare653.R` passes and writes every result file unchanged.
- **Figure 1** (`scripts/capture_interface.js`): the three captures on the frozen build are byte for byte the committed ones, so no figure was redrawn; `examples/figure-1-interface-capture.json` names the build and the time.
- **The test count** at the tag: 772 (663 regression and 109 comprehensive tests).
- **The paper** was rebuilt for the resubmission (`build/build.sh all`, `build/check.sh`: all checks passed); its comparison with the paper as submitted on 93.36 is `logs/resubmission-93.40/outputs-compared-with-93.36.md`.

## The re-release of 2026-12-28 (tags at 56296c48)

The calculator changed only in page texts: the half-width objective is named "Planned half-width ≤ W" and its explainer, the W card, the glossary, the methods paragraph and the manual no longer say "expected" or "met on average" (#812); the table of contents' language menu draws its own chevron. No computed value changed. The frozen build: readable file `83635cb6b743660abad5d83fd9a0636d91a4185aacebedbcf63262ba01100535`, compressed file `22a03991a9b9ec5b99f43b8d383d6f99b9ba17aa57b80a8bd31fb570aa5f5c72` (`freeze/manifest-v93.400.tsv`). Re-run on it (`development-notes/hand-off-93-40-materials/rerelease2/package-rerun.sh`):

- **Study 653:** identical values on both builds; `scripts/compare653.R` passes; only the build fields of `results/scope653.json` changed.
- **Figure 1:** the methods and Results captures changed only in that wording (the methods sentence and the W card's assurance line); Figure 1 was redrawn (`scripts/figures_main_journal.R 1`).
- **Worked examples 01, 02, 04 and 10** (the designs whose methods text or W card carries the changed wording): every Results value of their 23 variants is identical; only their methods text, screenshots, saved-file names and times changed.

## The second re-release of 2026-12-28 (tags at 9726c232)

The calculator changed in two glossary sentences (the pilot sizes behind the class-mix and mean-bias inputs, #815) and in one style rule that applies to right-to-left pages only (#816); the Arabic and Hebrew pages also display the formulas inside sentences from left to right (#817, at build time). No computed value changed. The frozen build: readable file `f09c5de52b8ccc6a19e71a1bcb13e68000d9377a62b0a3e392ea5eda867ac6c0`, compressed file `76fa5d46ca4b40405f8da3c8b0a5ce01c269a7652056195c700042d114d172b7` (`freeze/manifest-v93.400.tsv`). Run again on it (`development-notes/hand-off-93-40-materials/rerelease3/package-rerun.sh`):

- **Study 653:** identical values on both builds; `scripts/compare653.R` passes.
- **Figure 1:** the captures are byte-identical to the previous ones, so the figure was not redrawn.
- **Worked examples 01, 02, 04 and 10** (23 variants): every value, formula and methods text is identical; only times, addresses and saved-file names changed.

## The re-release of 2026-12-29 (tags at 74de6483)

The calculator changed in three texts (#826): the note about the minimum per class, bin or label no longer speaks of an AI-only claim on a design that has none; the text of a periodic check says at which level its alarm reads the interval where that level differs from the reported one; and a printed sum of stratum requirements shows one decimal per term where the whole numbers do not add up. The other changes concern the language pages (#804, #817, #821 to #824, #827) and tests (#813, #828). No computed value changed. The frozen build: readable file `64afde5d40c25f33374217b16ac1e9787a3d48131e7fe779e440c9a396b0d02e`, compressed file `912bbdc062af0d81c2e931dfa49a6206eed1fb1f0f5173b34478314a84720aa9`.

- **Study 653:** identical values on both builds; `scripts/compare653.R` passes; only the build fields of `results/scope653.json` changed.
- **Figure 1:** the captures are byte-identical to the previous ones, so the figure was not redrawn.
- **All ten worked examples** were run again on the frozen build, so none carries the label of a release-candidate run any more. Every Results value and every formula is identical. One methods text changed: example 05 (FDA-style validation) prints its sum as 3,954.0 + 1,516.5 + 1,516.5 = 6,987 (before: 3,954 + 1,516 + 1,516 = 6,987). The rest of the differences are times, addresses, saved-file names and counters of the page's own calculations. The paper does not print that sum.
- **The census of pathways** (`validation/p-pathway-census/release-build-check/`): the 1,983 pathways, each at the first control chart and correction offered, were walked again on this build on 2026-12-30, 03:06 to 03:27 UTC. The total, the card and the status are the same as in the census for 1,983 of 1,983. (The walk of 2026-12-28 had read the build of that date, 9726c232, with the same result.)

## The re-release of 2026-12-31 (tags at 9f598895)

The page names a test of the AI against a fixed value a test against a performance goal, no longer a non-inferiority test (#830): the study-design cards, the margin fields, the Results cards, the Limited-sample scenario, the methods paragraph, the glossary, the manual, the tour and every language page. "Non-inferiority" stays where two things are compared. The half-width objective says that the width is planned at the anticipated values. No computed value changed. The frozen build: readable file `3271bf966e28ff9129306f99c9939c2837a38a6fc330b96c3e07739e2db5f3de`, compressed file `dff4edb9412836ba68e4f1578c2ec3f68e2a6c1079c2fb24be05eb9abdd60d84`.

- **Study 653:** `scripts/browser653.js` and `scripts/compare653.R` pass; only the two build fields of `results/scope653.json` changed, so every comparison with iMRMC, pROC and the manuals of PASS, SAS and Stata stands with identical values.
- **The readings of the other comparisons** (`scripts/browser9334.js`, 74 software comparisons and the published examples): read again on this build. Every value of `results/browser.json` is the same; the differences are two field labels, the captured page texts (each with the same numbers) and the fingerprints of the files.
- **Figure 1:** captured again. Panel B changed (the subtitle of the testing route), and the figure was redrawn; the captures of the Results and the methods show the same text and were kept. Figures 2 to 5, drawn again, are the same pixel for pixel, and their files were kept.
- **All ten worked examples** were run again on the frozen build. Every Results value and every formula is identical. The texts that changed are the names above: field titles and labels, the unit line and the title of the achievable-margin card, sentences of the Limited-sample scenario, and twelve methods paragraphs (examples 01, 02 and 08), each with the same numbers as before. The rest of the differences are times, addresses, saved-file names, checksums of screenshots and counters of the page's own calculations. A screenshot was replaced only where a text in it changed; the others differ from the stored ones by the position of the lines within a pixel, because the Study design section above them is one line longer. The example screenshots were then reduced as `run_all.sh` does (`shrink_screenshots.py`). `summary.md` and `summary-tables.md` were generated again from these results, and `check_run.js` reports 56 of 56 designs measured on the frozen release and no problem.
- **The census of pathways** (`validation/p-pathway-census/release-build-check/`): the 1,983 pathways, each at the first control chart and correction offered, were walked again on this build on 2026-12-31, 08:00 to 08:21 UTC. The total, the card and the status are the same as in the census for 1,983 of 1,983.

## What was not run again on 93.40, and why

- **The stand-alone simulations of studies b, c, c2, d, d2, d3, e, k, q and t, and the 20,000-study simulation of the comparisons L2.** They take their planned counts from the page readings, and those are unchanged since the build on which each was run; with their fixed seeds they would repeat the same calculation. Their results are those of the runs of 2026-12-01 and 2026-12-03 on 93.36, and, for families 1, 2, 4 and 10 of study q, of the run on 93.37 (`reproduction-93.37.md`), which used the count of 377 cases per bin of design q2b.
- **Run again in full on 93.40:** study g (the planning interval), and the simulations inside the comparison scripts `reference9334.R` (exact binomial designs) and `multiplicity9334.R` (several claims), whose result files are identical byte for byte.

## Notes

1. **AUPRC simulations under load (census).** At load averages up to 930, three AUPRC verification pathways were read while their simulated count was pending: the CAP-style natural Autonomous verification of a SaMD showed 64 (the 93.39 reading 330), and two Hybrid periodic FDA-style designs showed a pending Active formula with their Total unchanged (1,264). The confirmation read of a fourth pathway (Autonomous periodic FDA-style AUPRC) read 64 first, then 342. The four were read again alone on both builds (`walk.js --targets`, 143 s and 130 s) and filed as layer `r940f` (`raw/r940f-refresh.json`): each equals its 93.39 row (330, 342, 1,264, 1,264; simulation finished).
2. **Two monitoring designs of study t read under load.** In `phase-contrasts.json` the Autonomous prognostic FDA-style continuous-monitoring design was read while its planning interval was computing (no "Achievable power" card); read again alone it gave the stored values (0.901). The Hybrid CAP-style continuous-monitoring design showed no "Achievable power" card in the run; read again alone with the registered reader's timing, the 93.39 build and the 93.40 build both show 0.800, the stored value (in both, the methods' interval sentence is still computing at the moment of reading, as in the stored reading).
3. **Readings of the worked examples.** Under load, the Share action of example 05 (FDA-style validation) computed the planning interval again (the settled page equals the page before it, as the check reports), and the Download of example 06 (Pearson default) recorded the collection-target card's first interval while its marker was computing (`fast.method` 'unknown' with the marker's own description, where 93.39 recorded 'fast-estimate'); the limits are the same (62 to 65).
4. **The L2 simulation.** As on 93.39, the check runs the simulation at 200 studies, not the stored 20,000. N, n, the planned power and the planned size are identical, and the simulated power is identical to the 93.39 check's (the seed is fixed). The run record of the stored file (`results/simulation-run-record.json`, `v9332_binned_nested_sim.js`) had named the 200-study check of 93.38 and 93.39 since the 93.38 package; it again names the stored 20,000-study run of 93.36, and the 200-study check's record is kept beside its results in `reproduction-93.40/`.
5. **The fresh-page check** draws its 45 pathways at random on each run, so its index lists other pathways than 93.39's; each equals its walk reading.

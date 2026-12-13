# The validation package measured again on SCOPE 93.37

Every script of the paper that reads the calculator was run again on release 93.37. Each output was compared with the value stored in the 93.36 package (`development-notes/publication-93.36/`, the package of the submitted manuscript).

The runs used:
- **Builds:** the 93.37 release candidate. Readable `pathology-ai-sample-size-calculator.html`, SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`. Minified `index.html`, SHA-256 `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`.
- **Scripts, seeds and design files:** the registered ones of 93.36, unchanged. Only their version check was changed: `'93.360'` became `'93.370'` in 20 reader scripts.
- **When:** 2026-12-06. No new registration was made: these runs reproduce the registered studies on a later release.

**The release and its candidate.** Release 93.37 differs from the candidate by two page-side fixes, #695 and #696, and by the version check that asks first (#699). The fixes change the simulation status in the record of an Assistive reader study, and a note that a previous Autonomous design had left under an Assistive design's Results. No number depends on either. Of the measurements below, only the census rows of Assistive designs can see them, and those 1,616 rows were read again on the release build (census round `r937f`, below). The version check runs outside the calculation and never in an automated browser (`navigator.webdriver`), so no measurement below can see it; nor can the later page changes of the release: an earlier version kept on samplesize.org that is opened outside its notice page checks for a newer version (#709), and the file carries a text block for AI assistants that is never run or shown (#711); two development comments were reworded so that the compressor drops them (#713); and the tooltip of "Add to my AI assistant" shows only on hover and keyboard focus, inside the screen (#718), with the build's time stamp; five code comments of the readable source were reworded (#720), which leaves `index.html` byte-identical. The re-release of 2026-12-09 adds page changes that no measurement below exercises either: the release notes reached from the table of contents while the annotations are hidden show the annotations first (#723), and printing changed (#724: the print styles, a box under the References heading, a sentence printed only on paper that names the version, and the release notes' stamp line in the version check's form "93.37"), with a new build time stamp. The re-release of 2026-12-11 adds one more that no measurement exercises: at the site's own addresses on its hosting service (scope-sample-size.web.app and scope-sample-size.firebaseapp.com) the page counts itself as samplesize.org's copy, so its version check reads the version file there without asking first and the legacy-archive sentence shows (#727), with a new build time stamp. The re-release of 2026-12-13 adds three more that no measurement exercises: the page carries its own fonts, the files Google Fonts served before, embedded in the page, with installed system fonts scaled to the same text widths where a browser cannot use them (#726; the page looks the same, and no value depends on a font); the guided tour has a stop for "Add to my AI assistant" (#729, the tour's files only); and the deployment restarts the MCP server once the site is live (#728, outside the release's files); and the address keeps every parameter that a change does not touch, `?readability=0` opens the page in Standard mode, an invalid share link raises no console error and a plan link carries no tour flag (#730 to #733), with a new build time stamp.

The paper regenerated from these measurements is compared with the paper as submitted, output by output, in `reproduction-93.37/outputs-compared-with-93.36.md` (`tools/compare_outputs.py`). The run logs, with the commands, start and end times, exit codes and machine load, are in `reproduction-93.37/run-log-*.txt`. The file-by-file comparisons are in `reproduction-93.37/report-*.md` and `p-walk-compare.md`. `plan.md` is the plan the runs followed.

## Result

**No number of the 93.36 package moves on 93.37.** Every difference is one of these:
- **Provenance:** version, build SHA-256, read dates, run times, the order of entries.
- **#689:** the intended wording that names the CLSI EP12 edition, in IVD-verification texts.
- **The sixth build of 93.36:** a value the 93.36 package had stored from its fifth build, which the sixth build (the frozen 93.36 release) already changed. A/B runs on `freeze/calculator-93.36/` give the 93.37 value in every such case.

| Study | Scripts run on 93.37 (run time) | Result |
|---|---|---|
| b, reader studies | `b_scope_page.js` on both builds (303 + 307 s); `b_scope_predict.js` (5 to 8 s) | 28 page plans and 291 function-level rows: every number identical. Text: the version, and the Active formula's "(fully-crossed; exact)" → "(fully-crossed)" (sixth build) |
| c, weighted kappa | `scope_values.js` ×4 (504, 488, 129, 126 s); `compare_builds.py`; `default_floors.js` | 22 designs (6 enriched): identical; readable = minified (0 differences); version only |
| c2, its robustness | `drift_values.js` (752 s) | 22 designs identical; version only |
| d, other metrics | `scope_values.js` (1,039 s), `scope_ap_interval.js`, `verify_implementations.R` | identical; 21 of 21 code checks pass; `code-verification.csv` byte-identical |
| d2, d3, AUPRC and AUROC robustness | `d2_values.js` (644 s), `d3_values.js` (342 s) | identical; version only |
| e, imperfect reference | `scope_values.js` on both builds (647 + 654 s) | identical numbers; design G2's methods gain the joint-success sentence (sixth build) |
| g, the planning interval | the full run of `run_all.sh`: pilot, 500 draws, parity, extension to 5,000, analysis (12:44 to 13:38) | 19 designs, 190,000 draws: every draw, interval, status count and text identical; parity 7 of 7, 7 of 7 and 2 of 2; the unresolved-branch check 10 of 10 |
| k, units inside a part | `scope_values.js` (383 s), `followup-566/read_plans.js` (654 s) | identical; 36 plans reopen identically |
| p, the census | `walk.js` on all 8,988 pathways (7,648 s), the readable sample (2,161 s), and every check of the study | see below |
| q, the remaining pathways | `scope_values.js` on both builds (607 + 601 s), `scope_functions.js`, `hybrid_identities.js` (3,058 + 1,048 s), `hybrid_prognostic_corrections.js`, `compare_builds.py` | identical to the frozen 93.36. Against the stored fifth-build values: q2b 381 → 377 per bin (Total 884 → 874; #662, the exact noncentral t) and q2c's interval clause; families 1, 2, 4 and 10 of `sim_q.R` run again (below) |
| t, training pathways | `run_page_reads.sh` (2,923 s), `check_stored_inputs.py` | the 416 × 58 grid and the 16 card designs identical; texts: the version, #689, and sixth-build sentences |
| x, worked examples | `run_all.sh` in TRIAL mode (13:54 to 14:29; the stored run took 94 min under heavy load) | see below |
| L1, L2, L3 | `browser9334.js`, `browser9334b.js`, `browser9334c.js`, `estimator.js`, `browser653.js`, the page part of `v9332_binned_nested_sim.js` | identical; `browser.json` differs from its fifth-build store only in inputs and texts that the sixth build added. `results/scope653.json` holds the run on the release (version 93.370, the frozen builds' SHA-256), its values identical to the 93.36 run, and `compare653.R` reproduces every CSV byte for byte (#715: the package's study 653 now reads and writes its own folder) |
| R comparisons | `reference9334.R`, `published9334.R`, `v9334_riley_part1.R`, `v9330_cstat_nb_reproduce.R` | `concordance.csv`, `published.csv`, `published-tally.csv` and the reproduction files byte-identical |

**The census (p), read entirely on 93.37.** Every one of the 8,988 pathways was walked on the minified build. `tools/census_r937.py` filed the walk as round `r937`, so that every row of `pathway-census.csv` holds its 93.37 reading. Against the stored census:
- **8,853** are identical in every field.
- **83** differ only by the #689 identifier.
- **2** differ only in the simulation status of an Assistive ordinal design. That status depended on the design computed before it, which was the defect #695.
- **50** differ because the 93.36 package had kept them from the fifth build: FDA-style periodic AUROC designs. For example, the SaMD verification single-label card goes from 316 to 328 (enriched) or 336 (natural). Frozen 93.36 alone gives the 93.37 values on 51 of the 52 rows walked again, the 52nd differing only by the #689 identifier.

The study's checks all match 93.36:
- the fresh page: 45 of 45 identical;
- the saved plans: 307 of 307 reopened, and 307 applied by the project tool;
- the hidden radios: 71 of 71;
- the correction note: 8 of 8;
- the design texts: 194 designs, every input, card and formula identical.

The census statistics the paper quotes (counts by status, phase, mode and output; the non-ok pathways; the engine check; the build comparison) are unchanged.

**The census on the release build (round `r937f`).** After the fixes #695 and #696, the 1,616 Assistive pathways (the only ones those page-side changes can reach) were walked again on the release builds: `index.html` SHA-256 `b9794df5857b7accf195cf99833c87abe3a05047ab12cfecf8a798054144c981` and `pathology-ai-sample-size-calculator.html` SHA-256 `6dd3d72662e5ca3ee9ad74006cffd2edcdfc88e56cef5649742dedfd036aaffa`, with the readable sample's 85 of them (the final build, with #699 to #733; the same pathways walked on the build after #695 and #696 alone gave the same reading in every field but the time the page took to settle). 1,581 are identical in every field to their reading on the candidate. The other 35 differ only in the simulation status of an Assistive ordinal design (`ok` became `skip`, not used), which is what #695 corrects. The census tables and statistics are unchanged by this layer. The walks are stored gzip-compressed (`raw/walk-minified-r937*.jsonl.gz`), as the 93.36 census stores its first walk.

**The worked examples (x).** All 56 designs ran (`check_run.js`: no problem, no note), with the sticky bar 221 of 221 equal to the Results. Every Total, card, planning interval, table and formula, and every decoded share link, equals 93.36. The methods texts differ only in the version, plus the #689 text in the two IVD designs. `tables/sup-examples.md` and `tables/main-table-2.md` are byte-identical.

Run times are about a third to a sixth of the stored ones:

| Run time | 93.36 (stored) | 93.37 |
|---|---|---|
| Median planning interval | 9.4 s | 2.4 s |
| Longest planning interval | 135 s | 31 s |

The stored run had a machine load of 25 to 96 and this one about 2, so the times show the environment, not the calculator (`x-runtimes.txt`).

**Study q's simulation.** Families 1, 2, 4 and 10 of `sim_q.R` hold the designs whose page values moved since the fifth build. They were run again at the 93.37 readings:
- **Family 2 with the corrected reference (#694).** Above a noncentrality of 37.62 the limit factor is the exact root of the noncentral t distribution function, not R's approximation.
- **q2b at 377 per bin:** SCOPE's power 0.801, independent exact 0.80096, simulated 0.8005 (MCSE 0.0028). The type I error at both null boundaries is exactly 0.0125 (simulated 0.0124 and 0.0130).
- **Families 4 and 10:** identical apart from SCOPE values in the 12th digit.

## What was not run again, and why
- **The stand-alone simulations of the comparisons and of studies b, c, c2, d, d2, d3, e, k and t.** They take their counts from the page readings, and those are unchanged, so with their fixed seeds they would reproduce their stored results.
- **The simulation of `results/v9332-binned-nested-sim.json`.** It was not repeated either: its page values (N, n, planned counts) were read again and are identical.

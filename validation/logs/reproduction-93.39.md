# The validation package measured again on SCOPE 93.39

Every script of the paper that reads the calculator was run again on release 93.39. Each output was compared with the same script's run on 93.38 (`results-93.38/` of each registered study, and the 93.38 readings of the census, the worked examples and the comparisons stored in this package before the run).

## The runs

- **Builds.** The runs read commit `6f33ee3a`, readable SHA-256 `6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087` and minified `bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f`.
- **Later changes to the page.** Five commits changed the page after that one, and none moves a value:
  - the formula headings (#750; no measurement reads them);
  - the build's time stamp;
  - keeping the page function `_v9325_tileNumber`, which the registered script of study g calls. #749 had removed it from the page, so study g was run again on the build that keeps it (commit `a45226a3`); see the results below;
  - the glossary entry of two input labels' "?": the K field rewritten for multi-label, ordinal and binned designs, and the delta-method choice of the F1 bound. No measurement reads a label's icon.
- **The released build.** Tag `v93.390`, commit `2d6fe890`: readable SHA-256 `0ffa4b3cae1dd36fa8268db9804d9779b7ef89e474c1e2f46edc05b84b91ef1b`, minified `5daa127f8a894214eb74b903d093f62252743986eb5e0d4fd09bc68322938c30` (`freeze/manifest-v93.390.tsv`). Study 653 was read again on it (`results/scope653.json`): its values are those of the run on `6f33ee3a`, and only the two SHA-256 fields changed; `compare653.R` passes. Figure 1 was captured again on the released minified build: its three captures are byte for byte the earlier ones.
- **Scripts, seeds and design files.** The registered ones of 93.36, unchanged. When the package was copied (`hand-off-93-38-materials/939/make_package_939.py`), only the version each reader checks was updated (`'93.380'` → `'93.390'`).
- **When.** 2026-12-17, in four streams side by side (`hand-off-93-38-materials/939/remeasure_939.sh`), at load averages from about 3 to 350. No new registration was made: these runs reproduce the registered studies on a later release.
- **Where the outputs are.**
  - Each registered study's run is kept in its own `validation/<study>/results-93.39/`, with a README naming the release, the builds and the commands. The registered `results/` are unchanged (the owner's decision on #717).
  - The census is filed as round `r939`.
  - The worked examples and the comparisons in `results/` are updated in place.
  - The L2 check at 200 studies is in `reproduction-93.39/v9332-binned-nested-sim-B200.json`; the stored 20,000-study file is kept.
- **Comparisons.**
  - `reproduction-93.39/studies-compared-with-93.38.md`: each study's 93.39 run against its 93.38 run (`hand-off-93-38-materials/939/compare_runs_939.py`, the comparator of `tools/compare_repro.py`).
  - `reproduction-93.39/report-stream*.md`: the comparisons with the registered 93.36 values, as on 93.38.

## Result

**No number of the package moves on 93.39.** Every difference from the 93.38 run is one of these:
- **Provenance:** version and build (the methods paragraph's last sentence names version 93.390), read dates, run times, load averages, planner clocks, ports of the local server, screenshots rendered again.
- **The intended changes of 93.39:**
  - #749: every Download and record lists the operating-point summary's 15 cards (the ten of 93.38, identical, plus balanced accuracy, PPV, NPV, F1 and MCC). Each published result also carries two code keys: `ordinalPhaseFloorSource` in the ordinal designs (252 census rows) and `_v9339_pcCases` in study q's selective-prediction designs.
  - Two input labels that the page rewrites now keep their "?" glossary icon: "Number of raters (min 3)" in example 09 and "Verification tolerance δ_ver" in the verification designs of example 02. Each opens the entry its symbol already linked.
- **Readings that 93.38 took under load:** the methods' planning-interval sentence and the "Achievable power" card of six designs of studies q and t. 93.38 recorded "[95% uncertainty interval computing…]" and no card; 93.39 reads them complete, with the values 93.38 found on re-reading them alone (for example "10,233 – 64,331 (Oehlert 1992)"; 0.901, 0.801, 0.800, 0.900).

No difference is unexplained.

| Study | Scripts run on 93.39 | Result against the 93.38 run |
|---|---|---|
| b, reader studies | `b_scope_page.js` on both builds; `b_scope_predict.js` ×3 | 28 page plans and 291 function-level rows: identical; version and build only |
| c, weighted kappa | `scope_values.js` ×4; `compare_builds.py`; `default_floors.js` | 22 designs (6 enriched): identical; readable = minified; version, load and planner clock only |
| c2, its robustness | `drift_values.js` | 22 designs identical; version and load only |
| d, other metrics | `scope_values.js`, `scope_ap_interval.js`, `verify_implementations.R` | identical; version only |
| d2, d3 | `d2_values.js`, `d3_values.js` | identical; version only |
| e, imperfect reference | `scope_values.js` on both builds | identical; version only |
| g, the planning interval | the full `run_all.sh`, on the build that keeps `_v9325_tileNumber` | 19 designs: every draw, interval, endpoint, status count, derived card (`derived-cards.csv`) and text identical to the 93.38 run; build and run times only (note 2) |
| k, units inside a part | `scope_values.js`, `followup-566/read_plans.js` | identical; 36 plans reopen identically; the read date only |
| p, the census | `walk.js` on all 8,988 pathways (7,404 s), the readable sample (1,171 s), and every check of the study | see below |
| q, the remaining pathways | `scope_values.js` on both builds, `scope_functions.js`, `hybrid_identities.js`, `hybrid_prognostic_corrections.js`, `compare_builds.py` | identical numbers; the key `_v9339_pcCases`; methods sentences complete where 93.38 read them while computing |
| t, training pathways | `run_page_reads.sh`, `check_stored_inputs.py` | the 416 × 58 grid and the 16 card designs identical in every number; "Achievable power" and methods sentences complete where 93.38 read them while computing |
| x, worked examples | `run_all.sh` in TRIAL mode on a manifest of the release candidate | 56 of 56 designs, no failure. No Total, interval or card number changes. The operating-point records (15), the two labels' "?" and the share links' version are the only changes |
| L1, L2, L3 | `browser9334.js`, `browser9334b.js`, `browser9334c.js`, `estimator.js`, `browser653.js`, the page part of `v9332_binned_nested_sim.js` | identical. `browser.json` takes the style names of 93.38's re-release ("CAP-style", "FDA-style", #744), which its stored copy predated. The L2 check: note 1 |

**The census (p), read entirely on 93.39.** Every one of the 8,988 pathways was walked on the minified build, and `tools/census_r937.py --round r939` filed the walk as round `r939`.
- **Against 93.38:**
  - 8,736 rows are identical in every field;
  - 252 differ only in the identifiers of the published result: the ordinal designs gain the key `ordinalPhaseFloorSource`;
  - every Total, card, label, unit, formula opening and methods opening is the same.
- **The study's checks all pass:**
  - fresh page: 45 of 45, a new random draw;
  - saved plans: 307 of 307 reopened, and 307 applied by the project tool;
  - hidden radios: 0 of 62 counted cases change the result;
  - correction note: 8 of 8;
  - design texts: 194 designs, identical apart from the version;
  - the readable build equals the minified build on 307 of 307 pathways.

**The paper.** Built again on the frozen release (`build/build.sh all`; `build/check.sh` passes every check). Against the paper regenerated on 93.38 (`reproduction-93.39/outputs-compared-with-93.38.md`), 111 of the 138 generated files are identical, 8 differ only in the release named and the archive DOI (the cover letter), and 19 differ in these places only:
- the manuscript: the number of test scripts (736 → 741) and reference 90, the archive at Zenodo (its title's release and its DOI);
- the supplement: the release named and the archive DOI in its two places.

Every figure has the same pixels. The paper regenerated on 93.38 had kept the archive of 93.37 in reference 90 and in the supplement: the script that made the 93.38 package changed the DOI only in the text and the cover letter. On 93.39 they name this release's archive (10.5281/zenodo.25314243), and `make_package_939.py` changes them too.

## The re-release of 2026-12-19

Release 93.39 was re-released on 2026-12-19 (tags `v93.390` and `v93.39` on `4e312cb6`; readable build `044fe4f6…`, compressed build `5a7b8228…`). Its changes move no number:
- #764: the typed decimal comma, the minimum-target icons, three wording errors, the manual's contents links, the tour's audio notice;
- #765, #762, #756, #755, #771 to #777: release notes, public addresses, the 404 page, the tour, copies opened as files, the site's icon links, retired code;
- #778 and #779: wording, and no development notes in the glossary or two formulas;
- #781: the explanation of a reader study's minimum;
- #780 and #782: English-identical phrases for the language pages.

The machine view of every design compared (the 60 designs of #749 and the designs of each ticket) is identical before and after, and the DM baselines (`DL_suite_v91_62.js`) pass. So the census and the studies were not run again. What reads the page whatever the change was measured on the re-released builds:
- **Study 653** (`browser653.js`): every value identical to the previous record; only the two builds' SHA-256 changed. `compare653.R` agrees (24 of 24 designs, every documentation example).
- **The freeze:** `make_manifest.sh v93.390`, then `verify_freeze.sh`: "the files are the frozen release".
- **Figure 1** (`capture_interface.js` on the frozen build): the three captures are pixel-identical to the committed ones (0 differing bytes). The cards are the same; the record names the new build.
- **The paper:** the manuscript's number of test scripts, 741 → 751 (the re-release adds EA664 to EA673). `build/build.sh manuscript` and `build/check.sh` pass every check.

## Notes

1. **The L2 simulation.** As on 93.38, the check runs the simulation at 200 studies, not the stored 20,000. N, n, the planned power and the planned size are identical, and the simulated power agrees with the stored one within Monte Carlo error (z = 0.02, −0.26, 0.24, 0.84, the same as on 93.38: the check's seed is fixed).
2. **Study g and the page function it calls.**
   - What failed: the registered script `interval_stability.js` reads each derived tile's number with the page function `_v9325_tileNumber`. #749's cleanup had removed it, since the page itself now reads typed records. The first 93.39 run therefore recorded no tile number (`source.tile` null), and its derived-card check could not hold in 4 of 19 designs.
   - The fix: the page keeps the function, unchanged (`hand-off-93-38-materials/749`, stage 5). The study was run again on that build.
   - The first run's draws, intervals and statuses were already identical to 93.38's.
3. **The fresh-page check** draws its 45 pathways at random on each run, so its index lists other pathways than 93.38's; each equals its walk reading.

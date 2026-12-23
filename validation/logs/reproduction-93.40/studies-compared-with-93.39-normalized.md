# Each study's run on 93.40 against its run on 93.39, provenance set aside

Provenance set aside in both files: the release (93.39 / 93.390 / 93.40 / 93.400), SHA-256 values, ISO dates and times, the run
and build keys of `tools/compare_repro.py` (times, durations, builds, versions) and `buildBytes`. Every remaining difference is listed.

| Study | File | Result |
|:--|:--|:--|
| b-reader-study-simulation | `scope-function-level-cells-min.json` | identical |
| b-reader-study-simulation | `scope-function-level-cells-src.json` | identical |
| b-reader-study-simulation | `scope-function-level-solve-min.json` | identical |
| b-reader-study-simulation | `scope-page-plans-min.json` | 4 difference(s) |
| b-reader-study-simulation | `scope-page-plans-src.json` | 4 difference(s) |
| c-weighted-kappa | `build-comparison.txt` | 88 difference(s) |
| c-weighted-kappa | `default-floors.json` | identical |
| c-weighted-kappa | `scope-values-enriched-minified-build.json` | identical |
| c-weighted-kappa | `scope-values-enriched.json` | identical |
| c-weighted-kappa | `scope-values-minified-build.json` | identical |
| c-weighted-kappa | `scope-values.json` | identical |
| c2-kappa-robustness | `drift-values.json` | identical |
| d-metric-tests | `code-verification.csv` | identical |
| d-metric-tests | `scope-ap-interval.json` | identical |
| d-metric-tests | `scope-values.json` | identical |
| d2-auprc-robustness | `scope-values.json` | identical |
| d3-auroc-robustness | `scope-values.json` | identical |
| e-imperfect-reference | `scope-values-source.json` | identical |
| e-imperfect-reference | `scope-values.json` | identical |
| g-interval-stability | `block-endpoints.csv` | identical |
| g-interval-stability | `builds.json` | identical |
| g-interval-stability | `derived-cards.csv` | identical |
| g-interval-stability | `endpoint-stability.csv` | identical |
| g-interval-stability | `headline.json` | 2 difference(s) |
| g-interval-stability | `interval-stability.csv` | 322 difference(s) |
| g-interval-stability | `parity.json` | 2 difference(s) |
| g-interval-stability | `status-accounting.csv` | identical |
| g-interval-stability | `status-reasons.csv` | identical |
| g-interval-stability | `summary.csv` | identical |
| g-interval-stability | `summary.md` | 53 difference(s) |
| g-interval-stability | `table.md` | 43 difference(s) |
| g-interval-stability | `unit-plan-draws.csv` | identical |
| g-interval-stability | `unresolved-branch-check.json` | identical |
| g-interval-stability | `tables/sup-interval-stability.md` | identical |
| g-interval-stability | `draws/assistive-reader.json` | identical |
| g-interval-stability | `draws/binned-ki67.json` | identical |
| g-interval-stability | `draws/cap-auroc.json` | identical |
| g-interval-stability | `draws/corr-calibration.json` | identical |
| g-interval-stability | `draws/corr-pearson.json` | identical |
| g-interval-stability | `draws/default-cap-imperfect.json` | identical |
| g-interval-stability | `draws/fda-mcc.json` | identical |
| g-interval-stability | `draws/fda-sesp.json` | identical |
| g-interval-stability | `draws/hybrid.json` | identical |
| g-interval-stability | `draws/multi-label.json` | identical |
| g-interval-stability | `draws/ordinal-gleason.json` | identical |
| g-interval-stability | `draws/periodic-er.json` | identical |
| g-interval-stability | `draws/periodic-prostate01.json` | identical |
| g-interval-stability | `draws/prognostic-prostate.json` | identical |
| g-interval-stability | `draws/prognostic-training.json` | identical |
| g-interval-stability | `draws/training-foundation.json` | identical |
| g-interval-stability | `draws/units-in-part-040-parts.json` | identical |
| g-interval-stability | `draws/units-in-part-040.json` | identical |
| g-interval-stability | `draws/units-in-part.json` | identical |
| k-clustered-units | `methods-text.txt` | identical |
| k-clustered-units | `scope-values.csv` | identical |
| k-clustered-units | `scope-values.json` | identical |
| k-clustered-units | `followup-566/plans-after.json` | identical |
| q-remaining-pathways | `build-comparison.csv` | identical |
| q-remaining-pathways | `hybrid-identities-minified.csv` | identical |
| q-remaining-pathways | `hybrid-identities.csv` | identical |
| q-remaining-pathways | `hybrid-prognostic-corrections-minified.csv` | identical |
| q-remaining-pathways | `hybrid-prognostic-corrections.csv` | identical |
| q-remaining-pathways | `scope-functions.json` | identical |
| q-remaining-pathways | `scope-values-minified.json` | 32 difference(s) |
| q-remaining-pathways | `scope-values.json` | 53 difference(s) |
| t-training-pathways | `builds-read.json` | identical |
| t-training-pathways | `defaults-minified.json` | identical |
| t-training-pathways | `defaults-readable.json` | identical |
| t-training-pathways | `figure-data.csv` | identical |
| t-training-pathways | `grid-scope-A.csv` | identical |
| t-training-pathways | `grid-scope-B.csv` | identical |
| t-training-pathways | `grid-scope-C.csv` | identical |
| t-training-pathways | `grid-scope-D.csv` | identical |
| t-training-pathways | `grid-scope-E.csv` | identical |
| t-training-pathways | `grid-scope-F.csv` | identical |
| t-training-pathways | `grid-scope-G.csv` | identical |
| t-training-pathways | `grid-scope.csv` | identical |
| t-training-pathways | `inputs-shown.json` | identical |
| t-training-pathways | `phase-contrasts.json` | 10 difference(s) |
| t-training-pathways | `planning-interval-defaults.json` | identical |
| t-training-pathways | `prognostic-training-cards.json` | identical |
| t-training-pathways | `sensitivity.csv` | identical |
| t-training-pathways | `stored-inputs-check.json` | 2 difference(s) |

## b-reader-study-simulation / `scope-page-plans-min.json`
- /plans[26]/formula: insert: ...C = 0.08 Floor constraint: N = max(N_formula = 31, NminMRMC [[]]× 2 classes = 20 × 2... -> [[= 20 per class ]]
- /plans[26]/formula: replace: ... constraint: N = max(N_formula = 31, NminMRMC × 2 classes = [[2]]0 × 2 = 40) = 40... -> [[4]]
- /plans[26]/formula: replace: ...nstraint: N = max(N_formula = 31, NminMRMC × 2 classes = 20 [[× 2 = 40]]) = 40... -> [[total]]
- /plans[26]/methods: replace: ...a bounded integer search of that power curve. After the per-[[unit]] floor the plan has ... -> [[class]]

## b-reader-study-simulation / `scope-page-plans-src.json`
- /plans[26]/formula: insert: ...C = 0.08 Floor constraint: N = max(N_formula = 31, NminMRMC [[]]× 2 classes = 20 × 2... -> [[= 20 per class ]]
- /plans[26]/formula: replace: ... constraint: N = max(N_formula = 31, NminMRMC × 2 classes = [[2]]0 × 2 = 40) = 40... -> [[4]]
- /plans[26]/formula: replace: ...nstraint: N = max(N_formula = 31, NminMRMC × 2 classes = 20 [[× 2 = 40]]) = 40... -> [[total]]
- /plans[26]/methods: replace: ...a bounded integer search of that power curve. After the per-[[unit]] floor the plan has ... -> [[class]]

## c-weighted-kappa / `build-comparison.txt`
- line 3: delete: ...eadable build: pathology-ai-sample-size-calculator.html, 10,[[09]]6,929 bytes, SHA-256... -> [[]]
- line 3: insert: ...able build: pathology-ai-sample-size-calculator.html, 10,096[[]],929 bytes, SHA-256 ... -> [[17]]
- line 3: replace: ...ble build: pathology-ai-sample-size-calculator.html, 10,096,[[929]] bytes, SHA-256 <SHA... -> [[686]]
- line 4: delete: ...minified build: index.html, [[5,83]]6,710 bytes, SHA-256... -> [[]]
- line 4: insert: ...minified build: index.html, 5,836,[[]]710 bytes, SHA-256 <... -> [[28]]
- line 4: replace: ...minified build: index.html, 5,836,7[[1]]0 bytes, SHA-256 <SH... -> [[,47]]
- line 7: delete: ... power 0.81965, type I error 0.0236, looks 2; planner clock [[1]]407 ms / 1470 ms: id... -> [[]]
- line 7: replace: ...ower 0.81965, type I error 0.0236, looks 2; planner clock 14[[07]] ms / 1470 ms: ident... -> [[559]]
- line 7: insert: ...1965, type I error 0.0236, looks 2; planner clock 1407 ms / [[]]1470 ms: identical v... -> [[356]]
- line 7: delete: ...965, type I error 0.0236, looks 2; planner clock 1407 ms / 1[[470]] ms: identical value... -> [[]]
- line 8: replace: ... power 0.9116, type I error 0.02315, looks 1; planner clock [[20]]16 ms / 1487 ms: ide... -> [[43]]
- line 8: replace: ...wer 0.9116, type I error 0.02315, looks 1; planner clock 201[[6]] ms / 1487 ms: ident... -> [[4]]
- line 8: insert: ...116, type I error 0.02315, looks 1; planner clock 2016 ms / [[]]1487 ms: identical v... -> [[3]]
- line 8: replace: ...16, type I error 0.02315, looks 1; planner clock 2016 ms / 1[[487]] ms: identical value... -> [[16]]
- line 9: insert: ...power 0.91035, type I error 0.02255, looks 1; planner clock [[]]1030 ms / 1468 ms: i... -> [[3]]
- line 9: replace: ...ower 0.91035, type I error 0.02255, looks 1; planner clock 1[[030]] ms / 1468 ms: ident... -> [[95]]
- line 9: replace: ...035, type I error 0.02255, looks 1; planner clock 1030 ms / [[146]]8 ms: identical valu... -> [[2]]
- line 9: insert: ... type I error 0.02255, looks 1; planner clock 1030 ms / 1468[[]] ms: identical value... -> [[99]]
- line 10: delete: ..., power 0.8194, type I error 0.0239, looks 2; planner clock [[2]]568 ms / 3505 ms: id... -> [[]]
- line 10: insert: ...power 0.8194, type I error 0.0239, looks 2; planner clock 25[[]]68 ms / 3505 ms: ide... -> [[84]]
- line 10: delete: ...ower 0.8194, type I error 0.0239, looks 2; planner clock 256[[8]] ms / 3505 ms: ident... -> [[]]
- line 10: insert: ...8194, type I error 0.0239, looks 2; planner clock 2568 ms / [[]]3505 ms: identical v... -> [[58]]
- line 10: delete: ...194, type I error 0.0239, looks 2; planner clock 2568 ms / 3[[50]]5 ms: identical valu... -> [[]]
- line 11: replace: ..., power 0.8092, type I error 0.0197, looks 1; planner clock [[1]]608 ms / 2538 ms: id... -> [[3]]
- line 11: replace: ...ower 0.8092, type I error 0.0197, looks 1; planner clock 160[[8]] ms / 2538 ms: ident... -> [[7]]
- line 11: insert: ...8092, type I error 0.0197, looks 1; planner clock 1608 ms / [[]]2538 ms: identical v... -> [[4]]
- line 11: replace: ...92, type I error 0.0197, looks 1; planner clock 1608 ms / 25[[38]] ms: identical value... -> [[0]]
- line 12: replace: ...power 0.8066, type I error 0.022725, looks 1; planner clock [[1]]779 ms / 1472 ms: id... -> [[3]]
- line 12: replace: ...wer 0.8066, type I error 0.022725, looks 1; planner clock 17[[79]] ms / 1472 ms: ident... -> [[50]]
- line 12: replace: ...66, type I error 0.022725, looks 1; planner clock 1779 ms / [[1472]] ms: identical value... -> [[3500]]

## g-interval-stability / `headline.json`
- /page_run_500_seconds/max: 25.159 -> 81.017
- /page_run_500_seconds/median: 3.211 -> 13.196

## g-interval-stability / `interval-stability.csv`
- line 2: replace: ...386.35674469588895,576.4975066266471,all draws,500,0,0,0,ok,[[1]].128,"the page's own... -> [[3]]
- line 2: delete: ...6.35674469588895,576.4975066266471,all draws,500,0,0,0,ok,1.[[1]]28,"the page's own 5... -> [[]]
- line 2: replace: ...35674469588895,576.4975066266471,all draws,500,0,0,0,ok,1.12[[8]],"the page's own 500... -> [[46]]
- line 3: replace: ...84.94986908446856,560.0052474100062,all draws,5000,0,0,0,ok,[[8]].060400012969971,"th... -> [[26]]
- line 3: insert: ....94986908446856,560.0052474100062,all draws,5000,0,0,0,ok,8.[[]]060400012969971,"the... -> [[979]]
- line 3: delete: ...94986908446856,560.0052474100062,all draws,5000,0,0,0,ok,8.0[[6040001296]]9971,"the Total's dr... -> [[]]
- line 3: replace: ...56,560.0052474100062,all draws,5000,0,0,0,ok,8.0604000129699[[71]],"the Total's draws ... -> [[994659425]]
- line 4: replace: ...386.99297349039693,565.1127781299725,all draws,500,0,0,0,ok,[[0]].8192399997711182,"t... -> [[3]]
- line 4: replace: ...6.99297349039693,565.1127781299725,all draws,500,0,0,0,ok,0.[[8192]]399997711182,"the To... -> [[5]]
- line 4: delete: ...7349039693,565.1127781299725,all draws,500,0,0,0,ok,0.819239[[999771118]]2,"the Total's draws... -> [[]]
- line 5: replace: ...383.4001692039229,556.8192257177717,all draws,5000,0,0,0,ok,[[8]].192399997711181,"th... -> [[35]]
- line 5: replace: ...3.4001692039229,556.8192257177717,all draws,5000,0,0,0,ok,8.[[1]]92399997711181,"the ... -> [[3]]
- line 5: delete: ...001692039229,556.8192257177717,all draws,5000,0,0,0,ok,8.192[[399997711181]],"the Total's draws ... -> [[]]
- line 7: insert: ...,728.5882328452113,933.3800094278204,all draws,500,0,0,0,ok,[[]]1.136,"the page's ow... -> [[3.76]]
- line 7: delete: ...728.5882328452113,933.3800094278204,all draws,500,0,0,0,ok,1[[.136]],"the page's own 500... -> [[]]
- line 8: replace: ...732.1665355276934,926.3459326453682,all draws,5000,0,0,0,ok,[[9]].72029999923706,"the... -> [[40]]
- line 8: replace: ...2.1665355276934,926.3459326453682,all draws,5000,0,0,0,ok,9.[[7202]]9999923706,"the Tota... -> [[5581]]
- line 8: delete: ...5276934,926.3459326453682,all draws,5000,0,0,0,ok,9.72029999[[92]]3706,"the Total's dr... -> [[]]
- line 8: replace: ...6934,926.3459326453682,all draws,5000,0,0,0,ok,9.72029999923[[706]],"the Total's draws ... -> [[13354]]
- line 9: replace: ...,727.5306149303094,927.1196887390353,all draws,500,0,0,0,ok,[[0]].9235700002670288,"t... -> [[3]]
- line 9: delete: ...27.5306149303094,927.1196887390353,all draws,500,0,0,0,ok,0.[[92]]35700002670288,"the ... -> [[]]
- line 9: replace: ...5306149303094,927.1196887390353,all draws,500,0,0,0,ok,0.923[[5700002670288]],"the Total's draws ... -> [[31]]
- line 10: replace: ...732.0542544158448,930.3609359901636,all draws,5000,0,0,0,ok,[[9]].235700002670288,"th... -> [[33]]
- line 10: delete: ...2.0542544158448,930.3609359901636,all draws,5000,0,0,0,ok,9.[[2]]35700002670288,"the ... -> [[]]
- line 10: replace: ...0542544158448,930.3609359901636,all draws,5000,0,0,0,ok,9.23[[5700002670288]],"the Total's draws ... -> [[1]]
- line 12: replace: ...346.76437090703746,964.4860051665602,all draws,500,0,0,0,ok,[[25]].159,"the page's own... -> [[81]]
- line 12: insert: ....76437090703746,964.4860051665602,all draws,500,0,0,0,ok,25.[[]]159,"the page's own ... -> [[0]]
- line 12: replace: ...76437090703746,964.4860051665602,all draws,500,0,0,0,ok,25.1[[59]],"the page's own 500... -> [[7]]
- line 13: insert: ...48.73922235521394,953.6126265148457,all draws,5000,0,0,0,ok,[[]]42.265099996566775,"... -> [[12]]
- line 13: delete: ...8.73922235521394,953.6126265148457,all draws,5000,0,0,0,ok,4[[2]].265099996566775,"th... -> [[]]

## g-interval-stability / `parity.json`
- /worker5000[0]/secondsAfterSetup: 8.684 -> 40.847
- /worker5000[1]/secondsAfterSetup: 43.784 -> 234.653

## g-interval-stability / `summary.md`
- line 17: replace: ...(default page (Se/Sp, CAP-style, imperfect reference) after [[9]] s; continuous binne... -> [[10]]
- line 17: replace: ... s; continuous binned agreement (Ki-67 breast preset) after [[1]]2 s; Hybrid workflow... -> [[4]]
- line 17: replace: ...ent (Ki-67 breast preset) after 12 s; Hybrid workflow after [[2]]5 s; Assistive reade... -> [[1]]
- line 17: insert: ...t (Ki-67 breast preset) after 12 s; Hybrid workflow after 25[[]] s; Assistive reader... -> [[1]]
- line 17: replace: ...; Hybrid workflow after 25 s; Assistive reader study after 1[[9]] s; objects in a par... -> [[47]]
- line 17: replace: ...19 s; objects in a part, within-part correlation 0.10 after [[14]] s; objects in a par... -> [[75]]
- line 17: replace: ...14 s; objects in a part, within-part correlation 0.40 after [[14]] s; objects in a par... -> [[57]]
- line 17: replace: ... two parts per patient (part-level design effect 1.5) after [[17]] s).... -> [[54]]
- line 175: replace: ... Se/Sp, CAP-style, imperfect reference (default page) | 5 | [[1]] | 8 | measured over... -> [[3]]
- line 175: replace: ...Sp, CAP-style, imperfect reference (default page) | 5 | 1 | [[8]] | measured over 5,0... -> [[27]]
- line 176: replace: ...| Se/Sp, FDA-style | 3 | [[1]] | 10 | measured ove... -> [[4]]
- line 176: insert: ...| Se/Sp, FDA-style | 3 | 1 | [[]]10 | measured over 5... -> [[4]]
- line 176: delete: ...| Se/Sp, FDA-style | 3 | 1 | 1[[0]] | measured over 5,0... -> [[]]
- line 177: replace: ...| MCC, FDA-style | 3 | [[25]] | 42 | measured ove... -> [[81]]
- line 177: insert: ...| MCC, FDA-style | 3 | 25 | [[]]42 | measured over 5... -> [[12]]
- line 177: delete: ...| MCC, FDA-style | 3 | 25 | 4[[2]] | measured over 5,0... -> [[]]
- line 178: replace: ...| AUROC, CAP-style, gold reference | 2 | [[1]] | 8 | measured over... -> [[2]]
- line 178: replace: ...| AUROC, CAP-style, gold reference | 2 | 1 | [[8]] | measured over 5,0... -> [[34]]
- line 179: replace: ...| Multi-label Se/Sp (page defaults) | 5 | [[1]] | 9 | measured over... -> [[5]]
- line 179: replace: ...| Multi-label Se/Sp (page defaults) | 5 | 1 | [[9]] | measured over 5,0... -> [[32]]
- line 180: insert: ...| Ordinal weighted kappa (Gleason preset) | 2 | [[]]3 | 10 | measured ov... -> [[1]]
- line 180: replace: ...| Ordinal weighted kappa (Gleason preset) | 2 | 3 | [[10]] | measured over 5,0... -> [[47]]
- line 181: replace: ...| Continuous binned agreement (Ki-67 breast preset) | 3 | [[5]] | 36 | measured ove... -> [[16]]
- line 181: replace: ...Continuous binned agreement (Ki-67 breast preset) | 3 | 5 | [[36]] | measured over 5,0... -> [[112]]
- line 182: replace: ...| Continuous, Pearson correlation | 2 | [[3]] | 7 | measured over... -> [[9]]
- line 182: replace: ...| Continuous, Pearson correlation | 2 | 3 | [[7]] | measured over 5,0... -> [[26]]
- line 183: replace: ...| Continuous, calibration and R² | 3 | [[1]] | 12 | measured ove... -> [[2]]
- line 183: delete: ...| Continuous, calibration and R² | 3 | 1 | [[1]]2 | measured over 5,... -> [[]]
- line 183: insert: ...| Continuous, calibration and R² | 3 | 1 | 12[[]] | measured over 5,0... -> [[9]]
- line 184: delete: ...| Prognostic validation (prostate preset) | 7 | [[1]]3 | 33 | measured ov... -> [[]]

## g-interval-stability / `table.md`
- line 63: replace: ... Se/Sp, CAP-style, imperfect reference (default page) | 5 | [[1]] | 8 | measured over... -> [[3]]
- line 63: replace: ...Sp, CAP-style, imperfect reference (default page) | 5 | 1 | [[8]] | measured over 5,0... -> [[27]]
- line 64: replace: ...| Se/Sp, FDA-style | 3 | [[1]] | 10 | measured ove... -> [[4]]
- line 64: insert: ...| Se/Sp, FDA-style | 3 | 1 | [[]]10 | measured over 5... -> [[4]]
- line 64: delete: ...| Se/Sp, FDA-style | 3 | 1 | 1[[0]] | measured over 5,0... -> [[]]
- line 65: replace: ...| MCC, FDA-style | 3 | [[25]] | 42 | measured ove... -> [[81]]
- line 65: insert: ...| MCC, FDA-style | 3 | 25 | [[]]42 | measured over 5... -> [[12]]
- line 65: delete: ...| MCC, FDA-style | 3 | 25 | 4[[2]] | measured over 5,0... -> [[]]
- line 66: replace: ...| AUROC, CAP-style, gold reference | 2 | [[1]] | 8 | measured over... -> [[2]]
- line 66: replace: ...| AUROC, CAP-style, gold reference | 2 | 1 | [[8]] | measured over 5,0... -> [[34]]
- line 67: replace: ...| Multi-label Se/Sp (page defaults) | 5 | [[1]] | 9 | measured over... -> [[5]]
- line 67: replace: ...| Multi-label Se/Sp (page defaults) | 5 | 1 | [[9]] | measured over 5,0... -> [[32]]
- line 68: insert: ...| Ordinal weighted kappa (Gleason preset) | 2 | [[]]3 | 10 | measured ov... -> [[1]]
- line 68: replace: ...| Ordinal weighted kappa (Gleason preset) | 2 | 3 | [[10]] | measured over 5,0... -> [[47]]
- line 69: replace: ...| Continuous binned agreement (Ki-67 breast preset) | 3 | [[5]] | 36 | measured ove... -> [[16]]
- line 69: replace: ...Continuous binned agreement (Ki-67 breast preset) | 3 | 5 | [[36]] | measured over 5,0... -> [[112]]
- line 70: replace: ...| Continuous, Pearson correlation | 2 | [[3]] | 7 | measured over... -> [[9]]
- line 70: replace: ...| Continuous, Pearson correlation | 2 | 3 | [[7]] | measured over 5,0... -> [[26]]
- line 71: replace: ...| Continuous, calibration and R² | 3 | [[1]] | 12 | measured ove... -> [[2]]
- line 71: delete: ...| Continuous, calibration and R² | 3 | 1 | [[1]]2 | measured over 5,... -> [[]]
- line 71: insert: ...| Continuous, calibration and R² | 3 | 1 | 12[[]] | measured over 5,0... -> [[9]]
- line 72: delete: ...| Prognostic validation (prostate preset) | 7 | [[1]]3 | 33 | measured ov... -> [[]]
- line 72: insert: ...| Prognostic validation (prostate preset) | 7 | 13[[]] | 33 | measured ove... -> [[7]]
- line 72: replace: ...| Prognostic validation (prostate preset) | 7 | 13 | [[33]] | measured over 5,0... -> [[102]]
- line 73: replace: ...| Assistive reader study, Se/Sp, six readers | 9 | [[19]] | 36 | measured ove... -> [[48]]
- line 73: replace: ...| Assistive reader study, Se/Sp, six readers | 9 | 19 | [[36]] | measured over 5,0... -> [[128]]
- line 74: replace: ...| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | [[25]] | 43 | measured ove... -> [[71]]
- line 74: insert: ...| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 25 | [[]]43 | measured over 5... -> [[16]]
- line 74: delete: ...| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 25 | 4[[3]] | measured over 5,0... -> [[]]
- line 75: replace: ...| Fine-tuning of a pathology foundation model | 4 | [[1]] | 7 | measured over... -> [[2]]

## q-remaining-pathways / `scope-values-minified.json`
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2a-loa-fda-default/scalars/_o9binExplainerKey: only in new
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainerKey: only in new
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainerKey: only in new
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2d-bias-cap-default/scalars/_o9binExplainerKey: only in new
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainerKey: only in new
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainerKey: only in new
- /q4i-sp-binned-default-precision/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q4i-sp-binned-default-precision/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q4i-sp-binned-default-precision/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q4i-sp-binned-default-precision/scalars/_o9binExplainerKey: only in new
- /q4k-sp-bin-loa-fda/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q4k-sp-bin-loa-fda/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]

## q-remaining-pathways / `scope-values.json`
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2a-loa-fda-default/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2a-loa-fda-default/scalars/_o9binExplainerKey: only in new
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2b-loa-fda-sigma4-power80/scalars/_o9binExplainerKey: only in new
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2c-loa-fda-mu0-tol8/scalars/_o9binExplainerKey: only in new
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2d-bias-cap-default/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2d-bias-cap-default/scalars/_o9binExplainerKey: only in new
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]
- /q2e-bias-cap-sigma5-W1.5/scalars/_o9binExplainerKey: only in new
- /q3-hybrid-corr-fda/methods: insert: ...I (4,392 reads) and the other 366 are scored by the AI alone[[]] [95% uncertainty in... -> [[;]]
- /q3-hybrid-corr-fda/methods: replace: ... (4,392 reads) and the other 366 are scored by the AI alone [[[]]95% uncertainty inte... -> [[a first-order (delta-method) approximation to the ]]
- /q3-hybrid-corr-fda/methods: replace: ...er 366 are scored by the AI alone [95% uncertainty interval [[c]]omputing…]. Calculat... -> [[has l]]
- /q3-hybrid-corr-fda/methods: insert: ... 366 are scored by the AI alone [95% uncertainty interval co[[]]mputing…]. Calculati... -> [[wer li]]
- /q3-hybrid-corr-fda/methods: insert: ...366 are scored by the AI alone [95% uncertainty interval com[[]]puting…]. Calculatio... -> [[it 141 and no finite upper limit (Oehlert 1992); it moves one in]]
- /q3-hybrid-corr-fda/methods: insert: ... are scored by the AI alone [95% uncertainty interval comput[[]]ing…]. Calculations ... -> [[ at a time, and the simulation that replaces it draws the ]]
- /q3-hybrid-corr-fda/methods: replace: ...re scored by the AI alone [95% uncertainty interval computin[[g…]]]. Calculations were ... -> [[puts jointly]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-[[class]] minimum × N?</stron... -> [[bin]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...<strong>Why is total cohort &gt; per-class minimum × [[N]]?</strong> The <em>p... -> [[K]]
- /q4h-sp-binned-tolerance/scalars/_o9binExplainer: replace: ...tal cohort &gt; per-class minimum × N?</strong> The <em>per-[[class]] minimum</em> is the... -> [[bin]]

## t-training-pathways / `phase-contrasts.json`
- [29]/cards/Achievable power: only in old
- [29]/methods: delete: ...of 7,688 patients (largest expected per-stratum events: 526)[[;]] a first-order (delt... -> [[]]
- [29]/methods: replace: ... 7,688 patients (largest expected per-stratum events: 526); [[a first-order (delta-method) approximation to the ]]95% uncertainty inte... -> [[[]]
- [29]/methods: replace: ...delta-method) approximation to the 95% uncertainty interval [[is 4,807 – 28,338 (Oehlert 1992); it ]]moves one input at a... -> [[co]]
- [29]/methods: delete: ... uncertainty interval is 4,807 – 28,338 (Oehlert 1992); it m[[oves one in]]put at a time, so it... -> [[]]
- [29]/methods: delete: ...nterval is 4,807 – 28,338 (Oehlert 1992); it moves one input[[ at a time, so it can understate the spread where two ]]inputs bind together... -> [[]]
- [29]/methods: delete: ...nput at a time, so it can understate the spread where two in[[puts bind to]]gether, and the simu... -> [[]]
- [29]/methods: replace: ...e, so it can understate the spread where two inputs bind tog[[ether, and the simulation that replaces it draws them jointly]]. Calculations were ... -> [[…]]]
- [29]/methods: delete: ...ation. Stat Med. 2006;25(4):559-573. doi:10.1002/sim.2324. O[[ehlert GW. A note on the delta method. Am Stat. 1992;46(1):27-29. doi:10.1080/00031305.1992.10475842. O]]vergaard M, Parner E... -> [[]]
- [44]/cards/Achievable power: only in old

## t-training-pathways / `stored-inputs-check.json`
- /stored_reads: replace: ...git revision [[6f33]]ee3a... -> [[b]]
- /stored_reads: replace: ...git revision 6f33e[[e3a]]... -> [[47b002]]

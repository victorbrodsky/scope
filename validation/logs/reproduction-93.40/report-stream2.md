# The validation package measured again on 93.40, compared with the stored 93.36 values

46 files compared: 1 identical (provenance aside), 0 with only the intended changes of 93.40, 45 with other differences; 4 provenance-only or new files not compared.

| File | Result | Unexpected differences |
|:--|:--|--:|
| `tables/sup-interval-stability.md` | DIFFERS | 2 |
| `validation/g-interval-stability/results/builds.json` | DIFFERS | 2 |
| `validation/g-interval-stability/results/derived-cards.csv` | DIFFERS | 954 |
| `validation/g-interval-stability/results/draws/assistive-reader.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/binned-ki67.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/cap-auroc.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/corr-calibration.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/corr-pearson.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/default-cap-imperfect.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/fda-mcc.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/fda-sesp.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/hybrid.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/multi-label.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/ordinal-gleason.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/periodic-er.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/periodic-prostate01.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/prognostic-prostate.json` | DIFFERS | 70 |
| `validation/g-interval-stability/results/draws/prognostic-training.json` | DIFFERS | 79 |
| `validation/g-interval-stability/results/draws/training-foundation.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/units-in-part-040-parts.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/units-in-part-040.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/draws/units-in-part.json` | DIFFERS | 1 |
| `validation/g-interval-stability/results/headline.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/interval-stability.csv` | identical (provenance aside) | 0 |
| `validation/g-interval-stability/results/parity.json` | DIFFERS | 2 |
| `validation/g-interval-stability/results/status-accounting.csv` | DIFFERS | 8 |
| `validation/g-interval-stability/results/summary.csv` | DIFFERS | 2 |
| `validation/g-interval-stability/results/table.md` | DIFFERS | 42 |
| `validation/g-interval-stability/results/unresolved-branch-check.json` | DIFFERS | 2 |
| `validation/g-interval-stability/summary.md` | DIFFERS | 54 |
| `validation/t-training-pathways/results/builds-read.json` | DIFFERS | 7 |
| `validation/t-training-pathways/results/defaults-minified.json` | DIFFERS | 48 |
| `validation/t-training-pathways/results/defaults-readable.json` | DIFFERS | 48 |
| `validation/t-training-pathways/results/grid-scope-A.csv` | DIFFERS | 160 |
| `validation/t-training-pathways/results/grid-scope-B.csv` | DIFFERS | 96 |
| `validation/t-training-pathways/results/grid-scope-C.csv` | DIFFERS | 48 |
| `validation/t-training-pathways/results/grid-scope-D.csv` | DIFFERS | 12 |
| `validation/t-training-pathways/results/grid-scope-E.csv` | DIFFERS | 28 |
| `validation/t-training-pathways/results/grid-scope-F.csv` | DIFFERS | 40 |
| `validation/t-training-pathways/results/grid-scope-G.csv` | DIFFERS | 32 |
| `validation/t-training-pathways/results/grid-scope.csv` | DIFFERS | 416 |
| `validation/t-training-pathways/results/inputs-shown.json` | DIFFERS | 24 |
| `validation/t-training-pathways/results/phase-contrasts.json` | DIFFERS | 154 |
| `validation/t-training-pathways/results/planning-interval-defaults.json` | DIFFERS | 4 |
| `validation/t-training-pathways/results/prognostic-training-cards.json` | DIFFERS | 1176 |
| `validation/t-training-pathways/results/stored-inputs-check.json` | DIFFERS | 5 |

## `development-notes/publication-93.40/tables/sup-interval-stability.md`
- -SE, standard error; Se, sensitivity; Sp, specificity; MCC, Matthews correlation coefficient; AUROC, area under the receiver operating characteristic curve. The total is shown as the page displays it. Where the card shows the counts of its 
- +SE, standard error; Se, sensitivity; Sp, specificity; MCC, Matthews correlation coefficient; AUROC, area under the receiver operating characteristic curve. The total is shown as the page displays it. Where the card shows the counts of its 

## `development-notes/publication-93.40/validation/g-interval-stability/results/builds.json`
- /files/index.html: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- /files/pathology-ai-sample-size-calculator.html: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"

## `development-notes/publication-93.40/validation/g-interval-stability/results/derived-cards.csv`
- 158 rows (93.36) vs 156 (93.40)
- row 70, card: minEventsCIValue -> epvAchievedCIValue
- row 70, card_name: minimum total events -> events per variable achieved
- row 70, printed: 644 – unbounded -> 82.9 – unbounded
- row 70, rule: c: own percentiles of n_events_min, nearest whole number -> c: own percentiles of epv_achieved, one decimal
- row 70, quantity: n_events_min -> epv_achieved
- row 70, expected: 644 – unbounded -> 82.9 – unbounded
- row 70, expected_lower_unrounded: 644 -> 82.86587235736667
- row 70, record_key: minEvents -> epvAchieved
- row 70, record_lower: 644 -> 82.86587235736667
- row 71, card: epvAchievedCIValue -> nOERatioCIValue
- row 71, card_name: events per variable achieved -> events for the O/E ratio
- row 71, printed: 82.9 – unbounded -> 280 – unbounded
- row 71, rule: c: own percentiles of epv_achieved, one decimal -> c: own percentiles of n_events_oe_ratio, nearest whole number
- row 71, quantity: epv_achieved -> n_events_oe_ratio
- row 71, expected: 82.9 – unbounded -> 280 – unbounded
- row 71, expected_lower_unrounded: 82.86587235736667 -> 280
- row 71, record_key: epvAchieved -> nOERatio
- row 71, record_lower: 82.86587235736667 -> 280
- row 72, card: nOERatioCIValue -> nEventsNiCIValue
- row 72, card_name: events for the O/E ratio -> events for the NI test
- row 72, printed: 280 – unbounded -> 82 – unbounded
- row 72, rule: c: own percentiles of n_events_oe_ratio, nearest whole number -> c: own percentiles of n_events_ni, nearest whole number
- row 72, quantity: n_events_oe_ratio -> n_events_ni
- row 72, expected: 280 – unbounded -> 82 – unbounded
- row 72, expected_lower_unrounded: 280 -> 82
- row 72, record_key: nOERatio -> nEventsNi
- row 72, record_lower: 280 -> 82
- row 73, card: nEventsNiCIValue -> achievablePowerCIValue
- row 73, card_name: events for the NI test -> achievable power
- row 73, printed: 82 – unbounded -> ≤ 0.020 – ≥ 0.999
- row 73, rule: c: own percentiles of n_events_ni, nearest whole number -> not a count (recorded, not checked)
- row 73, quantity: n_events_ni -> 
- row 73, expected: 82 – unbounded -> 
- row 73, expected_lower_unrounded: 82 -> 
- row 73, expected_upper_unrounded: Inf -> 
- row 73, printed_equals_rule: true -> 
- row 73, record_key: nEventsNi -> 
- row 73, record_lower: 82 -> 
- row 73, record_upper: Infinity -> 

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/assistive-reader.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/binned-ki67.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/cap-auroc.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/corr-calibration.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/corr-pearson.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/default-cap-imperfect.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/fda-mcc.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/fda-sesp.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/hybrid.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/multi-label.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/ordinal-gleason.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/periodic-er.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/periodic-prostate01.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/prognostic-prostate.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- /derived/cards: 11 items (93.36) vs 10 (93.40)
- /derived/cards[3]/id: "minEventsCIValue" -> "epvAchievedCIValue"
- /derived/cards[3]/onTotal: false -> true
- /derived/cards[3]/own/card: "minEventsCard" -> "epvAchievedCard"
- /derived/cards[3]/own/decimals: 0 -> 1
- /derived/cards[3]/own/key: "n_events_min" -> "epv_achieved"
- /derived/cards[3]/own/record: "minEvents" -> "epvAchieved"
- /derived/cards[3]/record/lo: 644 -> 82.86587235736667
- /derived/cards[3]/record/point: 712 -> 471.1262600000001
- /derived/cards[3]/recordKey: "minEvents" -> "epvAchieved"
- /derived/cards[3]/source/id: "minEventsValue" -> "epvAchievedValue"
- /derived/cards[3]/source/n: 712 -> 210.1
- /derived/cards[3]/source/text: "712 \u21ddWhy you see \u201c\u21dd\u201d: 712 is the minimum number of events the analysis requires, the binding events criterion (the larger of the events-per -> "210.1"
- /derived/cards[3]/source/tile: 2567 -> 210.1
- /derived/cards[3]/text: "644 \u2013 unbounded" -> "82.9 \u2013 unbounded"
- /derived/cards[4]/id: "epvAchievedCIValue" -> "nOERatioCIValue"
- /derived/cards[4]/onTotal: true -> false
- /derived/cards[4]/own/card: "epvAchievedCard" -> "nOERatioCard"
- /derived/cards[4]/own/decimals: 1 -> 0
- /derived/cards[4]/own/key: "epv_achieved" -> "n_events_oe_ratio"
- /derived/cards[4]/own/record: "epvAchieved" -> "nOERatio"
- /derived/cards[4]/record/lo: 82.86587235736667 -> 280
- /derived/cards[4]/record/point: 471.1262600000001 -> 307
- /derived/cards[4]/recordKey: "epvAchieved" -> "nOERatio"
- /derived/cards[4]/source/id: "epvAchievedValue" -> "nOERatioValue"
- /derived/cards[4]/source/n: 210.1 -> 307
- /derived/cards[4]/source/text: "210.1" -> "307"
- /derived/cards[4]/source/tile: 210.1 -> 307
- /derived/cards[4]/text: "82.9 \u2013 unbounded" -> "280 \u2013 unbounded"
- /derived/cards[5]/id: "nOERatioCIValue" -> "nEventsNiCIValue"
- /derived/cards[5]/own/card: "nOERatioCard" -> "nEventsNiCard"
- /derived/cards[5]/own/key: "n_events_oe_ratio" -> "n_events_ni"
- /derived/cards[5]/own/record: "nOERatio" -> "nEventsNi"
- /derived/cards[5]/record/lo: 280 -> 82
- /derived/cards[5]/record/point: 307 -> 297
- /derived/cards[5]/recordKey: "nOERatio" -> "nEventsNi"
- /derived/cards[5]/source/id: "nOERatioValue" -> "nEventsNiValue"
- /derived/cards[5]/source/n: 307 -> 297
- /derived/cards[5]/source/text: "307" -> "297"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/prognostic-training.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- /derived/cards: 10 items (93.36) vs 9 (93.40)
- /derived/cards[2]/id: "minEventsCIValue" -> "epvAchievedCIValue"
- /derived/cards[2]/onTotal: false -> true
- /derived/cards[2]/own/card: "minEventsCard" -> "epvAchievedCard"
- /derived/cards[2]/own/decimals: 0 -> 1
- /derived/cards[2]/own/key: "n_events_min" -> "epv_achieved"
- /derived/cards[2]/own/record: "minEvents" -> "epvAchieved"
- /derived/cards[2]/record/hi: 200 -> 20.042769796582817
- /derived/cards[2]/record/lo: 200 -> 20.003874965840833
- /derived/cards[2]/record/point: 200 -> 20.00625
- /derived/cards[2]/recordKey: "minEvents" -> "epvAchieved"
- /derived/cards[2]/source/id: "minEventsValue" -> "epvAchievedValue"
- /derived/cards[2]/source/n: 200 -> 20
- /derived/cards[2]/source/text: "200" -> "20.0"
- /derived/cards[2]/source/tile: 200 -> 20
- /derived/cards[2]/text: "200 \u2013 200" -> "20.0 \u2013 20.0"
- /derived/cards[3]/id: "epvAchievedCIValue" -> "followUpCommitmentCIValue"
- /derived/cards[3]/own: {"key": "epv_achieved", "record": "epvAchieved", "decimals": 1, "card": "epvAchievedCard"} -> null
- /derived/cards[3]/record/hi: 20.042769796582817 -> 41310
- /derived/cards[3]/record/lo: 20.003874965840833 -> 18760
- /derived/cards[3]/record/method: "input_perturbation_mc_v93_07_exact" -> "planning_interval_total_times_T_v93_36"
- /derived/cards[3]/record/point: 20.00625 -> 26250
- /derived/cards[3]/recordKey: "epvAchieved" -> "followUpCommitment"
- /derived/cards[3]/source/id: "epvAchievedValue" -> "followUpCommitmentValue"
- /derived/cards[3]/source/n: 20 -> 26250
- /derived/cards[3]/source/text: "20.0" -> "26,250"
- /derived/cards[3]/source/tile: 20 -> 26250
- /derived/cards[3]/text: "20.0 \u2013 20.0" -> "18,760 \u2013 41,310"
- /derived/cards[4]/id: "followUpCommitmentCIValue" -> "trainingNonEventsCIValue"
- /derived/cards[4]/own: null -> {"key": "_v9336_trainNonEv", "record": "trainingNonEvents", "decimals": 0, "card": "trainingNonEventsCard"}
- /derived/cards[4]/record/hi: 41310 -> 3835
- /derived/cards[4]/record/lo: 18760 -> 1645
- /derived/cards[4]/record/method: "planning_interval_total_times_T_v93_36" -> "input_perturbation_mc_v93_07_exact"
- /derived/cards[4]/record/point: 26250 -> 2385
- /derived/cards[4]/recordKey: "followUpCommitment" -> "trainingNonEvents"
- /derived/cards[4]/source/id: "followUpCommitmentValue" -> "trainingNonEventsValue"
- /derived/cards[4]/source/n: 26250 -> 2385
- /derived/cards[4]/source/text: "26,250" -> "2,385"
- /derived/cards[4]/source/tile: 26250 -> 2385

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/training-foundation.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/units-in-part-040-parts.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/units-in-part-040.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/draws/units-in-part.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/results/headline.json`
- /derived_cards/checked: 131 -> 129
- /derived_cards/own_percentiles: 16 -> 14
- /derived_cards/printed_equal: 131 -> 129
- /derived_cards/records_compared: 66 -> 64
- /derived_cards/records_equal: 66 -> 64
- /page_run_500_seconds/max: 65.309 -> 81.017
- /page_run_500_seconds/median: 9.224 -> 13.196

## `development-notes/publication-93.40/validation/g-interval-stability/results/parity.json`
- /worker5000[0]/secondsAfterSetup: 18.851 -> 40.847
- /worker5000[1]/secondsAfterSetup: 94.501 -> 234.653

## `development-notes/publication-93.40/validation/g-interval-stability/results/status-accounting.csv`
- row 11, derived_cards_checked: 15 -> 14
- row 11, derived_cards_printed_equal: 15 -> 14
- row 11, derived_records_compared: 7 -> 6
- row 11, derived_records_equal: 7 -> 6
- row 15, derived_cards_checked: 13 -> 12
- row 15, derived_cards_printed_equal: 13 -> 12
- row 15, derived_records_compared: 7 -> 6
- row 15, derived_records_equal: 7 -> 6

## `development-notes/publication-93.40/validation/g-interval-stability/results/summary.csv`
- row 31, note: draws by state, pooled 10,000: 9,651 finite, 349 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 482 / 1 -> draws by state, pooled 10,000: 9,651 finite, 349 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 482 / 1
- row 43, note: draws by state, pooled 10,000: 10,000 finite, 0 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 500 / 0  -> draws by state, pooled 10,000: 10,000 finite, 0 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 500 / 0 

## `development-notes/publication-93.40/validation/g-interval-stability/results/table.md`
- -| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 3 | 16 | measured over 5,000 draws |
- -| Se/Sp, FDA-style | 3 | 3 | 18 | measured over 5,000 draws |
- -| MCC, FDA-style | 3 | 63 | 64 | measured over 5,000 draws |
- -| AUROC, CAP-style, gold reference | 2 | 2 | 18 | measured over 5,000 draws |
- -| Multi-label Se/Sp (page defaults) | 5 | 2 | 16 | measured over 5,000 draws |
- -| Ordinal weighted kappa (Gleason preset) | 2 | 8 | 18 | measured over 5,000 draws |
- -| Continuous binned agreement (Ki-67 breast preset) | 3 | 13 | 58 | measured over 5,000 draws |
- -| Continuous, Pearson correlation | 2 | 9 | 18 | measured over 5,000 draws |
- -| Continuous, calibration and R² | 3 | 2 | 17 | measured over 5,000 draws |
- -| Prognostic validation (prostate preset) | 7 | 36 | 51 | measured over 5,000 draws |
- -| Assistive reader study, Se/Sp, six readers | 9 | 52 | 61 | measured over 5,000 draws |
- -| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 65 | 71 | measured over 5,000 draws |
- -| Fine-tuning of a pathology foundation model | 4 | 2 | 15 | measured over 5,000 draws |
- -| Prognostic training set (page defaults, training on whole-slide images) | 6 | 4 | 22 | measured over 5,000 draws |
- -| Periodic check, ordinal (ER preset) | 2 | 18 | 20 | measured over 5,000 draws |
- -| Periodic check, Se/Sp (prostate detection preset) | 3 | 3 | 22 | measured over 5,000 draws |
- -| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 3 | 19 | 26 | measured over 5,000 draws |
- -| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 3 | 23 | 27 | measured over 5,000 draws |
- -| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 4 | 28 | 26 | measured over 5,000 draws |
- +| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 3 | 27 | measured over 5,000 draws |
- +| Se/Sp, FDA-style | 3 | 4 | 41 | measured over 5,000 draws |
- +| MCC, FDA-style | 3 | 81 | 124 | measured over 5,000 draws |
- +| AUROC, CAP-style, gold reference | 2 | 2 | 34 | measured over 5,000 draws |
- +| Multi-label Se/Sp (page defaults) | 5 | 5 | 32 | measured over 5,000 draws |
- +| Ordinal weighted kappa (Gleason preset) | 2 | 13 | 47 | measured over 5,000 draws |
- +| Continuous binned agreement (Ki-67 breast preset) | 3 | 16 | 112 | measured over 5,000 draws |
- +| Continuous, Pearson correlation | 2 | 9 | 26 | measured over 5,000 draws |
- +| Continuous, calibration and R² | 3 | 2 | 29 | measured over 5,000 draws |
- +| Prognostic validation (prostate preset) | 7 | 37 | 102 | measured over 5,000 draws |
- +| Assistive reader study, Se/Sp, six readers | 9 | 48 | 128 | measured over 5,000 draws |
- +| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 71 | 164 | measured over 5,000 draws |
- +| Fine-tuning of a pathology foundation model | 4 | 2 | 32 | measured over 5,000 draws |
- +| Prognostic training set (page defaults, training on whole-slide images) | 6 | 4 | 59 | measured over 5,000 draws |
- +| Periodic check, ordinal (ER preset) | 2 | 25 | 49 | measured over 5,000 draws |
- +| Periodic check, Se/Sp (prostate detection preset) | 3 | 5 | 53 | measured over 5,000 draws |
- +| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 3 | 17 | 47 | measured over 5,000 draws |
- +| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 3 | 16 | 42 | measured over 5,000 draws |
- +| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 4 | 37 | 44 | measured over 5,000 draws |
- -| Prognostic validation (prostate preset) | 15 | 15 | 7 | 7 | 6 | 1 | none |
- +| Prognostic validation (prostate preset) | 14 | 14 | 6 | 6 | 5 | 1 | none |

## `development-notes/publication-93.40/validation/g-interval-stability/results/unresolved-branch-check.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- /stage2Draw4598/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"

## `development-notes/publication-93.40/validation/g-interval-stability/summary.md`
- -Software under test: SCOPE 93.36 (`SCOPE_VERSION` "93.360", tag `v93.360`). Files measured: compressed build `index.html`, SHA-256 `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`; readable build `pathology-ai-sample-size
- +Software under test: SCOPE 93.40 (`SCOPE_VERSION` "93.400", tag `v93.400`). Files measured: compressed build `index.html`, SHA-256 `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`; readable build `pathology-ai-sample-size
- -- **Background worker against the page, 500 draws.** In 7 of 7 designs the worker published exactly the endpoints, the status, the counts and the printed text of the page's own run (default page (Se/Sp, CAP-style, imperfect reference); con
- +- **Background worker against the page, 500 draws.** In 7 of 7 designs the worker published exactly the endpoints, the status, the counts and the printed text of the page's own run (default page (Se/Sp, CAP-style, imperfect reference); con
- -| Prognostic validation (prostate preset) | 15 | 15 | 7 | 7 | 6 | 1 | none |
- +| Prognostic validation (prostate preset) | 14 | 14 | 6 | 6 | 5 | 1 | none |
- -| Prognostic training set (page defaults, training on whole-slide images) | 13 | 13 | 7 | 7 | 9 | 0 | none |
- +| Prognostic training set (page defaults, training on whole-slide images) | 12 | 12 | 6 | 6 | 8 | 0 | none |
- -- **Printed intervals.** 131 intervals printed beside a count other than the Total in 19 designs were recomputed from draws 1 to 500 of the page's sequence: 81 by rule (a), 34 by rule (b) and 16 by rule (c), the percentiles of the card's o
- -- **Records of the published result.** Of these cards, 66 have a record of their quantity in the result the page publishes (`confidenceIntervals.sampleSize`); 66 of 66 records hold the rule's limits.
- +- **Printed intervals.** 129 intervals printed beside a count other than the Total in 19 designs were recomputed from draws 1 to 500 of the page's sequence: 81 by rule (a), 34 by rule (b) and 14 by rule (c), the percentiles of the card's o
- +- **Records of the published result.** Of these cards, 64 have a record of their quantity in the result the page publishes (`confidenceIntervals.sampleSize`); 64 of 64 records hold the rule's limits.
- -| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 3 | 16 | measured over 5,000 draws |
- -| Se/Sp, FDA-style | 3 | 3 | 18 | measured over 5,000 draws |
- -| MCC, FDA-style | 3 | 63 | 64 | measured over 5,000 draws |
- -| AUROC, CAP-style, gold reference | 2 | 2 | 18 | measured over 5,000 draws |
- -| Multi-label Se/Sp (page defaults) | 5 | 2 | 16 | measured over 5,000 draws |
- -| Ordinal weighted kappa (Gleason preset) | 2 | 8 | 18 | measured over 5,000 draws |
- -| Continuous binned agreement (Ki-67 breast preset) | 3 | 13 | 58 | measured over 5,000 draws |
- -| Continuous, Pearson correlation | 2 | 9 | 18 | measured over 5,000 draws |
- -| Continuous, calibration and R² | 3 | 2 | 17 | measured over 5,000 draws |
- -| Prognostic validation (prostate preset) | 7 | 36 | 51 | measured over 5,000 draws |
- -| Assistive reader study, Se/Sp, six readers | 9 | 52 | 61 | measured over 5,000 draws |
- -| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 65 | 71 | measured over 5,000 draws |
- -| Fine-tuning of a pathology foundation model | 4 | 2 | 15 | measured over 5,000 draws |
- -| Prognostic training set (page defaults, training on whole-slide images) | 6 | 4 | 22 | measured over 5,000 draws |
- -| Periodic check, ordinal (ER preset) | 2 | 18 | 20 | measured over 5,000 draws |
- -| Periodic check, Se/Sp (prostate detection preset) | 3 | 3 | 22 | measured over 5,000 draws |
- -| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.10 | 3 | 19 | 26 | measured over 5,000 draws |
- -| Objects inside a part: FDA-style Se/Sp, 25 per part, within-part correlation 0.40 | 3 | 23 | 27 | measured over 5,000 draws |
- -| Objects inside a part: as the row above, two parts per patient, part-level design effect 1.5 | 4 | 28 | 26 | measured over 5,000 draws |
- -
- -The page's own 500-draw run took a median of 9 s (maximum 65 s) on the shared machine.
- +| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 3 | 27 | measured over 5,000 draws |
- +| Se/Sp, FDA-style | 3 | 4 | 41 | measured over 5,000 draws |
- +| MCC, FDA-style | 3 | 81 | 124 | measured over 5,000 draws |
- +| AUROC, CAP-style, gold reference | 2 | 2 | 34 | measured over 5,000 draws |
- +| Multi-label Se/Sp (page defaults) | 5 | 5 | 32 | measured over 5,000 draws |
- +| Ordinal weighted kappa (Gleason preset) | 2 | 13 | 47 | measured over 5,000 draws |
- +| Continuous binned agreement (Ki-67 breast preset) | 3 | 16 | 112 | measured over 5,000 draws |

## `development-notes/publication-93.40/validation/t-training-pathways/results/builds-read.json`
- [0]/read_at: "2026-12-06T17:58:53.124Z" -> "2026-12-22T02:09:09.224Z"
- [1]/read_at: "2026-12-06T18:02:18.008Z" -> "2026-12-22T02:15:11.392Z"
- [2]/read_at: "2026-12-06T18:05:19.122Z" -> "2026-12-22T02:20:52.879Z"
- [3]/read_at: "2026-12-06T18:06:18.165Z" -> "2026-12-22T02:22:43.029Z"
- [4]/read_at: "2026-12-06T18:13:24.293Z" -> "2026-12-22T02:34:27.845Z"
- [5]/read_at: "2026-12-06T18:35:09.216Z" -> "2026-12-22T03:07:42.349Z"
- [6]/read_at: "2026-12-06T18:40:37.772Z" -> "2026-12-22T03:15:38.865Z"

## `development-notes/publication-93.40/validation/t-training-pathways/results/defaults-minified.json`
- [0]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [0]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [1]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [1]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [2]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [2]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [3]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [3]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [4]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [4]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [5]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [5]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [6]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [6]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [7]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [7]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [8]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [8]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [9]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [9]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [10]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [10]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [11]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [11]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [12]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [12]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [13]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [13]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [14]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [14]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [15]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [15]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [16]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [16]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [17]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [17]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [18]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [18]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [19]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64"
- [19]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 

## `development-notes/publication-93.40/validation/t-training-pathways/results/defaults-readable.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [0]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [1]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [2]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [3]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [4]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [5]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [6]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [7]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [8]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [9]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [10]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [11]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [12]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [13]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [14]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [15]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [16]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [17]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [18]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [19]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [19]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-A.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-B.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-C.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-D.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-E.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-F.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope-G.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/grid-scope.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0

## `development-notes/publication-93.40/validation/t-training-pathways/results/inputs-shown.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [19]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [20]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [21]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [22]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [23]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"

## `development-notes/publication-93.40/validation/t-training-pathways/results/phase-contrasts.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [0]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [1]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [2]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [3]/cards/Annual surveillance cohort: missing in 93.40
- [3]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [4]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [5]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [6]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [7]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [8]/cards/Annual surveillance cohort: missing in 93.40
- [8]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [9]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [10]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [11]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [12]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [13]/cards/Annual surveillance cohort: missing in 93.40
- [13]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [14]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [15]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [16]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [17]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"

## `development-notes/publication-93.40/validation/t-training-pathways/results/planning-interval-defaults.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"

## `development-notes/publication-93.40/validation/t-training-pathways/results/prognostic-training-cards.json`
- [0]/after/cards: 9 items (93.36) vs 8 (93.40)
- [0]/after/cards[1]/sub: "" -> "EPV_min \u00b7 K = 20 \u00d7 10 events for coefficient stability. User-specified events floor, in events observed by T after censoring and divided by the desig
- [0]/after/cards[3]/id: "minEventsCard" -> "cIndexCard"
- [0]/after/cards[3]/interval: "200 \u2013 200" -> null
- [0]/after/cards[3]/label: "TRAINING EVENTS TARGET (EPV FLOOR)" -> "ACHIEVABLE HARRELL'S C-INDEX"
- [0]/after/cards[3]/marker: "=" -> null
- [0]/after/cards[3]/sub: "User-specified events floor, in events observed by T after censoring and divided by the design effect; the training cohort of 2,625 patients is expected to sho -> "excellent (\u22650.80). Inverted from the empirical learning curve 1 \u2212 C \u2248 \u03b1LC\u00b7n\u2212\u03b2LC,prog where \u03b2LC,prog = 0.561. LC-compone
- [0]/after/cards[3]/value: "200" -> "0.917"
- [0]/after/cards[4]/id: "cIndexCard" -> "epvAchievedCard"
- [0]/after/cards[4]/interval: null -> "20.0 \u2013 20.0"
- [0]/after/cards[4]/label: "ACHIEVABLE HARRELL'S C-INDEX" -> "EPV ACHIEVED AT PROPOSED N"
- [0]/after/cards[4]/marker: null -> "="
- [0]/after/cards[4]/sub: "excellent (\u22650.80). Inverted from the empirical learning curve 1 \u2212 C \u2248 \u03b1LC\u00b7n\u2212\u03b2LC,prog where \u03b2LC,prog = 0.561. LC-compone -> "\u2713 Above target EPV_min = 20 (240 events observed by T after censoring \u00f7 10 \u00f7 DEFF 1.20)"
- [0]/after/cards[4]/value: "0.917" -> "20.0"
- [0]/after/cards[5]/id: "epvAchievedCard" -> "followUpCommitmentCard"
- [0]/after/cards[5]/interval: "20.0 \u2013 20.0" -> "18,760 \u2013 41,310"
- [0]/after/cards[5]/label: "EPV ACHIEVED AT PROPOSED N" -> "PATIENT-YEARS"
- [0]/after/cards[5]/sub: "\u2713 Above target EPV_min = 20 (240 events observed by T after censoring \u00f7 10 \u00f7 DEFF 1.20)" -> "2,625 p \u00d7 10 y of follow-up"
- [0]/after/cards[5]/value: "20.0" -> "26,250"
- [0]/after/cards[6]/id: "followUpCommitmentCard" -> "trainingNonEventsCard"
- [0]/after/cards[6]/interval: "18,760 \u2013 41,310" -> "1,645 \u2013 3,835"
- [0]/after/cards[6]/label: "PATIENT-YEARS" -> "TRAINING NON-EVENTS"
- [0]/after/cards[6]/sub: "2,625 p \u00d7 10 y of follow-up" -> "the training patients less the events observed by T after censoring; interval: its percentiles over the planning draws (the quick estimate, ~, is the Total's l
- [0]/after/cards[6]/value: "26,250" -> "2,385"
- [0]/after/cards[7]/id: "trainingNonEventsCard" -> "nLCCard"
- [0]/after/cards[7]/interval: "1,645 \u2013 3,835" -> "40 \u2013 723"
- [0]/after/cards[7]/label: "TRAINING NON-EVENTS" -> "NLC (LEARNING-CURVE COMPONENT)"
- [0]/after/cards[7]/sub: "the training patients less the events observed by T after censoring; interval: its percentiles over the planning draws (the quick estimate, ~, is the Total's l -> "(\u03b1LC/(1\u2212Ctarget))1/\u03b2LC,prog \u00b7 \u03c4 \u00b7 Mcap / faug (SCOPE heuristic)"
- [0]/after/cards[7]/value: "2,385" -> "138"
- [0]/before/cards: 9 items (93.36) vs 8 (93.40)
- [0]/before/cards[1]/sub: "" -> "EPV_min \u00b7 K = 20 \u00d7 10 events for coefficient stability. User-specified events floor, in events observed by T after censoring and divided by the desig
- [0]/before/cards[1]/text: "MIN TOTAL EVENTS 200 \u21dd 240 the events-per-variable floor (EPV_min \u00d7 K), which sets the training set 95% UI: ~137 \u2013 304" -> "MIN TOTAL EVENTS ? 200 \u21dd 240 the events-per-variable floor (EPV_min \u00d7 K), which sets the training set EPV_min \u00b7 K = 20 \u00d7 10 events for coef
- [0]/before/cards[3]/id: "minEventsCard" -> "cIndexCard"
- [0]/before/cards[3]/interval: "137 \u2013 304" -> null
- [0]/before/cards[3]/label: "TRAINING EVENTS TARGET (EPV FLOOR)" -> "ACHIEVABLE HARRELL'S C-INDEX"
- [0]/before/cards[3]/marker: "~" -> null
- [0]/before/cards[3]/sub: "User-specified events floor, in events observed by T after censoring and divided by the design effect; the training cohort of 2,625 patients is expected to sho -> "excellent (\u22650.80). Inverted from the empirical learning curve 1 \u2212 C \u2248 \u03b1LC\u00b7n\u2212\u03b2LC,prog where \u03b2LC,prog = 0.561. LC-compone
- [0]/before/cards[3]/text: "TRAINING EVENTS TARGET (EPV FLOOR) ? 200 EPV_min \u00b7 K = 20 \u00d7 10 events for coefficient stability User-specified events floor, in events observed by T  -> "ACHIEVABLE HARRELL'S C-INDEX 0.917 learning-curve estimate at n = 2,625 training patients excellent (\u22650.80). Inverted from the empirical learning curve 1 
- [0]/before/cards[3]/unit: "EPV_min \u00b7 K = 20 \u00d7 10 events for coefficient stability" -> "learning-curve estimate at n = 2,625 training patients"
- [0]/before/cards[3]/value: "200" -> "0.917"

## `development-notes/publication-93.40/validation/t-training-pathways/results/stored-inputs-check.json`
- /cards/build_sha256_stored[0]: "862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341" -> "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38"
- /cards/build_sha256_this_run[0]: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- /grid/build_sha256_stored[0]: "862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341" -> "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38"
- /grid/build_sha256_this_run[0]: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0"
- /stored_reads: "git revision f94b1078" -> "git revision be47b002"

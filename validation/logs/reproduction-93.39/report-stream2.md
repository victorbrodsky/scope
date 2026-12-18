# The validation package measured again on 93.39, compared with the stored 93.36 values

45 files compared: 1 identical (provenance aside), 0 with only the intended changes of 93.39, 44 with other differences; 4 provenance-only or new files not compared.

| File | Result | Unexpected differences |
|:--|:--|--:|
| `tables/sup-interval-stability.md` | DIFFERS | 2 |
| `validation/g-interval-stability/results/builds.json` | DIFFERS | 2 |
| `validation/g-interval-stability/results/derived-cards.csv` | DIFFERS | 1005 |
| `validation/g-interval-stability/results/draws/assistive-reader.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/binned-ki67.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/cap-auroc.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/corr-calibration.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/corr-pearson.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/default-cap-imperfect.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/fda-mcc.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/fda-sesp.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/hybrid.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/multi-label.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/ordinal-gleason.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/periodic-er.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/periodic-prostate01.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/prognostic-prostate.json` | DIFFERS | 73 |
| `validation/g-interval-stability/results/draws/prognostic-training.json` | DIFFERS | 82 |
| `validation/g-interval-stability/results/draws/training-foundation.json` | DIFFERS | 8 |
| `validation/g-interval-stability/results/draws/units-in-part-040-parts.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/units-in-part-040.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/draws/units-in-part.json` | DIFFERS | 7 |
| `validation/g-interval-stability/results/headline.json` | DIFFERS | 12 |
| `validation/g-interval-stability/results/interval-stability.csv` | identical (provenance aside) | 0 |
| `validation/g-interval-stability/results/parity.json` | DIFFERS | 2 |
| `validation/g-interval-stability/results/status-accounting.csv` | DIFFERS | 24 |
| `validation/g-interval-stability/results/summary.csv` | DIFFERS | 8 |
| `validation/g-interval-stability/results/table.md` | DIFFERS | 54 |
| `validation/g-interval-stability/results/unresolved-branch-check.json` | DIFFERS | 2 |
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
| `validation/t-training-pathways/results/phase-contrasts.json` | DIFFERS | 152 |
| `validation/t-training-pathways/results/planning-interval-defaults.json` | DIFFERS | 4 |
| `validation/t-training-pathways/results/prognostic-training-cards.json` | DIFFERS | 1176 |
| `validation/t-training-pathways/results/stored-inputs-check.json` | DIFFERS | 5 |

## `development-notes/publication-93.39/tables/sup-interval-stability.md`
- -SE, standard error; Se, sensitivity; Sp, specificity; MCC, Matthews correlation coefficient; AUROC, area under the receiver operating characteristic curve. The total is shown as the page displays it. Where the card shows the counts of its 
- +SE, standard error; Se, sensitivity; Sp, specificity; MCC, Matthews correlation coefficient; AUROC, area under the receiver operating characteristic curve. The total is shown as the page displays it. Where the card shows the counts of its 

## `development-notes/publication-93.39/validation/g-interval-stability/results/builds.json`
- /files/index.html: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /files/pathology-ai-sample-size-calculator.html: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"

## `development-notes/publication-93.39/validation/g-interval-stability/results/derived-cards.csv`
- 158 rows (93.36) vs 156 (93.39)
- row 47, card_number: 164 -> 
- row 47, expected: 57 – unbounded -> no interval
- row 47, expected_lower_unrounded: 57.400000000000006 -> 
- row 47, expected_upper_unrounded: Inf -> 
- row 47, printed_equals_rule: true -> false
- row 47, record_equals_rule: true -> false
- row 48, card_number: 148 -> 
- row 48, expected: 52 – unbounded -> no interval
- row 48, expected_lower_unrounded: 52.05929919137466 -> 
- row 48, expected_upper_unrounded: Inf -> 
- row 48, printed_equals_rule: true -> false
- row 49, card_number: 742 -> 
- row 49, expected: 261 – unbounded -> no interval
- row 49, expected_lower_unrounded: 261 -> 
- row 49, expected_upper_unrounded: Inf -> 
- row 49, printed_equals_rule: true -> false
- row 51, card_number: 164 -> 
- row 51, expected: 57 – unbounded -> no interval
- row 51, expected_lower_unrounded: 57.400000000000006 -> 
- row 51, expected_upper_unrounded: Inf -> 
- row 51, printed_equals_rule: true -> false
- row 52, card_number: 148 -> 
- row 52, expected: 52 – unbounded -> no interval
- row 52, expected_lower_unrounded: 52.05929919137466 -> 
- row 52, expected_upper_unrounded: Inf -> 
- row 52, printed_equals_rule: true -> false
- row 52, record_equals_rule: true -> false
- row 53, card_number: 742 -> 
- row 53, expected: 261 – unbounded -> no interval
- row 53, expected_lower_unrounded: 261 -> 
- row 53, expected_upper_unrounded: Inf -> 
- row 53, printed_equals_rule: true -> false
- row 53, record_equals_rule: true -> false
- row 67, card_number: 514 -> 
- row 67, expected: 158 – unbounded -> no interval
- row 67, expected_lower_unrounded: 158.56059751972944 -> 
- row 67, expected_upper_unrounded: Inf -> 
- row 67, printed_equals_rule: true -> false
- row 67, record_equals_rule: true -> false

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/assistive-reader.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 275 -> null
- /derived/cards[1]/source/tile: 275 -> null
- /derived/cards[2]/source/tile: 550 -> null
- /derived/cards[7]/source/tile: 275 -> null
- /derived/cards[8]/source/tile: 275 -> null
- /derived/cards[9]/source/tile: 550 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/binned-ki67.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 164 -> null
- /derived/cards[1]/source/tile: 148 -> null
- /derived/cards[2]/source/tile: 742 -> null
- /derived/cards[4]/source/tile: 164 -> null
- /derived/cards[5]/source/tile: 148 -> null
- /derived/cards[6]/source/tile: 742 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/cap-auroc.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 64 -> null
- /derived/cards[1]/source/tile: 75 -> null
- /derived/cards[2]/source/tile: 150 -> null
- /derived/cards[4]/source/tile: 64 -> null
- /derived/cards[5]/source/tile: 75 -> null
- /derived/cards[6]/source/tile: 150 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/corr-calibration.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 388 -> null
- /derived/cards[1]/source/tile: 409 -> null
- /derived/cards[2]/source/tile: 409 -> null
- /derived/cards[3]/source/tile: 388 -> null
- /derived/cards[4]/source/tile: 409 -> null
- /derived/cards[5]/source/tile: 409 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/corr-pearson.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 30 -> null
- /derived/cards[1]/source/tile: 64 -> null
- /derived/cards[2]/source/tile: 64 -> null
- /derived/cards[4]/source/tile: 30 -> null
- /derived/cards[5]/source/tile: 64 -> null
- /derived/cards[6]/source/tile: 64 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/default-cap-imperfect.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 151 -> null
- /derived/cards[1]/source/tile: 175 -> null
- /derived/cards[2]/source/tile: 350 -> null
- /derived/cards[4]/source/tile: 151 -> null
- /derived/cards[5]/source/tile: 175 -> null
- /derived/cards[6]/source/tile: 350 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/fda-mcc.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 146 -> null
- /derived/cards[1]/source/tile: 170 -> null
- /derived/cards[2]/source/tile: 340 -> null
- /derived/cards[5]/source/tile: 146 -> null
- /derived/cards[6]/source/tile: 170 -> null
- /derived/cards[7]/source/tile: 340 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/fda-sesp.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 291 -> null
- /derived/cards[1]/source/tile: 337 -> null
- /derived/cards[2]/source/tile: 674 -> null
- /derived/cards[5]/source/tile: 291 -> null
- /derived/cards[6]/source/tile: 337 -> null
- /derived/cards[7]/source/tile: 674 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/hybrid.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 836 -> null
- /derived/cards[1]/source/tile: 838 -> null
- /derived/cards[2]/source/tile: 1674 -> null
- /derived/cards[4]/source/tile: 836 -> null
- /derived/cards[5]/source/tile: 838 -> null
- /derived/cards[6]/source/tile: 1674 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/multi-label.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 198 -> null
- /derived/cards[1]/source/tile: 286 -> null
- /derived/cards[2]/source/tile: 572 -> null
- /derived/cards[4]/source/tile: 198 -> null
- /derived/cards[5]/source/tile: 286 -> null
- /derived/cards[6]/source/tile: 572 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/ordinal-gleason.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 68 -> null
- /derived/cards[1]/source/tile: 37 -> null
- /derived/cards[2]/source/tile: 185 -> null
- /derived/cards[5]/source/tile: 68 -> null
- /derived/cards[6]/source/tile: 37 -> null
- /derived/cards[7]/source/tile: 185 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/periodic-er.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 107 -> null
- /derived/cards[1]/source/tile: 40 -> null
- /derived/cards[2]/source/tile: 120 -> null
- /derived/cards[5]/source/tile: 107 -> null
- /derived/cards[6]/source/tile: 40 -> null
- /derived/cards[7]/source/tile: 120 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/periodic-prostate01.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 183 -> null
- /derived/cards[1]/source/tile: 204 -> null
- /derived/cards[2]/source/tile: 408 -> null
- /derived/cards[4]/source/tile: 183 -> null
- /derived/cards[5]/source/tile: 204 -> null
- /derived/cards[6]/source/tile: 408 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/prognostic-prostate.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards: 11 items (93.36) vs 10 (93.39)
- /derived/cards[0]/source/tile: 514 -> null
- /derived/cards[1]/source/tile: 2567 -> null
- /derived/cards[2]/source/tile: 283840 -> null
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
- /derived/cards[3]/source/tile: 2567 -> null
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
- /derived/cards[4]/source/tile: 210.1 -> null
- /derived/cards[4]/text: "82.9 \u2013 unbounded" -> "280 \u2013 unbounded"
- /derived/cards[5]/id: "nOERatioCIValue" -> "nEventsNiCIValue"
- /derived/cards[5]/own/card: "nOERatioCard" -> "nEventsNiCard"
- /derived/cards[5]/own/key: "n_events_oe_ratio" -> "n_events_ni"
- /derived/cards[5]/own/record: "nOERatio" -> "nEventsNi"
- /derived/cards[5]/record/lo: 280 -> 82
- /derived/cards[5]/record/point: 307 -> 297
- /derived/cards[5]/recordKey: "nOERatio" -> "nEventsNi"

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/prognostic-training.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards: 10 items (93.36) vs 9 (93.39)
- /derived/cards[0]/source/tile: 240 -> null
- /derived/cards[1]/source/tile: 240 -> null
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
- /derived/cards[2]/source/tile: 200 -> null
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
- /derived/cards[3]/source/tile: 20 -> null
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

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/training-foundation.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 60 -> null
- /derived/cards[1]/source/tile: 60 -> null
- /derived/cards[2]/source/tile: 80 -> null
- /derived/cards[3]/source/tile: 120 -> null
- /derived/cards[4]/source/tile: 60 -> null
- /derived/cards[5]/source/tile: 60 -> null
- /derived/cards[6]/source/tile: 80 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/units-in-part-040-parts.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 291 -> null
- /derived/cards[1]/source/tile: 3778 -> null
- /derived/cards[2]/source/tile: 135 -> null
- /derived/cards[5]/source/tile: 291 -> null
- /derived/cards[6]/source/tile: 3778 -> null
- /derived/cards[7]/source/tile: 135 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/units-in-part-040.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 291 -> null
- /derived/cards[1]/source/tile: 2519 -> null
- /derived/cards[2]/source/tile: 202 -> null
- /derived/cards[5]/source/tile: 291 -> null
- /derived/cards[6]/source/tile: 2519 -> null
- /derived/cards[7]/source/tile: 202 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/draws/units-in-part.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /derived/cards[0]/source/tile: 291 -> null
- /derived/cards[1]/source/tile: 898 -> null
- /derived/cards[2]/source/tile: 72 -> null
- /derived/cards[5]/source/tile: 291 -> null
- /derived/cards[6]/source/tile: 898 -> null
- /derived/cards[7]/source/tile: 72 -> null

## `development-notes/publication-93.39/validation/g-interval-stability/results/headline.json`
- /derived_cards/checked: 131 -> 129
- /derived_cards/designs_all_printed_equal: 19 -> 15
- /derived_cards/designs_all_records_equal: 19 -> 15
- /derived_cards/differing: 0 items (93.36) vs 17 (93.39)
- /derived_cards/own_percentiles: 16 -> 14
- /derived_cards/printed_equal: 131 -> 112
- /derived_cards/records_compared: 66 -> 64
- /derived_cards/records_equal: 66 -> 55
- /page_run_500_seconds/max: 65.309 -> 48.749
- /page_run_500_seconds/median: 9.224 -> 5.978
- /status_accounting/designs_all_checks_hold: 19 -> 15
- /status_accounting/designs_failing: 0 items (93.36) vs 4 (93.39)

## `development-notes/publication-93.39/validation/g-interval-stability/results/parity.json`
- /worker5000[0]/secondsAfterSetup: 18.851 -> 14.78
- /worker5000[1]/secondsAfterSetup: 94.501 -> 76.362

## `development-notes/publication-93.39/validation/g-interval-stability/results/status-accounting.csv`
- row 8, check_derived_cards_printed: true -> false
- row 8, check_derived_cards_record: true -> false
- row 8, derived_cards_printed_equal: 6 -> 0
- row 8, derived_records_equal: 3 -> 0
- row 8, criterion_met: true -> false
- row 11, check_derived_cards_printed: true -> false
- row 11, check_derived_cards_record: true -> false
- row 11, derived_cards_checked: 15 -> 14
- row 11, derived_cards_printed_equal: 15 -> 10
- row 11, derived_records_compared: 7 -> 6
- row 11, derived_records_equal: 7 -> 4
- row 11, criterion_met: true -> false
- row 13, check_derived_cards_printed: true -> false
- row 13, check_derived_cards_record: true -> false
- row 13, derived_cards_printed_equal: 6 -> 0
- row 13, derived_records_equal: 3 -> 0
- row 13, criterion_met: true -> false
- row 15, check_derived_cards_printed: true -> false
- row 15, check_derived_cards_record: true -> false
- row 15, derived_cards_checked: 13 -> 12
- row 15, derived_cards_printed_equal: 13 -> 11
- row 15, derived_records_compared: 7 -> 6
- row 15, derived_records_equal: 7 -> 5
- row 15, criterion_met: true -> false

## `development-notes/publication-93.39/validation/g-interval-stability/results/summary.csv`
- row 22, criterion_met: TRUE -> FALSE
- row 22, note: draws by state, pooled 10,000: 9,421 finite, 579 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 465 / 3 -> draws by state, pooled 10,000: 9,421 finite, 579 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 465 / 3
- row 31, criterion_met: TRUE -> FALSE
- row 31, note: draws by state, pooled 10,000: 9,651 finite, 349 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 482 / 1 -> draws by state, pooled 10,000: 9,651 finite, 349 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 482 / 1
- row 37, criterion_met: TRUE -> FALSE
- row 37, note: draws by state, pooled 10,000: 9,715 finite, 285 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 485 / 1 -> draws by state, pooled 10,000: 9,715 finite, 285 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 485 / 1
- row 43, criterion_met: TRUE -> FALSE
- row 43, note: draws by state, pooled 10,000: 10,000 finite, 0 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 500 / 0  -> draws by state, pooled 10,000: 10,000 finite, 0 unattainable, 0 unresolved, 0 failed; the page's own 500 draws: 500 / 0 

## `development-notes/publication-93.39/validation/g-interval-stability/results/table.md`
- -| Continuous binned agreement (Ki-67 breast preset) | 3 | 465 / 35 / 0 / 0 | 261 – unbounded (35/500 draws unattainable) | 470 / 30 / 0 / 0 | 10,000 | 9,421 / 579 / 0 / 0 | 5.8% (5.3% to 6.3%) | 47% | yes |
- +| Continuous binned agreement (Ki-67 breast preset) | 3 | 465 / 35 / 0 / 0 | 261 – unbounded (35/500 draws unattainable) | 470 / 30 / 0 / 0 | 10,000 | 9,421 / 579 / 0 / 0 | 5.8% (5.3% to 6.3%) | 47% | **no** |
- -| Prognostic validation (prostate preset) | 7 | 482 / 18 / 0 / 0 | 8,756 – unbounded (18/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,651 / 349 / 0 / 0 | 3.5% (3.1% to 3.9%) | 49% | yes |
- +| Prognostic validation (prostate preset) | 7 | 482 / 18 / 0 / 0 | 8,756 – unbounded (18/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,651 / 349 / 0 / 0 | 3.5% (3.1% to 3.9%) | 49% | **no** |
- -| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 485 / 15 / 0 / 0 | 1,044 – unbounded (15/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,715 / 285 / 0 / 0 | 2.9% (2.5% to 3.2%) | 33% | yes |
- +| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 485 / 15 / 0 / 0 | 1,044 – unbounded (15/500 draws unattainable) | 484 / 16 / 0 / 0 | 10,000 | 9,715 / 285 / 0 / 0 | 2.9% (2.5% to 3.2%) | 33% | **no** |
- -| Prognostic training set (page defaults, training on whole-slide images) | 6 | 500 / 0 / 0 / 0 | 1,876 – 4,131 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 46% | yes |
- +| Prognostic training set (page defaults, training on whole-slide images) | 6 | 500 / 0 / 0 / 0 | 1,876 – 4,131 | 500 / 0 / 0 / 0 | 10,000 | 10,000 / 0 / 0 / 0 | 0 | 46% | **no** |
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
- +| Se/Sp, CAP-style, imperfect reference (default page) | 5 | 2 | 16 | measured over 5,000 draws |
- +| Se/Sp, FDA-style | 3 | 2 | 18 | measured over 5,000 draws |
- +| MCC, FDA-style | 3 | 48 | 67 | measured over 5,000 draws |
- +| AUROC, CAP-style, gold reference | 2 | 2 | 16 | measured over 5,000 draws |
- +| Multi-label Se/Sp (page defaults) | 5 | 2 | 18 | measured over 5,000 draws |
- +| Ordinal weighted kappa (Gleason preset) | 2 | 6 | 20 | measured over 5,000 draws |
- +| Continuous binned agreement (Ki-67 breast preset) | 3 | 9 | 77 | measured over 5,000 draws |
- +| Continuous, Pearson correlation | 2 | 5 | 14 | measured over 5,000 draws |
- +| Continuous, calibration and R² | 3 | 2 | 19 | measured over 5,000 draws |
- +| Prognostic validation (prostate preset) | 7 | 26 | 70 | measured over 5,000 draws |
- +| Assistive reader study, Se/Sp, six readers | 9 | 35 | 72 | measured over 5,000 draws |
- +| Hybrid workflow, Se/Sp (default Hybrid page) | 11 | 49 | 94 | measured over 5,000 draws |
- +| Fine-tuning of a pathology foundation model | 4 | 2 | 13 | measured over 5,000 draws |

## `development-notes/publication-93.39/validation/g-interval-stability/results/unresolved-branch-check.json`
- /buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- /stage2Draw4598/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"

## `development-notes/publication-93.39/validation/t-training-pathways/results/builds-read.json`
- [0]/read_at: "2026-12-06T17:58:53.124Z" -> "2026-12-17T13:22:11.805Z"
- [1]/read_at: "2026-12-06T18:02:18.008Z" -> "2026-12-17T13:24:40.382Z"
- [2]/read_at: "2026-12-06T18:05:19.122Z" -> "2026-12-17T13:26:59.492Z"
- [3]/read_at: "2026-12-06T18:06:18.165Z" -> "2026-12-17T13:27:52.771Z"
- [4]/read_at: "2026-12-06T18:13:24.293Z" -> "2026-12-17T13:33:17.261Z"
- [5]/read_at: "2026-12-06T18:35:09.216Z" -> "2026-12-17T13:51:31.684Z"
- [6]/read_at: "2026-12-06T18:40:37.772Z" -> "2026-12-17T13:56:48.575Z"

## `development-notes/publication-93.39/validation/t-training-pathways/results/defaults-minified.json`
- [0]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [0]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [1]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [1]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [2]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [2]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [3]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [3]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [4]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [4]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [5]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [5]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [6]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [6]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [7]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [7]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [8]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [8]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [9]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [9]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [10]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [10]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [11]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [11]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [12]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [12]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [13]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [13]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [14]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [14]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [15]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [15]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [16]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [16]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [17]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [17]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [18]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [18]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [19]/buildSha256: "ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65" -> "bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f"
- [19]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 

## `development-notes/publication-93.39/validation/t-training-pathways/results/defaults-readable.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [0]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [1]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [2]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [3]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [4]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [5]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [6]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [7]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [8]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [9]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [10]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [11]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [12]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [13]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [14]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [15]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [16]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [17]/methods: "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected  -> "To train the artificial intelligence (AI) risk-stratification model for time-to-event risk stratification, we sized the training set as follows. The projected 
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [18]/methods: "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was -> "To train the artificial intelligence (AI) classifier for single-label classification, we sized the training set as follows. The projected training-set size was
- [19]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [19]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-A.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-B.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-C.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-D.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-E.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-F.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope-G.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/grid-scope.csv`
- row 2, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 3, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 4, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 5, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 6, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 7, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 8, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 9, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 10, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 11, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 12, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 13, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 14, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 15, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 16, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 17, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 18, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 19, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 20, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 21, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 22, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 23, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 24, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 25, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 26, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 27, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 28, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 29, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 30, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 31, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 32, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 33, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 34, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 35, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 36, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 37, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 38, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 39, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 40, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087
- row 41, buildSha256: bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38 -> 6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087

## `development-notes/publication-93.39/validation/t-training-pathways/results/inputs-shown.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [19]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [20]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [21]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [22]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [23]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"

## `development-notes/publication-93.39/validation/t-training-pathways/results/phase-contrasts.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [0]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [1]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [2]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [3]/cards/Annual surveillance cohort: missing in 93.39
- [3]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [4]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [4]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [5]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [5]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [6]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [6]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [7]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [7]/methods: "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows -> "To verify the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follows
- [8]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [8]/cards/Annual surveillance cohort: missing in 93.39
- [8]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [9]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [9]/methods: "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo -> "To validate the artificial intelligence (AI) classifier, an autonomous single-label classification, against the reference standard, we sized the study as follo
- [10]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [10]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [11]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [11]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [12]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [12]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [13]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [13]/cards/Annual surveillance cohort: missing in 93.39
- [13]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [14]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [14]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [15]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [15]/methods: "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t -> "To validate the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized t
- [16]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [16]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [17]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [17]/methods: "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the -> "To verify the artificial intelligence (AI) quantification model, an autonomous continuous measurement (segmented), against the reference standard, we sized the
- [18]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"

## `development-notes/publication-93.39/validation/t-training-pathways/results/planning-interval-defaults.json`
- [0]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [1]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [2]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- [3]/buildSha256: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"

## `development-notes/publication-93.39/validation/t-training-pathways/results/prognostic-training-cards.json`
- [0]/after/cards: 9 items (93.36) vs 8 (93.39)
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
- [0]/before/cards: 9 items (93.36) vs 8 (93.39)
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

## `development-notes/publication-93.39/validation/t-training-pathways/results/stored-inputs-check.json`
- /cards/build_sha256_stored[0]: "862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341" -> "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38"
- /cards/build_sha256_this_run[0]: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- /grid/build_sha256_stored[0]: "862e9cc505f172d933c822ad19c300bc2509749a9991553fb4ef394bf234e341" -> "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38"
- /grid/build_sha256_this_run[0]: "bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38" -> "6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087"
- /stored_reads: "git revision f94b1078" -> "git revision 6f33ee3a"

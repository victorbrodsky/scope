# The validation package measured again on 93.38, compared with the stored 93.36 values

6 files compared: 0 identical (provenance aside), 0 with only the intended changes of 93.38, 6 with other differences; 0 provenance-only or new files not compared.

| File | Result | Unexpected differences |
|:--|:--|--:|
| `validation/p-pathway-census/raw/apply-only-summary.json` | DIFFERS | 1 |
| `validation/p-pathway-census/raw/correction-note-index.json` | DIFFERS | 8 |
| `validation/p-pathway-census/raw/design-texts-index.json` | DIFFERS | 648 |
| `validation/p-pathway-census/raw/fresh-check-index.json` | DIFFERS | 115 |
| `validation/p-pathway-census/raw/hidden-radio-check-index.json` | DIFFERS | 73 |
| `validation/p-pathway-census/raw/reopen-check-index.json` | DIFFERS | 307 |

## `development-notes/publication-93.38/validation/p-pathway-census/raw/apply-only-summary.json`
- /round: missing in 93.38

## `development-notes/publication-93.38/validation/p-pathway-census/raw/correction-note-index.json`
- [0]/round: missing in 93.38
- [1]/round: missing in 93.38
- [2]/round: missing in 93.38
- [3]/round: missing in 93.38
- [4]/round: missing in 93.38
- [5]/round: missing in 93.38
- [6]/round: missing in 93.38
- [7]/round: missing in 93.38

## `development-notes/publication-93.38/validation/p-pathway-census/raw/design-texts-index.json`
- [0]/round: missing in 93.38
- [1]/round: missing in 93.38
- [2]/round: missing in 93.38
- [3]/round: missing in 93.38
- [4]/round: missing in 93.38
- [5]/round: missing in 93.38
- [6]/round: missing in 93.38
- [7]/round: missing in 93.38
- [8]/round: missing in 93.38
- [9]/round: missing in 93.38
- [10]/round: missing in 93.38
- [11]/round: missing in 93.38
- [12]/round: missing in 93.38
- [13]/round: missing in 93.38
- [14]/round: missing in 93.38
- [15]/round: missing in 93.38
- [16]/round: missing in 93.38
- [17]/round: missing in 93.38
- [18]/round: missing in 93.38
- [19]/round: missing in 93.38
- [20]/round: missing in 93.38
- [21]/round: missing in 93.38
- [22]/round: missing in 93.38
- [23]/cards[1]: "Collection target: 120" -> "Collection target ?: 120"
- [23]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz -> "To train the artificial intelligence (AI) quantification model for continuous measurement, we sized the training set as follows. The projected training-set siz
- [23]/round: missing in 93.38
- [24]/cards[1]: "Per-bin collection target: 60" -> "Per-bin collection target ?: 60"
- [24]/methods: "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai -> "To train the artificial intelligence (AI) quantification model for continuous measurement (segmented), we sized the training set as follows. The projected trai
- [24]/round: missing in 93.38
- [25]/cards[1]: "Per-label collection target: 60" -> "Per-label collection target ?: 60"
- [25]/methods: "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was  -> "To train the artificial intelligence (AI) classifier for multi-label classification, we sized the training set as follows. The projected training-set size was 
- [25]/round: missing in 93.38
- [26]/cards[1]: "Per-ordinal target: 60" -> "Per-ordinal target ?: 60"
- [26]/methods: "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained -> "To train the artificial intelligence (AI) grading model for ordinal grading, we sized the training set as follows. The projected training-set size was obtained
- [26]/round: missing in 93.38
- [27]/cards: 9 items (93.36) vs 8 (93.38)
- [27]/cards[1]: "Min total events: 200 \u21ddWhy you see \u201c\u21dd\u201d: 200 is the events-per-variable floor (" -> "Min total events ?: 200 \u21ddWhy you see \u201c\u21dd\u201d: 200 is the events-per-variable floor ("
- [27]/cards[3]: "Training events target (EPV floor) ?: 200" -> "Achievable Harrell's C-index: 0.995"
- [27]/cards[4]: "Achievable Harrell's C-index: 0.995" -> "EPV achieved at proposed n ?: 20.0"
- [27]/cards[5]: "EPV achieved at proposed n ?: 20.0" -> "Patient-years: 26,250"

## `development-notes/publication-93.38/validation/p-pathway-census/raw/fresh-check-index.json`
- [0]/round: missing in 93.38
- [1]/round: missing in 93.38
- [2]/round: missing in 93.38
- [3]/round: missing in 93.38
- [4]/round: missing in 93.38
- [5]/round: missing in 93.38
- [6]/round: missing in 93.38
- [7]/round: missing in 93.38
- [8]/round: missing in 93.38
- [9]/round: missing in 93.38
- [10]/round: missing in 93.38
- [11]/round: missing in 93.38
- [12]/round: missing in 93.38
- [13]/round: missing in 93.38
- [14]/round: missing in 93.38
- [15]/round: missing in 93.38
- [16]/round: missing in 93.38
- [17]/round: missing in 93.38
- [18]/round: missing in 93.38
- [19]/round: missing in 93.38
- [20]/round: missing in 93.38
- [21]/fresh_card: "1,888" -> "160"
- [21]/fresh_total: 1888 -> 160
- [21]/round: missing in 93.38
- [21]/signature: "verification-ivd|hybrid|continuous|ewma|cap-gold|multi|natural|auprc|n/a|n/a" -> "verification-samd|autonomous|continuous|cusum|cap-imperfect|multi|natural|auroc|n/a|bonferroni"
- [21]/walk_card: "1,888" -> "160"
- [21]/walk_total: "1888" -> "160"
- [22]/fresh_card: "160" -> "1,888"
- [22]/fresh_total: 160 -> 1888
- [22]/round: missing in 93.38
- [22]/signature: "verification-samd|autonomous|continuous|cusum|cap-imperfect|multi|natural|auroc|n/a|bonferroni" -> "verification-ivd|hybrid|continuous|ewma|cap-gold|multi|natural|auprc|n/a|n/a"
- [22]/walk_card: "160" -> "1,888"
- [22]/walk_total: "160" -> "1888"
- [23]/fresh_card: "84" -> "19,134"
- [23]/fresh_total: 82.56255238528712 -> 19134
- [23]/round: missing in 93.38
- [23]/signature: "verification-samd|autonomous|continuous|sprt|fda|multi|enriched|auroc|n/a|holm" -> "verification-samd|assistive|initial|n/a|cap-gold|prognostic-time-to-event|natural|n/a|delta-nri|bonferroni"
- [23]/walk_card: "84" -> "19,134"
- [23]/walk_total: "82.56255238528712" -> "19134"
- [24]/fresh_card: "19,134" -> "84"

## `development-notes/publication-93.38/validation/p-pathway-census/raw/hidden-radio-check-index.json`
- /cases[0]/round: missing in 93.38
- /cases[1]/round: missing in 93.38
- /cases[2]/round: missing in 93.38
- /cases[3]/round: missing in 93.38
- /cases[4]/round: missing in 93.38
- /cases[5]/round: missing in 93.38
- /cases[6]/round: missing in 93.38
- /cases[7]/round: missing in 93.38
- /cases[8]/round: missing in 93.38
- /cases[9]/round: missing in 93.38
- /cases[10]/round: missing in 93.38
- /cases[11]/round: missing in 93.38
- /cases[12]/round: missing in 93.38
- /cases[13]/round: missing in 93.38
- /cases[14]/round: missing in 93.38
- /cases[15]/round: missing in 93.38
- /cases[16]/round: missing in 93.38
- /cases[17]/round: missing in 93.38
- /cases[18]/round: missing in 93.38
- /cases[19]/round: missing in 93.38
- /cases[20]/round: missing in 93.38
- /cases[21]/round: missing in 93.38
- /cases[22]/round: missing in 93.38
- /cases[23]/round: missing in 93.38
- /cases[24]/round: missing in 93.38
- /cases[25]/round: missing in 93.38
- /cases[26]/round: missing in 93.38
- /cases[27]/round: missing in 93.38
- /cases[28]/round: missing in 93.38
- /cases[29]/round: missing in 93.38
- /cases[30]/round: missing in 93.38
- /cases[31]/round: missing in 93.38
- /cases[32]/round: missing in 93.38
- /cases[33]/round: missing in 93.38
- /cases[34]/round: missing in 93.38
- /cases[35]/round: missing in 93.38
- /cases[36]/round: missing in 93.38
- /cases[37]/round: missing in 93.38
- /cases[38]/round: missing in 93.38
- /cases[39]/round: missing in 93.38

## `development-notes/publication-93.38/validation/p-pathway-census/raw/reopen-check-index.json`
- [0]/round: missing in 93.38
- [1]/round: missing in 93.38
- [2]/round: missing in 93.38
- [3]/round: missing in 93.38
- [4]/round: missing in 93.38
- [5]/round: missing in 93.38
- [6]/round: missing in 93.38
- [7]/round: missing in 93.38
- [8]/round: missing in 93.38
- [9]/round: missing in 93.38
- [10]/round: missing in 93.38
- [11]/round: missing in 93.38
- [12]/round: missing in 93.38
- [13]/round: missing in 93.38
- [14]/round: missing in 93.38
- [15]/round: missing in 93.38
- [16]/round: missing in 93.38
- [17]/round: missing in 93.38
- [18]/round: missing in 93.38
- [19]/round: missing in 93.38
- [20]/round: missing in 93.38
- [21]/round: missing in 93.38
- [22]/round: missing in 93.38
- [23]/round: missing in 93.38
- [24]/round: missing in 93.38
- [25]/round: missing in 93.38
- [26]/round: missing in 93.38
- [27]/round: missing in 93.38
- [28]/round: missing in 93.38
- [29]/round: missing in 93.38
- [30]/round: missing in 93.38
- [31]/round: missing in 93.38
- [32]/round: missing in 93.38
- [33]/round: missing in 93.38
- [34]/round: missing in 93.38
- [35]/round: missing in 93.38
- [36]/round: missing in 93.38
- [37]/round: missing in 93.38
- [38]/round: missing in 93.38
- [39]/round: missing in 93.38

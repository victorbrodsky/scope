# Census walk (study p) on 93.37 vs the stored 93.36 census

Stream 1, 2026-12-06. Worktree wt1 at f94b1078 (93.37: index.html SHA-256 ecfaefb3..., readable bf6aa0d2...). Stored values: `git show HEAD:development-notes/publication-93.36/validation/p-pathway-census/pathway-census.csv` (8,988 rows: 3,016 read on the frozen 93.36 build of round r6, 21be6acb/af45e6a9; 5,972 kept from the fifth build, round "final", 5b412123/862e9cc5, as `summary.md` states). The comparison uses `refresh_round.compare()` (Total at full precision, status, card, label, unit, the 200-character openings of the Active formula and the methods paragraph), plus the identifiers, stated reasons and invalid configurations as `build_tables.py` writes them (`s1/cmp_p_walk.py`).

## Runs (machine load average 23 to 69 during the walk)

| Run | Command (in wt1, NODE_PATH=test-suite/node_modules, nice -n 10) | Time |
|---|---|---|
| minified walk, all 8,988 | `walk.js --build $PWD/index.html --targets p937/p-all.json --out p937/p937.jsonl --conc 2` (targets in `refresh_round.order_key` order) | 7,648 s (127 min), 0 unreachable, 0 target mismatches, 0 group errors, 0 recheck differences, 0 page errors |
| readable sample, 307 | `walk.js --build $PWD/pathology-ai-sample-size-calculator.html --targets raw/r6-signatures-readable.json --valueSets p937/vs --out p937/walk-readable-937.jsonl --conc 1` | 2,161 s |
| A/B of the 52 non-EP12 differences | `s1/ab.sh alldiff s1/ab/all-diff.json`: walk.js on wt1/index.html and on a copy of freeze/calculator-93.36/index.html (s1/ab9336/), `--conc 2` | 229 s (93.37), 209 s (93.36) |

## Result

- Identical in Total (full precision), status, card, label and unit: **8,948 of 8,988**.
- Identical in every compared field (also formula and methods openings, identifiers, reasons, invalid configurations): 8,853.
- Differing only by the intended #689 EP12 wording: **83** (the identifier `ordinalPhaseFloorReason` of IVD-verification ordinal rows, "CLSI EP12-A2 covers binary re..." -> "CLSI EP12-A2 of 2008 covers b..."); the 84th EP12 row also differs in a simulation status (below). All 84 census rows that carry the EP12 note changed, and nothing else in them.
- Identifiers differ only in the simulation status `ordSim` ok -> skip (Assistive ordinal reader studies, census rows read on r6; Total and every text identical): **2** (`verification-samd|assistive|continuous|ewma|cap-gold|ordinal|enriched|n/a|n/a|n/a`, `verification-ivd|assistive|continuous|eprocess|cap-gold|ordinal|enriched|n/a|n/a|n/a`). The frozen 93.36 build re-run alone also reads `skip`, and the stored 93.36 readable-build walk (`raw/walk-readable-r6.jsonl`) reads `skip` for the sample rows where the minified census row reads `ok`: a page-history difference of the status identifier already present in 93.36, not a 93.37 change.
- Other differences: **50**, all in rows kept from the fifth build ("final"), all FDA-style periodic (drift-check) AUROC designs: 40 with a different Total (and card in 32 of them), 10 Hybrid rows with the same Total but a different Autonomous-arm line in the Active formula; every one now carries `apSim=ok` in its identifiers.
- **A/B**: each of the 52 (50 + 2) was walked again alone on 93.37 and on the frozen 93.36 copy. 93.37 alone = the 93.37 full walk in every field for 52 of 52 (no time-limit effect). 93.37 alone = frozen 93.36 alone in every field for 51 of 52; the 52nd differs only in the intended EP12 identifier. **None of the differences is caused by 93.37**: the 50 are census rows that the r6 round did not re-read (its selectors named CAP-style AUROC, not FDA-style; its samples flagged only the two groups it widened) and that the frozen 93.36 build itself computes differently from the fifth build.

| Pathway (census row read on the fifth build) | Total stored (fifth build) | 93.37 = frozen 93.36 | Card |
|---|---|---|---|
| validation, autonomous, periodic, FDA, single, AUROC (enriched and natural x 4 corrections, 8 rows) | 410.3153694445578 | 410.5263157894737 | 412 (unchanged) |
| verification-samd and verification-ivd, autonomous, periodic, FDA, single, AUROC, enriched (4 corrections each, 8 rows) | 315.21648608145154 | 326.3157894736842 | 316 -> 328 |
| the same, natural (8 rows) | 315.21648608145154 | 334.7368421052632 | 316 -> 336 |
| validation, autonomous, periodic, FDA, multi, AUROC, Bonferroni (enriched / natural) | 489.0746487648427 | 490.5263157894737 | 490 -> 492 / 490 -> 491 |
| the same, BH-FDR (enriched / natural) | 418.6791370301254 | 418.94736842105266 | 420 / 419 (unchanged) |
| the same, Holm (enriched / natural) | 423.25243908214804 | 425.2631578947369 | 424 -> 426 |
| the same, BY-FDR enriched / natural | 464.80401016465487 | 473.68421052631584 / 465.2631578947369 | 466 -> 474 / 465 -> 466 |
| verification-samd, autonomous, periodic, FDA, multi, AUROC, enriched: Bonferroni / BH / Holm / BY | 384.988 / 328.734 / 334.286 / 369.603 | 421.0526 / 347.3684 / 362.1053 / 391.5789 | 386->422 / 330->348 / 336->364 / 370->392 |
| the same, natural: Bonferroni / BH / Holm / BY | 384.988 / 328.734 / 334.286 / 369.603 | 412.6316 / 360 / 370.5263 / 397.8947 | 385->413 / 329->360 / 335->371 / 370->398 |
| Hybrid, periodic, FDA, AUROC: validation single and multi, verification-samd single, verification-ivd single and multi (enriched and natural, 10 rows) | Total unchanged (the reader arm binds: e.g. 2,178; 4,466; 1,888) | Active formula, Autonomous-arm line only: e.g. "⌈489.07 / 0.5000⌉ = 979" -> "⌈490.53 / 0.5000⌉ = 982"; multi-label IVD "binding row #1: 910 (Nauto = 455)" -> "1,158 (Nauto = 579)" | unchanged |

## Readable-build sample (307 pathways, 93.37 readable build)

Against the census rows: 307 of 307 identical in Total, status, card, label and unit; 290 identical in every field; 14 differ only by the EP12 identifier; 3 in the `ordSim` status (one also EP12). Against the stored 93.36 readable walk `raw/walk-readable-r6.jsonl`: 292 of 307 identical in every snapshot field (Total, status, card, label, unit, sticky Total, formula and methods openings, reasons, invalid configurations, every identifier); the other 15 differ only by the EP12 identifier.

# Detail: 93.37 minified walk (all 8,988) vs pathway-census.csv

Census rows compared: 8,988; walk records: 8,988; other records: {'base-settled': 75, 'group-done': 75}.

- identical in every compared field (Total at full precision, status, card, label, unit, formula and methods openings, identifiers, reasons, invalid configurations): 8,853
- identical in Total/status/card/label/unit: 8,948
- differing only by the intended #689 EP12 wording (text fields only): 83
- identifiers differ only in a simulation status (ordSim/apSim; Total and every text identical, or the EP12 wording): 2
- other text differences (Total/status/card/label/unit identical): 10
- Total, status, card, label or unit differs: 40
- no record in the walk: 0

## Total, status, card, label or unit differs (40)

- `validation|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bonferroni` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bh-fdr` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|holm` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|by-fdr` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bonferroni` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bh-fdr` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|holm` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|by-fdr` (census row read on final): nTotal, ids
  - nTotal: `410.3153694445578` -> `410.5263157894737`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bonferroni` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|holm` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|by-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bonferroni` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|holm` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|by-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bonferroni` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|holm` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|enriched|auroc|n/a|by-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `326.3157894736842`
  - card: `316` -> `328`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bonferroni` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|holm` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|autonomous|periodic|n/a|fda|single|natural|auroc|n/a|by-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `315.21648608145154` -> `334.7368421052632`
  - card: `316` -> `336`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multClaims=1; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|bonferroni` (census row read on final): nTotal, card, formula, ids
  - nTotal: `489.0746487648427` -> `490.5263157894737`
  - card: `490` -> `492`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=465; class 1 (p=0.500): n_total=465 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=466; class 1 (p=0.500): n_total=466 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|bh-fdr` (census row read on final): nTotal, ids
  - nTotal: `418.6791370301254` -> `418.94736842105266`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|holm` (census row read on final): nTotal, card, formula, ids
  - nTotal: `423.25243908214804` -> `425.2631578947369`
  - card: `424` -> `426`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=403; class 1 (p=0.500): n_total=403 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=404; class 1 (p=0.500): n_total=404 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|by-fdr` (census row read on final): nTotal, card, formula, ids
  - nTotal: `464.80401016465487` -> `473.68421052631584`
  - card: `466` -> `474`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=442; class 1 (p=0.500): n_total=442 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=450; class 1 (p=0.500): n_total=450 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|bonferroni` (census row read on final): nTotal, card, formula, ids
  - nTotal: `489.0746487648427` -> `490.5263157894737`
  - card: `490` -> `491`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=465; class 1 (p=0.500): n_total=465 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=466; class 1 (p=0.500): n_total=466 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|bh-fdr` (census row read on final): nTotal, ids
  - nTotal: `418.6791370301254` -> `418.94736842105266`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|holm` (census row read on final): nTotal, card, formula, ids
  - nTotal: `423.25243908214804` -> `425.2631578947369`
  - card: `424` -> `426`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=403; class 1 (p=0.500): n_total=403 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=404; class 1 (p=0.500): n_total=404 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|by-fdr` (census row read on final): nTotal, card, ids
  - nTotal: `464.80401016465487` -> `465.2631578947369`
  - card: `465` -> `466`
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|bonferroni` (census row read on final): nTotal, card, formula, ids
  - nTotal: `384.9879534970164` -> `421.0526315789474`
  - card: `386` -> `422`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=366; class 1 (p=0.500): n_total=366 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=400; class 1 (p=0.500): n_total=400 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, formula, ids
  - nTotal: `328.73361764978665` -> `347.3684210526316`
  - card: `330` -> `348`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=313; class 1 (p=0.500): n_total=313 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=330; class 1 (p=0.500): n_total=330 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|holm` (census row read on final): nTotal, card, formula, ids
  - nTotal: `334.2861837611128` -> `362.10526315789474`
  - card: `336` -> `364`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=318; class 1 (p=0.500): n_total=318 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=344; class 1 (p=0.500): n_total=344 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|enriched|auroc|n/a|by-fdr` (census row read on final): nTotal, card, formula, ids
  - nTotal: `369.6034752177221` -> `391.5789473684211`
  - card: `370` -> `392`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=352; class 1 (p=0.500): n_total=352 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=372; class 1 (p=0.500): n_total=372 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; enriched: balanced 50/50); Q₁* = Q₁ − AUROC₁`
  - ids: `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|bonferroni` (census row read on final): nTotal, card, formula, ids
  - nTotal: `384.9879534970164` -> `412.63157894736844`
  - card: `385` -> `413`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=366; class 1 (p=0.500): n_total=366 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=392; class 1 (p=0.500): n_total=392 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|bh-fdr` (census row read on final): nTotal, card, formula, ids
  - nTotal: `328.73361764978665` -> `360`
  - card: `329` -> `360`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=313; class 1 (p=0.500): n_total=313 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=342; class 1 (p=0.500): n_total=342 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|holm` (census row read on final): nTotal, card, formula, ids
  - nTotal: `334.2861837611128` -> `370.5263157894737`
  - card: `335` -> `371`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=318; class 1 (p=0.500): n_total=318 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=352; class 1 (p=0.500): n_total=352 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|autonomous|periodic|n/a|fda|multi|natural|auroc|n/a|by-fdr` (census row read on final): nTotal, card, formula, ids
  - nTotal: `369.6034752177221` -> `397.89473684210526`
  - card: `370` -> `398`
  - formula: `[multi-label per-label MAX] class 0 (p=0.500): n_total=352; class 1 (p=0.500): n_total=352 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² ` -> `[multi-label per-label MAX] class 0 (p=0.500): n_total=378; class 1 (p=0.500): n_total=378 → binding label 0 drives cohort; s₊ = 0.500 (the positive share; natural: p_pos = 0.500); Q₁* = Q₁ − AUROC₁² `
  - ids: `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `breakdown_source=autonomous; checkObjective=detect; driftSized=true; periodicMode=true; driftRule=normal; refModel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`

## Other text differences (10)

- `validation|hybrid|periodic|n/a|fda|single|enriched|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈489.07 / 0.5000⌉ = 979Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈490.53 / 0.5000⌉ = 982Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|hybrid|periodic|n/a|fda|single|natural|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈489.07 / 0.5000⌉ = 979Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈490.53 / 0.5000⌉ = 982Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|hybrid|periodic|n/a|fda|single|enriched|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈384.99 / 0.5000⌉ = 770Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈421.05 / 0.5000⌉ = 843Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-samd|hybrid|periodic|n/a|fda|single|natural|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈384.99 / 0.5000⌉ = 770Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈412.63 / 0.5000⌉ = 826Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|hybrid|periodic|n/a|fda|single|enriched|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈384.99 / 0.5000⌉ = 770Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈421.05 / 0.5000⌉ = 843Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|hybrid|periodic|n/a|fda|single|natural|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈384.99 / 0.5000⌉ = 770Reader arm (one claim, the Assistive des` -> `Hybrid mode (natural workflow routing):Autonomous arm (one claim, the Autonomous design's own): Nauto / Σj pj·aj, aj = (1 − Qj)·ccov,j = ⌈412.63 / 0.5000⌉ = 826Reader arm (one claim, the Assistive des`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=2; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=2; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|hybrid|periodic|n/a|fda|multi|enriched|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,134 (Nauto = 567)Reader arm (2 claims, o` -> `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,382 (Nauto = 691)Reader arm (2 claims, o`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=4; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=4; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `validation|hybrid|periodic|n/a|fda|multi|natural|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,134 (Nauto = 567)Reader arm (2 claims, o` -> `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,382 (Nauto = 691)Reader arm (2 claims, o`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=4; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=4; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|hybrid|periodic|n/a|fda|multi|enriched|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 910 (Nauto = 455)Reader arm (2 claims, one` -> `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,179 (Nauto = 590)Reader arm (2 claims, o`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=4; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=4; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`
- `verification-ivd|hybrid|periodic|n/a|fda|multi|natural|auroc|n/a|n/a` (census row read on final): formula, ids
  - formula: `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 910 (Nauto = 455)Reader arm (2 claims, one` -> `Hybrid mode (natural workflow routing):Autonomous arm (2 claims, one per label): Nauto,i = Nauto · (Ci / ai) / maxj Cj, aj = (1 − Qj)·ccov,j; binding row #1: 1,158 (Nauto = 579)Reader arm (2 claims, o`
  - ids (from character 310): `...odel=none; multApplied=true; multClaims=4; metricModel=auroc` -> `...odel=none; multApplied=true; multClaims=4; metricModel=auroc; apSim=ok`
  - ids_keys: `` -> `apSim None->ok`

## Simulation status only (identifiers) (2)

- `verification-samd|assistive|continuous|ewma|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
  - ids (from character 394): `...CAP SaMD verification: 60-case total; refModel=none; ordSim=ok; exactCheck=exact` -> `...CAP SaMD verification: 60-case total; refModel=none; ordSim=skip; exactCheck=exact`
  - ids_keys: `` -> `ordSim ok->skip`
- `verification-ivd|assistive|continuous|eprocess|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
  - ids (from character 408): `...on of a graded output: the SaMD 60-case total (CLSI EP12-A2 covers binary re; refModel=none; ordSim=ok; exactCheck=exact` -> `...on of a graded output: the SaMD 60-case total (CLSI EP12-A2 of 2008 covers b; refModel=none; ordSim=skip; exactCheck=exact`
  - ids_keys: `` -> `ordSim ok->skip`

## Intended #689 EP12 wording only (83)

- `verification-ivd|autonomous|initial|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|initial|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|initial|n/a|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|initial|n/a|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|initial|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|initial|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|periodic|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|cap-imperfect|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|cap-imperfect|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|cusum|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|sprt|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|ewma|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|autonomous|continuous|eprocess|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|initial|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|initial|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|initial|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|initial|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|periodic|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|periodic|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|periodic|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|periodic|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|cusum|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|sprt|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|ewma|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|eprocess|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|cusum|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|sprt|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|ewma|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|eprocess|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|cusum|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|sprt|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|ewma|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|cusum|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|sprt|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|ewma|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|assistive|continuous|eprocess|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|initial|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|initial|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|initial|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|initial|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|periodic|n/a|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|periodic|n/a|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|periodic|n/a|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|periodic|n/a|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|cusum|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|sprt|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|ewma|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|eprocess|fda|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|cusum|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|sprt|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|ewma|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|eprocess|fda|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|cusum|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|sprt|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|ewma|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|eprocess|cap-gold|ordinal|enriched|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|cusum|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|sprt|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|ewma|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids
- `verification-ivd|hybrid|continuous|eprocess|cap-gold|ordinal|natural|n/a|n/a|n/a` (census row read on r6): ids


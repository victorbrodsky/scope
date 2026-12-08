# Study d3: the AUROC plans under other score shapes: summary

> **Release 93.37 (2026-12-06).** In this package the page readings of the study were taken again on SCOPE 93.37 (readable build SHA-256 `bf6aa0d2802947df3cb8fb171514a7ba781e2b2e8b69f713a1764f6f2ff7bb38`, minified `ecfaefb3a80b98924ca07af2a45f889fa9a5b1690c3e139b0777dbc533515b65`, the release candidate; the release differs from it only by #695 and #696 (page side, Assistive designs: a record status and a leftover note), which change no value this study reads) with its registered scripts and design files, unchanged; the result files that hold those readings are the 93.37 ones. Every planned count equals the reading this summary reports (the frozen 93.36 release); the methods differ only in the version they print. The simulations, which take their counts from those readings, were not run again: their inputs are unchanged. The comparison of every file with its 93.36 reading: `../../logs/reproduction-93.37.md`.

Protocol: `protocol.md`. Results: `results/cells.csv`; SCOPE values `results/scope-values.json`.

- Planned interval (estimation route): coverage at least 0.9588 (K3, binormal 2; limit 0.9394); 90 of 90 cells within the criterion.
- The earlier plan (the Hanley-McNeil logit interval with z, at the count of its closed form): coverage 0.9382 to 0.9995 (no criterion).
- Planned test (testing route): type I error at most 0.0272 (F4, binormal 2; limit 0.0313); 60 of 60 cells within the criterion.
- Plans: K1 64 per class (q_U 2.780, q_L 2.115; earlier plan 38); K2 270 cases (q_U 3.480, q_L 2.115; earlier plan 178); K3 90 per class (q_U 2.037, q_L 2.089; earlier plan 82); K4 178 per class (q_U 2.062, q_L 2.119; earlier plan 151); K5 111 per class (q_U 2.595, q_L 2.171; earlier plan 81); K6 700 cases (q_U 2.429, q_L 2.148; earlier plan 699); F1 44 per class; F2 123 per class; F3 191 cases; F4 105 per class.

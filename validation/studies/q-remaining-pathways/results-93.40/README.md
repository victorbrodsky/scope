# The run of this study on SCOPE 93.40

These files were written by this study's scripts run on SCOPE release 93.40 (release 450), the build at commit `4b859f3ef3d8`: minified `index.html` SHA-256 `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.40.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/q-remaining-pathways/scope_values.js pathology-ai-sample-size-calculator.html
    nice -n 10 node validation/studies/q-remaining-pathways/scope_values.js index.html - scope-values-minified.json
    nice -n 10 node validation/studies/q-remaining-pathways/scope_functions.js
    nice -n 10 node validation/studies/q-remaining-pathways/hybrid_identities.js pathology-ai-sample-size-calculator.html
    nice -n 10 node validation/studies/q-remaining-pathways/hybrid_identities.js index.html hybrid-identities-minified.csv
    nice -n 10 node validation/studies/q-remaining-pathways/hybrid_prognostic_corrections.js pathology-ai-sample-size-calculator.html
    nice -n 10 node validation/studies/q-remaining-pathways/hybrid_prognostic_corrections.js index.html hybrid-prognostic-corrections-minified.csv
    python3 validation/studies/q-remaining-pathways/compare_builds.py

Files: 8.

Compared with the 93.39 run: the eight binned designs carry the explainer chosen by its key (`_o9binExplainerKey`, "equal") and its text
reads "per-bin minimum × K" (#788, 93.40); three methods texts that the 93.39 run read while the planning interval was computing are complete
here. This run read the minified build's intervals too, so `build-comparison.csv` compares 2,964 quantities, all equal.

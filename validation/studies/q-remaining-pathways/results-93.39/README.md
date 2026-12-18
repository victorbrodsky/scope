# The run of this study on SCOPE 93.39

These files were written by this study's scripts run on SCOPE release 93.39 (release 449), the build at commit `6f33ee3ae7bc`: minified `index.html` SHA-256 `bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.39.md` compares them with the earlier values.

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

Readings under load: four methods texts of `scope-values.json` hold "[95% uncertainty interval computing…]" in place of the interval sentence. Read again alone, each gave the stored sentence; see `logs/reproduction-93.39.md`, note 4. This run read the minified build's intervals too (the registered run took its Totals only), so `build-comparison.csv` compares 2,964 quantities, all equal (note 3).

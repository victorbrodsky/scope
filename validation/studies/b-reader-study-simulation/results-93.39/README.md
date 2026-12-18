# The run of this study on SCOPE 93.39

These files were written by this study's scripts run on SCOPE release 93.39 (release 449), the build at commit `6f33ee3ae7bc`: minified `index.html` SHA-256 `bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.39.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js index.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-min.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js pathology-ai-sample-size-calculator.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-src.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-cells-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-min.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js pathology-ai-sample-size-calculator.html <scratch>/b-in-cells-src.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-src.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-solve-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-solve-min.json

Files: 5.

`b_scope_predict.js` reads the stored rows: `<scratch>/b-in-<name>.json` is the array `rows` of the registered `results/scope-function-level-<name>.json`.

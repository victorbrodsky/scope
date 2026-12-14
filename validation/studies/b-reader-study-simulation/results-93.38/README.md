# The run of this study on SCOPE 93.38

These files were written by this study's scripts run on SCOPE release 93.38 (release 448), the build at commit `402edfd7583b`: minified `index.html` SHA-256 `815aff5fc41822fdb271cd9db29c01f717fa17473eb1b52f19afc55caecad938`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `565ca5ca312a613148488e9d9fdd9af6b16daa621c80900d42a08e572cc91c7c`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.38.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js index.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-min.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js pathology-ai-sample-size-calculator.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-src.json
    node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-cells-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-min.json
    node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js pathology-ai-sample-size-calculator.html <scratch>/b-in-cells-src.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-src.json
    node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-solve-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-solve-min.json

Files: 5.

`b_scope_predict.js` reads the stored rows: `<scratch>/b-in-<name>.json` is the array `rows` of the registered `results/scope-function-level-<name>.json`.

# The run of this study on SCOPE 93.40

These files were written by this study's scripts run on SCOPE release 93.40 (release 450), the build at commit `4b859f3ef3d8`: minified `index.html` SHA-256 `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.40.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js index.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-min.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_page.js pathology-ai-sample-size-calculator.html validation/studies/b-reader-study-simulation/results/page-plans-input.json validation/studies/b-reader-study-simulation/results/scope-page-plans-src.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-cells-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-min.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js pathology-ai-sample-size-calculator.html <scratch>/b-in-cells-src.json validation/studies/b-reader-study-simulation/results/scope-function-level-cells-src.json
    nice -n 10 node validation/studies/b-reader-study-simulation/scripts/b_scope_predict.js index.html <scratch>/b-in-solve-min.json validation/studies/b-reader-study-simulation/results/scope-function-level-solve-min.json

Files: 5.

`b_scope_predict.js` reads the stored rows: `<scratch>/b-in-<name>.json` is the array `rows` of the registered `results/scope-function-level-<name>.json`.

Compared with the 93.39 run: every number is identical; one plan's floor line and methods sentence read "N_min^MRMC = 20 per class × 2
classes = 40 total" and "the per-class floor" (#781, the re-release of 93.39 of 2026-12-19, after the 93.39 run).

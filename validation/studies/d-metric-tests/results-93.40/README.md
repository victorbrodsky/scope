# The run of this study on SCOPE 93.40

These files were written by this study's scripts run on SCOPE release 93.40 (release 450), the build at commit `4b859f3ef3d8`: minified `index.html` SHA-256 `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.40.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/d-metric-tests/scope_values.js
    nice -n 10 node validation/studies/d-metric-tests/scope_ap_interval.js
    cd validation/studies/d-metric-tests && nice -n 10 Rscript verify_implementations.R

Files: 3.

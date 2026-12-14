# The run of this study on SCOPE 93.38

These files were written by this study's scripts run on SCOPE release 93.38 (release 448), the build at commit `402edfd7583b`: minified `index.html` SHA-256 `815aff5fc41822fdb271cd9db29c01f717fa17473eb1b52f19afc55caecad938`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `565ca5ca312a613148488e9d9fdd9af6b16daa621c80900d42a08e572cc91c7c`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.38.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 node validation/studies/d-metric-tests/scope_values.js
    nice -n 10 node validation/studies/d-metric-tests/scope_ap_interval.js
    cd validation/studies/d-metric-tests && nice -n 10 Rscript verify_implementations.R

Files: 3.

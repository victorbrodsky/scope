# The run of this study on SCOPE 93.40

These files were written by this study's scripts run on SCOPE release 93.40 (release 450), the build at commit `4b859f3ef3d8`: minified `index.html` SHA-256 `93eba86512a00ae2fe21ef65433f9e09c88c654baec3e3f3d528351a5e3b5e64`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `739d7ee6d6add1f2f67e06181d65876869eaae9d1d2d13f4e584b0bf4080b2e0`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.40.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 bash validation/studies/t-training-pathways/run_page_reads.sh
    nice -n 10 python3 validation/studies/t-training-pathways/check_stored_inputs.py HEAD

Files: 25.

Readings under load: two monitoring designs of `phase-contrasts.json` were read while the page was still computing (load average up to
about 500): Autonomous prognostic FDA-style continuous monitoring (entry 29: no "Achievable power" card, the methods' interval sentence
"computing") and the Hybrid CAP-style continuous-monitoring design (entry 44: no "Achievable power" card). Read again alone with the
registered reader's timing, each gave the stored values (0.901 and 0.800); see `logs/reproduction-93.40.md`, note 2.

`stored-inputs-check.json` names the git revision `be47b002` for the stored reads: the run worked in a git-archive copy of commit
`4b859f3e` with the package copied from 93.39 (`make_package_940.py`), committed in a local scratch repository so that the study's
scripts could read the stored values with `git show`; that revision holds the 93.39 package's stored reads.

# The run of this study on SCOPE 93.39

These files were written by this study's scripts run on SCOPE release 93.39 (release 449), the build at commit `6f33ee3ae7bc`: minified `index.html` SHA-256 `bc9e5433932b0a245866e02951c1f66798296fc40ce8e9b31f91c6134720261f`, readable `pathology-ai-sample-size-calculator.html` SHA-256 `6fccfc914b6df2bad0273dbb0a388fa52e387f5ca73564d2b12c7b06841c5087`. They keep the run's own results beside the registered run in `results/` (the registered files stay as registered), so that every data file names the release it was produced on. The paper package's record `logs/reproduction-93.39.md` compares them with the earlier values.

Commands (from the repository root):

    nice -n 10 bash validation/studies/t-training-pathways/run_page_reads.sh
    nice -n 10 python3 validation/studies/t-training-pathways/check_stored_inputs.py HEAD

Files: 25.

Readings under load: six monitoring designs of `phase-contrasts.json` were read while the "Achievable power" card was still computing (the card is missing there). Read again alone, each gave the stored value; see `logs/reproduction-93.39.md`, note 4.

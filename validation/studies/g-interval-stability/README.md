# Validation study (g): stability and status accounting of the planning interval

Re-runs the engine of the planning interval of the Total on 19 designs (two seed sequences, up to 5,000 draws each) to check that the interval is stable as the number of draws grows and that every draw is accounted for by its state.

The results are in `summary.md` and the result files; the protocol fixed the designs, the analyses and the criteria before the run (in the archive).

## Re-running it

From the root of the repository: `bash validation/studies/g-interval-stability/scripts/run_all.sh`.

The scripts that read SCOPE drive the two calculator files of the repository root in Chromium with Playwright (`npm install --prefix validation`, then `npx --prefix validation playwright install chromium`; or set `NODE_PATH` to a folder that holds playwright) or cut SCOPE's own functions from the readable build; the R scripts load their packages at the top, and the versions of the original run are in the `R-session*.txt` files. A script that first checks that the calculator files are the frozen release (`freeze/verify_freeze.sh`, listed below where a script does) needs the archive's `frozen-build/` folder, which keeps the layout of the development repository: check the files with the archive's `release.sha256` instead.

Some scripts read or name files that this repository does not hold: `freeze/manifest-v93.400.tsv` (`scripts/make_summary.py`); `freeze/verify_freeze.sh` (`scripts/run_all.sh`, `scripts/run_reread.sh`). The archive holds the paper package as a whole; the tools of the development test suite are not published.

## Files

| File | What it is |
|---|---|
| `results-93.38/README.md` | result |
| `results-93.38/block-endpoints.csv` | result |
| `results-93.38/builds.json` | result |
| `results-93.38/derived-cards.csv` | result |
| `results-93.38/draws/assistive-reader.json` | result |
| `results-93.38/draws/binned-ki67.json` | result |
| `results-93.38/draws/cap-auroc.json` | result |
| `results-93.38/draws/corr-calibration.json` | result |
| `results-93.38/draws/corr-pearson.json` | result |
| `results-93.38/draws/default-cap-imperfect.json` | result |
| `results-93.38/draws/fda-mcc.json` | result |
| `results-93.38/draws/fda-sesp.json` | result |
| `results-93.38/draws/hybrid.json` | result |
| `results-93.38/draws/multi-label.json` | result |
| `results-93.38/draws/ordinal-gleason.json` | result |
| `results-93.38/draws/periodic-er.json` | result |
| `results-93.38/draws/periodic-prostate01.json` | result |
| `results-93.38/draws/prognostic-prostate.json` | result |
| `results-93.38/draws/prognostic-training.json` | result |
| `results-93.38/draws/training-foundation.json` | result |
| `results-93.38/draws/units-in-part-040-parts.json` | result |
| `results-93.38/draws/units-in-part-040.json` | result |
| `results-93.38/draws/units-in-part.json` | result |
| `results-93.38/endpoint-stability.csv` | result |
| `results-93.38/headline.json` | result |
| `results-93.38/interval-stability.csv` | result |
| `results-93.38/parity.json` | result |
| `results-93.38/pilot-timing.json` | result |
| `results-93.38/status-accounting.csv` | result |
| `results-93.38/status-reasons.csv` | result |
| `results-93.38/summary.csv` | result |
| `results-93.38/summary.md` | result |
| `results-93.38/table.md` | result |
| `results-93.38/tables/sup-interval-stability.md` | result |
| `results-93.38/unit-plan-draws.csv` | result |
| `results-93.38/unresolved-branch-check.json` | result |
| `results-93.39/README.md` | result |
| `results-93.39/block-endpoints.csv` | result |
| `results-93.39/builds.json` | result |
| `results-93.39/derived-cards.csv` | result |
| `results-93.39/draws/assistive-reader.json` | result |
| `results-93.39/draws/binned-ki67.json` | result |
| `results-93.39/draws/cap-auroc.json` | result |
| `results-93.39/draws/corr-calibration.json` | result |
| `results-93.39/draws/corr-pearson.json` | result |
| `results-93.39/draws/default-cap-imperfect.json` | result |
| `results-93.39/draws/fda-mcc.json` | result |
| `results-93.39/draws/fda-sesp.json` | result |
| `results-93.39/draws/hybrid.json` | result |
| `results-93.39/draws/multi-label.json` | result |
| `results-93.39/draws/ordinal-gleason.json` | result |
| `results-93.39/draws/periodic-er.json` | result |
| `results-93.39/draws/periodic-prostate01.json` | result |
| `results-93.39/draws/prognostic-prostate.json` | result |
| `results-93.39/draws/prognostic-training.json` | result |
| `results-93.39/draws/training-foundation.json` | result |
| `results-93.39/draws/units-in-part-040-parts.json` | result |
| `results-93.39/draws/units-in-part-040.json` | result |
| `results-93.39/draws/units-in-part.json` | result |
| `results-93.39/endpoint-stability.csv` | result |
| `results-93.39/headline.json` | result |
| `results-93.39/interval-stability.csv` | result |
| `results-93.39/parity.json` | result |
| `results-93.39/pilot-timing.json` | result |
| `results-93.39/status-accounting.csv` | result |
| `results-93.39/status-reasons.csv` | result |
| `results-93.39/summary.csv` | result |
| `results-93.39/summary.md` | result |
| `results-93.39/table.md` | result |
| `results-93.39/tables/sup-interval-stability.md` | result |
| `results-93.39/unit-plan-draws.csv` | result |
| `results-93.39/unresolved-branch-check.json` | result |
| `results-93.40/README.md` | result |
| `results-93.40/block-endpoints.csv` | result |
| `results-93.40/builds.json` | result |
| `results-93.40/derived-cards.csv` | result |
| `results-93.40/draws/assistive-reader.json` | result |
| `results-93.40/draws/binned-ki67.json` | result |
| `results-93.40/draws/cap-auroc.json` | result |
| `results-93.40/draws/corr-calibration.json` | result |
| `results-93.40/draws/corr-pearson.json` | result |
| `results-93.40/draws/default-cap-imperfect.json` | result |
| `results-93.40/draws/fda-mcc.json` | result |
| `results-93.40/draws/fda-sesp.json` | result |
| `results-93.40/draws/hybrid.json` | result |
| `results-93.40/draws/multi-label.json` | result |
| `results-93.40/draws/ordinal-gleason.json` | result |
| `results-93.40/draws/periodic-er.json` | result |
| `results-93.40/draws/periodic-prostate01.json` | result |
| `results-93.40/draws/prognostic-prostate.json` | result |
| `results-93.40/draws/prognostic-training.json` | result |
| `results-93.40/draws/training-foundation.json` | result |
| `results-93.40/draws/units-in-part-040-parts.json` | result |
| `results-93.40/draws/units-in-part-040.json` | result |
| `results-93.40/draws/units-in-part.json` | result |
| `results-93.40/endpoint-stability.csv` | result |
| `results-93.40/headline.json` | result |
| `results-93.40/interval-stability.csv` | result |
| `results-93.40/parity.json` | result |
| `results-93.40/pilot-timing.json` | result |
| `results-93.40/status-accounting.csv` | result |
| `results-93.40/status-reasons.csv` | result |
| `results-93.40/summary.csv` | result |
| `results-93.40/summary.md` | result |
| `results-93.40/table.md` | result |
| `results-93.40/tables/sup-interval-stability.md` | result |
| `results-93.40/unit-plan-draws.csv` | result |
| `results-93.40/unresolved-branch-check.json` | result |
| `results/block-endpoints.csv` | result |
| `results/builds.json` | result |
| `results/derived-cards.csv` | result |
| `results/draws/assistive-reader.json` | result |
| `results/draws/binned-ki67.json` | result |
| `results/draws/cap-auroc.json` | result |
| `results/draws/corr-calibration.json` | result |
| `results/draws/corr-pearson.json` | result |
| `results/draws/default-cap-imperfect.json` | result |
| `results/draws/fda-mcc.json` | result |
| `results/draws/fda-sesp.json` | result |
| `results/draws/hybrid.json` | result |
| `results/draws/multi-label.json` | result |
| `results/draws/ordinal-gleason.json` | result |
| `results/draws/periodic-er.json` | result |
| `results/draws/periodic-prostate01.json` | result |
| `results/draws/prognostic-prostate.json` | result |
| `results/draws/prognostic-training.json` | result |
| `results/draws/training-foundation.json` | result |
| `results/draws/units-in-part-040-parts.json` | result |
| `results/draws/units-in-part-040.json` | result |
| `results/draws/units-in-part.json` | result |
| `results/endpoint-stability.csv` | result |
| `results/headline.json` | result |
| `results/interval-stability.csv` | result |
| `results/parity.json` | result |
| `results/pilot-timing.json` | result |
| `results/run-log.txt` | result |
| `results/run-record-final.json` | result |
| `results/run-record.json` | result |
| `results/status-accounting.csv` | result |
| `results/status-reasons.csv` | result |
| `results/summary.csv` | result |
| `results/table.md` | result |
| `results/unit-plan-draws.csv` | result |
| `results/unresolved-branch-check.json` | result |
| `scripts/analyze.js` | script |
| `scripts/interval_stability.js` | script |
| `scripts/make_summary.py` | script |
| `scripts/run_all.sh` | script |
| `scripts/run_reread.sh` | script |
| `scripts/unresolved_branch_check.js` | script |
| `summary.md` | the results, written by the scripts |

Left out of this repository (the archive keeps them):

- The registered protocol: it names a ticket of the development tracker: `protocol.md`
- Writes a supplementary-table fragment of the article (tables/), which this repository does not hold: `scripts/make_sup_table.py`

## Published methods and values it relies on

- Morris TP, White IR, Crowther MJ. Using simulation studies to evaluate statistical methods. *Stat Med*. 2019;38(11):2074-2102. doi:10.1002/sim.8086. [https://doi.org/10.1002/sim.8086](https://doi.org/10.1002/sim.8086)

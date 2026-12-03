#!/bin/bash
# Validation study (d3): the whole run, from the repository root, on the frozen build.
#   bash validation/studies/d3-auroc-robustness/scripts/run_d3.sh final   the registered run (run record, results/)
#   bash .../run_d3.sh dev [factor]                                                                  a development run (results-dev/, fewer studies)
set -eu
MODE=${1:-final}; ST=validation/studies/d3-auroc-robustness; REG=development-notes/hand-off-93-36-materials/scripts/preregister_studies.py
if [ "$MODE" = final ]; then OUT=$ST/results; FACT=1; bash validation/freeze/verify_freeze.sh; python3 $REG start d3
else OUT=$ST/results-dev; FACT=${2:-0.1}; mkdir -p $OUT; echo "development run (factor $FACT): not results" > $OUT/DEVELOPMENT-RUN-NOT-RESULTS.txt; fi
mkdir -p $OUT
D3_OUT=$OUT node $ST/scripts/d3_values.js
D3_OUT=$OUT D3_REPS=$FACT Rscript $ST/scripts/d3_sim.R
python3 $ST/scripts/paper_text.py $OUT
python3 $ST/scripts/make_summary.py $OUT
if [ "$MODE" = final ]; then python3 $REG finish d3; fi
echo "study d3 ($MODE) done: $OUT"

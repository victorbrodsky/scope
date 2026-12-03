#!/bin/bash
# Validation study (d2): the whole run, from the repository root, on the frozen build.
#   bash validation/studies/d2-auprc-robustness/scripts/run_d2.sh final   the registered run (run record, results/)
#   bash .../run_d2.sh dev [factor]                                                                  a development run (results-dev/, fewer studies)
set -eu
MODE=${1:-final}; ST=validation/studies/d2-auprc-robustness; REG=development-notes/hand-off-93-36-materials/scripts/preregister_studies.py
if [ "$MODE" = final ]; then OUT=$ST/results; FACT=1; bash validation/freeze/verify_freeze.sh; python3 $REG start d2
else OUT=$ST/results-dev; FACT=${2:-0.1}; mkdir -p $OUT; echo "development run (factor $FACT): not results" > $OUT/DEVELOPMENT-RUN-NOT-RESULTS.txt; fi
mkdir -p $OUT
D2_OUT=$OUT node $ST/scripts/d2_values.js
D2_OUT=$OUT D2_REPS=$FACT Rscript $ST/scripts/d2_sim.R
python3 $ST/scripts/paper_text.py $OUT
python3 $ST/scripts/make_summary.py $OUT
if [ "$MODE" = final ]; then python3 $REG finish d2; fi
echo "study d2 ($MODE) done: $OUT"

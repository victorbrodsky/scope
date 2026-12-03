#!/bin/bash
# #566 follow-up (exploratory, outside the registered protocol of study k): the claims on units inside a part whose plan was the design effect
# alone, measured on the frozen build: SCOPE's plans are read from the page (read_plans.js: an imperfect reference, balanced accuracy, MCC,
# F1, the drift test of a Hybrid periodic check with Q = 0 and the Autonomous drift test beside it; rho_u 0.02 / 0.10 / 0.40, CV_u 0 / 0.5),
# and the planned analysis on the clustered units (each count at its effective size, rho_u known) is simulated at the parts of each plan
# (sim_outside.R, study k's generators). Run from the repository root:
#   bash validation/studies/k-clustered-units/followup-566/run.sh
# Writes plans-after.json, cells-after.csv and power-after.csv here. plans-before.json and power-before.csv are the record of the build
# before the follow-up (the sixth-build scripts with the A2 rule of #566 only), kept for the comparison; that build is not frozen.
set -e
F=validation/studies/k-clustered-units/followup-566
export NODE_PATH=$PWD/validation/node_modules
node $F/read_plans.js pathology-ai-sample-size-calculator.html $F/plans-after.json
python3 $F/make_cells.py $F/plans-after.json $F/cells-after.csv planned
Rscript $F/sim_outside.R $F/cells-after.csv 20000 $F/power-after.csv

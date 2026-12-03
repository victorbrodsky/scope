#!/bin/bash
# Validation study (g): the whole run in the order of the protocol. Run from the repository root:
#   bash validation/freeze/verify_freeze.sh      (the root files must be the frozen release)
#   export SCOPE_G_BUILDS=<folder that holds index.html and pathology-ai-sample-size-calculator.html>   (default: the repository root)
#   bash validation/studies/g-interval-stability/scripts/run_all.sh
# One browser and one page at a time. Every step can be repeated for single designs (see the head of interval_stability.js).
# Stage 1 skips a design whose draws file exists: move results/draws/ away to collect every design again.
set -u
export NODE_PATH="$PWD/validation/node_modules"
G=validation/studies/g-interval-stability
node $G/scripts/interval_stability.js pilot
# stage 1: the page's own 500-draw run and draws 1 to 500 of both sequences, every design
node $G/scripts/interval_stability.js run500
# reproducibility: readable build and background worker at 500 draws
node $G/scripts/interval_stability.js parity default-cap-imperfect binned-ki67 hybrid assistive-reader units-in-part units-in-part-040 units-in-part-040-parts
# stage 2: draws 501 to 5,000; the unit plans first, then the other designs in ascending order of the pilot's time per draw
UNITS="units-in-part units-in-part-040 units-in-part-040-parts"
REST=$(node -e 'const r=require(process.argv[1]); const u=process.argv[2].split(" "); console.log(r.filter(x=>!u.includes(x.id)&&Number.isFinite(x.msPerDraw)).sort((a,b)=>a.msPerDraw-b.msPerDraw).map(x=>x.id).join(" "))' "$PWD/$G/results/pilot-timing.json" "$UNITS")
node $G/scripts/interval_stability.js extend $UNITS $REST
# reproducibility: background worker with the draws field at 5,000
node $G/scripts/interval_stability.js parity worker5000 default-cap-imperfect binned-ki67
# exploratory: the unresolved branch of the status accounting (no Monte Carlo run)
node $G/scripts/unresolved_branch_check.js
node $G/scripts/analyze.js
python3 $G/scripts/make_summary.py
python3 $G/scripts/make_sup_table.py

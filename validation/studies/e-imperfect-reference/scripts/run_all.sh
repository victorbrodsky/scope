#!/bin/bash
# Validation study (e): the whole study in the order of the protocol. Run from the repository root:
#   bash validation/studies/e-imperfect-reference/scripts/run_all.sh [--skip-scope]
# --skip-scope keeps results/scope-values*.json (the values read from SCOPE) and repeats only the R and table steps.
# Each R script runs on one core; scope_values.js opens one browser at a time.
set -euo pipefail
D=validation/studies/e-imperfect-reference
mkdir -p "$D/logs"
if [ "${1:-}" != "--skip-scope" ]; then
  export NODE_PATH="$PWD/validation/node_modules"
  node "$D/scripts/scope_values.js" index.html > "$D/logs/scope-values-min.log" 2>&1
  node "$D/scripts/scope_values.js" pathology-ai-sample-size-calculator.html > "$D/logs/scope-values-source.log" 2>&1
fi
sums() { (cd "$D/results" && md5 -r sim-main.csv sim-sensitivity.csv sim-simultaneous.csv model-check.csv exact-enumeration.csv dgm-check.csv 2>/dev/null || md5sum sim-main.csv sim-sensitivity.csv sim-simultaneous.csv model-check.csv exact-enumeration.csv dgm-check.csv); }
# the simulation twice: the two sets of result files must be byte-identical (fixed seeds)
Rscript "$D/scripts/sim_imperfect_reference.R" > "$D/logs/sim-run1.log" 2>&1
sums > "$D/logs/md5-run1.txt"
Rscript "$D/scripts/sim_imperfect_reference.R" > "$D/logs/sim-run2.log" 2>&1
sums > "$D/logs/md5-run2.txt"
cmp "$D/logs/md5-run1.txt" "$D/logs/md5-run2.txt" && echo "the two runs are byte-identical"
# exploratory (added after the main results were seen): six five-class test cells again with 1,000,000 studies each
Rscript "$D/scripts/exploratory_size_check.R" > "$D/logs/exploratory-size-check.log" 2>&1
Rscript "$D/scripts/make_summary.R"
python3 "$D/scripts/make_tables.py" > /dev/null
python3 "$D/scripts/make_summary_md.py"
python3 "$D/scripts/make_sup_tables.py"

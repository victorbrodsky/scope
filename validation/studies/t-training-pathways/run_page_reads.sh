#!/bin/bash
# The page reads of the study (second amendment of 2026-11-26 and amendment of 2026-11-27 in protocol.md): every step of run_all.sh that reads the page. The
# independent recomputation (independent_training.R) and the simulation of aim 5 (simulate_observed_events.R) are not run: they read only
# the values the page reads record, and their results are kept when those values are unchanged (see the protocol). After the values they
# read have been compared with the stored reads, the tables are written as in run_all.sh (make_tables.py, make_summary_tables.py,
# make_summary.py, make_sup_tables.py).
# Usage (from the repository root, after freeze/verify_freeze.sh):
#   bash validation/studies/t-training-pathways/run_page_reads.sh [minified-build]
D="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$D/../../../.." && pwd)"; cd "$ROOT" || exit 1
export NODE_PATH="$ROOT/validation/node_modules"
MIN="${1:-index.html}"; R="$D/results"; mkdir -p "$R"
echo '[]' > "$R/builds-read.json"      # the record of the files this run reads starts empty
step() { local name="$1"; shift; echo "== $name: $(date '+%H:%M:%S')"; "$@" > "$R/$name.log" 2>&1; echo "   exit $? $(date '+%H:%M:%S')"; }
step defaults-readable   node "$D/run_defaults.js"
[ -n "$MIN" ] && step defaults-minified node "$D/run_defaults.js" "$MIN"
step inputs              node "$D/run_inputs.js"
step prog-cards          node "$D/run_prog_cards.js"
step grid                node "$D/run_grid.js"
step sensitivity         node "$D/run_sensitivity.js"
step contrasts           node "$D/run_contrasts.js"
echo "== page reads done $(date '+%H:%M:%S')"

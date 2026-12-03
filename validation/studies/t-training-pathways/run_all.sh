#!/bin/bash
# Runs the whole study in order, one browser at a time, with a log per step in results/.
# Usage (from the repository root):
#   bash validation/studies/t-training-pathways/run_all.sh [minified-build]
# The readable build is read from the repository root, or from the folder named in SCOPE_BUILD_DIR.
# minified-build: the minified build of the same release (default: index.html at the repository root, the release's own minified file);
#   run freeze/verify_freeze.sh first: it confirms that the root files are the frozen release.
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
step independent         Rscript "$D/independent_training.R"
step simulate            Rscript "$D/simulate_observed_events.R"
step sensitivity         node "$D/run_sensitivity.js"
step contrasts           node "$D/run_contrasts.js"
step tables              bash -c "python3 '$D/make_tables.py' && python3 '$D/make_summary_tables.py' && python3 '$D/make_summary.py' && python3 '$D/make_sup_tables.py'"
echo "== done $(date '+%H:%M:%S')"

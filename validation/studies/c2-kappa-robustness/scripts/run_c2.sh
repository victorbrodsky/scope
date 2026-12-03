#!/bin/bash
# Validation study (c2): the whole run, from the repository root.
#   bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh final [cores]
#   bash validation/studies/c2-kappa-robustness/scripts/run_c2.sh dev [reps] [cores]
# final  the registered run (protocol.md: 100,000 simulated studies per cell, seed base 64300000) into results/ and summary.md. It
#        starts and finishes the run record with development-notes/hand-off-93-36-materials/scripts/preregister_studies.py (study id
#        c2), which refuses to start unless protocol.md is the registered protocol.
# dev    a development run (default 2,000 simulated studies per cell, seed base 69300000) into results-dev/; every file it writes
#        says that it is a development output. Not results.
# Steps: verify_freeze.sh (the root files are the frozen release); the page reading of the readable build by study c's reader
# (scope_values.js, all 22 designs) into <out>/scope-values.json and of the drift check of each design (scripts/drift_values.js) into
# <out>/drift-values.json; c2_sim.R check, then run; make_summary.py; paper_text.py.
# Environment: NODE_PATH, a node_modules folder that holds playwright (default validation/node_modules of this checkout);
#              SKIP_PAGE=1 (dev only) copies study c's page reading of the same build (C_VALUES, default study c's results/scope-values.json)
#              instead of reading the validation plans again; DEV_UNFROZEN=1 (dev only) tests the code on a build that is not yet frozen.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
PUB=validation
S=$PUB/validation/c2-kappa-robustness
C=$PUB/validation/c-weighted-kappa
MODE="${1:-}"
case "$MODE" in
  final) OUT=$S/results; REPS=100000; SEED0=64300000; CORES="${2:-2}" ;;
  dev)   OUT=$S/results-dev; REPS="${2:-2000}"; SEED0=69300000; CORES="${3:-2}" ;;
  *) echo "usage: run_c2.sh final [cores] | dev [reps] [cores]"; exit 2 ;;
esac
export NODE_PATH="${NODE_PATH:-$ROOT/validation/node_modules}"
mkdir -p "$OUT"
now() { date -u +%Y-%m-%dT%H:%M:%SZ; }
if ! bash $PUB/freeze/verify_freeze.sh > "$OUT/verify-freeze.txt" 2>&1; then
  if [ "$MODE" = dev ] && [ "${DEV_UNFROZEN:-}" = 1 ]; then echo "DEV_UNFROZEN=1: the root files are not the frozen release (development test of the code)" | tee -a "$OUT/verify-freeze.txt"; export C2_UNFROZEN=1
  else cat "$OUT/verify-freeze.txt"; echo "the root files are not the frozen release: stop"; exit 1; fi
fi
if [ "$MODE" = final ]; then
  python3 development-notes/hand-off-93-36-materials/scripts/preregister_studies.py start c2
else
  python3 - "$OUT" "$REPS" "$SEED0" <<'EOF'
import json, subprocess, sys, datetime, hashlib
out, reps, seed0 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
sh = lambda c: subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True).stdout.strip().splitlines()[0]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
rec = {'development_run': 'NOT RESULTS: a test of the code with fewer simulated studies and other seeds than the registered run',
       'study': 'c2', 'protocol': 'validation/c2-kappa-robustness/protocol.md', 'protocol_sha256_at_run': sha('validation/studies/c2-kappa-robustness/protocol.md'),
       'simulated_studies_per_cell': reps, 'seed_base': seed0,
       'build_sha256': {'readable': sha('pathology-ai-sample-size-calculator.html'), 'minified': sha('index.html')},
       'started_utc': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'finished_utc': None,
       'git_commit': sh(['git', 'rev-parse', 'HEAD']), 'software': {'R': sh(['Rscript', '--version']), 'node': sh(['node', '-v']), 'python': sys.version.split()[0]}}
json.dump(rec, open(out + '/run-record-dev.json', 'w'), indent=1)
EOF
fi
T0=$(date +%s)
if [ "$MODE" = dev ] && [ "${SKIP_PAGE:-}" = 1 ]; then
  cp "${C_VALUES:-$C/results/scope-values.json}" "$OUT/scope-values.json"; echo "SKIP_PAGE=1: study c's page reading copied (${C_VALUES:-$C/results/scope-values.json})" > "$OUT/scope-values.log"
else
  node $C/scripts/scope_values.js pathology-ai-sample-size-calculator.html "$OUT/scope-values.json" "readable build" > "$OUT/scope-values.log" 2>&1
fi
node $S/scripts/drift_values.js pathology-ai-sample-size-calculator.html "$OUT/drift-values.json" > "$OUT/drift-values.log" 2>&1
T1=$(date +%s)
C2_OUT="$OUT" C2_SEED0=$SEED0 Rscript $S/scripts/c2_sim.R check 0 "$CORES" > "$OUT/c2_check.log" 2>&1 || { tail -30 "$OUT/c2_check.log"; echo "implementation checks failed: stop"; exit 1; }
T2=$(date +%s)
C2_OUT="$OUT" C2_SEED0=$SEED0 Rscript $S/scripts/c2_sim.R run "$REPS" "$CORES" > "$OUT/c2_sim.log" 2>&1 || { tail -30 "$OUT/c2_sim.log"; echo "simulation failed: stop"; exit 1; }
T3=$(date +%s)
python3 - "$OUT" "$MODE" "$REPS" "$CORES" $T0 $T1 $T2 $T3 <<'EOF'
import json, os, sys
out, mode, reps, cores = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); t = [int(x) for x in sys.argv[5:]]
json.dump({'mode': mode, 'simulated_studies_per_cell': reps, 'cores': cores, 'seconds': {'page_reading': t[1] - t[0], 'tables_and_checks': t[2] - t[1], 'simulation': t[3] - t[2], 'total': t[3] - t[0]},
           'load_average_at_end_of_simulation': [round(x, 2) for x in os.getloadavg()]}, open(os.path.join(out, 'run-times.json'), 'w'), indent=1)
EOF
# the run ends with the simulation: the run record is finished before the summary files are written
if [ "$MODE" = final ]; then
  python3 development-notes/hand-off-93-36-materials/scripts/preregister_studies.py finish c2
else
  python3 - "$OUT" <<'EOF'
import json, sys, datetime
p = sys.argv[1] + '/run-record-dev.json'; r = json.load(open(p)); r['finished_utc'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'); json.dump(r, open(p, 'w'), indent=1)
EOF
fi
python3 $S/scripts/make_summary.py "$OUT" > "$OUT/make_summary.log" 2>&1 || { cat "$OUT/make_summary.log"; exit 1; }
python3 $S/scripts/paper_text.py "$OUT" > "$OUT/paper_text.log" 2>&1 || { cat "$OUT/paper_text.log"; exit 1; }
cat "$OUT/make_summary.log" "$OUT/paper_text.log" "$OUT/run-times.json"

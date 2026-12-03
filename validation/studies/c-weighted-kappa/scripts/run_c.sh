#!/bin/bash
# Validation study (c): the whole run, from the repository root, on the frozen build.
#   bash validation/studies/c-weighted-kappa/scripts/run_c.sh final [cores]
#   bash validation/studies/c-weighted-kappa/scripts/run_c.sh dev [reps] [cores]
# final  the registered run (protocol.md: 100,000 simulated studies per cell, seed base 93350000) into results/ and summary.md. It starts and
#        finishes the run record with development-notes/hand-off-93-36-materials/scripts/preregister_studies.py (study id c), which refuses to
#        start unless protocol.md is the registered protocol (with its dated deviation sections).
# dev    a development run (default 2,000 simulated studies per cell, seed base 98350000) into results-dev/; every file it writes says that it
#        is a development output (results-dev/summary-dev.md, results-dev/sup-kappa-dev.md). Not results; never committed as results.
# Steps (the order of protocol.md and its deviation): verify_freeze.sh; the four page readings (readable and minified builds, natural and
# enriched sampling) and their comparison; the processor time of the planning simulation; the default ordinal page; the implementation checks
# (kappa_sim.R check); the simulation (kappa_sim.R run) and the exploratory large_sample_count_power.R; the run record is finished; then the
# summary files (make_summary.R), the comparison with the previous run (the committed files at the commit the run started from) and summary.md.
# Environment: NODE_PATH, a node_modules folder that holds playwright (default validation/node_modules of this checkout); DEV_UNFROZEN=1 (dev only)
# lets a development run test the code on a build that is not yet frozen.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT"
PUB=validation
V=$PUB/validation/c-weighted-kappa
MODE="${1:-}"
case "$MODE" in
  final) RES=results; REPS=100000; SEED0=93350000; CORES="${2:-2}" ;;
  dev)   RES=results-dev; REPS="${2:-2000}"; SEED0=98350000; CORES="${3:-2}" ;;
  *) echo "usage: run_c.sh final [cores] | dev [reps] [cores]"; exit 2 ;;
esac
export NODE_PATH="${NODE_PATH:-$ROOT/validation/node_modules}" C_RESULTS=$RES C_SEED0=$SEED0
OUT=$V/$RES; mkdir -p "$OUT"
START_COMMIT=$(git rev-parse HEAD)
# DEV_UNFROZEN=1 (dev only): test the code on a build that is not frozen yet (the record says so); the final run always stops there
if ! bash $PUB/freeze/verify_freeze.sh > "$OUT/verify-freeze.txt" 2>&1; then
  if [ "$MODE" = dev ] && [ "${DEV_UNFROZEN:-}" = 1 ]; then echo "DEV_UNFROZEN=1: the root files are not the frozen release (development test of the code)" | tee -a "$OUT/verify-freeze.txt"
  else cat "$OUT/verify-freeze.txt"; echo "the root files are not the frozen release: stop"; exit 1; fi
fi
if [ "$MODE" = final ]; then
  python3 development-notes/hand-off-93-36-materials/scripts/preregister_studies.py start c
else
  printf 'DEVELOPMENT RUN: NOT RESULTS. A test of the code of study c with %s simulated studies per cell and the seed base %s (the registered run:\n100,000 and 93350000). Its numbers are not results and are not reported.\n' "$REPS" "$SEED0" > "$OUT/DEVELOPMENT-RUN-NOT-RESULTS.txt"
  python3 - "$OUT" "$REPS" "$SEED0" <<'PY'
import json, subprocess, sys, datetime, hashlib
out, reps, seed0 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
sh = lambda c: subprocess.run(c, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, universal_newlines=True).stdout.strip().splitlines()[0]
sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
rec = {'development_run': 'NOT RESULTS: a test of the code with fewer simulated studies and other seeds than the registered run', 'study': 'c',
       'protocol': 'validation/c-weighted-kappa/protocol.md', 'protocol_sha256_at_run': sha('validation/studies/c-weighted-kappa/protocol.md'),
       'simulated_studies_per_cell': reps, 'seed_base': seed0, 'build_sha256': {'readable': sha('pathology-ai-sample-size-calculator.html'), 'minified': sha('index.html')},
       'started_utc': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'finished_utc': None,
       'git_commit': sh(['git', 'rev-parse', 'HEAD']), 'software': {'R': sh(['Rscript', '--version']), 'node': sh(['node', '-v']), 'python': sys.version.split()[0]}}
json.dump(rec, open(out + '/run-record-dev.json', 'w'), indent=1)
PY
fi
T0=$(date +%s)
node $V/scripts/scope_values.js pathology-ai-sample-size-calculator.html "$OUT/scope-values.json" "readable build" > "$OUT/scope-values.log" 2>&1
node $V/scripts/scope_values.js index.html "$OUT/scope-values-minified-build.json" "minified build" > "$OUT/scope-values-minified-build.log" 2>&1
SAMPLING=enriched node $V/scripts/scope_values.js pathology-ai-sample-size-calculator.html "$OUT/scope-values-enriched.json" "readable build, enriched sampling" > "$OUT/scope-values-enriched.log" 2>&1
SAMPLING=enriched node $V/scripts/scope_values.js index.html "$OUT/scope-values-enriched-minified-build.json" "minified build, enriched sampling" > "$OUT/scope-values-enriched-minified-build.log" 2>&1
python3 $V/scripts/compare_builds.py > "$OUT/compare_builds.log" 2>&1
rm -f "$OUT/planner-time.csv"
node $V/scripts/planner_time.js pathology-ai-sample-size-calculator.html "$OUT/scope-values.json" readable "$OUT/planner-time.csv" > "$OUT/planner-time-readable.log" 2>&1
node $V/scripts/planner_time.js index.html "$OUT/scope-values.json" minified "$OUT/planner-time.csv" > "$OUT/planner-time-minified.log" 2>&1
node $V/scripts/default_floors.js "$ROOT/pathology-ai-sample-size-calculator.html" > "$OUT/default-floors.json"
T1=$(date +%s)
Rscript $V/scripts/kappa_sim.R check > "$OUT/kappa_sim_check.log" 2>&1 || { tail -30 "$OUT/kappa_sim_check.log"; echo "implementation checks failed: stop"; exit 1; }
T2=$(date +%s)
Rscript $V/scripts/kappa_sim.R run "$REPS" "$CORES" > "$OUT/kappa_sim.log" 2>&1 || { tail -30 "$OUT/kappa_sim.log"; echo "simulation failed: stop"; exit 1; }
Rscript $V/scripts/large_sample_count_power.R "$REPS" "$CORES" > "$OUT/large-sample-count-power.log" 2>&1
T3=$(date +%s)
python3 - "$OUT" "$MODE" "$REPS" "$CORES" $T0 $T1 $T2 $T3 <<'PY'
import json, os, sys
out, mode, reps, cores = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); t = [int(x) for x in sys.argv[5:]]
json.dump({'mode': mode, 'simulated_studies_per_cell': reps, 'cores': cores, 'seconds': {'page_readings': t[1] - t[0], 'checks': t[2] - t[1], 'simulation_and_exploratory': t[3] - t[2], 'total': t[3] - t[0]},
           'load_average_at_end_of_simulation': [round(x, 2) for x in os.getloadavg()]}, open(os.path.join(out, 'run-times.json'), 'w'), indent=1)
PY
# the run ends with the simulation: the run record is finished before the summary files are written
if [ "$MODE" = final ]; then
  python3 development-notes/hand-off-93-36-materials/scripts/preregister_studies.py finish c
else
  python3 - "$OUT" <<'PY'
import json, sys, datetime
p = sys.argv[1] + '/run-record-dev.json'; r = json.load(open(p)); r['finished_utc'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'); json.dump(r, open(p, 'w'), indent=1)
PY
fi
Rscript $V/scripts/make_summary.R > "$OUT/make_summary.log" 2>&1 || { tail -30 "$OUT/make_summary.log"; exit 1; }
C_PREVIOUS=$START_COMMIT python3 $V/scripts/compare_previous_run.py > "$OUT/compare_previous_run.log" 2>&1 || { tail -30 "$OUT/compare_previous_run.log"; exit 1; }
python3 $V/scripts/make_summary_md.py > "$OUT/make_summary_md.log" 2>&1 || { tail -30 "$OUT/make_summary_md.log"; exit 1; }
if [ "$MODE" = dev ]; then python3 $V/scripts/make_sup_table.py > "$OUT/make_sup_table.log" 2>&1 || { tail -30 "$OUT/make_sup_table.log"; exit 1; }; fi
tail -3 "$OUT/kappa_sim.log"; cat "$OUT/make_summary_md.log" "$OUT/run-times.json"

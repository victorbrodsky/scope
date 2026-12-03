#!/bin/bash
# Validation study (g): the page reads of the second amendment of 2026-11-26 (protocol.md), repeated by the amendment of 2026-11-27 on the build named
# at the top of the protocol.
# Run from the repository root after freeze/verify_freeze.sh:
#   bash validation/studies/g-interval-stability/scripts/run_reread.sh
# Stage 1 is read again for every design (the page's own 500-draw run, its texts and cards, and draws 1 to 500 of the page's sequence,
# compared with the stored draws, which are kept only where every comparison is identical); the readable-build and worker runs and the
# exploratory check are repeated. No new draw beyond the page's own 500 is collected. One browser and one page at a time.
# The log is appended to results/run-log.txt (paths masked). The analysis, the summary and the fragment follow (last three lines).
set -u
export NODE_PATH="$PWD/validation/node_modules"
G=validation/studies/g-interval-stability
LOG=$G/results/run-log.txt
mask() { sed -e "s#$PWD#<repository root>#g"; }
{
  echo "== page reads of the second amendment of 2026-11-26 (amendment of 2026-11-27): $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
  node $G/scripts/interval_stability.js reread 2>&1
  node $G/scripts/interval_stability.js parity default-cap-imperfect binned-ki67 hybrid assistive-reader units-in-part units-in-part-040 units-in-part-040-parts 2>&1
  node $G/scripts/interval_stability.js parity worker5000 default-cap-imperfect binned-ki67 2>&1
  node $G/scripts/unresolved_branch_check.js 2>&1 | grep -E '"checks"|: (true|false)'
  echo "== page reads done: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
} | mask >> "$LOG"
node $G/scripts/analyze.js 2>&1 | mask >> "$LOG"
python3 $G/scripts/make_summary.py
python3 $G/scripts/make_sup_table.py

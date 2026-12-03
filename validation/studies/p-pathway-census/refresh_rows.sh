#!/bin/bash
# Re-read a subset of the census on the two builds and rebuild every table and the summary.
# Usage (from the repository root): bash validation/studies/p-pathway-census/refresh_rows.sh style=fda perfMetric=auprc sampling=natural
#   optional environment: MIN=<minified build> READ=<readable build> (default: the two files at the repository root)
# The pathways that match the radio values are walked again by real clicks on the minified build (raw/walk-minified-refresh.jsonl);
# those of them that the readable-build sample holds are walked again on the readable build (raw/walk-readable-refresh.jsonl).
# build_tables.py and consistency_check.py let the re-read rows replace the rows with the same signature.
set -e
cd "$(dirname "$0")/../../../.."
D=validation/studies/p-pathway-census
export NODE_PATH=$PWD/validation/node_modules
MIN=${MIN:-$PWD/index.html}; READ=${READ:-$PWD/pathology-ai-sample-size-calculator.html}
if ls $D/raw/walk-minified-clean-*.jsonl* > /dev/null 2>&1; then
  echo "refresh_rows.sh replaces raw/walk-minified-refresh.jsonl, which holds the re-reads of the hidden-leaf step: use refresh_round.py"; exit 2
fi
python3 $D/make_refresh_targets.py "$@"
python3 $D/record_builds.py "$MIN" "$READ" --refresh
rm -f $D/raw/walk-minified-refresh.jsonl $D/raw/walk-minified-refresh.jsonl.gz $D/raw/walk-readable-refresh.jsonl $D/raw/walk-readable-refresh.jsonl.gz
node $D/walk.js --build "$MIN" --out $D/raw/walk-minified-refresh.jsonl --targets $D/raw/refresh-signatures.json --conc 2 > $D/raw/walk-minified-refresh.log 2>&1
node $D/walk.js --build "$READ" --out $D/raw/walk-readable-refresh.jsonl --targets $D/raw/refresh-signatures-readable.json --conc 2 > $D/raw/walk-readable-refresh.log 2>&1
python3 $D/build_tables.py > /dev/null
python3 $D/consistency_check.py > /dev/null
python3 $D/analyze.py > /dev/null
python3 $D/write_summary.py
python3 $D/make_sup_tables.py
echo "re-read: $(grep -c '"type":"pathway"' $D/raw/walk-minified-refresh.jsonl) pathways on the minified build, $(grep -c '"type":"pathway"' $D/raw/walk-readable-refresh.jsonl 2>/dev/null || echo 0) on the readable build; unreachable or mismatched: $(grep -c '"type":"\(unreachable\|target-mismatch\|group-error\)"' $D/raw/walk-minified-refresh.jsonl || true)"

#!/bin/bash
# Validation study (k): every step after scripts/scope_values.js, in the order of the protocol. Run from the repository root:
#   bash validation/studies/k-clustered-units/scripts/run_all.sh
# At most two processes at a time. Logs are written to logs/. The compiled C routine is removed at the end.
set -e
D=validation/studies/k-clustered-units
mkdir -p $D/logs
( cd $D/scripts && R CMD SHLIB bbtail.c > ../logs/shlib.log 2>&1 )
Rscript validation/scripts/v9332_units_sim.R > $D/logs/part1.log 2>&1   # part 1
Rscript $D/scripts/k_sim.R check      > $D/logs/check.log 2>&1                                   # code checks
Rscript $D/scripts/k_sim.R main       > $D/logs/main.log 2>&1                                    # part 3
Rscript $D/scripts/k_sim.R joint      > $D/logs/joint.log 2>&1                                   # part 2
Rscript $D/scripts/k_sim.R more-parts > $D/logs/more-parts.log 2>&1                              # exploratory
Rscript $D/scripts/k_summary.R        > $D/logs/summary.log 2>&1
python3 $D/scripts/compare_previous_run.py "${K_PREVIOUS:-HEAD}" > $D/results/comparison-with-previous-run.txt 2>&1   # against the previous run (deviation of the sixth build, #566)
python3 $D/scripts/make_sup_tables.py > $D/logs/tables.log 2>&1
python3 $D/scripts/make_summary_md.py >> $D/logs/tables.log 2>&1
rm -f $D/scripts/bbtail.o $D/scripts/bbtail.so
echo done

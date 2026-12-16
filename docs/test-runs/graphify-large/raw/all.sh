#!/bin/bash
cd /tmp/claude-0/s/369106252233/scratchpad/runs/graphify-large
for t in T1 T2 T3; do for n in 1 2; do for arm in baseline with; do
 ./run.sh $arm $t $n
 c=$(python3 -c "import metrics;print(metrics.analyze('out/$arm-$t-r$n.jsonl')['cost'])")
 echo "$arm $t r$n cost=$c" >> progress.log
 if python3 -c "import sys;sys.exit(0 if $c>3 else 1)"; then echo STOP >> progress.log; exit; fi
done; done; done
echo DONE >> progress.log

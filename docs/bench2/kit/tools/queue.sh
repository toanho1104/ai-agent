#!/usr/bin/env bash
# Runs the job list with N parallel slots, A (baseline) first. Re-running it resumes unfinished runs.
B=/home/user/bench2; SLOTS=${SLOTS:-3}
JOBS=(A:1 A:2 B1:1 B1:2 B2:1 B2:2 B3:1 B3:2 B4:1 B4:2 B5:1 B5:2)
port=4101; pids=()
for j in "${JOBS[@]}"; do
  cfg=${j%:*}; run=${j#*:}
  [ -f "$B/runs/$cfg-r$run-logs/DONE" ] && { port=$((port+1)); continue; }
  while [ "$(jobs -rp | wc -l)" -ge "$SLOTS" ]; do sleep 30; done
  echo "$(date -u +%FT%TZ) launch $cfg-r$run port $port" >> "$B/runs/queue.log"
  "$B/tools/run-config.sh" "$cfg" "$run" "$port" > "$B/runs/$cfg-r$run.out" 2>&1 &
  port=$((port+1)); sleep 20
done
wait; echo "$(date -u +%FT%TZ) all done" >> "$B/runs/queue.log"

#!/usr/bin/env bash
# Re-run hidden tests on saved phase commits (no agent): rescore.sh <run> <port> <phases...>
B=/home/user/bench2; R=$1; PORT=$2; shift 2
for P in "$@"; do
  W=$B/rescore/$R-P$P; rm -rf "$W"
  h=$(git -C $B/runs/$R log --format='%H %s' | awk -v s="phase $P" '$2" "$3==s{print $1; exit}')
  git -C $B/runs/$R worktree add -f -q "$W" "$h" 2>/dev/null || { git clone -q $B/runs/$R "$W"; git -C "$W" checkout -q "$h"; }
  cp -al /home/user/bench/starter/node_modules "$W/node_modules"
  (cd "$W" && timeout 900 npm run -s build > build.log 2>&1)
  node $B/hidden/run.mjs "$W" $PORT $P $B/runs/$R-logs/P$P-hidden.json | head -1 | sed "s/^/$R P$P /"
  git -C $B/runs/$R worktree remove --force "$W" 2>/dev/null; rm -rf "$W"
done

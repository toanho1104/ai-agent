#!/bin/bash
# usage: run.sh arm task rep
R=/tmp/claude-0/s/369106252233/scratchpad/runs/graphify-large
arm=$1; t=$2; n=$3
cd $R/$arm
if [ "$t" = T3 ]; then git reset -q --hard && git clean -qfd; if [ $arm = with ]; then rm -rf graphify-out; cp -r $R/graph-backup graphify-out; fi; fi
claude -p "$(cat $R/prompts/$t.txt)" --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions \
  --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' < /dev/null > $R/out/$arm-$t-r$n.jsonl 2> $R/out/$arm-$t-r$n.err
if [ "$t" = T3 ]; then git diff > $R/out/$arm-$t-r$n.diff; git status --short > $R/out/$arm-$t-r$n.status; fi

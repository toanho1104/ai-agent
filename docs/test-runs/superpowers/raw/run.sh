#!/bin/bash
# usage: run.sh arm step prompt-file [extra args]
cd /tmp/claude-0/s/369106252233/scratchpad/runs/superpowers/$1
P="$(cat $3)"
claude -p "$P" --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' > ../$1-step$2.jsonl 2> ../$1-step$2.err

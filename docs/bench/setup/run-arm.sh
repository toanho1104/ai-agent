#!/usr/bin/env bash
# Usage: run-arm.sh <ARM_DIR> <PROMPT_FILE> [extra claude flags...]
# Runs the build headless in ARM_DIR, resumes on rate limits / API errors, and gives up to 2
# continuation turns (same text for every arm) when the checks fail. Logs go to ARM_DIR/../<arm>-logs/.
set -u
ARM_DIR=$(realpath "$1"); PROMPT_FILE=$(realpath "$2"); shift 2; EXTRA=("$@")
ARM=$(basename "$ARM_DIR"); LOG=$(dirname "$ARM_DIR")/$ARM-logs; mkdir -p "$LOG"
cd "$ARM_DIR" || exit 1
BASE=(--model sonnet --output-format stream-json --verbose --dangerously-skip-permissions
      --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd 60)
CONTINUE_RL="You were interrupted by a rate limit or API error. Continue exactly where you left off: finish every remaining SPEC.md feature and make npm run typecheck, lint, test and build pass."
n=0; cont=0; sid=""; prompt=$(cat "$PROMPT_FILE")
echo "$(date -u +%FT%TZ) start $ARM flags: ${EXTRA[*]}" >> "$LOG/runner.log"
while :; do
  n=$((n+1)); out="$LOG/run-$n.jsonl"
  if [ -z "$sid" ]; then
    claude -p "$prompt" "${BASE[@]}" "${EXTRA[@]}" < /dev/null > "$out" 2> "$LOG/run-$n.stderr"
  else
    claude -p "$prompt" --resume "$sid" "${BASE[@]}" "${EXTRA[@]}" < /dev/null > "$out" 2> "$LOG/run-$n.stderr"
  fi
  info=$(python3 -I - "$out" <<'PY'
import json,sys
sid=None;res=None
for l in open(sys.argv[1],errors='replace'):
    try: e=json.loads(l)
    except Exception: continue
    sid=e.get('session_id') or sid
    if e.get('type')=='result': res=e
if res is None: print(f"{sid or ''}\tnoresult\t"); sys.exit()
txt=(res.get('result') or '')+' '+str(res.get('errors') or '')
kind='ok'
low=txt.lower()
if res.get('is_error') or res.get('subtype')!='success':
    kind='ratelimit' if any(k in low for k in ('rate limit','usage limit','429','overloaded','529','limit reached','try again')) else ('budget' if 'budget' in low else 'error')
print(f"{sid or ''}\t{kind}\t{res.get('subtype')} cost={res.get('total_cost_usd')} turns={res.get('num_turns')}")
PY
)
  sid_new=$(echo "$info" | cut -f1); kind=$(echo "$info" | cut -f2); [ -n "$sid_new" ] && sid=$sid_new
  echo "$(date -u +%FT%TZ) run-$n sid=$sid $info" >> "$LOG/runner.log"
  if [ "$kind" = ratelimit ] || [ "$kind" = noresult ] || [ "$kind" = error ]; then
    [ "$n" -ge 12 ] && { echo "giving up after $n runs" >> "$LOG/runner.log"; break; }
    if [ "$kind" = ratelimit ]; then sleep 1200; else sleep 120; fi
    prompt="$CONTINUE_RL"; continue
  fi
  [ "$kind" = budget ] && { echo "budget cap hit" >> "$LOG/runner.log"; }
  # checks (not counted as agent tokens)
  rc=0; : > "$LOG/checks-$n.txt"
  for c in typecheck lint test build; do
    if timeout 900 npm run -s $c >> "$LOG/checks-$n.txt" 2>&1; then echo "CHECK $c PASS" >> "$LOG/checks-$n.txt"; else echo "CHECK $c FAIL" >> "$LOG/checks-$n.txt"; rc=1; fi
  done
  grep '^CHECK' "$LOG/checks-$n.txt" | tr '\n' ' ' >> "$LOG/runner.log"; echo >> "$LOG/runner.log"
  if [ $rc -ne 0 ] && [ $cont -lt 2 ] && [ "$kind" != budget ]; then
    cont=$((cont+1))
    fails=$(grep '^CHECK .* FAIL' "$LOG/checks-$n.txt" | awk '{print $2}' | tr '\n' ' ')
    prompt="Verification found these checks failing: ${fails}. Run them, fix the causes, finish any SPEC.md feature that is not done yet, and make all four checks (npm run typecheck, lint, test, build) pass."
    continue
  fi
  break
done
git add -A >/dev/null 2>&1; git -c user.name=bench -c user.email=bench@local commit -q -m "bench: final state" >/dev/null 2>&1
echo "$(date -u +%FT%TZ) done $ARM" >> "$LOG/runner.log"; touch "$LOG/DONE"

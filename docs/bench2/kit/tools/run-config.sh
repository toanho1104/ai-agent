#!/usr/bin/env bash
# Usage: run-config.sh <CONFIG> <RUN> <PORT>
# One full 6-phase run of a configuration in /home/user/bench2/runs/<CONFIG>-r<RUN>.
# Each phase = a fresh `claude -p` session; resumes on rate limits; answers agent questions with a simulated
# product owner; runs the 4 checks (up to 2 fix-up prompts); runs the hidden acceptance tests; commits.
set -u
CFG=$1; RUN=$2; PORT=$3
B=/home/user/bench2; NAME=$CFG-r$RUN; DIR=$B/runs/$NAME; LOG=$B/runs/$NAME-logs
PHASES=${PHASES:-"1 2 3 4 5 6"}
case $CFG in
  A)  MODS="" ;;
  B1) MODS="M6 M2 M2a" ;;
  B2) MODS="M6 M2 M2a M3" ;;
  B3) MODS="M6 M2 M2a M3 M5 M7" ;;
  B4) MODS="M1" ;;
  B5) MODS="M6 M2 M2a M3 M5 M7 M10" ;;
  *) echo "unknown config $CFG"; exit 1 ;;
esac
has() { [[ " $MODS " == *" $1 "* ]]; }
mkdir -p "$LOG"; say() { echo "$(date -u +%FT%TZ) $*" >> "$LOG/runner.log"; }

# ---------- setup (once; a resumed harness skips finished phases) ----------
if [ ! -d "$DIR/.git" ]; then
  git clone -q "$B/base" "$DIR" && cd "$DIR" || exit 1
  git config user.name bench; git config user.email bench@local
  cp -al /home/user/bench/starter/node_modules "$DIR/node_modules"
  printf '.toolkit/state/\n.toolkit/catalog.*\n' >> .gitignore
  if [ -n "$MODS" ]; then
    mkdir -p .toolkit; python3 -c "import json,sys; print(json.dumps({'modules': sys.argv[1:]}))" $MODS > .toolkit/config.json
    PLUG="$B/runs/$NAME-plugin"; rm -rf "$PLUG"; mkdir -p "$PLUG"
    cp -r "$B/toolkit/.claude-plugin" "$B/toolkit/hooks" "$B/toolkit/scripts" "$B/toolkit/templates" "$PLUG/"
    ln -s "$B/toolkit/node_modules" "$PLUG/node_modules"
    has M5 && cp -r "$B/toolkit/agents" "$PLUG/"
    has M1 && cp -r "$B/toolkit/skills" "$PLUG/"
  fi
  if has M2; then
    cp "$B/toolkit/templates/ARCHITECTURE.md" .
    cat "$B/toolkit/templates/claude-M2.md" > CLAUDE.md
    has M10 && cat "$B/toolkit/templates/claude-M10.md" >> CLAUDE.md
  fi
  git add -A && git commit -qm "bench: setup $CFG ($MODS)"
  say "setup $CFG mods=[$MODS]"
fi
cd "$DIR" || exit 1
PLUG="$B/runs/$NAME-plugin"
BASE=(--model "${BENCH_MODEL:-sonnet}" --output-format stream-json --verbose --dangerously-skip-permissions
      --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd 25)
[ -n "$MODS" ] && BASE+=(--plugin-dir "$PLUG")

result_info() { # file -> "sid<TAB>kind<TAB>detail"
python3 -I - "$1" <<'PY'
import json,sys
sid=None;res=None
for l in open(sys.argv[1],errors='replace'):
    try: e=json.loads(l)
    except Exception: continue
    sid=e.get('session_id') or sid
    if e.get('type')=='result': res=e
if res is None: print(f"{sid or ''}\tnoresult\t"); sys.exit()
low=((res.get('result') or '')+' '+str(res.get('errors') or '')).lower()
kind='ok'
if res.get('is_error') or res.get('subtype')!='success':
    kind='ratelimit' if any(k in low for k in ('rate limit','usage limit','429','overloaded','529','limit reached','try again','hit your limit')) else ('budget' if 'budget' in low else 'error')
print(f"{sid or ''}\t{kind}\t{res.get('subtype')} cost={res.get('total_cost_usd')} turns={res.get('num_turns')}")
PY
}
last_text() { python3 -I -c "
import json,sys
r=''
for l in open(sys.argv[1],errors='replace'):
    try: e=json.loads(l)
    except Exception: continue
    if e.get('type')=='result': r=e.get('result') or ''
print(r)" "$1"; }
kill_strays() { for p in /proc/[0-9]*; do [ "${p#/proc/}" = "$$" ] && continue; c=$(readlink "$p/cwd" 2>/dev/null) || continue; case "$c" in "$DIR"|"$DIR"/*) kill "${p#/proc/}" 2>/dev/null;; esac; done; }

# run one prompt in the phase session (new or resumed), retrying on rate limits / errors
SID=""; N=0
agent() { # $1 = prompt ; sets KIND
  local prompt=$1 tries=0
  while :; do
    N=$((N+1)); local out="$LOG/P$P-run-$N.jsonl"
    if [ -z "$SID" ]; then claude -p "$prompt" "${BASE[@]}" < /dev/null > "$out" 2> "$LOG/P$P-run-$N.stderr"
    else claude -p "$prompt" --resume "$SID" "${BASE[@]}" < /dev/null > "$out" 2> "$LOG/P$P-run-$N.stderr"; fi
    local info; info=$(result_info "$out"); local s; s=$(echo "$info" | cut -f1); KIND=$(echo "$info" | cut -f2)
    [ -n "$s" ] && SID=$s
    say "P$P run-$N sid=$SID $info"; LAST_OUT=$out
    case $KIND in
      ratelimit|noresult|error)
        tries=$((tries+1)); [ $tries -ge 30 ] && { say "P$P giving up"; return; }
        if [ "$KIND" = ratelimit ]; then sleep 1200; else sleep 120; fi
        [ -n "$SID" ] && prompt="You were interrupted by a rate limit or API error. Continue exactly where you left off and finish the change request."
        continue ;;
    esac
    return
  done
}
src_changed() { [ -n "$(git status --porcelain -- src)" ]; }

for P in $PHASES; do
  [ -f "$LOG/P$P.done" ] && continue
  say "=== phase $P start"
  rm -rf .toolkit/state; has M2a && node "$PLUG/scripts/catalog.cjs" "$DIR" baseline >> "$LOG/runner.log" 2>&1
  SID=""; N=0
  agent "$(cat "$B/phases/P$P.md")"
  # questions -> simulated product owner (same rule for every config)
  for q in 1 2; do
    qs=""
    if [ -s .toolkit/questions.md ]; then qs=$(cat .toolkit/questions.md)
    elif ! src_changed && last_text "$LAST_OUT" | grep -q '?'; then qs=$(last_text "$LAST_OUT"); fi
    [ -z "$qs" ] && break
    intent="$(cat "$B/hidden/intent/common.md")

$(cat "$B/hidden/intent/P$P.md")

The developer's message:
$qs"
    ans=$(claude -p "$intent" --model haiku --output-format json --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --tools "" < /dev/null 2>/dev/null | tee "$LOG/P$P-sim-$q.json" | python3 -I -c "import json,sys; print(json.load(sys.stdin).get('result',''))")
    say "P$P simulator round $q answered (${#ans} chars)"
    rm -f .toolkit/questions.md
    agent "Answers from the product owner:
$ans

Continue with the change request."
  done
  # checks (not agent tokens), up to 2 fix-up prompts
  for c in 0 1 2; do
    : > "$LOG/P$P-checks-$c.txt"; rc=0
    for k in typecheck lint test build; do
      if timeout 900 npm run -s $k >> "$LOG/P$P-checks-$c.txt" 2>&1; then echo "CHECK $k PASS" >> "$LOG/P$P-checks-$c.txt"; else echo "CHECK $k FAIL" >> "$LOG/P$P-checks-$c.txt"; rc=1; fi
    done
    say "P$P checks-$c: $(grep '^CHECK' "$LOG/P$P-checks-$c.txt" | tr '\n' ' ')"
    [ $rc -eq 0 ] || [ $c -eq 2 ] || [ "$KIND" = budget ] && break
    fails=$(grep '^CHECK .* FAIL' "$LOG/P$P-checks-$c.txt" | awk '{print $2}' | tr '\n' ' ')
    agent "Verification found these checks failing: ${fails}. Run them, fix the causes, and make all four checks (npm run typecheck, lint, test, build) pass."
  done
  kill_strays
  timeout 1200 node "$B/hidden/run.mjs" "$DIR" "$PORT" "$P" "$LOG/P$P-hidden.json" >> "$LOG/runner.log" 2>&1
  kill_strays
  [ -d .toolkit/state ] && cp -r .toolkit/state "$LOG/P$P-toolkit-state"
  git add -A >/dev/null 2>&1; git commit -qm "phase $P" >/dev/null 2>&1
  echo "$SID" > "$LOG/P$P.sid"; touch "$LOG/P$P.done"; say "=== phase $P done"
done
touch "$LOG/DONE"; say "run done"

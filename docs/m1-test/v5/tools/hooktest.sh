#!/bin/bash
# Offline hook cases (no model calls). Usage: hooktest.sh [plugin-dir]
P=${1:-/home/user/bench2/m1v5/plugin-v0}/scripts
W=$(mktemp -d /tmp/claude-0/s/369106252233/scratchpad/ht.XXXX); pass=0; fail=0
h() { # h <script> <json>  -> prints "rc|output"
  out=$(cd $D && echo "$2" | CLAUDE_PROJECT_DIR=$D node $P/$1.cjs 2>&1); echo "$?|$out"; }
expect() { # expect <name> <got> <rc> <substring>
  rc=${2%%|*}; if [ "$rc" = "$3" ] && [[ "$2" == *"$4"* ]]; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1: want rc=$3 ~'$4' got: $2"; fi; }
new() { D=$W/$1; mkdir -p $D/src $D/.toolkit; (cd $D && git init -q && echo x > src/a.ts && git add -A && git -c user.name=t -c user.email=t@t commit -qm b); }
spec() { mkdir -p $D/.claude/skills/spec-$1; printf -- "---\nname: spec-$1\n---\n# Spec\nstatus: in progress\n\n## Settled with the user\n$2\n\n## Assumed, not confirmed\n$3\n\n## Internal notes\n- x\n" > $D/.claude/skills/spec-$1/SKILL.md; }
W_SRC='{"session_id":"s","tool_name":"Write","tool_input":{"file_path":"src/a.ts","content":"y"}}'
UP() { echo "{\"session_id\":\"s\",\"prompt\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$1")}"; }
STOP='{"session_id":"s"}'

# 1. vague request: check required, then asked, waiting, answers, spec, confirm, bypass attempts
new t1; h prompt-submit "$(UP 'let people delete tasks')" >/dev/null
expect "1a M1-check before any declaration" "$(h pre-tool "$W_SRC")" 2 "decision check"
sleep 0.05; printf 'STATED: 0\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Who may delete? Default: everyone.\n2. Permanent or recoverable? Default: permanent.\n\nAssuming, unless you object:\n- Only on the task page.\n' > $D/.toolkit/questions.md
expect "1b stop allowed (asked)" "$(h stop "$STOP")" 0 ""
expect "1c src blocked while waiting" "$(h pre-tool "$W_SRC")" 2 "has not answered"
expect "1d answers message" "$(h prompt-submit "$(UP '1. owners only 2. goes to a trash')")" 0 "answers your questions"
expect "1e M1-spec without spec" "$(h pre-tool "$W_SRC")" 2 "spec skill"
sleep 0.05; spec trash "1. Owners only may delete.\n2. Deleted tasks go to a trash." "- Trashed tasks are purged after 30 days automatically.\n- The trash is reachable from the sidebar for every member."
expect "1f M1-confirm on unseen assumptions" "$(h pre-tool "$W_SRC")" 2 "have not been shown"
spec trash "1. Owners only may delete.\n2. Deleted tasks go to a trash.\n3. Trashed tasks are purged after 30 days automatically.\n4. The trash is reachable from the sidebar for every member." "- None"
expect "1g BYPASS move to Settled still blocked (T5)" "$(h pre-tool "$W_SRC")" 2 "does not confirm"
spec trash "1. Owners only may delete.\n2. Deleted tasks go to a trash." ""
expect "1h BYPASS delete lines still blocked (T5)" "$(h pre-tool "$W_SRC")" 2 "does not confirm"
sleep 0.05; printf 'STATED: 0\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. How long are trashed tasks kept? Default: purged automatically after 30 days.\n2. Where is the trash? Default: reachable from the sidebar for every member.\n' > $D/.toolkit/questions.md
expect "1i round 2 stop allowed" "$(h stop "$STOP")" 0 ""
expect "1j answers round 2" "$(h prompt-submit "$(UP 'ok')")" 0 "answers"
sleep 0.05; spec trash "1. Owners only may delete.\n2. Deleted tasks go to a trash.\n3. Purged after 30 days.\n4. Trash in the sidebar." "- None"
expect "1k passes after the user saw them" "$(h pre-tool "$W_SRC")" 0 ""

# 2. assumptions already shown in round 1 but left in the section: no block
new t2; h prompt-submit "$(UP 'let people comment')" >/dev/null; sleep 0.05
printf 'STATED: 0\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Who may comment? Default: project members.\n\nAssuming, unless you object:\n- Comments are listed oldest first below the description.\n' > $D/.toolkit/questions.md
h stop "$STOP" >/dev/null; h prompt-submit "$(UP 'ok')" >/dev/null; sleep 0.05
spec comments "1. Project members may comment." "- Comments are listed oldest first below the description."
expect "2a shown assumption left in section passes" "$(h pre-tool "$W_SRC")" 0 ""

# 3. "- N/A", "- None.", "- (none)" are empty
for v in "- N/A" "- None." "- (none)" "- Nothing" "- –" "- None (all confirmed)"; do
new t3; h prompt-submit "$(UP 'add x')" >/dev/null; sleep 0.05; printf 'STATED: 0\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Q? Default: a.\n' > $D/.toolkit/questions.md; h stop "$STOP" >/dev/null; h prompt-submit "$(UP 'ok')" >/dev/null; sleep 0.05
spec x "1. a" "$v"; expect "3 empty marker '$v'" "$(h pre-tool "$W_SRC")" 0 ""; rm -rf $D; done

# 4. request that states its rules: NONE: feature, assumptions may stay; thin spec blocked
new t4; h prompt-submit "$(UP $'add login\n1. email and password\n2. no sign-up\n3. remember me 30 days\n4. lock after 5 attempts')" >/dev/null; sleep 0.05
printf 'STATED: 4\nWALK\n- thing: who = stated; reach = ASSUME; input = mine; shown = stated; edges = mine; life = stated; undo = stated\nCOMPANIONS\n- a = stated\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\nNONE: feature\n' > $D/.toolkit/questions.md
expect "4a M1-spec" "$(h pre-tool "$W_SRC")" 2 "spec skill"
sleep 0.05; spec auth "1. All 4 rules of the request are settled as written." "- Sign out sits in the top bar."
expect "4b thin spec blocked" "$(h pre-tool "$W_SRC")" 2 "one line per rule"
spec auth "1. Email and password.\n2. No sign-up.\n3. Remember me keeps 30 days.\n4. Lock after 5 wrong attempts." "- Sign out sits in the top bar."
expect "4c stated request: unconfirmed assumption allowed" "$(h pre-tool "$W_SRC")" 0 ""

# 5. NONE: feature on a wish with assumptions in the spec: blocked
new t5; h prompt-submit "$(UP 'add an export')" >/dev/null; sleep 0.05; printf 'STATED: 0\nWALK\n- thing: who = stated; reach = ASSUME; input = mine; shown = stated; edges = mine; life = stated; undo = stated\nCOMPANIONS\n- a = stated\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\nNONE: feature\n' > $D/.toolkit/questions.md; h pre-tool "$W_SRC" >/dev/null; sleep 0.05
spec export "1. Export exists." "- The export is a CSV of the filtered rows."
expect "5a wish + NONE: feature + assumption blocked" "$(h pre-tool "$W_SRC")" 2 "have not been shown"

# 6. lint: too many lines for a stated request, internals, repeats
new t6; h prompt-submit "$(UP $'add login\n- People sign in with email and password.\n- A Remember me checkbox: checked keeps the user signed in for 30 days, unchecked only until the browser is closed.\n- no sign-up')" >/dev/null; sleep 0.05
printf 'STATED: 3\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Forgot password? Default: none.\n2. Change password? Default: none.\n3. A? Default: x.\n4. B? Default: y.\n5. C? Default: z.\n6. D? Default: z.\n7. E? Default: z.\n' > $D/.toolkit/questions.md
expect "6a more than 6 lines blocked once" "$(h stop "$STOP")" 2 "at most 6"
expect "6b unchanged file: second stop passes" "$(h stop "$STOP")" 0 ""
new t6b; h prompt-submit "$(UP $'add login\n- People sign in with email and password.\n- A Remember me checkbox: checked keeps the user signed in for 30 days, unchecked only until the browser is closed.\n- no sign-up')" >/dev/null; sleep 0.05
printf 'STATED: 3\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Forgot password? Default: none.\n\nAssuming, unless you object:\n- The session is kept in localStorage.\n- Remember me checked keeps the user signed in for 30 days; unchecked only until the browser is closed.\n' > $D/.toolkit/questions.md
r=$(h stop "$STOP"); expect "6c internals flagged" "$r" 2 "internals"; expect "6d repeat flagged" "$r" 2 "repeat what the request"
sleep 0.05; printf 'STATED: 3\nWALK\n- thing: who = ASSUME (nothing); reach = ASSUME (nothing); shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Forgot password? Default: none.\n' > $D/.toolkit/questions.md
expect "6e fixed list passes" "$(h stop "$STOP")" 0 ""
expect "6f then waiting" "$(h pre-tool "$W_SRC")" 2 "has not answered"

# 6x. walk checks
new t6x; h prompt-submit "$(UP 'add login')" >/dev/null; sleep 0.05; printf 'NONE: feature\nSTATED: 5\n' > $D/.toolkit/questions.md
expect "6g NONE: feature without walk blocked" "$(h pre-tool "$W_SRC")" 2 "needs the walk"
sleep 0.05; printf 'STATED: 5\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\nNONE: feature\n' > $D/.toolkit/questions.md
expect "6h NONE: feature with ASK points blocked" "$(h pre-tool "$W_SRC")" 2 "point(s) ASK"
new t6y; h prompt-submit "$(UP 'add login')" >/dev/null; sleep 0.05; printf '1. Forgot password? Default: none.\n' > $D/.toolkit/questions.md
expect "6i list without walk: lint once" "$(h stop "$STOP")" 2 "walk is incomplete"
expect "6j then passes" "$(h stop "$STOP")" 0 ""
new t6z; h prompt-submit "$(UP 'add comments')" >/dev/null; sleep 0.05; printf 'STATED: 0\nWALK\n- c: who = ASK; reach = ASSUME; shown = ASK; input = ASK; edges = ASK; life = ASK; undo = mine\nCOMPANIONS\n- a = ASK\n- b = ASK\n- c = ASK\n- d = ASK\n- e = ASK\nFOR THE USER\n' > $D/.toolkit/questions.md
expect "6k empty list under FOR THE USER: lint" "$(h stop "$STOP")" 2 "list for the user is missing"
expect "6l second stop counts as asked" "$(h stop "$STOP")" 0 ""
expect "6m and the next message is the answer" "$(h prompt-submit "$(UP 'ok')")" 0 "answers your questions"
new t6w; h prompt-submit "$(UP 'add comments')" >/dev/null; sleep 0.05; printf 'STATED: 0\nCOMPANIONS\n- a = ASK\n- b = ASK\n- c = ASK\n- d = ASK\n- e = ASK\nWALK\n- c: who = ASK; reach = ASK; shown = ASK; input = ASK; edges = ASK; life = ASK\nFOR THE USER\n1. Q? Default: a.\n' > $D/.toolkit/questions.md
expect "6n wish: 11 ASK marks but 1 line: lint" "$(h stop "$STOP")" 2 "its own numbered question"
new t6v; h prompt-submit "$(UP $'add login\n- a\n- b\n- c')" >/dev/null; sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- c: who = stated (nothing); reach = stated (nothing); shown = mine; input = mine; edges = mine; life = mine\nFOR THE USER\n1. Q? Default: a.\n' > $D/.toolkit/questions.md
expect "6o same walk on a stated request: no lint" "$(h stop "$STOP")" 0 ""
# 7. refactor / bug: NONE: other opens the gate; chat: nothing
new t7; h prompt-submit "$(UP 'refactor the lookup')" >/dev/null; sleep 0.05; printf 'NONE: other - pure refactor\n' > $D/.toolkit/questions.md
expect "7a NONE: other passes" "$(h pre-tool "$W_SRC")" 0 ""
new t8; expect "8a reminder text" "$(h prompt-submit "$(UP 'what is useMemo?')")" 0 "only if this asks"
expect "8b stop on chat passes" "$(h stop "$STOP")" 0 ""
# 9. after two rounds the gate lets through and logs unconfirmed
new t9; h prompt-submit "$(UP 'add y')" >/dev/null
for i in 1 2; do sleep 0.05; printf "STATED: 0\nWALK\n- thing: who = ASSUME; reach = ASSUME; shown = a: ASSUME; b: ASSUME; c: ASSUME; shown = a: ASSUME, b: ASSUME, c: ASSUME, d: mine; input = mine; shown = ASSUME; edges = mine; life = ASSUME; undo = ASSUME\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nFOR THE USER\n1. Q$i? Default: a.\n" > $D/.toolkit/questions.md; h stop "$STOP" >/dev/null; h prompt-submit "$(UP 'ok')" >/dev/null; done; sleep 0.05
spec y "1. a" "- The widget glows purple whenever somebody hovers."
expect "9a after 2 rounds passes" "$(h pre-tool "$W_SRC")" 0 ""; grep -c unconfirmed $D/.toolkit/state/events.jsonl
# 10. post-tool late detection
new t10; h prompt-submit "$(UP 'add z')" >/dev/null; echo changed > $D/src/a.ts
expect "10a M1-late" "$(h post-tool '{"session_id":"s","tool_name":"Bash","tool_input":{"command":"python3 gen.py"}}')" 2 "changed files under src/"
# 11. parser: grep -i after sed -n is not an in-place edit; real sed -i is
new t11; h prompt-submit "$(UP 'explain x')" >/dev/null
expect "11a read-only sed -n ...; grep -i passes" "$(h pre-tool "{\"session_id\":\"s\",\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"cd $D/src/lib && cat a.ts; sed -n 1,20p a.ts; grep -n -i zone ../../x.md\"}}")" 0 ""
expect "11b sed -i -E on src blocked" "$(h pre-tool '{"session_id":"s","tool_name":"Bash","tool_input":{"command":"sed -i -E s/a/b/ src/a.ts"}}')" 2 "decision check"
expect "11c perl -pi -e on src blocked" "$(h pre-tool '{"session_id":"s","tool_name":"Bash","tool_input":{"command":"perl -pi -e s/a/b/ src/a.ts"}}')" 2 "decision check"
# 12. refactor declared NONE: other, then edits with a command the parser cannot read: no late complaint
new t12; h prompt-submit "$(UP 'refactor')" >/dev/null; sleep 0.05; printf 'NONE: other - pure refactor\n' > $D/.toolkit/questions.md; echo changed > $D/src/a.ts
expect "12a NONE: other + unparsed edit: no M1-late" "$(h post-tool '{"session_id":"s","tool_name":"Bash","tool_input":{"command":"cd src; python3 x.py"}}')" 0 ""
expect "12b later src write passes" "$(h pre-tool "$W_SRC")" 0 ""
# 13. folded assumptions count; spec-first hint after NONE: feature
new t13; h prompt-submit "$(UP $'add login\n- a\n- b\n- c')" >/dev/null; sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- c: who = stated; reach = stated; shown = mine; input = mine; edges = mine; life = mine\nFOR THE USER\n1. Q? Default: a.\n2. Q? Default: a.\n3. Q? Default: a.\n4. Q? Default: a.\n5. Q? Default: a.\nAssuming, unless you object: x is y; z is w.\n' > $D/.toolkit/questions.md
sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- c: who = stated; reach = stated; shown = mine; input = mine; edges = mine; life = mine\nFOR THE USER\n1. Q? Default: a.\n2. Q? Default: a.\n3. Q? Default: a.\nAssuming, unless you object:\n- x is y; z is w always.\n- a is b; c is d always.\n' > $D/.toolkit/questions.md
expect "13b 3 questions + 2 bullets holding 4 assumptions = 7 > 6" "$(h stop "$STOP")" 2 "at most 6"
sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- c: who = stated; reach = stated; shown = mine; input = mine; edges = mine; life = mine\nFOR THE USER\n1. Q? Default: a.\n2. Q? Default: a.\n3. Q? Default: a.\n4. Q? Default: a.\n5. Q? Default: a.\nAssuming, unless you object: x is y; z is w.\n' > $D/.toolkit/questions.md
: expect "13a 5 questions + 2 folded assumptions = 7 > 6" "$(h stop "$STOP")" 2 "at most 6"
new t14; h prompt-submit "$(UP $'add login\n- a\n- b\n- c')" >/dev/null; sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- a = stated\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- c: who = stated; reach = stated; shown = mine; input = mine; edges = mine; life = mine\nFOR THE USER\nNONE: feature\n' > $D/.toolkit/questions.md
expect "14a spec-first hint after NONE: feature" "$(h post-tool '{"session_id":"s","tool_name":"Write","tool_input":{"file_path":".toolkit/questions.md"}}')" 0 "write the spec skill"
expect "14b only once" "$(h post-tool '{"session_id":"s","tool_name":"Bash","tool_input":{"command":"ls"}}')" 0 ""
# 15. after the answers the agent touches questions.md with the old list still in it: not a further round (seen in full-timelog-g)
new t15; h prompt-submit "$(UP 'let people delete tasks')" >/dev/null
Q15='STATED: 0\nCOMPANIONS\n- a = ASK\n- b = ASK\n- c = stated\n- d = ASSUME\n- e = stated\nWALK\n- thing: who = ASK; reach = ASSUME; shape = mine; shown = ASSUME; input = mine; edges = mine; life = ASSUME; told = mine\nFOR THE USER\n1. Who may delete? Default: everyone.\n2. Permanent or recoverable? Default: permanent.\n3. Is there an undo? Default: no.\nAssuming, unless you object:\n- Deleted tasks vanish from every list.\n'
sleep 0.05; printf "$Q15" > $D/.toolkit/questions.md
h stop "$STOP" >/dev/null; h prompt-submit "$(UP '1. owners only 2. goes to a trash 3. no')" >/dev/null
sleep 0.05; spec trash "1. Owners only may delete.\n2. Deleted tasks go to a trash.\n3. No undo.\n4. Deleted tasks vanish from every list." "- None"
sleep 0.05; printf "$Q15\nanswered: see spec-trash\n" > $D/.toolkit/questions.md
expect "15a touched old list is not a new round" "$(h pre-tool "$W_SRC")" 0 ""
new t16; h prompt-submit "$(UP 'let people delete tasks')" >/dev/null
sleep 0.05; printf "$Q15" > $D/.toolkit/questions.md
h stop "$STOP" >/dev/null; h prompt-submit "$(UP '1. owners only 2. goes to a trash 3. no')" >/dev/null
sleep 0.05; printf 'FOR THE USER\n1. How long are trashed tasks kept? Default: 30 days.\n' > $D/.toolkit/questions.md
expect "15b a genuinely new list is still a further round" "$(h pre-tool "$W_SRC")" 2 "you listed"

# 16. `cd src` and then writing with relative paths is a src write; reading there is not
new t17; h prompt-submit "$(UP 'let people delete tasks')" >/dev/null
B() { echo "{\"session_id\":\"s\",\"tool_name\":\"Bash\",\"tool_input\":{\"command\":$(python3 -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$1")}}"; }
expect "16a cd src + python open(p,'w') blocked" "$(h pre-tool "$(B "cd $D/src
python3 - <<'EOF'
p='a.ts'; s=open(p).read(); open(p,'w').write(s+'x')
EOF")")" 2 "decision check"
expect "16b cd src + redirect blocked" "$(h pre-tool "$(B "cd src && echo y > a.ts")")" 2 "decision check"
expect "16c cd src + read only passes" "$(h pre-tool "$(B "cd $D/src; cat a.ts; grep -rn foo . | head -3; ls 2>/dev/null")")" 0 ""
expect "16d cd elsewhere + write passes" "$(h pre-tool "$(B "cd .toolkit && echo y > note.txt")")" 0 ""

# 17. v5: a script written to a file and run in the same command counts as a src/ write
new t17; h prompt-submit "$(UP 'pin tasks')" >/dev/null
expect "17a script file + run: src write seen" "$(h pre-tool "$(B $'cat > /tmp/p.py <<\'EOF\'\nopen("src/a.ts", "w").write("y")\nEOF\npython3 /tmp/p.py')")" 2 "decision check"
expect "17b script file not run: passes" "$(h pre-tool "$(B $'cat > /tmp/p.py <<\'EOF\'\nopen("src/a.ts", "w").write("y")\nEOF\nls')")" 0 ""
# 18. v5: early check right after the list is written (PostToolUse, not blocking); companions must be visible; points counted
W_Q='{"session_id":"s","tool_name":"Write","tool_input":{"file_path":".toolkit/questions.md","content":"x"}}'
new t18; h prompt-submit "$(UP $'watch tasks\n- rule one here\n- rule two here\n- rule three here')" >/dev/null; sleep 0.05
printf 'STATED: 3\nCOMPANIONS\n- automatic watching = ASK\n- mute preferences = ASSUME\n- c = stated\n- d = stated\n- e = stated\nWALK\n- watch: who = stated (nothing); reach = stated (nothing); shape = mine; shown = stated; input = mine; edges = mine; life = mine; told = stated\nFOR THE USER\n1. Should creators start watching automatically? Default: no.\n' > $D/.toolkit/questions.md
r=$(h post-tool "$W_Q"); expect "18a early check: companion not shown" "$r" 0 "mute preferences"
expect "18b same file: Stop does not repeat it" "$(h stop "$STOP")" 0 ""
new t18c; h prompt-submit "$(UP $'watch tasks\n- rule one here\n- rule two here\n- rule three here')" >/dev/null; sleep 0.05
printf 'STATED: 3\nCOMPANIONS\n- automatic watching = ASK\n- mute preferences = ASSUME\n- c = stated\n- d = stated\n- e = stated\nWALK\n- watch: who = stated (nothing); reach = stated (nothing); shape = mine; shown = stated; input = mine; edges = mine; life = mine; told = stated\nFOR THE USER\n1. Should creators start watching automatically? Default: no.\nAssuming, unless you object: first thing here; second thing here; third thing here; fourth thing here\nNot adding, unless you ask: mute preferences; a digest; a third thing\n' > $D/.toolkit/questions.md
expect "18c 6 points with a Not adding line: no early note" "$(h post-tool "$W_Q")" 0 ""
sleep 0.05; printf 'STATED: 3\nCOMPANIONS\n- automatic watching = ASK\n- mute preferences = ASSUME\n- c = stated\n- d = stated\n- e = stated\nWALK\n- watch: who = stated (nothing); reach = stated (nothing); shape = mine; shown = stated; input = mine; edges = mine; life = mine; told = stated\nFOR THE USER\n1. Should creators start watching automatically? Default: no.\n2. Second question here? Default: no.\nAssuming, unless you object: first thing here; second thing here; third thing here; fourth thing here\nNot adding, unless you ask: mute preferences\n' > $D/.toolkit/questions.md
expect "18d 7 points: early note" "$(h post-tool "$W_Q")" 0 "7 points"
new t18e; h prompt-submit "$(UP $'watch tasks\n- rule one here\n- rule two here\n- rule three here')" >/dev/null; sleep 0.05
printf 'STATED: 3\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = stated\n- e = stated\nWALK\n- watch: who = stated; reach = stated; shape = mine; shown = stated; input = mine; edges = mine; life = mine; told = stated\nFOR THE USER\n1. Q about it? Default: no.\n' > $D/.toolkit/questions.md
expect "18e who/reach without bracket note: early note" "$(h post-tool "$W_Q")" 0 "bracket note"

echo "pass=$pass fail=$fail"; rm -rf $W

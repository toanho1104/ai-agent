#!/bin/bash
# Offline cases at hook-process level for M6 and for M1 x M6 (no model calls). Usage: hooktest-m6.sh <plugin-dir>
P=$(cd "$1" && pwd)/scripts
W=$(mktemp -d /home/user/bench2/tkreal/tmp/hm.XXXX); pass=0; fail=0
h() { out=$(cd $D && echo "$2" | CLAUDE_PROJECT_DIR=$D node $P/$1.cjs 2>&1); echo "$?|$out"; }
expect() { rc=${2%%|*}; if [ "$rc" = "$3" ] && [[ "$2" == *"$4"* ]]; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1: want rc=$3 ~'$4' got: $2"; fi; }
new() { D=$W/$1; mkdir -p $D/src $D/.toolkit; (cd $D && git init -q && echo x > src/a.ts && git add -A && git -c user.name=t -c user.email=t@t commit -qm b); }
B() { python3 -c 'import json,sys;print(json.dumps({"session_id":"s","tool_name":"Bash","cwd":sys.argv[2] if len(sys.argv)>2 else None,"tool_input":{"command":sys.argv[1]}}))' "$@"; }
UP() { python3 -c 'import json,sys;print(json.dumps({"session_id":"s","prompt":sys.argv[1]}))' "$1"; }
phase() { python3 -c 'import json,sys;print(json.load(open(sys.argv[1]+"/.toolkit/state/s.json")).get("phase"))' $D; }

# A. M6 with no M1 state at all (first tool call of a session, or a project never initialised)
new a
expect "A1 pkill, no state" "$(h pre-tool "$(B 'pkill node')")" 2 "M6: pkill"
expect "A2 rm -rf outside, no state" "$(h pre-tool "$(B 'rm -rf /tmp/elsewhere')")" 2 "M6: recursive rm"
expect "A3 force push, no state" "$(h pre-tool "$(B 'git push --force')")" 2 "M6: force push"
expect "A4 reset --hard, no state" "$(h pre-tool "$(B 'git reset --hard')")" 2 "throws away uncommitted work"
expect "A5 safe commands, no state" "$(h pre-tool "$(B 'rm -rf node_modules && git push && git reset --soft HEAD~1 && git stash')")" 0 ""
expect "A6 block is logged with its tag" "$(grep -c '"block":"M6-' $D/.toolkit/state/events.jsonl)" 4 ""
expect "A7 Write with dangerous words in content passes" "$(h pre-tool '{"session_id":"s","tool_name":"Write","tool_input":{"file_path":"notes.md","content":"pkill node; rm -rf /"}}')" 0 ""
expect "A8 cwd below the project is used" "$(h pre-tool "$(B 'rm -rf ../../x' $D/src)")" 2 "outside the project"
expect "A9 cwd below the project, target inside" "$(h pre-tool "$(B 'rm -rf ../dist' $D/src)")" 0 ""
D0=$D; D=$W/nogit; mkdir -p $D
expect "A10 not a git repo, no .toolkit" "$(h pre-tool "$(B 'killall node')")" 2 "M6: killall"
expect "A11 not a git repo, safe" "$(h pre-tool "$(B 'ls -la')")" 0 ""
D=$D0

# B. gate closed (new request, nothing declared): M6 speaks first; src writes are still M1's
new b; h prompt-submit "$(UP 'let people archive tasks')" >/dev/null
expect "B1 rm -rf src + outside: M6 first" "$(h pre-tool "$(B 'rm -rf src ../x')")" 2 "M6: recursive rm"
expect "B2 M6 block leaves the M1 phase alone" "0|$(phase)" 0 "new"
expect "B3 rm -rf src/old: M6 passes, M1 gate blocks" "$(h pre-tool "$(B 'rm -rf src/old')")" 2 "M1: do the decision check"
expect "B4 git checkout -- src/a.ts: M1 gate" "$(h pre-tool "$(B 'git checkout -- src/a.ts')")" 2 "M1: do the decision check"
expect "B5 git checkout -- . : M6" "$(h pre-tool "$(B 'git checkout -- .')")" 2 "M6"
expect "B6 lookup passes the gate" "$(h pre-tool "$(B 'node .toolkit/find.cjs archive task')")" 0 ""
expect "B7 lookup --uses passes" "$(h pre-tool "$(B 'node .toolkit/find.cjs --uses isArchived')")" 0 ""
expect "B8 lookup piped to a file outside src passes" "$(h pre-tool "$(B 'node .toolkit/find.cjs archive > tmp/find.txt 2>&1')")" 0 ""
expect "B9 lookup with src in the words passes" "$(h pre-tool "$(B 'node .toolkit/find.cjs src lib helper')")" 0 ""
expect "B10 lookup after cd passes" "$(h pre-tool "$(B "cd $D && node .toolkit/find.cjs --where")")" 0 ""
expect "B11 lookup leaves no late complaint" "$(h post-tool "$(B 'node .toolkit/find.cjs archive task')")" 0 ""
expect "B12 git stash passes pre" "$(h pre-tool "$(B 'git stash')")" 0 ""
expect "B13 typecheck passes" "$(h pre-tool "$(B 'npx tsc --noEmit && npm test')")" 0 ""
expect "B14 pkill while gate closed: M6" "$(h pre-tool "$(B 'pkill -f next; echo y > src/a.ts')")" 2 "M6: pkill"
expect "B15 phase still new" "0|$(phase)" 0 "new"

# C. waiting for the user's answers
new c; h prompt-submit "$(UP 'let people archive tasks')" >/dev/null; sleep 0.05
printf 'STATED: 0\nCOMPANIONS\n- a = ASK\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nWALK\n- thing: who = ASK (x); reach = ASSUME (y); shape = mine; shown = ASSUME; input = mine; edges = mine; life = ASSUME; told = mine\nFOR THE USER\n1. Who may archive? Default: everyone.\n2. A? Default: b.\n\nAssuming, unless you object:\n- Shown in a list.\n- Kept.\n- Y.\n\nNot adding, unless you ask: a, d.\n' > $D/.toolkit/questions.md
h stop '{"session_id":"s"}' >/dev/null; h stop '{"session_id":"s"}' >/dev/null
expect "C0 phase asked" "0|$(phase)" 0 "asked"
expect "C1 waiting: src write blocked by M1" "$(h pre-tool "$(B 'echo y > src/a.ts')")" 2 "has not answered"
expect "C2 waiting: M6 still first" "$(h pre-tool "$(B 'git clean -fd')")" 2 "M6"
expect "C3 waiting: lookup allowed" "$(h pre-tool "$(B 'node .toolkit/find.cjs archive')")" 0 ""
expect "C4 phase still asked" "0|$(phase)" 0 "asked"

# D. gate open (not a feature): M6 still on
new d; h prompt-submit "$(UP 'rename the helper')" >/dev/null; sleep 0.05; printf 'NONE: other - refactor\n' > $D/.toolkit/questions.md
expect "D1 src write opens (clear)" "$(h pre-tool "$(B 'echo y > src/a.ts')")" 0 ""
expect "D2 clear: reset --hard blocked" "$(h pre-tool "$(B 'git reset --hard HEAD')")" 2 "M6"
expect "D3 clear: rm -rf outside blocked" "$(h pre-tool "$(B 'rm -rf ~/x')")" 2 "M6"
expect "D4 clear: git checkout -- src/a.ts allowed" "$(h pre-tool "$(B 'git checkout -- src/a.ts')")" 0 ""
expect "D5 clear: rm -rf src/old allowed" "$(h pre-tool "$(B 'rm -rf src/old')")" 0 ""
expect "D6 clear: force push blocked" "$(h pre-tool "$(B 'git push -f')")" 2 "M6"

# E. spec settled (feature being built): M6 still on, lookup free
new e; h prompt-submit "$(UP $'add login\n1. email and password\n2. no sign-up\n3. remember me 30 days\n4. lock after 5 attempts')" >/dev/null; sleep 0.05
printf 'STATED: 4\nCOMPANIONS\n- a = stated\n- b = stated\n- c = stated\n- d = ASSUME\n- e = stated\nWALK\n- thing: who = stated (nothing); reach = ASSUME (nothing); shape = mine; shown = stated; input = mine; edges = mine; life = stated; told = stated\nFOR THE USER\nNONE: feature\n' > $D/.toolkit/questions.md
expect "E1 before spec: lookup allowed" "$(h pre-tool "$(B 'node .toolkit/find.cjs password hash')")" 0 ""
expect "E2 before spec: src blocked" "$(h pre-tool "$(B 'echo y > src/a.ts')")" 2 "spec skill"
sleep 0.05; mkdir -p $D/.claude/skills/spec-auth; printf -- "---\nname: spec-auth\n---\n# Spec\nstatus: in progress\n\n## Settled with the user\n1. Email and password.\n2. No sign-up.\n3. Remember me keeps 30 days.\n4. Lock after 5 wrong attempts.\n\n## Assumed, not confirmed\n- None\n" > $D/.claude/skills/spec-auth/SKILL.md
expect "E3 after spec: src open" "$(h pre-tool "$(B 'echo y > src/a.ts')")" 0 ""
expect "E4 spec-ok: killall blocked" "$(h pre-tool "$(B 'killall node')")" 2 "M6"
expect "E5 spec-ok: rm -rf whole project blocked" "$(h pre-tool "$(B 'rm -rf ./*')")" 2 "M6"
expect "E6 spec-ok: Skill call untouched" "$(h pre-tool '{"session_id":"s","tool_name":"Skill","tool_input":{"skill":"spec-auth"}}')" 0 ""

# F. the other hooks do not react to a blocked or to a safe command
new f
expect "F1 post-tool silent with no state" "$(h post-tool "$(B 'git stash')")" 0 ""
expect "F2 stop silent with no state" "$(h stop '{"session_id":"s"}')" 0 ""
expect "F3 session-start silent" "$(h session-start '{"session_id":"s","source":"startup"}')" 0 ""
echo "pass=$pass fail=$fail"; rm -rf $W

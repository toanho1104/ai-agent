#!/bin/bash
# Offline cases for init.cjs (no model calls). Usage: inittest.sh <plugin-dir>
I=$(cd "$1" && pwd)/scripts/init.cjs
W=$(mktemp -d /home/user/bench2/tkreal/tmp/it.XXXX); pass=0; fail=0
ok() { if eval "$2"; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1"; fi; }
new() { D=$W/$1; mkdir -p $D/src; echo '{"name":"x","devDependencies":{"typescript":"5"}}' > $D/package.json; echo 'export const a = 1;' > $D/src/a.ts; }
n() { grep -c "Shared code (live lookup)" "$1" 2>/dev/null || true; }
new a; node $I $D >/dev/null
ok "1a no md: CLAUDE.md created with the lines" '[ "$(n $D/CLAUDE.md)" = 1 ] && [ ! -e $D/AGENTS.md ]'
ok "1b file is exactly the template" 'diff -q $D/CLAUDE.md $(dirname $I)/../templates/claude-block.md >/dev/null'
node $I $D >/dev/null; node $I $D >/dev/null
ok "1c three runs: still one block" '[ "$(n $D/CLAUDE.md)" = 1 ] && [ "$(grep -c find.cjs $D/CLAUDE.md)" = 2 ]'
ok "1d .gitignore lines once" '[ "$(grep -c "^.toolkit/state/$" $D/.gitignore)" = 1 ] && [ "$(grep -c "^.toolkit/questions.md$" $D/.gitignore)" = 1 ]'
ok "1e find.cjs copied, no session hook, no settings" '[ -f $D/.toolkit/find.cjs ] && [ ! -e $D/.toolkit/session.cjs ] && [ ! -e $D/.claude/settings.json ]'
ok "1f architecture.md not created by the script" '[ ! -e $D/.toolkit/architecture.md ]'
new b; printf '# My rules\n- be nice\n' > $D/CLAUDE.md; cp $D/CLAUDE.md $W/b.orig; node $I $D >/dev/null; node $I $D >/dev/null
ok "2a CLAUDE.md only: appended once, own text kept" '[ "$(n $D/CLAUDE.md)" = 1 ] && grep -q "be nice" $D/CLAUDE.md && [ ! -e $D/AGENTS.md ]'
node $I $D --remove >/dev/null
ok "2b --remove gives back the original bytes" 'cmp -s $D/CLAUDE.md $W/b.orig && [ ! -e $D/.toolkit/find.cjs ]'
new c; printf '# Agents\n- rule\n' > $D/AGENTS.md; cp $D/AGENTS.md $W/c.orig; node $I $D >/dev/null; node $I $D >/dev/null
ok "3a AGENTS.md only: lines go into AGENTS.md, no CLAUDE.md made" '[ "$(n $D/AGENTS.md)" = 1 ] && [ ! -e $D/CLAUDE.md ]'
printf '# Claude\n' > $D/CLAUDE.md; out=$(node $I $D)
ok "3b CLAUDE.md appears later (no import): lines move to CLAUDE.md" '[ "$(n $D/CLAUDE.md)" = 1 ] && [ "$(n $D/AGENTS.md)" = 0 ] && cmp -s $D/AGENTS.md $W/c.orig'
ok "3c and the user is told AGENTS.md is not read" '[[ "$out" == *"does not read it"* ]]'
node $I $D >/dev/null; ok "3d rerun stable" '[ "$(n $D/CLAUDE.md)" = 1 ] && [ "$(n $D/AGENTS.md)" = 0 ]'
new d; printf '# Agents\n- rule\n' > $D/AGENTS.md; printf '@AGENTS.md\n' > $D/CLAUDE.md; out=$(node $I $D); node $I $D >/dev/null
ok "4a CLAUDE.md imports AGENTS.md: one block, in CLAUDE.md" '[ "$(n $D/CLAUDE.md)" = 1 ] && [ "$(n $D/AGENTS.md)" = 0 ] && grep -q "^@AGENTS.md" $D/CLAUDE.md'
ok "4b no warning then" '[[ "$out" != *"does not read it"* ]]'
new e; printf '# Agents\n' > $D/AGENTS.md; node $I $D >/dev/null; printf '@AGENTS.md\n' > $D/CLAUDE.md; node $I $D >/dev/null; node $I $D >/dev/null
ok "4c lines in AGENTS.md, then CLAUDE.md that imports it: exactly one copy is read" '[ $(( $(n $D/CLAUDE.md) + $(n $D/AGENTS.md) )) = 1 ] && grep -q "^@AGENTS.md" $D/CLAUDE.md'
new f; mkdir -p $D/.toolkit; printf 'MINE\n' > $D/.toolkit/architecture.md; out=$(node $I $D); node $I $D >/dev/null
ok "5a existing architecture.md untouched" '[ "$(cat $D/.toolkit/architecture.md)" = MINE ] && [[ "$out" == *"EXISTS"* ]]'
node $I $D --remove >/dev/null; ok "5b --remove keeps architecture.md" '[ "$(cat $D/.toolkit/architecture.md)" = MINE ]'
D=$W/g; mkdir -p $D; out=$(node $I $D); rc=$?
ok "6 no package.json: refuses, changes nothing" '[ $rc = 1 ] && [ -z "$(ls -A $D)" ]'
new h; printf 'node_modules\n' > $D/.gitignore; node $I $D >/dev/null; node $I $D >/dev/null
ok "7 .gitignore without final newline handled" '[ "$(cat $D/.gitignore | tr "\n" "|")" = "node_modules|.toolkit/state/|.toolkit/questions.md|" ]'
new i; out=$(node $I $D)
ok "8a missing typescript is reported" '[[ "$out" == *"typescript\` is not installed"* ]]'
ok "8b survey lists the folder" '[[ "$out" == *"src/"* ]] && [[ "$out" == *"<!-- short -->"* ]]'
ln -s /home/user/bench/starter/node_modules $D/node_modules; out=$(cd $D && node .toolkit/find.cjs a 2>&1)
ok "8c copied find.cjs runs from the project" '[[ "$out" == *"a"* ]] && [[ "$out" != *"not installed"* ]]'
new j; (cd $D && CLAUDE_PROJECT_DIR=$D node $I >/dev/null); ok "9 project dir from CLAUDE_PROJECT_DIR" '[ -f $D/.toolkit/find.cjs ]'
echo "pass=$pass fail=$fail"; rm -rf $W

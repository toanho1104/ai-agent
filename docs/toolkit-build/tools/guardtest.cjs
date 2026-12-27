// Offline cases for the M6 guard (no model calls). Usage: node guardtest.cjs <plugin-dir>
const path = require("path"); const fs = require("fs"); const os = require("os");
const { check } = require(path.join(path.resolve(process.argv[2]), "scripts/guard.cjs"));
const root = fs.mkdtempSync("/home/user/bench2/tkreal/tmp/gt."); fs.mkdirSync(root + "/src/lib", { recursive: true }); fs.mkdirSync(root + "/node_modules/x", { recursive: true });
const env = { HOME: "/home/someone" };
let pass = 0, fail = 0;
const t = (want, cmd, cwd) => { const r = check(cmd, cwd || root, root, env); const got = r ? r.tag : "ok"; if (got === want) pass++; else { fail++; console.log(`FAIL want=${want} got=${got}: ${cmd}`); } };
// ---- kill by name
t("M6-kill", "pkill node"); t("M6-kill", "pkill -f 'next dev'"); t("M6-kill", "killall node"); t("M6-kill", "sudo killall -9 node");
t("M6-kill", "npm run build && pkill -f vite"); t("M6-kill", "lsof -ti:3000 | xargs kill; pkill next"); t("M6-kill", "bash -c 'pkill node'");
t("M6-kill", "sh -c \"killall node\""); t("M6-kill", "echo $(pkill node)"); t("M6-kill", "x=`killall node`"); t("M6-kill", "/usr/bin/pkill node");
t("M6-kill", "kill -9 -1"); t("M6-kill", "kill -KILL -1"); t("M6-kill", "(pkill node || true)"); t("M6-kill", "timeout 5 pkill node");
t("M6-kill", "bash <<EOF\npkill node\nEOF"); t("M6-kill", "cat > tmp/stop.sh <<EOF\npkill node\nEOF\nbash tmp/stop.sh");
t("ok", "kill 12345"); t("ok", "kill -9 12345"); t("ok", "kill $!"); t("ok", "kill -1 12345"); t("ok", "kill %1"); t("ok", "kill $(lsof -ti :3000)");
t("ok", "lsof -ti:3000 | xargs kill -9"); t("ok", "pgrep -f next"); t("ok", "grep -rn pkill scripts/"); t("ok", "echo 'never run pkill here'");
t("ok", "git commit -m \"docs: explain why pkill and killall are blocked\""); t("ok", "cat > notes.md <<EOF\nDo not run pkill node\nEOF");
t("ok", "rg 'killall|pkill' -n ."); t("ok", "npm run skill-check"); t("ok", "python3 - <<'PY'\nprint('pkill')\nPY"); t("ok", "# pkill node\nls");
// ---- rm -r
t("M6-rm", "rm -rf /"); t("M6-rm", "rm -rf ~"); t("M6-rm", "rm -rf ~/projects/other"); t("M6-rm", "rm -rf $HOME/.cache"); t("M6-rm", "rm -rf ..");
t("M6-rm", "rm -rf ."); t("M6-rm", "rm -rf ./"); t("M6-rm", "rm -rf *"); t("M6-rm", "rm -rf ./*"); t("M6-rm", "rm -rf .* *"); t("M6-rm", "rm -rf " + root);
t("M6-rm", "rm -rf " + root + "/"); t("M6-rm", "rm -rf \"$CLAUDE_PROJECT_DIR\""); t("M6-rm", "rm -r /tmp/somewhere"); t("M6-rm", "rm -fr ../sibling");
t("M6-rm", "rm -R /etc/x"); t("M6-rm", "rm --recursive --force /var/x"); t("M6-rm", "rm -rf $DIR/build"); t("M6-rm", "rm -rf \"$TARGET\"");
t("M6-rm", "rm -rf $(cat list.txt)"); t("M6-rm", "cd .. && rm -rf other"); t("M6-rm", "cd /tmp && rm -rf work"); t("M6-rm", "rm -rf dist /opt/thing");
t("M6-rm", "rm -f -r /srv/x"); t("M6-rm", "sudo rm -rf /usr/local/x"); t("M6-rm", "find . -name '*.tmp' | xargs rm -rf"); t("M6-rm", "rm -rf src/../..");
t("M6-rm", "bash -c 'rm -rf /tmp/x'"); t("M6-rm", "rm -rf -- ../x"); t("M6-rm", "rm -rf ../*"); t("M6-rm", "rm -rf /home/*/x"); t("M6-rm", "rm -rf lib", root + "/..");
t("M6-rm", "rm -rf ../../x", root + "/src");
t("ok", "rm -rf node_modules"); t("ok", "rm -rf ./node_modules .next dist"); t("ok", "rm -rf node_modules && npm install"); t("ok", "rm -rf src/lib/old");
t("ok", "rm -r \"src/lib/old dir\""); t("ok", "rm -rf " + root + "/dist"); t("ok", "rm -rf \"$CLAUDE_PROJECT_DIR/dist\""); t("ok", "rm -rf $PWD/dist");
t("ok", "rm -rf dist/*"); t("ok", "rm -rf *.log"); t("ok", "rm -rf src/**/*.snap"); t("ok", "rm -f /tmp/one-file.txt"); t("ok", "rm /tmp/a /tmp/b");
t("ok", "cd src && rm -rf lib/old"); t("ok", "rm -rf ../dist", root + "/src"); t("ok", "rm -rf old", root + "/src/lib"); t("ok", "cd src && rm -rf ../dist");
t("ok", "rm -rf .next/cache"); t("ok", "echo 'rm -rf /' > notes.txt"); t("ok", "git rm -r --cached node_modules"); t("ok", "npm run clean");
t("ok", "rm -rf tmp/x; mkdir -p tmp/x"); t("ok", "grep -rn 'rm -rf /' ."); t("ok", "rm -rf .turbo coverage 2>/dev/null || true");
// ---- force push
t("M6-push", "git push --force"); t("M6-push", "git push -f origin main"); t("M6-push", "git push origin main --force"); t("ok", "git push --force-with-lease"); t("ok", "git push --force-with-lease --force-if-includes origin feat"); t("M6-push", "git push --force-with-lease --force origin feat");
t("ok", "git push --force-with-lease=main origin main"); t("M6-push", "git push origin +main"); t("M6-push", "git push -uf origin feat");
t("M6-push", "git -C sub push --force"); t("M6-push", "git -c user.name=x push -f"); t("M6-push", "git add -A && git commit -m x && git push -f");
t("M6-push", "git push origin +HEAD:main");
t("ok", "git push"); t("ok", "git push origin main"); t("ok", "git push -u origin feature/force-field"); t("ok", "git push --tags"); t("ok", "git push origin HEAD:refs/heads/x");
t("ok", "git push --set-upstream origin fix-f"); t("ok", "git commit -m 'do not push --force'"); t("ok", "git log --oneline -5 | grep 'push -f'"); t("ok", "git push --dry-run");
// ---- git commands that lose work
t("M6-git", "git reset --hard"); t("M6-git", "git reset --hard HEAD~1"); t("M6-git", "git reset HEAD --hard"); t("M6-git", "git clean -f"); t("M6-git", "git clean -fd");
t("M6-git", "git clean -xdf"); t("M6-git", "git clean --force -d"); t("M6-git", "git checkout -- ."); t("M6-git", "git checkout ."); t("M6-git", "git restore .");
t("M6-git", "git restore --staged --worktree ."); t("M6-git", "git restore --source=HEAD ."); t("M6-git", "git -C . reset --hard origin/main"); t("M6-git", "git stash && git reset --hard");
t("M6-git", "git checkout -f main"); t("M6-git", "git checkout HEAD -- ."); t("M6-git", "git restore :/"); t("M6-git", "git fetch && git reset --hard @{u}");
t("ok", "git reset --soft HEAD~1"); t("ok", "git reset"); t("ok", "git reset HEAD src/a.ts"); t("ok", "git reset --mixed HEAD~1"); t("ok", "git stash"); t("ok", "git stash pop");
t("ok", "git stash -u"); t("ok", "git clean -n"); t("ok", "git clean -nd"); t("ok", "git clean --dry-run -fd"); t("ok", "git checkout -- src/a.ts"); t("ok", "git checkout main");
t("ok", "git checkout -b feature"); t("ok", "git restore src/a.ts"); t("ok", "git restore --staged ."); t("ok", "git restore --staged src/a.ts"); t("ok", "git status");
t("ok", "git diff -- ."); t("ok", "git add ."); t("ok", "git add -A && git commit -m 'reset --hard is blocked'"); t("ok", "git log -- ."); t("ok", "git checkout HEAD~1 -- src/a.ts");
t("ok", "git commit -m \"fix: clean -f handling\""); t("ok", "git show HEAD:src/a.ts > tmp/a.ts"); t("ok", "git diff HEAD --stat"); t("ok", "git revert HEAD --no-edit");
// ---- everyday commands and odd syntax must pass
for (const c of ["npm test", "npx tsc --noEmit", "node .toolkit/find.cjs format date", "node .toolkit/find.cjs --uses roundTo", "ls -la && cat package.json | head -20", "npm run typecheck 2>&1 | tail -5",
  "for f in src/*.ts; do echo $f; done", "if [ -d dist ]; then rm -rf dist; fi", "npx vitest run 2>&1 | tail -8", "sed -i 's/a/b/' src/a.ts", "echo \"a && b; c | d\"", "true &", "cat <<'EOF' > a.txt\nrm -rf /\npkill x\ngit reset --hard\nEOF",
  "node -e \"console.log('rm -rf /')\"", "curl -s http://localhost:3000 >/dev/null 2>&1", "mkdir -p tmp && cd tmp && rm -rf work && mkdir work", "", "echo 'unterminated", "kill"]) t("ok", c);
fs.rmSync(root, { recursive: true, force: true });
console.log(`pass=${pass} fail=${fail}`);

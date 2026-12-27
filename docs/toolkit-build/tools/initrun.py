#!/usr/bin/env python3
"""Step 2: run /toolkit:init in a copy of a test project. Usage: initrun.py <project> <rep> [--second]"""
import json, os, shutil, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__)); import base
ROOT = base.ROOT; PLUGIN = f"{ROOT}/toolkit"
proj, rep = sys.argv[1], sys.argv[2]; second = "--second" in sys.argv
base.CFG["ledger"] = f"init-{proj}-{rep}"
d = f"{ROOT}/runs/init-{proj}-{rep}"; lg = f"{ROOT}/logs/init/{proj}-{rep}{'-second' if second else ''}"; os.makedirs(lg, exist_ok=True)
if not second:
    shutil.rmtree(d, ignore_errors=True)
    src = "/home/user/bench2/m2v4/app-large" if proj == "app-large" else f"{ROOT}/tasks/projects/{proj}"
    shutil.copytree(src, d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git", "tsconfig.tsbuildinfo", ".toolkit"), symlinks=True)
    subprocess.run(["cp", "-al", base.NM, f"{d}/node_modules"], check=True)
    subprocess.run([*base.GIT, "init", "-q"], cwd=d, check=True); subprocess.run([*base.GIT, "add", "-A"], cwd=d, check=True); subprocess.run([*base.GIT, "commit", "-qm", "baseline"], cwd=d, check=True)
else:
    subprocess.run([*base.GIT, "add", "-A"], cwd=d, check=True); subprocess.run([*base.GIT, "commit", "-qm", "after first init"], cwd=d, check=True)
t0 = time.time()
info = base.agent(d, f"{lg}/agent.jsonl", "/toolkit:init", PLUGIN, budget="0.7", timeout=600)
info["wall"] = round(time.time() - t0, 1)
base.spend(info["cost"], f"init-{proj}-{rep}{'-second' if second else ''}")
rc, st = base.sh("git status --porcelain", d); info["git_status"] = st
rc, o = base.sh("node .toolkit/find.cjs --where | head -40", d); info["where"] = o
try: info["arch"] = open(f"{d}/.toolkit/architecture.md").read()
except Exception: info["arch"] = None
json.dump(info, open(f"{ROOT}/results/init-{proj}-{rep}{'-second' if second else ''}.json", "w"), indent=1)
print(f"{proj}-{rep} valid={info['valid']} stop={info['stop']} cost={info['cost']:.3f} wall={info['wall']} api={info['api_calls']} tok={info['tok']} tools={[ (t['name'], t['arg'][:70]) for t in info['tools']]}")
print("STATUS:\n" + st); print("RESULT:\n" + info["result"])

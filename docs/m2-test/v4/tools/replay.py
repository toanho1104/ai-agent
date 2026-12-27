#!/usr/bin/env python3
"""replay.py <plugin dir> [--split dev|test] [--rows]  : free check outside any session. Replays lookup queries that agents really typed (tasks/replay-queries*.json) against a plugin build
and reports, per reuse query: is the right export among the best matches (and at which place), is the name index printed, how many characters come back."""
import glob, json, os, re, shutil, subprocess, sys, time
ROOT = "/home/user/bench2/m2v4"; NM = "/home/user/bench/starter/node_modules"
a = sys.argv[1:]; plug = a[0]; split = "dev"; rows = "--rows" in a
if "--split" in a: split = a[a.index("--split") + 1]
d = f"{ROOT}/runs/_replay-{os.path.basename(plug.rstrip('/'))}"
shutil.rmtree(d, ignore_errors=True)
shutil.copytree(f"{ROOT}/app-large", d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git"), symlinks=True)
os.symlink(NM, f"{d}/node_modules")
subprocess.run(["node", f"{plug}/scripts/init.cjs", d], check=True); shutil.copy(f"{ROOT}/tasks/arch-large.v2.md", f"{d}/.toolkit/architecture.md")
T = json.load(open(f"{ROOT}/tasks/tasks.json"))["tasks"]; Q = {}
for f in sorted(glob.glob(f"{ROOT}/tasks/replay-queries*.json")):
    for k, v in json.load(open(f)).items(): Q.setdefault(k, []); Q[k] += [tuple(x) for x in v if tuple(x) not in Q[k]]
tot = dict(n=0, top=0, any=0, index=0, chars=0, ms=0.0); per = {}
for task in sorted(Q):
    if task not in T or T[task].get("split") != split: continue
    ans = T[task].get("answer")
    for mode, q in Q[task]:
        if mode != "find": continue
        t0 = time.time(); o = subprocess.run(["node", ".toolkit/find.cjs", *q.split()], cwd=d, capture_output=True, text=True, env={**os.environ, "TOOLKIT_SESSION": ""}).stdout; ms = (time.time() - t0) * 1000
        best = re.split(r"Every other exported|Other exported names|More exported names|Where new code goes", o)[0]
        names = re.findall(r"^- ([A-Za-z_$][\w$]*)", best, re.M); place = names.index(ans) + 1 if ans in names else 0
        idx = bool(re.search(r"Every other exported|Other exported names, in case|More exported names", o))
        has = bool(ans and re.search(r"(?<![\w$])" + re.escape(ans) + r"(?![\w$])", o))
        p = per.setdefault(task, dict(ans=ans, n=0, top=0, any=0, index=0, chars=0)); 
        for z in (p, tot):
            z["n"] += 1; z["top"] += 1 if place else 0; z["any"] += 1 if has else 0; z["index"] += 1 if idx else 0; z["chars"] += len(o)
        tot["ms"] += ms
        if rows: print(f"{task}|{ans}|{q}|place={place}|anywhere={has}|index={idx}|chars={len(o)}")
print("task|answer|queries|answer in best matches|answer anywhere in output|index printed|chars per call")
for k, p in per.items():
    if p["ans"]: print(f"{k}|{p['ans']}|{p['n']}|{p['top']}|{p['any']}|{p['index']}|{p['chars']//p['n']}")
r = [p for p in per.values() if p["ans"]]; n = sum(p["n"] for p in r)
print(f"REUSE QUERIES ({split}): n={n} in-best={sum(p['top'] for p in r)} anywhere={sum(p['any'] for p in r)} index-printed={sum(p['index'] for p in r)} chars/call={sum(p['chars'] for p in r)//max(n,1)}")
print(f"ALL QUERIES ({split}): n={tot['n']} index-printed={tot['index']} chars/call={tot['chars']//max(tot['n'],1)} tok/call~{tot['chars']//max(tot['n'],1)//4} ms/call={tot['ms']/max(tot['n'],1):.0f}")

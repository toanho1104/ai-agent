#!/usr/bin/env python3
"""Free re-check: apply the saved diffs of the earlier M2 test (m2v2, variants V3 = M2 and P0 = plain) to the untouched app and run the M3 checks without blocking."""
import glob, json, os, shutil, subprocess, sys
M = "/home/user/bench2/m3test"; S = "/home/user/bench2/m2v2"; d = f"{M}/scratch/replay"
GIT = ["git", "-c", "user.name=b", "-c", "user.email=b@e.x"]
shutil.rmtree(d, ignore_errors=True)
shutil.copytree(f"{S}/app-large", d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git", "tsconfig.tsbuildinfo", ".vitest"), symlinks=True)
os.symlink("/home/user/bench/starter/node_modules", f"{d}/node_modules")
os.makedirs(f"{d}/.toolkit"); shutil.copy(f"{M}/tasks/arch-large.json", f"{d}/.toolkit/architecture.json")
subprocess.run([*GIT, "init", "-q"], cwd=d); subprocess.run([*GIT, "add", "-A"], cwd=d); subprocess.run([*GIT, "commit", "-qm", "base"], cwd=d)
out = []
for p in sorted(glob.glob(f"{S}/results/large/*.json")):
    r = json.load(open(p))
    if r.get("variant") not in ("V3", "P0") or "task" not in r: continue
    patch = f"{S}/logs/large/{r['name']}/diff.patch"
    if not os.path.exists(patch): continue
    subprocess.run("git checkout -q . && git clean -fdq src scripts", cwd=d, shell=True)
    if os.path.getsize(patch):
        a = subprocess.run(["git", "apply", "--whitespace=nowarn", patch], cwd=d, capture_output=True, text=True)
        if a.returncode: out.append(dict(name=r["name"], error=a.stderr[:200])); continue
    c = subprocess.run(["node", f"{M}/plugin/scripts/m3-check.cjs", ".", "--json"], cwd=d, capture_output=True, text=True)
    j = json.loads(c.stdout)
    out.append(dict(name=r["name"], variant=r["variant"], task=r["task"], kind=r["kind"], counts=j["counts"], changed=len(j["changed"]), ms=j["ms"]["total"], issues=[dict(kind=i["kind"], file=i["file"], line=i.get("line"), name=i.get("name"), other=i.get("other"), to=i.get("to")) for i in j["issues"]], lines=subprocess.run(["node", "-e", "const C=require(process.argv[1]);for(const i of JSON.parse(process.argv[2]))console.log(C.line(i))", f"{M}/plugin/scripts/m3-check.cjs", json.dumps(j["issues"])], capture_output=True, text=True).stdout.split("\n")[:-1]))
json.dump(out, open(f"{M}/results/replay-m2v2.json", "w"), indent=1)
for o in out: print(o["name"], o.get("counts", o.get("error")), o.get("changed"))

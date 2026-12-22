#!/usr/bin/env python3
"""regrade.py [--app large] NAME ...  : re-run the grader on kept run directories (after a grader or hidden-test fix)."""
import json, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__)); import run as R
a = sys.argv[1:]
if a and a[0] == "--app": R.CFG["app"] = a[1]; a = a[2:]
app = R.CFG["app"]
for name in a:
    p = f"{R.ROOT}/results/{app}/{name}.json"; r = json.load(open(p)); d = f"{R.ROOT}/runs/{app}-{name}"
    if not os.path.isdir(d): print("no run dir", name); continue
    if not os.path.exists(f"{d}/node_modules"): subprocess.run(["cp", "-al", R.NM, f"{d}/node_modules"], check=True)
    old = r["grade"]; r["grade"] = R.grade(d, r["task"], r); r["regraded"] = True
    json.dump(r, open(p, "w"), indent=1); shutil.rmtree(f"{d}/node_modules", ignore_errors=True)
    g = r["grade"]; print(name, "reuse", old.get("reuse"), "->", g.get("reuse"), "| hidden", old.get("hidden_pass"), "->", g.get("hidden_pass"), "| arch", old.get("arch_n"), "->", g.get("arch_n"))

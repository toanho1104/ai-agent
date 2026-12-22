#!/usr/bin/env python3
"""Table of every probe turn from results/*.json. Usage: report.py [--md]"""
import glob, json, os, sys
ROOT = "/home/user/bench2/m2compact"
rows = []
for p in sorted(glob.glob(f"{ROOT}/results/*.json")):
    r = json.load(open(p))
    if "probes" not in r: continue
    for pr in r["probes"]:
        g = pr["grade"]; cs = pr["compacts"]
        # situation of this probe turn
        if r["scenario"] == "F": sit = "F"
        elif cs: sit = "C" if pr.get("phase") != "A" or not pr.get("compacted_before") else "A+C"
        elif pr.get("compacted_before"): sit = "A"
        else: sit = "B"
        if pr.get("phase") == "A" and not pr.get("compacted_before") and cs: sit = "A0" if cs[0]["after_tool_idx"] == 0 else "C"
        res = g.get("reuse") or (("hidden " + ("pass" if g.get("hidden_pass") else "FAIL(new=%s,keep=%s)" % (g.get("hidden_new"), g.get("hidden_keep")))) if "hidden_pass" in g else "arch")
        rows.append(dict(run=r["name"], env=r["env"], variant=r.get("variant"), sit=sit, phase=pr.get("phase"), nth=pr.get("nth_probe_in_phase"), task=pr["task"], kind=pr["kind"], valid=pr["valid"],
                         ctx_before=pr.get("ctx_before"), frac=pr.get("frac_before"), compacts=[(c["trigger"], c["pre"], c["post"], c["after_tool_idx"]) for c in cs],
                         earlier=pr.get("lookups_earlier_in_session"), look_bw=pr["lookup_before_write"], look_after_c=pr["lookup_after_last_compact_before_write"], n_look=len(pr["lookups"]), find_tok=g.get("find_tok"),
                         res=res, arch_n=g.get("arch_n"), tsc=g.get("tsc"), tests=g.get("tests"), cost=pr["cost"], api=pr["api"], cr=pr["tok"]["cr"], cw=pr["tok"]["cw"]))
md = "--md" in sys.argv
H = ["run", "env", "variant", "sit", "task", "valid", "ctx_before", "frac", "compacts", "earlier", "look_bw", "look_after_c", "n_look", "find_tok", "res", "arch_n", "tsc", "tests", "cost", "api", "cr", "cw"]
if md:
    print("| " + " | ".join(H) + " |"); print("|" + "---|" * len(H))
    for x in rows: print("| " + " | ".join(str(round(x[h], 3) if isinstance(x[h], float) else x[h]) for h in H) + " |")
else:
    for x in rows: print(" ".join(f"{h}={round(x[h], 3) if isinstance(x[h], float) else x[h]}" for h in H))
json.dump(rows, open(f"{ROOT}/results/_rows.json", "w"), indent=1)
try: print("\nspent", json.load(open(f"{ROOT}/logs/spend.json"))["usd"])
except Exception: pass

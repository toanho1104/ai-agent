#!/usr/bin/env python3
"""report.py : tables from results/large/*.json (valid runs only)."""
import glob, json, collections, statistics as st, sys
M = "/home/user/bench2/m3test"
R = [json.load(open(p)) for p in sorted(glob.glob(f"{M}/results/large/*.json"))]
T = json.load(open(f"{M}/tasks/tasks.json"))["tasks"]
def fin(r): return r["grade"]["m3_final"].get("counts", {"ERR": 1})
def ok(r):
    g = r["grade"]; return g["tsc"] and g["tests"] and g.get("hidden_pass", True)
by = collections.defaultdict(list)
for r in R: by[(r["task"], r["variant"])].append(r)
print("== per run")
for r in R:
    g = r["grade"]; log = g["m3_log"]
    seq = " > ".join(("B" if x.get("blocked") else "-") + json.dumps(x.get("counts", x.get("why")), separators=(",", ":")) for x in log)
    print(f"{r['name']:12} cost={r['cost']:.3f} api={r['api_calls']:2} dur={(r.get('duration_ms') or 0)//1000:3}s blocks={g['m3_blocks']} final={json.dumps(fin(r),separators=(',',':'))} tsc={g['tsc']} tests={g['tests']} hidden={g.get('hidden_pass','-')} unresolvedLine={g['final_has_unresolved']} extra_api={g.get('m3_extra_api','-')} extra_usd={g.get('m3_extra_usd','-')} | {seq}")
print("\n== per task x variant: runs with a new problem left at the end / runs ; blocks ; mean cost")
for t in sorted({k[0] for k in by}):
    row = [f"{t:4} {T[t].get('aim', T[t]['kind']):18}"]
    for v in ("P0", "M2", "M3x1", "M3x2"):
        rs = by.get((t, v), [])
        if not rs: row.append(f"{v}: -"); continue
        row.append(f"{v}: left {sum(1 for r in rs if fin(r))}/{len(rs)} blk {[r['grade']['m3_blocks'] for r in rs]} bad {sum(1 for r in rs if not ok(r))} ${st.mean(r['cost'] for r in rs):.3f}")
    print(" | ".join(row))
print("\n== by kind: runs where the kind is left at the end, per variant (new tasks T*, and all)")
for scope, sel in (("T*", lambda r: r["task"].startswith("T")), ("all", lambda r: True)):
    for v in ("P0", "M2", "M3x1", "M3x2"):
        rs = [r for r in R if r["variant"] == v and sel(r)]; c = collections.Counter(k for r in rs for k in fin(r))
        blocked = collections.Counter(k for r in rs for x in r["grade"]["m3_log"][:1] if x.get("blocked") for k in x["counts"])
        print(scope, v, "runs", len(rs), "left-at-end", dict(c), "| flagged at first block", dict(blocked), "| total $", round(sum(r["cost"] for r in rs), 2))
print("\n== M3 hook time (s) when it ran")
ms = [x["hookMs"] for r in R for x in r["grade"]["m3_log"] if x.get("ran")]; cold = [x["hookMs"] for r in R for x in r["grade"]["m3_log"] if x.get("ran") and not x["ms"]["baselineCached"]]
if ms: print("n", len(ms), "median", st.median(ms) / 1000, "max", max(ms) / 1000, "| first run of a request (baseline not cached): median", st.median(cold) / 1000 if cold else "-", "max", max(cold) / 1000 if cold else "-")
tool = collections.defaultdict(list)
for r in R:
    for x in r["grade"]["m3_log"]:
        if x.get("ran"):
            for k, v in x["ms"]["tools"].items(): tool[k].append(v)
print({k: (round(st.median(v) / 1000, 2), round(max(v) / 1000, 2)) for k, v in tool.items()}, "(median, max)")
nr = [x.get("ms", 0) for r in R for x in r["grade"]["m3_log"] if not x.get("ran")]
if nr: print("not run (no code change): n", len(nr), "median ms", st.median(nr))
print("\n== cost of a block")
b = [r for r in R if r["grade"]["m3_blocks"]]
if b: print("runs with a block", len(b), "mean extra api", st.mean(r["grade"]["m3_extra_api"] for r in b), "mean extra usd", round(st.mean(r["grade"]["m3_extra_usd"] for r in b), 4), "mean msg chars", st.mean(r["grade"]["m3_msg_chars"] for r in b), "mean extra out tok", st.mean(r["grade"]["m3_extra_out_tok"] for r in b))
print("total spend", round(sum(json.load(open(p))["usd"] for p in glob.glob(f"{M}/logs/spend-*.json")), 3), "invalid:", len(glob.glob(f"{M}/results/large/invalid/*.json")))

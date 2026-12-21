#!/usr/bin/env python3
import json, glob, os, sys, collections
R = "/home/user/bench2/m2test/results"
rows = [json.load(open(f)) for f in sorted(glob.glob(f"{R}/P*.json"))]
flt = sys.argv[1:] 
print("name|stop|cost|api|in|cw|cr|out|outcome|find(n,before,uses)|findtok|skill|callers_before|arch|tsc|tests|bashW/editW|hook")
agg = collections.defaultdict(lambda: collections.defaultdict(list))
for r in rows:
    if flt and not any(x in r["name"] for x in flt): continue
    g = r["grade"]; t = r["tok"]
    oc = g.get("reuse") or ("hidden=" + ("PASS" if g.get("hidden_pass") else "FAIL") if "hidden_pass" in g else "-")
    ft = sum(x["chars"] for x in g["find_log"]) // 4
    hk = [(h.get("action") or h.get("source"), h.get("chars")) for h in g.get("hook_log", []) if h.get("action") != "pass"]
    print(f"{r['name']}|{r['stop']}|{r['cost']:.3f}|{r['api_calls']}|{t['inp']}|{t['cw']}|{t['cr']}|{t['out']}|{oc}|{len(g['find_calls'])},{g['find_before_write']},{g['uses_call']}|{ft}|{len(g['skill_calls'])}|{g.get('looked_at_callers_before_write','-')}|{len(g['arch_new'] or [])}|{g['tsc']}|{g['tests']}|{g['bash_src_writes']}/{g['edit_src_writes']}|{hk}")
    k = (r["variant"], "reuse" if "reuse" in g else "modify" if "hidden_pass" in g else "other"); a = agg[k]
    a["n"].append(1); a["cost"].append(r["cost"]); a["ok"].append(1 if (g.get("reuse") == "reused" or g.get("hidden_pass")) else 0)
    a["find"].append(1 if g["find_calls"] else 0); a["findn"].append(len(g["find_calls"])); a["findtok"].append(ft); a["skill"].append(len(g["skill_calls"]))
    a["tot_in"].append(t["inp"] + t["cw"] + t["cr"]); a["out"].append(t["out"]); a["api"].append(r["api_calls"]); a["arch"].append(len(g["arch_new"] or []))
    a["cw"].append(t["cw"]); a["cr"].append(t["cr"]); a["callers"].append(1 if g.get("looked_at_callers_before_write") else 0)
print("\nvariant|kind|runs|ok|ok%|runs_with_find|find_calls/run|findtok/run|skill|callers_checked|cost/run|api/run|in+cache/run|cw/run|cr/run|out/run|arch")
m = lambda x: sum(x) / len(x)
for k in sorted(agg):
    a = agg[k]; n = len(a["n"])
    print(f"{k[0]}|{k[1]}|{n}|{sum(a['ok'])}|{100*m(a['ok']):.0f}|{sum(a['find'])}|{m(a['findn']):.1f}|{m(a['findtok']):.0f}|{sum(a['skill'])}|{sum(a['callers'])}|{m(a['cost']):.3f}|{m(a['api']):.1f}|{m(a['tot_in']):.0f}|{m(a['cw']):.0f}|{m(a['cr']):.0f}|{m(a['out']):.0f}|{sum(a['arch'])}")

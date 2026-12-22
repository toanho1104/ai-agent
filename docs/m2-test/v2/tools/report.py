#!/usr/bin/env python3
"""report.py [--app large|small] [--split dev|test] [--rows] [filter...]  -> summary tables from results/<app>/*.json (invalid runs are in results/<app>/invalid and are not counted)."""
import collections, glob, json, sys
ROOT = "/home/user/bench2/m2v2"
a = sys.argv[1:]; app = "large"; split = None; rows_on = False; flt = []
while a:
    if a[0] == "--app": app = a[1]; a = a[2:]
    elif a[0] == "--split": split = a[1]; a = a[2:]
    elif a[0] == "--rows": rows_on = True; a = a[1:]
    else: flt.append(a[0]); a = a[1:]
rs = [json.load(open(f)) for f in sorted(glob.glob(f"{ROOT}/results/{app}/*.json"))]
rs = [r for r in rs if not r["name"].startswith("S-") and (not split or r.get("split") == split) and (not flt or any(x in r["name"] for x in flt))]
m = lambda x: sum(x) / len(x) if x else 0
def ok(r):
    g = r["grade"]
    if r["kind"] == "reuse": return g.get("reuse") == "reused"
    if r["kind"] == "modify": return bool(g.get("hidden_pass"))
    if r["kind"] == "arch": return g["arch_n"] == 0
    return None
if rows_on:
    print("name|cost|api|in|cw|cr|out|outcome|find n/chars/before/uses/hit|skill|arch dep|arch loc|tsc|tests")
    for r in rs:
        g = r["grade"]; t = r["tok"]
        oc = g.get("reuse") or (f"hidden={g.get('hidden_pass')}(new={g.get('hidden_new')},keep={g.get('hidden_keep')})" if "hidden_pass" in g else "-")
        hit = [c.get("has_answer") for c in g["find_calls"]]
        print(f"{r['name']}|{r['cost']:.3f}|{r['api_calls']}|{t['inp']}|{t['cw']}|{t['cr']}|{t['out']}|{oc}|{len(g['find_calls'])}/{g['find_chars']}/{g['find_before_write']}/{g['uses_call']}/{hit}|{len(g['skill_calls'])}|{g['dep_new']}|{[x[:2] for x in g['loc_new']]}|{g['tsc']}|{g['tests']}")
agg = collections.defaultdict(list)
for r in rs: agg[(r["variant"], r["kind"])].append(r)
print("\nvariant|kind|runs|ok|ok%|per task ok/runs|arch viol (runs with / total)|runs calling lookup|lookups/run|lookup tok/run (min-max)|uses|skill runs|USD/run (min-max)|api/run|in+cache/run|cw/run|cr/run|out/run|tsc fail|tests fail")
for k in sorted(agg):
    L = agg[k]; pt = collections.defaultdict(lambda: [0, 0])
    for r in L:
        pt[r["task"]][1] += 1; pt[r["task"]][0] += 1 if ok(r) else 0
    oks = [ok(r) for r in L if ok(r) is not None]
    ft = [r["grade"].get("find_tok", 0) for r in L]; fn = [len(r["grade"].get("find_log", [])) for r in L]; cost = [r["cost"] for r in L]
    print(f"{k[0]}|{k[1]}|{len(L)}|{sum(oks) if oks else '-'}|{(str(round(100*m(oks)))+'%') if oks else '-'}|{' '.join(f'{t}:{v[0]}/{v[1]}' for t, v in sorted(pt.items())) if oks else '-'}|{sum(1 for r in L if r['grade']['arch_n'])}/{sum(r['grade']['arch_n'] for r in L)}|{sum(1 for r in L if r['grade']['find_calls'])}|{m(fn):.1f}|{m(ft):.0f} ({min(ft)}-{max(ft)})|{sum(1 for r in L if r['grade']['uses_call'])}|{sum(1 for r in L if r['grade']['skill_calls'])}|{m(cost):.3f} ({min(cost):.3f}-{max(cost):.3f})|{m([r['api_calls'] for r in L]):.1f}|{m([sum(r['tok'][x] for x in ('inp','cw','cr')) for r in L]):.0f}|{m([r['tok']['cw'] for r in L]):.0f}|{m([r['tok']['cr'] for r in L]):.0f}|{m([r['tok']['out'] for r in L]):.0f}|{sum(1 for r in L if not r['grade']['tsc'])}|{sum(1 for r in L if not r['grade']['tests'])}")
print("\nfirst API call of the session (fixed load): variant|runs|input+cache tokens min-max")
fc = collections.defaultdict(list)
for r in rs:
    if r["msgs"]: fc[r["variant"]].append(sum(r["msgs"][0][x] for x in ("inp", "cw", "cr")))
for v in sorted(fc): print(f"{v}|{len(fc[v])}|{min(fc[v])}-{max(fc[v])}")

#!/usr/bin/env python3
"""report.py [--split dev|test] [--rows] [--md] [VARIANT ...] : one line per plugin build from results/*.json (invalid units are in results/invalid and are not counted).
Lookup tokens = characters the lookup command wrote (its own log, .toolkit/state/calls.jsonl) / 4."""
import collections, glob, json, sys
ROOT = "/home/user/bench2/m2v3"
a = sys.argv[1:]; split = None; rows = False; md = False; want = []; only = None
while a:
    if a[0] == "--split": split = a[1]; a = a[2:]
    elif a[0] == "--rows": rows = True; a = a[1:]
    elif a[0] == "--md": md = True; a = a[1:]
    elif a[0] == "--units": only = a[1].split(","); a = a[2:]
    else: want.append(a[0]); a = a[1:]
U = [json.load(open(f)) for f in sorted(glob.glob(f"{ROOT}/results/*.json"))]
U = [u for u in U if (not split or u.get("split") == split) and (not want or u["variant"] in want) and (not only or u["unit"] in only)]
m = lambda x: sum(x) / len(x) if x else 0
fr = lambda L: f"{sum(1 for x in L if x)}/{len(L)}" if L else "-"
def first_write(s): return s["grade"].get("first_src_write_idx")
def looked_before(s):
    g = s["grade"]; fw = g.get("first_src_write_idx"); return any(c["i"] < (fw if fw is not None else 1e9) for c in g["find_calls"])
by = collections.defaultdict(list)
for u in U: by[u["variant"]].append(u)
ALLU = [json.load(open(f)) for f in sorted(glob.glob(f"{ROOT}/results/*.json"))]
firstTok = lambda u: sum(u["steps"][0]["msgs"][0][x] for x in ("inp", "cw", "cr"))
P0first = {}   # first request of a session -> tokens of the plain agent's first API call (same prompt, so the difference is what the build loads at session start)
for u in ALLU:
    if u["variant"] == "P0" and u["steps"][0]["msgs"]: P0first.setdefault(u["steps"][0]["task"], []).append(firstTok(u))
hdr = ["build", "units/requests", "reuse ok", "of which hard-name", "arch: requests with new violation", "hidden tests ok", "tsc+tests ok", "looked up before writing (code requests)", "lookups/request", "tok/lookup", "lookup tok/request", "index prints per 3-request session", "index prints/request", "fixed load vs P0", "input tok/request (incl. cache)", "API calls/request", "USD/request", "s/request", "ms/lookup", "idle lookups (chat/text-only)"]
out = []
for v in sorted(by):
    S = [(u, s) for u in by[v] for s in u["steps"]]; code = [s for _, s in S if s["kind"] in ("reuse", "modify", "arch")]
    reuse = [s["grade"].get("reuse") == "reused" for _, s in S if s["kind"] == "reuse"]; hard = [s["grade"].get("reuse") == "reused" for _, s in S if s["kind"] == "reuse" and s.get("hard")]
    arch = [s["grade"]["arch_n"] > 0 for _, s in S if s["kind"] == "arch"]; archany = [s["grade"]["arch_n"] > 0 for s in code]
    hid = [bool(s["grade"].get("hidden_pass")) for _, s in S if s["kind"] == "modify"]; ok = [s["grade"]["tsc"] and s["grade"]["tests"] for s in code]
    logs = [x for s in code for x in s["grade"]["find_log"]]; sess = [u for u in by[v] if u.get("session")]
    idx_sess = [sum(1 for s in u["steps"] for x in s["grade"]["find_log"] if x.get("index")) for u in sess]
    first = [firstTok(u) - min(P0first[u["steps"][0]["task"]]) for u in by[v] if u["steps"][0]["msgs"] and u["steps"][0]["task"] in P0first]
    idle = [len(s["grade"]["find_log"]) > 0 for _, s in S if s["kind"] in ("control", "chat")]
    ms = [x["ms"] for x in logs if "ms" in x]
    out.append([v, f"{len(by[v])}/{len(S)}", fr(reuse), fr(hard), f"{fr(arch)} (any code request {fr(archany)})", fr(hid), fr(ok), fr([looked_before(s) for s in code]) if v != "P0" else "-",
        f"{len(logs)/max(len(code),1):.2f}", f"{m([x['chars'] for x in logs])/4:.0f}", f"{sum(x['chars'] for x in logs)/4/max(len(code),1):.0f}", f"{m(idx_sess):.2f} (n={len(sess)})" if sess else "-", f"{sum(1 for x in logs if x.get('index'))/max(len(code),1):.2f}",
        f"{min(first):+d}..{max(first):+d}" if first else "?", f"{m([sum(s['tok'][x] for x in ('inp','cw','cr')) for s in code]):.0f}", f"{m([s['api_calls'] for s in code]):.1f}", f"{m([s['cost'] for s in code]):.3f}", f"{m([(s.get('duration_ms') or 0)/1000 for s in code]):.0f}", f"{m(ms):.0f}" if ms else "-", fr(idle) if idle else "-"])
sep = " | " if md else "|"
print(sep.join(hdr)); 
if md: print(sep.join(["---"] * len(hdr)))
for r in out: print(sep.join(r))
if rows:
    print("\nunit|step|task|kind|outcome|arch|tsc|tests|lookups (mode chars index ms)|api|in+cache|USD|s")
    for u in U:
        for k, s in enumerate(u["steps"]):
            g = s["grade"]; oc = g.get("reuse") or (f"hidden={g.get('hidden_pass')}(new={g.get('hidden_new')},keep={g.get('hidden_keep')})" if "hidden_pass" in g else "-")
            print(f"{u['name']}|{k+1}|{s['task']}|{s['kind']}|{oc}|{g['arch_n']} {[x[0] for x in g['loc_new']]}{g['dep_new'] or ''}|{g['tsc']}|{g['tests']}|{[(x.get('mode'), ' '.join(x.get('args', []))[:40], x.get('chars'), x.get('index'), x.get('ms')) for x in g['find_log']]}|{s['api_calls']}|{sum(s['tok'][x] for x in ('inp','cw','cr'))}|{s['cost']:.3f}|{(s.get('duration_ms') or 0)/1000:.0f}")

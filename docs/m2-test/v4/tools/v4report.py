#!/usr/bin/env python3
"""v4report.py [--rows] : A (no hook) against B (print once), from results/*.json and the raw agent logs (logs/runs/<unit>/agent-*.jsonl).
Hand corrections after reading a diff: results/overrides.json  {"A-VA-1:2": {"reuse": "reused", "note": "..."}}.
Lookup tokens = characters the lookup wrote (its own log) / 4."""
import collections, glob, json, os, re, sys
ROOT = "/home/user/bench2/m2v4"
rows = "--rows" in sys.argv
OV = json.load(open(f"{ROOT}/results/overrides.json")) if os.path.exists(f"{ROOT}/results/overrides.json") else {}
T = json.load(open(f"{ROOT}/tasks/tasks.json"))["tasks"]
def lookups_raw(name, k, task):
    """every lookup the agent ran in this request: the command, and what came back"""
    p = f"{ROOT}/logs/runs/{name}/agent-{k}-{task}.jsonl"; by = {}; out = []
    try: L = open(p)
    except Exception: return out
    for line in L:
        try: e = json.loads(line)
        except Exception: continue
        c = (e.get("message") or {}).get("content")
        if not isinstance(c, list): continue
        for x in c:
            if x.get("type") == "tool_use" and x.get("name") == "Bash" and ".toolkit/" in str(x.get("input", {}).get("command", "")):
                by[x["id"]] = dict(cmd=x["input"]["command"], out=""); out.append(by[x["id"]])
            if x.get("type") == "tool_result" and x.get("tool_use_id") in by:
                cc = x.get("content"); by[x["tool_use_id"]]["out"] = cc if isinstance(cc, str) else "".join(y.get("text", "") for y in (cc or []) if isinstance(y, dict))
    return out
def regrade(name, k, task):
    """reuse outcome recomputed from the saved diff, with one rule for both configurations: the default 'name not preceded by a dot' rule also accepts a spread (`...tally(`)"""
    t = T[task]; cur = None; added = []
    try: D = open(f"{ROOT}/logs/runs/{name}/diff-{k}-{task}.patch").read().split("\n")
    except Exception: return None
    for l in D:
        if l.startswith("+++ "): cur = l[6:] if l.startswith("+++ b/") else None; continue
        if cur and cur.startswith("src/") and not re.search(r"\.(test|spec)\.[jt]sx?$", cur) and l.startswith("+") and not l.startswith("+++"): added.append(l[1:])
    added = "\n".join(added)
    used = bool(re.search(t.get("answer_re") or (r"(?:^|[^\w$.]|\.\.\.)" + re.escape(t["answer"]) + r"\("), added, re.M)); rew = bool(re.search(t["rewrite"], added))
    return "reused" if used and not rew else "partial" if used else "rewrote"
S = []
for f in sorted(glob.glob(f"{ROOT}/results/*.json")):
    if f.endswith("overrides.json"): continue
    u = json.load(open(f))
    for k, s in enumerate(u["steps"], 1):
        g = s["grade"]; ans = T[s["task"]].get("answer"); raw = lookups_raw(u["name"], k, s["task"])
        r = dict(name=u["name"], v=u["variant"], unit=u["unit"], rep=u["name"].split("-")[-1], pos=k, npos=len(u["steps"]), task=s["task"], kind=s["kind"], hard=s.get("hard"), ans=ans,
                 reuse=g.get("reuse"), arch=g["arch_n"], hidden=g.get("hidden_pass"), ok=g["tsc"] and g["tests"], log=g["find_log"], cost=s["cost"], sec=(s.get("duration_ms") or 0) / 1000, wall=s["wall"],
                 tin=sum(s["tok"][x] for x in ("inp", "cw", "cr")), tout=s["tok"]["out"], api=s["api_calls"], first=sum(s["msgs"][0][x] for x in ("inp", "cw", "cr")) if s["msgs"] else None,
                 looked=g.get("find_before_write"), raw=raw)
        r["full"] = sum(1 for x in raw if "Other exported names, in case" in x["out"]); r["delta"] = sum(1 for x in raw if "More exported names" in x["out"]); r["remind"] = sum(1 for x in raw if "are not repeated" in x["out"])
        r["where_full"] = sum(1 for x in g["find_log"] if x.get("where"))
        if ans:
            pat = re.compile(r"(?<![\w$])" + re.escape(ans) + r"(?![\w$])")
            r["ans_out"] = any(pat.search(x["out"]) for x in raw); r["ans_cmd"] = any(pat.search(q) for x in raw for q in re.findall(r"find\.cjs([^;&|\n]*)", x["cmd"]))
        if s["kind"] == "reuse":
            rg = regrade(u["name"], k, s["task"])
            if rg and rg != r["reuse"]: r["reuse_auto"] = r["reuse"]; r["reuse"] = rg; r["note"] = "regraded: spread call"
        o = OV.get(f"{u['name']}:{k}")
        if o: r["reuse_auto"] = r.get("reuse_auto", r["reuse"]); r["reuse"] = o.get("reuse", r["reuse"]); r["note"] = o.get("note")
        S.append(r)
m = lambda x: sum(x) / len(x) if x else 0
fr = lambda L: f"{sum(1 for x in L if x)}/{len(L)}" if L else "-"
V = ["A", "B"]; sel = lambda v, f=lambda r: True: [r for r in S if r["v"] == v and f(r)]
def line(label, fn): print(f"| {label} | " + " | ".join(str(fn(v)) for v in V) + " |")
print("| | A (no hook) | B (print once) |\n|---|---|---|")
line("sessions / requests", lambda v: f"{len({r['name'] for r in sel(v)})} / {len(sel(v))}")
print("| **quality** | | |")
late = lambda r: r["kind"] == "reuse" and r["hard"] and r["pos"] >= 2
line("DECISION CELL hard-name helper, 2nd/3rd request: reused", lambda v: fr([r["reuse"] == "reused" for r in sel(v, late)]))
line("  2nd request", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: late(r) and r["pos"] == 2)]))
line("  3rd request", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: late(r) and r["pos"] == 3)]))
for a in sorted({r["ans"] for r in S if late(r)}):
    line(f"  {a}", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: late(r) and r["ans"] == a)]) + " (pos " + ",".join(sorted({str(r["pos"]) for r in sel(v, lambda r: late(r) and r["ans"] == a)})) + ")")
line("  the answer name was in a lookup result of THAT request", lambda v: fr([r.get("ans_out") for r in sel(v, late)]))
line("  reused when the name was in the result", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: late(r) and r.get("ans_out"))]))
line("  reused when the name was NOT in the result", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: late(r) and not r.get("ans_out"))]))
line("  agent typed the answer name into its query", lambda v: fr([r.get("ans_cmd") for r in sel(v, late)]))
line("reuse, 1st request (easy names)", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: r["kind"] == "reuse" and r["pos"] == 1)]))
line("reuse, all", lambda v: fr([r["reuse"] == "reused" for r in sel(v, lambda r: r["kind"] == "reuse")]))
line("new architecture violation (arch requests)", lambda v: fr([r["arch"] > 0 for r in sel(v, lambda r: r["kind"] == "arch")]))
line("new architecture violation (any code request)", lambda v: fr([r["arch"] > 0 for r in sel(v, lambda r: r["kind"] in ("reuse", "modify", "arch"))]))
line("hidden tests pass (modify requests)", lambda v: fr([r["hidden"] for r in sel(v, lambda r: r["kind"] == "modify")]))
line("tsc + existing tests pass (code requests)", lambda v: fr([r["ok"] for r in sel(v, lambda r: r["kind"] in ("reuse", "modify", "arch"))]))
line("looked up before writing (code requests)", lambda v: fr([r["looked"] for r in sel(v, lambda r: r["kind"] in ("reuse", "modify", "arch"))]))
line("idle lookups (text/style-only requests)", lambda v: fr([len(r["log"]) > 0 for r in sel(v, lambda r: r["kind"] in ("control", "chat"))]))
print("| **tokens** | | |")
code = lambda r: r["kind"] in ("reuse", "modify", "arch"); s3 = lambda r: code(r) and r["npos"] == 3
def per_sess(v, fn):
    d = collections.defaultdict(float)
    for r in sel(v, s3): d[r["name"]] += fn(r)
    return m(list(d.values()))
line("lookups per request", lambda v: f"{m([len(r['log']) for r in sel(v, code)]):.2f}")
line("lookup result tokens per call", lambda v: f"{m([x['chars'] for r in sel(v, code) for x in r['log']]) / 4:.0f}")
line("lookup result tokens per call: 1st request / 2nd / 3rd", lambda v: " / ".join(f"{m([x['chars'] for r in sel(v, lambda r: s3(r) and r['pos'] == p) for x in r['log'] if x.get('mode') == 'find']) / 4:.0f}" for p in (1, 2, 3)) + " (word lookups only)")
line("lookup result tokens per request", lambda v: f"{m([sum(x['chars'] for x in r['log']) / 4 for r in sel(v, code)]):.0f}")
line("lookup result tokens per request: 1st / 2nd / 3rd", lambda v: " / ".join(f"{m([sum(x['chars'] for x in r['log']) / 4 for r in sel(v, lambda r: s3(r) and r['pos'] == p)]):.0f}" for p in (1, 2, 3)))
line("lookup result tokens per 3-request session", lambda v: f"{per_sess(v, lambda r: sum(x['chars'] for x in r['log']) / 4):.0f}")
line("full name list printed, times per session", lambda v: f"{per_sess(v, lambda r: r['full']):.2f}")
line("only-new-names block printed, times per session", lambda v: f"{per_sess(v, lambda r: r['delta']):.2f}")
line("placement rules printed in full, times per session", lambda v: f"{per_sess(v, lambda r: r['where_full']):.2f}")
ft = lambda v, t: [r["first"] for r in sel(v, lambda r: r["pos"] == 1 and r["task"] == t and r["first"])]
line("fixed load: tokens of the first API call (min per first task)", lambda v: ", ".join(f"{t} {min(ft(v, t))}" for t in sorted({r['task'] for r in S if r['pos'] == 1}) if ft(v, t)))
line("input tokens per request incl. cache", lambda v: f"{m([r['tin'] for r in sel(v, code)]):.0f}")
line("input tokens per 3-request session incl. cache", lambda v: f"{per_sess(v, lambda r: r['tin']):.0f}")
line("output tokens per request", lambda v: f"{m([r['tout'] for r in sel(v, code)]):.0f}")
line("API calls per request", lambda v: f"{m([r['api'] for r in sel(v, code)]):.2f}")
line("USD per request", lambda v: f"{m([r['cost'] for r in sel(v, code)]):.4f}")
line("USD per request: 1st / 2nd / 3rd", lambda v: " / ".join(f"{m([r['cost'] for r in sel(v, lambda r: s3(r) and r['pos'] == p)]):.4f}" for p in (1, 2, 3)))
line("USD per 3-request session", lambda v: f"{per_sess(v, lambda r: r['cost']):.3f}")
print("| **time** | | |")
line("seconds per request (agent's own duration)", lambda v: f"{m([r['sec'] for r in sel(v, code)]):.1f}")
line("seconds per request: 1st / 2nd / 3rd", lambda v: " / ".join(f"{m([r['sec'] for r in sel(v, lambda r: s3(r) and r['pos'] == p)]):.1f}" for p in (1, 2, 3)))
line("seconds per request, median", lambda v: f"{sorted([r['sec'] for r in sel(v, code)])[len(sel(v, code)) // 2] if sel(v, code) else 0:.1f}")
line("seconds per 3-request session", lambda v: f"{per_sess(v, lambda r: r['sec']):.0f}")
line("ms per lookup run", lambda v: f"{m([x['ms'] for r in sel(v) for x in r['log'] if 'ms' in x]):.0f} (n={len([1 for r in sel(v) for x in r['log'] if 'ms' in x])})")
if rows:
    print("\nunit|pos|task|answer|outcome|name in result|name in query|arch|ok|lookups (mode chars)|full/delta|USD|s|note")
    for r in S:
        oc = r["reuse"] or (f"hidden={r['hidden']}" if r["hidden"] is not None else "-")
        print(f"{r['name']}|{r['pos']}|{r['task']}|{r['ans'] or ''}|{oc}{'*' if r.get('reuse_auto') else ''}|{r.get('ans_out', '')}|{r.get('ans_cmd', '')}|{r['arch']}|{r['ok']}|{[(x.get('mode'), x.get('chars')) for x in r['log']]}|{r['full']}/{r['delta']}|{r['cost']:.3f}|{r['sec']:.0f}|{r.get('note') or ''}")

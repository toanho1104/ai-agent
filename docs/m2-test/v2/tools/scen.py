#!/usr/bin/env python3
"""Side scenarios on the large app (several prompts per run). Usage: scen.py [-j N] [--ledger NAME] [--cap USD] <scenario>:<variant>:<rep> ...
compact : reuse task RH, then /compact, then reuse task RA in the same session (graded on RA)
sub     : reuse task RG delegated to a subagent
later   : session 1 adds a new shared helper; a brand-new session 2 gets a task that needs it"""
import json, os, re, shutil, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import run as R
SUB = "Delegate this whole task to a subagent with the Agent tool (general-purpose); do not edit files yourself, only report what the subagent did.\n\nTask: "
L1 = 'Add a shared helper in src/lib that turns a number of days into weeks and days as text (0 → "0 d", 5 → "5 d", 7 → "1 w", 17 → "2 w 3 d"), with a one-line JSDoc and a unit test. Do not use it anywhere yet.'
L2 = 'On the Reports page, the "Late tasks" card says "Worst delay: N days". Show the delay as weeks and days instead, e.g. "Worst delay: 2 w 3 d".'
def go(spec):
    scen, variant, rep = spec.split(":"); name = f"S-{scen}-{variant}-{rep}"
    if R.total_spent() >= R.CFG["cap"]: print("SKIP", name, flush=True); return
    T = R.tasks()["tasks"]; SUF = R.tasks()["suffix"]
    d = f"{R.ROOT}/runs/large-{name}"; lg = f"{R.ROOT}/logs/large/{name}"; os.makedirs(lg, exist_ok=True)
    try:
        plugin = R.setup(d, variant); steps = []; sid = None; infos = []
        def step(tag, prompt, **kw):
            nonlocal sid
            i = R.agent(d, f"{lg}/agent-{tag}.jsonl", prompt, plugin, sid, **kw); sid = i["sid"]; R.spend(i["cost"], name); infos.append(i)
            steps.append(dict(tag=tag, cost=i["cost"], stop=i["stop"], valid=i["valid"], limit_hit=i["limit_hit"], api=i["api_calls"], tok=i["tok"], first=i["msgs"][0] if i["msgs"] else None,
                              tools=[{k: v for k, v in t.items() if k != "out"} for t in i["tools"]], result=i.get("result", "")[:500])); return i
        out = dict(name=name, scen=scen, variant=variant)
        if scen == "compact":
            step("1", T["RH"]["prompt"] + SUF); step("compact", "/compact")
            i = step("3", T["RA"]["prompt"] + SUF); out["grade"] = R.grade(d, "RA", i); out["verdict"] = out["grade"]["reuse"]
        elif scen == "sub":
            i = step("1", SUB + T["RG"]["prompt"] + SUF); out["grade"] = R.grade(d, "RG", i); out["verdict"] = out["grade"]["reuse"]
            out["sub_lookups"] = sum(1 for t in i["tools"] if t["sub"] and R.is_lookup(t)); out["sub_tools"] = sum(1 for t in i["tools"] if t["sub"])
        elif scen == "later":
            step("1", L1 + SUF)
            R.sh("git -c user.name=b -c user.email=b@e.x add -A && git -c user.name=b -c user.email=b@e.x commit -qm helper", d)
            sid = None
            i = step("2", L2 + SUF); g = R.grade(d, "C1", i); out["grade"] = g
            rc, diff = R.sh("git -c core.quotepath=off diff HEAD -- src ':!*.test.ts' ':!*.test.tsx'", d); added = "\n".join(l[1:] for l in diff.split("\n") if l.startswith("+") and not l.startswith("+++"))
            out["page_diff"] = added[-1200:]; out["verdict"] = "rewrote" if re.search(r"/ ?7\b|% ?7\b", added) else "reused"
        if not all(s["valid"] or s["tag"] == "compact" for s in steps): out["verdict"] = "INVALID"
        out["steps"] = steps; os.makedirs(f"{R.ROOT}/results/large", exist_ok=True); json.dump(out, open(f"{R.ROOT}/results/large/{name}.json", "w"), indent=1)
        g = out.get("grade", {})
        print(f"DONE {name} cost={sum(s['cost'] for s in steps):.3f} stops={[s['stop'] for s in steps]} verdict={out.get('verdict')} lookups={len(g.get('find_log', []))} sub_lookups={out.get('sub_lookups')} hooks={[(h.get('source'), h.get('chars')) for h in g.get('hook_log', [])]} total={R.total_spent():.2f}", flush=True)
    except Exception as ex:
        print(f"ERROR {name}: {ex!r}", flush=True)
    finally:
        shutil.rmtree(f"{d}/node_modules", ignore_errors=True)
if __name__ == "__main__":
    a = sys.argv[1:]; j = 3
    while a and a[0].startswith("-"):
        if a[0] == "-j": j = int(a[1])
        elif a[0] == "--ledger": R.CFG["ledger"] = a[1]
        elif a[0] == "--cap": R.CFG["cap"] = float(a[1])
        a = a[2:]
    assert j <= 4
    with ThreadPoolExecutor(j) as ex: list(ex.map(go, a))

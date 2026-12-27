#!/usr/bin/env python3
"""go.py [-j N] --ledger NAME [--cap USD] VARIANT:UNIT:rep ...   UNIT = a task id (one request) or a session id from tasks.json "sessions" (several requests, same session via --resume).
After every request: grade, then commit inside the throw-away run directory so the next request is graded on its own diff. One result file per unit: results/<name>.json."""
import json, os, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import run as R
def nlines(p):
    try: return sum(1 for _ in open(p))
    except Exception: return 0
def go(spec):
    variant, unit, rep = spec.split(":"); name = f"{variant}-{unit}-{rep}"
    if R.total_spent() >= R.CFG["cap"]: print("SKIP", name, "spend cap", flush=True); return
    TS = R.tasks(); T = TS["tasks"]; S = TS.get("sessions", {})
    steps = S[unit]["steps"] if unit in S else [unit]; split = S[unit]["split"] if unit in S else T[unit].get("split")
    d = f"{R.ROOT}/runs/{name}"; lg = f"{R.ROOT}/logs/runs/{name}"; os.makedirs(lg, exist_ok=True)
    out = dict(name=name, variant=variant, unit=unit, split=split, session=unit in S, steps=[]); sid = None; prev = 0.0
    try:
        R.setup(d, variant); calls = f"{d}/.toolkit/state/calls.jsonl"
        for k, task in enumerate(steps):
            n0 = nlines(calls); t0 = time.time()
            info = R.agent(d, f"{lg}/agent-{k+1}-{task}.jsonl", T[task]["prompt"] + ("" if T[task].get("nosuffix") else TS["suffix"]), None, sid)
            # on --resume, total_cost_usd is the running total of the whole session: the cost of this request is the difference
            wall = time.time() - t0; sid = info["sid"]; info["cum_cost"] = info["cost"]; info["cost"] = max(0.0, info["cost"] - prev); prev = info["cum_cost"]; total = R.spend(info["cost"], name)
            g = R.grade(d, task, info); g["find_log"] = g["find_log"][n0:]; g["find_tok"] = sum(x.get("chars", 0) for x in g["find_log"]) // 4
            R.sh(f"git -c core.quotepath=off diff HEAD -- src scripts > {lg}/diff-{k+1}-{task}.patch", d)
            for t in info["tools"]: t.pop("out", None)
            out["steps"].append(dict(task=task, kind=T[task]["kind"], hard=bool(T[task].get("hard")), wall=round(wall, 1), **info, grade=g))
            key = g.get("reuse") or (("hidden=%s(new=%s,keep=%s)" % (g.get("hidden_pass"), g.get("hidden_new"), g.get("hidden_keep"))) if "hidden_pass" in g else "-")
            print(f"{'DONE' if info['valid'] else 'INVALID'} {name} step{k+1}={task} stop={info['stop']} limit={info['limit_hit']} cost={info['cost']:.3f} api={info['api_calls']} {wall:.0f}s {key} lookups={[(x.get('mode'), x.get('chars'), x.get('index'), x.get('ms')) for x in g['find_log']]} bash_lookups={len(g['find_calls'])} dep={g['dep_new']} loc={[x[0] for x in g['loc_new']]} tsc={g['tsc']} tests={g['tests']} total={total:.2f}", flush=True)
            if not info["valid"]: break
            subprocess.run([*R.GIT, "add", "-A"], cwd=d); subprocess.run([*R.GIT, "commit", "-qm", f"step {k+1}", "--allow-empty"], cwd=d)
            json.dump(R.depcruise(d), open(f"{d}/.git/arch-baseline.json", "w"))
        out["valid"] = len(out["steps"]) == len(steps) and all(s["valid"] for s in out["steps"])
        rd = f"{R.ROOT}/results" + ("" if out["valid"] else "/invalid"); os.makedirs(rd, exist_ok=True)
        json.dump(out, open(f"{rd}/{name}.json", "w"), indent=1)
    except Exception as ex:
        import traceback; print(f"ERROR {name}: {ex!r}", traceback.format_exc()[-600:], flush=True)
    finally:
        shutil.rmtree(f"{d}/node_modules", ignore_errors=True)
if __name__ == "__main__":
    a = sys.argv[1:]; j = 4
    while a and a[0].startswith("-"):
        if a[0] == "-j": j = int(a[1])
        elif a[0] == "--ledger": R.CFG["ledger"] = a[1]
        elif a[0] == "--cap": R.CFG["cap"] = float(a[1])
        a = a[2:]
    assert j <= 4
    lock = f"{R.ROOT}/logs/runner.lock"
    import fcntl; lf = open(lock, "w")
    try: fcntl.flock(lf, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: sys.exit("another runner is active: only one runner at a time (max 4 claude -p in parallel)")
    os.makedirs(f"{R.ROOT}/logs", exist_ok=True)
    with ThreadPoolExecutor(j) as ex: list(ex.map(go, a))

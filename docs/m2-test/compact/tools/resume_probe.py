#!/usr/bin/env python3
"""Give one more probe to a finished session (same Claude Code session id, same work dir). Usage: resume_probe.py NAME TASK PHASE [quote]
Used to get a compact in the middle of a task: session R3 ended ~1.5k tokens under the threshold."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__)); import sess as S, scenario as SC, fills as F
R = S.R
name, task, phase = sys.argv[1:4]
out = json.load(open(f"{S.ROOT}/results/{name}.json"))
s = S.Session.__new__(S.Session)
s.name = name; s.variant = out["variant"]; s.d = f"{S.ROOT}/runs/{name}"; s.lg = f"{S.ROOT}/logs/{name}"
s.env_mode = SC.ENV[out["env"]]; s.env = S.make_env(s.env_mode); s.extra = ()
s.sid = out["sid"]; s.turns = out["turns"]; s.cum = s.turns[-1]["cum"]; s.n = len(s.turns)
if not os.path.exists(f"{s.d}/node_modules"): subprocess.run(["cp", "-al", R.NM, f"{s.d}/node_modules"], check=True)
ctx = s.turns[-1]["ctx_last"]; thr = out["thr_assumed"]
keep = {k: v for k, v in out.items() if k not in ("name", "variant", "env_mode", "sid", "cost", "turns")}
pr = SC.probe(s, task, f"probe{len(out['probes']) + 1}-{task}")
pr.update(phase=phase, compacted_before=False, ctx_before=ctx, frac_before=round(ctx / thr, 3), lookups_earlier_in_session=sum(len(t["lookups"]) for t in s.turns[:-1]), nth_probe_in_phase=1, resumed=True)
keep["probes"].append(pr)
if len(sys.argv) > 4:
    i = s.ask("quote2", F.QUOTE, budget="6"); keep["quote2"] = dict(answer=i.get("result", ""), tools=[(t["name"], t["arg"][:100]) for t in i["tools"]], compacts=i["compacts"])
keep["total_cost"] = round(sum(t["cost"] for t in s.turns), 4)
s.save(**keep); s.cleanup()
print("DONE resume", name, task, "compacts", pr["compacts"], "total", S.spent())

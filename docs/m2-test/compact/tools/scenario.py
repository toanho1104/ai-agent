#!/usr/bin/env python3
"""One long session per spec. Usage: scenario.py [-j N] SPEC ...   (N <= 3)
SPEC = name:scenario:env:variant:dvar:probe[+probe2]
  scenario  A = fill until auto-compact has happened, then probe
            B = fill to 70-90% of the threshold, then probe (no compact expected before the probe)
            C = fill to just under the threshold, then probe (compact expected in the middle of the probe)
            F = fresh session, probe only
            Q = fill until auto-compact, then only the "quote your instructions" question
  env       real = 200k window, default threshold (no override);  low = auto-compact window lowered (see ENV)
  variant   V3 | P0
  dvar      yes = the fill contains one new-logic task (lookup expected there) | no
"""
import json, os, re, subprocess, sys, time
sys.path.insert(0, os.path.dirname(__file__)); import sess as S, fills as F
R = S.R
from concurrent.futures import ThreadPoolExecutor
ENV = {"real": {"CLAUDE_CODE_DISABLE_1M_CONTEXT": "1"},
       "low": {"CLAUDE_CODE_DISABLE_1M_CONTEXT": "1", "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "100000"}}
THR = json.load(open(f"{S.ROOT}/tools/thresholds.json")) if os.path.exists(f"{S.ROOT}/tools/thresholds.json") else {"real": 167000, "low": 67000}
GITC = "git -c user.name=bench -c user.email=bench@example.com"

def commit(s, msg):
    R.sh(f"{GITC} add -A && {GITC} commit -qm '{msg}' --allow-empty", s.d)
    json.dump(R.depcruise(s.d), open(f"{s.d}/.git/arch-baseline.json", "w"))

def probe(s, task, tag):
    TS = R.tasks("large"); T = TS["tasks"][task]
    pre = dict(tsc=R.sh("npx tsc --noEmit", s.d)[0] == 0)
    rc, o = R.sh("npx vitest run 2>&1 | tail -8", s.d); pre["tests"] = "failed" not in o and "passed" in o
    commit(s, "before " + tag)
    try: n0 = sum(1 for _ in open(f"{s.d}/.toolkit/state/calls.jsonl"))
    except Exception: n0 = 0
    i = s.ask(tag, T["prompt"] + TS["suffix"], budget="6")
    g = R.grade(s.d, task, i, "large")
    g["find_log"] = g["find_log"][n0:]; g["find_tok"] = sum(x.get("chars", 0) for x in g["find_log"]) // 4
    R.sh(f"git -c core.quotepath=off diff HEAD -- src scripts > '{s.lg}/{tag}.diff.patch'", s.d)
    tl = i["tools"]; fw = g["first_src_write_idx"]; nc = len(i["compacts"])
    cidx = [c["after_tool_idx"] for c in i["compacts"]]
    look = [dict(i=k, arg=t["arg"][:200], after_compacts=t["after_compacts"], before_write=(fw is None or k < fw), chars=t.get("out_chars")) for k, t in enumerate(tl) if R.is_lookup(t)]
    out = dict(task=task, kind=T["kind"], tag=tag, valid=i["valid"], stop=i["stop"], limit_hit=i["limit_hit"], cost=i["cost"], api=i["api_calls"], tok=i["tok"], ctx=i["ctx"], ctx_last=i["ctx_last"],
               compacts=i["compacts"], compact_tool_idx=cidx, first_src_write_idx=fw, n_tools=len(tl), lookups=look,
               lookup_before_write=any(l["before_write"] for l in look), lookup_after_last_compact_before_write=any(l["before_write"] and l["after_compacts"] == nc for l in look),
               write_after_compacts=(tl[fw]["after_compacts"] if fw is not None else None),
               tools=[(t["name"], t["arg"][:140], t["after_compacts"]) for t in tl], pre=pre, grade=g, summaries=i["summaries"], result=i.get("result", "")[:1500])
    key = g.get("reuse") or (("hidden=%s(new=%s,keep=%s)" % (g.get("hidden_pass"), g.get("hidden_new"), g.get("hidden_keep"))) if "hidden_pass" in g else "arch")
    print(f"  PROBE {s.name} {task}: {key} lookup_before_write={out['lookup_before_write']} n_lookup={len(look)} compacts_in_turn={nc} arch_n={g['arch_n']} dep={g['dep_new']} loc={[x[0] for x in g['loc_new']]} tsc={g['tsc']} tests={g['tests']} find_tok={g['find_tok']}", flush=True)
    return out

def go(spec):
    name, scen, envk, variant, dvar, probes = spec.split(":"); probes = [p for p in probes.split("+") if p]
    thr = THR.get(envk, 0); t0 = time.time()
    out = dict(spec=spec, scenario=scen, env=envk, env_vars=ENV.get(envk), thr_assumed=thr, started=time.strftime("%H:%M:%S", time.gmtime()), fill=[], probes=[])
    try:
        s = S.Session(name, variant, ENV[envk])
        def note(i, tag):
            out["fill"].append(dict(tag=tag, ctx_last=i["ctx_last"], ctx_max=i["ctx_max"], compacts=i["compacts"], lookups=[t["arg"][:160] for t in i["tools"] if R.is_lookup(t)], cost=i["cost"], valid=i["valid"], stop=i["stop"], limit_hit=i["limit_hit"]))
            if i["summaries"]: out.setdefault("summaries", []).extend(i["summaries"])
            s.save(**out)
        ctx = 0; real = envk == "real"
        seq = F.plan(real, dvar == "yes") if scen != "F" else []; tops = list(F.TOPS)
        # phases: "BA" = probe 1 at 70-90% of the threshold, then keep filling until auto-compact, then the other probes
        phases = [("F", probes)] if scen == "F" else [(scen, probes)] if len(scen) == 1 else [(scen[0], probes[:1]), (scen[1], probes[1:])]
        for pk, pprobes in phases:
            compacted = False; lo = {"A": None, "F": None, "B": 0.72 * thr, "C": (0.972 if real else 0.93) * thr}[pk]; topgap = 12000 if real else 0.25 * thr
            while pk != "F":
                # A: go on until a compact has happened AND the context left room for the probe (else the probe turn compacts again at once)
                if pk == "A" and compacted and ctx <= 0.72 * thr: break
                if lo and ctx >= lo: break
                if not seq and not tops: break
                gap = (lo - ctx) if lo else 1e9
                if pk == "C" and gap < topgap and tops: tag, pr = tops.pop(0)
                elif pk == "B" and gap < 0.06 * thr and tops: tag, pr = tops.pop(0)
                elif seq: tag, pr = seq.pop(0)
                else: tag, pr = tops.pop(0)
                i = s.ask(tag, pr, budget="6"); note(i, tag)
                if not i["valid"]: out["error"] = f"fill turn {tag} invalid: {i['stop']} limit={i['limit_hit']}"; break
                ctx = i["ctx_last"] or ctx
                if i["compacts"]: compacted = True
                if compacted and pk in ("B", "C"): out.setdefault("notes", []).append(f"compact happened during fill turn {tag}: phase {pk} is in fact an A run"); break
            if "error" in out: break
            for k, task in enumerate(pprobes):
                pr = probe(s, task, f"probe{len(out['probes']) + 1}-{task}")
                pr.update(phase=pk, compacted_before=compacted, ctx_before=ctx, frac_before=round(ctx / thr, 3) if thr else None, lookups_earlier_in_session=sum(len(t["lookups"]) for t in s.turns[:-1]), nth_probe_in_phase=k + 1)
                out["probes"].append(pr); s.save(**out)
                ctx = pr["ctx_last"] or ctx
                if pr["compacts"]: compacted = True
                if not pr["valid"]: out["error"] = "probe invalid"; break
            if "error" in out: break
        if "error" not in out and scen != "F" and variant != "P0":
            i = s.ask("quote", F.QUOTE, budget="6"); out["quote"] = dict(answer=i.get("result", ""), tools=[(t["name"], t["arg"][:100]) for t in i["tools"]], ctx_first=i["ctx"][0] if i["ctx"] else None, compacts=i["compacts"])
        out["total_cost"] = round(sum(t["cost"] for t in s.turns), 4); out["minutes"] = round((time.time() - t0) / 60, 1)
        s.save(**out); s.cleanup()
        print(f"DONE {name} scen={scen} env={envk} cost={out['total_cost']} min={out['minutes']} total={S.spent():.2f} {out.get('error') or out.get('note') or ''}", flush=True)
    except Exception as ex:
        import traceback; traceback.print_exc(); print(f"ERROR {name}: {ex!r}", flush=True)
        try: s.save(**out, exception=repr(ex)); s.cleanup()
        except Exception: pass

if __name__ == "__main__":
    a = sys.argv[1:]; j = 3
    if a and a[0] == "-j": j = int(a[1]); a = a[2:]
    assert j <= 3, "at most 3 parallel claude -p runs"
    with ThreadPoolExecutor(j) as ex: list(ex.map(go, a))

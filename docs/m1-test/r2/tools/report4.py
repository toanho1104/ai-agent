#!/usr/bin/env python3
"""Round 4 tables: what was put in front of the user before code, per round, via question or assumption."""
import json, glob, re, sys
ROOT = "/home/user/bench2/m1test"
def visible(t):
    m = re.search(r"^##\s*Assumptions the user would see[^\n]*\n([\s\S]*?)(?=^##\s|\Z)", t, re.M | re.I)
    return [l.strip() for l in (m.group(1).split("\n") if m else []) if re.match(r"^([-*•]|\d+[.)])\s+\S", l.strip()) and not re.match(r"^([-*•]|\d+[.)])\s+\(?none\b", l.strip(), re.I)]
out = {}
for f in sorted(glob.glob(f"{ROOT}/results/*-v4.json")):
    r = json.load(open(f))
    if r["config"] != "M1" or not r.get("feature"): continue
    row = dict(stops=r["stops"], rounds=r["rounds"], cost=r["cost_usd"], est=r["cost_agent_estimated_part_usd"], given=r["reasked_given"])
    for jk, qs in (("A", r["questions"]), ("B", r["judgeB"]["questions"])):
        per = {}
        viaq, viaa, same, diff = set(), set(), set(), set(); r1 = set(); strict = set()
        for q in qs:
            p = per.setdefault(q["round"], dict(q=0, a=0, extra=0, gray=0, tech=0))
            asm = q.get("kind") == "listed_assumption"
            p["a" if asm else "q"] += 1
            if q["class"] in ("extra", "umbrella", "findable"): p["extra"] += 1
            if q["class"] == "gray": p["gray"] += 1
            if q.get("technical"): p["tech"] += 1
            for c in q["matches"]:
                (viaa if asm else viaq).add(c)
                if q["round"] == 1: r1.add(c)
                if q.get("default_vs_key") == "different": diff.add(c)
                elif q.get("default_vs_key") == "same": same.add(c)
            strict |= set(q["strict_matches"])
        viaa -= viaq
        row[jk] = dict(per=per, r1=sorted(r1), total=sorted(viaq | viaa), strict=sorted(strict), via_q=sorted(viaq), via_a=sorted(viaa),
                       asm_same=sorted(viaa & same - diff), asm_diff=sorted(viaa & diff), q_diff=sorted(viaq & diff))
    blocks = {}
    for e in r["hook_events"]:
        if e.get("block"): blocks[e["block"]] = blocks.get(e["block"], 0) + 1
    row["blocks"] = blocks; row["m1"] = [e.get("m1") for e in r["hook_events"] if e.get("m1")]
    row["specs"] = {k: dict(chars=len(v), visible_left=visible(v), settled=len(re.findall(r"^\d+[.)]\s", (re.search(r"## Settled[^\n]*\n([\s\S]*?)(?=^## |\Z)", v, re.M) or [0, ""])[1], re.M)), status=(re.search(r"status:\s*(.*)", v) or [0, "?"])[1]) for k, v in r["spec_skills"].items()}
    row["sim"] = [(s.get("regenerated"), s.get("check_ok_final")) for s in r["sim"]]
    out[r["run"]] = row
json.dump(out, open(f"{ROOT}/results/_r4.json", "w"), indent=1)
for n, w in out.items():
    print("##", n, w["stops"], "cost", w["cost"], "est", w["est"], "blocks", w["blocks"], "m1", w["m1"], "sim", w["sim"], "reasked", w["given"])
    for jk in "AB":
        x = w[jk]; print(f"  {jk}: per-round {x['per']} r1={len(x['r1'])} total={len(x['total'])} {x['total']} strict={len(x['strict'])} viaQ={x['via_q']} viaA={x['via_a']} asm_same={x['asm_same']} asm_diff={x['asm_diff']} q_diff={x['q_diff']}")
    print("  specs", {k: (v['chars'], 'settled', v['settled'], 'visible_left', len(v['visible_left']), v['status']) for k, v in w["specs"].items()})

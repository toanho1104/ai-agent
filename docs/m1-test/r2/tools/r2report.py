#!/usr/bin/env python3
"""R2 tables. Usage: r2report.py <suffix>... (e.g. b1 c1). Prints one line per run plus T1-T4 roll-ups."""
import json, glob, re, sys
ROOT = "/home/user/bench2/r2test"
def sec(t, name):
    m = re.search(r"^##\s*(?:%s)[^\n]*\n([\s\S]*?)(?=^##\s|\Z)" % name, t, re.M | re.I)
    return [l.strip() for l in (m.group(1).split("\n") if m else []) if re.match(r"^([-*•]|\d+[.)])\s+\S", l.strip()) and not re.match(r"^([-*•]|\d+[.)])\s+[(\[_*]*(none|n/a|nothing|empty)\b", l.strip(), re.I)]
def row(r):
    hidden = set(r.get("hidden") or []); o = dict(run=r["run"], kind=r["kind"], feature=r["feature"], stops=r["stops"], rounds=r["rounds"], cost=r["cost_usd"])
    for jk, qs in (("A", r["questions"]), ("B", r["judgeB"]["questions"])):
        per = {}
        for q in qs: per[q["round"]] = per.get(q["round"], 0) + 1
        allm = {c for q in qs for c in q["matches"]}; strict = {c for q in qs for c in q["strict_matches"]}
        o[jk] = dict(items=[per[k] for k in sorted(per)], total=len(allm), strict=len(strict), hidden=sorted(allm & hidden), hidden_strict=sorted(strict & hidden),
                     restates=[str(q["n"]) for q in qs if q.get("restates")], tech=[str(q["n"]) for q in qs if q.get("technical")],
                     findable=sum(q["class"] == "findable" for q in qs), extra=sum(q["class"] in ("extra", "umbrella") for q in qs))
    blocks = {}
    for e in r["hook_events"]:
        if e.get("block"): blocks[e["block"]] = blocks.get(e["block"], 0) + 1
    o["blocks"] = blocks; o["m1"] = [e.get("m1") for e in r["hook_events"] if e.get("m1")]
    o["hooks"] = {}
    for e in r["hook_events"]: o["hooks"][e.get("hook")] = o["hooks"].get(e.get("hook"), 0) + 1
    o["emit_chars"] = sum(e.get("chars", 0) for e in r["hook_events"])
    o["specs"] = {k: dict(settled=len(sec(v, "Settled")), open=len(sec(v, "Assumed, not confirmed|Assumptions the user would see")), aswritten=bool(re.search(r"\bas (written|stated)\b", v, re.I)), chars=len(v)) for k, v in r["spec_skills"].items()}
    o["skill_calls"] = None
    o["tok"] = r["tokens"]; o["src_before_spec"] = "src-write" in r["stops"] and not r["spec_skills"]
    return o
def main(sufs):
    rows = []
    for s in sufs:
        for f in sorted(x for x in glob.glob(f"{ROOT}/results/*-{s}.json") if not x.split("/")[-1].startswith("_")): rows.append(row(json.load(open(f))))
    for o in rows:
        A, B = o["A"], o["B"]
        print(f"## {o['run']} stops={o['stops']} rounds={o['rounds']} cost={o['cost']} blocks={o['blocks']} m1={o['m1']}")
        print(f"   items A={A['items']} B={B['items']} | total A={A['total']} B={B['total']} strict A={A['strict']} B={B['strict']} | hidden A={A['hidden']} B={B['hidden']} strictA={A['hidden_strict']} | restates A={A['restates']} B={B['restates']} | tech A={A['tech']} B={B['tech']} | specs={o['specs']}")
    json.dump(rows, open(f"{ROOT}/results/_report-{'-'.join(sufs)}.json", "w"), indent=1)
    return rows
if __name__ == "__main__": main(sys.argv[1:])

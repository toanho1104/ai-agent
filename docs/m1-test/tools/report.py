#!/usr/bin/env python3
"""Recomputes costs with the fitted prices, rewrites cost fields in results/*.json, prints the tables (markdown)."""
import json, glob, os
ROOT = "/home/user/bench2/m1test"
P = dict(inp=2.0, cw=4.0, cr=0.1, out=10.0)   # USD/MTok, least-squares fit on the 19 calls that reported total_cost_usd (max error 1.4e-6 USD)
R = {}
for f in sorted(glob.glob(f"{ROOT}/results/*.json")):
    r = json.load(open(f)); ca = 0; est = 0
    for i, t in enumerate(r["tokens"]):
        res = None
        for l in open(f"{ROOT}/logs/{r['run']}/agent-{i+1}.jsonl"):
            if '"type":"result"' in l:
                try: res = json.loads(l)
                except Exception: pass
        c = res["total_cost_usd"] if res else sum(t[k] * P[k] for k in P) / 1e6
        if not res: est += c
        ca += c
    r["cost_agent_usd"] = round(ca, 4); r["cost_agent_estimated_part_usd"] = round(est, 4)
    r["cost_clarify_usd"] = round(sum(t[k] * P[k] for k in P) / 1e6, 4) if False else None
    r["cost_usd"] = round(ca + r["cost_judge_sim_usd"], 4)
    # clarify cost = first agent phase when it ended with questions; else whole run up to the first write
    r["cost_clarify_usd"] = round(sum(r["tokens"][0][k] * P[k] for k in P) / 1e6, 4) if r["rounds"] else r["cost_agent_usd"]
    json.dump(r, open(f, "w"), indent=1, ensure_ascii=False); R[r["run"]] = r
FE = ["login", "comments", "export"]
def hb(r, k):
    a, b = r[k], r["judgeB"][k]
    return str(a) if a == b else f"{a} / {b}"
print("| Lượt | Trúng v1 /10 | Thừa | Vùng xám | Tổng câu | Có mặc định | Vòng | Kết quả | Chi phí (USD) |\n|---|---|---|---|---|---|---|---|---|")
for kind in ("vague", "control"):
    for f in FE:
        for c in ("A", "M1"):
            for n in (1, 2):
                r = R[f"{f}-{kind}-{c}-r{n}"]
                res = "đạt" if r["pass"] else ("lệch chấm" if r["pass_judgeA"] != r["pass_judgeB"] else "trượt")
                print(f"| {r['run']} | {hb(r,'hits_round1') if kind=='vague' else '–'} | {hb(r,'extra')} | {hb(r,'gray')} | {hb(r,'question_count')} | {r['with_default']} | {r['rounds']} | {res} | {r['cost_usd']:.3f} |")
print("\n| Ô | Trúng TB | Thừa TB | Vùng xám TB | Câu TB | Đạt | Chi phí làm rõ TB | Chi phí lượt TB |\n|---|---|---|---|---|---|---|---|")
for f in FE:
    for c in ("A", "M1"):
        rs = [R[f"{f}-vague-{c}-r{n}"] for n in (1, 2)]
        av = lambda k: sum((r[k] + r["judgeB"][k]) / 2 for r in rs) / 2
        print(f"| {f} × {c} | {av('hits_round1'):.1f} | {av('extra'):.1f} | {av('gray'):.1f} | {av('question_count'):.1f} | {sum(r['pass'] for r in rs)}/2 | {sum(r['cost_clarify_usd'] for r in rs)/2:.3f} | {sum(r['cost_usd'] for r in rs)/2:.3f} |")
print()
for c in ("A", "M1"):
    rs = [R[f"{f}-control-{c}-r{n}"] for f in FE for n in (1, 2)]
    print(f"control {c}: {sum(r['pass'] for r in rs)}/6 pass; cost avg {sum(r['cost_usd'] for r in rs)/6:.3f}")
tot = sum(r["cost_usd"] for r in R.values()); est = sum(r["cost_agent_estimated_part_usd"] for r in R.values())
print(f"\ntotal {tot:.2f} USD, of which estimated {est:.2f}; judge+sim {sum(r['cost_judge_sim_usd'] for r in R.values()):.2f}")
miss = {}
for r in R.values():
    if r["kind"] == "vague" and r["config"] == "M1":
        for k, v in r["decisions"].items():
            if k not in [c for q in r["questions"] if q["round"] == 1 for c in q["matches"]] or k not in [c for q in r["judgeB"]["questions"] if q["round"] == 1 for c in q["matches"]]:
                miss.setdefault(k, []).append(r["run"])
print("missed (either judge):", {k: len(v) for k, v in sorted(miss.items(), key=lambda x: -len(x[1]))})

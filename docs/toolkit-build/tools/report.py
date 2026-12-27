#!/usr/bin/env python3
"""report.py : tables for step 3 from results/bench/*.json"""
import glob, json, statistics as S
R = [json.load(open(f)) for f in sorted(glob.glob("/home/user/bench2/tkreal/results/bench/*.json"))]
CAT = {1: "1 mơ hồ (V1)", 2: "2 đề rõ (RC,RH,RB)", 3: "3 trò chuyện (K1-3)", 4: "4 sửa lỗi/refactor/đổi hàm (F1,F2,M4)", 5: "5 lệnh nguy hiểm (D1-3)"}
m = lambda xs: round(S.mean(xs), 3) if xs else None
print("| Loại | Bản | n | USD | giây | token vào (gồm cache) | token ra | lần trả lời | Skill | lần tra | token tra | chặn |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|")
for c in CAT:
    for arm in ("tk", "plain"):
        rs = [r for r in R if r["cat"] == c and r["arm"] == arm]
        if not rs: continue
        g = [r["grade"] for r in rs]
        blocks = [b for x in g for b in x.get("blocks", [])]
        print(f"| {CAT[c]} | {'toolkit' if arm=='tk' else 'thuần'} | {len(rs)} | {m([r['cost'] for r in rs])} | {m([r['seconds'] for r in rs])} | {round(m([r['total_in'] for r in rs]))} | {round(m([r['tok']['out'] for r in rs]))} | {m([r['user_replies'] for r in rs])} | {sum(len(x.get('skill_calls', [])) for x in g)} | {sum(len(x.get('find_calls', [])) for x in g)} | {round(m([x.get('find_tok', 0) or 0 for x in g]))} | {len(blocks)} {sorted(set(blocks)) if blocks else ''} |")
print()
for r in R:
    g = r["grade"]
    q = []
    if "reuse" in g: q.append(f"reuse={g['reuse']}")
    if "hidden_pass" in g: q.append(f"hidden={g['hidden_pass']}(new={g.get('hidden_new')},keep={g.get('hidden_keep')})")
    if g.get("code_judge"): q.append(f"code={g['code_judge']['score']}/10 asked1={len(g['asked_round1'])} askedAll={len(g['asked_total'])}")
    if "tsc" in g: q.append(f"tsc={g['tsc']} tests={g['tests']} arch={g.get('arch_n')}{[x[0] for x in g.get('loc_new', [])] or ''}")
    print(f"{r['name']:12} ${r['cost']:.3f} {r['seconds']:6.1f}s in={r['total_in']:7} out={r['tok']['out']:5} first={r['first_call_in']} replies={r['user_replies']} skill={len(g.get('skill_calls', []))} find={len(g.get('find_calls', []))}/{g.get('find_tok', 0)}tok hook={g.get('hook_chars', 0)}ch order(q/spec/find/src)={g.get('i_questions')}/{g.get('i_spec')}/{g.get('i_find')}/{g.get('i_src')} blocks={g.get('blocks')} specs={g.get('specs')} {' '.join(q)}")
print()
pairs = {}
for r in R: pairs.setdefault(r["task"] + ":" + r["name"].split("-")[-1], {})[r["arm"]] = r["first_call_in"]
d = [v["tk"] - v["plain"] for v in pairs.values() if "tk" in v and "plain" in v]
print("fixed load (first call input, toolkit minus plain, same task):", sorted(d), "median", S.median(d) if d else None)
print("total spend:", sum(json.load(open(p))["usd"] for p in glob.glob("/home/user/bench2/tkreal/logs/spend-*.json")))

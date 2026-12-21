#!/usr/bin/env python3
"""Round-2 tables (markdown fragments) from results/*.json, results/_r1_strict.json and results/_partC.json."""
import json, glob, statistics as S
ROOT = "/home/user/bench2/m1test"
R = {}
for f in glob.glob(f"{ROOT}/results/*.json"):
    if "/_" in f: continue
    r = json.load(open(f)); R[r["run"]] = r
R1S = json.load(open(f"{ROOT}/results/_r1_strict.json")); C = json.load(open(f"{ROOT}/results/_partC.json"))
ab = lambda a, b: str(a) if a == b else f"{a} / {b}"
def v2(r):
    a, b = r["judgeA_sets"], r["judgeB_sets"]
    return dict(n=ab(len(a["r1"]), len(b["r1"])), s=ab(len(a["r1_strict"]), len(b["r1_strict"])), t=ab(len(a["all"]), len(b["all"])),
                ex=ab(r["extra"], r["judgeB"]["extra"]), g=ab(r["gray"], r["judgeB"]["gray"]), q=ab(r["question_count"], r["judgeB"]["question_count"]),
                p="đạt" if r["pass"] else "trượt", ps="đạt" if r["pass_strict"] else "trượt")
print("| Lượt | V | Trúng thường | Trúng chặt | Thừa | Vùng xám | Tổng câu | Thường | Chặt |\n|---|---|---|---|---|---|---|---|---|")
for f in ("login", "comments", "export"):
    for n in (1, 2):
        o = R[f"{f}-vague-M1-r{n}"]; s = R1S[f"{f}-vague-M1-r{n}"]
        sp = all(len(s[k]["strict"]) >= 7 for k in "AB")
        print(f"| {f} r{n} | 1 | {ab(o['hits_round1'], o['judgeB']['hits_round1'])} | {ab(len(s['A']['strict']), len(s['B']['strict']))} | {ab(o['extra'], o['judgeB']['extra'])} | {ab(o['gray'], o['judgeB']['gray'])} | {o['question_count']} | {'đạt' if o['pass'] else 'trượt'} | {'đạt' if sp and o['extra']<=3 else 'trượt'} |")
    for n in (1, 2):
        x = v2(R[f"{f}-vague-M1-r{n}-v2"]); print(f"| {f} r{n} | 2 | {x['n']} | {x['s']} | {x['ex']} | {x['g']} | {x['q']} | {x['p']} | {x['ps']} |")
print()
for f, codes in (("login", "L"), ("comments", "C"), ("export", "E")):
    allc = [f"{codes}{i}" for i in range(1, 11)]
    h1 = {c: sum(c in (set(R[f"{f}-vague-M1-r{n}"]["decisions"]) and [k for k, v in R[f"{f}-vague-M1-r{n}"]["decisions"].items() if v != "missed"]) for n in (1, 2)) for c in allc}
    h2 = {c: sum(c in R[f"{f}-vague-M1-r{n}-v2"]["judgeA_sets"]["r1"] and c in R[f"{f}-vague-M1-r{n}-v2"]["judgeB_sets"]["r1"] for n in (1, 2)) for c in allc}
    print(f, "| v1:", " ".join(f"{c}={h1[c]}" for c in allc), "| v2:", " ".join(f"{c}={h2[c]}" for c in allc))
print("\nDELETE")
for k in ("vague", "control"):
    for c in ("A", "M1"):
        for n in (1, 2):
            r = R[f"delete-{k}-{c}-r{n}-v2"]; x = v2(r); print(f"| delete-{k}-{c}-r{n} | {x['n']} | {x['s']} | {x['t']} | {x['ex']} | {x['g']} | {x['q']} | {r['rounds']} | {x['p']} | {r['cost_usd']:.3f} | {list(r['spec_skills'])} {r['judgeA_sets']['r1']}")
print("\nCONTROL M1 v2")
for f in ("login", "comments", "export", "delete"):
    for n in (1, 2):
        r = R[f"{f}-control-M1-r{n}-v2"]; print(f"| {f} r{n} | {r['question_count']} | {list(r['spec_skills'])} | {C[r['run']]['blocks']} | {r['cost_usd']:.3f} |")
v = [r for n, r in R.items() if "judgeA_sets" in r]
tot = sum(r["cost_usd"] for r in v); est = sum(r["cost_agent_estimated_part_usd"] for r in v); js = sum(r["cost_judge_sim_usd"] for r in v)
print(f"\nround2: runs {len(v)} total {tot:.2f} est {est:.2f} judge+sim {js:.2f}; spend file {json.load(open(ROOT+'/logs/spend-v2.json'))['usd']:.2f}")
sims = [s for r in v for s in r["sim"] if not s.get("mechanical")]
print("sim rounds", len(sims), "regenerated", sum(s["regenerated"] for s in sims), "final not ok", sum(s["check_ok_final"] is not True for s in sims))
print("clarify phase cost (vague M1 v2, real):", [round(sum(r["tokens"][0][k] * p for k, p in dict(inp=2, cw=4, cr=.1, out=10).items()) / 1e6, 3) for n, r in sorted(R.items()) if "-vague-M1-" in n and n.endswith("v2")])
names = {}
for r in v:
    for s in r["spec_skills"]: names.setdefault(r["feature"] or r["run"], []).append(s)
print("spec names", names)
g = lambda f: [sum((r["gray"] + r["judgeB"]["gray"]) / 2 for r in (R[f"{f}-vague-M1-r1{s}"], R[f"{f}-vague-M1-r2{s}"])) / 2 for s in ("", "-v2")]
print("gray avg v1,v2", {f: g(f) for f in ("login", "comments", "export")})
grp = {"mơ hồ (8)": [n for n in C if "-vague-M1-" in n], "đối chứng (8)": [n for n in C if "-control-M1-" in n], "sửa nhỏ B1": ["B1-typo"], "câu hỏi thuần B2": ["B2-question"]}
for gname, ns in grp.items():
    a = lambda fn: round(S.mean(fn(C[n]) for n in ns), 1)
    print(f"| {gname} | " + " | ".join(str(a(lambda m, h=h: m['hooks_run'].get(h, 0))) for h in ("SessionStart", "UserPromptSubmit", "PreToolUse", "Stop")) + f" | {a(lambda m: m['blocks_total'])} | {a(lambda m: m['tok_in_total'])} | {a(lambda m: m['tok_out_total'])} | {S.mean(C[n]['cost_usd'] for n in ns):.3f} |")
ms = {}
for m in C.values():
    for k, x in m["hook_ms_median"].items(): ms.setdefault(k, []).append(x)
print("hook ms in-session median of medians", {k: S.median(x) for k, x in ms.items()})
bl = {}
for m in C.values():
    for k, x in m["blocks"].items(): bl[k] = bl.get(k, 0) + x
print("blocks all 27 M1 runs", bl, "skill calls", sum(m["skill_calls"].get("clarify-requirements", 0) for m in C.values()), "of", len(C))
print("PARTC rows")
for n, m in C.items():
    h = m["hooks_run"]; print(f"| {n} | {h.get('SessionStart',0)} | {h.get('UserPromptSubmit',0)} | {h.get('PreToolUse',0)} | {h.get('Stop',0)} | {', '.join(f'{k}×{x}' for k,x in m['blocks'].items()) or '0'} | {', '.join(f'{k}×{x}' for k,x in m['skill_calls'].items()) or '0'} | {m['tok_in']['hook_text']} | {m['tok_in']['skill_body']} | {m['tok_in']['spec_body']} | {m['tok_in']['description']} | {m['tok_in_total']} | {m['tok_out_total']} | {m['cost_usd']:.3f} |")

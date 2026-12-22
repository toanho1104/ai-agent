#!/usr/bin/env python3
"""Per-run meters by kind x plugin: hook runs (from the stream), blocks, hook text fed in, what the agent wrote. Usage: v5cost.py v0 c1 c2 c3 b8"""
import json, glob, sys, os, collections, statistics as st
ROOT = "/home/user/bench2/m1v5"
agg = collections.defaultdict(list)
for s in sys.argv[1:]:
    for f in sorted(x for x in glob.glob(f"{ROOT}/results/*-{s}.json") if not x.split("/")[-1].startswith("_")):
        r = json.load(open(f)); n = r["run"]; a = n.split("-"); kind = a[0] if a[0] != "full" else "full"
        hooks = collections.Counter()
        for g in glob.glob(f"{ROOT}/logs/{n}/agent-*.jsonl"):
            for l in open(g):
                if '"hook_response"' in l or '"hook_started"' in l:
                    try: e = json.loads(l)
                    except Exception: continue
                    if e.get("subtype") == "hook_response": hooks[e.get("hook_event")] += 1
        ev = r["hook_events"]
        q = f"{ROOT}/logs/{n}/toolkit/questions.md"
        agg[(kind, a[-1])].append(dict(hooks=hooks, blocks=sum(1 for e in ev if e.get("block")), early=sum(1 for e in ev if e.get("emit") == "lint"),
            emit=sum(e.get("chars", 0) for e in ev), qmd=os.path.getsize(q) if os.path.exists(q) else 0, msg=sum(len(m.split("(The developer's list")[0]) for m in r.get("round_messages") or []),
            out=sum(t["out"] for t in r["tokens"]), cw=sum(t["cw"] for t in r["tokens"]), cr=sum(t["cr"] for t in r["tokens"]), cost=r["cost_usd"], agent=r["cost_agent_usd"]))
print("| nhóm-bản | n | hook chạy/lượt (Start/Prompt/Pre/Post/Stop) | chặn/lượt | nhắc sớm/lượt | chữ hook nạp (≈token) | questions.md (≈token) | tin trình (≈token) | token ra | token nạp cache ghi/đọc | USD agent | USD cả chấm |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|")
m = lambda v: st.mean(v) if v else 0
for k in sorted(agg):
    v = agg[k]; H = lambda e: m([x["hooks"].get(e, 0) for x in v])
    print(f"| {k[0]}-{k[1]} | {len(v)} | {H('SessionStart'):.1f}/{H('UserPromptSubmit'):.1f}/{H('PreToolUse'):.1f}/{H('PostToolUse'):.1f}/{H('Stop'):.1f} | {m([x['blocks'] for x in v]):.2f} | {m([x['early'] for x in v]):.2f} | {m([x['emit'] for x in v])/4:.0f} | {m([x['qmd'] for x in v])/4:.0f} | {m([x['msg'] for x in v])/4:.0f} | {m([x['out'] for x in v]):.0f} | {m([x['cw'] for x in v]):.0f}/{m([x['cr'] for x in v]):.0f} | {m([x['agent'] for x in v]):.3f} | {m([x['cost'] for x in v]):.3f} |")

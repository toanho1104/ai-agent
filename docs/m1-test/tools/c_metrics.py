#!/usr/bin/env python3
"""Part C: per-run hook / skill / token metrics for round-2 M1 runs, from stream-json logs and events.jsonl. Prints JSON."""
import json, glob, os, re, sys, statistics as S
from datetime import datetime
ROOT = "/home/user/bench2/m1test"
SK = open(f"{ROOT}/plugin/skills/clarify-requirements/SKILL.md").read()
DESC = re.search(r"^description:\s*(.*)$", SK, re.M).group(1)
MATCH = {"Bash", "Write", "Edit", "MultiEdit", "NotebookEdit", "Skill"}
ts = lambda s: datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()
out = {}
for rf in sorted(glob.glob(f"{ROOT}/results/*.json")):
    r = json.load(open(rf))
    if "judgeA_sets" not in r or r["config"] != "M1": continue
    if len(sys.argv) > 1 and not re.search(sys.argv[1], r["run"]): continue
    if len(sys.argv) <= 1 and r["run"].endswith("-v3"): continue
    n = r["run"]; m = dict(hooks_run={}, hook_ms={}, blocks={}, tool_uses_matching=0, skill_calls={}, spec_reads=0,
                           skill_body_chars=0, spec_body_chars=0, emit_chars={}, sessions=set())
    started = {}
    for f in sorted(glob.glob(f"{ROOT}/logs/{n}/agent-*.jsonl")):
        for l in open(f):
            try: e = json.loads(l)
            except Exception: continue
            if e.get("session_id"): m["sessions"].add(e["session_id"])
            if e.get("type") == "system" and e.get("subtype") == "hook_started":
                m["hooks_run"][e["hook_event"]] = m["hooks_run"].get(e["hook_event"], 0) + 1; started[e["hook_id"]] = ts(e["written_at"])
            elif e.get("type") == "system" and e.get("subtype") == "hook_response" and e["hook_id"] in started:
                m["hook_ms"].setdefault(e["hook_event"], []).append(1000 * (ts(e["written_at"]) - started[e["hook_id"]]))
            elif e.get("type") == "assistant":
                for c in e["message"].get("content", []):
                    if c.get("type") != "tool_use": continue
                    if c["name"] in MATCH: m["tool_uses_matching"] += 1
                    if c["name"] == "Skill":
                        k = str(c["input"].get("skill", "")).split(":")[-1]; m["skill_calls"][k] = m["skill_calls"].get(k, 0) + 1
                    if c["name"] == "Read" and re.search(r"\.claude/skills/spec-", str(c["input"].get("file_path", ""))): m["spec_reads"] += 1
            elif e.get("type") == "user":
                content = e["message"].get("content", [])
                for c in content if isinstance(content, list) else []:
                    if c.get("type") == "text" and c["text"].startswith("Base directory for this skill:"):
                        if "/spec-" in c["text"].split("\n")[0]: m["spec_body_chars"] += len(c["text"])
                        else: m["skill_body_chars"] += len(c["text"])
    for e in r["hook_events"]:
        if e.get("block"): m["blocks"][e["block"]] = m["blocks"].get(e["block"], 0) + 1
        if e.get("emit"): m["emit_chars"][e["emit"]] = m["emit_chars"].get(e["emit"], 0) + e.get("chars", 0)
    m["sessions"] = len(m["sessions"])
    m["hook_ms_median"] = {k: round(S.median(v)) for k, v in m["hook_ms"].items()}; del m["hook_ms"]
    spec_chars = sum(len(v) for v in r["spec_skills"].values())
    qmd = ""
    p = f"{ROOT}/logs/{n}/toolkit/questions.md"
    if os.path.exists(p): qmd = open(p).read()
    msg_chars = sum(len(x) for x in r["round_messages"])
    m["tok_in"] = dict(hook_text=round(sum(m["emit_chars"].values()) / 4), skill_body=round(m["skill_body_chars"] / 4),
                       spec_body=round(m["spec_body_chars"] / 4), description=round(len(DESC) / 4) * m["sessions"])
    m["tok_in_total"] = sum(m["tok_in"].values())
    m["tok_out"] = dict(questions_md=round(len(qmd) / 4), spec=round(spec_chars / 4), question_message=round(msg_chars / 4))
    m["tok_out_total"] = sum(m["tok_out"].values())
    m["blocks_total"] = sum(m["blocks"].values()); m["cost_usd"] = r["cost_usd"]; m["cost_agent_usd"] = r["cost_agent_usd"]
    m["kind"] = r["kind"]; m["stops"] = r["stops"]; m["tokens"] = r["tokens"]
    out[n] = m
json.dump(out, open(f"{ROOT}/results/" + (sys.argv[2] if len(sys.argv) > 2 else "_partC.json"), "w"), indent=1)
print("skill file chars", len(SK), "description chars", len(DESC))
hd = ["SessionStart", "UserPromptSubmit", "PreToolUse", "Stop"]
for n, m in out.items():
    print(f"{n} | {' '.join(str(m['hooks_run'].get(h, 0)) for h in hd)} | match {m['tool_uses_matching']} | blocks {m['blocks']} | skills {m['skill_calls']} rd {m['spec_reads']} | in {m['tok_in']}={m['tok_in_total']} | out {m['tok_out']}={m['tok_out_total']} | ms {m['hook_ms_median']}")

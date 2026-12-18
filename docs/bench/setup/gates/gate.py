#!/usr/bin/env python3
"""Enforcement hooks for the forced re-runs (Dx = graphify, Ex = Next.js skills).

Usage (from .claude/settings.json hooks): gate.py <mode> <event>
  mode:  graphify | skills
  event: pre | post | stop
State and an audit log live in $BENCH_GATE_DIR (outside the repo).
Exit code 2 blocks the tool call / the stop, and stderr is shown to the agent.
"""
import json, os, re, sys, time

mode, event = sys.argv[1], sys.argv[2]
d = os.environ.get("BENCH_GATE_DIR") or sys.exit(0)
os.makedirs(d, exist_ok=True)
sp, logp = os.path.join(d, "state.json"), os.path.join(d, "audit.jsonl")
try:
    st = json.load(open(sp))
except Exception:
    st = {"lookups": 0, "updates": 0, "edits": 0, "edits_since_lookup": 0,
          "edits_since_update": 0, "skills": [], "blocks": 0, "stop_review": False,
          "skill_calls": 0}
inp = json.load(sys.stdin)
tool = inp.get("tool_name", "")
ti = inp.get("tool_input") or {}

def save():
    json.dump(st, open(sp, "w"))

def log(kind, detail=""):
    with open(logp, "a") as f:
        f.write(json.dumps({"t": time.time(), "event": event, "tool": tool, "kind": kind,
                            "detail": str(detail)[:300], "agent": inp.get("agent_id")}) + "\n")

def block(msg):
    st["blocks"] += 1; save(); log("BLOCK", msg)
    sys.stderr.write(msg + "\n"); sys.exit(2)

EDIT_TOOLS = ("Write", "Edit", "MultiEdit")
LOOKUP = re.compile(r"\bgraphify\s+(query|def|callers|callees|chain|importers|tests|outline|path|explain|section)\b")
UPDATE = re.compile(r"\bgraphify\s+update\b")
SKILLS = ("vercel-react-best-practices", "vercel-composition-patterns")
N = 12  # edits allowed between graphify lookups / updates

def is_src(p):
    return "/src/" in (p or "") and re.search(r"\.(tsx?|css)$", p or "")

cmd = ti.get("command", "") if tool == "Bash" else ""
SRC_RE = re.compile(r"(^|[\s'\"=(/])src(/|\b)")
WRITE_RE = re.compile(r"cat\s*>|<<|>\s*['\"]?[\w./-]+\.(tsx?|css)\b|\btee\b|open\([^)]*['\"][wa]|write_text|writeFile|sed\s+-i|\bmv\b|\bcp\b")
def bash_src_writes(c):
    if not (SRC_RE.search(c) and WRITE_RE.search(c)):
        return 0
    return max(1, len(re.findall(r"cat\s*>", c)))
def touches_src(t, i):
    if t in EDIT_TOOLS:
        return 1 if is_src(i.get("file_path")) else 0
    if t == "Bash":
        return bash_src_writes(i.get("command", ""))
    return 0

# both modes: never kill processes by name (an earlier run's pkill hit other arms' servers)
if event == "pre" and tool == "Bash" and re.search(r"\b(pkill|killall)\b", cmd):
    block("Blocked: do not use pkill/killall here (other projects run on this machine). "
          "Stop only the process you started, by its PID.")

if mode == "graphify":
    if event == "post" and tool == "Bash":
        if LOOKUP.search(cmd):
            st["lookups"] += 1; st["edits_since_lookup"] = 0; log("lookup", cmd)
        if UPDATE.search(cmd):
            st["updates"] += 1; st["edits_since_update"] = 0; log("update", cmd)
    if event == "post" and touches_src(tool, ti) and not LOOKUP.search(cmd) and not UPDATE.search(cmd):
        k = touches_src(tool, ti)
        st["edits"] += k; st["edits_since_lookup"] += k; st["edits_since_update"] += k
        log("edit", k)
    elif event == "pre" and touches_src(tool, ti) and not LOOKUP.search(cmd) and not UPDATE.search(cmd):
        if st["lookups"] == 0 or st["edits_since_lookup"] >= N:
            block("graphify gate: before editing more source files, use the code graph to look up "
                  "the code you are about to change or depend on: `graphify outline <file>`, "
                  "`graphify def <Name>`, `graphify callers <Name>`, `graphify importers <file>` or "
                  "`graphify query \"<question>\"`. Then retry the edit.")
        if st["edits_since_update"] >= N:
            block("graphify gate: the graph is stale. Run `graphify update .` (AST only, a few "
                  "seconds), then retry the edit.")
    elif event == "stop":
        if not st["stop_review"]:
            st["stop_review"] = True; save()
            block("Before finishing: run `graphify update .`, then use the graph to check your "
                  "work (e.g. `graphify query \"which SPEC features have no route or component\"`, "
                  "`graphify callers` on the store mutations) and fix anything it reveals. "
                  "Make sure typecheck, lint, test and build still pass.")

elif mode == "skills":
    if event == "post" and tool == "Skill":
        name = (ti.get("skill") or ti.get("command") or ti.get("name") or "").split(":")[-1].strip("/ ")
        if not name.startswith("vercel-"):
            name = "vercel-" + name
        st["skill_calls"] += 1
        if name not in st["skills"]:
            st["skills"].append(name)
        log("skill", name)
    elif event == "pre" and tool in EDIT_TOOLS and is_src(ti.get("file_path")):
        missing = [s for s in SKILLS if s not in st["skills"]]
        if missing:
            block("skills gate: before writing React/Next.js code, invoke the project skills with "
                  "the Skill tool: " + ", ".join(missing) + ". Read the rules they point to that "
                  "apply to what you are about to write, then retry the edit.")
    elif event == "stop":
        if not st["stop_review"]:
            st["stop_review"] = True; save()
            block("Before finishing: invoke the Skill tool again for vercel-react-best-practices "
                  "and vercel-composition-patterns, review the code in src/ against their rules "
                  "(re-renders, effects, derived state, bundle size, composition), fix the "
                  "violations you find, and keep typecheck, lint, test and build passing.")
save()
sys.exit(0)

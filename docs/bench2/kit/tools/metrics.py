#!/usr/bin/env python3
"""Per-phase metrics for bench2 runs. Usage: metrics.py [run-name ...]  -> prints JSON to stdout.
Token/cost: from stream-json transcripts. 'pre_code' = everything before the first write into src/
(clarifying, reading, writing REQUIREMENTS.md); 'code' = from that write on (coding + testing + fixes)."""
import json, os, re, sys, glob, subprocess

B = "/home/user/bench2"
PRICE = {"haiku": (1, 5, 1.25, 0.10), "opus": (5, 25, 6.25, 0.50), "sonnet": (3, 15, 3.75, 0.30)}
WRITE_RE = re.compile(r"(>\s*['\"]?\S*src/|tee\s+\S*src/|sed\s+-i|perl\s+-[a-z]*i|writeFile|write_text|open\([^)]*['\"]w|\bmv\b|\bcp\b|git apply|patch\s)")

def price(model):
    for k, v in PRICE.items():
        if k in (model or ""): return v
    return PRICE["sonnet"]

def msg_cost(model, u):
    pi, po, pw, pr = price(model)
    return (u.get("input_tokens", 0) * pi + u.get("output_tokens", 0) * po + u.get("cache_creation_input_tokens", 0) * pw + u.get("cache_read_input_tokens", 0) * pr) / 1e6

def is_src_write(tu, root):
    n, i = tu.get("name"), tu.get("input") or {}
    if n in ("Write", "Edit", "MultiEdit", "NotebookEdit"):
        p = i.get("file_path") or i.get("notebook_path") or ""
        return os.path.relpath(os.path.abspath(os.path.join(root, p)), root).startswith("src/")
    if n == "Bash":
        c = i.get("command") or ""
        return "src/" in c and bool(WRITE_RE.search(c))
    return False

def phase_tokens(logdir, p, root):
    files = sorted(glob.glob(f"{logdir}/P{p}-run-*.jsonl"), key=lambda f: int(re.search(r"run-(\d+)", f).group(1)))
    seen = set(); acc = {"pre_code": 0.0, "code": 0.0}; started = False
    tot = {"cost_reported": 0.0, "turns": 0, "runs": len(files), "input": 0, "output": 0, "cache_write": 0, "cache_read": 0, "subagent_cost": 0.0, "tool_calls": 0}
    tools = {}
    for f in files:
        last_cost = 0
        for line in open(f, errors="replace"):
            try: e = json.loads(line)
            except Exception: continue
            if e.get("type") == "result":
                last_cost = e.get("total_cost_usd") or 0; tot["turns"] += e.get("num_turns") or 0
            if e.get("type") != "assistant": continue
            m = e.get("message", {}); mid = m.get("id")
            for c in m.get("content", []):
                if c.get("type") == "tool_use":
                    tot["tool_calls"] += 1; tools[c["name"]] = tools.get(c["name"], 0) + 1
                    if not started and is_src_write(c, root): started = True
            if mid in seen: continue
            seen.add(mid); u = m.get("usage") or {}
            cost = msg_cost(m.get("model"), u)
            acc["code" if started else "pre_code"] += cost
            if e.get("parent_tool_use_id"): tot["subagent_cost"] += cost
            tot["input"] += u.get("input_tokens", 0); tot["output"] += u.get("output_tokens", 0)
            tot["cache_write"] += u.get("cache_creation_input_tokens", 0); tot["cache_read"] += u.get("cache_read_input_tokens", 0)
        tot["cost_reported"] += last_cost  # cumulative per claude process -> last result of each file
    # split the reported cost by the share estimated from per-message usage
    est = acc["pre_code"] + acc["code"]
    if est > 0:
        acc = {k: v / est * tot["cost_reported"] for k, v in acc.items()}; tot["subagent_cost"] = tot["subagent_cost"] / est * tot["cost_reported"]
    tot.update({k: round(v, 4) for k, v in acc.items()}); tot["cost_reported"] = round(tot["cost_reported"], 4); tot["subagent_cost"] = round(tot["subagent_cost"], 4)
    tot["tools"] = tools
    return tot

def git(root, *a):
    return subprocess.run(["git", *a], cwd=root, capture_output=True, text=True).stdout

def phase_commits(root):
    out = {}
    for l in git(root, "log", "--format=%H %s").splitlines():
        h, s = l.split(" ", 1)
        m = re.match(r"phase (\d)$", s)
        if m: out[int(m.group(1))] = h
        if s.startswith("bench: setup"): out[0] = h
    return out

def run_metrics(name):
    root, logdir = f"{B}/runs/{name}", f"{B}/runs/{name}-logs"
    commits = phase_commits(root); res = {"run": name, "phases": {}}
    for p in range(1, 7):
        if not os.path.exists(f"{logdir}/P{p}.done"): continue
        ph = phase_tokens(logdir, p, root)
        try:
            h = json.load(open(f"{logdir}/P{p}-hidden.json"))
            ph["hidden"] = {"pass": sum(r["pass"] for r in h), "total": len(h),
                            "this_phase": f"{sum(r['pass'] for r in h if r['phase']==p)}/{sum(1 for r in h if r['phase']==p)}",
                            "regression_fail": [f"P{r['phase']} {r['name']}" for r in h if not r["pass"] and r["phase"] < p],
                            "fail": [f"P{r['phase']} [{r['kind']}] {r['name']}: {r['error']}" for r in h if not r["pass"]]}
        except Exception: ph["hidden"] = None
        checks = sorted(glob.glob(f"{logdir}/P{p}-checks-*.txt"))
        ph["checks_final"] = " ".join(l.split()[1] + ("+" if l.split()[2] == "PASS" else "-") for l in open(checks[-1]) if l.startswith("CHECK")) if checks else None
        ph["fixup_prompts"] = max(0, len(checks) - 1)
        ph["sim_rounds"] = len(glob.glob(f"{logdir}/P{p}-sim-*.json"))
        if p in commits and (p - 1) in commits:
            stat = git(root, "diff", "--numstat", commits[p - 1], commits[p], "--", "src")
            files = [l.split("\t") for l in stat.splitlines() if l]
            ph["diff"] = {"files": len(files), "added": sum(int(a) for a, d, f in files if a != "-"), "deleted": sum(int(d) for a, d, f in files if d != "-"),
                          "paths": [f for a, d, f in files]}
        ev = f"{logdir}/P{p}-toolkit-state/events.jsonl"
        if os.path.exists(ev):
            evs = [json.loads(l) for l in open(ev)]
            ph["toolkit"] = {k: sum(1 for x in evs if x.get("block") == k) for k in sorted({x.get("block") for x in evs if x.get("block")})}
            ph["toolkit"]["jit"] = sum(1 for x in evs if "jit" in x)
        res["phases"][p] = ph
    return res

if __name__ == "__main__":
    names = sys.argv[1:] or sorted(os.path.basename(d) for d in glob.glob(f"{B}/runs/*-r[0-9]") if os.path.isdir(d))
    print(json.dumps([run_metrics(n) for n in names], indent=1))

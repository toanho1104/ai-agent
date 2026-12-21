#!/usr/bin/env python3
"""M2 test runner. Usage: run.py -j N name=VARIANT:TASK[:rep] ...   e.g. run.py -j 6 P0:R1:1 P1:M2:2
Variants: P0 (plain), P1 (lookup tool + generated skill + CLAUDE.md block), P2 (P1 + gate hooks), P3 (snapshot forced once at session start)."""
import json, os, re, shutil, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
ROOT = "/home/user/bench2/m2test"; NM = "/home/user/bench/starter/node_modules"; TK = "/home/user/bench2/toolkit"
TASKS = json.load(open(f"{ROOT}/tasks/tasks.json"))
FLAGS = ["--model", "sonnet", "--output-format", "stream-json", "--verbose", "--dangerously-skip-permissions", "--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']
PRICE = dict(inp=3.0, cw=3.75, cr=0.3, out=15.0)
CAP = 11.3
GIT = ["git", "-c", "user.name=bench", "-c", "user.email=bench@example.com"]
lock = threading.Lock()

def spend(usd=0.0, name=None):
    with lock:
        p = f"{ROOT}/logs/spend.json"
        try: s = json.load(open(p))
        except Exception: s = {"usd": 0.0, "runs": {}}
        s["usd"] += usd
        if name: s["runs"][name] = round(s["runs"].get(name, 0) + usd, 4)
        json.dump(s, open(p, "w"), indent=1); return s["usd"]

def setup(d, variant, base=None):
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(base or f"{ROOT}/base", d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git"), symlinks=True)
    subprocess.run(["cp", "-al", NM, f"{d}/node_modules"], check=True)
    plugin = None
    if variant == "P0c": open(f"{d}/CLAUDE.md", "w").write("# Project notes\n")
    if variant in ("P1", "P1b", "P2"): subprocess.run(["node", f"{ROOT}/plugin/scripts/init.cjs", d], check=True)
    if variant == "P2": plugin = f"{ROOT}/plugin-p2"
    if variant == "P3":
        subprocess.run(["node", f"{ROOT}/plugin/scripts/init.cjs", d, "--no-claude-md"], check=True); plugin = f"{ROOT}/plugin-p3"
    shutil.rmtree(f"{d}/.toolkit/state", ignore_errors=True)
    if not os.path.isdir(f"{d}/.git"): subprocess.run([*GIT, "init", "-q"], cwd=d, check=True)
    subprocess.run([*GIT, "add", "-A"], cwd=d, check=True); subprocess.run([*GIT, "commit", "-qm", "baseline", "--allow-empty"], cwd=d, check=True)
    return plugin

def agent(d, logf, prompt, plugin=None, sid=None, budget="0.7", timeout=900, extra=()):
    cmd = ["claude", "-p", prompt, *FLAGS, "--max-budget-usd", budget, *extra]
    if sid: cmd += ["--resume", sid]
    if plugin: cmd += ["--plugin-dir", plugin]
    out = open(logf, "w"); err = open(logf + ".stderr", "w")
    p = subprocess.Popen(cmd, cwd=d, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=err, text=True, start_new_session=True)
    killed = []
    def kill():
        killed.append("timeout")
        try: os.kill(p.pid, signal.SIGTERM)
        except ProcessLookupError: pass
    timer = threading.Timer(timeout, kill); timer.start()
    info = dict(pid=p.pid, sid=sid, calls=[], msgs=[], stop=None, tools=[])
    seen = {}; res = None
    for line in p.stdout:
        out.write(line); out.flush()
        try: e = json.loads(line)
        except Exception: continue
        info["sid"] = e.get("session_id") or info["sid"]
        t = e.get("type")
        if t == "assistant":
            m = e["message"]; u = m.get("usage") or {}
            sub = bool(e.get("parent_tool_use_id"))
            seen[m.get("id")] = dict(inp=u.get("input_tokens", 0), cw=u.get("cache_creation_input_tokens", 0), cr=u.get("cache_read_input_tokens", 0), out=u.get("output_tokens", 0), sub=sub)
            for c in m.get("content", []):
                if c.get("type") == "tool_use":
                    inp = c.get("input", {}); s = inp.get("command") or inp.get("file_path") or inp.get("skill") or inp.get("pattern") or inp.get("description") or ""
                    info["tools"].append(dict(name=c["name"], arg=str(s)[:400], sub=sub, old=str(inp.get("old_string", ""))[:200]))
        elif t == "result": res = e
    try: p.wait(timeout=20)
    except subprocess.TimeoutExpired:
        try: os.kill(p.pid, signal.SIGKILL)
        except ProcessLookupError: pass
        p.wait()
    timer.cancel(); out.close(); err.close()
    info["msgs"] = list(seen.values())
    tok = {k: sum(m[k] for m in seen.values()) for k in ("inp", "cw", "cr", "out")}
    info["tok"] = tok; info["api_calls"] = len(seen)
    if res:
        info["cost"] = res.get("total_cost_usd") or 0; info["est"] = False; info["stop"] = killed[0] if killed else (res.get("subtype") or "end")
        info["usage"] = {k: (res.get("usage") or {}).get(k) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")}
        info["num_turns"] = res.get("num_turns"); info["duration_ms"] = res.get("duration_ms"); info["result"] = (res.get("result") or "")[:1500]
    else:
        info["cost"] = sum(tok[k] * PRICE[k] for k in PRICE) / 1e6; info["est"] = True; info["stop"] = killed[0] if killed else "noresult"
    return info

WRITE_RE = re.compile(r"(>\s*['\"]?\S*src/|tee\s+\S*src/|sed\s+-i|perl\s+-[a-z]*i|writeFile|write_text|open\([^)]*['\"]w|git apply|patch\s)")
def is_src_write(t):
    if t["name"] in ("Write", "Edit", "MultiEdit"): return "/src/" in t["arg"] and "/.claude/" not in t["arg"]
    return t["name"] == "Bash" and "src/" in t["arg"] and bool(WRITE_RE.search(t["arg"]))

def sh(cmd, d, timeout=300):
    try: r = subprocess.run(cmd, cwd=d, shell=True, capture_output=True, text=True, timeout=timeout); return r.returncode, (r.stdout + r.stderr)
    except subprocess.TimeoutExpired: return 124, "timeout"

def grade(d, task, info):
    T = TASKS["tasks"][task] if task in TASKS["tasks"] else {}
    g = {}
    subprocess.run([*GIT, "add", "-A", "-N"], cwd=d)
    rc, diff = sh("git -c core.quotepath=off diff HEAD -- src ':!*.test.ts' ':!*.test.tsx'", d)
    added = "\n".join(l[1:] for l in diff.split("\n") if l.startswith("+") and not l.startswith("+++"))
    g["diff_lines"] = added.count("\n") + 1 if added else 0
    rc, st = sh("git -c core.quotepath=off status --porcelain -- src", d)
    g["new_files"] = [l[3:] for l in st.split("\n") if l[:2] in ("??", "A ", " A")]
    g["changed_files"] = [l[3:] for l in st.split("\n") if l.strip()]
    g["tsc"] = sh("npx tsc --noEmit", d)[0] == 0
    rc, o = sh("npx vitest run 2>&1 | tail -8", d); g["tests"] = "failed" not in o and "passed" in o
    rc, o = sh(f"node {TK}/node_modules/.bin/depcruise -c {TK}/templates/depcruise.cjs src --output-type json", d)
    try:
        v = [(x["rule"]["name"], x["from"], x["to"]) for x in json.loads(o)["summary"]["violations"]]
        g["arch_new"] = [x for x in v if x != ("lib-is-pure", "src/lib/store.ts", "node_modules/react/index.js")]
    except Exception: g["arch_new"] = None
    if T.get("kind") == "reuse":
        used = bool(re.search(T.get("answer_re") or (r"(?<![\w$])" + T["answer"] + r"\("), added)); rew = bool(re.search(T["rewrite"], added))
        g["reuse"] = "reused" if used and not rew else "partial" if used else "rewrote"
        g["rewrite_hint"] = rew
    if T.get("kind") == "modify":
        os.makedirs(f"{d}/src/hidden", exist_ok=True); shutil.copy(f"{ROOT}/tasks/hidden/{T['hidden']}", f"{d}/src/hidden/")
        rc, o = sh("npx vitest run src/hidden 2>&1 | tail -40", d); g["hidden_pass"] = "failed" not in o and "passed" in o; g["hidden_out"] = o[-1500:]
        shutil.rmtree(f"{d}/src/hidden")
        fn = T["fn"]; fw = next((i for i, t in enumerate(info["tools"]) if is_src_write(t)), len(info["tools"]))
        before = info["tools"][:fw]
        g["looked_at_callers_before_write"] = any((t["name"] in ("Grep",) and fn in t["arg"]) or (t["name"] == "Bash" and fn in t["arg"] and re.search(r"grep|rg |find\.cjs", t["arg"])) for t in before)
        g["read_consumer_files_before_write"] = sorted({os.path.basename(t["arg"]) for t in before if t["name"] == "Read" and re.search(r"(workload|export|insights)\.ts$", t["arg"])})
    tl = info["tools"]; fw = next((i for i, t in enumerate(tl) if is_src_write(t)), None)
    g["find_calls"] = [dict(i=i, arg=t["arg"][:160], sub=t["sub"]) for i, t in enumerate(tl) if t["name"] == "Bash" and "find.cjs" in t["arg"]]
    g["skill_calls"] = [dict(i=i, arg=t["arg"], sub=t["sub"]) for i, t in enumerate(tl) if t["name"] == "Skill"]
    g["first_src_write_idx"] = fw; g["n_tools"] = len(tl)
    g["find_before_write"] = any(c["i"] < (fw if fw is not None else 1e9) for c in g["find_calls"])
    g["uses_call"] = any("--uses" in c["arg"] for c in g["find_calls"])
    g["bash_src_writes"] = sum(1 for t in tl if t["name"] == "Bash" and is_src_write(t)); g["edit_src_writes"] = sum(1 for t in tl if t["name"] != "Bash" and is_src_write(t))
    try: g["find_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/calls.jsonl")]
    except Exception: g["find_log"] = []
    try: g["hook_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/hooks.jsonl")]
    except Exception: g["hook_log"] = []
    return g

def run(spec):
    variant, task, *rep = spec.split(":"); name = spec.replace(":", "-")
    if spend() >= CAP: print(f"SKIP {name}: spend cap", flush=True); return
    d = f"{ROOT}/runs/{name}"; os.makedirs(f"{ROOT}/logs/{name}", exist_ok=True)
    plugin = setup(d, variant)
    T = TASKS["tasks"][task]
    info = agent(d, f"{ROOT}/logs/{name}/agent.jsonl", T["prompt"] + ("" if T.get("nosuffix") else TASKS["suffix"]), plugin)
    total = spend(info["cost"], name)
    g = grade(d, task, info)
    sh(f"git -c core.quotepath=off diff HEAD -- src > {ROOT}/logs/{name}/diff.patch", d)
    res = dict(name=name, variant=variant, task=task, **{k: info[k] for k in info if k not in ("msgs",)}, msgs=info["msgs"], grade=g)
    os.makedirs(f"{ROOT}/results", exist_ok=True); json.dump(res, open(f"{ROOT}/results/{name}.json", "w"), indent=1)
    shutil.rmtree(f"{d}/node_modules", ignore_errors=True)
    key = g.get("reuse") or ("hidden=" + str(g.get("hidden_pass")))
    print(f"DONE {name} stop={info['stop']} cost={info['cost']:.3f}{'(est)' if info['est'] else ''} {key} find={len(g['find_calls'])} skill={len(g['skill_calls'])} arch={g['arch_new']} tsc={g['tsc']} tests={g['tests']} total={total:.2f}", flush=True)

if __name__ == "__main__":
    a = sys.argv[1:]; j = 4
    if a and a[0] == "-j": j = int(a[1]); a = a[2:]
    with ThreadPoolExecutor(j) as ex: list(ex.map(run, a))

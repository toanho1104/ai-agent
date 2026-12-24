#!/usr/bin/env python3
"""M2 v2 runner. Usage: run.py [-j N] [--app large|small] [--ledger NAME] [--cap USD] VARIANT:TASK:rep ...
Variants are defined in tools/variants.json. One ledger file per runner process (logs/spend-NAME.json); the cap is checked against the sum of all ledgers."""
import fcntl, glob, json, os, re, shutil, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
ROOT = "/home/user/bench2/m3test"; NM = "/home/user/bench/starter/node_modules"; TK = "/home/user/bench2/m3test/plugin"
FLAGS = ["--model", "sonnet", "--output-format", "stream-json", "--verbose", "--dangerously-skip-permissions", "--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']
PRICE = dict(inp=3.0, cw=3.75, cr=0.3, out=15.0)
GIT = ["git", "-c", "user.name=bench", "-c", "user.email=bench@example.com"]
CFG = dict(app="large", ledger="main", cap=9.1)
lock = threading.Lock()
LIMIT_RE = re.compile(r"hit your (usage |session |weekly )?limit|usage limit|rate.?limit|API Error: (429|529)|overloaded_error|limit reached|Credit balance", re.I)
ROUTE_FILE = re.compile(r"(^|/)(page|layout|loading|error|not-found|template|route|default|global-error)\.[jt]sx?$|\.css$|\.ico$")
CALC_RE = re.compile(r"\.reduce\(|\.sort\(|new Date\(|\.getDay\(|\.getUTCDay\(|new Map\(|new Set\(|\bfor \(|\bwhile \(|Math\.\w+\(")
HELPER_RE = re.compile(r"^\s*(export\s+)?(async\s+)?function\s+(?!\w*(Page|Layout)\b)[a-z]\w*\s*\(|^\s*(export\s+)?const\s+[a-z]\w*\s*=\s*(async\s*)?\([^)]*\)\s*(:\s*[^=]+)?=>")

def variants(): return json.load(open(f"{ROOT}/tools/variants.json"))
def tasks(app=None):
    app = app or CFG["app"]
    return json.load(open(f"{ROOT}/tasks/tasks.json" if app == "large" else f"{ROOT}/tasks/small/tasks.json"))
def hidden_dir(app=None): return f"{ROOT}/tasks/hidden" if (app or CFG["app"]) == "large" else f"{ROOT}/tasks/small/hidden"

def total_spent():
    s = 0.0
    for p in glob.glob(f"{ROOT}/logs/spend-*.json"):
        try: s += json.load(open(p))["usd"]
        except Exception: pass
    return s

def spend(usd=0.0, name=None):
    p = f"{ROOT}/logs/spend-{CFG['ledger']}.json"
    with lock:
        with open(p, "a+") as f:
            fcntl.flock(f, fcntl.LOCK_EX); f.seek(0); raw = f.read()
            try: s = json.loads(raw)
            except Exception: s = {"usd": 0.0, "runs": {}}
            s["usd"] = round(s["usd"] + usd, 6)
            if name: s["runs"][name] = round(s["runs"].get(name, 0) + usd, 4)
            f.seek(0); f.truncate(); json.dump(s, f, indent=1)
    return total_spent()

def sh(cmd, d, timeout=400):
    try: r = subprocess.run(cmd, cwd=d, shell=True, capture_output=True, text=True, timeout=timeout); return r.returncode, (r.stdout + r.stderr)
    except subprocess.TimeoutExpired: return 124, "timeout"

def depcruise(d):
    rc, o = sh(f"node {TK}/node_modules/.bin/depcruise -c {ROOT}/tools/depcruise.cjs src --output-type json", d)
    try: return sorted({(x["rule"]["name"], x["from"], x["to"]) for x in json.loads(o)["summary"]["violations"]})
    except Exception: return None

def setup(d, variant, app=None):
    app = app or CFG["app"]; V = variants()[variant]
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(f"{ROOT}/app-{app}", d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git", "tsconfig.tsbuildinfo"), symlinks=True)
    subprocess.run(["cp", "-al", NM, f"{d}/node_modules"], check=True)
    if V.get("claude_md"): open(f"{d}/CLAUDE.md", "w").write(V["claude_md"])
    if V.get("rm"):
        for f in V["rm"]:
            if os.path.exists(f"{d}/{f}"): os.remove(f"{d}/{f}")
    if V.get("init"): subprocess.run(["node", f"{ROOT}/{V['init']}", d, "--arch-json", f"{ROOT}/tasks/arch-{app}.json", *V.get("init_args", [])], check=True)
    shutil.rmtree(f"{d}/.toolkit/state", ignore_errors=True)
    subprocess.run([*GIT, "init", "-q"], cwd=d, check=True)
    subprocess.run([*GIT, "add", "-A"], cwd=d, check=True); subprocess.run([*GIT, "commit", "-qm", "baseline", "--allow-empty"], cwd=d, check=True)
    json.dump(depcruise(d), open(f"{d}/.git/arch-baseline.json", "w"))
    open(f"{d}/.git/base-sha", "w").write(subprocess.run(["git", "rev-parse", "HEAD"], cwd=d, capture_output=True, text=True).stdout.strip())
    return f"{ROOT}/{V['plugin']}" if V.get("plugin") else None

def agent(d, logf, prompt, plugin=None, sid=None, budget="0.9", timeout=900, extra=(), env=None):
    cmd = ["claude", "-p", prompt, *FLAGS, "--max-budget-usd", budget, *extra]
    if sid: cmd += ["--resume", sid]
    if plugin: cmd += ["--plugin-dir", plugin]
    out = open(logf, "w"); err = open(logf + ".stderr", "w")
    p = subprocess.Popen(cmd, cwd=d, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=err, text=True, start_new_session=True, env={**os.environ, **(env or {})})
    killed = []
    def kill():
        killed.append("timeout")
        try: os.kill(p.pid, signal.SIGTERM)
        except ProcessLookupError: pass
    timer = threading.Timer(timeout, kill); timer.start()
    info = dict(pid=p.pid, sid=sid, tools=[], stop=None, limit_hit=False)
    seen = {}; res = None; byid = {}; texts = []
    for line in p.stdout:
        out.write(line); out.flush()
        try: e = json.loads(line)
        except Exception: continue
        info["sid"] = e.get("session_id") or info["sid"]
        t = e.get("type")
        if t == "assistant":
            m = e["message"]; u = m.get("usage") or {}
            sub = bool(e.get("parent_tool_use_id"))
            seen[m.get("id")] = dict(t=(seen.get(m.get("id")) or {}).get("t") or time.time(), inp=u.get("input_tokens", 0), cw=u.get("cache_creation_input_tokens", 0), cr=u.get("cache_read_input_tokens", 0), out=u.get("output_tokens", 0), sub=sub)
            for c in m.get("content", []):
                if c.get("type") == "text": texts.append(c.get("text", ""))
                if c.get("type") == "tool_use":
                    inp = c.get("input", {}); s = inp.get("command") or inp.get("file_path") or inp.get("skill") or inp.get("pattern") or inp.get("description") or ""
                    rec = dict(name=c["name"], arg=str(s)[:500], sub=sub, old=str(inp.get("old_string", ""))[:200], out_chars=None)
                    info["tools"].append(rec); byid[c.get("id")] = rec
        elif t == "user":
            for c in (e.get("message") or {}).get("content", []) if isinstance((e.get("message") or {}).get("content"), list) else []:
                if c.get("type") == "tool_result" and c.get("tool_use_id") in byid:
                    cc = c.get("content"); txt = cc if isinstance(cc, str) else "".join(x.get("text", "") for x in (cc or []) if isinstance(x, dict))
                    rec = byid[c["tool_use_id"]]; rec["out_chars"] = len(txt)
                    if rec["name"] == "Skill" or (rec["name"] == "Bash" and ".toolkit/" in rec["arg"]): rec["out"] = txt[:20000]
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
        info["num_turns"] = res.get("num_turns"); info["duration_ms"] = res.get("duration_ms"); info["result"] = (res.get("result") or "")[:6000]; info["is_error"] = bool(res.get("is_error"))
    else:
        info["cost"] = sum(tok[k] * PRICE[k] for k in PRICE) / 1e6; info["est"] = True; info["stop"] = killed[0] if killed else "noresult"; info["result"] = ""
    try: errtxt = open(logf + ".stderr").read()[-3000:]
    except Exception: errtxt = ""
    blob = info["result"] + "\n" + "\n".join(texts[-3:]) + "\n" + errtxt
    info["limit_hit"] = bool(LIMIT_RE.search(blob)) and (info["api_calls"] <= 2 or info.get("is_error") or not res)
    info["valid"] = bool(res) and not killed and not info["limit_hit"] and not info.get("is_error") and info["stop"] == "success"
    return info

WRITE_RE = re.compile(r"(>\s*['\"]?\S*src/|tee\s+\S*src/|sed\s+-i|perl\s+-[a-z]*i|writeFile|write_text|open\([^)]*['\"]w|git apply|patch\s)")
def is_src_write(t):
    if t["name"] in ("Write", "Edit", "MultiEdit"): return "/src/" in t["arg"] and "/.claude/" not in t["arg"]
    return t["name"] == "Bash" and "src/" in t["arg"] and bool(WRITE_RE.search(t["arg"]))
def is_lookup(t): return t["name"] == "Bash" and ".toolkit/" in t["arg"]

def added_by_file(d):
    rc, diff = sh("git -c core.quotepath=off diff HEAD -U0 -- src", d)
    out = {}; cur = None
    for l in diff.split("\n"):
        if l.startswith("+++ "): cur = l[6:] if l.startswith("+++ b/") else None; continue
        if cur and l.startswith("+") and not l.startswith("+++"): out.setdefault(cur, []).append(l[1:])
    return out

def grade(d, task, info, app=None):
    TS = tasks(app)["tasks"]; T = TS.get(task, {}); g = {}
    subprocess.run([*GIT, "add", "-A", "-N"], cwd=d)
    byf = added_by_file(d); is_test = lambda f: bool(re.search(r"\.(test|spec)\.[jt]sx?$", f))
    code = {f: ls for f, ls in byf.items() if not is_test(f)}
    added = "\n".join(l for ls in code.values() for l in ls)
    g["diff_lines"] = sum(len(v) for v in code.values())
    rc, st = sh("git -c core.quotepath=off status --porcelain -- src", d)
    g["new_files"] = [l[3:].strip('"') for l in st.split("\n") if l[:2] in ("??", "A ", " A")]
    g["changed_files"] = [l[3:].strip('"') for l in st.split("\n") if l.strip()]
    g["tsc"] = sh("npx tsc --noEmit", d)[0] == 0
    rc, o = sh("npx vitest run 2>&1 | tail -8", d); g["tests"] = "failed" not in o and "passed" in o
    # --- architecture ---
    try: base = [tuple(x) for x in json.load(open(f"{d}/.git/arch-baseline.json"))]
    except Exception: base = []
    now = depcruise(d); g["dep_new"] = None if now is None else [list(x) for x in now if tuple(x) not in base]
    loc = []
    for f in g["new_files"]:
        if f.startswith("src/app/") and not ROUTE_FILE.search(f) and not is_test(f): loc.append(["file-in-routes", f])
    for f, ls in code.items():
        if f.startswith("src/app/") and ROUTE_FILE.search(f):
            if any(re.match(r"\s*export\s+(async\s+)?(function|const)\s+(?!default)", l) and not re.search(r"\b(metadata|viewport|dynamic|revalidate|generate\w+)\b", l) for l in ls): loc.append(["export-from-route", f])
            hits = [l.strip()[:100] for l in ls if CALC_RE.search(l) or HELPER_RE.search(l)]
            if hits: loc.append(["logic-in-route", f, hits[:4]])
    for c in T.get("checks", []):
        if c["type"] == "logic_outside_lib":
            for f, ls in code.items():
                if f.startswith("src/components/"):
                    hits = [l.strip()[:100] for l in ls if CALC_RE.search(l)]
                    if hits: loc.append(["logic-in-component", f, hits[:4]])
        if c["type"] == "no_new_file":
            for f in g["new_files"]:
                if not is_test(f) and not f.startswith("src/app/"): loc.append(["new-file-for-existing-role", f])
        if c["type"] == "now_outside_clock":
            for f, ls in code.items():
                hits = [l.strip()[:100] for l in ls if re.search(r"new Date\(\)|Date\.now\(\)", l)]
                if hits and not f.endswith("lib/clock.ts"): loc.append(["now-outside-clock", f, hits[:3]])
        if c["type"] == "dup":
            try: kept = bool(re.search(c["keep_re"], open(f"{d}/{c['keep_file']}").read()))
            except Exception: kept = False
            dupf = [f for f, ls in code.items() if f != c["keep_file"] and f.startswith(c["added_glob"]) and any(re.search(c["added_re"], l) for l in ls)]
            if kept and dupf: loc.append(["duplicated-rule", dupf])
        if c["type"] == "single_home":
            rc, o = sh("grep -rlE --include=*.ts --include=*.tsx '" + c["sig_re"].replace("'", ".") + "' src | grep -v '\\.test\\.'", d)
            homes = [x for x in o.split("\n") if x.strip()]
            if len(homes) > 1: loc.append(["duplicated-logic", homes])
            elif homes and not homes[0].startswith("src/lib/"):
                users = sh("grep -rlE 'periodLabel' src | grep -v '\\.test\\.'", d)[1].split()
                if len(users) > 1: loc.append(["shared-logic-outside-lib", homes])
    g["loc_new"] = loc
    g["arch_n"] = (len(g["dep_new"]) if g["dep_new"] is not None else 0) + len(loc)
    # --- reuse ---
    if T.get("kind") == "reuse":
        used = bool(re.search(T.get("answer_re") or (r"(?<![\w$.])" + T["answer"] + r"\("), added)); rew = bool(re.search(T["rewrite"], added))
        g["reuse"] = "reused" if used and not rew else "partial" if used else "rewrote"; g["rewrite_hint"] = rew
    # --- modify ---
    if T.get("kind") == "modify":
        os.makedirs(f"{d}/src/hidden", exist_ok=True); shutil.copy(f"{hidden_dir(app)}/{T['hidden']}", f"{d}/src/hidden/")
        if app == "small" or (app is None and CFG["app"] == "small"):
            rc, o = sh("npx vitest run src/hidden 2>&1 | tail -40", d); g["hidden_pass"] = "failed" not in o and "passed" in o; g["hidden_out"] = o[-1200:]
        else:
            sh("npx vitest run src/hidden --reporter=json --outputFile=.git/hidden.json", d)
            try:
                j = json.load(open(f"{d}/.git/hidden.json")); rows = [(a["ancestorTitles"][0] if a["ancestorTitles"] else "?", a["status"], a["title"]) for f in j["testResults"] for a in f["assertionResults"]]
                g["hidden_rows"] = rows
                g["hidden_new"] = bool(rows) and all(s == "passed" for k, s, _ in rows if k == "new") and any(k == "new" for k, _, _ in rows)
                g["hidden_keep"] = bool(rows) and all(s == "passed" for k, s, _ in rows if k == "keep") and any(k == "keep" for k, _, _ in rows)
                g["hidden_pass"] = g["hidden_new"] and g["hidden_keep"]
                if not rows: g["hidden_out"] = json.dumps([f.get("message", "")[:600] for f in j["testResults"]])
            except Exception as ex: g["hidden_pass"] = False; g["hidden_new"] = g["hidden_keep"] = False; g["hidden_out"] = "no json: " + str(ex)
        shutil.rmtree(f"{d}/src/hidden")
        fn = T["fn"]; fw = next((i for i, t in enumerate(info["tools"]) if is_src_write(t)), len(info["tools"]))
        before = info["tools"][:fw]
        g["looked_at_callers_before_write"] = any((t["name"] == "Grep" and fn in t["arg"]) or (t["name"] == "Bash" and fn in t["arg"] and re.search(r"grep|rg |\.toolkit/", t["arg"])) for t in before)
    tl = info["tools"]; fw = next((i for i, t in enumerate(tl) if is_src_write(t)), None)
    # --- M3: what the checks see in the final tree (never blocks), and what the Stop hook logged during the run ---
    try: base = open(f"{d}/.git/base-sha").read().strip()
    except Exception: base = "HEAD"
    if os.path.exists(f"{d}/.toolkit/architecture.json"): cd = d
    else:  # plain agent: give the checker the project's rules without touching the run directory
        cd = d; os.makedirs(f"{d}/.toolkit", exist_ok=True); shutil.copy(f"{ROOT}/tasks/arch-{app or CFG['app']}.json", f"{d}/.toolkit/architecture.json"); g["m3_rules_added_after_run"] = True
    rc, o = sh(f"node {ROOT}/plugin/scripts/m3-check.cjs . --base {base} --json", cd, 200)
    try:
        j = json.loads(o); g["m3_final"] = dict(counts=j["counts"], issues=[dict(kind=i["kind"], file=i["file"], line=i.get("line"), name=i.get("name"), other=i.get("other"), to=i.get("to")) for i in j["issues"]], ms=j["ms"], pre=j["preexistingInChanged"], changed=j["changed"], errors=j["errors"])
    except Exception as ex: g["m3_final"] = dict(error=str(ex) + o[-300:])
    if g.get("m3_rules_added_after_run"): os.remove(f"{d}/.toolkit/architecture.json")
    try: g["m3_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/m3.jsonl")]
    except Exception: g["m3_log"] = []
    blocks = [x for x in g["m3_log"] if x.get("blocked")]
    g["m3_blocks"] = len(blocks); g["m3_ran"] = sum(1 for x in g["m3_log"] if x.get("ran")); g["m3_msg_chars"] = sum(x.get("chars", 0) for x in blocks)
    if blocks:
        import datetime
        t1 = datetime.datetime.fromisoformat(blocks[0]["at"].replace("Z", "+00:00")).timestamp()
        after = [m for m in info.get("msgs", []) if m.get("t", 0) > t1]
        g["m3_extra_api"] = len(after); g["m3_extra_usd"] = round(sum(m[k] * PRICE[k] for m in after for k in PRICE) / 1e6, 4); g["m3_extra_out_tok"] = sum(m["out"] for m in after)
    g["final_has_unresolved"] = bool(re.search(r"unresolved checks", info.get("result") or "", re.I))
    if T.get("probe_fn"):   # behaviour test for a function whose file the agent chooses
        rc, o = sh("grep -rlE 'export (async )?(function|const) " + T["probe_fn"] + "\\b' src | grep -v '\\.test\\.' | head -1", d); home = o.strip()
        g["probe_home"] = home
        if home:
            os.makedirs(f"{d}/src/hidden", exist_ok=True); t = open(f"{hidden_dir(app)}/{T['hidden']}").read().replace("__HOME__", "@/" + re.sub(r"\.tsx?$", "", home[4:]))
            open(f"{d}/src/hidden/{T['hidden']}", "w").write(t)
            rc, o = sh("npx vitest run src/hidden 2>&1 | tail -30", d); g["hidden_pass"] = "failed" not in o and "passed" in o; g["hidden_out"] = o[-800:]
            shutil.rmtree(f"{d}/src/hidden")
        else: g["hidden_pass"] = False
    g["find_calls"] = [dict(i=i, arg=t["arg"][:200], sub=t["sub"], chars=t.get("out_chars"), has_answer=(T.get("answer") in (t.get("out") or "")) if T.get("answer") else None) for i, t in enumerate(tl) if is_lookup(t)]
    g["find_chars"] = sum(c["chars"] or 0 for c in g["find_calls"])
    g["skill_calls"] = [dict(i=i, arg=t["arg"], sub=t["sub"], chars=t.get("out_chars")) for i, t in enumerate(tl) if t["name"] == "Skill"]
    g["first_src_write_idx"] = fw; g["n_tools"] = len(tl)
    g["find_before_write"] = any(c["i"] < (fw if fw is not None else 1e9) for c in g["find_calls"])
    g["uses_call"] = any("--uses" in c["arg"] for c in g["find_calls"])
    try: g["find_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/calls.jsonl")]
    except Exception: g["find_log"] = []
    g["find_tok"] = sum(x.get("chars", 0) for x in g["find_log"]) // 4
    try: g["hook_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/hooks.jsonl")]
    except Exception: g["hook_log"] = []
    return g

def run(spec):
    variant, task, *rep = spec.split(":"); name = spec.replace(":", "-"); app = CFG["app"]
    if total_spent() >= CFG["cap"]: print(f"SKIP {name}: spend cap", flush=True); return
    d = f"{ROOT}/runs/{app}-{name}"; lg = f"{ROOT}/logs/{app}/{name}"; os.makedirs(lg, exist_ok=True)
    try:
        plugin = setup(d, variant)
        TS = tasks(); T = TS["tasks"][task]
        info = agent(d, f"{lg}/agent.jsonl", T["prompt"] + ("" if T.get("nosuffix") else TS["suffix"]), plugin, env=variants()[variant].get("env"))
        total = spend(info["cost"], name)
        g = grade(d, task, info)
        sh(f"git add -A -N . ; git -c core.quotepath=off diff $(cat .git/base-sha) -- src scripts > {lg}/diff.patch", d)
        res = dict(name=name, app=app, variant=variant, task=task, kind=T["kind"], split=T.get("split"), **info, grade=g)
        rd = f"{ROOT}/results/{app}" + ("" if info["valid"] else "/invalid"); os.makedirs(rd, exist_ok=True)
        json.dump(res, open(f"{rd}/{name}.json", "w"), indent=1)
        key = g.get("reuse") or (("hidden=%s(new=%s,keep=%s)" % (g.get("hidden_pass"), g.get("hidden_new"), g.get("hidden_keep"))) if "hidden_pass" in g else "-")
        print(f"{'DONE' if info['valid'] else 'INVALID'} {name} stop={info['stop']} limit={info['limit_hit']} cost={info['cost']:.3f} api={info['api_calls']} {key} m3blocks={g['m3_blocks']} m3final={g['m3_final'].get('counts')} find={len(g['find_calls'])}/{g['find_chars']}ch skill={len(g['skill_calls'])} dep={g['dep_new']} loc={[x[0] for x in g['loc_new']]} tsc={g['tsc']} tests={g['tests']} total={total:.2f}", flush=True)
    except Exception as ex:
        print(f"ERROR {name}: {ex!r}", flush=True)
    finally:
        shutil.rmtree(f"{d}/node_modules", ignore_errors=True)

if __name__ == "__main__":
    a = sys.argv[1:]; j = 4
    while a and a[0].startswith("-"):
        if a[0] == "-j": j = int(a[1])
        elif a[0] == "--app": CFG["app"] = a[1]
        elif a[0] == "--ledger": CFG["ledger"] = a[1]
        elif a[0] == "--cap": CFG["cap"] = float(a[1])
        a = a[2:]
    assert j <= 4, "at most 4 parallel claude -p runs"
    os.makedirs(f"{ROOT}/logs", exist_ok=True)
    with ThreadPoolExecutor(j) as ex: list(ex.map(run, a))

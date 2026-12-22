#!/usr/bin/env python3
"""Session library for the M2 compact test. A "session" is one work dir + one Claude Code session id, driven by several `claude -p` turns (--resume).
Every turn records: context tokens per API call, compact boundaries (trigger, pre/post tokens), tool calls, cost delta, and is added to logs/spend.json."""
import fcntl, json, os, re, signal, subprocess, sys, threading, time
sys.path.insert(0, os.path.dirname(__file__))
import run as R
ROOT = "/home/user/bench2/m2compact"; R.ROOT = ROOT
CAP = 15.0; HARD_STOP = 14.2   # do not start a new turn above HARD_STOP
FLAGS = ["--model", "sonnet", "--output-format", "stream-json", "--verbose", "--dangerously-skip-permissions", "--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']
LEDGER = f"{ROOT}/logs/spend.json"
_lock = threading.Lock()

def spent():
    try: return json.load(open(LEDGER))["usd"]
    except Exception: return 0.0

def spend(usd, name, tag):
    with _lock:
        with open(LEDGER, "a+") as f:
            fcntl.flock(f, fcntl.LOCK_EX); f.seek(0); raw = f.read()
            try: s = json.loads(raw)
            except Exception: s = {"usd": 0.0, "turns": []}
            s["usd"] = round(s["usd"] + usd, 6); s["turns"].append(dict(t=time.strftime("%H:%M:%S", time.gmtime()), run=name, tag=tag, usd=round(usd, 5)))
            f.seek(0); f.truncate(); json.dump(s, f, indent=1)
            return s["usd"]

def make_env(mode):
    """mode: 'default' = no threshold override at all (PCT override inherited from this cloud machine is removed);
    'inherit' = the machine's env as is; ('low', window, pct) = lowered threshold; extra dict entries are applied last."""
    e = dict(os.environ)
    for k in ("CLAUDE_AUTOCOMPACT_PCT_OVERRIDE", "CLAUDE_CODE_AUTO_COMPACT_WINDOW"):
        if mode != "inherit": e.pop(k, None)
    if isinstance(mode, dict):
        for k, v in mode.items():
            if v is None: e.pop(k, None)
            else: e[k] = str(v)
    return e

def turn(d, logf, prompt, sid=None, env=None, budget="3", timeout=1500, extra=(), prev_cum=0.0):
    cmd = ["claude", "-p", prompt, *FLAGS, "--max-budget-usd", str(budget), "--debug-file", logf + ".debug", *extra]
    if sid: cmd += ["--resume", sid]
    out = open(logf, "w"); err = open(logf + ".stderr", "w")
    p = subprocess.Popen(cmd, cwd=d, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=err, text=True, start_new_session=True, env=env)
    killed = []
    def kill():
        killed.append("timeout")
        try: os.kill(p.pid, signal.SIGTERM)
        except ProcessLookupError: pass
    timer = threading.Timer(timeout, kill); timer.start()
    info = dict(pid=p.pid, sid=sid, tools=[], stop=None, limit_hit=False, compacts=[], summaries=[], events=[])
    seen = {}; order = []; res = None; byid = {}; texts = []; ctx_model = None
    for line in p.stdout:
        out.write(line); out.flush()
        try: e = json.loads(line)
        except Exception: continue
        info["sid"] = e.get("session_id") or info["sid"]
        t = e.get("type")
        if t == "system":
            st = e.get("subtype")
            if st == "init": info["model"] = e.get("model")
            if st == "compact_boundary":
                cm = e.get("compact_metadata") or {}
                info["compacts"].append(dict(trigger=cm.get("trigger"), pre=cm.get("pre_tokens"), post=cm.get("post_tokens"), dur=cm.get("duration_ms"), after_tool_idx=len(info["tools"]), after_api=len(seen)))
                info["events"].append(("compact", len(info["tools"])))
            if st == "status" and (e.get("status") == "compacting" or e.get("compact_result")): info["events"].append(("status", e.get("status"), e.get("compact_result")))
        elif t == "assistant":
            m = e["message"]; u = m.get("usage") or {}
            sub = bool(e.get("parent_tool_use_id"))
            if m.get("id") not in seen: order.append(m.get("id"))
            seen[m.get("id")] = dict(inp=u.get("input_tokens", 0), cw=u.get("cache_creation_input_tokens", 0), cr=u.get("cache_read_input_tokens", 0), out=u.get("output_tokens", 0), sub=sub, n_tools_before=len(info["tools"]))
            for c in m.get("content", []):
                if c.get("type") == "text": texts.append(c.get("text", ""))
                if c.get("type") == "tool_use":
                    inp = c.get("input", {}); s = inp.get("command") or inp.get("file_path") or inp.get("skill") or inp.get("pattern") or inp.get("description") or ""
                    rec = dict(name=c["name"], arg=str(s)[:600], sub=sub, old=str(inp.get("old_string", ""))[:200], out_chars=None, after_compacts=len(info["compacts"]))
                    info["tools"].append(rec); byid[c.get("id")] = rec
        elif t == "user":
            mc = (e.get("message") or {}).get("content")
            if isinstance(mc, str) and "continued from a previous conversation" in mc[:300]: info["summaries"].append(mc)
            for c in mc if isinstance(mc, list) else []:
                if c.get("type") == "text" and "continued from a previous conversation" in c.get("text", "")[:300]: info["summaries"].append(c["text"])
                if c.get("type") == "tool_result" and c.get("tool_use_id") in byid:
                    cc = c.get("content"); txt = cc if isinstance(cc, str) else "".join(x.get("text", "") for x in (cc or []) if isinstance(x, dict))
                    rec = byid[c["tool_use_id"]]; rec["out_chars"] = len(txt)
                    if rec["name"] == "Bash" and ".toolkit/" in rec["arg"]: rec["out"] = txt[:20000]
        elif t == "result": res = e
    try: p.wait(timeout=20)
    except subprocess.TimeoutExpired:
        try: os.kill(p.pid, signal.SIGKILL)
        except ProcessLookupError: pass
        p.wait()
    timer.cancel(); out.close(); err.close()
    msgs = [seen[i] for i in order]; main = [m for m in msgs if not m["sub"]]
    info["msgs"] = msgs
    info["ctx"] = [m["inp"] + m["cw"] + m["cr"] for m in main]          # prompt size of every main-thread API call
    info["ctx_last"] = (main[-1]["inp"] + main[-1]["cw"] + main[-1]["cr"] + main[-1]["out"]) if main else None
    info["ctx_max"] = max(info["ctx"]) if main else None
    tok = {k: sum(m[k] for m in msgs) for k in ("inp", "cw", "cr", "out")}
    info["tok"] = tok; info["api_calls"] = len(msgs)
    if res:
        cum = res.get("total_cost_usd") or 0
        info["cost_reported"] = cum
        info["cost"] = round(cum - prev_cum, 6) if (sid and cum >= prev_cum) else cum     # resumed sessions report the cumulative cost
        info["stop"] = killed[0] if killed else (res.get("subtype") or "end")
        info["num_turns"] = res.get("num_turns"); info["result"] = (res.get("result") or "")[:3000]; info["is_error"] = bool(res.get("is_error"))
        mu = res.get("modelUsage") or {}; info["context_window"] = {k: v.get("contextWindow") for k, v in mu.items()}
        info["res_usage"] = {k: (res.get("usage") or {}).get(k) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")}
        info["model_usage"] = {k: {kk: v.get(kk) for kk in ("inputTokens", "outputTokens", "cacheReadInputTokens", "cacheCreationInputTokens", "costUSD")} for k, v in mu.items()}
    else:
        info["cost"] = sum(tok[k] * R.PRICE[k] for k in R.PRICE) / 1e6; info["cost_reported"] = prev_cum + info["cost"]; info["est"] = True; info["stop"] = killed[0] if killed else "noresult"; info["result"] = ""
    try: errtxt = open(logf + ".stderr").read()[-3000:]
    except Exception: errtxt = ""
    blob = info["result"] + "\n" + "\n".join(texts[-3:]) + "\n" + errtxt
    info["limit_hit"] = bool(R.LIMIT_RE.search(blob)) and (info["api_calls"] <= 2 or info.get("is_error") or not res)
    info["valid"] = bool(res) and not killed and not info["limit_hit"] and not info.get("is_error") and info["stop"] == "success"
    info["last_text"] = texts[-1][:3000] if texts else ""
    return info

class Session:
    def __init__(self, name, variant="V3", env_mode="default", extra=()):
        self.name = name; self.variant = variant; self.d = f"{ROOT}/runs/{name}"; self.lg = f"{ROOT}/logs/{name}"; os.makedirs(self.lg, exist_ok=True)
        self.env = make_env(env_mode); self.env_mode = env_mode; self.extra = tuple(extra)
        self.sid = None; self.cum = 0.0; self.turns = []; self.n = 0
        R.setup(self.d, variant, "large")
    def ask(self, tag, prompt, budget="3", timeout=1500, env_mode=None):
        if spent() >= HARD_STOP: raise RuntimeError(f"spend stop: {spent():.2f}")
        self.n += 1; logf = f"{self.lg}/{self.n:02d}-{tag}.jsonl"
        env = make_env(env_mode) if env_mode is not None else self.env
        i = turn(self.d, logf, prompt, self.sid, env, budget, timeout, self.extra, self.cum)
        self.sid = i["sid"] or self.sid; self.cum = i.get("cost_reported", self.cum)
        total = spend(i["cost"], self.name, tag)
        rec = dict(n=self.n, tag=tag, prompt=prompt[:300], cost=i["cost"], cum=self.cum, stop=i["stop"], valid=i["valid"], limit_hit=i["limit_hit"], api=i["api_calls"], tok=i["tok"], ctx_first=i["ctx"][0] if i["ctx"] else None, ctx_max=i["ctx_max"], ctx_last=i["ctx_last"],
                   compacts=i["compacts"], n_tools=len(i["tools"]), lookups=[t["arg"][:160] for t in i["tools"] if R.is_lookup(t)], window=i.get("context_window"), log=logf)
        self.turns.append(rec); self.last = i
        print(f"[{self.name}] {self.n:02d} {tag}: stop={i['stop']} cost={i['cost']:.3f} api={i['api_calls']} ctx {rec['ctx_first']}->{rec['ctx_last']} (max {rec['ctx_max']}) compacts={[(c['trigger'], c['pre'], c['post']) for c in i['compacts']]} lookups={len(rec['lookups'])} total={total:.2f}", flush=True)
        self.save(); return i
    def save(self, **more):
        p = f"{ROOT}/results/{self.name}.json"
        try: cur = json.load(open(p))
        except Exception: cur = {}
        cur.update(name=self.name, variant=self.variant, env_mode=self.env_mode if not isinstance(self.env_mode, dict) else {k: v for k, v in self.env_mode.items()}, sid=self.sid, cost=round(sum(t["cost"] for t in self.turns), 4), turns=self.turns, **more)
        json.dump(cur, open(p, "w"), indent=1)
    def cleanup(self):
        import shutil; shutil.rmtree(f"{self.d}/node_modules", ignore_errors=True)

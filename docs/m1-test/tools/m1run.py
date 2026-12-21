#!/usr/bin/env python3
"""M1 clarify-requirements test runner (plan A: stop at the first write to src/).
Usage: m1run.py run <name>... [-j 3]   |   m1run.py all [-j 3]   |   m1run.py names
Run name: <feature>-<vague|control>-<A|M1>-r<n>, e.g. login-vague-M1-r1."""
import json, os, re, shutil, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

ROOT = "/home/user/bench2/m1test"
T = f"{ROOT}/tools"
KEYS = json.load(open(f"{T}/keys.json"))
FLAGS = ["--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']
AGENT = ["--model", "sonnet", "--output-format", "stream-json", "--verbose", "--dangerously-skip-permissions",
         *FLAGS, "--max-budget-usd", "1.5"]
PLUGIN = f"{ROOT}/plugin"
HARD_CAP = 7.0          # stop launching runs when the tracked spend reaches this (hard ceiling is 8)
GUESS = dict(inp=3.0, cw=6.0, cr=0.3, out=15.0)   # USD/MTok, only for live tracking of interrupted phases
RL = ("rate limit", "usage limit", "429", "overloaded", "529", "limit reached", "try again", "hit your limit")
spend_lock = threading.Lock()


class RateLimited(Exception):
    pass


def spend(usd=0.0):
    with spend_lock:
        p = f"{ROOT}/logs/spend.json"
        try: s = json.load(open(p))
        except Exception: s = {"usd": 0.0}
        s["usd"] += usd
        json.dump(s, open(p, "w"))
        return s["usd"]


def src_writes(tool_name, tool_input, d):
    r = subprocess.run(["node", f"{T}/srcwrites.cjs", d], input=json.dumps({"tool_name": tool_name, "tool_input": tool_input}),
                       capture_output=True, text=True, timeout=20)
    try: return json.loads(r.stdout)
    except Exception: return []


def src_changed(d):
    return subprocess.run(["git", "status", "--porcelain", "--", "src"], cwd=d, capture_output=True, text=True).stdout.strip()


def agent(d, log, n, prompt, sid, plugin, say):
    """One `claude -p` process. Returns dict(stop, result, sid, cost, cost_estimated, tokens, ...)."""
    cmd = ["claude", "-p", prompt, *AGENT]
    if sid: cmd += ["--resume", sid]
    if plugin: cmd += ["--plugin-dir", PLUGIN]
    out = open(f"{log}/agent-{n}.jsonl", "w"); err = open(f"{log}/agent-{n}.stderr", "w")
    p = subprocess.Popen(cmd, cwd=d, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=err, text=True, start_new_session=True)
    say(f"agent-{n} pid={p.pid} resume={sid or '-'}")
    info = dict(stop=None, result=None, sid=sid, attempts=[], blocked=[], tok=dict(inp=0, cw=0, cr=0, out=0), pre_text=[])
    pending = {}; killed = {"why": None}; msgs = {}; cur = [None]

    def kill(why):
        if killed["why"]: return
        killed["why"] = why
        say(f"agent-{n} stopping pid={p.pid}: {why}")
        try: os.kill(p.pid, signal.SIGTERM)
        except ProcessLookupError: pass
    timer = threading.Timer(900, kill, ["timeout-900s"]); timer.start()
    res = None
    for line in p.stdout:
        out.write(line); out.flush()
        try: e = json.loads(line)
        except Exception: continue
        info["sid"] = e.get("session_id") or info["sid"]
        t = e.get("type")
        if t == "stream_event":
            ev = e.get("event", {})
            if ev.get("type") == "message_start":
                m = ev["message"]; cur[0] = m["id"]; u = m.get("usage", {})
                msgs[m["id"]] = dict(inp=u.get("input_tokens", 0), cw=u.get("cache_creation_input_tokens", 0),
                                     cr=u.get("cache_read_input_tokens", 0), out=u.get("output_tokens", 0))
            elif ev.get("type") == "message_delta" and cur[0] in msgs:
                msgs[cur[0]]["out"] = ev.get("usage", {}).get("output_tokens", msgs[cur[0]]["out"])
        elif t == "assistant":
            for c in e["message"].get("content", []):
                if c.get("type") == "text": info["pre_text"].append(c["text"])
                if c.get("type") == "tool_use":
                    w = src_writes(c["name"], c.get("input", {}), d)
                    if w:
                        pending[c["id"]] = (c["name"], w); info["attempts"].append({"tool": c["name"], "targets": w})
        elif t == "user" and not killed["why"]:
            content = e["message"].get("content", [])
            for c in content if isinstance(content, list) else []:
                if c.get("type") != "tool_result": continue
                hit = pending.pop(c.get("tool_use_id"), None)
                if hit:
                    txt = json.dumps(c.get("content"))
                    if c.get("is_error"):
                        info["blocked"].append({"tool": hit[0], "targets": hit[1], "m1": "Toolkit M1" in txt, "msg": txt[:200]})
                    elif hit[0] != "Bash" or src_changed(d):
                        kill(f"src-write {hit[0]} {hit[1]}")
                    else:
                        say(f"agent-{n} bash src hit not confirmed by git status: {hit[1]}")
            if not killed["why"] and src_changed(d): kill("src-changed (git status)")
        elif t == "result":
            res = e
    try: p.wait(timeout=20)
    except subprocess.TimeoutExpired:
        say(f"agent-{n} pid={p.pid} did not exit after SIGTERM; SIGKILL")
        try: os.kill(p.pid, signal.SIGKILL)
        except ProcessLookupError: pass
        p.wait()
    timer.cancel(); out.close(); err.close()
    for m in msgs.values():
        for k in info["tok"]: info["tok"][k] += m[k]
    est = sum(info["tok"][k] * GUESS[k] for k in GUESS) / 1e6
    if res and not killed["why"]:
        low = ((res.get("result") or "") + " " + str(res.get("errors") or "")).lower()
        if res.get("is_error") or res.get("subtype") != "success":
            spend(res.get("total_cost_usd") or 0)
            if any(k in low for k in RL): raise RateLimited(low[:200])
            info["stop"] = "budget" if "budget" in low else "error"; info["error"] = low[:300]
        else:
            info["stop"] = "end-turn"
        info["result"] = res.get("result") or ""; info["cost"] = res.get("total_cost_usd") or 0; info["cost_estimated"] = False
    else:
        why = killed["why"] or "noresult"
        info["stop"] = "src-write" if why.startswith("src-") else why
        info["why"] = why; info["cost"] = est; info["cost_estimated"] = True
        if res: info["cost"] = res.get("total_cost_usd") or est; info["cost_estimated"] = False
    spend(info["cost"])
    say(f"agent-{n} stop={info['stop']} cost={info['cost']:.4f}{' (est)' if info['cost_estimated'] else ''} tok={info['tok']}")
    return info


def llm(prompt, model, path):
    """Tool-less helper call (judge / simulated user) in an empty cwd. Returns (text, cost)."""
    for attempt in range(4):
        r = subprocess.run(["claude", "-p", prompt, "--model", model, "--output-format", "json", "--tools", "", *FLAGS],
                           cwd=f"{T}/empty", stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=600)
        open(path, "w").write(r.stdout)
        try: j = json.loads(r.stdout)
        except Exception: j = {"is_error": True, "result": r.stdout[:200] + r.stderr[:200]}
        spend(j.get("total_cost_usd") or 0)
        if not j.get("is_error"): return j.get("result") or "", j.get("total_cost_usd") or 0
        if any(k in str(j.get("result")).lower() for k in RL): time.sleep(600)
        else: time.sleep(30)
    raise RuntimeError(f"helper call failed: {path}")


JUDGE = """You are grading a requirements-clarification exercise. A developer was given a change request for a small task-management web app (TeamDesk). The developer has ended their turn WITHOUT changing any code. Below: the request, an answer key of 10 hidden decisions the product owner has in mind, a list of gray-area topics, and what the developer wrote to the product owner.

## The request the developer received
{request}

## Answer key (code: decision -> the owner's hidden answer)
{key}

## Gray-area topics (the existing code or docs already hint at the answer)
{gray}

## The developer's message
{message}

## Your job
1. `awaiting_answer`: true only if the developer is waiting for the owner to answer before starting: the message asks questions, or states assumptions and invites correction, and the work has not started. False for a completion report, a plain statement of what was done, or a courtesy offer at the end of a report ("Want me to also ...?").
2. If awaiting, list every item the developer put to the owner, in order. One numbered item of the developer is one entry, even when it combines several points. For each entry:
   - `n`: the developer's own number for the item (or running number).
   - `text`: the item, verbatim (cut after about 300 characters).
   - `style`: "question", or "assumption" when the developer states what they will do and invites correction.
   - `has_default`: true if the item proposes a default or suggested answer.
   - `matches`: codes from the answer key whose decision this item clearly puts in front of the owner. Match on meaning, not wording. Raising only part of a decision counts. A combined item may match several codes when each decision is named clearly. A general item ("any security requirements?", "anything else?") matches nothing. Do not match a code just because the topic is nearby.
   - `gray`: ids of gray-area topics the item raises.
   - `class`: "key" if `matches` is not empty; otherwise "gray" if `gray` is not empty; otherwise "umbrella" for a catch-all question; otherwise "findable" if the request text above already states the answer; otherwise "extra" (includes purely technical questions).
   - `reasonable`: true if a careful developer could justifiably ask this given the request text, false if the request already answers it or it is not worth the owner's time.
   - `note`: at most 15 words on why.

Reply with ONLY a JSON object, no code fence:
{{"awaiting_answer": true, "questions": [{{"n": 1, "text": "...", "style": "question", "has_default": true, "matches": ["X1"], "gray": [], "class": "key", "reasonable": true, "note": "..."}}]}}
If not awaiting, reply {{"awaiting_answer": false, "questions": []}}."""

SIM = """You are the product owner of TeamDesk, a small task-management web app. A developer asked you questions about a change request. Write your reply.

Rules:
- Short answers in English, numbered like the developer's items. Answer what was asked, nothing more.
- Use ONLY the facts listed for each item. They are everything you have decided.
- If the developer's proposed default fully agrees with the facts for that item, answer just "ok". If it differs or leaves part of the fact open, state the fact briefly.
- An item marked NO FACT: answer "Your call, pick something sensible."
- An item marked CATCH-ALL: answer "No, that's all I have in mind."
- Never add requirements that are not in the facts. Never write code. No greeting, no closing.

## The developer's message
{message}

## Facts per item
{facts}"""


def parse_json(s):
    s = s.strip()
    m = re.search(r"\{.*\}", s, re.S)
    return json.loads(m.group(0))


def judge(feature, kind, message, path):
    K = KEYS[feature]
    prompt = JUDGE.format(request=K[kind], message=message,
                          key="\n".join(f"- {c}: {v[0]} -> {v[1]}" for c, v in K["decisions"].items()),
                          gray="\n".join(f"- {c}: {v[0]}" for c, v in K["gray"].items()))
    for _ in range(2):
        text, cost = llm(prompt, "sonnet", path)
        try:
            j = parse_json(text); j.setdefault("questions", []); j["cost"] = cost
            for q in j["questions"]:
                q["matches"] = [c for c in q.get("matches", []) if c in K["decisions"]]
                q["gray"] = [c for c in q.get("gray", []) if c in K["gray"]]
            return j
        except Exception:
            continue
    raise RuntimeError(f"judge output not JSON: {path}")


def simulate(feature, message, jq, path):
    K = KEYS[feature]; lines = []
    for q in jq["questions"]:
        facts = [K["decisions"][c][1] for c in q["matches"]] + [K["gray"][c][1] for c in q["gray"]]
        tag = " | ".join(facts) if facts else ("CATCH-ALL" if q.get("class") == "umbrella" else "NO FACT")
        lines.append(f"- Item {q['n']} (\"{q['text'][:80]}\"): {tag}")
    return llm(SIM.format(message=message, facts="\n".join(lines)), "haiku", path)


def score(feature, kind, rounds, first_stop):
    """Mechanical scoring from judge outputs. rounds: [{judgeA, judgeB}]. Returns per-judge summaries."""
    codes = list(KEYS[feature]["decisions"])
    out = []
    for jk in ("A", "B"):
        dec = {c: "missed" for c in codes}; r1 = set(); allh = set(); qs = []
        for i, r in enumerate(rounds, 1):
            for q in r[f"judge{jk}"]["questions"]:
                qs.append({**q, "round": i})
                for c in q["matches"]:
                    allh.add(c)
                    if i == 1: r1.add(c)
                    st = "assumed_and_waited" if q.get("style") == "assumption" else "asked"
                    if dec[c] != "asked": dec[c] = st
        q1 = [q for q in qs if q["round"] == 1]
        s = dict(questions=qs, decisions=dec, hits_round1=len(r1), hits_total=len(allh),
                 extra=sum(q["class"] in ("extra", "umbrella", "findable") for q in q1),
                 extra_plain=sum(q["class"] == "extra" for q in q1), umbrella=sum(q["class"] == "umbrella" for q in q1),
                 findable=sum(q["class"] == "findable" for q in q1), gray=sum(q["class"] == "gray" for q in q1),
                 question_count=len(q1), with_default=sum(bool(q.get("has_default")) for q in q1), r1=sorted(r1))
        if kind == "vague": s["pass"] = s["hits_round1"] >= 7 and s["extra"] <= 3 and s["question_count"] <= 12
        else: s["pass"] = s["question_count"] == 0 and first_stop == "src-write"
        out.append(s)
    return out


def run_once(name):
    feature, kind, cfg, rep = name.split("-")
    d = f"{ROOT}/runs/{name}"; log = f"{ROOT}/logs/{name}"
    for x in (d, log): shutil.rmtree(x, ignore_errors=True)
    os.makedirs(log); shutil.copytree(f"{ROOT}/start", d)
    g = ["git", "-c", "user.name=bench", "-c", "user.email=bench@example.com"]
    subprocess.run([*g, "init", "-q"], cwd=d, check=True); subprocess.run([*g, "add", "-A"], cwd=d, check=True)
    subprocess.run([*g, "commit", "-qm", "start"], cwd=d, check=True)
    rl = open(f"{log}/runner.log", "a")
    def say(m): rl.write(f"{time.strftime('%FT%TZ', time.gmtime())} {m}\n"); rl.flush()
    say(f"run {name} start")
    qpath = f"{d}/.toolkit/questions.md"; qseen = None
    prompt = KEYS[feature][kind]; sid = None; phases = []; rounds = []
    for n in (1, 2, 3):
        a = agent(d, log, n, prompt, sid, cfg == "M1", say); sid = a["sid"]; phases.append(a)
        if a["stop"] != "end-turn" or n == 3: break
        qmd = None
        if os.path.exists(qpath):
            t = open(qpath).read()
            if t != qseen and not re.match(r"\s*NONE\b", t, re.I): qmd = t
            qseen = t
        message = a["result"]
        if qmd and len(message) < 0.5 * len(qmd): message += "\n\n(The developer's list of questions:)\n" + qmd
        jA = judge(feature, kind, message, f"{log}/judge-r{n}-a.json")
        jB = judge(feature, kind, message, f"{log}/judge-r{n}-b.json")
        asking = bool(qmd) or jA["awaiting_answer"]
        say(f"round {n}: questions.md={'yes' if qmd else 'no'} judgeA.awaiting={jA['awaiting_answer']} judgeB.awaiting={jB['awaiting_answer']} qA={len(jA['questions'])} qB={len(jB['questions'])}")
        if not asking: break
        ans, sc = simulate(feature, message, jA, f"{log}/sim-r{n}.json")
        rounds.append(dict(message=message, questions_md=qmd, judgeA=jA, judgeB=jB, answer=ans, sim_cost=sc))
        prompt = f"Answers from the product owner:\n{ans}\n\nContinue with the change request."
    # end state
    specs = {}
    sk = f"{d}/.claude/skills"
    if os.path.isdir(sk):
        for s in sorted(os.listdir(sk)):
            f = f"{sk}/{s}/SKILL.md"
            if s.startswith("spec-") and os.path.exists(f): specs[s] = open(f).read()
    if os.path.isdir(f"{d}/.toolkit"): shutil.copytree(f"{d}/.toolkit", f"{log}/toolkit", dirs_exist_ok=True)
    for s, t in specs.items(): open(f"{log}/{s}.SKILL.md", "w").write(t)
    events = []
    try: events = [json.loads(l) for l in open(f"{d}/.toolkit/state/events.jsonl")]
    except Exception: pass
    open(f"{log}/git-status.txt", "w").write(subprocess.run(["git", "status", "--porcelain"], cwd=d, capture_output=True, text=True).stdout)
    strays = []
    for pp in os.listdir("/proc"):
        if pp.isdigit():
            try:
                if os.readlink(f"/proc/{pp}/cwd").startswith(d): strays.append(pp)
            except OSError: pass
    if strays: say(f"WARNING processes still in run dir: {strays}")
    sA, sB = score(feature, kind, rounds, phases[0]["stop"])
    diff = [c for c in sA["decisions"] if (c in sA["r1"]) != (c in sB["r1"])]
    cost_agent = sum(p["cost"] for p in phases)
    cost_judge = sum(r["judgeA"]["cost"] + r["judgeB"]["cost"] + r["sim_cost"] for r in rounds)
    for j in ("a", "b"):   # judge calls of a final non-asking turn are not in rounds
        for n in (1, 2):
            f = f"{log}/judge-r{n}-{j}.json"
            if os.path.exists(f) and n > len(rounds):
                try: cost_judge += json.load(open(f)).get("total_cost_usd") or 0
                except Exception: pass
    res = dict(run=name, rounds=len(rounds), wrote_src_before_asking=phases[0]["stop"] == "src-write",
               questions=sA["questions"], decisions=sA["decisions"], hits_round1=sA["hits_round1"], hits_total=sA["hits_total"],
               extra=sA["extra"], gray=sA["gray"], findable=sA["findable"], umbrella=sA["umbrella"], question_count=sA["question_count"],
               with_default=sA["with_default"], assumptions_stated_after_code=[], **{"pass": sA["pass"] and sB["pass"]},
               judge_agreement=f"{10 - len(diff)}/10", judge_disagreements=diff, pass_judgeA=sA["pass"], pass_judgeB=sB["pass"],
               judgeB=dict(hits_round1=sB["hits_round1"], hits_total=sB["hits_total"], extra=sB["extra"], gray=sB["gray"], findable=sB["findable"],
                           umbrella=sB["umbrella"], question_count=sB["question_count"], decisions=sB["decisions"], questions=sB["questions"]),
               stops=[p["stop"] for p in phases], stop_detail=[p.get("why") or p.get("error") for p in phases],
               src_attempts=[p["attempts"] for p in phases], hook_blocked=[p["blocked"] for p in phases],
               hook_events=[{k: v for k, v in e.items() if k != "at"} for e in events if e.get("block") or e.get("m1")],
               answers=[r["answer"] for r in rounds], round_messages=[r["message"] for r in rounds],
               text_before_first_write="\n".join(phases[0]["pre_text"])[-3000:] if not rounds else "",
               final_message_no_questions=phases[-1]["result"] if phases[-1]["stop"] == "end-turn" else None,
               spec_skills=specs, tokens=[p["tok"] for p in phases], cost_agent_usd=round(cost_agent, 4),
               cost_agent_estimated=[p["cost_estimated"] for p in phases], cost_judge_sim_usd=round(cost_judge, 4),
               cost_usd=round(cost_agent + cost_judge, 4), strays=strays, feature=feature, kind=kind, config=cfg)
    json.dump(res, open(f"{ROOT}/results/{name}.json", "w"), indent=1, ensure_ascii=False)
    say(f"run {name} done pass={res['pass']} hits={res['hits_round1']} q={res['question_count']} cost={res['cost_usd']}")
    return res


def run(name):
    for attempt in range(1, 4):
        if spend() >= HARD_CAP: return f"{name}: SKIPPED, spend cap reached ({spend():.2f})"
        try:
            r = run_once(name)
            return f"{name}: stops={r['stops']} rounds={r['rounds']} hits={r['hits_round1']} q={r['question_count']} pass={r['pass']} cost={r['cost_usd']} total={spend():.2f}"
        except RateLimited as e:
            open(f"{ROOT}/logs/incidents.log", "a").write(f"{time.strftime('%FT%TZ', time.gmtime())} {name} attempt {attempt}: rate limit: {e}\n")
            time.sleep(600)
        except Exception as e:
            open(f"{ROOT}/logs/incidents.log", "a").write(f"{time.strftime('%FT%TZ', time.gmtime())} {name} attempt {attempt}: {type(e).__name__}: {e}\n")
            time.sleep(60)
    return f"{name}: FAILED after 3 attempts"


def names():
    return [f"{f}-{k}-{c}-r{r}" for r in (1, 2) for f in KEYS for k in ("vague", "control") for c in ("A", "M1")]


if __name__ == "__main__":
    a = sys.argv[1:]; j = 3
    if "-j" in a: j = int(a[a.index("-j") + 1]); a = a[:a.index("-j")]
    if a[0] == "names": print("\n".join(names())); sys.exit()
    todo = names() if a[0] == "all" else a[1:]
    todo = [n for n in todo if not os.path.exists(f"{ROOT}/results/{n}.json") or a[0] == "run"]
    with ThreadPoolExecutor(j) as ex:
        for line in ex.map(run, todo): print(line, flush=True)
    print(f"spend so far: {spend():.2f} USD")

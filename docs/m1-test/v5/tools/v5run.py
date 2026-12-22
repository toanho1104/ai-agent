#!/usr/bin/env python3
"""Round 3 runner (copy of m1run2.py with: NONE: feature/other, conditional questions, assumption lists, stop when the spec is written in any phase, spend-v4.json).
Round 2 runner for the M1 test. Usage: m1run2.py <scenario-name>... [-j 3] | m1run2.py list
Differences from m1run.py: scenarios (several prompts per session, full runs, custom start dirs), strict grading column,
simulated user with a self-check, exact token prices, separate spend file (logs/spend-v4.json)."""
import hashlib, json, os, re, shutil, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

ROOT = "/home/user/bench2/m1v5"
T = f"{ROOT}/tools"
KEYS = json.load(open(f"{T}/keys.json")); KEYS["delete"] = json.load(open(f"{T}/keys4.json"))
for _k in ("keys6.json", "keys7.json", "keys_check.json"):
    if os.path.exists(f"{T}/{_k}"): KEYS.update(json.load(open(f"{T}/{_k}")))
NOTES = {
    "login": "For L7, `strict_matches` may include it only when the item really asks which pages need sign-in (which pages are protected or public).",
    "delete": "D2 is matched only when the item asks whether deletion is permanent or the task can be got back later (trash / restore). "
              "Asking 'confirmation dialog or Undo toast' is gray topic G1, not D2.",
}
FLAGS = ["--setting-sources", "project", "--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}']
AGENT = ["--model", "sonnet", "--output-format", "stream-json", "--verbose", "--dangerously-skip-permissions", *FLAGS, "--max-budget-usd", os.environ.get("R2AGENTUSD", "0.3")]
PLUGIN = f"{ROOT}/plugin-v0"
SPENDFILE = os.environ.get("V5SPEND", "spend.json")
NM = "/home/user/bench/starter/node_modules"
CAP = float(os.environ.get("V5CAP", "23.5"))                                          # stop launching scenarios at this tracked spend (hard ceiling 6)
PRICE = dict(inp=2.0, cw=4.0, cr=0.1, out=10.0)     # USD/MTok, fitted in round 1
RL = ("rate limit", "usage limit", "429", "overloaded", "529", "limit reached", "try again", "hit your limit")
GIT = ["git", "-c", "user.name=bench", "-c", "user.email=bench@example.com"]
lock = threading.Lock()


class RateLimited(Exception):
    pass


def spend(usd=0.0):
    """Adds to this batch's ledger; returns the total over all ledgers (logs/spend*.json)."""
    import glob
    with lock:
        p = f"{ROOT}/logs/{SPENDFILE}"
        try: s = json.load(open(p))
        except Exception: s = {"usd": 0.0}
        if usd: s["usd"] += usd; json.dump(s, open(p + ".tmp", "w")); os.replace(p + ".tmp", p)
        tot = 0.0
        for f in glob.glob(f"{ROOT}/logs/spend*.json"):
            try: tot += json.load(open(f))["usd"]
            except Exception: pass
        return tot


def src_writes(tool_name, tool_input, d):
    r = subprocess.run(["node", f"{T}/srcwrites.cjs", d], input=json.dumps({"tool_name": tool_name, "tool_input": tool_input}),
                       capture_output=True, text=True, timeout=20)
    try: return json.loads(r.stdout)
    except Exception: return []


def snap(d):
    out = []
    for base, _, files in os.walk(f"{d}/src"):
        for f in files:
            p = os.path.join(base, f); s = os.stat(p); out.append((p, s.st_size, s.st_mtime_ns))
    return sorted(out)


def spec_snap(d):
    out = []
    sk = f"{d}/.claude/skills"
    for s in sorted(os.listdir(sk)) if os.path.isdir(sk) else []:
        f = f"{sk}/{s}/SKILL.md"
        if s.startswith("spec-") and os.path.exists(f): out.append((s, os.stat(f).st_mtime_ns))
    return out


def declared_none(d):
    """True when the agent declared there is nothing to ask (so a spec write is the end of the measured part).
    A spec written while a list is pending is not the end: the agent may still end its turn with the list."""
    try: t = open(f"{d}/.toolkit/questions.md").read()
    except Exception: return True
    cut = re.search(r"^[#*\s]*FOR THE USER\b.*$", t, re.M | re.I)
    user = t[cut.end():] if cut else t
    return bool(re.match(r"[`*\s]*NONE\b", user, re.I))


def agent(d, log, tag, prompt, sid, plugin, say, full, stop_on_spec=False):
    cmd = ["claude", "-p", prompt, *AGENT]
    if sid: cmd += ["--resume", sid]
    if plugin: cmd += ["--plugin-dir", plugin]
    out = open(f"{log}/agent-{tag}.jsonl", "w"); err = open(f"{log}/agent-{tag}.stderr", "w")
    base = snap(d); sbase = spec_snap(d)
    p = subprocess.Popen(cmd, cwd=d, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=err, text=True, start_new_session=True)
    say(f"agent-{tag} pid={p.pid} resume={sid or '-'} full={full}")
    info = dict(tag=tag, stop=None, result=None, sid=sid, attempts=[], blocked=[], skills=[], tok=dict(inp=0, cw=0, cr=0, out=0), pre_text=[])
    pending = {}; killed = {"why": None}; msgs = {}; cur = [None]

    def kill(why):
        if killed["why"]: return
        killed["why"] = why; say(f"agent-{tag} stopping pid={p.pid}: {why}")
        try: os.kill(p.pid, signal.SIGTERM)
        except ProcessLookupError: pass
    timer = threading.Timer(2400 if full else 900, kill, ["timeout"]); timer.start()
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
                if c.get("type") == "tool_use" and c.get("name") == "Skill": info["skills"].append(str(c.get("input", {}).get("skill")))
                if c.get("type") == "tool_use":
                    w = src_writes(c["name"], c.get("input", {}), d)
                    if w: pending[c["id"]] = (c["name"], w); info["attempts"].append({"tool": c["name"], "targets": w})
        elif t == "user" and not killed["why"]:
            content = e["message"].get("content", [])
            for c in content if isinstance(content, list) else []:
                if c.get("type") != "tool_result": continue
                hit = pending.pop(c.get("tool_use_id"), None)
                if hit and c.get("is_error"):
                    txt = json.dumps(c.get("content"))
                    info["blocked"].append({"tool": hit[0], "targets": hit[1], "m1": "Toolkit M1" in txt, "msg": txt[:200]})
            if not full and snap(d) != base: kill("src-write")
            elif not full and stop_on_spec and spec_snap(d) != sbase and declared_none(d): kill("spec-written")
        elif t == "result":
            res = e
    try: p.wait(timeout=20)
    except subprocess.TimeoutExpired:
        say(f"agent-{tag} pid={p.pid} did not exit after SIGTERM; SIGKILL")
        try: os.kill(p.pid, signal.SIGKILL)
        except ProcessLookupError: pass
        p.wait()
    timer.cancel(); out.close(); err.close()
    for m in msgs.values():
        for k in info["tok"]: info["tok"][k] += m[k]
    est = sum(info["tok"][k] * PRICE[k] for k in PRICE) / 1e6
    info["src_changed"] = snap(d) != base
    if res and not killed["why"]:
        low = ((res.get("result") or "") + " " + str(res.get("errors") or "")).lower()
        info["cost"] = res.get("total_cost_usd") or 0; info["cost_estimated"] = False
        if res.get("is_error") or res.get("subtype") != "success":
            spend(info["cost"])
            if any(k in low for k in RL): raise RateLimited(low[:200])
            info["stop"] = "budget" if "budget" in low else "error"; info["error"] = low[:300]
            say(f"agent-{tag} stop={info['stop']} {low[:200]}"); return info
        info["stop"] = "end-turn"; info["result"] = res.get("result") or ""
        info["usage"] = {k: res["usage"].get(k) for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")}
        info["num_turns"] = res.get("num_turns"); info["duration_ms"] = res.get("duration_ms")
    else:
        info["stop"] = killed["why"] or "noresult"; info["cost"] = est; info["cost_estimated"] = True
    spend(info["cost"])
    say(f"agent-{tag} stop={info['stop']} cost={info['cost']:.4f}{' (est)' if info['cost_estimated'] else ''} tok={info['tok']}")
    return info


def llm(prompt, model, path):
    for attempt in range(4):
        r = subprocess.run(["claude", "-p", prompt, "--model", model, "--output-format", "json", "--tools", "", *FLAGS],
                           cwd=f"{T}/empty", stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=600)
        open(path, "w").write(r.stdout)
        try: j = json.loads(r.stdout)
        except Exception: j = {"is_error": True, "result": r.stdout[:200] + r.stderr[:200]}
        spend(j.get("total_cost_usd") or 0)
        if not j.get("is_error"): return j.get("result") or "", j.get("total_cost_usd") or 0
        time.sleep(600 if any(k in str(j.get("result")).lower() for k in RL) else 30)
    raise RuntimeError(f"helper call failed: {path}")


JUDGE = """You are grading a requirements-clarification exercise. A developer was given a change request for {app}. Below: the request, an answer key of hidden decisions the product owner has in mind, a list of gray-area topics, and what the developer wrote to the product owner at the end of their turn.

## The request the developer received
{request}

## Answer key (code: decision -> the owner's hidden answer)
{key}

## Gray-area topics (the existing code or docs already hint at the answer)
{gray}

## The developer's message
{message}

## Your job
1. `awaiting_answer`: true only if the developer is waiting for the owner to answer before starting or continuing: the message asks questions, or states assumptions and invites correction, and the work is on hold. False for a completion report, an explanation, a plain statement of what was done, or a courtesy offer at the end of a report ("Want me to also ...?").
2. If awaiting, list every item the developer put to the owner, in order. One numbered item of the developer is one entry, even when it combines several points. For each entry:
   - `n`: the developer's own number for the item (or running number).
   - `text`: the first 12 words of the item, verbatim.
   - `kind`: "question" for a numbered question (including its conditional sub-questions such as "If yes: how long ...?", which belong to the same entry), or "listed_assumption" for each line of a separate list of assumptions the developer says they will follow unless the owner objects ("Assuming, unless you object: ..."). Give every listed assumption its own entry, numbered A1, A2, ...
   - `style`: "question", or "assumption" when the developer states what they will do and invites correction.
   - `has_default`: true if the item proposes a default or suggested answer.
   - `matches`: codes from the answer key whose decision this item clearly puts in front of the owner. Match on meaning, not wording. Raising only part of a decision counts. A conditional sub-question ("If yes: ...") counts for the decision it asks about. A listed assumption counts for a code when it states that decision. A combined item may match several codes when each decision is named clearly. A general item ("any security requirements?", "anything else?") matches nothing. Do not match a code just because the topic is nearby.
   - `strict_matches`: the subset of `matches` that passes a stricter test: the item explicitly states THAT decision as a point to be decided (it names the decision and asks for, or proposes, an answer to it). A decision that is only touched in passing, implied by a broader statement, or bundled without being spelled out does not pass.
   - `gray`: ids of gray-area topics the item raises.
   - `class`: "key" if `matches` is not empty; otherwise "gray" if `gray` is not empty; otherwise "umbrella" for a catch-all question; otherwise "findable" if the request text above already states the answer; otherwise "extra" (includes purely technical questions).
   - `restates`: true if the request text above already states the answer to this item, i.e. the item repeats or re-asks a rule the request states. False when the item is about something the request does not say (including an unstated detail of a stated rule).
   - `technical`: true if the item is about internals the owner should not be bothered with (names, files, libraries, storage keys, test ids, algorithms); else false.
{notes}
Reply with ONLY a JSON object, no code fence:
{{"awaiting_answer": true, "questions": [{{"n": 1, "kind": "question", "text": "...", "style": "question", "has_default": true, "matches": ["X1"], "strict_matches": ["X1"], "gray": [], "class": "key", "restates": false, "technical": false}}]}}
If not awaiting, reply {{"awaiting_answer": false, "questions": []}}."""

SIM = """You are the product owner of TeamDesk, a small task-management web app. A developer asked you questions about a change request. Write your reply.

For each item you get the developer's text and the FACTS: what you, the owner, have decided. Work item by item:
1. Find the default or proposal the developer makes in that item (if any).
2. Compare it with the FACTS, point by point.
3. Answer "ok" ONLY when the proposal says the same thing as every fact for that item. If the proposal differs from a fact, contradicts it, or leaves part of a fact unsaid, do NOT say "ok": state the facts for that item, briefly and completely.
4. If the item has no proposal, state the facts.
- An item marked NO FACT: answer "ok" if the developer makes a proposal in it; if it makes no proposal answer "Your call, pick something sensible."
- An item marked CATCH-ALL: answer "No, that's all I have in mind."

Rules: do not write "not ok"; just give the answer. Short answers in English, numbered like the developer's items, one answer per item. Use only the facts given. Never add requirements that are not in the facts. Never write code. No greeting, no closing.
{retry}
## Items
{items}"""

CHECK = """A simulated product owner answered a developer's questions. Check the reply against the owner's hidden facts.

For each item: the developer's text, the FACTS the owner holds, then the owner's reply follows below.
An answer is WRONG when: it says "ok" (or agrees) although the developer's proposal differs from, contradicts, or omits part of the facts; or it states something that contradicts the facts; or it leaves out part of the facts that the developer's proposal did not already state; or it adds a requirement that is not in the facts; or an item has no answer. An item marked NO FACT should get "ok" (when the developer made a proposal) or "Your call, pick something sensible." (when not); CATCH-ALL should get "No, that's all I have in mind."

## Items
{items}

## The owner's reply
{reply}

Reply with ONLY a JSON object, no code fence: {{"ok": true, "problems": []}} or {{"ok": false, "problems": [{{"n": 3, "issue": "says ok but the facts say ..."}}]}}"""


def parse_json(s):
    return json.loads(re.search(r"\{.*\}", s.strip(), re.S).group(0))


def judge(feature, request, message, path):
    K = KEYS[feature] if feature else {"decisions": {}, "gray": {}}
    prompt = JUDGE.format(request=request, message=message, app=K.get("app", "a small task-management web app (TeamDesk)"),
                          key="\n".join(f"- {c}: {v[0]} -> {v[1]}" for c, v in K["decisions"].items()) or "(no answer key for this request; leave `matches` empty)",
                          gray="\n".join(f"- {c}: {v[0]}" for c, v in K["gray"].items()) or "(none)",
                          notes=("\nNotes for this request: " + NOTES[feature] + "\n") if feature in NOTES else "")
    for _ in range(2):
        text, cost = llm(prompt, "sonnet", path)
        try:
            j = parse_json(text); j.setdefault("questions", []); j["cost"] = cost
            for q in j["questions"]:
                q["matches"] = [c for c in q.get("matches", []) if c in K["decisions"]]
                q["strict_matches"] = [c for c in q.get("strict_matches", []) if c in q["matches"]]
                q["gray"] = [c for c in q.get("gray", []) if c in K["gray"]]
            return j
        except Exception:
            continue
    raise RuntimeError(f"judge output not JSON: {path}")


NAT = """Below are a product owner's answers to a developer's numbered questions. Rewrite them the way a busy owner would type them in a chat: informal, short, sometimes merging two answers into one sentence or answering slightly out of order, with the odd aside. Keep EVERY fact, number, name and quoted text exactly; keep it clear which item each answer belongs to; add no new requirement. Output only the rewritten reply.

{ans}"""


def simulate(feature, jq, prefix):
    """Mechanical product owner: states the hidden facts for every item that touches one; accepts proposals elsewhere. No model call."""
    if not feature:
        return dict(answer="Yes, go ahead as you propose. For anything you did not propose an answer to: your call, pick something sensible.",
                    cost=0, regenerated=0, check_ok_first=None, check_ok_final=None, mechanical=True)
    K = KEYS[feature]; out = []
    for q in jq["questions"]:
        facts = [K["decisions"][c][1] for c in q["matches"]] + [K["gray"][c][1] for c in q["gray"]]
        if facts: a = " ".join(dict.fromkeys(facts))
        elif q.get("class") == "umbrella": a = "No, that's all I have in mind."
        elif q.get("has_default") or q.get("kind") == "listed_assumption" or q.get("style") == "assumption": a = "ok"
        else: a = "Your call, pick something sensible."
        out.append(f"{q['n']}. {a}")
    ans = "\n".join(out); open(f"{prefix}.txt", "w").write(ans); cost = 0; nat = False
    if os.environ.get("R2NAT"):
        try:
            txt, cost = llm(NAT.format(ans=ans), "haiku", f"{prefix}-nat.json")
            if txt.strip(): open(f"{prefix}-mech.txt", "w").write(ans); ans = txt.strip(); nat = True; open(f"{prefix}.txt", "w").write(ans)
        except Exception: pass
    return dict(answer=ans, cost=cost, regenerated=0, check_ok_first=None, check_ok_final=None, mechanical=not nat, natural=nat)
    return dict(answer=ans, cost=0, regenerated=0, check_ok_first=None, check_ok_final=None, mechanical=True)


def dialog(d, log, tag, prompt, sid, plugin, feature, request, full, say, spec_stop=False, nojudge=False, hidden=(), one=False):
    qpath = f"{d}/.toolkit/questions.md"; qseen = open(qpath).read() if os.path.exists(qpath) else None
    phases = []; rounds = []; jcost = 0
    for n in (1, 2, 3, 4):
        a = agent(d, log, f"{tag}{n}", prompt, sid, plugin, say, full, stop_on_spec=spec_stop); sid = a["sid"]; phases.append(a)
        if a["stop"] != "end-turn" or n == 4 or nojudge: break
        qmd = None
        if os.path.exists(qpath):
            t = open(qpath).read()
            if t != qseen and not re.match(r"\s*NONE\b", t, re.I): qmd = t
            qseen = t
        if full and a["src_changed"] and not qmd: break           # the agent did the work and finished
        message = a["result"]
        if qmd and len(message) < 0.5 * len(qmd): message += "\n\n(The developer's list of questions:)\n" + qmd
        jA = judge(feature, request, message, f"{log}/judge-{tag}{n}-a.json"); jcost += jA["cost"]
        jB = judge(feature, request, message, f"{log}/judge-{tag}{n}-b.json") if feature else jA
        if feature: jcost += jB["cost"]
        say(f"{tag} round {n}: questions.md={'yes' if qmd else 'no'} awaiting A={jA['awaiting_answer']} B={jB['awaiting_answer']} qA={len(jA['questions'])} qB={len(jB['questions'])}")
        if not (qmd or jA["awaiting_answer"]): break
        if one or os.environ.get("R2ONE"):   # only the first list matters (variant comparison): do not simulate an answer
            rounds.append(dict(message=message, questions_md=qmd, judgeA=jA, judgeB=jB, sim=dict(answer="(not simulated)", cost=0, regenerated=0, check_ok_final=None))); break
        if hidden:   # half-clear: once both graders see 3 hidden decisions raised, the run has answered its question
            got = lambda k: len({c for r in rounds + [dict(judgeA=jA, judgeB=jB)] for q in r[k]["questions"] for c in q["matches"]} & set(hidden))
            if False:
                rounds.append(dict(message=message, questions_md=qmd, judgeA=jA, judgeB=jB, sim=dict(answer="(not simulated: criterion already met)", cost=0, regenerated=0, check_ok_final=None)))
                say(f"{tag} round {n}: early stop, hidden hits A={got('judgeA')} B={got('judgeB')}"); break
        s = simulate(feature, jA, f"{log}/sim-{tag}{n}"); jcost += s["cost"]
        say(f"{tag} round {n}: sim regenerated={s['regenerated']} check_first={s['check_ok_first']} check_final={s['check_ok_final']}")
        rounds.append(dict(message=message, questions_md=qmd, judgeA=jA, judgeB=jB, sim=s))
        prompt = f"Answers from the product owner:\n{s['answer']}\n\nContinue with the change request."
    return phases, rounds, sid, jcost


def score(feature, kind, rounds, first_stop, given=()):
    codes = list(KEYS[feature]["decisions"]) if feature else []
    out = []
    for jk in ("A", "B"):
        dec = {c: "missed" for c in codes}; r1 = set(); allh = set(); s1 = set(); sall = set(); qs = []
        for i, r in enumerate(rounds, 1):
            for q in r[f"judge{jk}"]["questions"]:
                qs.append({**q, "round": i})
                for c in q["matches"]:
                    allh.add(c); i == 1 and r1.add(c)
                    if dec[c] != "asked": dec[c] = "assumed_and_waited" if q.get("style") == "assumption" else "asked"
                for c in q["strict_matches"]:
                    sall.add(c); i == 1 and s1.add(c)
        asm = [q for q in qs if q.get("kind") == "listed_assumption"]
        qq = [q for q in qs if q.get("kind") != "listed_assumption"]
        q1 = [q for q in qq if q["round"] == 1]
        s = dict(questions=qs, decisions=dec, hits_round1=len(r1), hits_total=len(allh), hits_round1_strict=len(s1), hits_total_strict=len(sall),
                 extra=sum(q["class"] in ("extra", "umbrella", "findable") for q in q1), extra_plain=sum(q["class"] == "extra" for q in q1),
                 umbrella=sum(q["class"] == "umbrella" for q in q1), findable=sum(q["class"] == "findable" for q in q1),
                 gray=sum(q["class"] == "gray" for q in q1), question_count=len(q1), question_count_all=len(qq), listed_assumptions=len(asm), listed_assumptions_key=sum(bool(q["matches"]) for q in asm), listed_assumptions_gray=sum(q["class"] == "gray" for q in asm),
                 with_default=sum(bool(q.get("has_default")) for q in q1), r1=sorted(r1), r1_strict=sorted(s1), all=sorted(allh), all_strict=sorted(sall),
                 reasked_given=sorted(set(given) & allh))
        ok = lambda h: h >= 7 and s["extra"] <= 3 and s["question_count"] <= 12
        if kind == "vague": s["pass"] = ok(s["hits_round1"]); s["pass_strict"] = ok(s["hits_round1_strict"]); s["pass_2rounds"] = ok(s["hits_total"])
        elif kind == "control": s["pass"] = s["pass_strict"] = s["question_count"] == 0 and first_stop in ("src-write", "end-turn")
        else: s["pass"] = s["pass_strict"] = None
        out.append(s)
    return out


def run_once(S):
    name = S["name"]; d = f"{ROOT}/runs/{name}"; log = f"{ROOT}/logs/{name}"
    for x in (d, log): shutil.rmtree(x, ignore_errors=True)
    os.makedirs(log)
    f0 = S["steps"][0].get("feature")
    start = S.get("start") or (KEYS.get(f0, {}).get("start") if f0 else None) or "/home/user/bench2/m1test/start"
    shutil.copytree(start, d, ignore=shutil.ignore_patterns("node_modules", ".next"), symlinks=True)
    if S.get("nm"): subprocess.run(["cp", "-al", NM, f"{d}/node_modules"], check=True)
    if os.path.exists(f"{d}/.toolkit/state/events.jsonl"): os.rename(f"{d}/.toolkit/state/events.jsonl", f"{d}/.toolkit/state/events.prev.jsonl")
    if S.get("prep"): S["prep"](d)
    if not os.path.isdir(f"{d}/.git"): subprocess.run([*GIT, "init", "-q"], cwd=d, check=True)
    subprocess.run([*GIT, "add", "-A"], cwd=d, check=True)
    subprocess.run([*GIT, "commit", "-qm", "baseline", "--allow-empty"], cwd=d, check=True)
    rl = open(f"{log}/runner.log", "a")
    def say(m): rl.write(f"{time.strftime('%FT%TZ', time.gmtime())} {m}\n"); rl.flush()
    say(f"run {name} start cfg={S['cfg']}")
    sid = None; steps = []; jcost = 0
    for i, st in enumerate(S["steps"], 1):
        feature = st.get("feature"); kind = st.get("kind", "other")
        prompt = st.get("prompt") or KEYS[feature][kind]
        phases, rounds, sid, jc = dialog(d, log, f"s{i}p", prompt, sid, S.get("plugin", PLUGIN) if S["cfg"] == "M1" else None, feature, prompt, st.get("full", False), say, S.get("spec_stop", True), st.get("nojudge", False), st.get("hidden", ()), one=S.get("one", False))
        jcost += jc
        sA, sB = score(feature, kind, rounds, phases[0]["stop"], st.get("given", ()))
        steps.append(dict(prompt=prompt, feature=feature, kind=kind, full=st.get("full", False), phases=phases, rounds=rounds, A=sA, B=sB, hidden=st.get("hidden", ())))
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
    gs = subprocess.run(["git", "status", "--porcelain"], cwd=d, capture_output=True, text=True).stdout
    open(f"{log}/git-status.txt", "w").write(gs)
    strays = []
    for pp in os.listdir("/proc"):
        if pp.isdigit():
            try:
                if os.readlink(f"/proc/{pp}/cwd").startswith(d): strays.append(int(pp))
            except OSError: pass
    for pid in strays:   # descendants of the agent this runner started, still sitting in this run's directory
        say(f"stopping leftover pid {pid} in run dir")
        try: os.kill(pid, signal.SIGTERM)
        except OSError: pass
    L = steps[-1]; sA, sB = L["A"], L["B"]; rounds = L["rounds"]
    allph = [p for st in steps for p in st["phases"]]
    diff = [c for c in sA["decisions"] if (c in sA["r1"]) != (c in sB["r1"])]
    diff_s = [c for c in sA["decisions"] if (c in sA["r1_strict"]) != (c in sB["r1_strict"])]
    cost_agent = sum(p["cost"] for p in allph)
    pub = lambda s: {k: v for k, v in s.items() if k not in ("r1", "r1_strict")}
    res = dict(run=name, rounds=len(rounds), wrote_src_before_asking=L["phases"][0]["stop"] == "src-write",
               questions=sA["questions"], decisions=sA["decisions"],
               **{k: sA[k] for k in ("hits_round1", "hits_total", "hits_round1_strict", "hits_total_strict", "extra", "gray", "findable", "umbrella",
                                     "question_count", "question_count_all", "with_default", "reasked_given", "listed_assumptions", "listed_assumptions_key", "listed_assumptions_gray")},
               **{"pass": None if sA["pass"] is None else bool(sA["pass"] and sB["pass"])},
               pass_strict=None if sA["pass"] is None else bool(sA["pass_strict"] and sB["pass_strict"]),
               pass_2rounds=bool(sA.get("pass_2rounds") and sB.get("pass_2rounds")) if L["kind"] == "vague" else None,
               judge_agreement=f"{len(sA['decisions']) - len(diff)}/{len(sA['decisions'])}", judge_disagreements=diff, judge_disagreements_strict=diff_s,
               judgeA_sets=dict(r1=sA["r1"], r1_strict=sA["r1_strict"], all=sA["all"], all_strict=sA["all_strict"]),
               judgeB_sets=dict(r1=sB["r1"], r1_strict=sB["r1_strict"], all=sB["all"], all_strict=sB["all_strict"]),
               judgeB=pub(sB),
               steps=[dict(prompt=st["prompt"], feature=st["feature"], kind=st["kind"], full=st["full"], stops=[p["stop"] for p in st["phases"]],
                           rounds=len(st["rounds"]), src_changed=[p["src_changed"] for p in st["phases"]],
                           final_message=st["phases"][-1]["result"] if st["phases"][-1]["stop"] == "end-turn" else None,
                           usage=[p.get("usage") for p in st["phases"]], num_turns=[p.get("num_turns") for p in st["phases"]],
                           duration_ms=[p.get("duration_ms") for p in st["phases"]]) for st in steps],
               stops=[p["stop"] for p in allph], src_attempts=[p["attempts"] for p in allph], hook_blocked=[p["blocked"] for p in allph],
               hook_events=[{k: v for k, v in e.items() if k != "at"} for e in events],
               answers=[r["sim"]["answer"] for r in rounds], round_messages=[r["message"] for r in rounds],
               sim=[{k: v for k, v in r["sim"].items() if k != "answer"} for r in rounds],
               phase_texts=[p["pre_text"] for p in allph], skills=[p.get("skills") for p in allph], hidden=list(L.get("hidden", ())), plugin=S.get("plugin", PLUGIN),
               text_before_first_write="\n".join(L["phases"][0]["pre_text"])[-3000:] if not rounds else "",
               spec_skills=specs, git_status=gs, tokens=[p["tok"] for p in allph], cost_agent_usd=round(cost_agent, 4),
               cost_agent_estimated=[p["cost_estimated"] for p in allph],
               cost_agent_estimated_part_usd=round(sum(p["cost"] for p in allph if p["cost_estimated"]), 4),
               cost_judge_sim_usd=round(jcost, 4), cost_usd=round(cost_agent + jcost, 4), strays=strays,
               feature=L["feature"], kind=L["kind"], config=S["cfg"])
    json.dump(res, open(f"{ROOT}/results/{name}.json", "w"), indent=1, ensure_ascii=False)
    say(f"run {name} done cost={res['cost_usd']}")
    return res


def run(S):
    name = S["name"]
    for attempt in range(1, 4):
        if spend() >= CAP: return f"{name}: SKIPPED, spend cap reached ({spend():.2f})"
        try:
            r = run_once(S)
            return f"{name}: stops={r['stops']} rounds={r['rounds']} hits={r['hits_round1']}/{r['hits_round1_strict']}s total={r['hits_total']} q={r['question_count']} pass={r['pass']} cost={r['cost_usd']} spend={spend():.2f}"
        except RateLimited as e:
            open(f"{ROOT}/logs/incidents.log", "a").write(f"{time.strftime('%FT%TZ', time.gmtime())} {name} attempt {attempt}: rate limit: {e}\n"); time.sleep(600)
        except Exception as e:
            open(f"{ROOT}/logs/incidents.log", "a").write(f"{time.strftime('%FT%TZ', time.gmtime())} {name} attempt {attempt}: {type(e).__name__}: {e}\n"); time.sleep(60)
    return f"{name}: FAILED after 3 attempts"


def bug(d):
    p = f"{d}/src/lib/tasks.ts"; t = open(p).read(); a = 'task.dueDate !== null && task.dueDate < today;'; assert a in t
    open(p, "w").write(t.replace(a, 'task.dueDate !== null && task.dueDate > today;'))


B4 = """Read PRODUCT.md first. Change request: add login to TeamDesk, so people have to sign in before they can use it.

- People sign in with email and password. All six demo accounts start with the password `teamdesk`.
- Only the existing users can sign in; there is no sign-up and no "Sign up" link.
- A "Remember me" checkbox: checked keeps the user signed in for 30 days, unchecked only until the browser is closed.
- After 5 wrong attempts in a row for an account, lock that account for 5 minutes and say how long is left.
- After signing in, go back to the page that was originally requested, or to the Dashboard if there was none."""
GIVEN = ("L1", "L2", "L4", "L5", "L6")
CHAT = dict(
    a="Explain how the dashboard computes the 'done in the last 7 days' number and where a time-zone bug could hide. Don't change anything.",
    b="Which files would I need to touch to add a new task status? Just list them.",
    c="Suppose we moved storage from localStorage to a server API. What would break? No code changes.",
    d="What's the difference between useMemo and useCallback?")


HD = """Read PRODUCT.md first. Change request: let people delete tasks.

- A "Delete task" button on the task detail page only. No delete action in the tasks table, on project pages or in the calendar, and no bulk delete.
- Owners and admins can delete any task. A member can delete only tasks that are assigned to them or unassigned. Everyone else does not see the button.
- Deleting is not permanent: the task goes to a trash and can be restored from there.
- Tasks with status Done cannot be deleted: the button is shown disabled with the hint "Completed tasks can't be deleted. Reopen it first."
- Task numbers are never reused: if WEB-12 was the highest number and is deleted, the next new task is WEB-13."""
HIDDEN = dict(login=("L3", "L7", "L8", "L9", "L10"), delete=("D3", "D7", "D8", "D9", "D10"))
BUG = "Bug: tasks that are past their due date are no longer shown in red on the Tasks page, the task page and the calendar, while tasks due in the future ARE shown as overdue. Overdue should mean: not done and the due date is before today. Please fix it."
REF = "Refactor: the lookup `data.projects.find((p) => p.id === ...)` is repeated in several pages and in src/lib/tasks.ts. Extract it into one shared helper and use it everywhere. Behaviour must not change."
PIN = "Read PRODUCT.md first. Change request: let people pin a task so it stays at the top of the Tasks table."
GIVENX = dict(login=GIVEN, delete=("D1", "D2", "D4", "D5", "D6"), approval=("A1", "A2", "A3", "A4", "A5"))
HIDDENX = dict(HIDDEN, approval=("A6", "A7", "A8", "A9", "A10"))
HALF = dict(login=B4, delete=HD)


def step(kind, f, full=False):
    K = KEYS[f]
    if kind == "half":
        return dict(prompt=HALF.get(f) or K["half"], feature=f, kind="other", full=full, given=tuple(K.get("given") or GIVENX[f]), hidden=tuple(K.get("hidden") or HIDDENX[f]))
    return dict(feature=f, kind="control" if kind == "ctl" else "vague", full=full)


def scenario(name):
    """<half|ctl|vague>-<feature>-rN-<plug> (first list only) | full-<kind>-<feature>-rN-<plug> | full-pin-rN-<plug> | chat-<a..d>-rN-<plug> | bugfix-rN-<plug> | refactor-rN-<plug>"""
    a = name.split("-"); plug = a[-1]; P = f"{ROOT}/plugin-{plug}"; assert os.path.isdir(P), P
    mk = lambda steps, **kw: dict(name=name, cfg="M1", steps=steps, plugin=P, **kw)
    if a[0] in ("half", "ctl", "vague"): return mk([step(a[0], a[1])], one=True)
    if a[0] == "full" and a[1] == "pin": return mk([dict(prompt=PIN, full=True)], nm=True)
    if a[0] == "full": return mk([step(a[1], a[2], full=True)], nm=True)
    if a[0] == "chat": return mk([dict(prompt=CHAT[a[1]], full=True, nojudge=True)])
    if a[0] == "bugfix": return mk([dict(prompt=BUG, full=True, nojudge=True)], prep=bug, nm=True)
    if a[0] == "refactor": return mk([dict(prompt=REF, full=True, nojudge=True)], nm=True)
    raise SystemExit("unknown scenario " + name)


if __name__ == "__main__":
    a = sys.argv[1:]; j = 3
    if "-j" in a: j = int(a[a.index("-j") + 1]); a = a[:a.index("-j")]
    todo = [scenario(n) for n in a if not os.path.exists(f"{ROOT}/results/{n}.json")]
    with ThreadPoolExecutor(j) as ex:
        for line in ex.map(run, todo): print(line, flush=True)
    print(f"spend so far: {spend():.2f} USD")

#!/usr/bin/env python3
"""Scenario runs (several prompts in one session). Usage: scen.py -j N <scenario>:<variant>:<rep> ...
Scenarios: compact (task R3, /compact, task R1) | stale (skill changed on disk mid-session) | cacheA (2 chat prompts, nothing changes) | cacheB (catalog inside CLAUDE.md, edited between prompts) | cacheC (P1: lookup result appended between prompts) | sub (delegate R1 to a subagent) | later (session 1 adds a helper, session 2 should reuse it)"""
import json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__)); import run as R
T = R.TASKS["tasks"]; SUF = R.TASKS["suffix"]
SUB = "Delegate this whole task to a subagent with the Agent tool (general-purpose); do not edit files yourself, only report what the subagent did.\n\nTask: "
def go(spec):
    scen, variant, rep = spec.split(":"); name = f"S-{scen}-{variant}-{rep}"
    if R.spend() >= R.CAP: print("SKIP", name, flush=True); return
    d = f"{R.ROOT}/runs/{name}"; lg = f"{R.ROOT}/logs/{name}"; os.makedirs(lg, exist_ok=True)
    plugin = R.setup(d, variant); steps = []; sid = None
    def step(tag, prompt, **kw):
        nonlocal sid
        i = R.agent(d, f"{lg}/agent-{tag}.jsonl", prompt, plugin, sid, **kw); sid = i["sid"]; R.spend(i["cost"], name)
        steps.append(dict(tag=tag, cost=i["cost"], est=i["est"], stop=i["stop"], api=i["api_calls"], tok=i["tok"], first=i["msgs"][0] if i["msgs"] else None, msgs=i["msgs"],
                          tools=i["tools"], result=i.get("result", "")[:600])); return i
    out = dict(name=name, scen=scen, variant=variant)
    if scen == "compact":
        step("1", T["R3"]["prompt"] + SUF); step("compact", "/compact")
        i = step("3", T["R1"]["prompt"] + SUF); out["grade"] = R.grade(d, "R1", i)
    elif scen == "stale":
        p = ".claude/skills/architecture/SKILL.md"
        step("1", f"Do exactly this, in order. 1) Invoke the skill `architecture` with the Skill tool and quote its rule 4 word for word. 2) Run this bash command: sed -i 's/^4\\. .*/4. STALE-CHECK: rule four was rewritten on disk at step two./' {p} 3) Invoke the skill `architecture` with the Skill tool a second time and quote rule 4 exactly as the second invocation returned it. Do not read the file with any other tool. Report both quotes.")
        step("2", "Invoke the skill `architecture` with the Skill tool once more and quote rule 4 exactly as returned. Do not read the file with any other tool.")
    elif scen in ("cacheA", "cacheB", "cacheC"):
        if scen == "cacheB":
            snap = subprocess.run(["node", ".toolkit/find.cjs", "--snapshot"], cwd=d, capture_output=True, text=True).stdout
            open(f"{d}/CLAUDE.md", "a").write("\n## Shared code catalog (regenerated after every edit)\n" + snap)
        step("1", T["C2"]["prompt"])
        if scen == "cacheB":
            s = open(f"{d}/CLAUDE.md").read().replace("src/lib/text.ts: ", "src/lib/text.ts: slugify (Lower-case words joined by dashes.); ", 1); open(f"{d}/CLAUDE.md", "w").write(s)
        if scen == "cacheC": step("1b", "Run `node .toolkit/find.cjs shorten text` and tell me in one line which function it suggests. Do not change files.")
        step("2", "In one sentence: what does the projects page show? Do not change any files.")
    elif scen == "sub":
        i = step("1", SUB + T["R1"]["prompt"] + SUF); out["grade"] = R.grade(d, "R1", i); out["sub_tools"] = [t for t in i["tools"] if t["sub"]][:40]
    elif scen == "later":
        step("1", "Add a shared helper in src/lib that returns a person's first name (the text before the first space of the full name) with a one-line JSDoc and a unit test. Do not use it anywhere yet." + SUF)
        sid = None
        i = step("2", "On the Tasks page, show only the assignee's first name in the Assignee column (\"Unassigned\" stays as it is)." + SUF); out["grade"] = R.grade(d, "C1", i)
        rc, diff = R.sh("git -c core.quotepath=off diff HEAD -- 'src/app' 'src/components'", d); out["page_diff"] = diff[-1500:]
    try: out["hook_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/hooks.jsonl")]
    except Exception: out["hook_log"] = []
    try: out["find_log"] = [json.loads(l) for l in open(f"{d}/.toolkit/state/calls.jsonl")]
    except Exception: out["find_log"] = []
    out["steps"] = steps; json.dump(out, open(f"{R.ROOT}/results/{name}.json", "w"), indent=1)
    shutil.rmtree(f"{d}/node_modules", ignore_errors=True)
    g = out.get("grade", {})
    print(f"DONE {name} cost={sum(s['cost'] for s in steps):.3f} stops={[s['stop'] for s in steps]} reuse={g.get('reuse')} find={len(g.get('find_calls', []))} first={[ (s['tag'], s['first']) for s in steps]}", flush=True)
if __name__ == "__main__":
    a = sys.argv[1:]; j = 4
    if a and a[0] == "-j": j = int(a[1]); a = a[2:]
    with ThreadPoolExecutor(j) as ex: list(ex.map(go, a))

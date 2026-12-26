#!/usr/bin/env python3
"""sessreplay.py <plugin dir> [--from R0] [--split dev] : free check. Replays, in order, the lookups that the sessions of a measured build really made (3 requests per session, same session),
against another build, with its session hook simulated (startup, then resume before each later request). Reports characters returned per session and how often the name index / placement rules are printed."""
import glob, json, os, shutil, subprocess, sys
ROOT = "/home/user/bench2/m2v3"; NM = "/home/user/bench/starter/node_modules"
a = sys.argv[1:]; plug = a[0]; src = a[a.index("--from") + 1] if "--from" in a else "R0"; split = a[a.index("--split") + 1] if "--split" in a else "dev"
d = f"{ROOT}/runs/_sess-{os.path.basename(plug.rstrip('/'))}"; shutil.rmtree(d, ignore_errors=True)
shutil.copytree(f"{ROOT}/app-large", d, ignore=shutil.ignore_patterns("node_modules", ".next", ".git"), symlinks=True); os.symlink(NM, f"{d}/node_modules")
subprocess.run(["node", f"{plug}/scripts/init.cjs", d], check=True); shutil.copy(f"{ROOT}/tasks/arch-large.v2.md", f"{d}/.toolkit/architecture.md")
hook = os.path.exists(f"{d}/.toolkit/session.cjs"); tot = []; env = {k: v for k, v in os.environ.items() if k != "TOOLKIT_SESSION"}
def fire(sid, source):
    if hook: subprocess.run(["node", ".toolkit/session.cjs"], cwd=d, input=json.dumps(dict(session_id=sid, source=source, hook_event_name="SessionStart")), text=True, env=env)
for f in sorted(glob.glob(f"{ROOT}/results/{src}-S*.json") + glob.glob(f"{ROOT}/results/{src}-T*.json")):
    u = json.load(open(f))
    if not u.get("session") or u["split"] != split: continue
    shutil.rmtree(f"{d}/.toolkit/state", ignore_errors=True); chars = 0; idx = 0; where = 0; n = 0
    for k, s in enumerate(u["steps"]):
        fire(u["name"], "startup" if k == 0 else "resume")
        for x in s["grade"]["find_log"]:
            args = ["--uses", *x["args"]] if x["mode"] == "uses" else ["--where"] if x["mode"] == "where" else ["--all"] if x["mode"] == "all" else x["args"]
            if x["mode"] == "uses": args = ["--uses", *[y for y in x["args"] if not y.startswith("-")]]
            o = subprocess.run(["node", ".toolkit/find.cjs", *args], cwd=d, capture_output=True, text=True, env=env).stdout
            chars += len(o); n += 1; idx += any(h in o for h in ("Every other exported function", "Other exported names, in case", "More exported names for these words")); where += "Where new code goes (full table" in o
    tot.append((chars, idx, where, n)); print(f"{u['name']}|lookups={n}|chars={chars}|tok~{chars//4}|index prints={idx}|placement prints={where}")
if tot: print(f"PER SESSION ({os.path.basename(plug)} on the lookups of {src}, {split}): tok~{sum(t[0] for t in tot)//len(tot)//4} index prints={sum(t[1] for t in tot)/len(tot):.2f} placement prints={sum(t[2] for t in tot)/len(tot):.2f} lookups={sum(t[3] for t in tot)/len(tot):.1f} n={len(tot)}")

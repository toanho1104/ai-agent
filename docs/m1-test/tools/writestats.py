#!/usr/bin/env python3
"""How agents actually wrote files, over every agent log of the 3 rounds: tool calls that write to src/, to a spec skill or to
questions.md, by mechanism; and whether the plugin's srcWrites() (current plugin) flags the Bash ones that write to src/."""
import json, glob, re, subprocess, collections
ROOT = "/home/user/bench2/m1test"
DEST = {"src": r"[^\s'\"]*\bsrc/", "spec": r"[^\s'\"]*\.claude/skills/spec-", "questions": r"[^\s'\"]*questions\.md"}
MECH = {
    "heredoc (cat > f <<EOF)": r"cat\s*>>?\s*['\"]?{d}[^\n]*<<",
    "echo/printf > f": r"(?:echo|printf)\b[^\n]*?>>?\s*['\"]?{d}",
    "tee": r"\btee\s+(?:-a\s+)?['\"]?{d}",
    "sed -i": r"\bsed\s+(?:-\w+\s+)*-\w*i[^\n]*?\s['\"]?{d}",
    "perl -i": r"\bperl\s+-\w*i[^\n]*?\s['\"]?{d}",
    "cp / mv": r"(?:^|[;&\n]\s*)(?:cp|mv)\s[^\n;&]*\s['\"]?{d}[^\s]*\s*(?:$|[;&\n])",
    "rm": r"(?:^|[;&\n]\s*)rm\s[^\n;&]*{d}",
    "mkdir (only)": r"(?:^|[;&\n]\s*)mkdir\s[^\n;&]*{d}",
    "git apply/checkout/restore": r"\bgit\s+(?:apply|checkout|restore|stash\s+pop)[^\n;&]*{d}",
}
C = collections.Counter(); S = collections.Counter(); missed = []; logs = 0
def mechs(cmd):
    out = collections.defaultdict(set)
    for w, d in DEST.items():
        for m, pat in MECH.items():
            if re.search(pat.replace("{d}", d), cmd): out[w].add(m)
        if re.search(r"writeFile|write_text|\.write\(|open\([^)]*['\"][wa]", cmd) and re.search(r"['\"`]" + d, cmd) and re.search(r"\b(python3?|node)\b", cmd): out[w].add("inline python/node script")
    for w in out:
        if len(out[w]) > 1: out[w].discard("mkdir (only)")
    return out
for f in glob.glob(f"{ROOT}/logs/*/agent-*.jsonl"):
    logs += 1; d = f"{ROOT}/runs/" + f.split("/")[-2]
    for l in open(f):
        try: e = json.loads(l)
        except Exception: continue
        if e.get("type") != "assistant": continue
        for c in e["message"].get("content", []):
            if c.get("type") != "tool_use": continue
            name, inp = c["name"], c.get("input", {})
            if name in ("Write", "Edit", "MultiEdit"):
                p = str(inp.get("file_path", "")); w = "src" if "/src/" in p else "spec" if "/spec-" in p else "questions" if "questions.md" in p else None
                if w: C[(w, name + " tool")] += 1
            elif name == "Bash":
                S["bash calls"] += 1; cmd = str(inp.get("command", "")); ms = mechs(cmd)
                for w, ks in ms.items():
                    for k in ks: C[(w, "Bash: " + k)] += 1
                if "src" in ms and ms["src"] != {"mkdir (only)"}:
                    r = subprocess.run(["node", f"{ROOT}/tools/srcwrites.cjs", d], input=json.dumps({"tool_name": "Bash", "tool_input": inp}), capture_output=True, text=True)
                    hit = r.stdout.strip() not in ("", "[]"); S["bash commands writing src: flagged by srcWrites" if hit else "bash commands writing src: NOT flagged"] += 1
                    if not hit: missed.append((f.split("/")[-2], sorted(ms["src"]), cmd[:200].replace("\n", " / ")))
                    S["bash commands writing src"] += 1
                    if "questions" in ms: S["one command: questions.md + src"] += 1
                    if "spec" in ms: S["one command: spec + src"] += 1
                    S[f"src files per command: {'1' if len(re.findall(DEST['src'], cmd)) <= 1 else '2+'} path mentions"] += 1
                if "questions" in ms and "spec" in ms: S["one command: questions.md + spec"] += 1
print("agent logs:", logs)
for w in ("src", "spec", "questions"):
    tot = sum(n for (ww, k), n in C.items() if ww == w); print(f"\n== tool calls writing {w}: {tot}")
    for (ww, k), n in sorted(C.items(), key=lambda x: -x[1]):
        if ww == w: print(f"  {k}: {n} ({100*n/tot:.0f}%)")
print(); [print(k, v) for k, v in sorted(S.items())]
print("\nnot flagged:"); [print(" ", m) for m in missed]

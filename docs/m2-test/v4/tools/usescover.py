#!/usr/bin/env python3
"""usescover.py <replay dir> [--split dev|test] : free check of `--uses`. For every 'change a shared helper' task: which of the exports that the hidden test imports (the places a change can break)
are named, by export name or by file, in the output of `--uses <fn>`? Also the size of that output."""
import json, re, subprocess, sys
ROOT = "/home/user/bench2/m2v4"; d = sys.argv[1]; split = sys.argv[sys.argv.index("--split") + 1] if "--split" in sys.argv else "dev"
T = json.load(open(f"{ROOT}/tasks/tasks.json"))["tasks"]; tot = [0, 0, 0]
for k, t in T.items():
    if t.get("kind") != "modify" or t.get("split") != split or k.startswith("T"): continue
    h = open(f"{ROOT}/tasks/hidden/{t['hidden']}").read()
    imps = [(n.strip().split(" as ")[0], f) for names, f in re.findall(r"import \{([^}]+)\} from \"([^\"]+)\"", h) for n in names.split(",") if n.strip()]
    imps = [(n, f) for n, f in imps if f.startswith(("@/lib", "@/components", "../../scripts", "@/app")) and n != t["fn"] and not n[0].isupper() or (f.startswith("@/components"))]
    o = subprocess.run(["node", ".toolkit/find.cjs", "--uses", t["fn"]], cwd=d, capture_output=True, text=True).stdout
    miss = [n for n, f in imps if not re.search(r"(?<![\w$])" + re.escape(n) + r"(?![\w$])", o) and f.replace("@/", "").replace("../../", "") not in o]
    tot[0] += len(imps); tot[1] += len(imps) - len(miss); tot[2] += len(o)
    print(f"{k}|{t['fn']}|places the hidden test exercises: {len(imps)}|named by --uses: {len(imps)-len(miss)}|missed: {miss}|chars: {len(o)}")
print(f"TOTAL ({split}): named {tot[1]}/{tot[0]}, chars {tot[2]}, tok~{tot[2]//4}")

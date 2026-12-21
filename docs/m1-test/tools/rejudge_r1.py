#!/usr/bin/env python3
"""Re-grade the six round-1 M1 vague question messages with the round-2 judge (adds the strict column). Two independent gradings."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import m1run2 as M
out = {}
os.makedirs(f"{M.ROOT}/logs/rejudge-r1", exist_ok=True)
for f in ("login", "comments", "export"):
    for r in (1, 2):
        n = f"{f}-vague-M1-r{r}"; res = json.load(open(f"{M.ROOT}/results/{n}.json")); msg = res["round_messages"][0]
        js = [M.judge(f, M.KEYS[f]["vague"], msg, f"{M.ROOT}/logs/rejudge-r1/{n}-{k}.json") for k in "ab"]
        o = {}
        for k, j in zip("AB", js):
            o[k] = dict(r1=sorted({c for q in j["questions"] for c in q["matches"]}), strict=sorted({c for q in j["questions"] for c in q["strict_matches"]}),
                        extra=sum(q["class"] in ("extra", "umbrella", "findable") for q in j["questions"]), gray=sum(q["class"] == "gray" for q in j["questions"]), q=len(j["questions"]))
        out[n] = o; print(n, o, flush=True)
json.dump(out, open(f"{M.ROOT}/results/_r1_strict.json", "w"), indent=1)
print("spend", M.spend())

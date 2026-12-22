#!/usr/bin/env python3
"""Adds find_log / find_tok (exact size of each lookup answer, from .toolkit/state/calls.jsonl) to results that were graded before the grader recorded them."""
import glob, json, os
ROOT = "/home/user/bench2/m2v2"
for app in ("large", "small"):
    for p in glob.glob(f"{ROOT}/results/{app}/*.json"):
        r = json.load(open(p)); g = r.get("grade")
        if not g or "find_log" in g: continue
        try: g["find_log"] = [json.loads(l) for l in open(f"{ROOT}/runs/{app}-{r['name']}/.toolkit/state/calls.jsonl")]
        except Exception: g["find_log"] = []
        g["find_tok"] = sum(x.get("chars", 0) for x in g["find_log"]) // 4; json.dump(r, open(p, "w"), indent=1)

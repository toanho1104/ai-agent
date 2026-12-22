#!/usr/bin/env python3
"""Cheap probes: what context window and auto-compact threshold does `claude -p --model sonnet` use under different env settings? One short turn each."""
import sys, os, json, re
sys.path.insert(0, os.path.dirname(__file__)); import sess as S
from concurrent.futures import ThreadPoolExecutor
CASES = {
 "inherit": ("inherit", ()),
 "default": ("default", ()),
 "no1m": ({"CLAUDE_CODE_DISABLE_1M_CONTEXT": "1"}, ()),
 "low": ({"CLAUDE_CODE_AUTO_COMPACT_WINDOW": "100000", "CLAUDE_AUTOCOMPACT_PCT_OVERRIDE": "30"}, ()),
 "flag200": ("default", ("--autocompact", "200000")),
}
def go(k):
    mode, extra = CASES[k]
    s = S.Session(f"probe-{k}", "V3", mode, extra)
    i = s.ask("hi", "Reply with the single word ok.", budget="0.3", timeout=200)
    dbg = open(i and s.turns[-1]["log"] + ".debug").read() if os.path.exists(s.turns[-1]["log"] + ".debug") else ""
    lines = [l[:400] for l in dbg.split("\n") if re.search(r"compact|context window|effectiveWindow|1m", l, re.I)]
    s.save(debug_lines=lines[:40]); s.cleanup()
    print(k, "window", i.get("context_window"), "model", i.get("model"), "\n  " + "\n  ".join(lines[:12]), flush=True)
if __name__ == "__main__":
    with ThreadPoolExecutor(3) as ex: list(ex.map(go, sys.argv[1:] or list(CASES)))

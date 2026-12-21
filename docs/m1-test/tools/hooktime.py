#!/usr/bin/env python3
"""Median wall time of each M1 hook script, 20 calls each, outside claude (includes node start-up)."""
import json, os, shutil, statistics, subprocess, time
P = "/home/user/bench2/m1test/plugin/scripts"; D = "/home/user/bench2/m1test/tools/hooktime-tmp"
shutil.rmtree(D, ignore_errors=True); os.makedirs(f"{D}/src"); subprocess.run(["git", "init", "-q"], cwd=D)
env = {**os.environ, "CLAUDE_PROJECT_DIR": D}
cases = {
 "session-start.cjs": {"session_id": "t", "source": "startup"},
 "prompt-submit.cjs": {"session_id": "t", "prompt": "add login"},
 "pre-tool.cjs (Bash, no src)": {"session_id": "t", "tool_name": "Bash", "tool_input": {"command": "ls src"}},
 "pre-tool.cjs (Write src, blocked)": {"session_id": "t", "tool_name": "Write", "tool_input": {"file_path": f"{D}/src/a.ts", "content": "x"}},
 "stop.cjs": {"session_id": "t"},
}
base = []
for _ in range(20):
    t = time.perf_counter(); subprocess.run(["node", "-e", "0"]); base.append(1000 * (time.perf_counter() - t))
print(f"node start-up alone: {statistics.median(base):.0f} ms")
for name, inp in cases.items():
    ms = []
    for _ in range(20):
        t = time.perf_counter(); subprocess.run(["node", f"{P}/{name.split(' ')[0]}"], input=json.dumps(inp), text=True, capture_output=True, env=env, cwd=D)
        ms.append(1000 * (time.perf_counter() - t))
    print(f"{name}: median {statistics.median(ms):.0f} ms (min {min(ms):.0f}, max {max(ms):.0f})")
shutil.rmtree(D)

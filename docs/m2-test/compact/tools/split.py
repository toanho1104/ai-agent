#!/usr/bin/env python3
"""split.py <bundle> <destroot>: bundle has lines '=== relative/path' followed by file content."""
import os, sys
dest = sys.argv[2]; cur = None; buf = []; n = 0
def flush():
    global n
    if cur is None: return
    p = os.path.join(dest, cur); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write("".join(buf).rstrip("\n") + "\n"); n += 1
for line in open(sys.argv[1]):
    if line.startswith("=== "): flush(); cur = line[4:].strip(); buf = []
    else: buf.append(line)
flush(); print("wrote", n, "files")

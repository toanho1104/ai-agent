#!/usr/bin/env bash
# Đo kích thước (bytes, ~tokens = bytes/4) các phần của superpowers đã cài ở .claude/
# Chạy từ gốc worktree: bash analysis/measure-superpowers.sh
set -euo pipefail
root=${1:-.claude}
echo "== SessionStart injection (chạy hook thật)"
out=$(CLAUDE_PLUGIN_ROOT="$PWD/$root" bash "$root/hooks/run-hook.cmd" session-start </dev/null)
n=$(printf '%s' "$out" | python3 -I -c 'import json,sys;print(len(json.load(sys.stdin)["hookSpecificOutput"]["additionalContext"].encode()))')
echo "additionalContext: $n bytes ~ $((n/4)) tokens"
echo "== Frontmatter (name+description) mỗi skill — phần luôn nằm trong danh sách skill"
tot=0
for f in "$root"/skills/*/SKILL.md; do
  b=$(awk '/^---$/{c++;next} c==1' "$f" | wc -c); tot=$((tot+b))
  printf '%-45s %5d bytes\n' "$(basename "$(dirname "$f")")" "$b"
done
echo "tổng frontmatter: $tot bytes ~ $((tot/4)) tokens"
echo "== Thân skill + file phụ (nạp khi dùng)"
find "$root/skills" -name '*.md' -print0 | sort -z | while IFS= read -r -d '' f; do
  b=$(wc -c <"$f"); printf '%-75s %6d bytes ~%5d tok\n' "${f#$root/skills/}" "$b" $((b/4))
done

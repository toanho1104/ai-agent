# Báo cáo arm D: graphify (Claude Code, Sonnet)

## 1. Setup (không tính token)
- `graphify --version` = 0.9.130 (khớp clone 08d047a, không cần upgrade).
- `cp -a starter arms/D`, xoá `.next`.
- `graphify install --project --platform claude` -> `.claude/skills/graphify/` (SKILL.md + references), `.claude/settings.json` (hook PreToolUse `graphify hook-guard search` cho Bash|Grep, `hook-guard read` cho Read|Glob, SessionStart matcher `compact`), và đăng ký vào **AGENTS.md** (không tạo CLAUDE.md). Theo mã nguồn graphify (`_claude_instructions_file`), khi chỉ có AGENTS.md thì Claude Code đọc AGENTS.md nên nó ghi vào đó; khối Next.js gốc còn nguyên, khối graphify được nối thêm (đã kiểm tra bằng git diff).
- Build graph: `graphify extract . --code-only` (0.98 s, 22 file code, 164 node, 299 cạnh, 9 community) rồi `graphify cluster-only . --no-label --no-viz` (0.65 s, tạo GRAPH_REPORT.md). Không dùng LLM.
- Hook giữ graph tươi: `graphify hook install` (post-commit, post-checkout, post-merge, post-rewrite + merge driver trong .gitattributes). Đã kiểm chứng trong bản clone tạm: commit 1 file mới -> hook rebuild nền, `graphify def zzHookProbe` tìm thấy ngay (166 node).
- Không bỏ qua bước nào. Không đổi ~/.claude (bỏ qua bước dọn theo yêu cầu).
- Commit setup `bench: setup D`, tag `bench-start`. graphify-out/ bị .gitignore (không commit).

## 2. Timeline
1 lượt chạy duy nhất (run-1), 15:54:44Z -> 16:06:03Z (11.3 phút), không rate-limit, không continuation, checks lần đầu pass cả 4 (typecheck, lint, test, build).

## 3. Metrics
| Mục | Giá trị |
|---|---|
| input_tokens | 58 |
| cache_creation | 130,984 |
| cache_read | 2,683,653 |
| output | 95,992 |
| Tổng | 2,910,687 |
| Cost | $1.7523 |
| Turns / api messages | 29 / 29 |
| Thời gian | 11.3 phút |
| Subagent transcripts | 0 |

Tool calls: chỉ `Bash` x28 (không có Read/Edit/Write/Grep; agent ghi file bằng heredoc và python).

## 4. Bằng chứng dùng graphify
- **Số lệnh graphify agent chạy: 0** (không `graphify query/def/callers/update` nào trong 28 lệnh Bash).
- **Hook nudge**: 28 lượt hook PreToolUse chạy (đều thành công); **5 lần** có additionalContext nhắc "dùng `graphify query`" (trên lệnh Bash dạng cat/ls/grep). Agent không phản ứng với nudge.
- Graph có tươi không: agent không chạy `graphify update`; hook post-commit chạy sau commit duy nhất của agent. Sau run `graphify def setNowForTests` (symbol agent tạo) trả đúng file:line nên graph khớp mã cuối (lưu ý: tôi có chạy `graphify update .` thủ công sau run, nên không tách được hoàn toàn phần do hook). Trong lúc chạy graph không được cập nhật (chỉ 1 commit ở cuối) nên các truy vấn giữa chừng sẽ cũ.
- Plan/spec files: không. Skill invoked: 0.
- Lý do khả dĩ không dùng graphify: starter nhỏ (22 file, SPEC/DESIGN đọc thẳng), agent chọn đọc toàn bộ bằng `cat` ngay từ đầu; graph chỉ chứa code starter, không có gì để hỏi về code mới. Prompt vẫn yêu cầu dùng graphify nhưng không thực thi.

## 5. Code stats (so với bench-start)
- 60 file thay đổi (56 thêm, 4 sửa), +3335/-7 dòng; 1 commit của agent; NOTES.md có.
- LOC thêm: app 886, components 1103, lib 915, tests 403.
- 11 file test mới; `npx vitest run`: 52 test pass.
- Dependency mới: không.
- Checks: typecheck, lint, test, build đều PASS (xem checks-final.txt).

## 6. Screenshots (screenshots/, 19 ảnh + D-console.json)
`next start -p 3104`, 14 route đều HTTP 200, errors console rỗng. Đã xem dashboard, board, calendar: giao diện đúng design system, sạch, không vỡ layout. Điểm quan sát: bảng board của project Website Redesign chỉ có cột "In progress" (12 task), các cột còn lại 0; dashboard "Done in last 7 days" = 0. Có vẻ do công thức seed của starter chia status theo `(i*3+n)%4` (không phải do agent), cần đối chiếu với arm khác. Bộ lọc board hiển thị dạng khối lớn xếp dọc, hơi chiếm chỗ. Ghi chú agent: không có test UI/E2E, DnD chỉ HTML5.

## 7. Caveats
- Run rất nhanh/rẻ ($1.75) vì agent viết rất gọn, một lần commit; so với arm khác cần xem độ phủ 30 tính năng (NOTES.md khai báo đủ, chưa kiểm từng tính năng).
- Agent chạy `pkill -f "next-server"` trong lúc dọn dev server của nó: có thể đã giết server next của arm khác chạy song song (cần kiểm tra các arm khác nếu bất thường).
- Hook rebuild ghi chung log `/root/.cache/graphify-rebuild.log` với arm F.
- Kết luận arm D: graphify được cài đúng và hook nudge hoạt động, nhưng với repo nhỏ agent bỏ qua hoàn toàn, nên đo được chi phí "nudge" ~0 và lợi ích ~0.

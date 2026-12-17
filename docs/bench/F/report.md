# Báo cáo arm F: ponytail + superpowers + graphify + Vercel skills (kết hợp tất cả)

## 1. Setup (không tính token)
- `cp -a starter arms/F`, xóa `.next`.
- `graphify install --project --platform claude` -> tạo `.claude/skills/graphify/` (+ references), `.claude/settings.json` (hook PreToolUse `graphify hook-guard search|read`, SessionStart compact), và thêm block graphify vào **AGENTS.md** (starter không có CLAUDE.md nên CLI không tạo CLAUDE.md; nội dung AGENTS.md gốc được giữ).
- `graphify extract . --code-only`: 4.5 s (22 file, 164 node, 299 edge, 9 community). `graphify cluster-only .`: 3.7 s (tạo GRAPH_REPORT.md, graph.html). Tổng ~8 s.
- `graphify hook install` (git hook post-commit/checkout/merge/rewrite, README khuyến nghị) -> graph tự rebuild AST sau mỗi commit. `graphify-out/` đã nằm trong .gitignore của starter (không commit).
- Copy `skills/react-best-practices` và `skills/composition-patterns` từ agent-skills vào `.claude/skills/` (không có .zip).
- ponytail và superpowers nạp bằng `--plugin-dir` (không cài vào ~/.claude).
- Commit `bench: setup F`, tag `bench-start`.
- Probe (thư mục scratch, 1 lần headless với đủ cấu hình): thấy hook SessionStart của ponytail (6.2 KB: "PONYTAIL MODE ACTIVE level: full") và superpowers (7.9 KB: nội dung using-superpowers) chạy; skills liệt kê đủ `ponytail:*` (7), `superpowers:*` (14), `composition-patterns`, `react-best-practices`, `graphify`; plugin version ponytail 5.4.0, superpowers 7.1.0.
- **Lưu ý graphify block:** probe cho thấy model KHÔNG thấy block graphify, vì block nằm trong AGENTS.md mà Claude Code không tự nạp (chỉ nạp CLAUDE.md). Prompt-F nói "see CLAUDE.md" nhưng file không tồn tại. Giống cách setup D (không có CLAUDE.md), nên giữ nguyên. Graphify vẫn được kích hoạt nhờ prompt + skill + hook-guard.
- Context luôn bật của tổ hợp: hook output ~14.2 KB (~3.5k token) + mô tả skills; probe: cache_creation 9.4k + cache_read 15.1k = ~24.5k token input ở lượt đầu (chưa có baseline A để trừ).

## 2. Timeline
- Lệnh chạy: run-arm.sh với 2 `--plugin-dir`. 1 lần chạy (run-1), không rate limit, không continuation; checks lần 1 đã PASS cả 4. Bắt đầu 15:54:49Z, xong 16:19:54Z (~25 phút thực).
- Phiên chính chỉ có 3 turn "kết quả" ở mức message nhưng file jsonl có 12 result event (mỗi lần subagent nền hoàn thành sẽ đánh thức phiên chính).

## 3. Metrics (metrics.py, đã dedupe theo message id, gồm 10 subagent transcript)
| Loại | Token |
|---|---|
| input | 328 |
| cache_creation | 636,024 |
| cache_read | 8,628,511 |
| output | 190,307 |
| **Tổng** | **9,455,170** |

- api messages 163 (sonnet-5-5: 136, **opus-5-5: 27**). Opus xuất hiện vì agent "Whole-branch code review" được orchestrator đặt model=opus (xem caveat).
- Chi phí: `total_cost_usd` trong result chỉ 5.09 USD (có vẻ chỉ phiên chính). Số "cost_usd 61.05" trong metrics.json là tổng cộng dồn sai 12 result event, đừng dùng. Ước tính tự tính từ token (giá list sonnet 3/3.75/0.3/15, opus 5/6.25/0.5/25): sonnet ~6.7 USD + opus ~1.9 USD = **~8.6 USD** (ước tính).
- `duration_min 3.6` trong metrics.json cũng chỉ là tổng duration các result; thời gian thực ~25 phút.
- Tool calls (cả phiên chính + subagent): Bash 134 (120 trong subagent), Agent 10, Skill 4, Read 1, ReadNotifications 3, Monitor 1, SendMessage 1.

## 4. Bằng chứng sử dụng từng thư viện
**superpowers (dùng mạnh):**
- Skill tool: `superpowers:brainstorming`, `superpowers:writing-plans`, `superpowers:subagent-driven-development`, `superpowers:requesting-code-review` (đều ở phiên chính). Không gọi `test-driven-development` / `verification-before-completion` qua Skill tool (có thể nằm trong prompt subagent).
- Subagent: 10 Agent call: 7 implementer theo task (Task 1..7), 1 review Task 1, 1 whole-branch review (opus), 1 fix wave. Task 2..7 chỉ được whole-branch review, không review riêng (agent tự nêu).
- Tài liệu: `docs/superpowers/specs/2026-12-17-teamdesk-design.md` (35 dòng), `docs/superpowers/plans/2026-12-17-teamdesk.md` (61 dòng), `.superpowers/sdd/.../task-N-report.md`, NOTES.md (18 dòng). Làm trên branch `teamdesk-build`.

**graphify (dùng nhẹ):**
- Lệnh trong toàn bộ transcript: `graphify update` 9, `outline` 4, `query` 2, `graph` 1 (tên "graph" xuất hiện trong lệnh khác). Chủ yếu là `graphify update .` sau mỗi task; chỉ ~6 lệnh truy vấn (outline/query). Không dùng callers/path/explain. Skill `graphify` không được gọi qua Skill tool. Git hook cũng chạy rebuild nền khi commit.

**ponytail:**
- Hook SessionStart chạy (kiểm chứng trong probe và 79-84 lần xuất hiện chuỗi "ponytail" mỗi transcript subagent, tức context được tiêm vào cả subagent). Không gọi skill `ponytail:*` nào qua Skill tool.
- Output kiểu ponytail: báo cáo cuối của subagent kết thúc bằng dòng "Not checked / Skipped / Risks" (vd "Not checked: Markdown.tsx has no render test...", "Skipped: the test files and store.test.ts. Biggest risk: ..."), và báo cáo cuối phiên chính cũng kết bằng "I only checked the UI by reading code..." Đây khớp quy tắc "end your reply with what you skipped or did not check". Không thể tách bạch hoàn toàn với tác động của superpowers (reports đòi hỏi tương tự).

**Vercel skills (react-best-practices, composition-patterns):**
- Được liệt kê, nhưng KHÔNG gọi qua Skill tool và không có Read file SKILL.md của chúng trong phiên chính (1 Read/Bash chạm `.claude/skills`, không rõ đích). Tên skill xuất hiện 5-7 lần mỗi transcript chỉ do danh sách skill/prompt. Bằng chứng áp dụng thực tế: yếu. Có dấu hiệu agent làm theo mẫu composition (nhiều component nhỏ), nhưng không chứng minh được.

## 5. Xung đột giữa các thư viện (quan sát)
- ponytail "viết ít nhất" vs superpowers "brainstorm -> spec -> plan -> TDD -> review từng task": kết quả là quy trình superpowers thắng ở cấp phiên chính (design doc + plan được viết đủ), nhưng plan/spec rất ngắn (35 và 61 dòng cho 30 tính năng), cho thấy ponytail ép nén tài liệu; code app khá gọn (~4.1k LOC, xem dưới) và chỉ 93 test.
- Review: superpowers yêu cầu review sau mỗi task, thực tế chỉ review Task 1 riêng, còn lại review gộp cuối: giảm quy trình so với thiết kế gốc, có thể do ponytail hoặc do chi phí. Không chứng minh được nguyên nhân.
- Hook superpowers ("EXTREMELY_IMPORTANT, phải dùng skill") và ponytail ("lazy senior developer") cùng được tiêm: hai hệ chỉ dẫn độc lập, tổng ~3.5k token luôn bật cho phiên chính và từng subagent (11 transcript => nhân 11 lần).
- graphify hook-guard (PreToolUse trên Bash/Grep/Read/Glob) và prompt "dùng graph trước khi đọc file": agent hầu như bỏ qua truy vấn graph (repo nhỏ, subagent đọc trực tiếp).
- Opus: superpowers `requesting-code-review` làm orchestrator chọn model=opus cho reviewer, vượt khỏi `--model sonnet` của benchmark (27 message opus, ~1.9 USD ước tính). Cần nêu khi so sánh các arm.

## 6. Code stats (so với bench-start)
- 97 file thay đổi: 93 thêm, 3 sửa, 1 xóa; +4,356 / -11 dòng (loại package-lock, graphify-out, .claude).
- LOC (không tính test): src/app 270, src/components 2,708, src/lib 1,075. Test: 12 file test trong src (gồm seed.test.ts của starter), ~796 dòng test mới; `vitest run`: **93 test pass**.
- Dependency mới: không có (package.json không đổi).
- Commit của agent: 13 trên bench-start..HEAD (branch teamdesk-build, rồi commit cuối của runner). NOTES.md: có. graphify-out không bị commit (0 file).

## 7. Checks
typecheck PASS, lint PASS, test PASS (93), build PASS (checks-final.txt). Build ra 16 route.

## 8. Screenshots (19 ảnh, `screenshots/`; mọi route HTTP 200, console không lỗi)
Đã xem 01 dashboard, 04 board, 06 task detail. Quan sát:
- Dashboard: biểu đồ "Completed tasks last 14 days" chỉ có 4 cột, to, dồn bên trái, dải ngày 04/12-17/12 lệch (nhìn như lỗi tỷ lệ trục); "Done last 7 days = 0" trong khi biểu đồ có cột; mọi cột cao 1.
- Board: cả 12 task nằm cột "In progress", To do/Review/Done = 0 (có vẻ sai so với seed hoặc ngày dữ liệu; nghi lỗi dữ liệu/bộ lọc). Bộ lọc xếp dọc chiếm nhiều chỗ; mỗi card có hàng nút "To do/Review/Done/Up/Down" thay vì kéo thả đẹp mắt. Nhìn chung bám DESIGN (màu, thẻ, badge).
- Task detail: bố cục sạch, đủ trường, labels chưa chọn mờ; ổn.
- Chưa xem 3 ảnh còn lại ở mức chi tiết; agent tự thừa nhận không kiểm tra drag-drop, popover, menu mobile, tương phản dark-mode bằng trình duyệt.

## 9. Lỗi đã biết do chính agent báo (chưa sửa)
Dừng timer khi dự án lưu trữ làm mất thời gian; import không kiểm tra id trùng/tham chiếu; thông báo của task đã xóa dẫn tới trang not-found.

## 10. Caveats
- 1 lần chạy mỗi arm, phương sai lớn. Số cost trong metrics.json không đáng tin (xem mục 3). Cả opus lẫn sonnet bị trộn. Context lúc bắt đầu của F không có baseline A trong báo cáo này.
- `~/.claude`: skip dọn theo chỉ đạo. File không phải transcript đang có: `.ponytail-active`, `.ponytail-statusline-nudged`, `ponytail-modes/`, `ponytail-statusline.sh`, (cùng các file khác như `rm-guard`, `.last-cleanup` không phải của arm này). Một số có từ trước/arm B tạo song song, không phân biệt được chắc chắn.

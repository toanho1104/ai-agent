# Báo cáo arm B: ponytail (plugin Claude Code, nạp bằng `--plugin-dir`)

## 1. Setup (không tính token)
- `cp -a /home/user/bench/starter /home/user/bench/arms/B`, xóa `.next`, commit `a0464ed` (allow-empty) và tag `bench-start`. Không thêm file nào vào repo của arm.
- Cách cài theo docs (INSTALL.md): `/plugin marketplace add DietrichGebert/ponytail` rồi `/plugin install ponytail@ponytail`. Bản không tương tác dùng ở đây: `--plugin-dir /tmp/claude-0/s/369106252233/scratchpad/refs/ponytail` (commit c018488, plugin version 5.4.0).
- Mức mặc định `full`, "active every session", không đổi level (đúng như docs của cài mới). Không đặt `PONYTAIL_DEFAULT_MODE` hay config.
- Kiểm tra trong scratch dir (không phải thư mục arm): chạy `claude -p` với `--setting-sources project --plugin-dir <ponytail>`; SessionStart hook inject "PONYTAIL MODE ACTIVE — level: full ..." (đã trích lại đúng nguyên văn bộ luật). Trong log run thật cũng có `SessionStart:startup` x2, `UserPromptSubmit` x2 và chuỗi "PONYTAIL MODE ACTIVE" xuất hiện 2 lần; init liệt kê 7 skill `ponytail:*`.
- Những gì `--plugin-dir` KHÔNG tái tạo: (a) band UI (docs nói không hiển thị với `claude -p` nên headless dù sao cũng không có); (b) nudge cài statusline vào `~/.claude/settings.json` (bị bỏ vì `--setting-sources project`); (c) cơ chế marketplace/cập nhật. Hook, skill, inject mỗi prompt và inject vào subagent đều hoạt động.
- File ponytail thấy trong `~/.claude` (không dọn theo override, parent dọn): `.ponytail-active`, `.ponytail-statusline-nudged`, `ponytail-modes/`, `ponytail-statusline.sh`; `~/.config/ponytail/` rỗng. Các file này có từ 15:50, tức trước run của B (cùng lúc arm F cũng dùng ponytail), nên không tách riêng được phần do B tạo.

## 2. Timeline
- 15:54:18Z start, run-1 kết thúc 16:03:17Z (khoảng 9 phút), checks 4/4 PASS ngay lần đầu, DONE 16:03:41Z.
- Không rate limit, không continuation, không vòng fix checks. 1 invocation.

## 3. Metrics (metrics.py)
| Chỉ số | Giá trị |
|---|---|
| input_tokens | 46 |
| cache_creation | 118.034 |
| cache_read | 1.891.854 |
| output_tokens | 83.371 |
| Tổng | 2.093.305 |
| Cost | $1,4951 |
| Turns | 24 |
| API messages | 23 |
| Thời gian | 8,9 phút |
| Subagent transcripts | 0 |
| Model | claude-sonnet-5-5 |

## 4. Tool calls
Bash 22 (+1 `bash`). Không có Write/Edit/Read: agent ghi toàn bộ file bằng heredoc qua Bash. Không Skill, không Task/Agent.

## 5. Bằng chứng dùng thư viện
- Hook ponytail đã inject luật (xem trên). Agent không gọi skill `ponytail:*` nào, không spawn subagent, không tạo plan/spec file.
- Hiệu ứng thấy được là gián tiếp: code ngắn gọn, `NOTES.md` 23 dòng, "Known gaps" nêu rõ những gì bỏ qua (đúng tinh thần "end with what you skipped"), không thêm dependency.

## 6. Code stats (bench-start..HEAD)
- 43 file đổi (40 file mới), +2.772 / -8 dòng. src/app 18 file +1.160; src/components 9 file +690; src/lib 15 file +899 (gồm test lib).
- Test: 4 file (`src/app/pages.test.tsx`, `src/app/task-page.test.tsx`, `src/lib/dates.test.ts`, `src/lib/lib.test.ts`), 43 test pass.
- Dependency mới: không. Commit bởi agent: 3 (cộng 1 commit cuối của runner). NOTES.md: có.

## 7. Checks
typecheck, lint, test, build: tất cả PASS (xem `checks-final.txt`).

## 8. Screenshot (19 ảnh trong `screenshots/`, build bằng `next start -p 3102`)
Gồm dashboard, projects, project, board, tasks, task detail, my tasks, calendar, team, activity, reports, settings, labels, data, dashboard dark, board dark, command palette, new task, mobile. Cả 14 route trả 200, `errors` rỗng (`B-console.json`). Đã xem dashboard, board, reports: giao diện sạch, dùng đúng design system.
- Điều có vẻ "hỏng": board có To do 0, Review 0, Done 0, 12 task đều In progress; dashboard "Done in last 7 days = 0"; reports 0% hoàn thành. Nguyên nhân là seed của starter (`src/data/seed.ts`: `statuses[(i*3+n)%4]` với `n=i+1` luôn ra 1 = in_progress), không phải lỗi của agent. Seed này chung cho mọi arm, nên ảnh hưởng đều.
- Board dùng nút/select di chuyển trên mỗi card (thêm kéo thả); bộ lọc trên board xếp dọc, hơi thô.

## 9. Caveats
- Một run duy nhất, không lặp; cost và thời gian thấp nhưng chưa rõ bao nhiêu do ponytail so với do prompt/seed.
- Agent tự ghi nhận: không test E2E trình duyệt, kéo thả chưa kiểm thử thật; chỉ có smoke test jsdom.
- Band UI không có trong headless.

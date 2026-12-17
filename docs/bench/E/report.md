# Báo cáo Arm E: agent thường + Vercel skills (react-best-practices, composition-patterns)

## 1. Setup (không tính token)
- `cp -a /home/user/bench/starter /home/user/bench/arms/E`, xóa `.next`.
- README của vercel-labs/agent-skills ghi cài bằng `npx skills add vercel-labs/agent-skills` (cài cả bộ skill). Em cài thủ công đúng kết quả tương đương theo yêu cầu: `cp -a skills/react-best-practices skills/composition-patterns .claude/skills/` (đầy đủ rules/, README.md, REFERENCE.md, metadata.json; không copy .zip). Bỏ qua: `npx skills add` (tương tác, và sẽ cài thêm skill không dùng).
- Commit `bench: setup E`, tag `bench-start` (78dfa82). 90 file skill.
- Xác minh: `claude -p --setting-sources project` chạy từ bản copy ở scratch dir liệt kê `react-best-practices` và `composition-patterns` trong danh sách skill.
- Kích thước (bytes/4): react-best-practices SKILL.md ~1.813 token, cả folder ~57.600 token; composition-patterns SKILL.md ~722 token, cả folder ~12.586 token. Tổng SKILL.md ~2.535; tổng folder ~70.200.
- Prompt: base + "Follow the project skills installed in .claude/skills ...". Không có cờ claude thêm.
- ~/.claude: không dọn (theo override). File không phải transcript: backups/, ponytail-modes, ponytail-statusline.sh, rm-guard, user-prompt-submit-reply-reminder.py, stop-hook-git-check.sh, session-start-setup-script-failure.sh, skills/ (synced), launcher-settings.json, policy-limits*, remote-settings*.

## 2. Timeline
Một run duy nhất (15:54Z đến 16:07Z), không rate limit, không continuation, không lần fix-check nào (checks pass ngay lần đầu). Sau đó runner commit trạng thái cuối.

## 3. Metrics
| Chỉ số | Giá trị |
|---|---|
| input_tokens | 74 |
| cache_creation | 150.984 |
| cache_read | 3.982.530 |
| output_tokens | 113.703 |
| Tổng token | 4.247.291 |
| Cost | $2,14 |
| Turns | 40 |
| Thời lượng | 13,2 phút |
| API messages | 37 |
| Subagent transcripts | 0 |

Tool calls: Bash 35, Write 2, Read 2 (agent viết phần lớn code bằng heredoc qua Bash).

## 4. Bằng chứng dùng skill
- Skill tool: 0 lần. Subagent: 0.
- Có đúng 1 lệnh Bash đụng tới skills: `cat .claude/skills/*/SKILL.md | head -80; ls .claude/skills/*` (đọc phần đầu 2 SKILL.md, liệt kê thư mục). Không file rule nào trong rules/ được đọc (0 lần). Tức là skill gần như chỉ được "liếc" một lần; ảnh hưởng thực tế rất nhỏ. NOTES.md không nhắc skill.
- Không có file plan/spec nào được tạo (chỉ NOTES.md).

## 5. Code stats (so với bench-start)
- 54 file thay đổi, +3.874 / -10 dòng. App 1.143, components 1.448, lib 1.256 (gồm cả test trong lib), NOTES.md 27.
- 5 file test (286 dòng), 32 test pass (có thêm seed.test.ts của starter). Không có test UI.
- Dependency mới: không. 6 commit tổng (4 của agent + setup + starter), NOTES.md có.
- Checks: typecheck, lint, test, build đều PASS (`checks-final.txt`).

## 6. Screenshots (screenshots/, 19 ảnh + E-console.json)
Build chạy `next start -p 3105`; 14 route đều 200, console không lỗi. Đã xem dashboard, board, reports: bố cục đúng design system, sidebar/topbar đầy đủ, dark mode và mobile có ảnh. Nhận xét: board hiển thị 12 task đều ở cột In progress, các cột còn lại 0 (do seed + tính năng lọc/hiển thị, có thể là dữ liệu seed hoặc lỗi map status, chưa kiểm chứng); dashboard "Done in last 7 days" = 0 trong khi biểu đồ có 4 cột ở ngày 05-07 (nhất quán với mốc 7 ngày). Biểu đồ dashboard rất lớn, tỉ lệ hơi thô. Reports chỉ là bảng, không biểu đồ.

## 7. Caveats
- Một lần chạy mỗi arm, không có lặp lại nên không rút ra kết luận thống kê.
- Skill gần như không được dùng, nên arm E thực chất ~ arm A cộng ~2,5k token mô tả skill; chênh lệch kết quả chủ yếu là nhiễu.
- Số "app/components/lib" tính theo thư mục cấp 2 của src.

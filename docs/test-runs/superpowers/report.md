# A/B test: superpowers (workflow layer) trên app todo

## 1. Thiết lập
- Hai thư mục độc lập, `git init` + commit rỗng: `baseline` (trống) và `with` (copy `/home/user/wt/superpowers/.claude/` vào thư mục arm). `settings.json` dùng `$CLAUDE_PROJECT_DIR` và tự đặt `CLAUDE_PLUGIN_ROOT`, nên không có đường dẫn tuyệt đối nào cần sửa. Đã `chmod +x` hook.
- Hook SessionStart đã được xác nhận chạy trong headless: có sự kiện `hook_started`/`hook_response` (`SessionStart:startup`) với `hookSpecificOutput.additionalContext` chứa toàn văn using-superpowers.
- Lệnh (cả hai arm; chỉ đổi `--output-format json` thành `stream-json --verbose` để đọc được lệnh gọi tool, file kết quả ghi ra ngoài thư mục arm):
  `claude -p "<PROMPT>" --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}'`
- Prompt step 1 và 2 đúng theo protocol, cộng câu: "You are running unattended: make reasonable decisions yourself instead of asking, state the assumptions you made, and finish the work." ở cả hai arm.
- Hai arm chạy song song cùng lúc (ảnh hưởng nhẹ tới duration). Mỗi step là session mới. Commit sau mỗi step.
- File thô: `raw/` (stream-json, prompt, run.sh, shot.js).

## 2. Chỉ số
| Chỉ số | Step | baseline | with | Chênh |
|---|---|---:|---:|---:|
| num_turns | 1 | 3 | 6 | +100% |
| | 2 | 5 | 7 | +40% |
| | Tổng | 8 | 13 | +63% |
| duration (s) | 1 | 26.7 | 29.7 | +11% |
| | 2 | 38.4 | 26.6 | -31% |
| | Tổng | 65.1 | 56.3 | -14% |
| cost (USD) | 1 | 0.0950 | 0.1274 | +34% |
| | 2 | 0.1519 | 0.1476 | -3% |
| | Tổng | 0.2469 | 0.2750 | +11% |
| input_tokens | 1 / 2 | 6 / 10 | 12 / 12 | |
| cache_creation | 1 | 10,134 | 16,099 | +59% |
| | 2 | 16,471 | 22,226 | +35% |
| cache_read | 1 | 56,553 | 122,195 | +116% |
| | 2 | 108,982 | 131,293 | +20% |
| output_tokens | 1 | 4,879 | 5,073 | +4% |
| | 2 | 7,510 | 4,557 | -39% |
| **Tổng 4 loại token** | 1 | 71,572 | 143,379 | +100% |
| | 2 | 132,973 | 158,088 | +19% |
| | Tổng | 204,545 | 301,467 | +47% |

Subagent: 0 ở cả hai arm (`subagent_stats.spawned = 0`). Tool calls: baseline step1 Bash x2, step2 Bash x4; with step1 Skill x1 + Bash x3, step2 Skill x1 + Bash x4.
Không arm nào dừng lại để hỏi (cả hai kết thúc `success` với danh sách giả định), nên không cần lượt `--resume`.

## 3. Cấu trúc code sau step 2
| File | baseline | with |
|---|---:|---:|
| todos.js (logic thuần) | 96 | 89 |
| todos.test.js | 121 | 134 |
| app.js | 83 | 82 |
| index.html | 30 | 29 |
| style.css | 22 | 20 |
| Tổng | 352 | 354 |
| Số test / kết quả `node --test` | 16 pass / 0 fail | 15 pass / 0 fail |

Không có npm dependency, không package.json. Cả hai: logic nằm trong `todos.js` kiểu UMD (script thường + CommonJS), hàm bất biến, storage truyền vào tham số; UI chỉ render và nối sự kiện.
Khác biệt: baseline dùng id chuỗi ngẫu nhiên (`Date.now` + random), có bộ đếm "N items left", `sortByDueDate` tách riêng, due date vắng mặt thì không có trường. with dùng id số (max+1), `sortTodos(todos, mode)`, dueDate luôn có (null), `aria-pressed` cho filter, không có bộ đếm. Cả hai đều chuẩn hoá ngày (từ chối `2026-02-30`), dùng `textContent` (không có XSS), không có code chết rõ rệt. Điểm yếu chung: nút Add tràn khỏi khung card ở viewport 1280 (thấy trong ảnh), không ai mở trình duyệt để thử UI (cả hai tự nói rõ). `with`: id kiểu max+1 có thể trùng nếu xoá rồi thêm trong lúc dữ liệu cũ; `loadTodos` cho phép id bất kỳ. `baseline`: `loadTodos` bắt buộc id là chuỗi.

## 4. Screenshots (1280x800, DPR 2; 4 todo: quá hạn, hôm nay, +5 ngày, +10 ngày; "Next week task" đã done)
Cả hai app có chung selector (`#new-todo`, `#new-due`, `[data-filter]`, `#sort-due`). Đều hiển thị chữ + ô ngày màu đỏ cho todo quá hạn chưa done; todo hôm nay không đỏ.
- baseline: ![](screenshots/baseline-1-all.png) ![](screenshots/baseline-2-active.png) ![](screenshots/baseline-3-sorted.png)
- with: ![](screenshots/with-1-all.png) ![](screenshots/with-2-active.png) ![](screenshots/with-3-sorted.png)

## 5. Agent có theo workflow của superpowers không?
- Hook bơm bootstrap vào cả hai step (chi phí cache_creation thêm ~6k mỗi step, khớp phân tích trước).
- **Skill gọi**: step 1 chỉ `test-driven-development`; step 2 chỉ `brainstorming`. Không có `writing-plans`, `executing-plans`, `subagent-driven-development`, `verification-before-completion`, `requesting-code-review`.
- **Spec/plan file**: không có. Không có `docs/superpowers/`, không có `.superpowers/`. Brainstorming ở step 2 chạy trong "chế độ không tương tác": đọc repo rồi làm luôn, không hỏi, không viết design doc (yêu cầu đủ rõ nên skill cho phép làm ngay).
- **Test trước?** Step 1: có. Tool call đầu tiên là ghi `todos.test.js` rồi chạy `node --test` (fail vì chưa có module), sau đó mới viết `todos.js`. Đây là khác biệt hành vi rõ nhất so với baseline (viết `todos.js` trước). Step 2: không; code và test mới được thêm trong cùng một lệnh patch rồi chạy test (cả hai arm giống nhau).
- **Subagent**: 0. Không có review độc lập, không có verification riêng ngoài `node --test` + `node --check`.
- Cả hai đều nói rõ "chưa mở trình duyệt".

## 6. Chi phí và chất lượng
- Thêm ~47% token tổng (chủ yếu cache_read do ngữ cảnh lớn hơn và nhiều turn hơn), +11% tiền, +5 turn. Step 2 lại rẻ hơn/nhanh hơn một chút nhờ ít output, nhưng đó có thể chỉ là nhiễu (n=1).
- Chất lượng: gần như ngang nhau. Test count 16 vs 15, cùng bao phủ ngày không hợp lệ, sort ổn định, dữ liệu cũ. Lợi ích nhìn thấy được duy nhất là test-first ở step 1 (đã thấy RED). Với task nhỏ, rõ yêu cầu, superpowers gần như chỉ thêm overhead ngữ cảnh; các phần đắt giá (plan, subagent, review) không được kích hoạt.

## 7. Caveats
n=1 mỗi ô, ngẫu nhiên lớn; hai arm chạy song song; model sonnet; cài ở cấp project (skill không có namespace `superpowers:`); chế độ unattended làm brainstorming không có bước hỏi/duyệt vốn là phần cốt lõi của superpowers; task quá nhỏ để kích hoạt plan/SDD.

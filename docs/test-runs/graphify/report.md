# Báo cáo A/B: graphify (code knowledge graph) trên dự án todo web app

## 1. Thiết lập
- Hai arm, mỗi arm một thư mục mới + `git init` + commit rỗng: `.../runs/graphify/baseline` và `.../runs/graphify/with`.
- `with`: copy `CLAUDE.md` (1 704 B) + `.claude/` (settings.json hook, `.claude/CLAUDE.md` 226 B, skill graphify 52 KB + references) từ `/home/user/wt/graphify`. Hook dùng lệnh `graphify hook-guard ...` (không có đường dẫn tuyệt đối, không cần sửa). graphify CLI chưa cài sẵn nên đã `uv tool install graphifyy` (PATH thêm `/root/.local/bin` cho cả hai arm).
- Lệnh chạy (cả hai arm, mỗi bước là session mới, chạy song song hai arm):
  `claude -p "<PROMPT>" --model sonnet --output-format json|stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}'`
  Bước 1 dùng `json`; bước 2 dùng `stream-json --verbose` ở CẢ HAI arm (để đếm tool call), lấy event `result` cuối làm metric.
- Giữa bước 1 và 2 ở arm `with`: `graphify extract . --code-only` (0.476 s wall; 7 file code, 29 node, 43 edge, 7 community) rồi `graphify cluster-only . --no-label` (0.306 s). Không tính vào token.
- Screenshot: Playwright Chromium, viewport 1280x800, DSF 2, `file://` với cờ `--allow-file-access-from-files` (cả hai app dùng ES module, nếu không có cờ này `file://` bị chặn).

## 2. Metrics
| Bước | Arm | turns | duration_ms | cost USD | input | cache_create | cache_read | output | TỔNG token |
|---|---|---|---|---|---|---|---|---|---|
| 1 | baseline | 3 | 25 635 | 0.0932 | 6 | 9 968 | 56 325 | 4 772 | 71 071 |
| 1 | with | 4 | 23 738 | 0.0860 | 8 | 9 471 | 78 763 | 4 020 | 92 262 |
| 2 | baseline | 4 | 22 804 | 0.0993 | 8 | 12 492 | 81 271 | 4 119 | 97 890 |
| 2 | with | 4 | 27 179 | 0.1189 | 8 | 15 516 | 83 686 | 4 841 | 104 051 |
| Tổng | baseline | 7 | 48 439 | 0.1925 | 14 | 22 460 | 137 596 | 8 891 | 168 961 |
| Tổng | with | 8 | 50 917 | 0.2049 | 16 | 24 987 | 162 449 | 8 861 | 196 313 |

Chênh lệch `with` so với baseline: bước 1 tổng token +29.8% (cost -7.7%); bước 2 +6.3% (cost +19.7%); tổng +16.2% token, +6.4% cost, +5.1% thời gian, +1 turn. Output token gần như bằng nhau (-0.3%). Chênh chủ yếu ở cache_read (context cố định lớn hơn: CLAUDE.md + danh sách skill + hook). Subagent: 0 ở mọi lần chạy. Tool call bước 2: cả hai arm đúng 3 Bash.

## 3. Agent có dùng graph ở bước 2 không?
**Không.** Bằng chứng (stream-json bước 2, arm `with`):
1. 3 tool call đều là Bash: (a) `git ls-files | head -50 && ls graphify-out 2>/dev/null` (có nhìn thấy graphify-out nhưng không hỏi graph), (b) `cat CLAUDE.md package.json app.js todos.js todos.test.js index.html style.css` (đọc thẳng toàn bộ source), (c) script python sửa file + chạy test.
2. Không có lệnh `graphify query/explain/callers/...` nào, kể cả `graphify update .` sau khi sửa code (CLAUDE.md yêu cầu) -- bước 1 thì có chạy `graphify update .`, bước 2 thì không (graph cũ dần; graphify-out thay đổi trong commit step2 là do hook/cache, không do agent gọi update).
3. Hook nudge PreToolUse có bắn 1 lần (ở lệnh `cat ...`): ~560 ký tự gợi ý `graphify explain "app.js"` kèm 5 node. Agent bỏ qua. Hai lần PreToolUse khác không in gì.
Kích thước text luôn bật: CLAUDE.md 1 704 B + `.claude/CLAUDE.md` 226 B (~480 token); mô tả skill nằm trong danh sách skill; SKILL.md 52 KB chỉ nạp khi gọi `/graphify` (không gọi). Hook nudge: ~0.5 KB mỗi lần bắn (có ngân sách, không bắn mọi lần).
**Kết luận trung thực:** dự án chỉ ~330-370 LOC trong 4 file nhỏ; agent đọc hết bằng 1 lệnh `cat` (vài nghìn token), graph không có gì rút ngắn được. Chi phí cố định (text luôn bật, hook) làm tổng token tăng ~16% mà không có lợi ích. Dự án quá nhỏ để graph có ích; cần thử trên repo lớn (hàng trăm file) mới đánh giá được. Bước 1 còn bị cộng thêm lượt `graphify update .` do CLAUDE.md (thêm 1 turn).

## 4. Cấu trúc code sau bước 2 (đã chạy `node --test` tự kiểm)
| | baseline | with |
|---|---|---|
| File | index.html 29, style.css 25, app.js 78, todos.js 101, test/todos.test.js 134, package.json | index.html 28, style.css 21, app.js 80, todos.js 85, todos.test.js 120 (gốc), package.json (`{"type":"module"}`) |
| Tổng LOC | 367 | 334 |
| Test | 17 pass / 0 fail | 14 pass / 0 fail |
| npm deps | 0 | 0 |
- Cả hai tách logic thuần (`todos.js`) khỏi UI (`app.js`), render bằng `textContent`/DOM API (không innerHTML, không XSS), validate ngày YYYY-MM-DD giống hệt nhau (gần như cùng code `normalizeDueDate`, `todayString`, `isOverdue`).
- Baseline: id chuỗi duy nhất (timestamp+counter+random), `saveTodos` bọc try/catch trả boolean, có test ở thư mục `test/`, có bộ đếm "N items left", `addTodo(todos,text,dueDate,id)` thứ tự tham số hợp lý, schema luôn có `dueDate: null`.
- With: id là `Date.now()+Math.random()` (số thực, có thể trùng rất hiếm), `saveTodos` không try/catch (localStorage đầy/bị chặn sẽ ném lỗi), `addTodo(todos,text,id,dueDate)` nên UI phải gọi `addTodo(todos,input,undefined,due)` (xấu), không có bộ đếm; ưu điểm: `sortTodos(list, 'created'|'due')` mở rộng được, aria-label cho checkbox.
- Nút Add tràn nhẹ ra ngoài card ở cả hai app (thấy trong screenshot) do hàng form thêm ô date; hai app trông gần như giống nhau. Không có bug chức năng; screenshot xác nhận màu đỏ cho todo quá hạn, lọc Active, sort theo ngày đúng ở cả hai.
- Cả hai dùng ES module nên không mở được bằng `file://` thông thường (tác nhân đều ghi chú cần http server) -- lỗi giống nhau ở hai arm.
- Nhận xét: khác biệt chất lượng nhỏ, có vẻ do ngẫu nhiên hơn là do graphify.

## 5. Screenshot
Thư mục `screenshots/`: ![](screenshots/baseline-1-all.png) ![](screenshots/baseline-2-active.png) ![](screenshots/baseline-3-sorted.png) ![](screenshots/with-1-all.png) ![](screenshots/with-2-active.png) ![](screenshots/with-3-sorted.png)
(Kịch bản: 4 todo -- quá khứ -3 ngày, hôm nay, +2 ngày (đánh dấu done), +5 ngày; 1 = tất cả, 2 = Active, 3 = tất cả + sort theo ngày.)

## 6. Lưu ý / hạn chế
- n=1, ngẫu nhiên lớn (số turn 3-4, khác biệt token chủ yếu từ context cố định và một lượt `graphify update`).
- Bước 1 ở `with` chưa có graph khi bắt đầu; agent tự chạy `graphify update .` (tính vào token bước 1). Sau đó vẫn chạy `extract --code-only` theo quy trình.
- `graphify-out/` bị commit trong git của arm `with` (chỉ để theo dõi), KHÔNG có trong `code/with/`. Raw output: `*-step1.json`, `*-step2.stream.json` trong thư mục này; code ở `code/baseline`, `code/with`.

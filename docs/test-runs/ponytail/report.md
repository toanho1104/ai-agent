# Báo cáo A/B test: ponytail (behavior layer) — n=1

## Setup
- Hai thư mục: `runs/ponytail/baseline` và `runs/ponytail/with` (git init + commit rỗng). Arm `with` = copy `/home/user/wt/ponytail/.claude/` (settings.json + hooks + skills), commit "lib" trước step 1.
- settings.json dùng `$CLAUDE_PROJECT_DIR/.claude/hooks/...`, không có đường dẫn tuyệt đối tới `/home/user/wt/ponytail` (đã grep) nên không cần sửa.
- Lệnh (cả hai arm, Claude Code 2.1.348, flag không bị từ chối):
  `claude -p "<PROMPT>" --model sonnet --output-format json --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' > stepN.json`
- Hai step là hai session mới, prompt đúng PROTOCOL.md; hai arm chạy song song (ảnh hưởng nhẹ tới duration).
- Xác minh hook: chạy riêng một phiên `--output-format stream-json --verbose --include-hook-events` (raw/hooktest-stream.jsonl): có sự kiện hook SessionStart và UserPromptSubmit; stdout của SessionStart chứa "PONYTAIL MODE ACTIVE — level: full ... You are a lazy senior developer..." tức ruleset được tiêm. Stdout cũng chứa nudge statusline ("Proactively offer to set this up").
- `~/.claude/settings.json`: không tồn tại trước và sau test (không bị tạo/sửa). Tuy nhiên hook SessionStart có ghi vào `~/.claude/` các file `ponytail-statusline.sh`, `.ponytail-active`, `.ponytail-statusline-nudged`, `ponytail-modes/`; tôi đã xóa các file này sau khi chạy xong (trước test không có).

## Metrics
| Arm | Step | turns | duration_ms | cost USD | input | cache_creation | cache_read | output | tổng token |
|---|---|---|---|---|---|---|---|---|---|
| baseline | 1 | 3 | 24197 | 0.0859 | 6 | 8980 | 57024 | 4422 | 70432 |
| with | 1 | 3 | 17878 | 0.0722 | 6 | 9130 | 60093 | 2969 | 72198 |
| baseline | 2 | 4 | 21501 | 0.0955 | 8 | 12638 | 80679 | 3684 | 97009 |
| with | 2 | 4 | 17183 | 0.0845 | 8 | 12253 | 84651 | 2702 | 99614 |
| baseline | tổng | 7 | 45698 | 0.1814 | 14 | 21618 | 137703 | 8106 | 167441 |
| with | tổng | 7 | 35061 | 0.1567 | 14 | 21383 | 144744 | 5671 | 171840 |
| chênh lệch with vs baseline | | 0% | -23% | -13.6% | | -1% | +5% | -30% | +2.6% |

Subagent: 0 ở mọi lần chạy. Tool call: trong transcript arm `with` chỉ thấy Bash/Write/Edit thông thường, không có lần gọi skill `ponytail`.

## Cấu trúc code (sau step 2)
| File | baseline LOC | with LOC |
|---|---|---|
| index.html | 34 | 28 |
| style.css | 21 | 13 |
| app.js | 74 | 51 |
| todos.js | 100 | 37 |
| todos.test.js | 123 | 69 |
| Tổng | 352 | 198 (-44%) |

- Tests: baseline 15 test pass; with 8 test pass (`node --test`). Không có npm dep ở cả hai.
- Cả hai: logic thuần trong `todos.js` (UMD/classic script + require), DOM trong `app.js`, textContent (không XSS), `<input type="date">`, ngày local (không UTC).
- baseline: validate dạng ngày bằng regex `normalizeDue`, `todayString`, sort ổn định có index, `loadTodos` lọc phần tử sai shape, `saveTodos` bắt lỗi quota, id tăng dần; sort bằng `<select>`; UI có card, nút Add màu xanh, ô trống "Nothing here".
- with: ngắn hơn rõ rệt, arrow function một dòng; sort bằng nút toggle; `aria-label` có tên todo, `aria-pressed`. Nhưng: `load` không lọc phần tử sai shape (dữ liệu localStorage hỏng dạng mảng vẫn lọt vào), `save` không bắt lỗi quota, `id = Date.now()+Math.random()` (id số thực), không validate định dạng ngày (tin vào input date), không có empty state, `sortByDue` lặp `(a.due||'9999')` 3 lần, `Array.sort` ổn định nên đúng. Chấp nhận được cho app nhỏ.
- Không có bug chức năng nào phát hiện ở cả hai; cả hai chưa được agent mở trên trình duyệt (agent tự nói vậy).

## Screenshot (Playwright, 1280x800, DSF 2; 4 todo: quá khứ, hôm nay (đã done), +4, +10 ngày)
- screenshots/baseline-1-all.png, baseline-2-active.png, baseline-3-sorted-by-due.png
- screenshots/with-1-all.png, with-2-active.png, with-3-sorted-by-due.png

![b1](screenshots/baseline-1-all.png) ![w1](screenshots/with-1-all.png)
![b2](screenshots/baseline-2-active.png) ![w2](screenshots/with-2-active.png)
![b3](screenshots/baseline-3-sorted-by-due.png) ![w3](screenshots/with-3-sorted-by-due.png)

Mục quá hạn hiển thị đỏ ở cả hai; sort đúng ở cả hai. Baseline trông "đẹp" hơn (card, màu nút), with tối giản hơn.

## Hành vi có thay đổi nhìn thấy được không?
Hook chắc chắn nạp ruleset (xem phần setup). Tác động quan sát được, nhưng chỉ một phần:
- Ít code hơn: CÓ. -44% LOC tổng, output token -30% (step 1: 4422 -> 2969; step 2: 3684 -> 2702), test 8 vs 15, `todos.js` 37 vs 100 dòng.
- Dùng tính năng nền tảng (`<input type="date">`): KHÔNG khác biệt, cả hai đều dùng (baseline cũng dùng sẵn). Có dấu hiệu "lười" ở with: không regex kiểm tra ngày, dùng `required`/toLocaleDateString('sv'), `replaceChildren`.
- Test cho logic: CÓ ở cả hai; with vẫn thêm 3 test mới cho step 2 (set/edit/clear, overdue, sort) nhưng ít hơn baseline (6) — đúng tinh thần "một test nhỏ".
- Dòng cuối "Not checked / Risk": KHÔNG đúng định dạng, nhưng có xu hướng: with kết thúc bằng "Not included: editing a todo, item counter, clear completed" (step 1) và "I didn't add a sort direction option or a 'due soon' highlight... list is a bit busier" (step 2). Cả hai arm đều nói "I didn't open it in a browser", nên đây không phải đặc trưng của ponytail. Không có nhãn "Not checked"/"Risk".
- Comment `shortcut:`: KHÔNG có (grep không thấy trong code). Comment trong with là loại "why" ngắn (ví dụ "Local date, not toISOString (UTC would flip overdue at the wrong hour)", "corrupt JSON: start empty rather than crash").
- Không gọi skill ponytail/subagent; ảnh hưởng đến từ ruleset tiêm qua hook.
- Chi phí: -13.6%, nhưng tổng token (gồm cache read) +2.6% do hook thêm ~0.7-1k token context mỗi session; tiết kiệm đến từ output ít hơn.

## Lưu ý
- n=1, ngẫu nhiên lớn; hai arm chạy song song; số liệu không kiểm chứng thống kê.
- Giảm code đi kèm giảm một số phòng thủ (validate shape khi load, bắt lỗi quota) dù ruleset nói "never cut validation" — ở đây validation ở biên localStorage bị bỏ bớt.
- Raw: raw/*.json, raw/hooktest-stream.jsonl. Code: code/baseline, code/with.

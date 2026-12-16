# Báo cáo tổng hợp: graphify · ponytail · superpowers

Ngày 16/12/2026. Mục tiêu: chọn phần nào của mỗi thư viện đưa vào tool `ai-agent` trước. Đây không phải gộp ba thư viện lại. Mỗi thư viện giữ một tầng:

- **graphify**: tầng ngữ cảnh.
- **ponytail**: tầng hành vi.
- **superpowers**: tầng quy trình.

Báo cáo chi tiết từng thư viện (có trích file:dòng, lệnh đã chạy, output mẫu):

- [graphify.md](graphify.md): nhánh `analyze/graphify`, bản `graphifyy` 0.9.130, commit upstream `27692dd`.
- [ponytail.md](ponytail.md): nhánh `analyze/ponytail`, commit upstream `c018488`.
- [superpowers.md](superpowers.md): nhánh `analyze/superpowers`, v7.1.0, commit upstream `522986d`.

Mỗi nhánh `analyze/*` chứa đúng những file mà việc cài thư viện đó thêm vào một dự án, kèm thư mục `analysis/`.

**Quy ước số liệu.** Số token là ước lượng `bytes/4`, không dùng tokenizer thật. Mục "Đã kiểm" là do chúng ta chạy và đo; mục "Tác giả tự công bố" là chưa kiểm lại.

---

## 1. Kết luận ngắn

1. **Cả ba đều có lõi nhỏ bọc trong lớp vỏ lớn.**
   - graphify: lõi là các lệnh tra cứu ngắn (10–450 token mỗi câu). Vỏ là skill 52 KB, MCP server và phần phân tích tài liệu bằng LLM.
   - ponytail: lõi là một prompt khoảng 715 token. Vỏ là band, level và adapter cho 15 agent.
   - superpowers: lõi là vài script và lược đồ plan. Vỏ là khoảng 28–35k token văn bản quy trình cho một lượt feature.
   - Hướng đi: **lấy lõi, bỏ vỏ**.
2. **Mỗi thư viện chỉ giải một trong hai vấn đề gốc.**
   - graphify giải vấn đề (1): agent quét cả repo.
   - ponytail và superpowers giải vấn đề (2): agent bịa hoặc làm ẩu.
   - Hai thư viện sau còn **làm vấn đề (1) nặng thêm**: ponytail bắt grep mọi caller, brainstorming của superpowers khuyến khích đọc nhiều. Vì vậy tầng ngữ cảnh phải cài trước để hai tầng kia "nhìn" rẻ.
3. **Điểm chung đáng học nhất là cơ chế, không phải văn bản.**
   - Hook có ngân sách số lần nhắc (graphify).
   - Tiêm lại rule sau compact và vào subagent (ponytail).
   - Script làm cổng chặn: chỉ ghi "xong" khi test pass (superpowers).
   - Những thứ này tốn khoảng 0 token prompt mà chặn được lỗi thật. Ngược lại, văn xuôi chống lách luật ("Iron Law", "luật 1%", bảng rationalization) chiếm 20–30% mỗi skill và nên thay bằng hook hoặc script.
4. **Benchmark của cả ba đều là tác giả tự đo**, và đều có điểm yếu: cỡ mẫu nhỏ, cùng một model, judge cùng hãng, dữ liệu thô không công khai. Chỉ nên coi là định hướng. Tool của chúng ta cần bộ đo riêng từ đầu.

---

## 2. So sánh nhanh

| | graphify | ponytail | superpowers |
|---|---|---|---|
| Tầng | Ngữ cảnh | Hành vi | Quy trình |
| Giải vấn đề gốc | (1) quét repo | (2) làm ẩu, viết thừa | (2) bịa, báo xong khi chưa xong |
| Lõi thật sự | `extract --code-only` + lệnh tra ngắn + `affected` | Prompt ~715 token: thang chọn giải pháp, never-cut, test, dòng rủi ro | `task-done`, `task-brief`, lược đồ plan, ledger, reviewer cuối |
| Luôn nạp (đã đo) | ~430 (block CLAUDE.md) + hook nhắc ~220/lần, tối đa 5 lần | ~715 lúc mở phiên, +764 mỗi subagent; tổng ~1.2–1.7k | ~1.6k (hook ~850 + mô tả 15 skill ~740) |
| Nạp khi gọi | 10–450/lệnh tra; `query` ~1.7k; skill 13k | review/audit 1.3–2.1k | Một feature đầy đủ ~28–35k văn bản quy trình, 2N+4 subagent |
| Đã kiểm | Build 10.7 s trên 75k LOC; `update` 2.5 s; tra cứu đúng khi đối chiếu `rg` | Chạy hook với payload mẫu; `--selftest` benchmark pass | `claude -p`: tự gọi brainstorming cho feature, bỏ qua cho việc nhỏ; script chạy đúng |
| Tác giả tự công bố | ERPNext 70.8→82.0% (n=6) | −53% code, −26% cost (1 model, 5 run, Bash tắt) | 10 task ≈ 13.4M token, $11.67, 44 phút |
| Phụ thuộc | Python, 207 MB | Node (hook) | Bash/Node (script) |

---

## 3. Điểm ăn tiền của từng thư viện

### graphify, tầng ngữ cảnh
- **Lệnh tra ngắn** (`def`, `callers`, `callees`, `chain`, `importers`, `outline`): mỗi lệnh 10–450 token trong khoảng 0.15 s. Thay cho việc grep rồi đọc nguyên file (10–20k token).
- **`affected`**: tính phạm vi ảnh hưởng trước khi sửa, khoảng 200 token. Chặn lỗi sửa sót chỗ.
- **Hook nhắc có ngân sách**: tối đa 5 lần mỗi agent, im lặng nếu vừa tra trong 30 phút, reset sau compact (`cli.py:1299`). Đây là cách rẻ nhất để đổi thói quen grep của agent, trần khoảng 1.2k token mỗi phiên.
- **Tất định, không LLM** với code. 98% edge là `EXTRACTED`, `update` theo từng phần chỉ mất khoảng 2.5 s.

### ponytail, tầng hành vi
- **Thang chọn giải pháp**: bỏ > dùng lại code repo > stdlib > dependency có sẵn > code mới tối thiểu.
- **Danh sách never-cut**: validation, xử lý mất dữ liệu, bảo mật, accessibility. Đây là thứ giữ cho "viết ít" không thành "viết ẩu".
- **Dòng cuối "Not checked · Risk"**: rẻ nhất và chống bịa trực tiếp nhất.
- **Hai hook**: SessionStart với matcher `compact` để rule sống sót qua compact, và SubagentStart để subagent cũng nhận rule.

### superpowers, tầng quy trình
- **`task-done`**: chạy test và chỉ ghi "xong" khi exit 0. Cổng chặn tất định, khoảng 0 token.
- **Lược đồ plan**: Files / **Interfaces** (chữ ký chính xác) / Global Constraints / bước có `Expected:`, không viết thân hàm. Chặn việc đoán tên và kiểu giữa các task.
- **`task-brief`**: người thực thi chỉ nhận header plan cộng một task, không bao giờ đọc cả plan.
- **Ledger trên đĩa**: không mất tiến độ khi tràn ngữ cảnh.
- **Có bằng chứng mới nói xong**, kèm **TDD rút gọn** với bước bắt buộc thấy test fail đúng lý do.
- **Reviewer với ngữ cảnh mới** ở cuối nhánh, nhận diff qua file (`review-package`).

---

## 4. Những gì bỏ (giai đoạn đầu)

| Thư viện | Bỏ | Lý do |
|---|---|---|
| graphify | Skill `/graphify` 52 KB, MCP server (2.3k token schema luôn nạp), phân tích tài liệu/PDF/video bằng LLM, đặt tên community, export HTML/wiki/Neo4j, PR triage | Tốn token hoặc LLM, ngoài mục tiêu; CLI qua Bash rẻ hơn |
| ponytail | Level lite/full/ultra (chỉ khác một dòng), band/board/statusline, task-to-pr, gain/help, adapter 15 agent, codebase map | Không vào ngữ cảnh hoặc trùng tầng khác; graphify làm bản đồ tốt hơn |
| ponytail | **Lời nhắc agent tự sửa `~/.claude/settings.json`** lúc mở phiên | Rule không nên bảo agent tự đổi cấu hình của người dùng |
| superpowers | Bootstrap "luật 1%" và `<EXTREMELY_IMPORTANT>` (~850 token luôn nạp) | Ép gọi skill thừa; thay bằng router ngắn |
| superpowers | Skill git worktree và finishing (~5k), visual companion, writing-skills, diagnosing | Thao tác model đã biết, hoặc ngoài phạm vi |
| superpowers | SDD đầy đủ (implementer + reviewer mỗi task) như mặc định | Đắt nhất; chỉ dùng cho feature lớn hoặc rủi ro |

---

## 5. Lộ trình đưa vào tool

Nguyên tắc: **ngân sách luôn nạp ≤ ~1k token** cho cả ba tầng cộng lại. Mọi thứ khác chỉ nạp theo cỡ việc. Tính khoảng, chưa đo:
- graphify ~150
- ponytail ~110–290
- router quy trình ~200–300

Như vậy còn dư so với chỉ một mình superpowers (~1.6k) hoặc ponytail (~1.2–1.7k).

### Giai đoạn 1: làm trước (mỗi phần khoảng 0.5–2 ngày)

| # | Phần | Tầng | Dùng lại hay tự viết |
|---|---|---|---|
| 1 | Bọc graphify `extract --code-only` + lệnh tra ngắn + `affected` | Ngữ cảnh | Dùng graphify làm dependency |
| 2 | Rule "graph trước, `rg` bù chỗ thiếu" (~150 token) | Ngữ cảnh | Tự viết |
| 3 | Hook nhắc có ngân sách (ban đầu dùng `graphify hook-guard`) | Ngữ cảnh | Dùng lại, sau tự viết mỏng |
| 4 | Rule hành vi rút gọn (bản A ~290 / bản B ~110 token, xem [ponytail.md](ponytail.md#bản-rule-rút-gọn-đề-xuất)), có thêm câu "không khẳng định cái chưa chạy hoặc chưa đọc" | Hành vi | Tự viết |
| 5 | Hook SessionStart(compact) + SubagentStart tiêm lại rule và một dòng "đọc ledger" | Hành vi + quy trình | Tự viết (~20 dòng) |
| 6 | `task-done` + `task-brief` + ledger | Quy trình | Dùng lại script (MIT) |
| 7 | Lược đồ plan rút gọn (~600–800 token, bản gốc 2.6k) + luật "có bằng chứng mới nói xong" (~200) + TDD rút gọn (~300) | Quy trình | Tự viết |

### Giai đoạn 2: làm sớm
- Tự động `graphify update` sau Edit/Write (PostToolUse có debounce). Graph cũ là rủi ro lớn nhất của tầng ngữ cảnh.
- Router phân cỡ việc S/M/L (xem mục 6).
- Một reviewer ngữ cảnh mới ở cuối việc cỡ M: `review-package` của superpowers, kết hợp các luật của ponytail review ("No case, no finding", "re-read to confirm").
- Luật debug: một giả thuyết, một thay đổi; ba lần sửa hỏng thì dừng.

### Giai đoạn 3: để sau, khi đã đo
- Builder-check và SDD rút gọn cho cỡ L.
- `/debt` dạng script `git grep` (0 token).
- Tự viết engine tree-sitter + SQLite thay graphify, chỉ khi đo trên repo thật cho thấy graphify có vấn đề (dependency 207 MB, ngôn ngữ, tốc độ).

### Song song từ đầu: bộ đo
Dùng lại phương pháp benchmark của ponytail (`claude -p`, task có bản đúng/sai mẫu, `--selftest`), lần này **bật Bash**. Các arm cần so:
1. Không cài gì.
2. Từng tầng riêng.
3. Cả ba tầng rút gọn.

Đo trên 1–2 repo thật của bạn: token mỗi phiên, số lần grep/Read file, test pass, lỗi cài sẵn bắt được. Không có bộ đo thì không biết bản rút gọn có giữ được hiệu quả của bản gốc hay không.

---

## 6. Quy trình tối thiểu theo cỡ việc (đề xuất)

| Cỡ | Nhận diện | Quy trình | Overhead ước tính |
|---|---|---|---|
| **S** | 1–2 file, không đổi interface | Tra graph → có logic thì test fail trước → sửa → chạy test liên quan → báo kèm output và dòng "Not checked · Risk" | ~0.3k |
| **M** | Nhiều file, interface mới, 2–6 task | Làm rõ (nhìn trước, hỏi tối đa 1–2 câu) + **1 lần duyệt** → plan rút gọn → tự thực thi từng task bằng `task-brief`, chặn bằng `task-done` → 1 reviewer cuối | ~3k |
| **L** | Nhiều subsystem, ≥7 task, hoặc chạm dữ liệu/bảo mật | Như M, cộng builder-check, pre-flight Interfaces, SDD rút gọn (reviewer từng task chỉ cho task rủi ro) | Tuỳ số task |

Đang làm mà phạm vi phình ra thì **dừng, báo và nâng cỡ**. Người dùng luôn ép được cỡ.

---

## 7. Chưa kiểm chứng

- **graphify**: repo trên 1M LOC; độ chính xác với TS/Java/Go/Dart (mới chạy trên Python); phần phân tích bằng LLM; strict mode trong phiên Claude Code thật.
- **ponytail**: hiệu quả của bản rule rút gọn; hành vi trong phiên Claude Code thật có hook (có nạp trùng ruleset không); số liệu benchmark (không có dữ liệu thô).
- **superpowers**: một lượt SDD đầy đủ end-to-end; subagent có nhận hook/danh sách skill không; chuyển skill khi cài cấp project (mất tiền tố `superpowers:`); mọi số eval của tác giả.
- **Chung**: các nhánh chỉ nằm trong môi trường làm việc này; phiên chỉ có quyền đọc repo GitHub nên chưa đẩy lên.

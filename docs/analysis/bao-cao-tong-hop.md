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

---

## 8. Kết quả chạy thử A/B (16/12/2026)

Mục đích: cùng một agent Sonnet, so khi chạy không có thư viện (`baseline`) và khi có cài thư viện (`with`), trên cùng một dự án web.

**Cách chạy:**
- Dự án: todo app thuần HTML/CSS/JS, có unit test chạy bằng `node --test`.
- Hai bước, mỗi bước là một phiên `claude -p --model sonnet` riêng:
  1. Tạo app.
  2. Thêm hạn chót, việc quá hạn hiện màu đỏ, sắp xếp theo hạn.
- Hai bên dùng cùng bộ cờ, bỏ qua cấu hình global của người dùng.
- Mỗi ô chỉ chạy **n=1**. Hai bên chạy song song nên số liệu thời gian chỉ để tham khảo.

**Tài liệu:**
- Giao thức chạy: [test-runs/PROTOCOL.md](../test-runs/PROTOCOL.md)
- Báo cáo từng thư viện: [graphify](../test-runs/graphify/report.md), [ponytail](../test-runs/ponytail/report.md), [superpowers](../test-runs/superpowers/report.md)
- Ảnh so sánh: [test-runs/README.md](../test-runs/README.md)

### Token và chi phí (tổng 2 bước)

Tổng token là tổng 4 loại: input, cache_creation, cache_read, output. Đơn vị: nghìn token (k).

| Thư viện | Tổng token: baseline → with | Output token | Chi phí | Số lượt | Thời gian |
|---|---|---|---|---|---|
| graphify | 169k → 196k (**+16%**) | 8.9k → 8.9k (0%) | $0.193 → $0.205 (+6%) | 7 → 8 | +5% |
| ponytail | 167k → 172k (+3%) | 8.1k → 5.7k (**−30%**) | $0.181 → $0.157 (**−14%**) | 7 → 7 | −23% |
| superpowers | 205k → 301k (**+47%**) | 12.4k → 9.6k (−22%) | $0.247 → $0.275 (+11%) | 8 → 13 | −14% |

Không bên nào sinh subagent. Ba lần chạy baseline lệch nhau đến khoảng 20% chi phí. Vì vậy chênh lệch dưới khoảng 15% có thể chỉ là ngẫu nhiên.

### Cấu trúc code và chất lượng (sau bước 2)

| Thư viện | Số dòng code: baseline → with | Test (đều pass) | Khác biệt đáng kể |
|---|---|---|---|
| graphify | 367 → 334 | 17 → 14 | Gần như ngang nhau. Bản with không bắt lỗi khi lưu localStorage, và có chữ ký hàm làm UI phải truyền `undefined` |
| ponytail | 352 → **198 (−44%)** | 15 → 8 | Gọn hơn rõ, nhưng **bỏ validation khi đọc localStorage và không bắt lỗi quota khi lưu**, trái với luật "never cut validation" của chính nó. Giao diện tối giản hơn |
| superpowers | 352 → 354 | 16 → 15 | Ngang nhau. Bản with thêm `aria-pressed` cho bộ lọc |

**Cả 6 app:**
- Chạy đúng tính năng: việc quá hạn hiện đỏ, lọc việc chưa xong, sắp xếp theo hạn. Đã kiểm qua ảnh chụp.
- Dùng `textContent` nên không dính XSS.
- Không có dependency npm.

### Thư viện có thật sự đổi hành vi agent không?

- **graphify: không.** Ở bước 2, agent đọc hết 4 file bằng một lệnh `cat`, không tra đồ thị lần nào. Hook nhắc 1 lần và bị bỏ qua. Dự án khoảng 350 dòng thì quá nhỏ để đồ thị có ích, nên chỉ còn lại chi phí cố định (+16% token). **Bài test này chưa đo được giá trị của graphify**, cần làm lại trên repo hàng chục nghìn dòng.
- **ponytail: có.** Code ít hơn 44%, output ít hơn 30%, chi phí giảm 14%. Câu trả lời cuối có liệt kê phần không làm. Không có dòng "Not checked / Risk" đúng mẫu, cũng không có comment `shortcut:`.
  - Mặt trái: cắt cả phần phòng thủ dữ liệu. Đây đúng là rủi ro mục 5 đã dự đoán, và là lý do bản rule rút gọn phải giữ chặt phần never-cut.
- **superpowers: rất ít.** Bước 1 gọi TDD và viết test trước. Bước 2 gọi brainstorming nhưng không hỏi gì. Không có spec, plan, subagent hay review.
  - Tốn thêm +47% token, chủ yếu do đọc lại văn bản skill trong cache, mà code không tốt hơn.
  - Chế độ headless bỏ mất bước hỏi và duyệt, vốn là cốt lõi của superpowers. Kết quả này đánh giá thấp nó với việc lớn có người tham gia, nhưng cho thấy rõ cái giá với việc nhỏ.

### Phát hiện ngoài dự kiến

**Hook của ponytail ghi file vào `~/.claude/`** khi chạy headless: `ponytail-statusline.sh`, `.ponytail-active`, `ponytail-modes/`. Agent con đã xoá các file này sau khi test. `~/.claude/settings.json` không bị tạo ra hay bị sửa.

### Kết luận cho lộ trình (mục 5)

1. **Xác nhận:** tầng hành vi kiểu ponytail cho lợi ích rõ nhất với chi phí thấp nhất. Rule rút gọn vẫn nằm trong giai đoạn 1, nhưng phải thêm một ca test riêng cho phần validation ở biên dữ liệu.
2. **Xác nhận:** quy trình đầy đủ như superpowers chỉ đáng tiền với việc lớn. Với việc nhỏ, lợi ích chính (test trước) chỉ cần một luật ngắn khoảng 300 token, không cần cả bộ skill. Điều này ủng hộ quy trình phân cỡ S/M/L ở mục 6.
3. **graphify:** đã test lại trên repo lớn, xem mục 9. Kết luận: mặc định thì agent không dùng; chỉ có ích khi bị ép dùng, và chỉ cho câu hỏi lần theo luồng gọi.
4. **Bộ đo:** cần chạy nhiều lần mỗi ô (n ≥ 3), vì nhiễu giữa các lần baseline lên đến khoảng 20%.

---

## 9. Test lại graphify trên repo lớn (16/12/2026)

Mục 8 chưa đánh giá được graphify vì dự án quá nhỏ, nên test lại trên repo thật. Báo cáo đầy đủ: [test-runs/graphify-large/report.md](../test-runs/graphify-large/report.md).

**Thiết lập:**
- Repo: **excalidraw**, commit `0d01218`, khoảng **267k dòng TypeScript**, 1.469 file.
- Dựng đồ thị (`extract --code-only`): 13 giây, 0 đồng API. Ra 8.846 node và 32.024 edge, chiếm 16 MB trên đĩa.
- 3 tác vụ, mỗi tác vụ chạy 2 lần ở mỗi bên (bản không cài và bản có graphify), model Sonnet:
  - **T1:** lần theo luồng gọi hàm qua nhiều file.
  - **T2:** liệt kê mọi chỗ phải sửa khi đổi chữ ký một hàm.
  - **T3:** sửa nhỏ trên 3 file.

### Kết quả (trung bình 2 lần chạy)

| Tác vụ | Tổng token: không cài → có graphify | Chi phí | Số lệnh graphify agent chạy | Độ đúng (cả hai bên) |
|---|---|---|---|---|
| T1 lần theo luồng | 192k → 187k (−3%) | $0.084 → $0.101 | **0** | 9/9 chỗ gọi |
| T2 liệt kê chỗ sửa | 91k → 104k (+15%) | $0.087 → $0.094 | **0** | 24/24, không có chỗ sai |
| T3 sửa 3 file | 119k → 96k (−19%) | $0.058 → $0.060 | **0** | Đúng, đủ |

Các lần chạy trong cùng một bên lệch nhau khoảng ±20%, nên **các chênh lệch trên đều là nhiễu**.

**Thử thêm: ép agent dùng graphify** bằng một câu trong prompt. Chỉ chạy ở bản có graphify, nên đây không phải cặp A/B chuẩn; số so sánh dưới đây là so với bản không cài ở bảng trên.
- T1: agent chạy trung bình 2.5 lệnh graphify. Token giảm khoảng 37%, chi phí giảm khoảng 29%, vẫn đúng 9/9.
- T2: agent chạy trung bình 2 lệnh graphify. Token tăng khoảng 75%, chi phí gần bằng, đúng 24/24. Token tăng vì đồ thị thiếu nhiều chỗ gọi, agent vẫn phải `rg` bổ sung.

### Độ chính xác của đồ thị với TypeScript

| Hàm | Chỗ gọi thật (theo `rg`) | Đồ thị bắt được | Edge sai |
|---|---|---|---|
| `isInvisiblySmallElement` | 9 | 9 (100%) | 0 |
| `sceneCoordsToViewportCoords` | 22 | 11 (50%) | 0 |
| `restoreElements` | ~71 | 10 (~14%) | 0 |

`def` (tìm định nghĩa) đúng cả 3 hàm. **Edge nào có trong đồ thị cũng đúng, nhưng đồ thị thiếu nhiều.** Các chỗ bị bỏ sót là lời gọi qua alias import (`@excalidraw/excalidraw/...`), qua namespace import, trong `examples/` và trong test. Lệnh `callers` có tự đối chiếu bằng `rg` để liệt kê phần thiếu, nên câu trả lời cuối vẫn đủ.

### Kết luận

1. **Ở cấu hình mặc định, agent không dùng graphify kể cả trên repo 267k dòng:** 0 lệnh trong 6/6 lần chạy. Rule trong CLAUDE.md và lời nhắc từ hook (hook có chạy ở mọi lần) đều bị bỏ qua. Agent vẫn dùng `grep -rn` và `sed -n` như bản không cài.
2. **Grep đã đủ rẻ và đúng khi tên hàm là duy nhất:** 3–8 lệnh, $0.05–0.10 mỗi lần chạy, đúng 100%. Bộ tác vụ này thiên về grep; chưa test với tên hàm trùng lặp hay câu hỏi nhiều bước sâu hơn.
3. **Chỉ có lợi rõ khi bị ép dùng, và chỉ cho câu hỏi lần theo luồng (T1).** Với câu hỏi "liệt kê tất cả chỗ gọi" thì graphify tốn hơn, vì đồ thị TS còn thiếu.
4. **Hệ quả cho lộ trình (mục 5):**
   - Đưa tầng ngữ cảnh xuống **sau** tầng hành vi và tầng quy trình.
   - Chỉ dùng `def`, `chain`, `affected` cho câu hỏi nhiều bước. Không dùng `callers` làm danh sách đầy đủ.
   - Muốn agent dùng thì phải chặn cứng (ví dụ hook chặn grep lần đầu) hoặc ghi thẳng vào prompt của bước quy trình. Rule mềm và lời nhắc không đủ.
   - Phần dùng graphify làm dependency vẫn đứng; phần tự viết engine riêng (giai đoạn 3) càng nên hoãn.
5. **Chưa kiểm:** `tsc` cho T3 (không cài `node_modules`, chỉ review diff bằng tay); tên hàm mơ hồ hoặc trùng; câu hỏi nhiều bước sâu hơn; hook chặn cứng.

## 10. Benchmark 30 tính năng và test lại có ép dùng (17–18/12/2026)

Chi tiết đầy đủ ở [../bench/BAO-CAO-BENCHMARK.md](../bench/BAO-CAO-BENCHMARK.md) và [../bench/BAO-CAO-RETEST-GRAPHIFY-SKILLS.md](../bench/BAO-CAO-RETEST-GRAPHIFY-SKILLS.md).

**Cách làm:**
- App TeamDesk gồm 30 tính năng, dựng trên một starter chung (cùng design system và seed).
- Model Sonnet chạy headless; token chỉ tính từ lúc build.
- Mỗi nhánh chạy 1 lần, nên chênh lệch dưới khoảng 25% coi như nhiễu.
- Chất lượng do senior review chấm mù, ẩn danh theo cùng một rubric. Sai số giữa các reviewer khoảng ±3 điểm: cùng code A được chấm 85 và 88.

| Nhánh | Chi phí | Điểm | Ghi chú |
|---|---:|---:|---|
| A thuần | $2.51 | 85 / 88 | mốc so sánh |
| B ponytail | **$1.50** | 83 | rẻ nhất, nhanh nhất (9 phút) |
| C superpowers | $11.68 | **90** | 25 subagent, 275 test, lâu nhất (87 phút) |
| D graphify, tự do | $1.75 | 85 | 0 lần tra graph, nên số liệu là nhiễu |
| **D′ graphify, ép bằng hook** | $2.20 | 85 | tra graph 11 lần, +26% chi phí so với D |
| E skill Next.js, tự do | $2.14 | 84 | 0 lần gọi skill |
| **E′ skill Next.js, ép bằng hook** | $2.03 | 85 | gọi skill 4 lần, review cuối sửa 3 lỗi hiệu năng |
| F kết hợp tất cả | $5.09 | 89 | gấp đôi A; khoảng 43% chi phí của C |

**Hệ quả cho lộ trình (mục 5):**
1. **Tầng hành vi (ponytail) làm trước, và là mặc định.** Đây là thứ duy nhất vừa giảm chi phí (−40%) vừa giữ chất lượng. Cần bù thêm 2 quy tắc: "validate dữ liệu ở biên" và "test cho logic thuần". Đó đúng là hai chỗ khiến B thua C.
2. **Tầng quy trình (superpowers) bật theo yêu cầu, dùng bản rút gọn.**
   - Bản đầy đủ đắt gấp 4.6 lần để hơn 5 điểm.
   - Khi đi cùng ponytail (F), chất lượng còn 89 với chi phí chưa bằng một nửa.
   - Chỉ nên lấy cơ chế: plan ngắn, review gom một lần lúc cuối, và script làm cổng chặn.
3. **Tầng ngữ cảnh (graphify): kết luận ở mục 9 nay đã có thêm bằng chứng.**
   - "Hook chặn cứng" từng nằm trong danh sách chưa kiểm (mục 9). Nay đã kiểm: chặn cứng thì agent **có** dùng. Nhưng trên dự án viết mới, nó chỉ tăng chi phí mà không tăng chất lượng, vì graph trả về tổng cộng chỉ khoảng 1k token thông tin.
   - Chỉ giữ graphify cho việc sửa hoặc khám phá repo có sẵn và lớn. Tầng này tiếp tục xếp sau cùng.
4. **Skill tri thức** (ví dụ bộ của Vercel) không tự được gọi. Cách rẻ để nó có tác dụng là **Stop hook bắt review theo skill** lúc kết thúc: tốn khoảng 10k token và có sửa lỗi thật.
5. **Bài học về cơ chế (bổ sung mục 1, ý 3):**
   - Agent Sonnet ghi và đọc file chủ yếu bằng `cat`/heredoc trong Bash. Vì vậy mọi hook làm cổng chặn phải bắt ở **tầng Bash**, không chỉ ở Write/Edit/Read. Nếu không, cổng chặn bị lách mà agent không hề cố ý.
   - Đồng thời hook nên cấm `pkill`/`killall`, vì agent từng tắt nhầm tiến trình của dự án khác.

## 11. Chạy lại cả 6 nhánh bằng Haiku (18/12/2026)

Chi tiết ở [../bench/BAO-CAO-HAIKU.md](../bench/BAO-CAO-HAIKU.md). Giả thuyết cần kiểm: "thư viện chỉ có ích cho model yếu hơn".

| Nhánh | Haiku $ / điểm | Sonnet $ / điểm |
|---|---|---|
| A thuần | **$1.26 / 87** | $2.51 / 85–88 |
| B ponytail | $0.87 / 82 | $1.50 / 83 |
| C superpowers | $4.68 / 87 (subagent chạy Sonnet/Opus) | $11.68 / 90 |
| D′ graphify ép | $1.90 / 87 (143 turn) | $2.20 / 85 |
| E′ skill ép | $2.66 / 85 (151 turn) | $2.03 / 85 |
| F kết hợp | $12.40 / 88 (Opus $5.99) | $5.09 / 89 |

**Hệ quả cho lộ trình:**
1. **Model nhỏ đủ dùng cho việc có spec rõ.** Toolkit nên chọn model theo độ mơ hồ của việc, không mặc định dùng model lớn.
2. **Giả thuyết bị bác trong bài này.** Biến số quyết định là độ khó và độ mơ hồ của đề, không phải cỡ model. Lần đo tiếp theo nên dùng đề mơ hồ hoặc đề sửa trên codebase có sẵn.
3. **Phải ghim model cho subagent.** Nếu không, quy trình kiểu superpowers sẽ tự nâng lên Opus.
4. **Thông điệp của cổng chặn phải rõ ràng**, vì model nhỏ bị chặn nhiều hơn và tốn thêm turn để xoay xở.
5. **Các bug lặp lại ở cả Sonnet lẫn Haiku là điểm mù của cả họ model:** cửa sổ N ngày, undo, ràng buộc ở tầng domain, state cũ. Toolkit nên vá những chỗ này bằng checklist và quy tắc.

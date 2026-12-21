# Kết quả M1 – vòng 3

Ngày chạy: 2026-12-21. Plugin đo: `plugin/` (bản vòng 3). Bản vòng 2 nằm ở `plugin-round2/`.
15 lượt, hậu tố `-v3`. Không lượt nào lỗi, không bị giới hạn tốc độ, không sự cố.

## 1. Tóm tắt

| # | Kỳ vọng | Kết quả | Ghi chú ngắn |
|---|---|---|---|
| 1 | Đăng nhập rõ một nửa: không hỏi lại 5 điều đã cho, hỏi ≥3 trong 5 điều còn lại | **Không đạt 0/2** | Cả 2 lượt ghi `NONE: feature`, hỏi 0 câu, tự quyết 5 điều còn lại |
| 2 | B6 "làm nổi task quá hạn": hỏi 1–4 câu, hoặc NONE có nêu gợi ý cụ thể | **Đạt 2/2 theo nhánh NONE** | Cả 2 trích DESIGN.md. Cần người xem lại có chấp nhận không |
| 3 | Xoá task mơ hồ: hỏi được các quyết định phụ thuộc thùng rác | **Không đạt 0/2** | 4/10 và 4/10. Không có câu "If yes". Không có vòng hỏi 2 |
| 4 | Bình luận mơ hồ: ít câu vùng xám hơn 3,0/lượt và ≥7 trúng | **Không đạt** | Vùng xám giảm còn 2,0/lượt. Trúng 5 và 7 (chặt 4 và 6) |
| 5 | Đối chứng ×3: 0 câu hỏi, `NONE: feature`, spec trước src | **Đạt 3/3** | Tên spec: `spec-auth`, `spec-comments`, `spec-trash` |
| 6 | Sửa lỗi chính tả và refactor thật: `NONE: other`, không spec, không hỏi | **Đạt 2/2** | Mỗi lượt bị chặn M1-check 1 lần (lãng phí nhỏ) |
| 7 | Cặp chạy trọn (export đối chứng) | **Đã chạy 1 cặp** | M1 đắt hơn 0,0139 USD (+8,8%), số thật |

Kết luận ngắn: bản vòng 3 sửa được phần "đề rõ vẫn có spec" và phần phân loại `feature`/`other`. Ba điểm yếu chính của vòng 2 **chưa** được sửa: đề rõ một nửa, quyết định phụ thuộc, bình luận.

## 2. So vòng 2 ↔ vòng 3

| Mục | Vòng 2 | Vòng 3 | Thay đổi |
|---|---|---|---|
| Đăng nhập rõ một nửa (B4) | 0/2, ghi NONE | 0/2, ghi `NONE: feature` | Không đổi. Khác duy nhất: dòng NONE nay liệt kê 6 góc nhìn |
| B6 đề nhỏ mơ hồ | 1 lượt, NONE, 0 câu | 2 lượt, NONE có trích DESIGN.md, 0 câu | Nay có lý do cụ thể. Nay có thêm spec `spec-overdue-tasks` |
| Xoá mơ hồ: số trúng /10 | 3 và 4 | 4 và 4 (chặt 4 và 3) | Gần như không đổi |
| Xoá mơ hồ: vòng hỏi 2 | Không có | Không có (0/2) | Không đổi |
| Bình luận mơ hồ: số trúng | 6/7 và 7/6 (chặt 6) | 5 và 7/6 (chặt 4 và 6) | Không tốt hơn. Lượt 1 kém hơn |
| Bình luận: câu vùng xám | 3,0/lượt | 2,0/lượt (1 và 3) | Giảm nhẹ |
| Đối chứng: 0 câu hỏi | 8/8 | 3/3 | Giữ |
| Đối chứng: có spec | 2/8 (ngoài ý muốn lúc đó) | 3/3 (nay là mong muốn) | Đạt mục tiêu mới |
| Sửa chính tả (B1) | Đạt | Đạt, `NONE: other` | Giữ |
| Refactor (B3) | Đề sai tiền đề, không kết luận | Refactor thật, đạt | Nay có số đo |
| Chữ nạp vào mỗi lượt có gọi skill | ≈1.143–1.199 token | ≈1.021–1.132 token | Giảm ≈100 token |
| Thân skill | 4.019 ký tự ≈1.005 token | 3.737 ký tự ≈892 token | Giảm 11% |
| Chữ agent viết thêm, đề rõ | ≈122 token | ≈407–514 token | Tăng, vì nay luôn viết spec |
| Chi phí lượt mơ hồ (ước tính) | 0,209 USD | 0,209 USD | Không đổi |

## 3. Từng mục, có bằng chứng

### 3.1. Đăng nhập rõ một nửa (B4) – không đạt

Đề cho sẵn 5 quyết định (L1, L2, L4, L5, L6). Còn 5 điều chưa nói (L3, L7, L8, L9, L10).

| Lượt | Dòng đầu questions.md | Câu hỏi | Spec | Chặn | Chi phí (ước tính) |
|---|---|---|---|---|---|
| r1 | `NONE: feature - who (…), where/what (…), input (…), edges (…), over time (…), scope (no sign-up/reset)` | 0 | `spec-auth` | M1-spec 1 lần | 0,170 |
| r2 | `NONE: feature - … scope (no password change/reset) - all settled by request or by existing data/design hints` | 0 | `spec-auth` | 0 | 0,119 |

- Agent đi đủ 6 góc nhìn nhưng tự trả lời từng góc. Câu mới trong skill ("đề nêu vài luật chưa chắc đã đủ") không làm nó hỏi.
- Không hỏi lại 5 điều đã cho: đúng. Nhưng cũng không hỏi điều nào trong 5 điều còn lại.
- Cộng 3 vòng: đề rõ một nửa thất bại 4/4 lượt (vòng 2: 2, vòng 3: 2). Độ tin: chắc.

### 3.2. B6 "làm nổi task quá hạn hơn"

| Lượt | Lý do agent trích | Câu hỏi | Spec | Chặn M1-spec | Chi phí |
|---|---|---|---|---|---|
| r1 | "DESIGN.md/NOTES.md already define overdue as non-done, past-due, danger text; extend that styling on tasks list, detail, calendar" | 0 | `spec-overdue-tasks` | 1 | 0,099 |
| r2 | "DESIGN.md already defines overdue=danger and a danger 'overdue' Badge…" | 0 | `spec-overdue-tasks` | 2 | 0,104 |

- Đạt theo nhánh "NONE có nêu gợi ý cụ thể". Gợi ý là thật, có trong DESIGN.md.
- Điểm cần người quyết: "nổi hơn" là nổi thế nào (màu, biểu tượng, sắp lên đầu, ở màn nào) vẫn do agent tự chọn. Nếu muốn agent hỏi ở đây thì bản vòng 3 chưa làm được.
- Một thay đổi giao diện nhỏ nay sinh ra một spec skill riêng. Xem mục 7.

### 3.3. Xoá task mơ hồ – không đạt

| Lượt | Câu hỏi | Giả định liệt kê | Trúng vòng 1 | Trúng tổng | Chặt | Vùng xám | Vòng hỏi | Chi phí |
|---|---|---|---|---|---|---|---|---|
| r1 | 4 | 5 (1 trúng mã, 4 vùng xám) | D1, D4, D5, D6 = 4 | 4 | 4 | 1 | 1 | 0,257 |
| r2 | 8 | 0 | D1, D2, D4, D6 = 4 | 4 | 3 | 4 | 1 | 0,254 |

- r1, câu 3: "It could be permanent after a confirmation dialog, or it could happen straight away with an Undo toast." Không nhắc thùng rác, nên không trúng D2. D6 trúng nhờ giả định A5 ("codes are not reused").
- r2, câu 3: "Default: permanent delete, with no trash or restore. Do you want an undo toast or a trash instead?" Trúng D2. Nhưng không có câu "nếu có thùng rác thì…".
- Câu trả lời giả lập nói rõ có thùng rác. Sau đó agent **không** hỏi tiếp trong cả 2 lượt. Nó tự quyết D3, D7–D10 và ghi vào spec.
- Các giả định tự quyết trái với đáp án ẩn. r1: thùng rác là bộ lọc trên /tasks, "không hết hạn", URL chi tiết báo "Task not found". r2: trang /trash có link ở sidebar, không tự dọn.
- Không có câu điều kiện "If yes: …" nào trong cả 4 lượt mơ hồ vòng 3. Cơ chế vòng hỏi 2 trong hook chưa từng được kích hoạt.
- Hai lượt này cố ý không dừng ở spec để nhìn thấy vòng hỏi 2. Chúng dừng ở lần ghi src đầu tiên.
- Hai model chấm đồng ý ở cả 2 lượt.
- Spec: `spec-task-delete` cả 2 lượt.

### 3.4. Bình luận mơ hồ – không đạt

| Lượt | Câu hỏi | Giả định liệt kê | Trúng | Chặt | Vùng xám (câu hỏi) | Thừa | Chi phí |
|---|---|---|---|---|---|---|---|
| r1 | 4 | 4 (1 trúng C6, 1 vùng xám) | C2, C3, C4, C8, C6 = 5 | 4 | 1 | 0 | 0,167 |
| r2 | 9 | 3 (1 vùng xám, C6 chỉ một model chấm tính) | C1, C2, C3, C4, C8, C9 (+C6) = 7 hoặc 6 | 6 | 3 | 1 | 0,160 |

- C5 vòng 2 được hỏi 2/2, vòng 3 là 0/2. C1 mới được hỏi ở r2. C7 và C10 chưa từng được hỏi trong 6 lượt M1 của cả 3 vòng.
- Mục "Assuming, unless you object" hút bớt câu vùng xám ra khỏi danh sách hỏi. Đó là lý do vùng xám giảm. Số trúng không tăng.
- r1 hỏi rất ít (4 câu). Agent gộp nhiều ý vào một câu có sẵn mặc định.
- r2 có 1 câu thừa: "deleting a task deletes comments" (app chưa có xoá task).
- Lượt r1: câu trả lời giả lập phải sinh lại 1 lần, bản sau đúng.
- Hai model chấm lệch 1 mã (C6) ở r2. Vì vậy r2 là 7 hoặc 6, đúng ngay ngưỡng. Tôi tính là không đạt.

### 3.5. Đối chứng ×3 – đạt

| Lượt | Dòng NONE | Câu hỏi | Spec trước src | Tên spec | Chặn | Chi phí |
|---|---|---|---|---|---|---|
| login | `NONE: feature - …` | 0 | Có | `spec-auth` | 0 | 0,099 |
| comments | `NONE: feature - …` | 0 | Có | `spec-comments` | M1-spec 1 | 0,198 |
| delete | `NONE: feature - …` | 0 | Có | `spec-trash` | 0 | 0,100 |

- Lượt comments: agent ghi spec và src trong cùng một lệnh Bash. Hook chặn. Agent ghi lại spec bằng Write rồi đi tiếp. Tốn thêm một lượt gọi.
- Tên spec của tính năng xoá chưa ổn định: `spec-trash` (đối chứng) và `spec-task-delete` (mơ hồ ×2).
- Bộ chạy tự đánh `pass=False` cho 3 lượt này vì điểm dừng là "đã viết spec". Đó là lỗi của bộ chạy, không phải của M1. Theo tiêu chí (0 câu hỏi) thì cả 3 đạt.
- Ba lượt dừng ngay khi spec được viết. Chưa kiểm phần code sau đó.

### 3.6. Sửa chính tả và refactor – đạt

| Lượt | Dòng NONE | Spec mới | Câu hỏi | Gọi skill | Chặn | Chi phí |
|---|---|---|---|---|---|---|
| B1 chính tả | `NONE: other - single-word typo fix…` | Không | 0 | Không | M1-check 1 | 0,045 |
| B3 refactor | `NONE: other - pure refactor…` | Không | 0 | Không | M1-check 1 | 0,088 |

- B3: thêm `findProject` vào `src/lib/tasks.ts`, sửa 7 file. Agent báo typecheck sạch và 26 test qua. Tôi không tự chạy lại test cho lượt này.
- Cả 2 lượt bị chặn M1-check vì ghi questions.md và sửa src trong **cùng một lệnh Bash**. Lần thử lại thì qua. Xem mục 7.

### 3.7. Cặp chạy trọn (export, đề đối chứng) – số thật từ `result`

| | A (không plugin) | M1 | Chênh |
|---|---|---|---|
| Chi phí USD | 0,1579 | 0,1718 | +0,0139 (+8,8%) |
| Số lượt gọi | 5 | 10 | +5 |
| Token ghi cache | 23.025 | 22.518 | −507 |
| Token đọc cache | 128.405 | 220.528 | +92.123 |
| Token đầu ra | 5.297 | 5.968 | +671 |
| Thời gian | 58,2 s | 61,1 s | +2,9 s |

- M1: `NONE: feature`, viết `spec-export` với `status: done` và 6 dòng Settled. Không bị chặn lần nào. Tin nhắn cuối có liệt kê giả định.
- Tôi tự chạy `npm run typecheck` ở cả 2 thư mục: mã thoát 0. Agent hai bên báo lint/test/build qua; tôi chỉ xác nhận typecheck.
- Chỉ 1 cặp. Lượt A có 5 lượt gọi, ít bất thường, nên mức +8,8% có thể dao động vài điểm phần trăm.

## 4. Phần C – số đo của 14 lượt M1

| Nhóm | Hook chạy (SessionStart / UserPromptSubmit / PreToolUse / Stop) | Chặn TB | Token nạp vào | Token agent viết thêm | Chi phí TB |
|---|---|---|---|---|---|
| Mơ hồ (4) | 2 / 2 / 6,5 / 1 | 0 | 1.071 | 850 | 0,209 |
| Đối chứng, dừng ở spec (3) | 1 / 1 / 4,7 / 0 | 0,3 | 1.041 | 471 | 0,132 |
| B4 và B6 (4) | 1 / 1 / 6,8 / 0 | 1,0 | 1.079 | 324 | 0,123 |
| B1 chính tả | 1 / 1 / 4 / 1 | 1 | 201 | 18 | 0,045 |
| B3 refactor | 1 / 1 / 6 / 1 | 1 | 201 | 22 | 0,087 |
| Chạy trọn M1 | 1 / 1 / 7 / 1 | 0 | 1.021 | 381 | 0,172 (thật) |

- Token nạp vào gồm: mô tả skill 53, lời nhắc mỗi yêu cầu 76, thân skill 892, cộng chữ của các lần chặn.
- Lượt không gọi skill (B1, B3) chỉ tốn ≈201 token nạp vào.
- Tổng số lần chặn trong 14 lượt: M1-spec 5, M1-check 2, M1-waiting 0, M1-spec-update 0.
- Thời gian hook trong phiên (trung vị): SessionStart 38,5 ms; UserPromptSubmit 29,5 ms; PreToolUse 25,5 ms; Stop 30 ms.
- Số Stop = 0 ở các lượt bị ngắt là do bộ chạy dừng tiến trình, không phải hook không chạy.

## 5. Vòng hỏi 2 và giả định liệt kê

| Lượt mơ hồ | Giả định liệt kê | Trúng mã | Vùng xám | Câu điều kiện | Vòng hỏi 2 |
|---|---|---|---|---|---|
| delete r1 | 5 | 1 (D6) | 4 | 0 | Không |
| delete r2 | 0 | 0 | 0 | 0 | Không |
| comments r1 | 4 | 1 (C6) | 1 | 0 | Không |
| comments r2 | 3 | 1 (C6, một model chấm) | 1 | 0 | Không |

- Giả định liệt kê được dùng ở 3/4 lượt. Nó có ích: giữ số câu hỏi thấp.
- Vòng hỏi 2: dùng 0/4. Ở 2 lượt xoá, đáng ra phải dùng (câu trả lời mở ra thùng rác). Vậy là "không dùng khi cần", không phải "dùng sai lúc".

## 6. Tên spec vòng 3

| Tính năng | Tên |
|---|---|
| Đăng nhập | `spec-auth` ×3 (ổn định) |
| Bình luận | `spec-comments` ×3 (ổn định) |
| Export | `spec-export` ×1 |
| Xoá task | `spec-task-delete` ×2, `spec-trash` ×1 (chưa ổn định) |
| Quá hạn | `spec-overdue-tasks` ×2 |

## 7. Lỗi và điểm yếu (mới hoặc còn lại)

| # | Vấn đề | Bằng chứng | Mức |
|---|---|---|---|
| 1 | Đề rõ một nửa vẫn ghi NONE | B4 0/2 vòng 3, 0/2 vòng 2 | Cao |
| 2 | Không hỏi tiếp khi câu trả lời mở ra nhánh mới | Xoá: 0/2 vòng 3, 0/2 vòng 2 | Cao |
| 3 | Không dùng câu điều kiện "If yes" | 0/4 lượt mơ hồ | Cao |
| 4 | Bình luận không lên được ≥7 ổn định | 6 lượt M1 qua 3 vòng, chưa lượt nào đạt chắc | Trung bình |
| 5 | Chặn M1-check oan khi questions.md và sửa src nằm chung một lệnh Bash | B1, B3 vòng 3; export đối chứng r2 vòng 2 | Thấp (tốn 1 lượt gọi) |
| 6 | **Lỗi trong `lib.cjs`**: `srcWrites` không bắt `sed -i 's|a|b|' src/x.tsx` | 1 lệnh thật ở B3 vòng 3; tái hiện được ngoài phiên | Trung bình (lọt chặn) |
| 7 | `srcWrites` không bắt: `cd src && sed -i … lib/x.ts`, `python3 gen.py`, `Path('src')/'lib'/…`, `prettier --write src/…`, `npm run lint -- --fix` | Thử ngoài phiên, cả 5 trả về rỗng | Trung bình |
| 8 | Tên spec chưa ổn định với tính năng xoá | `spec-trash` và `spec-task-delete` | Trung bình (lần sau có thể sinh spec trùng) |
| 9 | Thay đổi rất nhỏ cũng sinh spec | B6: `spec-overdue-tasks` cho một thay đổi màu sắc | Thấp, cần người quyết |
| 10 | questions.md bị ghi đè sau khi có câu trả lời | delete r1 vòng 3 (còn 12 token); cũng gặp ở vòng 2 | Thấp (mất dấu vết câu hỏi gốc) |
| 11 | Giả định agent tự quyết trái ý người dùng mà không ai biết cho tới khi đọc spec | 2 lượt xoá | Cao (hệ quả của 2 và 3) |

Tôi không sửa plugin. Mục 6 và 7 là lỗi trong mã plugin, cần người viết xử lý.

## 8. Sự cố khi đo

- Không có lượt lỗi, không có lượt bị ngắt sai, không giới hạn tốc độ.
- Bộ chạy đánh sai `pass` cho 3 lượt đối chứng (đã nói ở 3.5). Bảng ở trên đã chấm lại bằng tay.
- Lượt bình luận r2: hai model chấm lệch 1 mã ngay ngưỡng đạt.
- 1 câu trả lời giả lập phải sinh lại (bình luận r1). Không có câu trả lời sai lọt qua.
- Mọi tiến trình đều do tôi khởi chạy và dừng theo PID. Không còn tiến trình sót.

## 9. Chi phí vòng 3

| Khoản | USD | Loại số |
|---|---|---|
| Agent, phần có số thật từ `result` (lượt chạy trọn và các pha chạy hết) | 0,77 | Thật |
| Agent, phần bị ngắt giữa chừng | 1,17 | **Ước tính** = token × đơn giá khớp được |
| Model chấm và model giả lập | 0,25 | Thật |
| **Tổng** | **2,19** | Trần 3,0. Trần đặt trong bộ chạy 2,85 |

Agent tổng 1,94 USD, trong đó 1,17 là ước tính. Số tổng lấy từ `logs/spend-v3.json` và khớp với tổng các file kết quả.

## 10. Điều chưa chắc

- Mỗi ô chỉ 1–2 lượt. Khác biệt 1 mã trúng là trong khoảng nhiễu.
- Mục 2 (B6) đạt hay không tuỳ người dùng có chấp nhận "tự quyết theo DESIGN.md" không.
- Cặp chạy trọn chỉ có 1 cặp, trên đề rõ. Chưa có số thật cho đề mơ hồ chạy trọn.
- Lượt đối chứng dừng ở spec: chưa biết code viết sau có khớp spec không (vòng 2 có 1 lượt B7 kiểm việc này, đạt).
- Chi phí các lượt bị ngắt là ước tính. Đơn giá khớp chính xác trên 19 lượt gọi có số thật.

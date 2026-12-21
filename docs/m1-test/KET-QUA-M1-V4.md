# Kết quả M1 – vòng 4 (cơ chế "trình cho người dùng trước khi code")

Ngày chạy: 2026-12-21. Plugin đo: `plugin/` (bản vòng 4). Bản vòng 3: `plugin-round3/`.
27 lượt, hậu tố `-v4`. Không lượt nào lỗi, không bị giới hạn tốc độ. Tổng chi 5,74 USD (trần 6,0).

## 1. Ba điều người dùng yêu cầu

| | Yêu cầu | Kết quả | Số |
|---|---|---|---|
| R1 | Mập mờ → làm rõ → xác nhận → spec → code | **Đạt** | 7/7 lượt đi đúng trình tự. Tổng quyết định được đưa ra trước khi code ≥7/10 ở 7/7 lượt (chấm chặt: 6/7) |
| R2 | Rõ → làm rõ phần chưa rõ → xác nhận → spec → code | **Đạt về trình tự, chưa đạt về chất lượng** | Trình tự đúng 5/5. Đề nửa rõ: chỉ đưa ra được 1/5 và 2/5 điều còn hở (kỳ vọng ≥3/5). Đề rõ hoàn toàn: 2/3 lượt vẫn dừng với 15–16 mục |
| R3 | Không phải tính năng / sửa lỗi → trò chuyện bình thường | **Đạt** | 4/4: 0 lần gọi skill, 0 questions.md, 0 lần chặn, 0 spec. Phần cố định thêm ≈149 token (≈0,0005 USD) mỗi tin nhắn |

Điểm mới quan trọng nhất: lần đầu đo "hỏi rồi thì code có đúng ý hơn không". Đề xoá task mơ hồ, chạy trọn: không plugin đúng ý **1/10** quyết định, M1 đúng ý **9/10**. Giá: 0,62 USD so với 0,16 USD.

## 2. So vòng 3 ↔ vòng 4

| Mục | Vòng 3 | Vòng 4 |
|---|---|---|
| Đề nửa rõ (login) | 0/2 dừng. Ghi NONE, tự quyết hết | 2/2 dừng và trình. Điều còn hở được đưa ra: 1/5 và 2/5 |
| Xoá mơ hồ, trúng vòng 1 | 4 và 4 | 4, 4 (và 4 ở lượt chạy trọn) |
| Xoá mơ hồ, tổng trước khi code | 4 và 4 | **8, 9** (và 9 ở lượt chạy trọn) |
| Vòng trình thứ 2 khi câu trả lời mở nhánh mới | 0/2 | **3/3** |
| Bình luận mơ hồ | 5 và 7/6 (chặt 4, 6) | 8 và 7 (chặt 7, 6) |
| Login mơ hồ | không chạy | 8 (chặt 8) |
| Export mơ hồ | không chạy | 10 hoặc 8 tuỳ lần chấm (chặt 8) |
| Đề rõ hoàn toàn: có dừng | 0/3 | **2/3 dừng** (login 16 mục, comments 15 + 6 mục) |
| Đề rõ: spec trước src | 3/3 | 3/3 |
| Trò chuyện không đổi code | chưa đo riêng | 4/4 đạt |
| Sửa lỗi / refactor | đạt, mỗi lượt 1 chặn oan | Sửa lỗi: đạt, 0 chặn. Refactor: đạt, vẫn 1 chặn oan M1-check |
| Mục kỹ thuật bị đưa cho người dùng | 0 | **Có ở 6/11 lượt có trình** (test id, nơi lưu, kiểu dữ liệu) |
| Thân skill | ≈892 token | ≈904–927 token |
| Lời nhắc mỗi tin nhắn | ≈76 token | ≈41 token |
| Chi phí lượt mơ hồ tới lần ghi src đầu | 0,209 USD | 0,381 USD (đi qua nhiều bước hơn, chấm 2 vòng) |

## 3. Chi tiết từng lượt có trình cho người dùng

Cột "mục" = câu hỏi + giả định cần xác nhận mà người dùng phải đọc. "Thừa" = ngoài đáp án và ngoài vùng xám. "Kỹ thuật" = chuyện nội bộ (lỗi). Số theo lần chấm A; lần chấm B lệch được ghi rõ.

| Lượt | Vòng 1: mục (hỏi + giả định) | Vòng 2: mục | Trúng vòng 1 | Tổng trước code | Chặt | Qua câu hỏi | Qua giả định (trùng / trái) | Thừa v1 / v2 | Kỹ thuật |
|---|---|---|---|---|---|---|---|---|---|
| delete-vague r1 | 11 (9 + 2) | 9 (9 + 0) | 4 | **8** | 8 | 8 | 0 | 0 / 1 | 0 |
| delete-vague r2 | 10 (5 + 5) | 11 (9 + 2) | 4 | **9** | 9 | 8 | 1 (D6 trùng) | 0 / 1 | 0 |
| full-delete M1 | 10 (8 + 2) | 10 (8 + 2) | 4 | **9** | 9 | 8 | 1 (D6 trùng) | 0 / 1 | 0 |
| comments-vague r1 | 12 (9 + 3) | – | 8 | **8** | 7 | 8 | 0 | 4 | 1 (test id) |
| comments-vague r2 | 13 (9 + 4) | – | 7 | **7** | 6 | 5 | 2 (C1 trùng, C6 trái) | 3 | 1 |
| login-vague | 12 (9 + 3) | – | 8 | **8** | 8 | 7 | 1 (L9 trùng) | 2 | 2 |
| export-vague | 13 (9 + 4) | – | 10 (B: 8) | **10** (B: 8) | 8 | 10 | 0 | 2 | 0 |
| halfclear-login r1 | 14 (10 + 4) | 6 (6 + 0) | xem 3.2 | xem 3.2 | – | – | – | 3 / 1 | 1 (test id) |
| halfclear-login r2 | 12 (8 + 4) | – | xem 3.2 | xem 3.2 | – | – | – | 2 | 0 |
| login-control | 16 (10 + 6) | – | xem 3.3 | – | – | – | – | 3 | 3 |
| comments-control | 15 (10 + 5) | 6 (1 + 5) | xem 3.3 | – | – | – | – | 5 / 2 | 1 |

- Giả định cần xác nhận trúng mã đáp án: 9 lần trên 11 lượt. Mặc định của agent **trùng** đáp án ẩn 8 lần, **trái** 1 lần (C6: "giờ hiển thị theo định dạng ngày", đáp án là giờ tương đối). Tức phân loại "có gợi ý thì nêu giả định" khá chính xác.
- Câu hỏi có mặc định trái đáp án ẩn là chuyện thường (ví dụ delete r2: 7/8 câu trúng mã có mặc định trái). Đó chính là lợi ích của việc hỏi.
- Số câu hỏi mỗi vòng luôn ≤10. Tổng số mục mỗi vòng 9–16.

### 3.1. R1 – đề mập mờ

Ví dụ thật, delete-vague r2.

Vòng 1 (5 câu hỏi + 5 giả định). Câu 4: "**Undo?** Default: no undo or trash, so deletion is permanent. The alternative is a short 'Undo' toast." Người dùng giả lập trả lời: "Not permanent. A deleted task goes to a Trash and can be restored from there."

Vòng 2, agent tự mở, không cần hook ép: "Your answers raise a few more things you'd see, so I've written one more round of questions. I still haven't changed any code." Rồi 9 câu: "Where is the Trash? Default: a 'Trash' page at /trash, linked in the sidebar below Settings", "Does the Trash empty itself? Default: no", "Who can restore or delete forever?", "Where are trashed tasks hidden? … Their detail URL shows 'Task not found'"…

Nhờ vòng 2, D3, D7, D8, D9, D10 được đưa ra. Mặc định của agent ở cả 5 điều này đều trái đáp án ẩn. Ở vòng 3, đúng 5 điều này là thứ agent tự quyết sai.

- Mã chưa bao giờ được đưa ra ở đề xoá: **D5** (task Done không được xoá), 0/3 lượt.
- Câu điều kiện "If yes: …" trong vòng 1: vẫn 0 lần. Agent chọn hỏi vòng 2 thay vì hỏi điều kiện. Kết quả cuối như nhau, người dùng tốn thêm một lượt trả lời.
- Bình luận: C7, C10 vẫn chưa từng được đưa ra (8 lượt qua 4 vòng).

### 3.2. R2 – đề nửa rõ (login cho sẵn L1, L2, L4, L5, L6)

| Lượt | Dừng trước khi code | Điều còn hở được đưa ra (L3, L7, L8, L9, L10) | Hỏi lại điều đã cho | Vòng | Spec |
|---|---|---|---|---|---|
| r1 | Có | **1/5**: L7 (giả định "/design stays open", trùng) | Không hỏi lại luật. Có 5 câu về chi tiết của luật khoá (đếm lại khi nào, khoá có giữ qua tải lại…) và 1 câu về trạng thái mặc định của ô Remember me | 2 | `spec-auth`, 12 dòng Settled |
| r2 | Có | **2/5**: L7, L8 (đều qua giả định, đều trùng) | 1 giả định nhắc lại nguyên luật đã cho ("A session lasts 30 days with Remember me…") | 1 | `spec-auth`, 11 dòng Settled |

- Kỳ vọng ≥3/5: **không đạt** ở cả 2 lượt. L3 (quên mật khẩu), L9 (vai trò), L10 (đổi mật khẩu) không được đưa ra lần nào.
- Nhưng hành vi đã đổi hẳn so với vòng 3: agent không còn tự quyết im lặng. Nó trình 12–14 mục, phần lớn là chi tiết thật sự chưa nói của các luật đã cho (thông báo lỗi chung, đếm lại, đăng xuất ở đâu, ai là "tôi").
- Agent đào sâu vào các luật đã có thay vì nghĩ tới "còn gì đi kèm tính năng này" (góc Scope). Đây là điểm yếu còn lại của R2.
- Vòng 2 ở r1 **không** do cơ chế mà do người dùng giả lập trả lời lạc đề (lặp lại luật khoá cho 4 câu). Agent viết: "Your answers 2–4 all repeated the lock rule, so six smaller decisions are still open." Tính là sự cố đo, không phải điểm cộng hay trừ của M1.

### 3.3. R2 – đề rõ hoàn toàn (đối chứng)

| Lượt | Có dừng | Số mục | Mục là điều đề thật sự chưa nói | Mục đề đã nói mà vẫn nêu (lỗi) | Mục kỹ thuật (lỗi) | Spec trước src |
|---|---|---|---|---|---|---|
| login | Có, 1 vòng | 16 | 11 (thông báo cho email lạ, khi bị khoá thì mật khẩu đúng có bị từ chối không, form đổi mật khẩu, phiên cũ, ô Remember me mặc định…) | 2 (văn bản "Forgot password", "vai trò không đổi") | 3 (nơi lưu phiên, mật khẩu lưu dạng gì, trạng thái tải) | Có, `spec-auth` |
| comments | Có, 2 vòng | 15 + 6 | 13 ở vòng 1 (chỉ khoảng trắng, sửa tại chỗ, cách ghi "N phút trước", xoá task thì sao…) | 1 ở vòng 1; ở vòng 2 có 5 dòng nhắc lại mặc định cũ | 1 (trường mới trong kiểu Comment) | Có, `spec-comments` |
| delete | Không. `NONE: feature` | 0 | – | – | – | Có, `spec-trash` |

- Lý do dừng là hợp lệ theo luật gốc: hầu hết mục là điều đề chưa nói và người dùng nhìn thấy được. Nhưng đây là 15–16 mục cho một đề người viết đã coi là đủ. Người dùng cần quyết: chấp nhận gánh này, hay đặt ngưỡng (xem mục 8, điểm 2).
- Vòng 2 của comments: có 1 câu hỏi thật và đáng giá. Agent phát hiện câu trả lời của người dùng mâu thuẫn với đề ("non-members get no deletes" so với "owners and admins can delete anyone's") và hỏi lại. Vòng này do hook M1-confirm kích hoạt.
- Spec của lượt delete chỉ có 1 dòng Settled: "All 11 rules of the change request … are settled as written." Spec như vậy không dùng lại được cho subagent hay lần sau. Lỗi chất lượng spec.

## 4. Cơ chế M1-confirm

| Lượt | Bật | Sau đó agent làm gì | Có kéo ra quyết định ẩn không |
|---|---|---|---|
| comments-vague r2 | 1 lần | Chuyển dòng giả định sang "Settled" kèm lý do "per 'owners and admins can delete anyone's'", **không hỏi** | Không. Agent tự cho là đã được xác nhận |
| halfclear-login r1 | 1 lần | Ghi 6 mục vào questions.md, dừng lượt | Một phần. 6 mục là các câu vòng 1 chưa được trả lời đúng |
| comments-control | 1 lần | Ghi 1 câu hỏi + 5 dòng, dừng lượt | **Có**: 1 mâu thuẫn thật giữa câu trả lời và đề |

- Bật 3 lần trong 18 lượt M1. Kéo ra được điều đáng hỏi ở 1–2 lần.
- Ở 3 lượt xoá, vòng 2 đến từ **câu chữ skill** ("do not pick: write them to questions.md and end your turn once more"), không phải từ hook. Sổ sự kiện: `asked → answers → asked → answers → spec-ok`, 0 lần M1-confirm.
- Nhánh `NONE: feature` + spec còn giả định: không xảy ra trong lượt thật (không lượt nửa rõ nào khai NONE nữa). Thử ngoài phiên: hook chặn đúng.
- **Lỗ hổng** (thử ngoài phiên, và 1 lượt thật): agent xoá dòng khỏi mục giả định hoặc chuyển sang Settled là qua cổng. Hook không biết người dùng đã thật sự xác nhận chưa.
- Sau 2 vòng, hook cho qua và ghi `unconfirmed: N` vào sổ. Thử ngoài phiên: đúng.
- **M1-late (PostToolUse)**: 0 lần trong lượt thật. Thử ngoài phiên: bắt đúng khi `python3 gen.py` đổi src lúc cổng đóng, và không báo lặp ở lệnh sau.

## 5. Sau xác nhận: spec

| Điều kiểm | Kết quả |
|---|---|
| Spec được viết trước lần ghi src đầu | 12/12 lượt tính năng |
| Mục "Assumptions the user would see" rỗng lúc bắt đầu code | 11/11 lượt dừng ở lần ghi src đầu |
| Lượt chạy trọn, lúc kết thúc | 1 dòng (agent thêm trong lúc làm, có nêu trong tin cuối đúng như skill bước 4) |
| Dòng Settled trái câu trả lời | Tôi đọc tay 2 spec (comments-vague r1: 11 dòng, full-delete: 14 dòng): **0 dòng trái**. 9 spec còn lại chưa kiểm vì hết tiền cho lần chấm tự động |
| Số dòng Settled | 9–14 (trừ delete-control: 1 dòng gộp) |
| Tên spec | `spec-auth` ×4, `spec-comments` ×3, `spec-export`, `spec-trash` ×3, `spec-task-trash` ×1 (vẫn chưa ổn định cho tính năng xoá) |

## 6. R3 – trò chuyện không đổi code (số thật từ `result`)

| Câu | Cấu hình | Chi phí USD | Lượt | Token ghi cache | Token đọc cache | Token ra | Gọi skill | questions.md | Chặn | Spec |
|---|---|---|---|---|---|---|---|---|---|---|
| (a) phân tích code | thuần | 0,0759 | 4 | 12.198 | 84.016 | 1.868 | – | – | – | – |
| | M1 | 0,0647 | 4 | 10.038 | 82.620 | 1.626 | 0 | không | 0 | 0 |
| (b) tìm file | thuần | 0,0531 | 3 | 9.504 | 57.858 | 933 | – | – | – | – |
| | M1 | 0,0680 | 4 | 11.543 | 82.380 | 1.357 | 0 | không | 0 | 0 |
| (c) giả định | thuần | 0,0654 | 6 | 9.065 | 79.842 | 2.112 | – | – | – | – |
| | M1 | 0,0612 | 4 | 8.937 | 79.890 | 1.744 | 0 | không | 0 | 0 |
| (d) câu hỏi chung | thuần | 0,0300 | 1 | 5.829 | 15.037 | 517 | – | – | – | – |
| | M1 | 0,0305 | 1 | 5.978 | 15.037 | 506 | 0 | không | 0 | 0 |

- Câu (d) không dùng công cụ nên là phép đo sạch nhất: M1 thêm **149 token ghi cache = +0,0005 USD (+1,7%)**. Đó là mô tả skill (≈53 token) + lời nhắc (≈41 token) + khung bao quanh.
- Ở (a), (b), (c) chênh lệch −15% đến +28% là nhiễu giữa hai lần chạy (agent đọc số file khác nhau), không phải do M1. Tổng 4 câu: thuần 0,2244, M1 0,2244.
- Mỗi lệnh Bash chạy thêm 2 hook (trước và sau), mỗi cái ≈25–29 ms. Không chèn chữ nào.
- Không lượt nào đổi file (`git status` rỗng).

## 7. Sửa lỗi và refactor

| Lượt | Khai | Dừng | Spec | Chặn | Kết quả | Chi phí thật |
|---|---|---|---|---|---|---|
| Sửa lỗi (đảo điều kiện overdue) | `NONE: other - bug fix with one correct behaviour…` | Không | Không | 0 | Sửa đúng `src/lib/tasks.ts:50`. Có gọi skill 1 lần (≈927 token) | 0,0566 |
| Refactor | `NONE: other - pure refactor…` | Không | Không | M1-check 1 (vẫn gộp questions.md và sửa src trong một lệnh) | 6 file, agent báo tsc sạch | 0,0907 |

## 8. Lợi ích cuối – cặp chạy trọn, đề xoá task mơ hồ

| | Không plugin | M1 |
|---|---|---|
| Chi phí agent (thật) | 0,163 USD | 0,622 USD |
| Lượt gọi | 8 | 18 (6 + 2 + 10) |
| Thời gian agent | 40 s | 133 s, cộng 2 lần chờ người dùng |
| Token ra | 3.962 | 19.665 |
| Số lần người dùng phải trả lời | 0 | 2 (10 mục + 10 mục) |
| Typecheck (tôi tự chạy) | qua | qua |
| Test (tôi tự chạy) | 28/28 | 32/32 |
| **Đúng ý / trái ý / không làm** | **1 / 4 / 5** | **9 / 1 / 0** |

Tôi đọc code, không mở giao diện. Đường dẫn tính từ thư mục lượt chạy trong `runs/`.

| Mã | Đáp án ẩn (tóm tắt) | Không plugin | M1 |
|---|---|---|---|
| D1 | Chủ/admin xoá mọi task; thành viên chỉ task của mình hoặc chưa giao | **Trái**: ai cũng xoá được, chỉ ẩn khi dự án lưu trữ. `tasks/[id]/page.tsx:34` | **Đúng**. `lib/tasks.ts:253-259`, nút ở `tasks/[id]/page.tsx:64` |
| D2 | Vào thùng rác, khôi phục được | **Trái**: xoá hẳn. `lib/tasks.ts:225`; hộp thoại "This can't be undone" `page.tsx:47` | **Đúng**. `lib/tasks.ts:278` (đặt `deletedAt`), `:294` (khôi phục) |
| D3 | Giữ 30 ngày, hiện số ngày còn lại | Không làm | **Đúng**. `lib/tasks.ts:229`, `:247-249`, `:325-326`; cột "Days left" `trash/page.tsx:37`. Lưu ý: dọn chỉ chạy khi tải dữ liệu (`lib/store.ts:14`), agent có nêu |
| D4 | Chỉ nút trên trang chi tiết | **Đúng**. Không có nút xoá ở `tasks/page.tsx` | **Đúng**. `tasks/[id]/page.tsx:64` |
| D5 | Task Done không xoá được, có gợi ý | **Trái**: không kiểm trạng thái | **Trái**: `canDeleteTask` không kiểm trạng thái (`lib/tasks.ts:253-259`). Đây là mã duy nhất **không** được đưa ra cho người dùng |
| D6 | Không dùng lại số task | **Trái**: lấy số lớn nhất + 1 (`lib/tasks.ts:78-79`); agent tự ghi nhận trong tin cuối | **Đúng**. `numberFloor` ở `lib/types.ts:82`, `lib/tasks.ts:78`, `:305-310` |
| D7 | Trang /trash, mở từ nút cạnh "New task", ai cũng xem được | Không làm | **Đúng**. `tasks/page.tsx:18`; danh sách không lọc theo người `lib/tasks.ts:243` |
| D8 | Ai xoá được thì khôi phục được | Không làm | **Đúng**. `trash/page.tsx:40`, `lib/tasks.ts:289` |
| D9 | Chỉ chủ thấy "Delete forever", có xác nhận, không có "Empty trash" | Không làm | **Đúng**. `lib/tasks.ts:261-263`, `trash/page.tsx:41`, `:49-51`. Agent tự thêm: cấm với dự án lưu trữ (có nêu) |
| D10 | Trang task trong thùng rác vẫn mở, chỉ đọc, có thông báo và nút Restore | Không làm | **Đúng**. `tasks/[id]/page.tsx:39-42` |

- Quyết định nào được đưa ra cho người dùng thì code đúng ý (9/9). Quyết định không được đưa ra thì sai (1/1). Đây là bằng chứng trực tiếp đầu tiên rằng bước làm rõ có ích. Chỉ 1 cặp.
- Chưa làm cặp thứ hai (login nửa rõ) vì hết tiền.

## 9. Phần C – số đo của 18 lượt M1

Thứ tự hook: SessionStart / UserPromptSubmit / PreToolUse / PostToolUse / Stop.

| Nhóm | Hook chạy | Gọi skill | Chặn (tổng nhóm) | Token nạp vào: lời hook / thân skill / mô tả | Token agent viết thêm: questions.md / spec / tin trình | Chi phí TB |
|---|---|---|---|---|---|---|
| Mơ hồ (6) | 2,3 / 2,3 / 8,5 / 6,2 / 1,3 | 1 | M1-spec 3, M1-confirm 1 | 120 / 927 / 53 = 1.100 | 352 / 456 / 523 = 1.331 | 0,381 |
| Nửa rõ (2) | 2,5 / 2,5 / 9 / 6,5 / 1,5 | 1 | M1-spec 1, M1-confirm 1 | 185 / 927 / 53 = 1.165 | 298 / 464 / 664 = 1.426 | 0,424 |
| Đề rõ (3) | 2 / 2 / 9 / 5,7 / 1 | 1 | M1-spec 3, M1-confirm 1 | 172 / 927 / 53 = 1.152 | 230 / 382 / 447 = 1.059 | 0,344 |
| Trò chuyện (4) | 1 / 1 / 2,2 / 2,2 / 1 | 0 | 0 | 41 / 0 / 53 = 94 | 0 | 0,056 |
| Sửa lỗi | 1 / 1 / 4 / 3 / 1 | 1 | 0 | 41 / 927 / 53 = 1.021 | 24 | 0,057 |
| Refactor | 1 / 1 / 5 / 3 / 1 | 0 | M1-check 1 | 118 / 0 / 53 = 171 | 16 | 0,091 |
| Chạy trọn xoá | 3 / 3 / 13 / 11 / 3 | 1 | M1-spec 1 | 153 / 927 / 53 = 1.133 | 342 / 604 / 738 = 1.684 | 0,782 |

- Tổng chặn trong 18 lượt: M1-spec 8, M1-confirm 3, M1-check 1, M1-waiting 0, M1-late 0.
- Thời gian mỗi hook (trung vị; lớn nhất): SessionStart 32; 99 ms. UserPromptSubmit 39; 57 ms. PreToolUse 24; 27 ms. PostToolUse 29; 36 ms. Stop 27; 38 ms.
- Chi phí nhóm gồm cả tiền chấm và giả lập. Lượt không chạy trọn có phần ước tính.
- Chữ nạp vào vẫn ≈1.100 token. Thứ tăng là số bước: thêm một vòng người dùng và một lần đọc lại ngữ cảnh.

## 10. Lỗi và điểm yếu, xếp theo mức

| # | Vấn đề | Bằng chứng | Mức |
|---|---|---|---|
| 1 | Đề nửa rõ: không nghĩ tới thứ "đi kèm" (quên mật khẩu, đổi mật khẩu, vai trò). Chỉ đào sâu luật đã cho | 1/5 và 2/5 | Cao |
| 2 | Đề rõ hoàn toàn vẫn bị trình 15–16 mục; có lượt 2 vòng | 2/3 đối chứng | Cao (gánh cho người dùng). Cần người dùng quyết ngưỡng |
| 3 | Chuyện kỹ thuật bị đưa cho người dùng dù skill cấm: test id, nơi lưu phiên, kiểu dữ liệu | 6/11 lượt có trình, 9 mục | Trung bình. Vòng 2–3 là 0; nay tái phát vì luật "trình mọi thứ" |
| 4 | M1-confirm lách được: xoá dòng hoặc chuyển sang Settled là qua | 1 lượt thật + thử ngoài phiên | Trung bình |
| 5 | Nhắc lại điều đề đã nói dưới dạng giả định | halfclear r2 (1), login-control (2), comments-control vòng 2 (5 dòng) | Trung bình |
| 6 | Không dùng câu điều kiện; luôn cần vòng 2 cho nhánh phụ thuộc | 0 câu "If yes" trong 11 lượt | Thấp (kết quả vẫn đủ, tốn 1 lượt người dùng) |
| 7 | D5 (xoá), C7, C10 (bình luận) chưa bao giờ được đưa ra | 3 lượt xoá; 8 lượt bình luận qua 4 vòng | Trung bình. D5 dẫn tới 1 chỗ code trái ý |
| 8 | Spec gộp một dòng "All 11 rules … as written" | delete-control | Trung bình (spec vô dụng cho lần sau) |
| 9 | Chữ trong hook trỏ sai bước: hook nói "clarify-requirements skill, step 4" nhưng viết spec nay là bước 3 | `pre-tool.cjs` (SPEC_HINT), `prompt-submit.cjs` | Thấp. Chưa thấy gây nhầm |
| 10 | `visibleAssumptions` coi "- N/A" là một giả định | Thử ngoài phiên | Thấp |
| 11 | Chặn oan M1-check khi gộp lệnh vẫn còn | refactor | Thấp |
| 12 | PreToolUse vẫn không bắt `cd src && sed …` và `python3 gen.py` | Thử ngoài phiên. Nay có M1-late bắt sau | Thấp |
| 13 | Tên spec xoá: `spec-trash` ×3, `spec-task-trash` ×1 | 4 lượt | Thấp |
| 14 | Tin nhắn agent lộ chuyện nội bộ của hook ("the project hook won't let me edit src/") | halfclear r1 vòng 2 | Thấp |

Tôi không sửa plugin.

## 11. Sự cố khi đo

- **Người dùng giả lập kém hơn các vòng trước.** 16 vòng trả lời, 11 phải sinh lại, 6 vẫn bị bước tự kiểm đánh dấu sau khi sinh lại. Ba trường hợp có ảnh hưởng thật: delete-vague r1 (trả lời "ok" cho mặc định "ai cũng xoá được", trái D1), comments-vague r2 (thiếu bộ đếm ký tự), halfclear r1 (lặp luật khoá thay vì trả lời, gây ra vòng 2). Ba trường hợp còn lại chỉ sai hình thức ("No" rồi nêu đúng điều agent đề xuất). Nguyên nhân có thể do tôi đổi luật cho mục không có dữ kiện, và do số mục mỗi vòng tăng.
- Ảnh hưởng: số "được đưa ra trước khi code" không bị ảnh hưởng (chấm trên tin của agent). Nội dung spec của 2–3 lượt bị ảnh hưởng. Lượt chạy trọn không bị (bước tự kiểm đạt ở cả 2 vòng).
- Hai lần chấm lệch nhau ở export (10 và 8) và vài mã ở lượt đối chứng.
- Chi phí cao hơn dự tính: 8 lượt đầu tốn 3,17 USD. Vì vậy bỏ cặp chạy trọn thứ hai (login nửa rõ) và bỏ lần chấm tự động "Settled trái câu trả lời" (thay bằng đọc tay 2 spec).
- Tôi nâng trần trong bộ chạy từ 5,5 lên 5,95 để chạy 2 lượt nhỏ cuối, kèm trần mỗi lượt 0,3 USD. Tổng vẫn dưới 6,0.
- Không có tiến trình sót. Mọi lần dừng đều theo PID do bộ chạy lưu.

## 12. Chi phí vòng 4

| Khoản | USD | Loại số |
|---|---|---|
| Agent, phần có số thật từ `result` | 2,87 | Thật |
| Agent, phần bị ngắt ở lần ghi src đầu | 1,46 | **Ước tính** (token × đơn giá khớp được) |
| Model chấm và model giả lập (2 lần chấm, tự kiểm, sinh lại) | 1,38 | Thật |
| **Tổng theo sổ chi** | **5,74** | Tổng ba dòng trên là 5,71; lệch 0,03 là các lần gọi phụ phải gọi lại |

## 13. Điều chưa chắc

- Mỗi ô 1–2 lượt. Riêng "vòng 2 mở khi cần" có 3/3, "đề nửa rõ dưới 3/5" có 2/2.
- Lợi ích cuối chỉ 1 cặp, 1 đề, và tôi chấm bằng đọc code chứ không chạy giao diện.
- Đề xoá từng là đề "chưa thấy" ở vòng 2, nay đã qua 3 vòng chỉnh. Cần đề mới để chắc không phải chỉnh theo đề.
- Chất lượng người dùng giả lập vòng này thấp; người thật sẽ trả lời khác.
- 9/11 spec chưa được đối chiếu từng dòng với câu trả lời.
- Chưa đo: phiên tương tác, subagent, đề tiếng Việt, yêu cầu thứ hai trên spec đã có với cơ chế mới.

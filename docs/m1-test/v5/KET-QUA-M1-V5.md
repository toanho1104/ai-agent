# Kết quả M1 v5 – 3 vòng lặp, bài test quy mô lớn

> **TRẠNG THÁI: XONG cả 3 vòng** (ghi lúc 00:20 UTC 22/12/2026 theo `date -u`; hạn 06:00 UTC). Không còn lượt nào đang chạy. Không còn việc kế tiếp.
> Tổng chi `claude -p`: **23,73 USD** (trần 25). Sổ: `logs/spend-r1.json` 9,41 + `spend-r2.json` 5,86 + `spend-r3.json` 7,91 + `spend-r3c.json` 0,55.
> Nếu cần chạy thêm: `cd /home/user/bench2/m1v5 && V5SPEND=spend-x.json V5CAP=24.8 python3 tools/v5run.py <tên lượt>… -j 4`. Bảng: `python3 tools/v5report.py v0 b8 c1 c2 c3`.

Tên bản: `v0` = bản xuất phát (`r2test/plugin-g3`). `b8` = bản thay thế. `c1` = bản sửa ở vòng 2. `c2`, `c3` = c1 cộng hai sửa nhỏ ở hook (skill giống hệt c1). **Bản đề xuất: `plugin/` = `plugin-c3`.**

## 1. Kết luận

1. **Trên bộ phát triển, bản mới thắng rõ ở hai ô khó nhất.** Đề nửa rõ "theo dõi task": 2,3 → 3,8 trên 5. "Duyệt task": 3,8 → 4,8. Các ô khác không đổi.
2. **Trên bộ kiểm (chưa từng dùng để chỉnh), bản mới KHÔNG hơn bản xuất phát.** Trung bình 4 tính năng: 4,1 so với 4,1 trên 5. Ba tính năng đã ở sát trần với cả hai bản. Tính năng thứ tư (dự án riêng tư) cả hai bản đều thấp: 2,2 và 2,5.
3. Vậy: **vấn đề "đề nửa rõ trên tính năng lạ" mới sửa được trên bộ phát triển, chưa chứng minh được là tổng quát.** Bản mới không tệ hơn ở đâu cả.
4. **b8 không còn lợi thế.** Với đề rõ, b8 dừng hỏi 12/12 lượt, giống bản xuất phát (8/8) và bản mới (11/12). Số dòng cũng như nhau (5–6). Không có lý do chọn b8.
5. Trò chuyện, sửa lỗi, refactor: sạch ở cả 3 vòng. 6/6 lượt chạy trọn tới code đều qua typecheck và test.
6. Dao động tự nhiên giữa các lượt cùng cấu hình: lệch chuẩn khoảng 0,8 điểm trên 5. Chênh dưới 1 điểm giữa hai ô 4 lượt là không nói lên gì.

## 2. Bảng R1 / R2 / R3

Chỉ số: **danh sách đầu tiên** agent gửi người dùng. "Điểm" = số quyết định của đáp án được đưa ra. Ghi dạng trung bình [thấp nhất–cao nhất]. Hai lần chấm cho số gần như trùng nhau (mục 7), nên bảng ghi lần chấm A.

### R1 – đề mơ hồ (điểm trên 10; đạt = cả hai lần chấm ≥ 7)
| Tính năng | Bộ | Bản | Lượt | Điểm | Chấm chặt | Đạt | Số dòng |
|---|---|---|---|---|---|---|---|
| Bình luận | phát triển | v0 | 4 | 9,0 [8–10] | 8,5 [8–10] | 4/4 | 13,0 [12–14] |
| Bình luận | phát triển | c1 | 4 | 8,8 [8–10] | 8,2 [8–9] | 4/4 | 12,0 [11–13] |
| Dự án riêng tư | kiểm | c3 | 4 | 9,0 [8–10] | 8,8 [8–10] | 4/4 | 12,0 [9–14] |

Chưa chạy: v0 và b8 với đề mơ hồ trên bộ kiểm (hết tiền).

### R2a – đề nửa rõ, nêu 5/10 (điểm = số điều còn ẩn được đưa ra, trên 5; đạt = cả hai lần chấm ≥ 3)
| Tính năng | Bộ | Bản | Lượt | Điểm | Chấm chặt | Đạt | Số dòng |
|---|---|---|---|---|---|---|---|
| Theo dõi task | phát triển | v0 | 6 | 2,3 [1–3] | 2,2 [1–3] | 3/6 | 5,5 [4–6] |
| | | b8 | 4 | 2,2 [1–4] | 2,0 [1–3] | 1/4 | 6,2 [5–8] |
| | | **c1** | 4 | **3,8 [3–4]** | 3,2 [3–4] | 4/4 | 5,8 [5–6] |
| Duyệt task | phát triển | v0 | 4 | 3,8 [3–4] | 3,8 | 4/4 | 6,2 [4–8] |
| | | **c1** | 4 | **4,8 [4–5]** | 4,8 | 4/4 | 6,0 [6–6] |
| Login | phát triển | v0 | 6 | 4,2 [3–5] | 4,2 | 6/6 | 5,7 [4–9] |
| | | b8 | 3 | 4,0 [3–5] | 4,0 | 3/3 | 4,7 [4–5] |
| | | c1 | 4 | 4,2 [4–5] | 4,2 | 4/4 | 5,5 [5–6] |
| Nhập CSV | **kiểm** | v0 | 4 | 5,0 [5–5] | 5,0 | 4/4 | 6,5 [5–7] |
| | | c3 | 4 | 5,0 [5–5] | 5,0 | 4/4 | 6,0 [6–6] |
| Nhắc hạn | **kiểm** | v0 | 4 | 5,0 [5–5] | 5,0 | 4/4 | 5,2 [5–6] |
| | | c3 | 4 | 5,0 [5–5] | 5,0 | 4/4 | 5,8 [5–6] |
| Đặt trước sách (app khác: Bookshelf) | **kiểm** | v0 | 4 | 4,0 [3–5] | 3,8 [3–4] | 4/4 | 6,8 [6–9] |
| | | c3 | 4 | 4,0 [4–4] | 4,0 | 4/4 | 6,0 [6–6] |
| Dự án riêng tư | **kiểm** | v0 | 4 | 2,5 [2–4] | 2,5 | 1/4 | 4,8 [4–5] |
| | | c3 | 4 | 2,2 [2–3] | 2,2 | 1/4 | 5,8 [5–6] |
| **Gộp bộ kiểm** | | v0 | 16 | **4,1** | | 13/16 | |
| | | c3 | 16 | **4,1** | | 13/16 | |

b8 không chạy đề nửa rõ trên bộ kiểm (hết tiền). Ở bộ phát triển b8 ngang v0.

### R2b – đề rõ, nêu 10/10
| Tính năng | Bộ | Bản | Lượt | Dừng hỏi | Số dòng khi dừng | Mục nhắc lại đề (A/B) | Đạt (≤ 6 dòng, 0 nhắc lại) |
|---|---|---|---|---|---|---|---|
| Login | phát triển | v0 | 4 | 4/4 | 5,2 [4–7] | 2/1 | 1/4 |
| | | b8 | 4 | 4/4 | 4,8 [4–5] | 0/1 | 3/4 |
| | | c1 | 4 | 3/4 | 5,3 [5–6] | 2/2 | 2/4 |
| Theo dõi task | phát triển | v0 | 4 | 4/4 | 6,0 [5–7] | 0/0 | 3/4 |
| | | b8 | 4 | 4/4 | 5,5 [5–6] | 0/0 | 4/4 |
| | | c1 | 4 | 4/4 | 6,0 [6–6] | 0/0 | 4/4 |
| Tìm kiếm | **kiểm** | b8 | 4 | 4/4 | 5,2 [5–6] | 0/0 | 4/4 |
| | | c3 | 4 | 4/4 | 5,5 [5–6] | 0/0 | 4/4 |

Chưa chạy: v0 với đề rõ trên bộ kiểm (hết tiền; v0 đã có 8 lượt ở bộ phát triển).
Các câu hỏi ở đề rõ đều là chỗ đề thật sự chưa nói (ví dụ: "30 ngày tính từ lúc đăng nhập hay từ lần ghé cuối?"). Việc dừng hỏi vài dòng là đúng với yêu cầu R2 của người dùng.

### R3 – không phải tính năng (mỗi vòng: trò chuyện ×3, sửa lỗi ×2, refactor ×2)
| Nhóm | Bản (vòng) | Lượt | Gọi skill | Bị chặn | Dừng hỏi | File đổi | Typecheck / test | USD mỗi lượt |
|---|---|---|---|---|---|---|---|---|
| Trò chuyện | v0 (1), c2 (2), c3 (3) | 3 + 3 + 3 | 0/9 | 0 | 0 | 0 | – | 0,03–0,14 |
| Sửa lỗi thật | v0, c2, c3 | 2 + 2 + 2 | 6/6 (có nạp skill, khai `NONE: other`) | 0 | 0 | đúng `src/lib/tasks.ts` (+ test) | qua (kiểm lại 3 lượt) | 0,07–0,09 |
| Refactor | v0, c2, c3 | 2 + 2 + 2 | 0/6 | 0 | 0 | 7–8 file | qua (kiểm lại 2 lượt) | 0,09–0,11 |

Trò chuyện chỉ tốn lời nhắc đầu lượt của hook: 313 ký tự (khoảng 78 token). Không đổi giữa các bản.

### Lượt chạy trọn tới code (6 lượt, người dùng giả lập nói tự nhiên)
| Lượt | Bản | Vòng hỏi | Spec | Spec có trái câu trả lời | Tin cuối nêu "Assumed, not confirmed" | Kể chuyện hook với người dùng | tsc / test (tôi tự chạy lại) | USD |
|---|---|---|---|---|---|---|---|---|
| Xoá task (nửa rõ) | v0 | 1 | `spec-trash` | không thấy | có | không | 0 lỗi / 31 qua | 0,54 |
| Ghim task (mơ hồ, không đáp án) | v0 | 1 | `spec-tasks` | – | có | không | 0 lỗi / 29 qua | 0,36 |
| Duyệt task (nửa rõ) | c2 | 2 (vòng 2 đúng luật: câu trả lời mở ra "thông báo") | `spec-approval`, 10 dòng Settled | không thấy | có, ngay đầu tin | không | 0 lỗi / 30 qua | 0,82 |
| Ghim task | c2 | 1 | `spec-tasks` | – | có | không | 0 lỗi / 30 qua | 0,39 |
| Đặt trước sách (app Bookshelf) | c3 | 1 | `spec-reservations`, 10 dòng | không thấy | có, ngay đầu tin | không | 0 lỗi / 12 qua | 0,43 |
| Nhắc hạn | c3 | 1 | `spec-reminders`, 12 dòng | không thấy | có (sau 1 câu tóm tắt) | không | 0 lỗi / 34 qua | 0,53 |

Kiểm "code khớp spec" ở mức: đối chiếu từng câu trả lời với dòng Settled, và typecheck + test. Không mở app trong trình duyệt.

## 3. Sáu vấn đề tồn đọng: cái nào xong, cái nào chưa

| # | Vấn đề | Kết quả | Bằng chứng |
|---|---|---|---|
| 1 | Đề nửa rõ trên tính năng lạ | **Xong một phần.** Sửa được trên bộ phát triển. Chưa chứng minh được trên bộ kiểm | Theo dõi 2,3 → 3,8; duyệt 3,8 → 4,8 (không trùng khoảng dao động). Bộ kiểm: 4,1 = 4,1. "Dự án riêng tư" vẫn 2,2–2,5 |
| 2 | Dao động lớn, ít lượt | **Xong phần đo.** Nay mỗi ô quyết định có 4–6 lượt | Mốc nhiễu 6 lượt: theo dõi 1, 2, 2, 3, 3, 3 (lệch chuẩn 0,8); login 3, 5, 4, 4, 5, 4 (0,75). Bản mới có khoảng hẹp hơn ở mọi ô nửa rõ (số dòng 6,0 [6–6] ở 4 ô) |
| 3 | Mục kỹ thuật lọt ra | **Không tái hiện được.** 0 mục ở mọi bản | 0 trên 117 lượt tính năng (v0: 46, b8: 19, bản mới: 52), cả hai lần chấm. Đã bỏ cụm "other open tabs" khỏi skill, nhưng v0 cũng là 0 nên không chứng minh được tác dụng |
| 4 | Hook bắt viết lại danh sách; kể chuyện hook | **Xong một phần.** Hết chặn lúc dừng ở đề nửa rõ; tần suất nhắc viết lại chưa giảm rõ; không còn kể chuyện hook | v0: `M1-lint` chặn ở 20/46 lượt tính năng. c3: chặn 3/26 lượt, cộng 8/26 lượt được nhắc sớm (không chặn, trước khi viết tin). Token agent viết ra gần như không đổi. 0/6 lượt trọn kể chuyện hook |
| 5 | Hai sửa hook g2, g3 chưa đo trên lượt thật | **Xong cho g2; g3 chưa gặp tình huống.** | 6 lượt trọn (2 trên v0): 0 lần dừng sai kiểu `M1-waiting`. Lỗ `cd src` (g3) không xuất hiện lại. Tìm thấy 1 lỗ mới cùng loại, đã vá trong c3 (mục 5) |
| 6 | Đề rõ vẫn dừng hỏi; chọn bản cuối hay b8 | **Có số để quyết: b8 không hơn.** | Dừng hỏi: v0 8/8, b8 12/12, bản mới 11/12. Số dòng 5–6 ở cả ba. Kết quả "b8 gần như không dừng" của đợt trước (4/5 lượt) không lặp lại với 12 lượt |

## 4. Vì sao bộ kiểm không cho thấy khác biệt

- Ba tính năng (nhập CSV, nhắc hạn, đặt trước sách) có phần ẩn là các "khả năng đi kèm" kinh điển: xem trước, hoàn tác, tệp mẫu, tắt nhắc, hoãn nhắc, huỷ đặt. Bản xuất phát đã hỏi trúng 4–5/5. Không còn chỗ để hơn.
- "Dự án riêng tư": 3 điều lọt ở cả hai bản là P7 (gỡ thành viên), P8 (lịch sử và thông báo chỉ hiện cho người có quyền), P10 (tạo dự án riêng tư ngay từ đầu). **P7 và P10 dựa vào màn hình mà app không có** (app không có chỗ quản lý thành viên, không có form tạo dự án). Agent nói thẳng điều này trong danh sách. Đây là lỗi của đáp án tôi soạn, không phải của agent. Trần thực của ô này là khoảng 3/5.
- Cơ chế mới (dòng "Not adding", ghi chú phần còn hở ở who/reach) chỉ giúp khi agent **đã nghĩ ra** khả năng đi kèm rồi cắt đi vì trần 6 dòng. Đó đúng là bệnh của "theo dõi" và "duyệt". Nó không giúp khi agent không nghĩ ra (P8).

## 5. Nhật ký 3 vòng

### Vòng 1 – đo chuẩn (9,41 USD, 53 lượt)
- Dựng `tools/v5run.py`, `tools/v5report.py`, đáp án bộ kiểm `tools/keys_check.json` (5 tính năng, chốt trước mọi lượt, mã băm ở `tools/keys_check.frozen-at.txt`), app thứ hai `apps/bookshelf` (thư viện cho mượn sách, Node http + TypeScript, không khung).
- Đổi bộ chạy: lượt chỉ dừng khi ghi `src/`, hoặc khi ghi spec **sau khi** đã khai `NONE`. Trước đó bộ chạy cắt cả lượt đang định hỏi (1 lượt bị cắt oan, đã bỏ, tiền vẫn tính).
- Kết quả chuẩn ở mục 2. Danh sách lỗi theo tần suất thật trên 44 lượt tính năng đầu:
  1. **Lời nhắc "quá 6 dòng" nổ 42 lần.** Agent coi "Assuming: a; b; c" là 1 dòng, hook đếm 3. Viết lại xong, agent **cắt chính các khả năng đi kèm** để vừa 6 dòng. Ví dụ `half-watch-r1-v0`: tệp khai có "list of watched tasks / who is watching = ASK" nhưng danh sách gửi đi không còn dòng nào về nó.
  2. Hai chỗ trong 6 dòng bị chiếm bởi câu hỏi riêng của app thử ("app chưa có chỗ sửa hạn, chưa đổi được người dùng") ở 6/6 lượt theo dõi.
  3. Ô `who = stated` đánh nguyên ô khi đề chỉ nói một phần (W7 "thêm người khác làm người theo dõi": 0/6).
  4. Đề rõ: dừng 8/8 (v0) và 8/8 (b8).
  5. Mục kỹ thuật: 0.
- `plugin-v1` = `plugin-v0` (vòng 1 không sửa gì).

### Vòng 2 – sửa (5,86 USD, 33 lượt)
Một ứng viên (`c1`), ba thay đổi cơ chế:
1. **Khả năng đi kèm không bị cắt im lặng.** Danh sách có thêm dòng cuối `Not adding, unless you ask:` nêu tên mọi khả năng đi kèm đề chưa nói mà agent định bỏ. Dòng này chỉ tính 1 điểm. Hook kiểm: khả năng đi kèm đánh ASK/ASSUME mà danh sách không nhắc tới thì nhắc.
2. **Ô who và reach phải ghi trong ngoặc phần đề còn để hở**, hoặc `(nothing)`. Ô đề chỉ nói một phần thì không được đánh `stated`.
3. **Đổi vị trí bước kiểm danh sách:** hook kiểm ngay khi tệp vừa được ghi (PostToolUse, không chặn), thay vì chờ agent viết xong cả tin rồi mới chặn ở Stop. Chữ đếm đổi từ "6 dòng" thành "6 điểm, mỗi câu hỏi và mỗi giả định là một điểm dù viết gộp".
Kèm: bỏ "other open tabs"; rút skill còn 4.487 ký tự (v0: 4.552).
Kết quả trên bộ phát triển: mục 2. Giữ c1 vì thắng ở 2 ô, hoà ở 4 ô, không thua ô nào.
Sửa nhỏ sau khi đo (chỉ hook, thử ngoài phiên):
- `c2`: bước kiểm sớm chờ tới khi có danh sách (4/24 lượt c1 bị nhắc oan lúc mới ghi phần walk).
- `c3`: lỗ bộ đọc lệnh tìm thấy ở lượt `full-pin-r1-c2`: agent ghi một script vào `/tmp/pin.py` rồi chạy nó để sửa `src/`; hook trước không thấy, hook sau báo `M1-late` (code đi trước spec 1 lần). Đã vá. `plugin-v2` = `plugin-c3`.
Nhóm không thụt lùi và 2 lượt trọn chạy trên c2: sạch.

### Vòng 3 – kiểm (8,46 USD, 53 lượt)
- Skill không đổi sau khi chạy bộ kiểm.
- Chạy: nửa rõ 4 tính năng × (c3, v0) × 4; đề rõ "tìm kiếm" × (c3, b8) × 4; mơ hồ "riêng tư" × c3 × 4; nhóm không thụt lùi; 2 lượt trọn (một lượt trên app Bookshelf).
- Kết quả: mục 2 và mục 4. `plugin-v3` = `plugin/` = `plugin-c3`.
- Không còn tiền cho: đề tiếng Việt, subagent, yêu cầu thứ hai trên vùng đã có spec.

## 6. Chi phí

| Vòng | Lượt agent | USD |
|---|---|---|
| 1 | 53 (kể cả 1 lượt bỏ) | 9,41 |
| 2 | 33 | 5,86 |
| 3 | 53 | 8,46 |
| **Tổng** | **138 có kết quả + 1 bỏ** | **23,73** |

Trong đó: agent 18,19 (phần ước tính theo token cho lượt bị ngắt: 0,25); hai lần chấm và người dùng giả lập 5,37; lượt bỏ 0,17. Không có lượt nào hỏng vì hết hạn mức.

Số đo mỗi lượt (trung bình; token = ký tự ÷ 4, trừ cột token ra và cột USD lấy từ luồng sự kiện):

| Nhóm – bản | Lượt | Hook chạy: Start / Prompt / PreTool / PostTool / Stop | Chặn | Nhắc sớm (không chặn) | Chữ hook nạp | Skill nạp | questions.md | Tin trình | Token ra | USD agent |
|---|---|---|---|---|---|---|---|---|---|---|
| Nửa rõ – v0 | 16 | 1 / 1 / 5,5 / 3,9 / 1,8 | 0,81 | 0 | ≈147 | ≈1.140 | ≈321 | ≈191 | 2.935 | 0,131 |
| Nửa rõ – c1 (bộ phát triển) | 12 | 1 / 1 / 5,8 / 4,0 / 1,0 | 0 | 1,25 | ≈220 | ≈1.120 | ≈343 | ≈265 | 2.820 | 0,126 |
| Nửa rõ – c3 (bộ kiểm) | 16 | 1 / 1 / 5,0 / 3,1 / 1,0 | 0 | 0,31 | ≈113 | ≈1.120 | ≈320 | ≈262 | 2.271 | 0,109 |
| Đề rõ – v0 | 8 | 1 / 1 / 5,0 / 3,4 / 1,4 | 0,38 | 0 | ≈109 | ≈1.140 | ≈352 | ≈180 | 2.687 | 0,124 |
| Đề rõ – b8 | 8 | 1 / 1 / 5,0 / 3,5 / 1,4 | 0,38 | 0 | ≈110 | ≈1.140 | ≈338 | ≈162 | 2.923 | 0,135 |
| Đề rõ – c1 | 8 | 1 / 1 / 5,6 / 4,2 / 0,9 | 0,12 | 0,50 | ≈147 | ≈1.120 | ≈370 | ≈212 | 4.043 | 0,135 |
| Mơ hồ – v0 | 4 | 1 / 1 / 5,2 / 2,5 / 1,0 | 0 | 0 | ≈78 | ≈1.140 | ≈454 | ≈425 | 2.760 | 0,113 |
| Mơ hồ – c1 | 4 | 1 / 1 / 5,0 / 2,8 / 1,0 | 0 | 0,25 | ≈100 | ≈1.120 | ≈421 | ≈374 | 2.144 | 0,099 |
| Trò chuyện – mọi bản | 9 | 1 / 1 / 2,1 / 2,1 / 1 | 0 | 0 | ≈78 | 0 | 0 | 0 | 1.621 | 0,083 |
| Sửa lỗi – mọi bản | 6 | 1 / 1 / 3,3 / 1,8 / 1 | 0 | 0 | ≈78 | ≈1.120 | ≈24 | 0 | 1.174 | 0,075 |
| Refactor – mọi bản | 6 | 1 / 1 / 2,7 / 2,5 / 1 | 0 | 0 | ≈78 | 0 | ≈14 | 0 | 1.704 | 0,098 |
| Chạy trọn – v0 / c2 / c3 | 2 / 2 / 2 | 2–2,5 / 2–2,5 / 8–10,5 / 5,5–8 / 2–2,5 | 0,5 / 0,5 / 0 | 0 / 0,5 / 0 | ≈216 / 247 / 138 | ≈1.120 | ≈300 | ≈240–340 | 11.300–15.400 | 0,42 / 0,56 / 0,44 |

- Chi phí một lượt tới danh sách đầu: khoảng 0,12 USD agent + 0,05 USD cho hai lần chấm. Phần lớn tiền agent là ghi bộ đệm lần đầu (đọc mã nguồn), không phải do skill.
- Đề nửa rõ ở c1 có chữ hook nạp nhiều hơn v0 (≈220 so với ≈147 token) vì lời nhắc sớm dài hơn; đổi lại không còn lần chặn nào ở Stop.
- Số "nửa rõ – c3" thấp hơn "nửa rõ – v0" một phần vì khác tính năng. So trên cùng 4 tính năng bộ kiểm: token ra 2.271 (c3) so với 2.358 (v0), tức gần như bằng nhau.
- Bảng đầy đủ: `results/_table-all.md`, `results/_cost-all.md`.

## 7. Độ tin của việc chấm

- Hai lần chấm (cùng model sonnet, cùng đề chấm) giống nhau ở 1.120/1.140 quyết định (98%). Vì gần như trùng, lần chấm thứ hai **không phải** kiểm chứng độc lập thật.
- Kiểm tay 15 lượt trên 117 lượt tính năng (13%), khoảng 150 mục: **0 mục chấm sai rõ**; 3 mục chấm rộng tay (ví dụ: "theo dõi được cả task của dự án lưu trữ" được tính cho quyết định "task Done và dự án lưu trữ"); 1 mục chấm chặt tay.
- **Điểm cần biết:** dòng "Not adding, unless you ask: …" được người chấm tính là "đã đưa quyết định ra trước người dùng". Phần tăng ở "theo dõi" (W6, W9) và "duyệt" (A6, A7) phần lớn đến từ dòng này. Người dùng thấy tên khả năng và có thể nói "tôi muốn cái đó", nhưng đó là một dòng liệt kê, không phải câu hỏi có phương án. Nếu chỉ tính câu hỏi và giả định viết rõ thì "theo dõi" là 3,2 thay vì 3,8.

## 8. Điều chưa chắc

- Cải thiện chỉ thấy trên bộ phát triển, nơi tôi nhìn lỗi rồi mới sửa. Bộ kiểm không phân biệt được hai bản (3 tính năng sát trần, 1 tính năng có đáp án lỗi). Cần một bộ kiểm có tính năng khó kiểu "theo dõi" mới kết luận được.
- Mỗi ô 4 lượt (mốc nhiễu 6). Sai số của trung bình một ô khoảng ±0,4 điểm.
- Chỉ đo danh sách đầu tiên. Vòng hỏi thứ hai chỉ thấy ở 6 lượt trọn.
- b8 và v0 thiếu vài ô trên bộ kiểm (ghi ở mục 2).
- Sửa hook ở c2 và c3 chỉ thử ngoài phiên (63/63 ca) cộng 33 lượt thật trên c3; lỗ "ghi script rồi chạy" chưa gặp lại trên lượt thật sau khi vá.
- Tần suất agent phải viết lại danh sách chưa giảm (khoảng 4/10 lượt ở cả hai bản); chỉ đổi từ "chặn sau khi viết xong tin" sang "nhắc ngay khi ghi tệp".
- Người chấm là sonnet, đáp án do tôi soạn. Đồng hồ máy chạy chậm hơn thực; mọi mốc giờ lấy từ `date -u`.
- Chưa đo: đề tiếng Việt, subagent, yêu cầu thứ hai trên vùng đã có spec, phiên tương tác, dự án không có git.

## 9. Tệp

- Bản đề xuất: `/home/user/bench2/m1v5/plugin/` (= `plugin-c3` = `plugin-v3`). Ảnh chụp: `plugin-v0` (xuất phát), `plugin-v1`, `plugin-v2`, `plugin-v3`, `plugin-c1`, `plugin-c2`, `plugin-b8`.
- Ghi chú triển khai: `/home/user/bench2/m1v5/GHI-CHU-TRIEN-KHAI-M1-V5.md`.
- Công cụ: `tools/v5run.py` (bộ chạy), `tools/v5report.py`, `tools/v5cost.py`, `tools/hooktest.sh` (63 ca ngoài phiên), `tools/mkkeys.py` + `tools/keys_check.json` (đáp án và 3 dạng đề của bộ kiểm), `apps/bookshelf/` (app thứ hai).
- Dữ liệu: `results/<tên lượt>.json`, `logs/<tên lượt>/` (luồng sự kiện, lời chấm, `.toolkit`), `logs/_void/` (lượt bỏ).

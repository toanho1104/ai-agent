# Ghi chú triển khai M1 (làm rõ yêu cầu) – rút từ 4 vòng đo

Mục đích: người viết M1 thật đọc file này thì không bị sót điều gì đã thử.
Nguồn: `KET-QUA-M1.md` (vòng 1, 24 lượt), `KET-QUA-M1-V2.md` (vòng 2, 27 lượt M1 + lượt A), `KET-QUA-M1-V3.md` (vòng 3, 15 lượt), `KET-QUA-M1-V4.md` (vòng 4, 27 lượt), bốn bản plugin `plugin-round1/`, `plugin-round2/`, `plugin-round3/`, `plugin/`, và 92 file log agent của 3 vòng đầu.

Nhãn độ tin dùng trong file:
- **chắc**: thấy ở ≥4 lượt, hoặc tái hiện được ngoài phiên bằng cách gọi thẳng hook.
- **tạm**: thấy ở 1–3 lượt, hoặc hai model chấm lệch nhau.
- **chưa đo**: suy luận, chưa có lượt nào kiểm.

Mọi số chi phí của lượt bị ngắt là **ước tính** (token × đơn giá khớp được). Số thật chỉ có ở lượt chạy trọn.

> **Cập nhật vòng 4 (2026-12-21).** Phần **0** bên dưới là MỚI và thay thế kết luận cũ ở những chỗ có đánh dấu **[V4]**. Các phần 1–8 giữ nguyên nội dung 3 vòng đầu, có thêm ghi chú **[V4]** tại dòng đã đổi. Khi hai chỗ mâu thuẫn, tin phần 0.

---

## 0. [V4 – MỚI] Cơ chế "trình cho người dùng để xác nhận"

Nguồn: `KET-QUA-M1-V4.md` (27 lượt, 18 lượt M1), plugin `plugin/` (bản vòng 4; bản vòng 3 ở `plugin-round3/`), 6 ca thử hook ngoài phiên.

### 0.1. Ba yêu cầu của người dùng và trạng thái

| | Yêu cầu | Trạng thái | Độ tin |
|---|---|---|---|
| R1 | Mập mờ → làm rõ → xác nhận → spec (trong skill) → code | Đạt 7/7 lượt; tổng trước khi code ≥7/10 ở 7/7 (chấm chặt 6/7) | chắc |
| R2 | Rõ → làm rõ phần chưa rõ → xác nhận → spec → code | Trình tự đúng 5/5. Đề nửa rõ chỉ kéo ra 1/5 và 2/5 điều còn hở. Đề rõ hoàn toàn bị trình 15–16 mục ở 2/3 lượt | chắc về trình tự; tạm về chất lượng |
| R3 | Không phải tính năng / sửa lỗi → trò chuyện bình thường | Đạt 4/4. Thêm ≈149 token mỗi tin nhắn (+0,0005 USD) | chắc |

### 0.2. Vì sao sửa câu chữ không đủ (vòng 1–3) và đổi gì ở vòng 4

Ba vòng đầu, skill cho agent **quyền tự quyết** khi có gợi ý: "follow the hint and note an assumption; do not ask". Mọi câu thêm vào sau đó ("a request that states some rules is not complete", câu điều kiện, vòng hỏi tiếp "if you could not foresee") đều thua quyền đó: agent luôn tìm được một gợi ý để tự quyết.

| Điểm yếu | Vòng 2 | Vòng 3 (thêm câu chữ) | Vòng 4 (đổi cơ chế) |
|---|---|---|---|
| Đề nửa rõ: có dừng để hỏi | 0/2 | 0/2 | **2/2** |
| Xoá mơ hồ: tổng quyết định đưa ra trước code | 3, 4 | 4, 4 | **8, 9, 9** |
| Vòng trình thứ 2 khi câu trả lời mở nhánh | 0/2 | 0/2 | **3/3** |
| Bình luận mơ hồ | 6/7, 7/6 | 5, 7/6 | 8, 7 |
| Code cuối đúng ý (đề xoá, chạy trọn) | chưa đo | chưa đo | không plugin 1/10, M1 **9/10** |

Bốn thay đổi của vòng 4, theo mức đóng góp tôi quan sát được:

1. **Đổi luật gốc** (đóng góp lớn nhất, chắc). Từ "hỏi nếu không tra được" thành "không tự quyết một mình bất cứ điều gì người dùng nhìn thấy". Có gợi ý thì vẫn phải **nêu ra như giả định cần xác nhận**, không được im lặng làm theo. Hệ quả: `NONE: feature` chỉ còn hợp lệ khi đề nêu hết luật. Ở đề nửa rõ, 2/2 lượt không khai NONE nữa.
2. **Đổi thứ tự: xác nhận xong mới viết spec** (chắc). Trước đây spec được viết ngay sau câu trả lời và là nơi agent "giấu" các quyết định tự chọn trong mục Assumptions. Nay câu "If the answers open decisions the user would see and you did not show, do not pick: write them to questions.md and end your turn once more" nằm ngay ở đầu bước viết spec. 3/3 lượt xoá mở vòng 2 nhờ câu này, **không cần hook ép** (0 lần M1-confirm ở 3 lượt đó).
3. **Mục spec "Assumptions the user would see" phải rỗng + hook M1-confirm** (tạm). Là lưới an toàn. Bật 3 lần trong 18 lượt; kéo ra 1 câu hỏi thật sự đáng giá (mâu thuẫn giữa câu trả lời và đề). Lách được (xem 0.5).
4. **Lời nhắc ngắn và có điều kiện** (chắc). "only if this asks to add or change product behaviour or fix a bug…": 4/4 lượt trò chuyện không gọi skill.

Bài học chung: muốn đổi hành vi thì đổi **quyền mặc định** và **vị trí của bước** trong quy trình, rồi mới tới hook. Thêm câu khuyên vào một quy trình có lối tắt hợp lệ thì không ăn thua.

### 0.3. Cái giá của cơ chế mới

| Hạng mục | Vòng 3 | Vòng 4 | Ghi chú |
|---|---|---|---|
| Số mục người dùng phải đọc, vòng 1 | 4–12 | 10–16 | Câu hỏi ≤10, cộng 2–6 giả định |
| Đề rõ hoàn toàn: có bị dừng | 0/3 | 2/3 | 15–16 mục; 1 lượt 2 vòng |
| Mục kỹ thuật lọt ra cho người dùng | 0 | 9 mục ở 6/11 lượt | test id, nơi lưu, kiểu dữ liệu |
| Nhắc lại điều đề đã nói | hiếm | 3 lượt | dưới dạng giả định |
| Chi phí lượt mơ hồ tới lần ghi src đầu | 0,209 USD | 0,381 USD | gồm tiền chấm 2 vòng |
| Chạy trọn đề mơ hồ | chưa đo | 0,62 USD so với 0,16 USD không plugin | 18 lượt gọi so với 8; người dùng trả lời 2 lần |
| Token nạp vào mỗi lượt có gọi skill | ≈1.070 | ≈1.100–1.165 | gần như không đổi |
| Token agent viết thêm | ≈850 | ≈1.060–1.680 | thêm tin trình và vòng 2 |
| Tin nhắn không đổi code | ≈129 token | ≈94 token (đo thật: +149 token ghi cache) | lời nhắc rút từ ≈76 xuống ≈41 |

Người dùng đã nói chi phí không phải vấn đề chính ở M1. Thứ cần họ quyết là **gánh đọc**: 15–16 mục cho một đề đã viết kỹ.

### 0.4. Máy trạng thái mới (thay bảng 3.1)

Trường mới trong trạng thái: `checkedAt` (lúc hook đọc questions.md lần đầu), `srcState` (dấu vân tay `git status` + `git diff --stat` của src/). `MAX_ROUNDS = 2`.

| Từ | Sự kiện | Sang | Hành động |
|---|---|---|---|
| (trừ `asked`) | Tin nhắn mới | `new` | Lời nhắc ngắn. `reqAt`, `round = 0`, chụp `srcState` |
| `asked` | Tin nhắn mới | `answered` | Lời "answers". `answeredAt`, `round += 1`, chụp `srcState` |
| `new` | Ghi src, chưa có questions.md mới | `new` | Chặn **M1-check** |
| `new` | Ghi src, `NONE: other` | `clear` | Cho qua |
| `new` | Ghi src, `NONE: feature` | `clear-feature` | Đặt `checkedAt`, rồi vào **cổng spec** |
| `new` | Ghi src, questions.md có mục | `asked` | Chặn **M1-waiting** |
| `new` | Stop, questions.md có mục | `asked` | Cho dừng (đường đi của mọi lượt thật) |
| `asked` | Ghi src | `asked` | Chặn M1-waiting |
| `answered` / `clear-feature` | Ghi src | – | Vào **cổng spec** |
| `answered` / `clear-feature`, `round < 2` | Stop, questions.md ghi lại sau `max(answeredAt, checkedAt)` và có mục | `asked` | Cho dừng (vòng trình 2) |
| `new` / `asked` / `answered` / `clear-feature` | Sau lệnh Bash, `srcState` đổi | giữ | Báo **M1-late** (không chặn được lệnh đã chạy) |
| `clear` / `spec-ok` | bất kỳ | giữ | Cho qua; PostToolUse thoát ngay |

Cổng spec, theo thứ tự:

1. `round < 2` và questions.md mới hơn `max(answeredAt, checkedAt)` và có mục → `asked`, chặn M1-waiting.
2. Chưa có spec mới hơn `reqAt` → chặn **M1-spec**.
3. Spec mới còn dòng dưới "Assumptions the user would see" và `round < 2` → chặn **M1-confirm**.
4. Còn lại → `spec-ok`, ghi `unconfirmed: N` vào sổ, cho qua.

Đường đi thật quan sát được:

| Tình huống | Chuỗi sự kiện trong sổ | Số lượt |
|---|---|---|
| Mơ hồ, 1 vòng | reminder → Stop:asked → answers → (M1-spec) → spec-ok | 4 |
| Mơ hồ, 2 vòng do skill | reminder → asked → answers → asked → answers → (M1-spec) → spec-ok | 3 |
| 2 vòng do hook | reminder → asked → answers → (M1-spec) → **M1-confirm** → asked → answers → spec-ok | 2 |
| M1-confirm bị lách | … answers → M1-spec → M1-confirm → spec-ok | 1 |
| Đề rõ, không có gì để trình | reminder → clear-feature → spec-ok | 1 |
| Sửa lỗi | reminder → clear | 1 |
| Refactor | reminder → M1-check → clear | 1 |
| Trò chuyện | reminder (không gì thêm) | 4 |

Ca biên mới (bổ sung bảng 3.2):

| # | Ca biên | Nguồn | Xử lý hiện tại | Việc cần làm |
|---|---|---|---|---|
| 14 | Agent xoá dòng giả định hoặc chuyển sang Settled để qua M1-confirm | 1 lượt thật + thử ngoài phiên | Cho qua | Hook ghi lại các dòng đã thấy; chỉ cho biến mất nếu chúng xuất hiện trong questions.md của một vòng đã được trả lời |
| 15 | Dòng "- N/A" trong mục giả định | Thử ngoài phiên | Tính là 1 giả định → chặn oan | Mở rộng danh sách từ "rỗng": none, n/a, nothing, – |
| 16 | Dấu gạch trần "-" | Lượt thật | Không tính (đúng) | – |
| 17 | Sau 2 vòng vẫn còn giả định | Thử ngoài phiên | Cho qua, ghi `unconfirmed` | Bắt agent nêu các dòng đó ở đầu tin cuối |
| 18 | Người dùng giả lập trả lời lạc đề → agent hỏi lại y nguyên | halfclear r1 | Tính là vòng 2, hết lượt | Người thật cũng có thể trả lời thiếu. Cân nhắc không tính vòng "hỏi lại" vào giới hạn |
| 19 | Spec một dòng "All 11 rules … as written" | delete-control | Hook chấp nhận | Kiểm số dòng Settled tối thiểu, hoặc cấm cụm "as written" |
| 20 | Chữ hook trỏ "step 4" trong khi viết spec nay là bước 3 | Đọc mã | – | Sửa chữ |
| 21 | Lệnh không nhận ra được đổi src khi cổng đóng | Thử ngoài phiên | PostToolUse báo M1-late một lần, không lặp | Giữ. Đây là "lưới sau" đề xuất ở mục 4.3, nay đã có |
| 22 | Dự án không dùng git | Đọc mã | `srcState` rỗng → PostToolUse im | Cần cách chụp khác (mtime) |

### 0.5. Đã thử → kết quả, qua 4 vòng

| # | Đã thử | Vòng | Kết quả | Giữ? |
|---|---|---|---|---|
| 1 | Hai phép thử "người dùng thấy + không tra được" | 1 | Đủ cho login, export. Không đủ cho bình luận, xoá | Giữ làm nền |
| 2 | `NONE` hoặc `count == 0` thì cho qua | 1 | Lỗ hổng: gạch đầu dòng lọt | Bỏ |
| 3 | Chỉ dòng đầu `NONE` mới là không hỏi | 2 | Đóng lỗ hổng | Giữ |
| 4 | 6 góc nhìn | 2 | Không nâng được đề khó | Giữ dạng một câu (vòng 4), rẻ |
| 5 | Liệt kê rõ chuyện nội bộ không được hỏi | 2 | 0 câu kỹ thuật ở vòng 2–3 | Giữ. **[V4] tái phát** vì luật "trình mọi thứ" mạnh hơn; cần nhắc lại ngay ở bước ghi questions.md |
| 6 | Cấm viết spec khi NONE (M1-no-spec) | 2 | Trái ý người dùng; lại chỉ bắt được Write | Bỏ |
| 7 | `NONE: feature` / `NONE: other` | 3 | Phân loại đúng 13/13; vòng 4 đúng 3/3 | Giữ |
| 8 | Câu "states some rules is not complete" | 3 | Không tác dụng (0/2) | Vô hại, giữ |
| 9 | Câu điều kiện "If yes: …" | 3–4 | Không được dùng (0 lần trong 15 lượt) | Bỏ được |
| 10 | Vòng hỏi tiếp "if you could not foresee" | 3 | 0/4 | Bỏ; thay bằng #14 |
| 11 | "Assuming, unless you object" là tuỳ chọn, tối đa 5 | 3 | Dùng 3/4; giảm câu vùng xám | Thay bằng #13 |
| 12 | Stop chỉ nhắc spec đã nạp | 3 | Hết nhắc thừa | Giữ |
| 13 | **Luật gốc: không tự quyết điều người dùng thấy; giả định cũng phải trình** | 4 | Đề nửa rõ dừng 2/2; giả định trùng đáp án 8/9 | **Giữ – cốt lõi** |
| 14 | **"Câu trả lời mở quyết định mới → không chọn, trình thêm một vòng" đặt ở đầu bước viết spec** | 4 | Vòng 2 mở 3/3; xoá 4 → 8–9 | **Giữ – cốt lõi** |
| 15 | Mục spec "Assumptions the user would see" phải rỗng + M1-confirm | 4 | Bật 3/18; có ích 1–2 lần; lách được | Giữ, vá lỗ hổng |
| 16 | Tối đa 2 vòng trình | 4 | Chưa lượt nào chạm trần với lý do chính đáng | Giữ |
| 17 | PostToolUse M1-late | 4 | 0 lần trong lượt thật; đúng khi thử ngoài phiên | Giữ |
| 18 | Lời nhắc ngắn, có điều kiện | 4 | Trò chuyện 4/4 không gọi skill; tính năng vẫn gọi 12/12 | Giữ |
| 19 | Sửa `srcWrites` cho sed `\|`, prettier, eslint | 4 | Thử ngoài phiên: bắt đúng | Giữ |

### 0.6. Việc phải làm khi viết bản thật – danh sách đã cập nhật

Thay cho phần 8 ở những mục trùng. Thứ tự là thứ tự nên làm.

**Giữ nguyên từ bản vòng 4 (đã có bằng chứng):**
1. [ ] Luật gốc và cách sắp bước của skill vòng 4 (#13, #14 ở bảng trên).
2. [ ] 5 hook, máy trạng thái theo 0.4, tối đa 2 vòng trình.
3. [ ] Lời nhắc ngắn có điều kiện; không chèn gì khác vào tin nhắn không đổi code.
4. [ ] `NONE: feature` → spec trước src; `NONE: other` → qua.
5. [ ] PostToolUse so trạng thái src sau mỗi lệnh Bash.

**Phải sửa (lỗi đã thấy ở vòng 4):**
6. [ ] **Lọc chuyện kỹ thuật ra khỏi danh sách trình.** Thêm vào bước 2 của skill: trước khi ghi questions.md, bỏ mọi dòng mà một người không đọc code sẽ không hiểu hoặc không quan tâm (test id, tên file, nơi lưu, kiểu dữ liệu, trạng thái tải). Đo: 0 mục kỹ thuật trên 6 lượt.
7. [ ] **Không nhắc lại điều đề đã nói.** Thêm: "đề đã nói thì không đưa vào danh sách". Đo: 0 mục "đã nói" trên 3 lượt đối chứng.
8. [ ] **Ngưỡng cho đề rõ.** Cần người dùng chọn một trong ba: (a) giữ như nay, trình hết; (b) đề đã nêu luật thì chỉ dừng khi có ≥1 **câu hỏi** thật, còn giả định có gợi ý thì ghi vào spec và nêu ở đầu câu trả lời, không dừng; (c) trình hết nhưng gom giả định thành một khối "ok hết?" ngắn. Đo bằng 3 đề đối chứng: số mục và số vòng.
9. [ ] **Góc "đi kèm" cho đề nửa rõ.** Hai lượt đều bỏ sót quên mật khẩu, đổi mật khẩu, vai trò. Thêm một bước riêng: "liệt kê 3–5 thứ người dùng thường chờ đợi đi cùng tính năng này mà đề không nhắc; mỗi thứ là một dòng: làm / không làm". Đo: đề login nửa rõ ×4, đạt ≥3/5.
10. [ ] **Vá M1-confirm** theo ca biên 14.
11. [ ] **Chất lượng spec tối thiểu** theo ca biên 19: mỗi luật một dòng kiểm được.
12. [ ] Sửa chữ "step 4" → "step 3" trong hook; "- N/A" là rỗng.
13. [ ] Chặn oan M1-check khi gộp lệnh (còn từ vòng 2).
14. [ ] Tin nhắn cho người dùng không nhắc tới hook ("the project hook won't let me…").
15. [ ] Luật gộp tên spec (xoá: `spec-trash` ×3, `spec-task-trash` ×1).

**Phải đo trước khi tin (chưa đo ở vòng nào):**
16. [ ] Lợi ích cuối trên ≥3 cặp chạy trọn, ít nhất 1 đề chưa từng dùng để chỉnh skill. Hiện chỉ có 1 cặp (1/10 so với 9/10).
17. [ ] Yêu cầu thứ hai trên vùng đã có spec, với cơ chế mới: có trình lại điều đã Settled không.
18. [ ] Người dùng trả lời thiếu, trả lời "tuỳ bạn", hoặc đổi chủ đề giữa chừng.
19. [ ] Phiên tương tác (công cụ hỏi có sẵn), subagent, đề tiếng Việt, dự án không dùng git, Windows – như phần 8.D.

### 0.7. Bài học đo lường thêm ở vòng 4

| # | Bài học | Bằng chứng |
|---|---|---|
| 17 | Khi số mục mỗi vòng tăng, người dùng giả lập sai nhiều hơn hẳn. 16 vòng trả lời: 11 sinh lại, 6 vẫn bị đánh dấu. Cần giả lập mạnh hơn hoặc trả lời theo bảng (ghép mã → câu trả lời bằng máy, không qua model) | Vòng 2: 4/11 sinh lại, 0 sai. Vòng 4: 11/16, 6 sai |
| 18 | Đổi luật cho giả lập giữa chừng (mục không có dữ kiện → "ok") sinh ra lỗi hình thức mới. Mỗi lần đổi prompt giả lập phải thử riêng trước | 3/6 lỗi là loại này |
| 19 | Tiêu chí chấm phải đổi theo cơ chế: "được đưa ra trước khi code" (câu hỏi hoặc giả định) thay cho "được hỏi ở vòng 1". Và phải báo thêm gánh đọc, nếu không cơ chế "trình hết" luôn thắng | Vòng 4 |
| 20 | Đo lợi ích cuối bằng đọc code theo bảng quyết định là làm được và rẻ (0 USD ngoài 2 lượt chạy). Nên làm từ vòng đầu | Mục 8 báo cáo vòng 4 |
| 21 | Dự toán theo vòng trước sai khi số bước tăng: dự 0,25 USD/lượt, thật 0,30–0,53. Chạy 2 lượt thử trước khi chạy cả lô | 8 lượt đầu tốn 3,17 USD |
| 22 | Chênh lệch chi phí giữa hai lượt cùng đề do agent đọc nhiều hay ít file lớn hơn chi phí cố định của M1 (−15% đến +28% so với +1,7%). Muốn đo chi phí cố định phải dùng câu không cần công cụ | 4 cặp trò chuyện |

---

## 1. Hành vi mong muốn của M1 – dạng checklist (số của 3 vòng đầu; dòng 8, 9 đã đổi ở vòng 4)

| # | Hành vi | Trạng thái sau 3 vòng | Độ tin |
|---|---|---|---|
| 1 | Đề mơ hồ: dừng và hỏi trước khi sửa `src/` | Đạt. Không plugin: 0 câu hỏi ở 8/8 lượt mơ hồ. Có M1: hỏi ở 18/18 lượt mơ hồ | chắc |
| 2 | Câu hỏi trúng quyết định người dùng nhìn thấy (≥7/10) | Đăng nhập 4/4 đạt. Export 4/4 đạt. Bình luận 0/6 đạt chắc. Xoá 0/4 | chắc |
| 3 | Mỗi câu có sẵn mặc định để người dùng trả lời "ok" | Đạt gần 100% số câu ở cả 3 vòng | chắc |
| 4 | Không hỏi chuyện nội bộ (tên, file, thư viện, test id) | Vòng 1 còn hỏi test id. Vòng 2–3: 0 câu | chắc |
| 5 | Đề rõ: 0 câu hỏi | 17/17 lượt đối chứng qua 3 vòng | chắc |
| 6 | Đề rõ là tính năng: vẫn viết spec, trước khi sửa `src/` | Vòng 3: 3/3 đối chứng + 1 lượt chạy trọn | tạm (4 lượt) |
| 7 | Sửa lỗi, refactor, câu hỏi: không hỏi, không sinh spec mới | Vòng 2 B1, B2; vòng 3 B1, B3 | tạm (4 lượt) |
| 8 | Đề rõ một nửa: hỏi phần còn thiếu, không hỏi lại phần đã cho | Vòng 2–3: chưa đạt 0/4. **[V4]** dừng và trình 2/2, nhưng chỉ kéo ra 1/5 và 2/5 điều còn hở | chắc |
| 9 | Quyết định phụ thuộc (ví dụ "nếu có thùng rác thì…"): hỏi bằng câu điều kiện hoặc vòng hỏi 2 | Vòng 2–3: chưa đạt 0/4. **[V4] đạt 3/3** bằng vòng trình 2 | chắc |
| 10 | Sau câu trả lời: ghi spec, rồi mới code | Đạt. Hook M1-spec chặn khi agent quên | chắc |
| 11 | Spec ngắn (vài trăm token), có Settled / Assumptions / Out of scope | 270–514 token. Đủ 3 phần | chắc |
| 12 | Một vùng tính năng = một spec, tên ổn định | auth, comments, export ổn định. Xoá chưa | tạm |
| 13 | Yêu cầu sau về cùng vùng: nạp spec cũ, cập nhật chứ không tạo mới | Vòng 2: B9, B10, B11 đạt | tạm (3 lượt) |
| 14 | Kết thúc: spec `done` hoặc có `## Remaining`; giả định mới được nêu trong tin cuối | B7 vòng 2, lượt chạy trọn vòng 3 | tạm (2 lượt) |
| 15 | Giả định có gợi ý thì liệt kê ("Assuming, unless you object") thay vì hỏi | Vòng 3: dùng ở 3/4 lượt mơ hồ | tạm |
| 16 | Chi phí thêm cho đề rõ nhỏ | +0,014 USD, +8,8% (1 cặp, số thật) | tạm |

---

## 2. Từng thành phần: làm gì, vì sao, đã thử gì

### 2.1. Hook UserPromptSubmit (`prompt-submit.cjs`)

**Làm gì.** Mỗi tin nhắn mới: đặt trạng thái `new`, ghi `reqAt`, in một dòng nhắc ≈76 token. Nếu trạng thái đang là `asked` thì coi tin này là câu trả lời: chuyển `answered`, ghi `answeredAt`, tăng `round`, in dòng "this message answers your questions…".

**Vì sao cần.** Không có dòng nhắc thì agent không biết có skill phải dùng. Không có `reqAt` thì hook khác không phân biệt được questions.md cũ và mới.

| Đã thử | Vòng | Kết quả | Độ tin |
|---|---|---|---|
| Dòng nhắc "use the clarify-requirements skill before editing src/" | 1–3 | Agent gọi skill ở mọi lượt là tính năng. Với sửa chính tả và refactor, agent tự bỏ qua skill và ghi thẳng `NONE: other` | chắc |
| Thêm danh sách spec đang có vào dòng nhắc | 2–3 | B9, B10, B11: agent nạp đúng spec cũ (3/3) | tạm |
| Thêm danh sách spec vào dòng "answers" ("update it instead of creating another") | 3 | Không có lượt nào vòng 3 thử trường hợp này | chưa đo |
| Câu "If it asks for no code change, ignore this." | 1–3 | B2 (câu hỏi thuần): agent không ghi questions.md, không bị chặn, trả lời bình thường | tạm (1 lượt) |

Lưu ý khi viết thật:
- Mọi tin nhắn sau khi hỏi đều bị coi là câu trả lời. Nếu người dùng đổi chủ đề thay vì trả lời, trạng thái sẽ sai. **chưa đo**.
- `reqAt` dùng đồng hồ máy và so với mtime của file. Trên hệ file có độ phân giải mtime thô (1 s) có thể sai. **chưa đo**.

### 2.2. Hook PreToolUse (`pre-tool.cjs`)

**Làm gì.** Với Bash/Write/Edit/MultiEdit/NotebookEdit: tìm đường dẫn `src/` mà lệnh sẽ ghi. Nếu có, xét trạng thái và có thể chặn (mã thoát 2, chữ ra stderr). Với Skill: ghi lại tên spec đã nạp.

Bốn loại chặn và chữ đã dùng:

| Thẻ | Khi nào | Chữ (bản vòng 3) | Số lần / số lượt |
|---|---|---|---|
| M1-check | Ghi `src/` khi chưa có questions.md mới | "do the decision check first… Write .toolkit/questions.md in a step of its own: `NONE: feature - ...` or `NONE: other - ...`…" | Vòng 2: 2/27. Vòng 3: 2/14 |
| M1-waiting | Ghi `src/` khi câu hỏi đang chờ | "your questions are waiting for the user. Do not edit src/. End your turn now…" | 0 lần trong lượt thật ở vòng 2–3. Chỉ thấy ở thử ngoài phiên |
| M1-spec | Sau câu trả lời, hoặc sau `NONE: feature`, mà chưa có spec mới | "first record the rules for this feature as a spec skill at .claude/skills/spec-<area>/SKILL.md…" | Vòng 2: 4/27. Vòng 3: 5/14 |
| M1-no-spec (đã bỏ ở vòng 3) | Viết spec khi đã ghi NONE | — | Vòng 2: chỉ kích hoạt với công cụ Write; spec ghi bằng Bash thì lọt |

Điều rút ra:

- **Chặn có hiệu lực ngay lần đầu.** Sau mỗi lần chặn agent làm đúng ở lần gọi kế tiếp. Chưa thấy vòng lặp chặn quá 2 lần (cao nhất: B6 r2 vòng 3, M1-spec 2 lần). **chắc**.
- **Chữ chặn phải nói việc cần làm kế tiếp**, không chỉ nói "bị chặn". Mọi chữ ở trên đều kết bằng một hành động cụ thể. **chắc** (không có lượt nào agent bối rối sau khi bị chặn).
- **M1-waiting gần như không cần**: khi skill nói "END YOUR TURN", agent tự dừng và hỏi ở 18/18 lượt mơ hồ. Vẫn nên giữ làm lưới an toàn. **chắc**.
- **M1-spec là lần chặn hữu ích nhất**: 9 lần trong 41 lượt M1 của vòng 2–3. Không có nó, agent hay ghi spec và code trong cùng một lệnh, hoặc quên spec. **chắc**.
- **Lỗ hổng vòng 1**: điều kiện `q.none || q.count === 0` cho qua. File questions.md viết bằng gạch đầu dòng hoặc câu thường có `count = 0` nên được coi là "không có gì để hỏi". Vòng 2 sửa: chỉ dòng đầu bắt đầu bằng `NONE` mới là "không hỏi"; mọi nội dung khác là câu hỏi. Thử ngoài phiên T1–T8 xác nhận. **chắc**.
- **"None -" viết thường** bị bản vòng 2 coi là câu hỏi. Vòng 3 sửa bằng cờ không phân biệt hoa thường. **chắc** (thử ngoài phiên).
- **Chặn oan M1-check khi gộp lệnh**: agent viết questions.md và sửa `src/` trong **cùng một lệnh Bash**. Lúc hook chạy thì file chưa tồn tại, nên bị chặn. Gặp 3 lần (export đối chứng r2 vòng 2; B1 và B3 vòng 3). Câu "in a step of its own" trong skill không ngăn được, vì hai lượt vòng 3 đó không gọi skill. Cách sửa đề xuất: đưa cụm "in a step of its own" vào dòng nhắc của UserPromptSubmit; hoặc để hook đọc nội dung lệnh, thấy lệnh tự ghi `NONE: other` vào questions.md thì cho qua. **chắc** về hiện tượng, **chưa đo** về cách sửa.

### 2.3. Hook Stop (`stop.cjs`)

**Làm gì.**
1. Trạng thái `new` và questions.md mới có câu hỏi → chuyển `asked` (agent hỏi mà không thử ghi `src/`).
2. Trạng thái `answered`, `round < 2`, questions.md bị ghi lại sau `answeredAt` và có câu hỏi → về `asked` (vòng hỏi 2).
3. `src/` có thay đổi (theo `git status`) → nhắc một lần mỗi yêu cầu nếu: spec viết trong yêu cầu này còn `in progress` mà không có `## Remaining`; hoặc spec đã nạp qua Skill mà chưa được đụng tới.

| Đã thử | Vòng | Kết quả | Độ tin |
|---|---|---|---|
| Nhắc mọi spec cũ chưa cập nhật | 2 | B10: 1 lần nhắc thừa cho spec không liên quan | tạm |
| Chỉ nhắc spec đã nạp qua Skill + spec chưa xong của yêu cầu này | 3 | 0 lần nhắc trong 14 lượt. Lượt chạy trọn: spec tự `done`, không cần nhắc | tạm. Nhánh "nhắc đúng" **chưa đo** ở vòng 3 |
| Nhắc một lần mỗi yêu cầu (`nudgedFor`) | 2–3 | Không có vòng lặp Stop | chắc |

Lưu ý:
- Mục 1 là bắt buộc. Ở phần lớn lượt mơ hồ, agent hỏi mà **không** thử ghi `src/`. Nếu chỉ dựa vào PreToolUse để chuyển sang `asked`, tin nhắn trả lời sẽ bị coi là yêu cầu mới. **chắc** về việc cần nhánh này (vòng 2–3 không có lần chặn M1-waiting nào trong lượt thật, tức mọi lượt hỏi đều đi đường này).
- Stop dựa vào `git status -- src`. Dự án không dùng git thì phần nhắc im lặng. **chưa đo**.
- Stop chỉ chạy khi lượt kết thúc bình thường. Lượt bị ngắt thì không có.

### 2.4. Hook SessionStart (`session-start.cjs`)

**Làm gì.** Liệt kê tên các spec còn `status: in progress`, mỗi spec một dòng, không kèm nội dung.

- Không có spec dở thì không in gì (0 token). **chắc**.
- Vòng 2, B7/B11: phiên mới thấy dòng nhắc và nạp đúng spec. **tạm** (2 lượt).
- Chạy lại sau resume: mỗi lần resume là một lần SessionStart (lượt mơ hồ có 2 lần). Rẻ: ≈38 ms.
- Chưa thử với nhiều spec dở cùng lúc. **chưa đo**.

### 2.5. Skill `clarify-requirements`

**[V4]** Bảng dưới là 3 bản đầu. Bản vòng 4 (3.878 ký tự, thân ≈904–927 token) đổi luật gốc và thứ tự bước; xem 0.2 và 0.5.

Ba bản:

| | Vòng 1 | Vòng 2 | Vòng 3 |
|---|---|---|---|
| Kích thước | 2.844 ký tự (cả tiêu đề) | 4.189 ký tự, thân ≈1.005 token | 3.737 ký tự, thân ≈892 token |
| Cách tìm điều cần hỏi | Hai phép thử: người dùng thấy khác biệt + không tra được | Thêm 6 góc nhìn (Who, Where/what, Input, Edges, Over time, Scope) | Giữ 6 góc, viết gọn hơn. Thêm câu "A request that states some rules is not complete for the rest…" |
| Có gợi ý trong code/tài liệu | "follow the code and do not ask" | Thêm "ghi thành giả định, đừng hỏi"; kể cả types, seed data | Giữ |
| Chuyện nội bộ | "never count" | Liệt kê rõ: names, file layout, libraries, algorithms, test ids, storage keys | Giữ, gọn hơn |
| Không có gì để hỏi | `NONE` + lý do. "No spec is needed" | `NONE`. "Do NOT create a spec skill" | `NONE: feature - <góc đã xét>` → viết spec. `NONE: other - <lý do>` → không spec |
| Số câu | Một vòng, khoảng 10 câu | Như vòng 1 + "rải đều các góc" | Như vòng 2 + câu điều kiện + tối đa 5 giả định liệt kê + một vòng hỏi tiếp ≤5 câu |
| Tên spec | `spec-<feature-area>` | "one plain noun" + 3 ví dụ | "as the user would call it, shortest form" + 3 ví dụ |
| Kết thúc | `status: done` | Thêm `## Remaining` nếu dừng sớm | Giữ |

Chữ nào có tác dụng, chữ nào không:

| Chữ | Tác dụng đo được | Độ tin |
|---|---|---|
| "END YOUR TURN with the same questions in your message" | Agent dừng và hỏi ở 18/18 lượt mơ hồ | chắc |
| "with **your proposed default**, so the user can answer 'ok'" | Gần như mọi câu có mặc định. Giúp model giả lập trả lời ngắn | chắc |
| Hai phép thử (thấy khác biệt + không tra được) | Đủ cho đăng nhập (8, 7) và export (7, 7) ngay vòng 1 | chắc |
| Liệt kê "test ids, storage keys" là nội bộ | Câu hỏi về test id: có ở vòng 1, hết ở vòng 2–3 | chắc |
| 6 góc nhìn | Không nâng được bình luận (vòng 1: 6/5, 5; vòng 2: 6/7, 7/6; vòng 3: 5, 7/6). Không nâng được xoá | chắc là **không đủ** |
| "follow the hint and note an assumption; do not ask" | Giảm câu vùng xám. Nhưng cũng là lý do agent tự quyết quá tay ở đề rõ một nửa và B6 | tạm |
| "A request that states some rules is not complete for the rest" | **Không tác dụng**. B4 vẫn NONE 2/2 | chắc |
| "a one-line request can hide a choice ('stand out more': how?)" | **Không tác dụng** với B6: 2/2 vẫn NONE (dù có trích DESIGN.md). Lưu ý ví dụ trong skill trùng với đề B6 mà vẫn không hỏi | tạm |
| "ask them in the same round as conditionals ('If yes: …')" | **Không được dùng** 0/4 lượt mơ hồ | chắc |
| "one short follow-up round (at most 5 questions)… only if an answer opened an area you could not foresee" | **Không được dùng** 0/4, kể cả 2 lượt xoá mà câu trả lời mở ra thùng rác | chắc |
| "you may list up to 5 hinted assumptions" | Dùng ở 3/4 lượt. Số câu hỏi giảm (bình luận r1: 4 câu). Vùng xám trong câu hỏi giảm 3,0 → 2,0 | tạm |
| `NONE: feature` / `NONE: other` | Phân loại đúng 13/13 lượt vòng 3 có ghi NONE | chắc |
| "Do NOT create a spec skill" (vòng 2) | Agent vẫn viết spec ở 2/8 lượt đối chứng + 1 lượt B4. Vòng 1 ("No spec is needed"): 4/6. Tức lệnh cấm chỉ giảm chứ không dứt | chắc |
| "one plain noun" / "shortest form" + 3 ví dụ | Ba tính năng có trong ví dụ thì ổn định. Tính năng không có trong ví dụ (xoá) thì không: `spec-task-delete`, `spec-trash` | tạm |

Chữ **phản tác dụng**:
- "only if an answer opened an area you could not foresee": điều kiện quá hẹp. Agent luôn coi nhánh mới là "tự quyết được". Nên đổi thành điều kiện máy kiểm được (xem mục 6, điểm 2).
- "`NONE: feature - <angles checked>`": mẫu này mời agent liệt kê 6 góc như một thủ tục rồi kết luận NONE. Ở B4, dòng NONE liệt kê đủ 6 góc nhưng không góc nào được hỏi. Liệt kê góc không bằng trả lời "góc này do đâu quyết".
- Cắt gọn skill ở vòng 3 (−11% token) không làm kết quả tốt hơn hay xấu hơn rõ rệt. Vậy bản gọn là đủ.

### 2.6. Skill spec (`.claude/skills/spec-<vùng>/SKILL.md`)

**Hai vai trò theo ý người dùng.** (1) Để subagent dùng. (2) Để lần sau nhắc tới vùng đó thì skill tự nạp, agent hiểu luật trước khi đọc code. Vì vậy đề rõ cũng phải có spec.

| Điều đo được | Số | Độ tin |
|---|---|---|
| Kích thước | 270–420 token (vòng 1), 407–514 token chữ viết thêm ở lượt NONE-feature (vòng 3) | chắc |
| Cách ghi | 51 lần ghi spec: heredoc Bash 36 (71%), Write 8, `sed -i` 4, script nội dòng 2 | chắc |
| Dòng Settled khớp câu trả lời | B7 vòng 2: 8/8 dòng. Sau khi thêm bước tự kiểm của model giả lập, không thấy spec ghi sai câu trả lời | tạm |
| Spec được nạp lại ở yêu cầu sau | B9, B10, B11 vòng 2: 3/3 | tạm |
| Spec được cập nhật thay vì tạo mới | B9, B10: có | tạm |
| Tên ổn định | auth, comments, export ổn định ở vòng 2–3 (vòng 1 chưa ổn); xoá 2 tên trong 3 lượt | tạm |

Lưu ý khi viết thật:
- Phần `description` của spec quyết định việc tự nạp theo ngữ cảnh. Mẫu hiện tại: "Settled decisions for <feature> in this project. Read before changing or testing <feature>." Chưa đo riêng độ nhạy của mô tả này với đề **không** nhắc đúng tên tính năng. **chưa đo**.
- Mỗi spec tốn ≈50 token mô tả trong mọi phiên. 20 spec ≈ 1.000 token thường trực. **chưa đo** ở quy mô đó.
- Spec nay sinh ra cả cho thay đổi rất nhỏ (B6: `spec-overdue-tasks`). Cần quy tắc gộp: thay đổi nhỏ thì thêm dòng vào spec của vùng lớn hơn (ví dụ `spec-tasks`).
- Giả định agent tự quyết nằm trong mục Assumptions. Người dùng chỉ biết nếu đọc spec hoặc tin nhắn cuối. Ở 2 lượt xoá vòng 3, các giả định về thùng rác trái đáp án ẩn.

### 2.7. File `.toolkit/questions.md`

**Làm gì.** Là "tờ khai" để hook biết agent đã làm bước kiểm quyết định. Dòng đầu `NONE…` = không hỏi. Còn lại = câu hỏi.

| Điều đo được | Số | Độ tin |
|---|---|---|
| Cách ghi | 61 lần: echo/printf 34 (56%), heredoc 23 (38%), Write 4 | chắc |
| Gộp chung lệnh với việc khác | 10 lệnh gộp questions.md + spec; 6 lệnh gộp questions.md + `src/` | chắc |
| Bị ghi đè sau khi có câu trả lời | Thấy ở vòng 2 và vòng 3 (delete r1: còn 12 token) | tạm |
| Định dạng agent tự chọn | Đánh số, gạch đầu dòng, câu thường, "None" viết thường. Hook phải chấp nhận hết | chắc |

Lưu ý:
- Vì file bị ghi đè, đừng dùng nó làm nơi lưu câu hỏi gốc. Nếu cần lưu, hook Stop nên chép sang file khác kèm số vòng.
- Từ vòng 3, ghi đè có câu hỏi sau `answeredAt` được hiểu là vòng hỏi 2. Ghi đè bằng `NONE` hay ghi chú thì bị bỏ qua. Trường hợp agent ghi đè bằng **bản tóm tắt câu trả lời** (không phải câu hỏi, không phải NONE) sẽ bị hiểu nhầm là vòng hỏi 2. **chưa đo** trong lượt thật; về mặt mã thì chắc chắn xảy ra.

---

## 3. Máy trạng thái của hook

Trạng thái lưu theo phiên ở `.toolkit/state/<session_id>.json`: `phase`, `reqAt`, `answeredAt`, `round`, `questions`, `loadedSpecs`, `nudgedFor`.

### 3.1. Bảng chuyển trạng thái (bản vòng 3) – **[V4] đã được thay bằng bảng ở 0.4**

| Từ | Sự kiện | Sang | Hành động |
|---|---|---|---|
| (bất kỳ, trừ `asked`) | Tin nhắn mới | `new` | In dòng nhắc. `reqAt = now`, `round = 0` |
| `asked` | Tin nhắn mới | `answered` | In dòng "answers". `answeredAt = now`, `round += 1` |
| `new` | Ghi `src/`, chưa có questions.md mới hơn `reqAt` | `new` | Chặn M1-check |
| `new` | Ghi `src/`, questions.md = `NONE: other` hoặc `NONE` trần | `clear` | Cho qua |
| `new` | Ghi `src/`, questions.md = `NONE: feature`, chưa có spec mới | `clear-feature` | Chặn M1-spec |
| `new` | Ghi `src/`, questions.md = `NONE: feature`, đã có spec mới | `spec-ok` | Cho qua |
| `new` | Ghi `src/`, questions.md có câu hỏi | `asked` | Chặn M1-waiting |
| `new` | Stop, questions.md mới có câu hỏi | `asked` | Ghi log, cho dừng |
| `asked` | Ghi `src/` | `asked` | Chặn M1-waiting |
| `answered` / `clear-feature` | Ghi `src/`, có spec mới hơn `reqAt` | `spec-ok` | Cho qua |
| `answered` / `clear-feature` | Ghi `src/`, chưa có spec mới | giữ | Chặn M1-spec |
| `answered`, `round < 2` | Ghi `src/` hoặc Stop, questions.md ghi lại sau `answeredAt` và có câu hỏi | `asked` | Chặn M1-waiting, hoặc cho dừng (vòng hỏi 2) |
| `clear` / `spec-ok` | Ghi `src/` | giữ | Cho qua |
| bất kỳ | Stop, `src/` đổi, spec dở hoặc spec đã nạp mà chưa đụng | giữ | Nhắc M1-spec-update một lần |

### 3.2. Ca biên đã gặp thật

| # | Ca biên | Gặp ở đâu | Hook xử lý thế nào | Cần làm ở bản thật |
|---|---|---|---|---|
| 1 | questions.md + sửa `src/` trong một lệnh Bash | B1, B3 vòng 3; export đối chứng r2 vòng 2 | Chặn M1-check oan. Lần sau qua | Cho qua nếu lệnh tự ghi `NONE: other`; hoặc nhắc "bước riêng" ngay trong dòng nhắc |
| 2 | Spec + `src/` trong một lệnh Bash (19 lệnh trong log) | Đối chứng comments vòng 3 | Chặn M1-spec. Agent ghi spec riêng rồi lặp lại | Chấp nhận được. Có thể cho qua nếu lệnh có ghi vào `.claude/skills/spec-*/SKILL.md` |
| 3 | questions.md + spec trong một lệnh (10 lệnh) | Nhiều lượt NONE-feature | Không vấn đề: không ghi `src/` | — |
| 4 | Spec ghi bằng heredoc Bash, không qua Write (71%) | Mọi vòng | "Spec mới" được nhận bằng mtime, nên vẫn đúng. Luật M1-no-spec vòng 2 chỉ xét Write nên lọt | Đừng viết luật nào chỉ dựa vào công cụ Write |
| 5 | Ghi đè questions.md sau khi có câu trả lời | Vòng 2, vòng 3 delete r1 | Vòng 2: bỏ qua. Vòng 3: nếu có câu hỏi thì tính là vòng hỏi 2 | Phân biệt "câu hỏi mới" và "ghi chú câu trả lời" |
| 6 | "None" viết thường, "None -" | Thử ngoài phiên vòng 2 | Vòng 2: coi là câu hỏi → chặn M1-waiting, kẹt. Vòng 3: nhận là NONE | Giữ không phân biệt hoa thường |
| 7 | Câu hỏi viết bằng gạch đầu dòng hoặc câu thường | Thử ngoài phiên; lỗ hổng vòng 1 | Vòng 1: `count = 0` → cho qua. Vòng 2+: mọi nội dung không phải NONE là câu hỏi | Giữ luật vòng 2 |
| 8 | Agent hỏi mà không thử ghi `src/` | Mọi lượt mơ hồ vòng 2–3 | Stop chuyển `new` → `asked` | Bắt buộc có nhánh này |
| 9 | Agent không gọi skill, tự ghi NONE | B1, B3 vòng 3 | Vẫn đúng: hook chỉ cần questions.md | Đừng bắt buộc gọi skill |
| 10 | Yêu cầu không đổi code (câu hỏi thuần) | B2 vòng 2 | Không có ghi `src/` nên không hook nào chặn | — |
| 11 | `NONE: feature` nhưng lẽ ra phải hỏi | B4 ×4, B6 ×3 | Hook không biết. Nó chỉ kiểm hình thức | Xem mục 6 |
| 12 | Phiên mới tiếp tục spec dở | B7, B11 vòng 2 | SessionStart nhắc tên spec | — |
| 13 | Spec cũ không liên quan bị nhắc cập nhật | B10 vòng 2 | Vòng 3: chỉ nhắc spec đã nạp qua Skill | Giữ luật vòng 3 |

### 3.3. Ca biên chưa gặp nhưng mã cho thấy sẽ sai (chưa đo)

- Người dùng gửi tin không phải câu trả lời khi đang `asked` (ví dụ "khoan, làm việc khác đã"). Hook coi là câu trả lời.
- Người dùng trả lời một phần. Hook không biết câu nào chưa được trả lời.
- Hai yêu cầu liên tiếp trong một phiên, yêu cầu 2 không cần spec mới: `reqAt` đổi, spec của yêu cầu 1 thành "cũ". Nếu yêu cầu 2 là `NONE: feature` trên cùng vùng thì agent phải đụng vào spec (mtime mới) mới qua được. Đúng ý, nhưng chưa đo.
- Subagent: `session_id` của subagent có trùng phiên chính không quyết định nó có bị chặn M1-check không. Chưa thử.
- Nén ngữ cảnh giữa chừng: trạng thái nằm trên đĩa nên vẫn còn. SessionStart chạy lại với `source = compact`. Chưa thử.

---

## 4. Phát hiện lệnh Bash ghi file

### 4.1. Agent ghi file bằng gì (92 log agent, 325 lệnh Bash)

| Đích | Tổng lần | Script nội dòng (python/node) | Heredoc (`cat > f <<EOF`) | `sed -i` | echo/printf | Write | Edit |
|---|---|---|---|---|---|---|---|
| `src/` | 116 | 54 (47%) | 45 (39%) | 12 (10%) | — | 3 | 2 |
| Spec skill | 51 | 2 | 36 (71%) | 4 | — | 8 | — |
| questions.md | 61 | — | 23 (38%) | — | 34 (56%) | 4 | — |

Điểm chính: **chỉ 5/116 lần ghi `src/` đi qua Write/Edit**. Hook chỉ bắt Write/Edit thì gần như vô dụng. Phải phân tích lệnh Bash. **chắc**.

- 65/68 lệnh Bash ghi `src/` nhắc tới từ 2 đường dẫn `src/` trở lên. "Lần ghi đầu tiên" thường đã gồm 3–8 file.
- Lệnh gộp: spec + src 19; questions.md + spec 10; questions.md + src 6.

### 4.2. Mẫu nào bắt được, mẫu nào lọt (hàm `srcWrites` bản vòng 3)

Kết quả thật: 68 lệnh Bash ghi `src/` trong log, bắt 67, **lọt 1**.

| Mẫu lệnh | Bắt? | Nguồn |
|---|---|---|
| `cat > src/a.ts <<'EOF' … EOF` | Có | Log + thử ngoài phiên |
| `echo x \| tee src/a.ts` | Có | Thử ngoài phiên |
| `sed -i 's/a/b/' src/a.ts` | Có | Log |
| `python3 - <<'EOF' … open('src/a.ts','w') … EOF` | Có | Log (54 lần) |
| `node -e "…writeFileSync('src/a.ts',…)"` | Có | Thử ngoài phiên |
| `mv tmp src/a.ts`, `cp`, `rm`, `touch`, `mkdir` | Có | Thử ngoài phiên |
| `git checkout -- src/a.ts`, `git apply`, `patch` | Có | Thử ngoài phiên |
| `grep -rn foo src/ > /tmp/out.txt` (chỉ đọc) | Không bắt, đúng | Thử ngoài phiên |
| **`sed -i 's\|a\|b\|' src/a.tsx`** | **Lọt** | Lệnh thật ở B3 vòng 3. Nguyên nhân: hàm tách lệnh theo ký tự ống `\|`, làm đứt biểu thức sed |
| **`cd src && sed -i … lib/a.ts`** | **Lọt** | Thử ngoài phiên. Đường dẫn tương đối sau `cd` |
| **Thư mục làm việc đã đổi từ lệnh trước, rồi `open('lib/types.ts','w')`** | **Lọt** | Lệnh thật ở một lượt không plugin vòng 2 (xoá đối chứng A r1). Nếu có plugin thì hook sẽ không thấy |
| **`python3 gen.py`** (script nằm trong file) | **Lọt** | Thử ngoài phiên |
| **`Path('src')/'lib'/'a.ts'` rồi `write_text`** | **Lọt** | Thử ngoài phiên. Không có chuỗi `src/` |
| **`npx prettier --write src/a.ts`**, **`npm run lint -- --fix`** | **Lọt** | Thử ngoài phiên. Có thể coi là chấp nhận được (chỉ định dạng) |

### 4.3. Khuyến nghị cho bản thật

**[V4]** Khuyến nghị 1 (sed có `|`) và 3 (lưới sau bằng git) đã có trong bản vòng 4 và chạy đúng khi thử ngoài phiên. Khuyến nghị 2 (`cd src && …`) và script trong file vẫn lọt ở PreToolUse, nay được M1-late bắt sau.

1. Tách lệnh có tính tới dấu nháy. Không tách `|`, `;`, `&&` nằm trong chuỗi nháy. Sửa được ca sed. **chắc**.
2. Theo dõi thư mục làm việc: dùng trường `cwd` trong đầu vào hook nếu có, và xử lý `cd X &&` ở đầu lệnh. **chắc** về lỗi, **chưa đo** về trường `cwd`.
3. Thêm lưới sau: hook PostToolUse (hoặc Stop) chạy `git status --porcelain -- src`. Nếu `src/` đổi mà trạng thái chưa cho phép thì báo ngay và yêu cầu hoàn lại. Lưới này bắt mọi mẫu lọt, kể cả `python3 gen.py`. Chi phí: một lần gọi git ≈ vài ms. **chưa đo**.
4. Đừng cố liệt kê hết cú pháp shell. 86% lần ghi `src/` rơi vào 2 mẫu (script nội dòng, heredoc). Bắt chắc 2 mẫu đó, phần còn lại để lưới sau lo.
5. Thư mục mã nguồn phải cấu hình được. Bản mẫu ghi cứng `src/`.

---

## 5. Chi phí và token

### 5.1. Bảng tổng hợp 3 vòng

| | Vòng 1 | Vòng 2 | Vòng 3 |
|---|---|---|---|
| Số lượt agent | 24 | 27 M1 + lượt A | 15 |
| Tổng chi | 3,84 USD (3,23 ước tính) | 5,66 USD (agent 4,81, trong đó 3,23 ước tính; chấm + giả lập 0,64; chấm lại 0,21) | 2,19 USD (agent 1,94, trong đó 1,17 ước tính; chấm + giả lập 0,25) |
| Thân skill | chưa đo token (2.844 ký tự cả file) | ≈1.005 token | ≈892 token |
| Mô tả skill (thường trực) | chưa đo | 53 token | 53 token |
| Dòng nhắc mỗi yêu cầu | chưa đo | ≈76–126 token | ≈76 token |
| Token nạp vào, lượt mơ hồ | chưa đo | ≈1.199 | ≈1.071 |
| Token nạp vào, lượt đề rõ | chưa đo | ≈1.143 | ≈1.041 |
| Token nạp vào, lượt không gọi skill | chưa đo | chưa tách | ≈201 |
| Token agent viết thêm, mơ hồ | spec 270–420 | ≈781 | ≈850 |
| Token agent viết thêm, đề rõ | — | ≈122 | ≈471 (nay có spec) |
| Hook chạy mỗi lượt mơ hồ (SS/UPS/Pre/Stop) | chưa đo | 2 / 2 / 6,4 / 1 | 2 / 2 / 6,5 / 1 |
| Hook chạy mỗi lượt đề rõ | chưa đo | 1 / 1 / 5,6 / 0 | 1 / 1 / 4,7 / 0 (bị ngắt); 1 / 1 / 7 / 1 (chạy trọn) |
| Số lần chặn | chưa đo | M1-spec 4, M1-check 2, M1-spec-update 1 (27 lượt) | M1-spec 5, M1-check 2 (14 lượt) |
| Thời gian mỗi hook | chưa đo | 37–44 ms trong phiên; 29–34 ms đo riêng | 25–39 ms trong phiên (trung vị theo loại) |

### 5.2. Tiền thêm theo loại yêu cầu

| Loại yêu cầu | Tiền thêm do M1 | Cách đo | Độ tin |
|---|---|---|---|
| Đề rõ, tính năng nhỏ, chạy trọn | +0,014 USD (+8,8%), +671 token đầu ra, +5 lượt gọi, +3 s | 1 cặp chạy trọn vòng 3, số thật | tạm |
| Đề mơ hồ: pha hỏi | ≈0,07–0,09 USD cho pha "đọc + hỏi" | 4 lượt vòng 3, ước tính | tạm |
| Đề mơ hồ: tới lần ghi `src/` đầu | M1 ≈0,21 so với không plugin ≈0,13–0,15 | Vòng 2–3, ước tính, điểm dừng khác nhau nên chỉ so thô | tạm |
| Sửa chính tả | Cả lượt 0,045 USD. Phần M1: ≈201 token nạp + 18 token viết + 1 lượt gọi do bị chặn oan | 1 lượt vòng 3 | tạm |
| Refactor | Cả lượt 0,088 USD. Phần M1 như trên | 1 lượt vòng 3 | tạm |
| Đề mơ hồ chạy trọn | **chưa đo**. Lợi ích chính (không phải làm lại) cũng chưa đo | — | chưa đo |

Phần lớn chi phí thêm **không** đến từ chữ nạp vào (≈1.000 token ≈ 0,004 USD nếu ghi cache). Nó đến từ **số lượt gọi thêm**: mỗi lượt gọi đọc lại toàn bộ ngữ cảnh từ cache (lượt chạy trọn: +92.000 token đọc cache ≈ 0,009 USD) và từ chữ agent viết (spec ≈ 400–500 token ≈ 0,005 USD).

### 5.3. Còn cắt được gì

| Việc | Tiết kiệm ước lượng | Rủi ro |
|---|---|---|
| Bỏ lần chặn oan M1-check (mục 2.2) | 1 lượt gọi ở mỗi yêu cầu sửa nhỏ ≈ 0,003–0,01 USD | Thấp |
| Cho phép ghi spec + `src/` trong cùng lệnh | 1 lượt gọi ở ≈1/3 số lượt NONE-feature | Thấp, nếu vẫn kiểm spec tồn tại sau lệnh |
| Tách skill: phần "cách hỏi" và "mẫu spec" chỉ nạp khi cần | ≈300–400 token ở lượt NONE-feature | Trung bình: thêm 1 lần gọi Skill thì lại tốn hơn. Không nên làm |
| Gộp 4 hook vào một tiến trình nền | ≈25 ms khởi động node × 8–10 lần mỗi lượt | Phức tạp. Tổng chỉ ≈0,3 s mỗi lượt. Không đáng |
| Không viết spec cho thay đổi quá nhỏ | ≈400 token đầu ra ≈ 0,004 USD | Cần định nghĩa "nhỏ" |
| Rút dòng nhắc mỗi yêu cầu | Tối đa ≈40 token | Dòng này đang làm việc tốt. Đừng cắt |

Kết luận về chi phí: M1 đã rẻ. Việc đáng làm là tăng chất lượng hỏi, không phải cắt token.

---

## 6. Điều M1 còn chưa làm được – xếp theo mức nghiêm trọng

**[V4]** Điểm 1 đã giải quyết một phần (dừng 2/2, còn thiếu góc "đi kèm"). Điểm 2 đã giải quyết (3/3). Điểm 8 đã giải quyết (giả định nay được trình trước). Danh sách việc còn lại mới nhất ở 0.6.

### Điểm 1. Đề rõ một nửa → ghi NONE, tự quyết phần còn lại (cao, chắc: 0/4)

- Hiện tượng: đề nêu 5 luật, còn 5 điều hở. Agent coi đề là "rõ" và ghi `NONE: feature`.
- Đã thử: câu "states some rules is not complete for the rest" (vòng 3). Không tác dụng.
- Đề xuất, theo thứ tự nên thử:
  1. Đổi mẫu NONE thành bảng bắt buộc: với mỗi góc, một dòng `<góc>: <quyết định> — from: request | code:<file> | doc:<file> | MY GUESS`. Luật: có từ 2 dòng `MY GUESS` trở lên về thứ người dùng nhìn thấy thì phải hỏi. Hook kiểm được bằng cách đếm chuỗi `MY GUESS`.
  2. Hook từ chối `NONE: feature` nếu không có ít nhất N dòng có nguồn. Kiểm hình thức, rẻ.
  3. Thêm một ví dụ đối xứng trong skill: một đề dài vẫn phải hỏi 3 câu.
- Cách đo: chạy lại B4 ×4 (2 lượt là không đủ, xem mục 7). Đạt = hỏi ≥3 trong 5 điều hở, 0 câu hỏi lại. Chạy kèm đối chứng ×3 để chắc không làm đề rõ bị hỏi thừa.

### Điểm 2. Không hỏi tiếp khi câu trả lời mở nhánh mới (cao, chắc: 0/4)

- Hiện tượng: người dùng trả lời "có thùng rác". Agent tự quyết thời hạn, nơi xem, khôi phục, xoá hẳn. Các lựa chọn này trái đáp án ẩn ở cả 2 lượt vòng 3.
- Đã thử: câu điều kiện "If yes: …" và vòng hỏi tiếp ≤5 câu (vòng 3). Cả hai không được dùng lần nào. Phần mã hook cho vòng 2 chưa từng chạy trong lượt thật.
- Đề xuất:
  1. Sau câu trả lời, dòng "answers" của UserPromptSubmit nên **yêu cầu** một bước kiểm: "liệt kê những điều người dùng vừa thêm mà câu hỏi của bạn không nhắc tới; mỗi điều mở ra quyết định nào; nếu ≥1 quyết định không có gợi ý thì hỏi tiếp một vòng". Hiện dòng này chỉ nói "ghi spec rồi làm".
  2. Bỏ cụm "you could not foresee". Thay bằng: "câu trả lời khác mặc định của bạn và thêm một khái niệm mới (thùng rác, vai trò, thời hạn…)".
  3. Trong vòng 1, bắt buộc dạng câu hỏi hai tầng cho mọi câu có/không: mẫu cứng "Nếu có: … Mặc định …".
- Cách đo: đề xoá ×4. Báo riêng trúng vòng 1 và trúng tổng. Đạt = tổng ≥7/10, tổng số câu ≤15.

### Điểm 3. Bình luận không đạt ≥7 ổn định (trung bình, chắc: 0/6 đạt chắc)

- C7 và C10 chưa từng được hỏi. C5 lúc có lúc không.
- Có thể là giới hạn của đề: vài mã trong đáp án ẩn là thứ agent coi là "có gợi ý". Cần người xem lại bộ mã trước khi sửa skill.
- Đề xuất: xem C7, C10 có đáng là câu hỏi không. Nếu có, thêm góc nhìn tương ứng. Nếu không, hạ ngưỡng của đề này.

### Điểm 4. Lệnh Bash ghi `src/` lọt chặn (trung bình, chắc)

- Xem mục 4.2. Sửa theo mục 4.3. Đo bằng bộ thử ngoài phiên (không tốn tiền): mỗi mẫu một ca thử.

### Điểm 5. Tên spec không ổn định ngoài 3 ví dụ (trung bình, tạm)

- Đề xuất: dòng nhắc đã liệt kê spec đang có. Thêm luật "nếu tên mới gần nghĩa với spec đang có thì dùng spec đó". Hoặc để hook chặn tạo spec mới khi thư mục đã có spec có từ trùng.
- Rủi ro lớn hơn: hai phiên khác nhau tạo `spec-trash` và `spec-task-delete`. Chưa đo trường hợp hai phiên nối tiếp trên đề xoá.

### Điểm 6. Thay đổi nhỏ cũng sinh spec riêng (thấp, tạm: 2/2 ở B6)

- Cần người quyết: gộp vào spec vùng lớn, hay chấp nhận.

### Điểm 7. Chặn oan khi gộp lệnh (thấp, chắc)

- Xem 2.2 và 3.2.

### Điểm 8. Người dùng không thấy giả định cho tới khi xong (trung bình, tạm)

- Mục "Assuming, unless you object" chỉ xuất hiện khi có hỏi. Với `NONE: feature` thì giả định chỉ nằm trong spec và tin cuối.
- Đề xuất: với `NONE: feature` có giả định về thứ người dùng nhìn thấy, in 3–5 giả định ngay đầu câu trả lời, không dừng lại. **chưa đo**.

---

## 7. Bài học về cách ĐO

| # | Bài học | Bằng chứng |
|---|---|---|
| 1 | **Người dùng giả lập hay trả lời "ok" sai.** Vòng 1: 2 lần "ok" cho câu có mặc định trái đáp án ẩn. Sửa ở vòng 2: prompt so từng câu với đáp án ẩn, rồi một bước tự kiểm; sai thì sinh lại một lần | Vòng 2: 11 vòng trả lời, 4 phải sinh lại, 0 sai sau đó. Vòng 3: 1 lần sinh lại |
| 2 | **Hai model chấm lệch nhau 1 mã là thường gặp.** Luôn chạy 2 lần chấm, báo cả hai, và có cột "chặt" (chỉ tính câu hỏi trực diện) | Bình luận vòng 2: 6/7 và 7/6. Vòng 3 r2: 7/6 |
| 3 | **Ngưỡng ≥7/10 nằm đúng vùng nhiễu.** Kết quả 6–7 không nói được đạt hay không. Báo số trúng, đừng chỉ báo đạt/không | Bình luận cả 3 vòng |
| 4 | **Không nói cấu hình cho model chấm.** Model chấm chỉ thấy danh sách câu hỏi và bảng mã | Giữ ở cả 3 vòng |
| 5 | **Điểm dừng quyết định cái đo được.** Dừng ở lần ghi `src/` đầu: rẻ, đo được hỏi/không hỏi. Dừng ở lúc viết spec: rẻ hơn nữa, nhưng không thấy vòng hỏi 2 và không thấy code. Muốn thấy vòng hỏi 2 phải cho chạy qua spec | Vòng 3: 2 lượt xoá cố ý không dừng ở spec |
| 6 | **Bộ chạy cũng có lỗi.** Vòng 3: bộ chạy đánh trượt 3 lượt đối chứng vì điểm dừng mới. Luôn đọc lại kết quả thô trước khi tin cột đạt/không | Mục 3.5 của báo cáo vòng 3 |
| 7 | **Lượt bị ngắt không có số chi phí.** Phải đếm token từ luồng sự kiện và nhân đơn giá. Đơn giá đoán ban đầu sai nhiều (vòng 1 đoán 5,84, thật 3,84). Khớp đơn giá bằng bình phương tối thiểu trên các lượt gọi có số thật thì chính xác | 19 lượt gọi, sai số < 0,000001 USD |
| 8 | **Ước tính thiếu yêu cầu đang chạy dở lúc ngắt.** Số thật cao hơn ước tính một chút. Luôn tách cột "thật" và "ước tính" | Cả 3 vòng |
| 9 | **Muốn so chi phí thì phải chạy trọn.** Lượt ngắt ở hai cấu hình dừng ở hai điểm khác nhau, không so được | Vòng 3: cặp chạy trọn là số so sánh duy nhất đáng tin |
| 10 | **Cần một đề "chưa từng thấy".** Skill được sửa sau khi xem kết quả đăng nhập/bình luận/export; ba ví dụ tên spec trùng đúng 3 đề đó. Đề xoá (thêm ở vòng 2) là đề duy nhất không bị chỉnh theo, và nó lộ ra hai điểm yếu lớn nhất | Xoá: 3, 4, 4, 4 trong khi đăng nhập 8, 7, 8, 7 |
| 11 | **Ví dụ trong skill trùng đề thử làm kết quả đẹp giả.** "stand out more" nằm trong skill và cũng là đề B6. Bản thật cần đề thử không xuất hiện trong chữ của skill | Skill vòng 3 |
| 12 | **2 lượt mỗi ô là quá ít để nói "đã sửa".** Đủ để nói "chưa sửa" khi 0/2 lặp lại qua hai vòng (0/4). Để nói "đã sửa" nên có ≥4 lượt mỗi ô, và ≥6 cho ô gần ngưỡng | Mọi vòng |
| 13 | **Thử hook ngoài phiên rất rẻ và rất hiệu quả.** Gọi thẳng script hook với JSON giả: 0 USD, tìm ra lỗ hổng `count==0`, "None -", sed `\|`, đường dẫn tương đối | T1–T8 vòng 2; 14 ca vòng 3 |
| 14 | **Ghi lại mọi chữ hook phát ra kèm số ký tự.** Nhờ dòng `emit` trong events.jsonl mới tính được Phần C | Từ vòng 2 |
| 15 | **Lệnh giúp việc (chấm, giả lập) chạy trong thư mục rỗng, không công cụ.** Tránh nó đọc đáp án hay sửa file | Cả 3 vòng |
| 16 | **Đặt trần tiền trong bộ chạy, thấp hơn trần thật.** Vòng 3: trần 2,85 cho trần thật 3,0 | Không vòng nào vượt trần |

---

## 8. Checklist cho bản thật – theo thứ tự làm

**[V4]** Mục 11 (lưới sau) đã có. Mục 15, 16, 17, 19 đã được thay bằng cơ chế vòng 4. Đọc 0.6 trước; phần D bên dưới vẫn nguyên giá trị.

### A. Lõi (làm trước, đã có bằng chứng)

1. [ ] Bốn hook như bản mẫu: SessionStart, UserPromptSubmit, PreToolUse (Bash, Write, Edit, MultiEdit, NotebookEdit, Skill), Stop.
2. [ ] Trạng thái theo phiên trên đĩa. Máy trạng thái theo bảng 3.1.
3. [ ] questions.md: dòng đầu `NONE` (không phân biệt hoa thường) = không hỏi; mọi nội dung khác = câu hỏi.
4. [ ] `NONE: feature` → bắt buộc có spec mới trước khi ghi mã. `NONE: other` → cho qua.
5. [ ] Stop chuyển `new` → `asked` khi agent hỏi mà không thử ghi mã.
6. [ ] Mỗi chữ chặn kết thúc bằng một hành động cụ thể.
7. [ ] Nhắc cập nhật spec: một lần mỗi yêu cầu; chỉ spec đã nạp hoặc spec dở của yêu cầu này.
8. [ ] Ghi log mọi lần hook chạy và mọi chữ phát ra (kèm số ký tự).

### B. Sửa lỗi đã biết của bản mẫu

9. [ ] `srcWrites`: tách lệnh có tính dấu nháy (ca `sed -i 's|a|b|'`).
10. [ ] `srcWrites`: xử lý `cd X &&` và thư mục làm việc hiện tại.
11. [ ] Lưới sau bằng `git status` (PostToolUse hoặc Stop) cho mọi mẫu lọt.
12. [ ] Không chặn oan khi questions.md (`NONE: other`) và sửa mã nằm chung một lệnh.
13. [ ] Phân biệt "ghi đè questions.md bằng câu hỏi mới" và "ghi đè bằng ghi chú".
14. [ ] Lưu câu hỏi gốc từng vòng sang file riêng (questions.md bị ghi đè).

### C. Nâng chất lượng hỏi (cần đo lại, mục 6)

15. [ ] Mẫu NONE có nguồn cho từng góc; đếm `MY GUESS` (điểm 1).
16. [ ] Bước kiểm sau câu trả lời để mở vòng hỏi 2 (điểm 2).
17. [ ] Mẫu câu hỏi hai tầng cho câu có/không (điểm 2).
18. [ ] Luật đặt tên và gộp spec (điểm 5, 6).
19. [ ] Nêu giả định đầu câu trả lời khi `NONE: feature` (điểm 8).
20. [ ] Bộ đề đo: ít nhất 2 đề chưa từng dùng để chỉnh skill; ≥4 lượt mỗi ô; có cặp chạy trọn cho đề mơ hồ.

### D. Những thứ bản mẫu bỏ qua hoàn toàn (đều **chưa đo**)

| # | Việc | Vì sao phải nghĩ tới |
|---|---|---|
| 21 | **Phiên tương tác dùng công cụ hỏi có sẵn** thay vì kết thúc lượt | Bản mẫu chỉ đo chế độ không tương tác, hỏi = kết thúc lượt. Trong phiên tương tác agent có thể hỏi bằng công cụ hỏi. Khi đó không có UserPromptSubmit cho câu trả lời, trạng thái `asked` → `answered` không xảy ra. Cần bắt công cụ đó ở PreToolUse/PostToolUse |
| 22 | **Dự án không có `src/`** | Bản mẫu ghi cứng `src/`. Cần cấu hình thư mục mã, hoặc mặc định "mọi file được git theo dõi trừ `.toolkit/`, `.claude/`, tài liệu" |
| 23 | **Monorepo** | Nhiều gói, nhiều thư mục mã. Spec nên nằm ở gốc hay theo gói? Thư mục dự án lấy từ biến môi trường của phiên, có thể không phải gốc gói |
| 24 | **Nhiều người dùng / nhiều máy** | `.toolkit/state/` là theo máy, không nên commit. Spec trong `.claude/skills/` thì nên commit. Hai người sửa cùng một spec sẽ xung đột khi gộp. questions.md là một file chung cho mọi phiên: hai phiên song song trên cùng thư mục sẽ ghi đè nhau. Nên đặt theo phiên: `.toolkit/questions-<sid>.md` |
| 25 | **Windows** | Đường dẫn dùng `\`. Hàm `inSrc` so với `"src" + path.sep` nhưng các biểu thức tìm trong lệnh dùng `src/`. Lệnh PowerShell (`Set-Content`, `Out-File`, `>`) không được nhận. Lệnh hook dùng `node "${CLAUDE_PLUGIN_ROOT}/…"` cần kiểm cách trích dẫn |
| 26 | **Yêu cầu không phải tiếng Anh** | Mọi đề thử là tiếng Anh. Người dùng thật viết tiếng Việt. Cần đo: agent hỏi bằng tiếng nào; spec viết bằng tiếng nào (mô tả spec quyết định việc tự nạp, nên cần khớp từ người dùng hay gõ); từ `NONE` vẫn phải giữ nguyên |
| 27 | **Subagent** | Một trong hai vai trò của spec là cho subagent. Chưa đo lượt nào có subagent: nó có thấy spec không, hook có chặn nó không, nó có phải ghi questions.md riêng không |
| 28 | **Dự án không dùng git** | Stop và lưới sau dựa vào `git status` |
| 29 | **Nhiều yêu cầu trong một phiên dài** | Chỉ đo tối đa 2 yêu cầu mỗi phiên (B9–B11). Chưa đo nén ngữ cảnh, chưa đo 5+ yêu cầu |
| 30 | **Người dùng không trả lời đúng kiểu** | Trả lời một phần, hỏi ngược lại, đổi chủ đề, "tuỳ bạn". Model giả lập luôn trả lời đủ và ngoan |
| 31 | **Số lượng spec lớn** | Mỗi spec ≈50 token mô tả thường trực. Chưa đo 20+ spec: chi phí, và agent có nạp đúng cái cần không |
| 32 | **Spec lỗi thời** | Code đổi ngoài M1 (người sửa tay). Không có gì phát hiện spec sai so với code |
| 33 | **Xoá / đổi tên tính năng** | Chưa có đường xoá hay gộp spec |
| 34 | **Lợi ích cuối cùng** | Chưa đo điều M1 sinh ra để làm: code cuối đúng ý người dùng hơn bao nhiêu, bớt được bao nhiêu lần làm lại. Cần cặp chạy trọn trên đề mơ hồ, chấm bằng test ẩn theo đáp án ẩn |

### E. Thứ tự đề nghị

1. A (lõi) + B (lỗi đã biết). Kiểm bằng bộ thử hook ngoài phiên, không tốn tiền.
2. D-21, D-22, D-24 (ảnh hưởng thiết kế trạng thái; sửa muộn sẽ tốn).
3. C-15, C-16, C-17, rồi đo bằng B4 ×4, xoá ×4, đối chứng ×3.
4. D-34: một lần đo lợi ích cuối, 3 cặp chạy trọn trên đề mơ hồ.
5. Phần còn lại của C và D.

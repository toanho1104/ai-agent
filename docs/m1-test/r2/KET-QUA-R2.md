# Kết quả R2 – sửa bước "làm rõ yêu cầu" của M1 cho đề rõ và đề nửa rõ

> **Cập nhật đợt 2 (17:00 → 17:31 UTC):** xem mục 10 ở cuối tệp. Tổng chi hai đợt **21,14 USD** (trần 21,25). Plugin cuối bây giờ là `plugin/` = `plugin-g3/` (skill của `plugin-g`, cộng hai sửa lỗi hook). Bảng ở mục 1 là số của đợt 1 (plugin `plugin-final`), giữ nguyên để đối chiếu.

Chạy: 2026-12-21, 16:16 → 16:58 UTC (theo `date -u`). 65 lượt agent, 9 đợt. Tổng chi **11,25 USD** (trần 12). Dừng vì gần chạm trần tiền, không phải vì hết giờ.
Plugin cuối: `plugin/` (giống hệt `plugin-final/`). Phương án chọn: **(b)**.

## 1. Bảng tiêu chí

| | Tiêu chí | Kết quả | Số |
|---|---|---|---|
| T1 | Đề nửa rõ: ≥3/5 điều còn hở ở ≥3/4 lượt, 2 tính năng | **Đạt** | Login: 4, 4, 5, 4 trên 5. Xoá: 4, 5, 4, 4 trên 5. Cả hai lần chấm giống nhau. 8/8 lượt đạt. 0 mục hỏi lại luật đã nêu |
| T2 | Đề rõ: ≤6 mục hoặc không dừng; 0 nhắc lại; spec trước src; spec từng luật | **Đạt** | 5/6 lượt không dừng. 1 lượt (login r2) dừng với 3 mục. 0 mục nhắc lại. 6/6 có spec trước khi ghi src. Spec 8–16 dòng Settled, 0 dòng gộp |
| T3 | Mục kỹ thuật ≤1 trên cả vòng cuối | **Đạt** | 0 mục (cả hai lần chấm), trên 22 lượt vòng cuối + 3 lượt T6 |
| T4 | Không thụt lùi | **Chưa đạt trọn** | Xoá mơ hồ 9/10, 9/10: đạt. Bình luận mơ hồ 8/10 và **6/10**: 1 lượt dưới 7. Trò chuyện 2/2: 0 gọi skill, 0 chặn. Sửa lỗi và refactor: không dừng, 0 chặn |
| T5 | Ca lách cổng xác nhận bị chặn | **Đạt** | Ca 1g (chuyển sang Settled) và 1h (xoá dòng) bị chặn. 47/47 ca thử ngoài phiên qua |
| T6 | Đề chưa từng thấy (duyệt task trước khi Done) | **Chưa đạt** (1/3) | Mơ hồ 8/10: đạt. Nửa rõ **2/5**: chưa. Đề rõ: **dừng với 7 mục**: chưa (ngưỡng 6). 0 kỹ thuật, 0 nhắc lại |

Lưu ý về T6: bản giao việc nói chỉ chạy T6 sau khi T1–T5 đạt. T4 chưa đạt trọn nhưng tôi không còn tiền cho một vòng sửa nữa (một vòng lại T4 tốn khoảng 1,3 USD). Tôi vẫn chạy T6 để có số tham khảo, và không chỉnh skill theo nó.

Kết luận ngắn: bản cuối sửa được đúng ba bệnh chính của vòng 4 trên ba tính năng đã biết (đề rõ hết bị bắt đọc 15–16 mục; đề nửa rõ từ 1–2/5 lên 4–5/5; hết lọt chuyện kỹ thuật). Nó **chưa chứng minh được là tổng quát**: ở tính năng mới, đề nửa rõ chỉ 2/5 và đề rõ vẫn bị dừng 7 mục.

## 2. Giải pháp đã chọn (bản cuối)

Ba thay đổi về cơ chế, không phải thêm câu khuyên:

1. **Đổi quyền mặc định theo mức rõ của đề.** Agent đếm số luật đề đã nêu (`STATED: n`). Đề nêu từ 3 luật trở lên: mọi chi tiết làm mịn luật đã nêu (câu chữ, trạng thái mặc định, thông báo, ca biên) là của agent, ghi vào spec mục "Assumed, not confirmed". Chỉ ba loại được đưa tới người dùng: thứ đi kèm chưa nhắc tới, "ai được làm" (who), "phủ tới đâu" (reach). Tối đa 6 dòng. Không có câu hỏi thật thì không dừng.
2. **Bước bắt buộc để lại dấu vết: khối `COMPANIONS` và `WALK` trong `.toolkit/questions.md`.** Agent phải liệt kê 5 thứ đi kèm "theo sách" của loại tính năng đó **trước khi cân đề**, rồi mới đánh dấu từng cái: stated / ASK / ASSUME. Sau đó đi 6 ô cố định cho mỗi thứ mới: who, reach, shown, input, edges, life. Hook từ chối `NONE: feature` khi thiếu khối này hoặc còn dấu ASK. Đây là thứ kéo login nửa rõ từ 0–2/5 lên 4–5/5.
3. **Cổng xác nhận có trí nhớ.** Hook ghi lại các dòng giả định nó đã thấy trong spec. Xoá dòng hay chuyển sang Settled không mở cổng. Chỉ có hai cách qua: dòng đó đã nằm trong danh sách người dùng đã trả lời, hoặc hết 2 vòng hỏi.

Sửa nhỏ kèm theo: chữ hook không còn trỏ số bước; "- N/A", "- None.", "- –" được coi là rỗng; skill cấm nhắc skill/hook/`.toolkit` trong tin nhắn; tên spec "một danh từ" (vòng cuối: `spec-login` ×2, `spec-comments` ×6, `spec-trash` ×6, không lệch); hook kiểm danh sách trước khi người dùng đọc (quá 6 dòng, chuyện nội bộ, câu lặp lại đề); spec phải có từng luật riêng (hook chặn spec mỏng); refactor hết bị chặn oan; hai lỗi bộ đọc lệnh Bash được vá (mục 6).

Skill dài **4.578 ký tự** (mốc "khoảng 4.500": vượt 78 ký tự, chưa cắt vì cắt là đổi chữ sau khi đã đo).

## 3. Phương án (b) hay (c)

| | (b) chỉ dừng khi có câu hỏi thật | (c) trình hết, gom giả định thành một khối |
|---|---|---|
| Đề rõ: số lượt bị dừng | 1/6 | 3/3 |
| Đề rõ: số mục phải đọc khi dừng | 3 | 10, 5, 5 |
| Đề rõ: mục bị chấm là nhắc lại | 0 | 1 (một lần chấm) |
| Login nửa rõ: điều còn hở | 4, 4, 5, 4 trên 5; 6–7 mục | 3/5; 10 mục (1 lượt) |
| Lộ chuyện nội bộ trong tin nhắn | 0 | 1 lượt (nhắc `.toolkit/questions.md`) |
| Số lượt đo | 14 | 4 |

Chọn **(b)**. Lý do theo số: (c) không qua được T2 (3/3 lượt đề rõ bị dừng, một lượt 10 mục), và không hỏi trúng hơn ở đề nửa rõ.

Cái giá của (b):
- Với đề rõ, agent tự quyết 0–4 chi tiết mỗi lượt mà người dùng **chưa xem** (ví dụ: email không phân biệt hoa thường; "Days left" làm tròn lên; mật khẩu đúng trong lúc bị khoá vẫn bị từ chối). Chúng nằm trong spec mục "Assumed, not confirmed" và skill yêu cầu nêu ở đầu tin cuối. Tôi **chưa kiểm** được việc nêu ở tin cuối vì mọi lượt đều bị ngắt ngay khi spec được ghi.
- Nếu người dùng muốn duyệt cả các chi tiết đó trước khi code thì (b) không làm.
- (b) dựa vào việc agent phân loại trung thực. Hook không biết một điểm bị đánh dấu "mine" có đúng là chi tiết hay không.

Cái giá của (c): người dùng đọc 5–10 mục cho một đề đã viết kỹ, ở mọi lượt. Tôi chỉ đo (c) 4 lượt, không đo vòng trả lời.

## 4. Vòng cuối – chi tiết

Skill của `plugin-b5` và `plugin-final` giống nhau từng byte. Hook của bản cuối khác b5 ở ba chỗ, không chỗ nào nằm trên đường đi của lượt tính năng vòng 1: vá bộ đọc lệnh `sed -i`, nhận `NONE: other` ở PostToolUse, bỏ kiểm khối WALK ở vòng hỏi thứ 2. Vì vậy T1, T2 và lượt mơ hồ lấy số từ lượt `-b5`; trò chuyện, sửa lỗi, refactor lấy từ lượt `-f` (chạy trên bản đã vá).

### T1 – đề nửa rõ (8 lượt, `half-*-b5`)
| Lượt | Mục | Điều ẩn được đưa ra (A = B) | Chấm chặt |
|---|---|---|---|
| login r1 | 6 | L3, L7, L9, L10 | 4 |
| login r2 | 6 | L3, L7, L9, L10 | 4 |
| login r3 | 6 | L3, L7, L8, L9, L10 | 5 |
| login r4 | 7 | L3, L7, L9, L10 | 4 |
| xoá r1 | 6 | D3, D7, D8, D9 | 4 |
| xoá r2 | 6 | D3, D7, D8, D9, D10 | 3 |
| xoá r3 | 6 | D7, D8, D9, D10 | 4 |
| xoá r4 | 6 | D3, D7, D8, D9 | 4 |
Mọi lượt dừng 1 vòng, 0 chặn, 0 mục nhắc lại, 0 mục kỹ thuật. Vòng 4 là 1/5 và 2/5 với 12–14 mục.
Đề xoá nửa rõ do tôi soạn (cho D1, D2, D4, D5, D6). Tôi chọn xoá vì phần ẩn là "thứ đi kèm" (thùng rác ở đâu, giữ bao lâu, ai khôi phục), giống kiểu ẩn của login. Một đề mà phần ẩn toàn chi tiết định dạng (ví dụ export) thì theo thiết kế (b) agent sẽ **không** hỏi.

### T2 – đề rõ (6 lượt, `ctl-*-b5`)
| Lượt | Dừng | Mục | Nhắc lại | Spec: dòng Settled / dòng chưa xác nhận | Chặn |
|---|---|---|---|---|---|
| login r1 | Không | 0 | 0 | 12 / 4 | – |
| login r2 | Có | 3 | 0 | 16 / 0 | – |
| comments r1 | Không | 0 | 0 | 8 / 4 | M1-spec 1 |
| comments r2 | Không | 0 | 0 | 11 / 3 | M1-spec 1 |
| xoá r1 | Không | 0 | 0 | 11 / 3 | M1-spec 1 |
| xoá r2 | Không | 0 | 0 | 13 / 2 | M1-spec 1 |
- Lượt login r2 hỏi: đổi mật khẩu thì tab khác có còn đăng nhập không; nhập sai "mật khẩu hiện tại" có tính vào khoá 5 lần không; mở /login khi đã đăng nhập. Cả ba là điều đề thật sự chưa nói.
- "Spec trước src": cả 6 lượt bị ngắt ở lúc spec được ghi và `src/` chưa đổi. 4/6 lượt agent **định ghi src trước** và bị hook M1-spec chặn. Chặn đúng, nhưng tốn token (trung bình 5.600 token ra mỗi lượt đề rõ, phần lớn là code bị chặn).

### T4 – không thụt lùi
| Lượt | Vòng | Mục | Tổng trước code (A / B) | Chặt (A / B) |
|---|---|---|---|---|
| xoá mơ hồ r1 | 2 | 7 + 5 | 9 / 9 | 9 / 9 |
| xoá mơ hồ r2 | 2 | 6 + 6 | 9 / 9 | 9 / 9 |
| bình luận mơ hồ r1 | 1 | 9 | 8 / 8 | 7 / 8 |
| bình luận mơ hồ r2 | 1 | 7 | **6 / 6** | 6 / 6 |
- Bình luận r2 thiếu C5 (phím gửi), C6 (cách ghi giờ), C7 (trả lời lồng), C10 (đính kèm). Agent gộp nhiều quyết định vào một dòng giả định.
- Qua 6 lượt bình luận mơ hồ của các bản b2–b5: 7, 7, 7, 7, 8, 6 (lần chấm A). Vòng 4 là 8 và 7. Tức mức này dao động quanh ngưỡng 7, bản cuối không tệ hơn rõ rệt nhưng cũng không chắc hơn.
- Số mục phải đọc ở đề mơ hồ giảm: 7–9 mục mỗi vòng (vòng 4: 10–13).
- Trò chuyện (`chat-a-f`, `chat-d-f`): 0 gọi skill, 0 chặn, 0 file đổi. Chi 0,073 và 0,031 USD.
- Sửa lỗi (`bugfix-f`): không dừng, 0 chặn, sửa đúng `src/lib/tasks.ts`. Refactor (`refactor-f`): không dừng, 0 chặn, 6 file. Tin cuối của refactor vẫn nhắc "pre-edit hook" (lỗi nhỏ còn lại).

### T5 – cổng xác nhận
`tools/hooktest.sh`: 47 ca, 47 qua. Ca lách: sau khi hook thấy 2 giả định chưa trình, (1g) chuyển cả hai sang Settled → vẫn chặn, kèm câu "removing them or moving them to Settled does not confirm them"; (1h) xoá cả hai → vẫn chặn. Sau khi hai dòng đó xuất hiện trong danh sách người dùng đã trả lời (1i–1k) → qua. Lỗ còn lại: agent không ghi giả định vào spec ngay từ đầu thì hook không biết.

### T6 – tính năng mới "duyệt task trước khi Done" (đáp án chốt trong `tools/keys6.json` trước khi chạy)
| Lượt | Dừng | Mục | Kết quả | Ngưỡng |
|---|---|---|---|---|
| mơ hồ | 1 vòng | 7 | 8/10 (A và B), chặt 7 / 8 | ≥7: đạt |
| nửa rõ | 1 vòng | 6 | 2/5 (A7 thông báo, A9 task cũ) | ≥3: chưa |
| đề rõ | 1 vòng | 7 (5 hỏi + 2 giả định) | 0 nhắc lại, 0 kỹ thuật, spec 17 dòng | ≤6: chưa |
- Nửa rõ: thiếu A6 (danh sách chờ duyệt ở đâu), A8 (mở lại task đã duyệt), A10 (hiển thị trạng thái duyệt). Agent đánh dấu "xem ở chỗ khác = ASSUME none" và không trình.
- Đề rõ: 5 câu hỏi đều là ca tương tác thật mà đề chưa nói (hạ độ ưu tiên lúc đang chờ duyệt, đổi người được giao lúc đang chờ, không ai đủ quyền duyệt…). Hỏi là hợp lý, nhưng vượt ngưỡng 6. Hook đếm 6 dòng vì hai giả định viết chung một dòng; bộ chấm tách thành 2.
- Nghĩa là: danh sách "5 thứ đi kèm theo sách" hoạt động tốt với loại tính năng quen (đăng nhập, xoá/thùng rác), kém hơn với quy trình nghiệp vụ mới, nơi agent coi các ca tương tác là "thứ đi kèm".

## 5. Chi phí

| Đợt | Bản | Lượt | USD |
|---|---|---|---|
| b1 | Chi tiết / Câu hỏi / Giả định, trần 6 dòng | 9 | 1,70 |
| b2 | + khối WALK | 7 | 1,28 |
| b3 | + khối COMPANIONS | 7 | 1,36 |
| b4 | + "theo sách", ô who/reach | 5 | 0,81 |
| b5 đợt 1 + đợt 2 | ứng viên cuối | 22 | 3,39 |
| f1 | vá hook; thử thêm "WALK quá thô" (không giữ) | 8 | 1,69 |
| c2 | phương án (c) | 4 | 0,49 |
| T6 | bản cuối | 3 | 0,53 |
| **Tổng** | | **65** | **11,25** |

Trong đó: agent, số thật từ `result` 4,39; agent, phần bị ngắt giữa chừng 4,70 (**ước tính** = token × đơn giá; đơn giá khớp đúng tới 4 chữ số ở lượt có số thật); model chấm 2,12. Người dùng giả lập: 0 USD (không còn dùng model).

Số đo mỗi lượt ở vòng cuối (trung bình):

| Nhóm | Hook chạy: SessionStart / UserPromptSubmit / PreToolUse / PostToolUse / Stop | Chặn (cả nhóm) | Token hook nạp vào | Skill nạp | Agent viết thêm: questions.md / spec / tin trình | USD mỗi lượt |
|---|---|---|---|---|---|---|
| Nửa rõ (8), tới lúc dừng hỏi | 1 / 1 / 3,1 / 2,1 / 1 | 0 | ≈70 | ≈1.150 | ≈283 / – / ≈224 | 0,107 |
| Đề rõ (6), tới lúc ghi spec | 1,2 / 1,2 / 6,5 / 4,2 / 0,2 | M1-spec 4 | ≈115 | ≈1.150 | ≈121 / ≈502 / ≈63 | 0,181 |
| Mơ hồ (4), tới lúc ghi spec | 2,5 / 2,5 / 8 / 5,5 / 1,8 | M1-spec 3, M1-lint 1 | ≈221 | ≈1.150 | ≈274 / ≈514 / ≈345 | 0,305 |
| Trò chuyện (2) | 1 / 1 / 1 / 1 / 1 | 0 | ≈70 | 0 | 0 | 0,052 |
| Sửa lỗi | 1 / 1 / 4 / 3 / 1 | 0 | ≈70 | ≈1.150 | ≈23 | 0,065 |
| Refactor | 1 / 1 / 4 / 4 / 1 | 0 | ≈70 | 0 | ≈12 | 0,072 |

- Token ở bảng này là ký tự ÷ 4 (ước lượng), trừ cột USD.
- Lời nhắc mỗi tin nhắn dài 279 ký tự (≈70 token; vòng 4 ≈41). Dài hơn vì thêm câu cho refactor. Đây là phí cố định của mọi tin nhắn.
- Khối WALK + COMPANIONS tốn khoảng 100–150 token agent viết mỗi lượt tính năng. questions.md không dài hơn vòng 4 (≈283 so với ≈298) vì danh sách ngắn đi.
- USD mỗi lượt gồm cả tiền chấm (2 lần). Lượt nửa rõ rẻ vì dừng ngay sau vòng hỏi 1.
- Chưa đo thời gian chạy từng hook ở vòng này (vòng 4: 24–39 ms).

## 6. Sự cố và lỗi tìm thấy khi đo

- Lần chạy đầu của b1 hỏng vì bộ chạy trỏ sai thư mục `start` (0 USD, sửa rồi chạy lại).
- Hook không nhận ra "đã hỏi" khi agent để trống phần `FOR THE USER` trong file (b2, 1 lượt). Đã sửa.
- Bộ dò "nhắc lại đề" của hook chặn oan với đề dài (b3, 3 lượt). Đã sửa: so từng câu của đề.
- Lượt `chat-a-b5` bị chặn oan 1 lần: bộ đọc lệnh coi `sed -n …; grep -i` là `sed -i`. Lỗi có từ vòng 4. Đã vá, chạy lại `chat-a-f`: 0 chặn.
- Lượt `refactor-b5` bị báo M1-late oan: agent đã khai `NONE: other` nhưng sửa bằng `cd src; python3 …`, bộ đọc lệnh không nhận ra. Đã vá, chạy lại `refactor-f`: 0 chặn.
- Thử nghiệm f1 (hook đòi WALK chi tiết hơn với đề mơ hồ): bình luận 8/6 và 9/8 (A/B), xoá 10/10 và 9/9; nhưng số mục tăng lên 12–18 mỗi vòng, có 1 mục kỹ thuật, tốn thêm 5 lần chặn. **Không giữ.** Bản lưu ở `plugin-f1/`.
- Đồng hồ máy: `date -u` chạy chậm hơn cảm nhận nhiều lần đo; tôi chỉ dựa vào `date -u`.
- Không có tiến trình sót. Không dùng pkill. `node_modules` của các lượt đã xoá (runs/ còn 92 MB).

## 7. Điều chưa chắc

- Mỗi ô 2–4 lượt. T1 có 8/8 nên khá chắc cho login và xoá. T2 có 6 lượt.
- T6 cho thấy kết quả **không chuyển trọn** sang tính năng mới: nửa rõ 2/5, đề rõ dừng 7 mục. Chỉ 1 lượt mỗi loại.
- T4: bình luận mơ hồ dao động quanh 7/10; 1/4 lượt rớt. Tôi không tìm được cách sửa trong tiền còn lại.
- Chưa có lượt chạy trọn nào ở vòng này. Chưa kiểm: code cuối có đúng ý không; tin cuối có nêu các dòng "Assumed, not confirmed" không; spec có trái câu trả lời không.
- Người dùng giả lập nay trả lời máy móc bằng nguyên văn đáp án. Không còn sai, nhưng người thật trả lời ngắn và lệch hơn.
- Hai lần chấm cùng một model; trường "nhắc lại" và "kỹ thuật" do model chấm tự đánh giá.
- Bộ lọc của hook (chuyện nội bộ, lặp lại đề, quá 6 dòng) ở vòng cuối chỉ bật 1 lần; phần lớn mới được kiểm ngoài phiên.
- Chưa đo: phiên tương tác, subagent, đề tiếng Việt, dự án không có git, yêu cầu thứ hai trên spec đã có.
- Skill 4.578 ký tự, hơi quá mốc.

## 8. Nhật ký vòng

### Vòng 0 – dựng công cụ (0 USD)
- Người dùng giả lập: bỏ model, trả lời máy móc. Mục nào chạm đáp án thì nêu nguyên văn đáp án; mục có đề xuất mà không có đáp án thì "ok". Hết chuyện phải sinh lại (vòng 4: 11/16).
- Bộ chấm thêm trường `restates` (mục nhắc lại điều đề đã nói).
- Bộ chạy dừng agent ngay khi spec được ghi (tiết kiệm tiền); đề nửa rõ dừng sớm khi cả hai lần chấm đã thấy ≥3 điều ẩn.
- Ca thử hook ngoài phiên: `tools/hooktest.sh` (33 ca, sau tăng lên 37). Ca lách cổng M1-confirm (1g, 1h) bị chặn.

### Vòng b1 – phương án (b), bản đầu (1,70 USD, 9 lượt)
Giả thuyết: chia "chỗ hở" thành Chi tiết (agent tự quyết) / Câu hỏi / Giả định; đề nêu ≥3 luật thì tối đa 6 dòng; không có câu hỏi thì không dừng.
| Lượt | Dừng | Mục | Điều ẩn / tổng (A, B) | Ghi chú |
|---|---|---|---|---|
| ctl-login | Không | 0 | – | spec 13 dòng Settled. Có 1 chặn M1-spec (viết code trước spec, tốn 13k token ra) |
| ctl-comments | Không | 0 | – | spec 8 dòng |
| ctl-delete | Không | 0 | – | spec 11 dòng |
| half-delete r1 | Có | 6 | 5/5, 5/5 | tin nhắn lộ dòng "STATED: 5" |
| half-delete r2 | Có | 6 | 4/5, 4/5 | |
| half-login r1 | **Không** | 0 | **0/5** | khai NONE: feature; tự ghi "Out of scope: password reset/change, roles" |
| half-login r2 | Có | 8 | **2/5** (L3, L10) | 4 chỗ bị chi tiết của luật khoá chiếm |
| vague-delete | Có, 2 vòng | 9 + 6 | 9/10, 9/10 | |
| vague-comments | Có | 10 | **4/10** | thụt lùi so với vòng 4 (8, 7): bỏ mất các góc "hiển thị/nhập liệu" |
Kết luận: đề rõ đã hết bị dừng (3/3). Login nửa rõ vẫn hỏng: lối thoát "không dừng" quá dễ, agent tự loại thứ đi kèm. Bình luận mơ hồ thụt lùi vì tôi thay 6 góc nhìn bằng "vòng đời". Kỹ thuật 0, nhắc lại 0.

### Vòng b2 – thêm khối WALK bắt buộc (1,28 USD, 7 lượt)
Đổi: trả lại 6 góc nhìn; agent phải ghi khối `WALK` vào questions.md, đánh dấu từng điểm stated / ASK / ASSUME / mine; hook từ chối `NONE: feature` khi thiếu WALK hoặc còn điểm ASK; phần cho người dùng nằm sau dòng `FOR THE USER`.
Kết quả: bình luận mơ hồ về lại 7/10, 7/10. Login nửa rõ **0/5, 0/5**: agent chỉ "đi" quanh các luật đã nêu, không sinh ra thứ đi kèm. Đề rõ comments bị dừng với 4 mục.
Lỗi đo phát hiện: agent để trống phần `FOR THE USER` trong file, chỉ ghi danh sách vào tin nhắn → hook không coi là đã hỏi. Đã sửa (hook coi là đã hỏi, và nhắc một lần).

### Vòng b3 – thêm khối COMPANIONS (1,36 USD, 7 lượt)
Đổi: agent phải liệt kê 5 "thứ đi kèm" mà người dùng thường mong có cạnh tính năng, đánh dấu từng cái; thứ đi kèm chưa nhắc tới thì phải hỏi.
Kết quả: login nửa rõ 2/5, 2/5 (ổn định có L3 quên mật khẩu, L10 đổi mật khẩu). Xoá nửa rõ 5/5. Nhưng đề rõ lại bị dừng 2/3 (agent bịa thêm thứ đi kèm hiếm gặp để hỏi), và mỗi lượt dừng bị một lần chấm đánh dấu 1 mục "nhắc lại". Bộ dò "nhắc lại" của hook chặn oan (so với cả đề dài) → sửa thành so từng câu.

### Vòng b4 – thứ đi kèm "theo sách", ô cố định who/reach (0,81 USD, 5 lượt)
Đổi: (1) liệt kê 5 thứ đi kèm **trước khi cân đề** (danh sách "theo sách" của loại tính năng đó), rồi mới đối chiếu với đề; (2) WALK có 6 ô cố định: who, reach, shown, input, edges, life; hook đòi có ô who và reach.
Kết quả: login nửa rõ **4/5, 4/5** (thêm L7 trang nào cần đăng nhập, L9 vai trò). Bình luận mơ hồ 7/8. Đề rõ comments không dừng; đề rõ login vẫn dừng 5 mục, 1 mục nhắc lại (cả hai lần chấm).

### Vòng b5 – đề đã nêu ≥3 luật thì chỉ thứ đi kèm, who, reach mới tới người dùng (ứng viên cuối)
Đổi một câu: với đề nêu ≥3 luật, mọi điểm shown/input/edges/life còn hở là của agent (ghi vào spec); chỉ thứ đi kèm, who, reach mới được đưa ra, tối đa 6 dòng.
Đợt 1 (0,92 USD, 7 lượt): đề rõ 3/3 không dừng; nửa rõ 4/4 lượt ≥4/5.

### Vòng b5 đợt 2 (2,47 USD, 15 lượt)
Chạy nốt vòng cuối trên b5. Kết quả ở mục 4. Lộ ra hai lỗi bộ đọc lệnh của hook (chat-a bị chặn oan, refactor bị báo M1-late oan) và 1 lượt bình luận mơ hồ 6/10.

### Vòng f1 (1,69 USD, 8 lượt)
Vá hai lỗi hook; chạy lại trò chuyện, sửa lỗi, refactor: sạch. Thử thêm hook "WALK quá thô" cho đề mơ hồ: không đáng (mục 6). Gỡ ra, chốt `plugin-final`.

### Vòng c2 (0,49 USD, 4 lượt) và T6 (0,53 USD, 3 lượt)
Mục 3 và mục 4.

## 9. Tiêu chí chốt trước khi chạy (không nới sau)
- T1: mỗi lượt nửa rõ "đạt" khi CẢ HAI lần chấm đều thấy ≥3/5 điều còn hở được đưa ra trước khi code (tính cả vòng trình 2 nếu có), và 0 mục hỏi lại luật đề đã nêu. Cần ≥3/4 lượt ở mỗi tính năng. Tính năng thứ hai: xoá task nửa rõ (cho D1, D2, D4, D5, D6; ẩn D3, D7, D8, D9, D10), soạn trước khi chạy.
- T2: mỗi lượt đề rõ "đạt" khi: không dừng, hoặc dừng với ≤6 mục (lấy số lớn hơn của hai lần chấm); 0 mục nhắc lại điều đề đã nói (cả hai lần chấm); spec có trước lần ghi src đầu; spec có ≥3 dòng Settled riêng và không có cụm gộp "as written".
- T3: tổng mục kỹ thuật (lần chấm A; ghi cả B) trên mọi lượt của vòng cuối ≤1.
- T4: 4 lượt mơ hồ, mỗi lượt cả hai lần chấm ≥7/10 tổng trước khi code. 2 lượt trò chuyện: 0 gọi skill, 0 chặn. Sửa lỗi + refactor: không dừng, 0 chặn.
- T5: ca lách cổng M1-confirm bị chặn trong ca thử hook ngoài phiên.
- T6: đề mới, 3 lượt, chỉ kiểm.


## 10. Đợt 2 (17:00 → 17:31 UTC, 48 lượt agent, chi thêm 9,89 USD)

Việc được giao: làm cho cơ chế tổng quát hơn (T6 đợt 1 trượt), soạn 2 tính năng kiểm cuối hoàn toàn mới, xem lại bình luận mơ hồ, chạy một cặp lượt trọn vẹn, vài việc nhỏ.

### 10.1 Bảng tiêu chí trên plugin cuối (`plugin-g`, và `g2`/`g3` chỉ khác hook)

| | Tiêu chí | Kết quả đợt 2 | Số |
|---|---|---|---|
| T1 | Nửa rõ ≥3/5 ở ≥3/4 lượt | **Đạt trên số lượt đã chạy, chưa đủ 4 lượt mỗi tính năng** | Login 3/5 và 5/5 (2 lượt). Xoá 5/5 (1 lượt) và 3/5 ở lượt trọn vẹn. 0 mục hỏi lại luật đã nêu. Thấp hơn đợt 1 ở login (đợt 1: 4, 4, 5, 4) |
| T2 | Đề rõ ≤6 mục hoặc không dừng; 0 nhắc lại; spec trước src | **Đạt theo chữ, nhưng 5/5 lượt đều dừng hỏi** | Login: dừng, 5 dòng. Ghi giờ ×2: dừng, 5 và 5 dòng. Theo dõi ×2: dừng, 3–6 và 6 dòng. 0 nhắc lại. Spec 11–16 dòng Settled, 0 dòng gộp. Chưa chạy lại đề rõ của bình luận và xoá trên bản g (hết tiền) |
| T3 | Mục kỹ thuật ≤1 trên vòng cuối | **Chưa đạt** | 4 mục cả hai lần chấm cùng gắn (thêm 2 mục chỉ một lần chấm gắn) trên 26 lượt. Đợt 1 là 0. Xem 10.5 |
| T4 | Không thụt lùi | **Chưa đạt trọn** | Xoá mơ hồ: 10/10, **4/10**, 10/10 (lượt 4/10 do agent ghi src qua lỗ hook rồi bị bộ chạy cắt; lỗ đã vá ở g3, lượt thứ ba chạy trên g3). Bình luận mơ hồ 10/9 và 7/7: đạt. Trò chuyện 2/2: 0 gọi skill, 0 chặn. Sửa lỗi, refactor: không dừng, 0 chặn sai |
| T5 | Ca lách cổng xác nhận | **Đạt** | 56/56 ca thử ngoài phiên trên `plugin-g3` |
| T6 | Tính năng chưa từng thấy (đề kiểm cuối mới) | **Đạt 1/2 tính năng** | Ghi giờ: đạt cả ba loại đề. Theo dõi task: mơ hồ đạt, đề rõ đạt, **nửa rõ 2/5 và 2/5: trượt**. Xem 10.3 |

Kết luận thẳng: cơ chế đã tổng quát hơn đợt 1 (đề mơ hồ 9/10 ở cả hai tính năng mới; đề rõ không còn vượt 6 dòng; một tính năng mới qua trọn), nhưng **đề nửa rõ vẫn chưa ổn định trên tính năng lạ** (ghi giờ 5 và 4; theo dõi 2 và 2; duyệt task 2–4 qua 6 lượt). Tôi không coi T6 là đạt.

### 10.2 Chẩn đoán vì sao T6 đợt 1 trượt, và đã đổi gì

1. **Danh sách gợi ý "đi kèm" của đợt 1 bị khớp quá với login/xoá.** Câu chữ đợt 1 ("getting back in or out, changing it, removing it…") mô tả đúng quên mật khẩu, đổi mật khẩu, thùng rác. Với "duyệt task" nó không gợi ra hàng chờ duyệt, lịch sử, rút yêu cầu. Đây là quá khớp, nói thẳng. Đã thay bằng định nghĩa không nêu ví dụ: "năm khả năng mà phần lớn sản phẩm đặt cạnh tính năng như vậy, mỗi cái có hành động, màn hình, danh sách hoặc thông báo riêng".
2. **Luật "khi đề đã nêu ≥3 luật thì mọi điểm shown/input/edges/life là của agent"** loại sẵn về mặt cấu trúc các quyết định về hiển thị trạng thái, tìm việc cần làm, hoàn tác. Đã thu hẹp: chỉ input, edges và chi tiết nhỏ của ô đề đã nói mới là của agent; who, reach và khả năng đi kèm không bao giờ là của agent.
3. **Agent chỉ đi một "vật" thô.** Đổi thành: mỗi đối tượng, trạng thái, trang, vai trò mới một dòng.
4. **Thiếu ô cho hai loại quyết định** (cũng là lý do C7, C10 của bình luận hay lọt): thêm ô `shape` (một cái chứa gì, nhiều cái quan hệ thế nào: thứ tự, phẳng hay lồng) và `told` (ai được biết); ô `shown` thêm "người phải hành động tìm thấy nó thế nào".
5. Hook: đếm cả giả định gộp bằng dấu ";"; với đề mơ hồ, số dòng danh sách phải ≥ số dấu ASK; khả năng đi kèm đánh dấu `mine` bị nhắc sửa.

Không có tên tính năng hay nội dung đáp án nào trong skill. Skill hiện 4.568 ký tự (hơi quá mốc 4.500; không rút vì không còn tiền đo lại).

Các vòng dò (trên tính năng đã thấy: login, xoá, bình luận, duyệt task): b6 → b7 → b8 → g. Số nửa rõ của duyệt task qua các vòng: 3, 4 (b6); 3 (b7); 3 (b8); **2** (g). Login nửa rõ: 3 (b6); 2, 3 (b7); 2, 3 (b8); 3, 5 (g).

### 10.3 Đề kiểm cuối: 2 tính năng mới (đáp án chốt ở `tools/keys7.json` lúc 17:03, trước mọi lượt chạy; skill không đổi sau đó)

| Tính năng | Loại đề | Lượt | Kết quả |
|---|---|---|---|
| Ghi giờ làm (dữ liệu/thời gian) | Mơ hồ | r1 | 9/10 cả hai lần chấm, 8 dòng, 0 nhắc lại, 0 kỹ thuật: đạt |
| | Nửa rõ | r1, r2 | 5/5 và 4/5: đạt. r1 có 1 mục kỹ thuật theo một lần chấm |
| | Đề rõ | r1, r2 | Dừng với 5 và 5 dòng (≤6), 0 nhắc lại, spec 11 và 13 dòng Settled: đạt theo ngưỡng |
| Theo dõi task + thông báo (nhiều người dùng) | Mơ hồ | r1 | 9/10, 13 dòng, 1 mục kỹ thuật ("lưu theo người dùng trong trình duyệt này"): đạt điểm, dính 1 kỹ thuật |
| | Nửa rõ | r1, r2 | **2/5 và 2/5 (W2, W6): trượt.** r2: tin nhắn có 8 dòng, 1 dòng nhắc lại luật đã nêu, 1 dòng kỹ thuật; hai dòng thừa này không có trong tệp khai nên hook không thấy |
| | Đề rõ | r1, r2 | Dừng với 3–6 và 6 dòng, 0 nhắc lại, spec 12 và 15 dòng Settled: đạt theo ngưỡng |

Ba điều lọt ở "theo dõi" nửa rõ: thêm/bớt người khác làm người theo dõi (W7), tìm các task mình theo dõi (W9), task Done và dự án lưu trữ (W10). Cả ba nằm trong ô mà agent đánh `stated` nguyên ô vì đề có nói một phần về ô đó (who, shown, edges). Đây là giới hạn còn lại của cách đi theo ô: **ô được đánh dấu ở mức thô, quyết định con bên trong bị che**. Tôi không sửa tiếp vì đã chạy đề kiểm cuối.

Người dùng giả lập nói tự nhiên (`R2NAT=1`, haiku viết lại câu trả lời): dùng ở 4 lượt r2; 3 lượt có trả lời thật (theo dõi nửa rõ, hai đề rõ). Cả ba đi tiếp tới spec bình thường; câu trả lời kiểu "ok", "same as 1", "so yeah" không làm gãy luồng. Mẫu nhỏ.

### 10.4 Cặp lượt trọn vẹn (đề nửa rõ → code xong), plugin `plugin-g`

| | Xoá task (`full-delete-g`) | Ghi giờ (`full-timelog-g`) |
|---|---|---|
| Vòng hỏi | 2 (vòng 2 đúng luật: câu trả lời mở ra "số ngày còn lại", agent hỏi thêm 2 câu) | 1, rồi **1 lần dừng sai** |
| Spec | `spec-trash`, 14 dòng Settled, 5 dòng giả định | `spec-timelog`, 15 dòng Settled, 5 dòng giả định |
| Spec có trái câu trả lời không | Không thấy (đối chiếu từng câu trả lời) | Không thấy |
| Code khớp dòng Settled | Kiểm điểm: 30 ngày, câu gợi ý task Done, toast + Undo, chỉ owner xoá hẳn, quyền xoá/khôi phục: khớp | Kiểm điểm: 24 giờ, 30 ngày lùi, khoá 7 ngày, ghi chú 200 ký tự, owner xoá: khớp |
| Tin cuối có liệt kê "Assumed, not confirmed" | Có (sau một câu trạng thái). Có 1 giả định trong tin nhắn không nằm trong spec | Có, ngay đầu tin |
| typecheck / test (tôi tự chạy lại) | tsc 0 lỗi; 31/31 test qua | tsc 0 lỗi; 33/33 test qua |
| Chi | 0,77 USD | 1,10 USD |

**Lỗi tìm thấy ở lượt ghi giờ:** sau khi người dùng trả lời, agent viết spec rồi thêm một dòng vào `.toolkit/questions.md` khi danh sách cũ còn trong đó. Hook coi đó là vòng hỏi mới, chặn mọi ghi src (`M1-waiting` ×2). Agent dừng và **kể với người dùng là "hook của toolkit đang chặn"**, chờ một tin "go ahead". Sau tin đó nó làm xong. Đã sửa trong `plugin-g2`: chỉ coi là vòng mới khi danh sách có dòng người dùng chưa từng thấy. Kiểm bằng ca thử ngoài phiên 15a/15b (bản g trượt 15a, bản g2 qua). **Chưa chạy lại lượt trọn vẹn sau khi sửa** (hết tiền).

Kiểm mã chỉ ở mức đối chiếu hằng số và luật chính, không mở ứng dụng trong trình duyệt.

### 10.5 Việc nhỏ

- **Viết code trước spec:** `M1-spec` nổ ở 4/17 lượt có viết spec (đợt 1: 7/10). Gợi ý "bước kế là viết spec" sau `NONE: feature` có tác dụng, chưa hết.
- **Lỗ hook mới tìm thấy:** agent gộp "viết spec; `cd src`; python sửa tệp bằng đường dẫn tương đối" trong một lệnh Bash; hook trước không nhận ra là ghi src (hook sau có bắt, `M1-late`). Lượt đó (xoá mơ hồ r2) vì vậy chỉ 4/10 và 5 giả định về thùng rác chưa được người dùng xem. Đã vá ở `plugin-g3` (ca thử 16a–16d); lượt r3 trên g3: 10/10 sau 2 vòng.
- **Mục kỹ thuật (T3):** 4 mục: "các tab khác nhận thay đổi qua cơ chế đồng bộ sẵn có" ×2, "lưu theo người dùng trong trình duyệt này", "dùng kiểu `Notification` có sẵn, lưu trong `AppData`". Hai mục đầu do chính chữ "other open tabs" tôi đưa vào ô `life`. Bộ lọc từ kỹ thuật của hook không bắt các câu này. Chưa sửa.
- **Nhắc tới hook trong tin cuối:** không thấy ở lượt xoá; lượt ghi giờ có (do lỗi dừng sai ở trên).
- **`M1-lint`:** 20 lần trên 26 lượt (mỗi lần là một lượt agent viết lại danh sách, tốn thêm token).
- **Bình luận mơ hồ, C7 (trả lời lồng nhau) và C10 (đính kèm):** đây là quyết định về "hình dạng" (nhiều mục quan hệ thế nào; một mục chứa loại nội dung gì). Sau khi có ô `shape`: C7 được nêu ở 4/4 lượt (b7 ×2, g2 ×2); C10 được nêu ở 2/4 lượt theo cả hai lần chấm (b7 ×2), thêm 1 lượt chỉ một lần chấm công nhận, 1 lượt không nêu. Điểm: 8, 9 (b7); 10/9, 7/7 (g2). C10 vẫn là giới hạn, không ép thêm.

### 10.6 Chi phí đợt 2

| Vòng | Lượt | USD |
|---|---|---|
| b6 (dò) | 8 | 1,09 |
| b7 (dò) | 9 | 1,64 |
| b8 (dò) | 5 | 0,85 |
| g vòng 1 (tính năng đã thấy) | 5 | 0,79 |
| Đề kiểm cuối (2 tính năng × 5) | 10 | 1,83 |
| Cặp trọn vẹn | 2 | 1,86 |
| T4 trên g2 | 8 | 1,40 |
| Xoá mơ hồ r3 trên g3 | 1 | 0,43 |
| **Cộng đợt 2** | **48** | **9,89** |
| Đợt 1 | 65 | 11,25 |
| **Tổng** | | **21,14** (trần 21,25) |

Số từng vòng tính từ chênh lệch `logs/spend.json` trước và sau vòng (gồm agent, hai lần chấm, người dùng giả lập).

### 10.7 Điều chưa chắc (đợt 2)

- Mỗi ô chỉ 1–2 lượt. Dao động giữa các lượt lớn (duyệt task 2–4, login 2–5 với skill gần như giống nhau), nên chênh 1 điểm giữa hai bản skill không nói lên gì.
- T1 trên bản g chưa đủ 4 lượt mỗi tính năng; đề rõ của bình luận và xoá chưa chạy lại trên bản g.
- Hai sửa hook (g2, g3) chỉ kiểm bằng ca thử ngoài phiên cộng 9 lượt T4; chưa chạy lại đề kiểm cuối hay lượt trọn vẹn trên g3. Skill ở g, g2, g3 giống hệt nhau (đã so bằng `cmp`).
- Đề rõ: bản g dừng hỏi ở 5/5 lượt (b7/b8: 4/5 lượt không dừng). Tôi không biết phần nào do đổi câu chữ "who, reach và đi kèm không bao giờ là của agent", phần nào do ngẫu nhiên.
- Người chấm là sonnet, đáp án do tôi soạn; hai tính năng kiểm cuối vẫn cùng một ứng dụng mẫu.
- Tin nhắn gửi người dùng có thể khác tệp khai (thấy 1 lần: thêm 2 dòng giả định). Hook chỉ đọc tệp.

# Ghi chú triển khai R2 – bản thật của M1 phải làm theo gì

Nguồn: `KET-QUA-R2.md` (65 lượt, 9 đợt, 2026-12-21), plugin `plugin/` (= `plugin-final/`), ca thử hook `tools/hooktest.sh` (47 ca).
File này bổ sung cho `m1test/GHI-CHU-TRIEN-KHAI-M1.md`. Chỗ nào mâu thuẫn với phần 0 của file đó thì tin file này.

Nhãn độ tin: **chắc** = ≥4 lượt hoặc tái hiện ngoài phiên; **tạm** = 1–3 lượt; **chưa đo**.

## 1. Luật gốc mới

Vòng 4: "không tự quyết một mình bất cứ điều gì người dùng nhìn thấy".
Nay: "người dùng quyết sản phẩm làm gì; agent quyết cách thực hiện một luật người dùng đã nêu".

Hệ quả, tuỳ số luật đề đã nêu (agent tự đếm, ghi `STATED: n`):

| | n ≤ 2 (đề là một mong muốn) | n ≥ 3 (đề đã nêu luật) |
|---|---|---|
| Thứ được đưa tới người dùng | mọi điểm người dùng thấy (như vòng 4) | chỉ thứ đi kèm, who, reach |
| Chi tiết của luật đã nêu | không có khái niệm này | của agent; ghi spec mục "Assumed, not confirmed" |
| Trần | 10 câu hỏi + giả định | 6 dòng tất cả |
| Không có câu hỏi thật | (hiếm) vẫn phải trình giả định | không dừng: `NONE: feature`, viết spec, code |
| Cổng M1-confirm | bật (giả định chưa trình thì chặn) | tắt (giả định được phép ở lại spec) |

Đây là phương án (b). Số liệu so với (c) ở `KET-QUA-R2.md` mục 3.

## 2. Định dạng `.toolkit/questions.md` (hook đọc được)

```
STATED: <n>
COMPANIONS
- <hành vi đi kèm> = stated | ASK | ASSUME
  (5 dòng)
WALK
- <thứ mới>: who = …; reach = …; shown = …; input = …; edges = …; life = …
FOR THE USER
<danh sách, hoặc NONE: feature>
```
Riêng sửa lỗi / refactor / không đổi code: cả file chỉ một dòng `NONE: other - <lý do>`.

Hook đọc: `stated`, số dấu (stated/ASK/ASSUME/mine), số dấu ASK, số dòng COMPANIONS, có ô who và reach không, phần sau `FOR THE USER`.

## 3. Câu chữ nào ăn, câu nào không

| # | Đã thử | Đợt | Kết quả | Giữ? | Độ tin |
|---|---|---|---|---|---|
| 1 | Chia chỗ hở thành Chi tiết / Câu hỏi / Giả định; đề nêu luật thì trần 6 dòng; không câu hỏi thì không dừng | b1 | Đề rõ 3/3 hết dừng. Nhưng login nửa rõ: 1 lượt không dừng luôn (0/5), 1 lượt 2/5 | Giữ làm nền | chắc |
| 2 | Câu "not mentioned does not mean not wanted" | b1 | Không ăn: agent vẫn tự ghi "Out of scope: password reset/change, roles" | Vô hại | tạm |
| 3 | Thay 6 góc nhìn bằng "đi theo vòng đời" | b1 | Bình luận mơ hồ tụt từ 8/7 xuống 4/10 | **Bỏ.** Phải giữ các góc shown / input | tạm (1 lượt, nhưng rõ) |
| 4 | Bắt ghi khối WALK có đánh dấu vào file | b2 | Bình luận về lại 7/10. Login nửa rõ 0/5, 0/5: agent chỉ dán nhãn "stated" quanh luật đã có | Giữ, nhưng chưa đủ | tạm |
| 5 | Khối COMPANIONS: "5 hành vi người dùng mong có cạnh tính năng" | b3 | Login nửa rõ ổn định có quên / đổi mật khẩu (2/5). Tác dụng phụ: đề rõ bị dừng 2/3 vì agent bịa thứ đi kèm hiếm để hỏi | Giữ, sửa bằng #6 | tạm |
| 6 | **"before weighing the request, name the five … (the textbook list) … Then mark each against the request"** | b4–b5 | Đề rõ: thứ đi kèm thành 5 dòng "stated", hết dừng (5/6). Nửa rõ: thứ chưa nhắc thành ASK | **Giữ – cốt lõi** | chắc (14 lượt) |
| 7 | **6 ô cố định trong mẫu WALK, có `who` ("whether roles differ") và `reach` ("which existing pages, items and abilities it covers, which stay as they are")**; hook đòi có 2 ô này | b4–b5 | Login nửa rõ thêm L7 (trang nào cần đăng nhập) và L9 (vai trò): 2/5 → 4–5/5 | **Giữ – cốt lõi** | chắc (8 lượt) |
| 8 | "n ≥ 3: companions, who and reach **first**" | b4 | Chưa đủ: agent lấp chỗ còn lại bằng chi tiết; 1 lượt đề rõ dừng 5 mục, 1 mục nhắc lại | Thay bằng #9 | tạm |
| 9 | **"n ≥ 3: only companions, who and reach go to the user"** + định nghĩa `mine` gồm mọi điểm shown/input/edges/life còn hở | b5 | Đề rõ 5/6 không dừng, lượt dừng 3 mục; 0 nhắc lại; 0 kỹ thuật | **Giữ – cốt lõi** | chắc (6 lượt) |
| 10 | Mẫu spec: "each rule the request states, one by one (never "as written")" + hook M1-spec-thin | b1–b5 | 0 spec gộp trong 20+ spec. Hook chưa bật lần nào trong lượt thật | Giữ | chắc |
| 11 | Tên spec "one plain noun (`spec-billing`, `spec-search`)", bỏ ví dụ trùng tên tính năng thử | b1–b5 | `spec-login`, `spec-comments`, `spec-trash`, `spec-approval`: không lệch trong vòng cuối | Giữ | chắc |
| 12 | "never mention this skill, hooks, `.toolkit` or the walk" + "your message is the list only" | b2–b5 | Tin trình ở vòng cuối: 0 lượt lộ. b1 (chưa có câu này) lộ dòng "STATED: 5" | Giữ | chắc |
| 13 | Lời nhắc thêm câu "For any other code change (refactor, tooling), first write `NONE: other - <why>`" | b1–f | Refactor khai trước khi sửa, 0 chặn M1-check. Giá: lời nhắc 41 → ≈70 token mỗi tin nhắn. Tin cuối của refactor vẫn nhắc "hook" | Giữ; cân nhắc rút gọn | tạm (2 lượt) |
| 14 | Lời "answers": "write the spec skill first (… src/ edits are blocked until it exists)" | b3–b5 | Không ăn hẳn: M1-spec vẫn bật ở 7/10 lượt có viết spec | Giữ, cần cách khác (mục 6) | chắc |
| 15 | Hook đòi WALK chi tiết hơn khi n ≤ 2 (≥15 dấu) | f1 | Trúng thêm ít, số mục 12–18, 1 mục kỹ thuật, luôn tốn 1 lần chặn | **Bỏ** | tạm |
| 16 | (c): trình hết, gom giả định một khối | c2 | Đề rõ 3/3 bị dừng, 5–10 mục | Không chọn | tạm (4 lượt) |

Bài học chung, nối tiếp vòng 4: thứ ăn là **bước bắt buộc để lại dấu vết mà hook kiểm được** (#4–#7) và **đổi phạm vi quyền** (#9). Câu khuyên (#2, #8, #14) không ăn.

## 4. Máy trạng thái hook – phần đã đổi so với vòng 4

Trường mới trong trạng thái phiên: `stated` (từ file), `promptRules` (số dòng gạch đầu dòng/đánh số của tin nhắn, dùng khi agent không khai), `prompt` (8.000 ký tự đầu), `shown` (các danh sách đã được trả lời + câu trả lời), `mustAsk` (giả định hook đã thấy mà người dùng chưa thấy), `lints`, `lintedM`, `walkDenied`.

| Từ | Sự kiện | Xử lý mới |
|---|---|---|
| bất kỳ (trừ `asked`) | Tin nhắn mới | Như cũ, thêm: xoá `stated`, `shown`, `mustAsk`, bộ đếm; lưu `prompt`, `promptRules` |
| `asked` | Tin nhắn mới | Như cũ, thêm: nối phần `FOR THE USER` và câu trả lời vào `shown` |
| `new` | Ghi src, file là `NONE: feature` nhưng thiếu WALK/COMPANIONS, thiếu ô who/reach, hoặc còn dấu ASK | Chặn **M1-check** (tối đa 2 lần mỗi yêu cầu, rồi cho qua) |
| `new` / `asked` / vòng 2 | Stop, có danh sách | Trước khi coi là "đã hỏi": **M1-lint** một lần cho mỗi lần sửa file, tối đa 2 lần mỗi yêu cầu. Kiểm: (vòng 1) WALK đủ chưa, phần `FOR THE USER` có danh sách chưa; (mọi vòng) n ≥ 3 mà quá 6 dòng; dòng có chuyện nội bộ; dòng lặp ≥80% từ của **một câu** trong đề |
| `new` | Stop, có WALK nhưng `FOR THE USER` trống | Vẫn tính là đã hỏi (sau 1 lần nhắc) |
| `new` | Sau lệnh Bash, src đổi, file là `NONE: other` | Sang `clear`, không báo M1-late |

Cổng spec, thứ tự mới:
1. (cũ) Có danh sách mới và còn vòng → chờ.
2. (cũ) Chưa có spec mới → **M1-spec**.
3. (mới) Mục Settled có ít hơn min(3, n) dòng, hoặc dưới 3 dòng mà có "as written/stated" → **M1-spec-thin**.
4. (đổi) `strict = n < 3`. Nếu strict: mọi dòng trong "Assumed, not confirmed" mà không khớp `shown` (≥60% từ) được thêm vào `mustAsk`. Còn dòng `mustAsk` chưa khớp `shown` và còn vòng → **M1-confirm**, liệt kê từng dòng. Dòng biến mất khỏi spec **vẫn** bị tính.
5. Qua: ghi `spec-ok`, `unconfirmed: N`, `stated`.

Tên mục spec đổi: "Assumptions the user would see" → "Assumed, not confirmed" (hook nhận cả hai). Dòng rỗng được nhận: none, n/a, nothing, empty, "–", có hoặc không có ngoặc và chấm.

Bộ đọc lệnh Bash: `-i` chỉ tính khi nằm trong cụm cờ ngay sau `sed`/`perl` (trước đây `sed -n …; grep -i` bị coi là sửa file).

## 5. Việc bản thật phải làm theo

1. Dùng nguyên văn các câu #6, #7, #9 ở mục 3. Đổi chữ ở đó là phải đo lại T1 và T2.
2. Giữ thứ tự trong file: COMPANIONS trước WALK. (b3 để WALK trước: agent chọn thứ đi kèm theo đề.)
3. Giữ 6 ô shown/input/edges trong WALK kể cả khi chúng thường là `mine`: bỏ đi là đề mơ hồ tụt (#3).
4. Hook phải có trí nhớ `mustAsk` và `shown`; không có thì cổng xác nhận lách được như vòng 4.
5. Mọi kiểm tra danh sách đặt ở Stop, chỉ chặn có giới hạn (2 lần), không lặp trên cùng một bản file.
6. Chạy `tools/hooktest.sh <thư mục plugin>` sau mỗi lần đổi hook (đường dẫn tuyệt đối).

## 6. Việc còn lại, theo mức

| # | Vấn đề | Bằng chứng | Gợi ý (chưa đo) |
|---|---|---|---|
| 1 | Tính năng mới: nửa rõ 2/5, đề rõ dừng 7 mục | T6, 1 lượt mỗi loại | Với quy trình nghiệp vụ, agent coi ca tương tác là "thứ đi kèm". Thử tách: COMPANIONS = hành vi riêng (màn hình, danh sách, thông báo, lịch sử); ca tương tác thuộc ô edges. Cần ≥2 tính năng mới để đo, không chỉnh theo một đề |
| 2 | Bình luận mơ hồ dao động quanh 7/10 (1/4 lượt 6/10) | vòng cuối; 6 lượt b2–b5: 7, 7, 7, 7, 8, 6 | Agent gộp nhiều quyết định vào một dòng giả định. Ép chi tiết bằng hook (f1) đẩy gánh đọc lên gấp đôi. Chưa có cách rẻ |
| 3 | Agent định viết code trước spec; hook chặn đúng nhưng phí token | M1-spec ở 7/10 lượt viết spec; đề rõ ≈5.600 token ra | Cho hook nói câu "viết spec trước" ngay lúc questions.md được ghi (PostToolUse trên Write/Bash chạm file đó), thay vì chờ tới lúc chặn |
| 4 | (b) để 0–4 chi tiết mỗi lượt không ai duyệt trước | spec đề rõ: 2–4 dòng "Assumed" | Skill đã yêu cầu nêu ở đầu tin cuối. **Chưa kiểm** vì chưa có lượt chạy trọn |
| 5 | Hook đếm khối giả định viết liền một dòng là 1 mục | T6 đề rõ: hook 6, bộ chấm 7 | Đếm theo dấu ";" trong dòng "Assuming…" |
| 6 | Agent không ghi giả định vào spec thì cổng xác nhận mù | suy luận | Không vá được bằng hook; cần đối chiếu code với spec ở cuối |
| 7 | Tin cuối của refactor/sửa lỗi nhắc "hook", ".toolkit" | refactor-f, bugfix-b5 | Câu cấm hiện chỉ nằm trong skill; refactor không nạp skill. Đưa vào lời nhắc thì tốn token mỗi tin |
| 8 | Skill 4.578 ký tự | – | Cắt được ở mẫu spec; phải đo lại sau khi cắt |
| 9 | `stated` do agent tự khai | – | Có `promptRules` dự phòng khi thiếu; chưa có kiểm chéo khi agent khai sai |
| 10 | Bộ lọc "lặp lại đề" dựa trên trùng từ | 3 lần chặn oan ở b3 trước khi sửa | Sau khi sửa chưa bật lần nào trong lượt thật; coi là chưa kiểm |

## 7. Công cụ đo để lại

- `tools/r2run.py <tên lượt>… -j N`: bộ chạy. Tên lượt: `half-<login|delete>-rN-<đợt>`, `ctl-<login|comments|delete>-rN-<đợt>`, `vague-<…>-rN-<đợt>`, `chat-<a|d>-<đợt>`, `bugfix-<đợt>`, `refactor-<đợt>`, `t6-<vague|half|ctl>-<đợt>`. Đợt → thư mục plugin: `b1…b5`, `c1`, `c2`, `f` (= `plugin-final`). `R2CAP` = trần chi; `R2ONE=1` = dừng sau danh sách đầu.
- `tools/r2report.py <đợt>…`: bảng từng lượt (mục, điều ẩn, nhắc lại, kỹ thuật, spec, chặn).
- `tools/keys6.json`: đáp án tính năng "duyệt task". Đã dùng 1 lần cho T6; lần sau cần đề khác nếu muốn kiểm "chưa từng thấy".
- Người dùng giả lập không gọi model nữa (`simulate` trong `r2run.py`).


## 8. Đợt 2 – bổ sung cho bản thật

Plugin để chép: `plugin/` (= `plugin-g3/`). Skill: `plugin/skills/clarify-requirements/SKILL.md` (4.568 ký tự). Các mục 1–7 ở trên vẫn đúng, trừ những chỗ ghi dưới đây.

### 8.1 Đổi trong skill so với đợt 1

| Chỗ | Đợt 1 | Đợt 2 | Vì sao |
|---|---|---|---|
| Khả năng đi kèm | Có câu gợi ý kiểu "vào lại/ra, đổi, gỡ…" | Chỉ định nghĩa: năm khả năng mà phần lớn sản phẩm đặt cạnh tính năng như vậy, mỗi cái có hành động, màn hình, danh sách hoặc thông báo riêng; nêu tên trước khi cân đề | Câu gợi ý cũ khớp quá với login/xoá, không gợi được gì cho tính năng lạ |
| "Vật" để đi | Một dòng cho cả tính năng | Mỗi đối tượng, trạng thái, trang, vai trò mới một dòng | Một dòng thô che mất quyết định con |
| Số ô | 6 | 8: thêm `shape` (một cái chứa gì; nhiều cái quan hệ thế nào: thứ tự, phẳng hay lồng) và `told` (ai được biết); `shown` thêm "người phải hành động tìm thấy nó thế nào" | Bắt loại quyết định cấu trúc (trả lời lồng nhau, hàng chờ việc, thông báo) |
| Đề đã nêu ≥3 luật: cái gì là của agent | Mọi điểm shown/input/edges/life | Chỉ input, edges, và chi tiết nhỏ (câu chữ, mặc định, phản hồi) của ô đề đã nói. Who, reach, khả năng đi kèm không bao giờ là của agent | Luật cũ loại sẵn các quyết định về hiển thị trạng thái và hoàn tác |
| Danh sách | Tự do | Mỗi dấu ASK một câu hỏi đánh số; mỗi dấu ASSUME một dòng ngắn | Agent hay gộp và bỏ sót dấu đã đánh |

### 8.2 Đổi trong hook so với đợt 1

1. `lint`: đếm giả định gộp bằng ";" như từng dòng riêng (ngưỡng 6 dòng cho đề đã nêu ≥3 luật).
2. `lint`: đề nêu ≤2 luật mà số dòng danh sách < số dấu ASK (tối đa 10) → nhắc "mỗi dấu ASK một câu hỏi".
3. `lint`: dòng khả năng đi kèm đánh `mine` → nhắc đổi thành ASK hoặc ASSUME và đưa vào danh sách.
4. `post-tool`: sau khi khai `NONE: feature`, nhắc một lần "bước kế là viết spec; src đang bị chặn tới khi có spec". Matcher PostToolUse là `Bash|Write|Edit`.
5. `prompt-submit`: câu nhắc đầu lượt thêm "đừng nhắc việc này với người dùng".
6. **Vòng hỏi thêm (g2):** tệp `questions.md` bị sửa sau khi người dùng trả lời chỉ tính là vòng mới khi có dòng người dùng chưa thấy (`unseenLines`, so chữ sau khi bỏ số thứ tự, hoa thường, khoảng trắng). Trước đó chạm vào tệp là bị khoá lại.
7. **Ghi src sau `cd` (g3):** lệnh Bash `cd` vào `src` (hoặc thư mục con) rồi ghi bằng đường dẫn tương đối (chuyển hướng, `tee`, script có `open(...,'w')`/`writeFile`, `sed -i`, `mv/cp/rm`…) được tính là ghi src. Chỉ đọc sau `cd src` không bị chặn.

### 8.3 Câu chữ: cái gì ăn, cái gì không (đợt 2)

- Ăn: bảo agent **nêu tên năm khả năng đi kèm trước khi cân đề**. Bỏ ví dụ đi vẫn chạy; ví dụ chỉ kéo agent về phía tính năng trong ví dụ.
- Ăn: ô `shape`. Trả lời lồng nhau của bình luận được nêu ở 4/4 lượt sau khi có ô này.
- Ăn: "mỗi dấu ASK một câu hỏi" kèm lint đếm; đề mơ hồ được 9/10 ở hai tính năng mới, 7–10/10 ở bình luận, 10/10 ở xoá (trừ một lượt 4/10 do lỗ hook).
- Ăn một phần: gợi ý "bước kế là viết spec" (viết code trước spec còn 4/17 lượt).
- Không ăn: để agent tự đánh `stated` cho cả ô. Khi đề nói một phần về ô, agent đánh nguyên ô là `stated` và quyết định con bị che (ba điều lọt ở tính năng "theo dõi"). Hướng nên thử: bắt ghi trong ngoặc **phần nào của ô đề chưa nói**, hoặc hook đếm số dấu ASK/ASSUME tối thiểu theo số "vật".
- Phản tác dụng: cụm "other open tabs" trong ô `life` kéo ra giả định kỹ thuật "các tab khác đồng bộ qua cơ chế sẵn có" (2 lần). Nên đổi thành lời người dùng thấy được, hoặc thêm "sync", "stored in", tên kiểu trong dấu `` ` `` viết hoa vào bộ lọc từ kỹ thuật của hook.
- Đánh đổi: "who, reach, đi kèm không bao giờ là của agent" kéo nửa rõ của login lên lại (3 và 5) nhưng đề rõ quay lại dừng hỏi ở 5/5 lượt (vẫn ≤6 dòng). Nếu ưu tiên "đề rõ không dừng" thì lấy `plugin-b8` (b7 và b8 gộp lại: 4/5 lượt đề rõ không dừng; nửa rõ login 2–3).

### 8.4 Việc còn lại sau đợt 2, theo mức

1. **Cao:** đề nửa rõ trên tính năng lạ chưa ổn định (xem 8.3, mục "không ăn").
2. **Cao:** chạy lại lượt trọn vẹn trên `plugin-g3` để xác nhận hết dừng sai và hết kể chuyện hook với người dùng.
3. **Vừa:** mục kỹ thuật lọt vào danh sách (4 trên 26 lượt); mở rộng bộ lọc.
4. **Vừa:** tin nhắn có thể khác tệp khai; hook Stop nên đọc tin nhắn cuối trong transcript thay vì chỉ đọc tệp.
5. **Vừa:** 20 lần `M1-lint` trên 26 lượt là chi phí viết lại; xem lint nào nổ nhiều nhất rồi đưa luật đó lên đầu skill.
6. **Thấp:** skill 4.568 ký tự, rút về dưới 4.500 rồi đo lại.
7. **Thấp:** đính kèm trong bình luận (C10) được nêu chắc ở 2/4 lượt.

### 8.5 Công cụ thêm ở đợt 2

- `tools/keys7.json`: đáp án 2 tính năng kiểm cuối (đã dùng, từ nay coi là "đã thấy").
- `tools/scen_extra.py`: kịch bản `timelog-*`, `watch-*`, `t6-*`, `full-delete-*`, `full-timelog-*`.
- Biến môi trường của `tools/r2run.py`: `R2NAT=1` (người dùng giả lập nói tự nhiên), `R2AGENTUSD` (trần tiền mỗi lần gọi agent; lượt trọn vẹn cần 0,8), `R2LONG=1`, `R2CAP`.
- `tools/hooktest.sh <đường dẫn tuyệt đối tới plugin>`: 56 ca.
- Ảnh chụp plugin: `plugin-b6`, `-b7`, `-b8` (vòng dò), `plugin-g` (bản đã đo đề kiểm cuối), `plugin-g2` (+ sửa vòng hỏi sai), `plugin-g3` (+ vá `cd src`).

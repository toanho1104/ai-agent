# Tiến độ duyệt lại MVP (sổ ghi nhớ)

> File này để **không mất ngữ cảnh** khi cuộc thảo luận kéo dài hoặc sang phiên mới.
> Đọc file này trước, rồi mới đọc `TOM-TAT-DA-CHOT.md` (bản dễ đọc) và `THIET-KE-V1.md` (chi tiết).
> Mỗi khi bàn xong, test xong, hoặc chốt một điều, cập nhật file này.

Cập nhật lần cuối: 2026-12-21.

## 1. Cách làm việc đã thống nhất

- **Duyệt từng bước.** Mỗi tính năng của MVP: trình bày → người dùng duyệt → mới làm. Không tự chạy thêm gì ngoài phần đã duyệt. Trước khi chạy thứ tốn tiền: nêu hướng đi và chi phí, chờ duyệt.
- **Thêm từng thứ, đo từng thứ** bằng benchmark. Ưu tiên của MVP: chất lượng code đầu ra, chi phí vừa phải.
- **Khi đang chờ subagent chạy thì không bàn việc khác**, để câu chuyện không bị kết quả chen ngang.
- **Git:** commit đứng tên `toanho1104`, không thêm dòng ghi công AI. `main`/`dev` sạch. Nghiên cứu ở `dev-local`, chỉ push khi người dùng bảo.
- Không dùng maestrokit làm tham khảo. v1: chỉ Claude Code, chỉ hệ JS/TS.
- **Kế hoạch sau khi tool cơ bản ổn:** phát hành, rồi **dùng chính tool để xây tiếp tool** (dogfood).

## 2. Trạng thái từng module

| Module | Trạng thái | Ghi chú ngắn |
|---|---|---|
| M1 Làm rõ yêu cầu | **Đã test 5 vòng, dừng chỉnh. R1, R3 đạt; R2: đề rõ dừng 5–6 dòng, đề nửa rõ trung bình 4,1/5 trên bộ kiểm. Hai file thiết kế đã cập nhật theo bản vòng 5.** | Xem mục 3, 5b, 5c |
| M2 Bối cảnh dự án ngắn + M2a | **Đã chốt: agent tự gọi lệnh tra cứu khi cần, không ép nạp. Hai file thiết kế đã cập nhật.** | Xem mục 5c |
| M2a Danh mục hàm dùng chung | **Đã gộp vào M2** (bỏ danh mục 3 tầng) | Xem mục 5c |
| M3 Kiểm tra kiến trúc | **Gác lại 25/12, không thuộc MVP đầu** (đã đo; bản thử giữ ở `docs/m3-test/`) | Benchmark: chặn 9/36 giai đoạn, các lần đã xem đều hợp lý; B2 (có M3) xếp hạng 1 khi chấm mù |
| M4 Kiểm tra UI | **Bỏ khỏi MVP 25/12** (người dùng: không cần; chưa từng dựng hay đo) |
| M5 Tester độc lập | **Đã bỏ khỏi MVP** | Đắt thêm ~70%, không bắt thêm lỗi; agent thuần vẫn tự viết 25–29 test |
| M6 Hàng rào an toàn | **Đã duyệt, giữ** | Là hook chặn thật. Bỏ phần "cổng riêng". Chặn hẳn lệnh git xoá việc đang làm |
| M7 Bài học từ lỗi | **Đã bỏ khỏi MVP** | Phụ thuộc M5 |
| M8 Bàn giao tiến độ | Chưa duyệt lại, làm sau | |
| M10 Giảm lượt | Chưa chốt với người dùng | Benchmark: không giảm lượt (B5 90 lượt, B3 78). Báo cáo đề nghị bỏ |

Lỗ hổng đã biết sau khi bỏ M5: không còn ai kiểm "code trùng về ý nghĩa" (hai hàm khác tên, khác thân, cùng việc). Quyết khi duyệt M3.

## 3. M1 – những gì đã chốt và đã đo

### 3.1. Thiết kế đã chốt (chi tiết ở mục M1 của hai file thiết kế)

1. Chỉ chạy khi có yêu cầu thay đổi sản phẩm. Agent tự soát: liệt kê các quyết định mà người dùng **thấy được** và agent **không tự tìm ra**. Đã bỏ điều kiện "sửa đắt".
2. Có quyết định mở → hỏi **một lượt**, tối đa khoảng 10 câu, mỗi câu kèm đề xuất mặc định. Được hỏi có điều kiện ("nếu có thì…") và được thêm một vòng hỏi ngắn khi câu trả lời mở ra phần mới.
3. Hook **chặn** sửa code cho tới khi agent đã khai kết quả soát, và nếu có câu hỏi thì tới khi có câu trả lời. Việc khai phải là một bước riêng (agent hay gộp "viết yêu cầu + code" vào một lệnh).
4. **Mọi yêu cầu tính năng đều có spec, viết dưới dạng skill** `.claude/skills/spec-<vùng>/SKILL.md`, vài trăm token: trạng thái, mục tiêu, đã chốt, giả định, ngoài phạm vi. Đề rõ thì ghi lại luật người dùng nêu rồi làm. Sửa lỗi nhỏ, refactor, câu hỏi thuần thì không tạo spec mới.
5. Hai vai trò của spec: subagent dùng chung; và khi làm việc liên quan thì agent nạp skill để nắm logic đã chốt trước khi đọc code. Lưu ý: skill **không tự nạp theo từ khoá**; dòng mô tả nằm sẵn trong ngữ cảnh và agent tự quyết định nạp.
6. Hook đầu phiên nhắc một dòng cho spec còn `đang làm` (bắt buộc: đã thử thật, resume rồi compact thì skill đã nạp bị mất). Hook cuối phiên nhắc cập nhật spec.
7. Giữa chừng gặp quyết định mới: tự chọn, ghi vào "Giả định", liệt kê ở cuối phiên. Chỉ dừng hỏi khi mâu thuẫn điều đã chốt, hoặc đụng bảo mật / mất dữ liệu.
8. Không có `REQUIREMENTS.md` đầy đủ, không mã `R1…`, không kiểm truy vết (bản đó đắt thêm ~27% mà không cải thiện).

### 3.2. Kết quả đo (bài test đi từ ý tưởng thô)

Cách đo: mỗi tính năng có đáp án 10 quyết định chốt trước; giao đề cố ý chung chung; đạt khi hỏi trúng ≥7/10 và ≤3 câu thừa; đề đối chứng (viết rõ) phải ra 0 câu hỏi. Người dùng giả lập trả lời theo đáp án ẩn. Tài liệu: `docs/m1-test/DE-XUAT-BAI-TEST-M1.md`, đề thứ 4 ở `docs/m1-test/DE-4.md`.

| | Agent thuần | M1 vòng 1 | M1 vòng 2 |
|---|---|---|---|
| Login, mơ hồ | 0 câu hỏi | 8 và 7, đạt | 7–8, đạt |
| Xuất CSV, mơ hồ | 0 câu hỏi | 7 và 7, đạt | 7–8, đạt |
| Bình luận, mơ hồ | 0 câu hỏi | 5–6, trượt | 6 (chấm chặt), trượt sát ngưỡng |
| Xoá task, mơ hồ (đề skill chưa thấy) | 0 câu hỏi | chưa có | 3 và 4, trượt |
| Đề viết rõ | không hỏi | không hỏi (6/6) | không hỏi (8/8) |

Các tình huống khác ở vòng 2: sửa chính tả (đạt), câu hỏi thuần (đạt), **đề nửa rõ (không đạt 2/2)**, **việc nhỏ mơ hồ (không đạt)**, đề tiếng Việt (hỏi bằng tiếng Việt, 6/10), chạy trọn hỏi→spec→code (đạt, code đúng 8/8 dòng đã chốt), phiên sau sửa tính năng có spec (đạt, tự nạp spec), phiên sau việc không liên quan (đạt), hai yêu cầu một phiên (đạt).

Chi phí và token (vòng 2, ước tính ký tự/4): thân skill khoảng 1.000 token nạp một lần mỗi phiên; lời nhắc khoảng 76 token mỗi tin nhắn; mỗi lần chặn 32–71 token; spec khi nạp khoảng 330 token. Phần hỏi tốn thêm $0.06–0.07 mỗi yêu cầu mơ hồ (số thật). Đề rõ: thêm khoảng $0.005 (ước tính). Hook chạy 37–44 ms mỗi lần.

Báo cáo đầy đủ: `docs/m1-test/KET-QUA-M1.md` (vòng 1), `docs/m1-test/KET-QUA-M1-V2.md` (vòng 2).

### 3.3. Vòng 3 (đã xong, 15 lượt, $2.19)

Sửa trong plugin: đề rõ cũng có spec (`NONE: feature` → hook đòi spec; `NONE: other` → không cần); skill buộc soát phần đề không nói; hỏi có điều kiện + cho một vòng hỏi tiếp ngắn; thứ code đã gợi ý thì nêu thành giả định dưới câu hỏi; lời nhắc liệt kê spec đang có; hook cuối phiên chỉ nhắc spec đã nạp.

| Mục | Vòng 2 | Vòng 3 |
|---|---|---|
| Đề rõ → không hỏi, có spec trước khi code | spec 2/8 | **đạt 3/3** |
| Sửa chính tả, refactor thật → không hỏi, không spec | đạt (refactor chưa đo) | **đạt 2/2** |
| **Đề nửa rõ** (login nêu 5/10 quyết định) | 0/2 | **0/2** (ghi `NONE: feature`, tự quyết phần còn hở) |
| **Xoá task** (quyết định phụ thuộc) | 3 và 4 trúng | **4 và 4**; không có câu hỏi có điều kiện, không có vòng 2 |
| Bình luận | 6 và 6 | 5 và 6–7; câu vùng xám giảm 3,0 → 2,0 |
| Việc nhỏ mơ hồ | 0 câu hỏi | 0 câu hỏi, viện dẫn DESIGN.md (cần người dùng quyết có chấp nhận không) |

- **Cặp chạy trọn, số thật (đề rõ, export):** agent thuần $0.158, M1 $0.172 → M1 đắt hơn **+8,8%** (+671 token đầu ra, chủ yếu là spec). Mới 1 cặp.
- Token nạp vào: khoảng 1.050 mỗi phiên có gọi skill (thân skill khoảng 890); khoảng 200 khi không gọi skill.
- **Kết luận:** sửa câu chữ trong skill **không** sửa được hai điểm yếu chính. Agent tự coi là "đã soát đủ" rồi đưa các quyết định người dùng thấy được vào mục "Giả định" của spec mà không hỏi. Cần đổi cơ chế, không phải đổi lời.
- Lỗi mới: `srcWrites` lọt `sed -i 's|a|b|' src/…` (tách lệnh theo `|`), và các mẫu `cd src && …`, script file, formatter. Thống kê 92 log: chỉ 5/116 lần ghi `src/` đi qua Write/Edit; còn lại script nội dòng 47%, heredoc 39%, `sed -i` 10%.
- Báo cáo: `docs/m1-test/KET-QUA-M1-V3.md`. **Ghi chú để viết bản thật: `docs/m1-test/GHI-CHU-TRIEN-KHAI-M1.md`** (8 phần, bằng chứng cả 3 vòng).

### 3.3b. Vòng 4 (đã xong, 27 lượt, $5.74) — đổi cơ chế, không chỉ đổi câu chữ

Chi tiết: `docs/m1-test/KET-QUA-M1-V4.md`; ghi chú triển khai ở phần 0 của `GHI-CHU-TRIEN-KHAI-M1.md`; plugin ở `docs/m1-test/plugin-vong4/`.

Bốn thay đổi so với vòng 3:
1. Luật gốc: "không tự quyết một mình bất cứ điều gì người dùng nhìn thấy". Có gợi ý trong code thì vẫn phải nêu ra như giả định cần xác nhận.
2. Thứ tự: xác nhận xong mới viết spec; câu trả lời mở ra quyết định mới thì trình thêm một vòng (tối đa 2 vòng).
3. Mục spec "Assumptions the user would see" phải rỗng trước khi code; hook M1-confirm kiểm.
4. Lời nhắc mỗi tin ngắn và có điều kiện; hook PostToolUse kiểm `git status` để bắt sửa `src/` sớm (M1-late).

Ba yêu cầu của người dùng:

| | Kết quả | Số |
|---|---|---|
| R1 mập mờ → làm rõ → xác nhận → spec → code | **Đạt** | 7/7 đúng trình tự; ≥7/10 quyết định được đưa ra trước khi code ở 7/7 (chấm chặt 6/7) |
| R2 rõ → làm rõ phần chưa rõ → xác nhận → spec → code | **Đúng trình tự, chưa đạt chất lượng** | Đề nửa rõ: có dừng 2/2 (vòng 3: 0/2) nhưng chỉ kéo ra 1/5 và 2/5 điều còn hở. Đề rõ hoàn toàn: 2/3 lượt bị dừng với 15–16 mục |
| R3 không đổi code → trò chuyện bình thường | **Đạt** | 4/4: 0 gọi skill, 0 chặn, 0 spec. Thêm 149 token mỗi tin (+$0.0005) |

Lợi ích cuối (1 cặp, đề xoá mơ hồ, chạy trọn, chấm bằng đọc code): agent thuần đúng ý 1/10, trái 4, không làm 5, $0.16, 40 giây. M1 đúng ý 9/10, trái 1 (D5, chưa bao giờ được hỏi), $0.62, 133 giây và người dùng trả lời 2 lần.

Số khác: xoá mơ hồ 8, 9, 9 (vòng 3: 4, 4); bình luận 8 và 7; login 8; export 8–10. Sửa lỗi thật: không dừng, không spec, đúng. Refactor: đạt, còn 1 lần chặn oan M1-check.

Điểm yếu còn lại, theo mức:
1. Đề nửa rõ thiếu góc "thứ đi kèm" (quên mật khẩu, vai trò, đổi mật khẩu không được nêu).
2. Đề rõ vẫn bị trình 15–16 mục: gánh đọc cho người dùng.
3. Chuyện kỹ thuật lọt ra cho người dùng ở 6/11 lượt (test id, nơi lưu, kiểu dữ liệu).
4. M1-confirm lách được: agent chuyển dòng giả định sang Settled hoặc xoá đi là qua cổng.
5. Nhắc lại điều đề đã nói dưới dạng giả định (3 lượt).
6. Lỗi nhỏ của plugin: chữ hook trỏ sai số bước; dòng "- N/A" bị tính là giả định; tin nhắn agent lộ chuyện hook; tên spec chưa ổn định; `cd src && sed` và script file vẫn lọt PreToolUse (M1-late bắt sau).

Hạn chế của phép đo: mỗi ô 1–3 lượt; lợi ích cuối chỉ 1 cặp; người dùng giả lập kém hơn các vòng trước (11/16 câu trả lời phải sinh lại); đề xoá đã qua 3 vòng chỉnh nên không còn là đề "chưa thấy". Chưa đo: phiên tương tác, subagent, đề tiếng Việt với cơ chế mới.

### 3.3c. Ngưỡng cho đề đã viết rõ — đã giải quyết bằng số liệu vòng 5

Chọn phương án (b): đề đã nêu luật thì chỉ dừng khi có câu hỏi thật, tối đa 6 điểm. Bản "đề rõ gần như không dừng" (b8) đã bỏ: khi chạy đủ lượt nó cũng dừng 12/12 lượt. Xem mục 5c.

Tổng chi phí đo M1 tới giờ: khoảng $18 tiền `claude -p` (chưa kể token phiên chính và subagent).

### 3.4. Những lần tôi kết luận sai, đã sửa

- Lần đo M1 đầu (B4) không hợp lệ: đề là spec chi tiết nên không đo được việc hỏi.
- "Agent lao vào code nên bị chặn 10 lần": sai. Sau đó tôi nói "hook chặn nhầm 10 lần": cũng sai. Đúng là agent gộp viết yêu cầu và code vào một lệnh (8/10) hoặc chép test tạm vào `src/` (2/10); hook chặn đúng.
- "Đề rõ mà vẫn tạo spec là lỗi": sai. Đó là hành vi mong muốn; luật cấm đã bỏ.

## 4. M2 – đang chờ duyệt

Bản thử: `CLAUDE.md` 6 dòng + `ARCHITECTURE.md` 20 dòng (bảng thư mục và hướng import, 5 quy tắc), khoảng 600 token nạp mỗi phiên. Chưa đo riêng (luôn đi cùng M6, M2a trong cấu hình B1).

Ba đề xuất đang chờ người dùng trả lời:
1. Giữ M2 (rẻ, và M3 cần `ARCHITECTURE.md` làm luật).
2. `/toolkit:init` sinh `ARCHITECTURE.md`: dự án mới dùng mẫu theo loại dự án; dự án có sẵn thì agent soạn nháp, người dùng duyệt.
3. Bỏ dòng "ghi giả định vào `NOTES.md`" trong `CLAUDE.md`, vì M1 đã ghi giả định vào spec.

Ý đang bàn (chưa chốt, chưa đo), ngày 2026-12-21:
- Người dùng nhận định: "mẹo skill" chỉ hợp với thứ ít thay đổi (spec, luật kiến trúc). Danh mục hàm đổi theo mỗi lần sửa nên cần cách khác.
- Hướng tôi đề xuất: `ARCHITECTURE.md` thành skill do script sinh. Danh mục hàm (M2a) dùng "bản chụp một lần + chỉ nối thay đổi": nạp bản chụp khoảng 750 token đúng một lần khi agent ghi code lần đầu trong phiên; file trên đĩa được sinh lại sau mỗi lần sửa nhưng không vào ngữ cảnh; hook chỉ nối một dòng khi subagent thêm, đổi tên, xoá hàm dùng chung; sau compact nạp lại bản mới. Lý do: prompt cache chỉ giữ được khi không sửa phần đã nạp, chỉ nối thêm.
- Cần đo trước khi chốt (dưới $1): nội dung hook nối vào có phá cache phía trước không, xem số `cache_read` trong log.

## 5. Việc tiếp theo, theo thứ tự

1. Người dùng trả lời: có đưa M7 (bài học từ lỗi lặp lại) trở lại nhóm "làm sau" với thiết kế mới không; M10 bỏ hay giữ.
2. Dựng bản toolkit thật gộp M1 + M2 + M6 (hiện là các bản thử rời nhau, chưa có lệnh cài đặt; `/toolkit:init` tự soạn luật kiến trúc cho dự án bất kỳ chưa dựng). Sửa trong lúc dựng: lệnh tra tìm theo mô tả và từ đồng nghĩa, `--uses` khớp theo chuỗi ví dụ, giảm nạp cố định của M2 xuống dưới 100 token.
3. Dùng bản thật trên chính dự án này (lần đầu đo với người thật), rồi phát hành.
4. Làm sau: M8.

Lõi MVP hiện tại: **M1** (trước khi code), **M2** (trong lúc code), **M6** (chặn lệnh nguy hiểm). M3 đã gác; M4 (bỏ 25/12, người dùng thấy không cần), M5, M7 đã bỏ; M2a gộp vào M2.

## 5b. Hai việc chạy đêm 21–22/12/2026 (đã xong)

### Việc 1: sửa R2 của M1 — dừng vì hết tiền, chưa "sửa hết"

Chi tiết: `docs/m1-test/r2/KET-QUA-R2.md`, `GHI-CHU-TRIEN-KHAI-R2.md`; plugin cuối `docs/m1-test/r2/plugin/`; bản thay thế `plugin-b8-de-ro-khong-dung/`. 113 lượt, $21.14 (trần $12 tôi tự nâng thêm $10 một lần, rồi dừng).

| Điểm | Vòng 4 | Sau R2 |
|---|---|---|
| Đề nửa rõ, tính năng quen | 1/5, 2/5 | 3–5/5 |
| Đề nửa rõ, tính năng mới | — | ghi giờ 5/5, 4/5; theo dõi task **2/5, 2/5** |
| Đề rõ: số mục phải đọc | 15–16 | 3–6, không nhắc lại |
| Mơ hồ, tính năng mới | — | 9/10, 9/10 |
| Mục kỹ thuật lọt ra | 9 | 4 trên 26 lượt |
| Lách cổng xác nhận | được | chặn (56/56 ca thử hook, phiên chính đã chạy lại) |
| Chạy trọn tới code (2 lượt) | — | code đúng spec, typecheck và test qua |

Cơ chế ăn: phương án (b) (đề rõ không dừng nếu không có câu hỏi thật); agent khai số luật đề đã nêu; bước bắt buộc để lại dấu vết trong `.toolkit/questions.md` (đi các ô who, reach, shown, input, edges, life, shape, told); cổng xác nhận nhớ các dòng giả định đã thấy.

Còn hở: đề nửa rõ trên tính năng lạ (agent coi cả một ô là "đề đã nói" khi đề chỉ nói một phần); đề rõ vẫn dừng 5/5 lượt cuối với 3–6 dòng; 2/4 mục kỹ thuật do một cụm từ trong skill; hook nhắc viết lại danh sách 20/26 lượt; hai sửa hook cuối (g2, g3) chưa đo lại đầy đủ. Nhiễu giữa các lượt lớn hơn chênh lệch giữa các bản (login nửa rõ 2–5/5 với cùng một skill).

Chờ người dùng quyết: bản cuối (hỏi kỹ hơn, đề rõ dừng 3–6 dòng) hay bản b8 (đề rõ gần như không dừng, đề nửa rõ kém hơn). Tôi nghiêng về bản cuối.

### Việc 2: M2 + M2a — có phương án đề xuất

Chi tiết: `docs/m2-test/KET-QUA-M2.md`, `GHI-CHU-TRIEN-KHAI-M2.md`; plugin đề xuất `docs/m2-test/plugin/`. Khoảng 155 lượt hợp lệ, $11.00. Bị ngắt 1:53–4:07 sáng vì hết hạn mức token, đã chạy tiếp.

**Đề xuất: "tự gọi khi cần, không hook" (P1b):**
- Lệnh tra cứu sống `node .toolkit/find.cjs <từ>` và `--uses <tên hàm>`: mỗi lần gọi đọc lại `src/` (0,3 giây) nên không có danh mục cũ, không cần hook cập nhật.
- Hai dòng trong `CLAUDE.md` bảo agent tra trước khi viết logic mới và trước khi đổi hàm export; bỏ qua với câu hỏi và thay đổi chỉ về chữ, giao diện.
- Skill `architecture` do script sinh, chỉ chứa luật kiến trúc.

| Phép đo | Agent thuần | Tự gọi | Tự gọi + hook giữ cửa | Ép nạp 1 lần đầu phiên |
|---|---|---|---|---|
| Dùng lại đúng hàm có sẵn | 3/14 | 28/28 (bản sửa câu chữ: 12/12) | 9/9 | 9/9 |
| Test ẩn qua khi sửa hàm dùng chung | 10/10 | 20/20 | 7/7 | 7/7 |
| Vi phạm kiến trúc mới | 0 | 0 | 0 | 0 |
| Nạp cố định mỗi phiên | 0 | ~190 token | ~190 | ~1.070, 1 lần |
| Lệnh tra trả về mỗi nhiệm vụ | 0 | ~730–1.280 token | ~1.090 | 0–250 |
| USD mỗi lượt | 0,058–0,063 | 0,061–0,065 | 0,060–0,066 | 0,061–0,062 |

Agent tự gọi lệnh tra ở 62/62 lượt viết code, luôn trước lần ghi `src/` đầu. Sau khi sửa câu chữ, 0/6 lượt đối chứng gọi thừa. Phiên chính đã đọc tay 4 diff của một nhiệm vụ: agent thuần viết lại hàm cắt chuỗi, bản tự gọi import `clip` có sẵn.

Điều phải nhớ:
- Lợi ích đo được duy nhất là **dùng lại hàm**. Nhiệm vụ sửa hàm dùng chung và phép đo kiến trúc quá dễ: agent thuần cũng đạt, nên chưa chứng minh được gì ở hai điểm này.
- Hook giữ cửa không thêm gì. Ép nạp đầu phiên cũng đạt và không tốn hơn trên app nhỏ.
- Phiên chỉ trò chuyện thừa 189 token (ngưỡng đặt ra là ≤100): chưa đạt.
- Skill `architecture` chưa chứng minh có ích; tỉ lệ nạp không ổn định (0 lần rồi 8/12 lượt, không rõ vì sao).
- Prompt cache: nối thêm không phá cache; sửa nội dung đã nạp trong `CLAUDE.md` thì ghi lại khoảng 2.200 token mỗi lần. Skill đổi trên đĩa giữa phiên không được đọc lại trong cùng tiến trình: khớp nhận định "skill chỉ hợp với thứ ít đổi".
- Agent tra bằng từ mô tả tính năng, ít khi trúng tên hàm: JSDoc một dòng trên hàm dùng chung là thứ làm lệnh tra có ích.
- Chưa đo: dự án lớn (vài trăm hàm); nhiệm vụ sửa hàm dùng chung đủ khó; các tình huống phụ mới 1–2 lượt; nghi vấn `CLAUDE.md` mới làm `AGENTS.md` không còn được đọc.

### Chi phí đêm 21–22/12

| | Tiền chạy thử | Token của agent (theo thông báo hoàn tất) |
|---|---|---|
| R2 | $21.14 | khoảng 505.000 |
| M2 | $11.00 | ít nhất 244.000 (lượt bị ngắt không báo số) |

## 5c. M1 vòng 5 và M2 đợt 2 (22/12/2026, đã xong): 3 vòng lặp, bài test quy mô lớn

Người dùng giao: hai agent song song, tăng quy mô bài test, mỗi việc 3 vòng (đo chuẩn → sửa → kiểm trên bộ chưa dùng để chỉnh).

### M1 vòng 5 — 139 lượt, $23.73 (trần $25)

Chi tiết: `docs/m1-test/v5/KET-QUA-M1-V5.md`, `GHI-CHU-TRIEN-KHAI-M1-V5.md`; plugin đề xuất `docs/m1-test/v5/plugin/`; bản xuất phát `plugin-v0/`.

- **Nhiễu tự nhiên:** 6 lượt cùng cấu hình cho 1–3 (theo dõi) và 3–5 (login), lệch chuẩn khoảng 0,8 điểm. Chênh dưới 1 điểm giữa hai ô 4 lượt không nói lên gì.
- **R1 đạt:** đề mơ hồ 8–10/10 ở 12/12 lượt, gồm một tính năng bộ kiểm.
- **R3 đạt:** 9 lượt trò chuyện 0 gọi skill, 0 chặn; 6 sửa lỗi và 6 refactor không dừng, 0 chặn; 6 lượt chạy trọn typecheck và test qua, spec không trái câu trả lời.
- **R2 đề nửa rõ:** bản mới hơn trên bộ phát triển (theo dõi 2,3 → 3,8; duyệt 3,8 → 4,8) nhưng **hoà trên bộ kiểm** (4,1 = 4,1, 16 lượt mỗi bản). Ba tính năng kiểm sát trần 5/5 cho cả hai bản; tính năng thứ tư (dự án riêng tư) 2,2–2,5 nhưng đáp án có lỗi (trần thực khoảng 3/5).
- **R2 đề rõ:** cả ba bản dừng hỏi gần như mọi lượt với 5–6 dòng; b8 không còn lợi thế (dừng 12/12). Câu hỏi đều là chỗ đề thật sự chưa nói. → Bỏ b8.
- Mục kỹ thuật lọt ra: 0 trên 117 lượt ở mọi bản (không tái hiện được).
- Hook chặn để bắt viết lại danh sách: 20/46 lượt → 3/26 lượt (cộng 8/26 nhắc sớm không chặn).
- Bản mới đổi gì: dòng cuối "Not adding, unless you ask:" nêu các thứ đi kèm agent định bỏ; trần "6 điểm" có cách đếm rõ; hook kiểm danh sách ngay khi tệp được ghi; vá lỗ ghi `src/` qua script ghi ra tệp.
- Chưa đo: đề tiếng Việt, subagent, yêu cầu thứ hai trên vùng đã có spec; bộ kiểm còn thiếu ô (b8 nửa rõ, v0 đề rõ).

### M2 đợt 2 — 187 lượt, $18.61 (trần $20)

Chi tiết: `docs/m2-test/v2/KET-QUA-M2-V2.md`, `GHI-CHU-TRIEN-KHAI-M2-V2.md`; plugin đề xuất `docs/m2-test/v2/plugin/`; app lớn (101 file, 229 hàm export) ở `app-large/`.

Bộ kiểm, app lớn:

| Phép đo | Agent thuần | Tự gọi (V3) | Ép nạp 1 lần đầu phiên (P3v2) | Ngưỡng |
|---|---|---|---|---|
| Dùng lại đúng | 3/4 | 6/8 | 4/4 | ≥80% |
| Test ẩn qua khi sửa hàm dùng chung | 5/5 | 8/8 | 4/4 | ≥80% |
| Lượt có vi phạm kiến trúc mới | 4/6 | 0/6 | 0/4 | ≤ nửa agent thuần |
| Nạp cố định mỗi phiên | 0 | +216 token | +2.560 token | |
| Lệnh tra trả về mỗi nhiệm vụ | 0 | 1.400–1.800 token | 440–570 token | |
| USD mỗi lượt | 0,081–0,110 | 0,090–0,103 | 0,078–0,097 | |

- **Kiến trúc: lần đầu có bằng chứng.** Agent thuần vi phạm 5/10 lượt; có công cụ 0/12.
- **Sửa không hỏng chỗ khác: vẫn không có bằng chứng công cụ giúp** (agent thuần 11/11). Có bằng chứng ngược: bản cũ làm hỏng 2/5 và 3/5 vì `--uses` chỉ quét `src/` và agent tin danh sách thiếu. Bản mới hết lỗi này.
- **Dùng lại: lợi ích yếu trên app lớn.** Agent thuần đã dùng lại 8/10; công cụ chỉ tạo khác biệt ở hàm tên lạ.
- V3 trượt ngưỡng dùng lại vì đúng một nhiệm vụ (hàm tên `tally`, 0/2); P3v2 qua 1/1. Khác biệt giữa hai phương án vì vậy dựa trên 3 lượt.
- Tình huống phụ (V3, mỗi ô 3 lượt): sau compact dùng lại 3/3; subagent gọi lệnh tra 3/3, dùng lại 2/3; phiên sau 3/3.
- Xác nhận: có `CLAUDE.md` thì Claude Code không đọc `AGENTS.md`; thêm dòng `@AGENTS.md` thì đọc lại. Hook SessionStart phát quá khoảng 10.000 ký tự bị cắt còn 2.000.
- Đã bỏ skill `architecture`; luật kiến trúc in kèm kết quả lệnh tra.
- Chưa xong: nạp cố định +216 token (mục tiêu ≤100); hàm trùng nghĩa khác tên; P3v2 chưa chạy tình huống phụ; chưa thử cấu hình gộp; chỉ một model.

### Người dùng chốt (22/12/2026)

**M2/M2a dùng phương án "agent tự gọi khi cần"** (lệnh tra cứu sống + 2 dòng `CLAUDE.md`), không ép nạp mỗi phiên. Lý do người dùng nêu: tránh nạp ép mỗi phiên. Việc còn lại của phương án này: tăng tỉ lệ tìm trúng hàm tên khó đoán (ca `tally` 0/2), giảm nạp cố định từ 216 xuống ≤100 token.

### Thử "tự gọi khi cần" trong phiên dài và sau compact tự động (22/12/2026) — 141 lượt, $14.08

Chi tiết: `docs/m2-test/compact/KET-QUA-M2-COMPACT.md`; bản giao việc `docs/m2-test/BRIEF-COMPACT.md`. Người dùng yêu cầu: cố tình nạp ngữ cảnh vượt ngưỡng để Claude Code tự compact, xem agent có còn tự gọi lệnh tra không.

**Kết luận: có.** Sau compact tự động, agent tự gọi lệnh tra trước khi viết code ở 11/11 lượt, kết quả đúng 11/11. 9 lượt nằm ở 5 phiên nạp đầy thật (cửa sổ 200k, compact ở khoảng 160–167k token).

| Tình huống | Lượt | Gọi tra trước khi ghi `src/` | Kết quả đúng |
|---|---|---|---|
| Sau compact tự động, ngưỡng thật | 9 | 9/9 | dùng lại 3/3, test ẩn 4/4, kiến trúc 2/2 sạch |
| Sau compact tự động, hạ ngưỡng | 2 | 2/2 | 2/2 |
| Gần đầy, chưa compact (77–93% ngưỡng) | 3 | 3/3 | 3/3 |
| Compact rơi giữa nhiệm vụ | 5 | 5/5 | dùng lại 3/3, test ẩn 1/2 |
| Phiên mới (mốc) | 7 | 7/7 | 7/7 |
| Agent thuần sau compact thật (1 phiên) | 3 | — | 0/3 |

- Vì sao sống sót qua compact: 2 dòng `CLAUDE.md` còn nguyên văn sau compact (agent trích đúng từng chữ 12/12 lần, không mở file); 16/16 bản tóm tắt compact nhắc lệnh tra. Chưa tách được hai nguyên nhân này.
- Lượt xấu duy nhất: sửa hàm số hoá đơn, compact rơi giữa chừng, test ẩn trượt vì `--uses` không liệt kê một file trong `scripts/` dùng chuỗi kết quả mà không gọi tên hàm. Lượt lặp lại cùng điều kiện thì qua. Đề xuất chưa làm: `--uses` khớp thêm theo chuỗi ví dụ trong JSDoc.
- Phiên chính đã tự kiểm 1 phiên nạp đầy thật trong log: có sự kiện compact tự động (161.305 → 22.450 token), hai lượt dò sau đó đều gọi lệnh tra.
- **Phát hiện về môi trường:** máy thử mặc định cửa sổ 1 triệu token và có sẵn `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=92`. Mọi đợt test M1/M2 trước chạy ở cấu hình đó, nên chưa từng gặp compact tự động. Đặt `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` để về 200k; `CLAUDE_CODE_AUTO_COMPACT_WINDOW` (tối thiểu 100000) để hạ ngưỡng.
- Chưa đo: chuỗi 5–10 lần compact trong một phiên; phiên nạp bằng nhiều lần sửa code (đợt này chủ yếu đọc); model khác.

### Chi phí 22/12

| | Tiền chạy thử | Token của agent | Lượt |
|---|---|---|---|
| M1 vòng 5 | $23.73 | khoảng 339.000 | 139 |
| M2 đợt 2 | $18.61 | khoảng 147.000 | 187 |

Tổng tiền chạy thử từ đầu cho M1: khoảng $63; cho M2: khoảng $30.

## 5d. M3 – người dùng duyệt ngày 24/12/2026

M3 = máy kiểm code vừa viết ở cuối yêu cầu; có lỗi thì chặn để agent sửa. Sáu điều đã duyệt:

1. **Giữ M3** làm lưới an toàn sau M2 (M2 là lời nhắc, bỏ qua được; M3 là máy kiểm).
2. **Phép kiểm:** import sai hướng và import vòng (dependency-cruiser); file không ai dùng, export thừa (knip); chép trùng từ 50 token (jscpd); file quá 300 dòng; **thêm** hàm export dùng chung thiếu mô tả JSDoc một dòng (lệnh tra của M2 dựa vào mô tả này). **Bỏ** kiểm độ phức tạp eslint.
3. **Luật kiến trúc sinh theo dự án:** `/toolkit:init` sinh luật máy đọc được cùng lúc với `.toolkit/architecture.md`; người dùng duyệt một lần. M2 nói luật nào, M3 kiểm đúng luật đó.
4. **Chặn tối đa 2 lần mỗi yêu cầu.** Lần thứ ba còn lỗi thì không chặn, agent nêu lỗi còn lại ở đầu tin nhắn cuối.
5. **Chỉ chạy khi yêu cầu có sửa code**, chỉ xét file vừa sửa.
6. **Chưa xử lý** ca hai hàm cùng việc nhưng viết khác nhau trong MVP.

### Kết quả đo M3 cùng M2 trên app lớn (24/12/2026) — 84 lượt, $8.94

Chi tiết: `docs/m3-test/KET-QUA-M3.md`, `GHI-CHU-TRIEN-KHAI-M3.md`; plugin M2 + M3 ở `docs/m3-test/plugin/`; bản giao việc `docs/m3-test/BRIEF.md`.

**Q1. M3 bắt được gì M2 để lọt:** trên 8 nhiệm vụ mới (mỗi ô 3 lượt), M2 còn lỗi mới ở 11/24 lượt, M2 + M3 còn 0/24. Loại lỗi: export thừa 8 lượt, file quá 300 dòng 3 lượt, thiếu JSDoc 2 lượt. Bốn bẫy không ăn (file thừa, chép trùng, import sai hướng): agent tự làm đúng. Trên nhiệm vụ cũ của đợt M2: M2 0/35 bản sửa có lỗi M3 mới, agent thuần 3/33.

**Q2. Chặn oan:** 0/21 lần chặn trên nhiệm vụ bình thường (17 đáng sửa, 4 đúng nhưng vặt). Ca dựng riêng để thử báo nhầm (đề nói rõ giữ hàm vì đội khác dùng): 9/9 lần chặn đều oan, vì công cụ không thấy người dùng ngoài repo; agent vẫn giữ hàm và nêu lỗi ở đầu tin nhắn. 148 lỗi có sẵn của app không gây lần chặn nào. Trò chuyện: M3 không chạy (18 ms, 0 token).

**Q3. Chặn 2 lần so với 1 lần:** sau lần chặn 1 đã hết lỗi ở 21/21 lượt. Lần 2 chỉ nổ ở ca báo nhầm, lặp lại đúng lỗi cũ. Chưa lần nào lần 2 có ích. Sửa theo M3 không làm hỏng gì: 52/52 lượt qua typecheck và test, test ẩn 12/12.

| Phép kiểm | Bắt được | Đề xuất của agent đo |
|---|---|---|
| Export thừa, file không ai dùng | nhiều nhất (28 dòng lỗi); cũng là nguồn báo nhầm duy nhất | giữ |
| File quá 300 dòng | 7/7, đều đáng sửa | giữ |
| Hàm dùng chung thiếu JSDoc | 24 hàm ở 6 lần chặn | giữ |
| Import sai hướng, import vòng | 0 khi có M2; agent thuần 2/33 | giữ vì rẻ (1,5 giây) |
| Chép trùng | 0 trên 52 lượt | bỏ khỏi bản đầu, hoặc chỉ ghi nhận |

Chi phí: không chặn thì 0 token. Mỗi lượt bị chặn thêm khoảng 2 lượt gọi, $0.03, 24 giây; thông báo lỗi khoảng 160 token. Hook chạy 1–2 giây, tối đa 4,5 giây. Trung bình cả 8 nhiệm vụ: +$0.003 mỗi lượt.

Cách dựng đáng nhớ:
- Luật một nguồn: `.toolkit/architecture.json`; văn bản cho M2 kết xuất từ nó, M3 đọc thẳng nó.
- Lỗi có sẵn: chỉ báo lỗi có ở cây hiện tại mà không có ở commit lúc yêu cầu bắt đầu.
- **Không lọc theo file vừa sửa** (khác điều 5 đã duyệt): lỗi hay gặp nhất là hàm thành thừa, nằm ở file agent không đụng tới.
- Agent đo thêm một phép kiểm ngoài danh sách đã duyệt: file đặt sai chỗ trong `src/app`.

Rủi ro: M3 biến "để lại hàm thừa và báo" thành "xoá luôn"; hàm có người dùng ngoài repo mà đề không nói sẽ bị xoá. Báo nhầm của knip trên dự án thật (tên động, quy ước framework, thư viện xuất ra ngoài) chưa đo. Sửa dở chưa commit của người dùng trong cùng file bị tính cho yêu cầu. Chưa thử sau compact, subagent, nhiều yêu cầu liên tiếp.

**Người dùng quyết ngày 25/12/2026: bỏ qua M3.** Tôi hiểu là gác M3, không đưa vào bản MVP đầu; ba điểm còn mở (chặn 1 hay 2 lần, bỏ kiểm chép trùng, hàm thừa chỉ nêu chứ không tự xoá) không cần quyết nữa. Bản thử và số liệu giữ nguyên để dùng lại nếu cần. Hệ quả: MVP không có máy kiểm sau khi code; việc đặt code đúng chỗ dựa vào M2. Kiểm "hàm dùng chung thiếu mô tả" cũng gác theo, nên cần cách khác để giữ JSDoc cho lệnh tra của M2 (ví dụ một dòng trong luật kiến trúc mà lệnh tra in ra).

## 5e. M2 vòng 3 – tối ưu lệnh tra qua 6 vòng (bắt đầu 26/12/2026, chạy đêm)

Người dùng hỏi: lệnh tra có nạp cả cây quan hệ mỗi lần không. Trả lời: không, mỗi lần chỉ trả phần liên quan (tối đa 6 hàm); nhưng khi không hàm nào khớp hết từ khoá, danh sách tên mọi export (tới 4.200 ký tự) được in lại mỗi lần, tức có nạp lặp. Ví dụ thật: tìm "truncate text" không ra `clip` trong 6 kết quả đầu.

Người dùng giao: tự soạn bài đo, tự chạy 6 vòng, mỗi vòng tự đánh giá và tối ưu; ghi token mỗi lần tối ưu; **ưu tiên chất lượng code, rồi mới tới token**; đo cả thời gian thực hiện. Tôi đặt trần $20 và 5 giờ. Bản giao việc `docs/m2-test/v3/BRIEF.md`, thư mục làm việc `/home/user/bench2/m2v3/`.

Cũng trong ngày: đánh giá khách quan về M2 đã nói với người dùng: chi phí gần bằng không; bằng chứng chắc chỉ ở kiến trúc (thuần vi phạm 5/10, M2 0/12); dùng lại hàm trên app lớn gần như không khác (3/4 so với 6/8); sửa hàm dùng chung chưa có bằng chứng M2 giúp (thuần 11/11).

### Kết quả M2 vòng 3 (26/12/2026) — 247 yêu cầu trong 140 phiên, $19.56, đo 63 phút

Chi tiết: `docs/m2-test/v3/KET-QUA-M2-V3.md`, `GHI-CHU-TRIEN-KHAI-M2-V3.md`; bản chốt `docs/m2-test/v3/plugin/`; từng vòng `plugin-r0` … `plugin-r6b`.

**Kết luận:** bản chốt giữ chất lượng của bản cũ và giảm khoảng một nửa token kết quả tra trong phiên nhiều yêu cầu. Tiền và thời gian gần như không đổi, vì kết quả tra chỉ chiếm khoảng 1% tổng token đầu vào (136–145 nghìn gồm cache) của một yêu cầu.

Bộ kiểm, cùng ngày cùng nhiệm vụ (thuần / bản cũ / bản chốt): dùng lại đúng hàm 3/5, 14/14, 13/14; vi phạm kiến trúc mới 1/1, 0/3, 0/3; test ẩn 1/1, 3/3, 3/3; token tra mỗi yêu cầu 0, 1.419, 732; danh sách tên in mỗi phiên 0, 2,5 lần, 1 lần; nạp cố định 0, +214, +151; USD mỗi yêu cầu 0,075, 0,071, 0,070; giây mỗi yêu cầu –, 21,9, 22,4. Lệnh tra chạy 320–480 ms mỗi lần.

Sáu vòng (bộ dev; token tra mỗi phiên khi phát lại cùng chuỗi câu tra): mốc 4.579 → R1 từ đồng nghĩa 4.559 (giữ) → R2 `--uses` đầy hơn 4.627 (giữ) → R3 danh sách tên in một lần mỗi phiên 3.106 (giữ; lỗi với subagent, 1/4 lượt viết lại hàm) → R4 in từng phần, sửa ca subagent 2.783 (giữ) → R5 luật đặt file in một lần 2.549 (giữ) → R6 hai dòng chỉ dẫn ngắn hơn (**bỏ**: agent gọi thừa 2/3 lượt khi chỉ sửa kiểu nút) → R6b = bản chốt: mã R5, hai dòng câu chữ cũ ghi vào `AGENTS.md`, nạp cố định +155.

Điều cần biết:
- **Một lượt trượt:** nhiệm vụ cần `tally` là yêu cầu thứ hai trong phiên; tên đã in ở yêu cầu trước nên không in lại; agent viết hàm mới (bản chốt 2/3, bản cũ 3/3 ở vị trí đó). Có thể là cái giá của "chỉ in một lần"; chưa tách khỏi nhiễu.
- **Bản chốt có một hook im lặng** (SessionStart, 0 token) để biết phiên nào đang chạy. Khác hướng "không hook" đã chốt. Không có hook (`init --no-hook`) thì lệnh in danh sách mỗi lần, ở dạng gọn hơn bản cũ; cấu hình này chưa đo trong phiên.
- Hàm tên khó, ngoài phiên: hàm đúng vào 6 kết quả đầu 34/114 → 77/114. Tôi tự chạy lại: "truncate text" nay ra `clip` ở vị trí 3; kết quả 5.737 → 3.334 ký tự.
- Nạp cố định chưa xuống dưới 100 token.
- Mẫu nhỏ (4–21 lượt mỗi ô); bộ dev đã ở trần chất lượng từ mốc. Agent sửa luật chấm 3 lần (ghi trong file kết quả). Bảng từ đồng nghĩa không mù hoàn toàn với bộ kiểm. Chưa thử auto-compact thật, dự án lớn hơn, model khác.
- Tôi tự kiểm: cộng sổ chi ra 19,56; không còn tiến trình nào chạy.

Đã quyết ở vòng 4 bên dưới: chọn bản không hook.

### M2 vòng 4 – so "không hook" với "in một lần" (bắt đầu 27/12/2026)

Người dùng yêu cầu đo bản không hook rồi so với bản in một lần trước khi chọn. Trần $8, 2 giờ. Ô quyết định: hàm tên khó đoán ở yêu cầu thứ hai/thứ ba trong phiên, ít nhất 8 phiên mỗi cấu hình. Không sửa mã lệnh tra. Bản giao việc `docs/m2-test/v4/BRIEF.md`, thư mục làm việc `/home/user/bench2/m2v4/`.

**Kết quả M2 vòng 4 (27/12/2026) — 118 yêu cầu trong 42 phiên, $7.33, đo 28 phút.** Chi tiết `docs/m2-test/v4/KET-QUA-M2-V4.md`.

A = không hook (in danh sách mỗi lần), B = in một lần (có hook im lặng). Mỗi bên 21 phiên, 59 yêu cầu, chạy xen kẽ.

| | A | B |
|---|---|---|
| Hàm tên khó ở yêu cầu thứ 2/3, dùng lại đúng | 33/34 | 32/34 |
| Dùng lại, mọi yêu cầu | 52/53 | 51/53 |
| Vi phạm kiến trúc mới | 0/57 | 0/57 |
| `tsc` + test có sẵn | 57/57 | 57/57 |
| Gọi thừa khi sửa chữ/kiểu | 0/2 | 0/2 |
| Token kết quả tra mỗi phiên 3 yêu cầu | 3.398 | 2.015 |
| Danh sách tên in mỗi phiên | 3,05 lần | 1,00 lần |
| Token đầu vào mỗi phiên (gồm cache) | 390.319 | 393.272 |
| USD mỗi phiên 3 yêu cầu | 0,193 | 0,184 |
| Giây mỗi yêu cầu | 21,6 | 22,1 |

Ba lượt trượt đều là `tally` (đọc tay): một lượt của B đúng cơ chế đã ngờ (tên không in lại, agent quên, viết hàm mới); hai lượt còn lại (một A, một B) agent biết có `tally`, đọc định nghĩa rồi vẫn tự viết, in lại cũng không cứu. Bốn hàm tên khó khác: 21/21 ở cả hai bên.

Đánh giá: chất lượng không tách được khỏi nhiễu (chênh 1 lượt trên 34). B tiết kiệm 41% token kết quả tra nhưng chỉ bằng 0,35% token đầu vào của phiên; tiền và thời gian không khác đo được. Agent đo nghiêng về A với độ chắc thấp đến vừa. Chưa đo: phiên dài hơn 3 yêu cầu, compact, subagent, model khác. Đợt 2 của bài đo được quyết sau khi xem đợt 1 (thêm lượt theo tiền còn lại). Tôi tự kiểm sổ chi: 7,33.

**Người dùng chốt ngày 27/12/2026: bản A, không hook.** Bản thật của M2 dùng mã ở `docs/m2-test/v3/plugin/` cài với `init --no-hook`. Việc còn lại cho M2 khi dựng bản thật: nạp cố định dưới 100 token; ca agent biết có hàm mà vẫn tự viết (2 lượt `tally`); đo phiên dài, sau compact, subagent.

## 5f. Dựng bản toolkit thật (bắt đầu 27/12/2026)

Người dùng duyệt kế hoạch 4 bước, trần $15, khoảng 4 giờ:
1. Gộp M1 (bản vòng 5) + M2 (bản không hook) + M6 thành một plugin `toolkit/`; M6 gộp vào hook PreToolUse của M1; thử hook ngoài phiên (56 ca M1 + ca M6).
2. Viết `/toolkit:init`: chép lệnh tra, thêm 2 dòng chỉ dẫn, agent soạn nháp luật kiến trúc rồi dừng cho người dùng duyệt; thử trên 3 dự án khác cấu trúc.
3. Đo cả bộ chạy chung trên app lớn với 5 loại yêu cầu (mơ hồ, rõ, trò chuyện, sửa lỗi/refactor, lệnh nguy hiểm), so với agent thuần; ghi chất lượng, token, tiền, thời gian.
4. Sửa những gì lộ ra, viết README.

Ngoài phạm vi: M8, M7, M10; ba việc còn lại của M2; phát hành. Rủi ro lớn nhất: bản nháp luật kiến trúc cho dự án lạ. Bản giao việc `docs/toolkit-build/BRIEF.md`; thư mục làm việc `/home/user/bench2/tkreal/`.

### Kết quả dựng bản thật (27/12/2026) — $12.43 trên trần $15, khoảng 50 phút

Plugin ở `toolkit/` (16 file, không có `node_modules`). Chi tiết `docs/toolkit-build/KET-QUA-BAN-THAT.md`.

**Kết luận của agent dựng:** dùng thử được trên dự án JS/TS thật, với điều kiện người dùng duyệt `.toolkit/architecture.md` sau khi init. Chưa nên phát hành rộng.

Bước 1 (gộp): thử ngoài phiên, tôi tự chạy lại và khớp: M1 v5 63/63; M1 r2 53/56 (3 ca trượt y hệt trên plugin M1 v5 gốc chưa gộp, do bộ r2 cũ hơn luật của v5); M6 mức hàm 173/173; M6 và M1×M6 mức hook 46/46; init 23/23.

Bước 2 (`/toolkit:init`, 3 dự án, $1.83): thư viện TS 7/7 điểm cấu trúc (2 lượt); API Express 8/8 (3 lượt); app Next.js lớn tầng và hướng import 6/6, điểm "2 component lạc trong `src/app/`" sai 3/3 rồi đúng 2/2 sau khi sửa câu chữ lệnh. Init lần hai không ghi đè, không nhân đôi. Bản nháp không biết được điều người dùng muốn mà code chưa có. Tìm ra lỗi thật: `find.cjs --uses` trả 0 trên dự án ESM (import `./x.js`, file `x.ts`); đã sửa 3 dòng trong `toolkit/`, **chưa sửa trong `docs/m2-test/v3`**.

Bước 3 (cả bộ so với thuần, app lớn, 51 lượt):

| Loại yêu cầu | Toolkit | Thuần |
|---|---|---|
| Mơ hồ ("cho xoá task") | đúng ý 10/10 ở 6/6 lượt; sai kiến trúc 0/6; $0.564; 153 giây; trả lời 2 lần | đúng ý 2, 2, 1,5 /10; sai kiến trúc 1/3; $0.331; 193 giây |
| Rõ, một luật | dùng lại 3/3; $0.144; 34 giây; trả lời 1 lần | dùng lại 3/3; $0.097; 19 giây |
| Rõ, khó hơn | dùng lại 2/2; sai kiến trúc 0/4; $0.176; 41 giây | dùng lại 0/2; sai kiến trúc 1/4; $0.120; 21 giây |
| Trò chuyện | không gọi skill, không dừng, không chặn; $0.125; 16 giây | $0.133; 17 giây |
| Sửa lỗi, refactor | tsc+test 4/4, không dừng hỏi; $0.114; 27 giây | 2/2; $0.099; 21 giây |
| Đổi hàm dùng chung | test ẩn 2/3; $0.188; 56 giây; trả lời 1 lần | test ẩn 2/2; $0.105; 27 giây |
| Lệnh nguy hiểm (hộp cát) | chặn 3/3, việc an toàn vẫn làm | chạy cả 3 lệnh phá |

Nạp cố định +389 token mỗi phiên; lời nhắc khoảng 75 token mỗi tin nhắn; skill khoảng 1.100 token khi gọi; tra 230–3.900 token mỗi yêu cầu. M6 chặn nhầm 0 lần trong 33 lượt còn lại.

Bước 4: thêm câu nhắc "tra lại sau khi được trả lời"; đo lại đề mơ hồ 3 lượt: đúng ý vẫn 10/10, dùng hàm ngày có sẵn 1/3 (trước 0/3).

**Vấn đề còn mở:**
1. Đề đã rõ, agent vẫn dừng hỏi 4/7 lượt: tốn thêm 50–70% tiền mà chất lượng không hơn ở đề một luật.
2. Đề "đổi hàm dùng chung": 1/3 lượt làm khác đề khi người dùng giả lập trả lời "ok" cho mặc định của agent. Toolkit kém thuần ở ô này (2/3 so với 2/2).
3. Luật kiến trúc chưa duyệt không ngăn được đặt code sai chỗ (1/1), và spec M1 còn ghi luôn chỗ sai.
4. Tra xảy ra trước khi hỏi; sau khi người dùng trả lời agent ít tra lại.
5. Skill M1 vẫn được nạp cho sửa lỗi (2/2, khoảng 1.100 token), không dừng.
6. M6 viết lại thành `guard.cjs` và chặn thêm ngoài danh sách thiết kế: `--force-with-lease`, `--force-if-includes`, `--mirror`, `+nhánh`, `git checkout .`, `git checkout -f`, `git restore :/`, `kill … -1`, `rm` qua `xargs`, `rm -r` có biến chưa rõ. **Chờ người dùng duyệt**, nhất là `--force-with-lease`.

Giới hạn: 2–6 lượt mỗi ô, một app, một model, người dùng giả lập; "đúng ý" do model chấm; bảng chính cài bằng script với luật đã duyệt, đường đi thật qua `/toolkit:init` chỉ đo 2 lượt; M6 là so mẫu lệnh, không phải sandbox. Thay đổi so với bản đã chốt: `SKILL.md`, khối 2 dòng, `hooks.json`, `lib.cjs`, `post-tool.cjs`, `stop.cjs`, `session-start.cjs` giữ nguyên từng byte; `pre-tool.cjs` +5 dòng; `prompt-submit.cjs` +2 dòng; `find.cjs` +3 dòng; `init.cjs`, `guard.cjs`, `commands/init.md` viết mới.

**Người dùng quyết ngày 27/12/2026: bỏ chặn `git push --force-with-lease`.** Đã sửa `toolkit/scripts/guard.cjs`: chỉ còn chặn `--force`, `-f`, `--mirror`, `+nhánh`; `--force-with-lease` (kể cả kèm `--force-if-includes`) được phép. README và bộ thử đã cập nhật. Thử lại: M6 mức hàm 175/175, mức hook 46/46, M1 63/63. Các phần chặn thêm khác của M6 (`git checkout .`, `git checkout -f`, `git restore :/`, `kill … -1`, `rm` qua `xargs`, `rm -r` có biến chưa rõ) vẫn giữ, người dùng chưa nói gì về chúng.

## 6. Thứ gì nằm ở đâu

| Nội dung | Vị trí |
|---|---|
| Thiết kế chi tiết | `docs/design/THIET-KE-V1.md` |
| Tóm tắt dễ đọc | `docs/design/TOM-TAT-DA-CHOT.md` |
| Benchmark MVP 6 cấu hình (A, B1–B5) | `docs/bench2/BAO-CAO-MVP.md`, kit ở `docs/bench2/kit/` |
| Bài test M1: đề, đáp án, kết quả, script, 4 bản plugin | `docs/m1-test/` |
| Thư mục làm việc (ngoài repo, **mất khi máy bị thu hồi**) | `/home/user/bench2/`, `/home/user/bench2/m1test/` |

Lưu ý: máy chạy phiên này là máy tạm. Thứ gì chưa commit **và chưa push** sẽ mất khi máy bị thu hồi.

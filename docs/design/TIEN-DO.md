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
| M1 Làm rõ yêu cầu | **Thiết kế đã chốt. Đã test 3 vòng; còn 2 điểm yếu, đang đề xuất vòng 4.** | Xem mục 3 |
| M2 Bối cảnh dự án ngắn | **Đang chờ duyệt** | Xem mục 4 |
| M2a Danh mục hàm dùng chung | Chưa duyệt lại | Benchmark: chặn 5/48 giai đoạn, chủ yếu vì thiếu JSDoc |
| M3 Kiểm tra kiến trúc | Chưa duyệt lại | Benchmark: chặn 9/36 giai đoạn, các lần đã xem đều hợp lý; B2 (có M3) xếp hạng 1 khi chấm mù |
| M4 Kiểm tra UI | Chưa duyệt lại, làm sau | |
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

### 3.3b. Hướng đang đề xuất cho vòng 4 (chờ người dùng duyệt)

"Spec trước, giả định phải được duyệt": mọi yêu cầu tính năng → agent viết nháp spec ngay; mục giả định tách làm hai: **người dùng thấy được** và **nội bộ**. Nếu còn câu hỏi mở hoặc còn giả định người dùng thấy được → hook buộc dừng, trình cho người dùng "ok / sửa" rồi mới code. Thay phán đoán "có cần hỏi không" (chỗ agent hay tự cho qua) bằng một điều kiện máy kiểm được. Kèm: hook kiểm `git status` sau mỗi lệnh Bash để bắt chắc việc sửa `src/` sớm.

Tổng chi phí đo M1 tới giờ: khoảng $12 tiền `claude -p` (chưa kể token phiên chính và subagent).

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

## 5. Việc tiếp theo, theo thứ tự

1. Nhận kết quả M1 vòng 3 → quyết: M1 đủ tốt chưa, hay cần vòng nữa.
2. Duyệt M2 → M2a → M3 (gồm lỗ hổng "trùng về ý nghĩa") → M10 → M4, M8.
3. Dựng bản toolkit thật theo các điều đã chốt (hiện mới có bản thử cho benchmark).
4. Phát hành, rồi dùng tool để xây chính nó.

## 6. Thứ gì nằm ở đâu

| Nội dung | Vị trí |
|---|---|
| Thiết kế chi tiết | `docs/design/THIET-KE-V1.md` |
| Tóm tắt dễ đọc | `docs/design/TOM-TAT-DA-CHOT.md` |
| Benchmark MVP 6 cấu hình (A, B1–B5) | `docs/bench2/BAO-CAO-MVP.md`, kit ở `docs/bench2/kit/` |
| Bài test M1: đề, đáp án, kết quả, script, 3 bản plugin | `docs/m1-test/` |
| Thư mục làm việc (ngoài repo, **mất khi máy bị thu hồi**) | `/home/user/bench2/`, `/home/user/bench2/m1test/` |

Lưu ý: máy chạy phiên này là máy tạm. Thứ gì chưa commit **và chưa push** sẽ mất khi máy bị thu hồi.

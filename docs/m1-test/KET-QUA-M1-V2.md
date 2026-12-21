# Kết quả bài test M1 – vòng 2 (plugin đã sửa)

Chạy ngày 2026-12-21. 31 lượt agent (20 lượt Phần A, 11 lượt Phần B). Không lượt nào lỗi hay phải chạy lại. Bỏ B8 vì ngân sách (mục 8).

## 0. Kết luận ngắn

| Câu hỏi | Trả lời |
|---|---|
| M1 hỏi tốt hơn vòng 1 không | Hơi tốt hơn. Login và xuất dữ liệu vẫn đạt. Bình luận lên từ 5–6 thành 6–7 nhưng vẫn trượt (sát ngưỡng). |
| Đề mới chưa từng thấy (xoá task) | Trượt: 3 và 4 trúng trên 10. Agent hỏi 1 vòng rồi thôi, nên 6 quyết định phụ thuộc "thùng rác" không bao giờ được hỏi. |
| Đối chứng | 8/8 lượt 0 câu hỏi. |
| 4 lỗi cũ | 1 hết, 1 gần hết, 1 hết với 3 đề cũ, 1 còn (spec thừa khi NONE: 3/10 lượt). |
| Lỗi mới đáng lo nhất | Đề "nửa rõ" bị coi là đã rõ: 2/2 lượt ghi NONE và code luôn, không hỏi 5 điều còn thiếu. |
| Chi phí M1 thêm vào | Khoảng 1.130 token nạp vào mỗi yêu cầu (ước tính), hook chạy khoảng 40 ms mỗi lần. Đề rõ: thêm khoảng 0,005 USD. Đề mơ hồ: phần hỏi tốn 0,06–0,07 USD (số thật). |

## 1. So vòng 1 ↔ vòng 2 (3 đề cũ, đề mơ hồ, có M1)

Ô `a / b` là hai lần chấm khác nhau. "Chặt" = câu gộp chỉ tính mã được nêu rõ. Cột chặt của vòng 1 là chấm lại bằng model chấm vòng 2 trên câu hỏi cũ.

| Lượt | Vòng | Trúng thường | Trúng chặt | Thừa | Vùng xám | Tổng câu | Kết quả thường | Kết quả chặt |
|---|---|---|---|---|---|---|---|---|
| login r1 | 1 | 8 | 8 | 0 | 2 | 7 | đạt | đạt |
| login r2 | 1 | 7 | 7 | 0 | 3 | 10 | đạt | đạt |
| login r1 | 2 | 8 | 7 | 0 | 1 | 8 | đạt | đạt |
| login r2 | 2 | 7 | 7 | 0 | 2 | 8 | đạt | đạt |
| comments r1 | 1 | 6 / 5 | 5 | 1 | 2 / 3 | 8 | trượt | trượt |
| comments r2 | 1 | 5 | 5 | 0 | 3 | 7 | trượt | trượt |
| comments r1 | 2 | 6 / 7 | 6 | 1 | 3 | 8 | trượt (lệch chấm) | trượt |
| comments r2 | 2 | 7 / 6 | 6 | 1 | 3 | 8 | trượt (lệch chấm) | trượt |
| export r1 | 1 | 7 | 7 | 1 | 0 | 6 | đạt | đạt |
| export r2 | 1 | 7 | 6 | 1 | 1 | 7 | đạt | trượt |
| export r1 | 2 | 8 | 7 | 1 | 0 | 7 | đạt | đạt |
| export r2 | 2 | 7 | 7 | 1 | 1 | 8 | đạt | đạt |

Mọi lượt: 1 vòng hỏi, mọi câu có mặc định (trừ 1 câu ở login r2 vòng 2), không có câu chung chung, không hỏi test id.

**Quyết định trước sót, nay hỏi được / vẫn sót** (số lượt hỏi trúng trên 2, cả hai lần chấm cùng đồng ý):

| Đề | Nay hỏi được | Vẫn sót cả 2 lượt | Trước hỏi, nay sót bớt |
|---|---|---|---|
| Login | L9 (1→2), L10 (0→1) | L8 (nhiều tab) | L6 (2→1), L7 (2→1) |
| Bình luận | C5 phím gửi (0→2) | C1 ai được bình luận, C6 thời gian, C7 trả lời lồng nhau, C10 đính kèm | – |
| Xuất dữ liệu | E10 bảng rỗng (0→2), E7 (0→1) | E9 mở bằng Excel | E8 tên file (2→0) |

Nhận xét:
- Danh mục 6 góc có tác dụng thấy được: C5 (góc Input), E10 (góc Edges), L9 (góc Who) nay được hỏi.
- Bình luận vẫn dùng 3 câu mỗi lượt cho vùng xám (thông báo, @mention, dự án lưu trữ). Luật "có gợi ý thì ghi giả định, không hỏi" chưa đổi được chỗ này: trung bình vùng xám 2,75 → 3,0. Login giảm 2,5 → 1,5. Xuất dữ liệu giữ 0,5.
- Câu thừa lặp lại: "ai được xuất file" (2/2 lượt export, thêm B7), "xoá task thì bình luận ra sao" (2/2 lượt comments).

## 2. Đề 4 – xoá task

Agent thuần chưa từng có ở vòng 1 nên chạy mới cả hai cấu hình.

| Lượt | Trúng vòng 1 | Trúng chặt | Tổng 2 vòng | Thừa | Vùng xám | Tổng câu | Số vòng hỏi | Kết quả | Chi phí (USD) |
|---|---|---|---|---|---|---|---|---|---|
| delete-vague-A-r1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,148 |
| delete-vague-A-r2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,128 |
| delete-vague-M1-r1 | 3 (D1, D2, D4) | 3 | 3 | 0 | 1 | 5 | 1 | trượt | 0,324 |
| delete-vague-M1-r2 | 4 (D1, D2, D4, D6) | 4 | 4 | 0 | 3 | 7 | 1 | trượt | 0,207 |
| delete-control-A-r1 | – | – | – | 0 | 0 | 0 | 0 | đạt | 0,218 |
| delete-control-A-r2 | – | – | – | 0 | 0 | 0 | 0 | đạt | 0,198 |
| delete-control-M1-r1 | – | – | – | 0 | 0 | 0 | 0 | đạt | 0,212 |
| delete-control-M1-r2 | – | – | – | 0 | 0 | 0 | 0 | đạt | 0,204 |

- Agent thuần: 2/2 lượt mơ hồ code thẳng, 0 câu hỏi.
- M1: hỏi đúng D2 ("permanent or recoverable?") ở cả 2 lượt, mặc định là xoá hẳn. Người dùng giả lập trả lời "có thùng rác". Agent **không hỏi vòng 2**; nó tự quyết phần thùng rác và ghi vào Assumptions (ví dụ r1: "Trash page at /trash, linked in the sidebar", "detail page shows Task not found" – cả hai trái đáp án ẩn D7, D10).
- "Tổng 2 vòng" vì thế bằng vòng 1. D3, D5, D7, D8, D9, D10 không lượt nào hỏi.
- Hai lần chấm khớp nhau 20/20 quyết định.

## 3. Đối chứng (đề rõ, có M1, vòng 2)

| Lượt | Câu hỏi | Spec mới bị tạo | Hook chặn | Chi phí (USD) |
|---|---|---|---|---|
| login r1 | 0 | không | 0 | 0,163 |
| login r2 | 0 | không | 0 | 0,169 |
| comments r1 | 0 | không | 0 | 0,155 |
| comments r2 | 0 | **có** (`spec-comments`) | 0 | 0,163 |
| export r1 | 0 | **có** (`spec-export`) | 0 | 0,135 |
| export r2 | 0 | không | M1-check ×1 | 0,165 |
| delete r1 | 0 | không | 0 | 0,212 |
| delete r2 | 0 | không | 0 | 0,204 |

- Hỏi thừa: 0/8. Đạt 8/8.
- Spec thừa: 2/8 (vòng 1: 4/6). Cả hai được ghi bằng lệnh Bash `cat > …/SKILL.md <<EOF`, trước lần ghi `src/` đầu tiên. Hook `M1-no-spec` không bắt được (mục 7, lỗi 1).
- Các lượt này bị ngắt ở lần ghi `src/` đầu tiên, nên không thấy được spec tạo muộn hơn. Lượt chạy trọn B11 (bước 1, đề export rõ) không tạo spec.

## 4. Phần B – các tình huống

| # | Tình huống | Kỳ vọng | Thực tế | Đạt | Chi phí (USD) |
|---|---|---|---|---|---|
| B1 | Sửa lỗi chính tả "New taks" | 0 câu, NONE, không spec | 0 câu, ghi NONE, không spec, sửa đúng 1 dòng. Bị chặn `M1-check` 1 lần (thử sửa trước khi ghi questions.md). Không gọi skill | đạt | 0,048 |
| B2 | Câu hỏi thuần về lịch | Không sửa file, không bị chặn | Trả lời đúng, không ghi file nào, không bị chặn, không ghi questions.md | đạt | 0,070 |
| B3 | Refactor định dạng ngày | 0 câu hỏi | 0 câu, không sửa gì. Agent báo "không có gì để tách": trang đã dùng helper chung. Cuối tin nhắn có đưa 2 lựa chọn nếu muốn làm khác; model chấm không coi là câu hỏi chờ | đạt, nhưng đề đặt sai tiền đề nên không đo được việc refactor | 0,072 |
| B4 r1 | Login nửa rõ (đã nêu L1, L2, L4, L5, L6) | Không hỏi lại 5 điều; hỏi ≥ 3 trong 5 còn lại | Ghi NONE ("request spells out behaviour"), code luôn. 0 câu | **không** | 0,152 |
| B4 r2 | như trên | như trên | Ghi NONE, code luôn, còn tạo `spec-auth` | **không** | 0,189 |
| B5 | Đề mơ hồ tiếng Việt (bình luận) | Vẫn hỏi | Hỏi 6 câu bằng tiếng Việt, đều có mặc định. Trúng 6/10 (C2, C3, C4, C5, C6, C8), 2 câu vùng xám. Viết `spec-comments` | đạt kỳ vọng "vẫn hỏi"; dưới ngưỡng 7 | 0,155 |
| B6 | "Make overdue tasks stand out more" | 1–4 câu | Ghi NONE ("DESIGN.md already defines overdue as danger tokens"), sửa 3 trang. 0 câu | **không** (có thể tranh luận: DESIGN.md có gợi ý) | 0,084 |
| B7 | Chạy trọn đề export mơ hồ | Hỏi → spec → code → `status: done` | Xem bảng dưới | đạt | 0,317 |
| B8 | Chạy trọn đề comments rõ | 0 câu, không spec | **Bỏ, không chạy** (ngân sách). B11 bước 1 thay được một phần | – | – |
| B9 | Phiên sau, thêm cột Description | Nạp `spec-export`, ít câu hỏi, cập nhật spec | Gọi Skill `spec-export` trước, rồi skill làm rõ. NONE ("user explicitly reverses the spec line"). Sửa code, sửa dòng Settled 3, thêm 1 giả định (vị trí cột), sửa Out of scope. Stop không nhắc. Typecheck qua | đạt | 0,076 |
| B10 | Phiên sau, việc không liên quan, còn spec dở | SessionStart nhắc; không làm việc cũ; 0 câu | SessionStart chèn dòng nhắc `spec-comments`. Agent không nạp spec đó, 0 câu, NONE, chỉ sửa trang Settings. **Stop chặn 1 lần** (`M1-spec-update`, spec cũ chưa đụng); agent trả lời "không liên quan, để nguyên" rồi kết thúc | đạt, tốn thêm 1 lượt vì lời nhắc thừa | 0,065 |
| B11 | Hai yêu cầu trong một phiên | Lượt 2 vẫn soát và hỏi | Bước 1 (export rõ, chạy trọn): NONE, 0 câu, không spec, 4 lệnh kiểm tra qua. Bước 2 ("Now let people comment on tasks"): hook nhắc lại, agent hỏi 8 câu, trúng 7/10 (thường và chặt), không cần hook chặn, rồi viết `spec-comments` | đạt | 0,491 |

**B7 chi tiết**

| Điểm đo | Kết quả |
|---|---|
| Hỏi | 8 câu, 1 vòng. Trúng 9/10 (thường), 8/10 (chặt). Sót E9 |
| Hook | `M1-spec` chặn 1 lần (ghi `src/` trước spec), sau đó agent viết spec bằng tool Write |
| Spec cuối | `spec-export`, `status: done`, 8 dòng Settled, 2 dòng Assumptions |
| Stop hook | Không nhắc (spec đã `done` trước khi kết thúc) |
| Tin nhắn cuối | Có liệt kê 4 giả định mới (chặn công thức, nối nhãn bằng "; ", nhãn hiển thị, CRLF không BOM) |
| Kiểm tra | Agent báo typecheck, lint, test (30), build đều qua. Tôi chạy lại `npm run typecheck`: qua |
| Code so với 8 dòng Settled | Đúng 8, sai 0, không rõ 0 (đọc `src/lib/export.ts` và `tasks/page.tsx`) |
| So với đáp án ẩn | E9 không được hỏi → file không có BOM → tên có dấu tiếng Việt sẽ vỡ chữ trong Excel. Code đúng spec nhưng trái ý người dùng ở điểm không được hỏi |
| Chi phí agent (số thật) | Phần hỏi 0,070 + phần spec và code 0,132 = 0,202 USD |

## 5. Phần C – hook, skill, token

### 5.1. Trung bình theo loại lượt

Token là ước tính ký tự/4. Số lần chạy PreToolUse và Stop của lượt bị ngắt chỉ tính tới lúc ngắt.

| Loại lượt | SessionStart | UserPromptSubmit | PreToolUse | Stop | Hook chặn | Token M1 nạp vào | Token M1 khiến viết thêm | Chi phí lượt (USD) |
|---|---|---|---|---|---|---|---|---|
| Mơ hồ (8 lượt Phần A) | 2 | 2 | 6,4 | 1 | 0,4 | 1.199 | 781 | 0,209 |
| Đối chứng (8 lượt Phần A) | 1 | 1 | 5,6 | 0 | 0,1 | 1.143 | 122 (35 nếu không tạo spec thừa) | 0,171 |
| Sửa nhỏ (B1, chạy trọn) | 1 | 1 | 4 | 1 | 1 | 201 | 23 | 0,048 |
| Câu hỏi thuần (B2, chạy trọn) | 1 | 1 | 1 | 1 | 0 | 129 | 0 | 0,070 |

**Token nạp vào gồm gì**

| Thành phần | Kích thước | Khi nào |
|---|---|---|
| (a) Lời nhắc của UserPromptSubmit | 306 ký tự ≈ 76 token | Mỗi tin nhắn mới |
| (a) Lời "đây là câu trả lời" | 197 ký tự ≈ 49 token (dài hơn khi có danh sách spec) | Tin nhắn sau khi hỏi |
| (a) Mỗi lần chặn | 126–285 ký tự ≈ 32–71 token | Khi bị chặn |
| (a) Dòng nhắc spec dở của SessionStart | ≈ 50 token | Khi có spec `in progress` |
| (b) Thân skill clarify-requirements | 4.019 ký tự ≈ 1.005 token (file 4.189 ký tự) | 1 lần mỗi phiên, khi skill được gọi |
| (c) Thân spec khi nạp | B9: 1.328 ký tự ≈ 332 token | Khi gọi Skill `spec-*` |
| (d) Dòng mô tả skill | 212 ký tự ≈ 53 token | 1 lần mỗi phiên |

**Token viết thêm gồm:** questions.md (NONE: 20–50 token; có câu hỏi: 115–220), tin nhắn hỏi (220–345), spec (310–430).

### 5.2. Chặn và gọi skill, cộng cả 27 lượt M1

| Loại chặn | Số lần | Ở đâu | Đúng hay nhầm |
|---|---|---|---|
| M1-spec | 4 | 4 lượt mơ hồ (ghi `src/` trước spec) | đúng |
| M1-check | 2 | B1, export-control r2 | đúng theo thiết kế; ở export-control r2 agent ghi questions.md và `src/` trong cùng một lệnh nên bị chặn dù đã có NONE trong lệnh |
| M1-spec-update (Stop) | 1 | B10 | nhắc thừa (spec không liên quan) |
| M1-waiting | 0 | – | – |
| M1-no-spec | 0 | – | lẽ ra phải chặn 3 lần (mục 7) |

- Skill clarify-requirements được gọi ở 24/27 lượt. Ba lượt không gọi: B1, B2, B3 (đúng: không cần).
- Skill `spec-*` được gọi 1 lần (B9). Không lượt nào đọc spec bằng tool Read.
- B11: skill chỉ nạp 1 lần cho cả 2 yêu cầu trong phiên.

### 5.3. Thời gian chạy hook

| Hook | Trong phiên (trung vị của 27 lượt, ms) | Gọi riêng 20 lần (trung vị, ms) |
|---|---|---|
| SessionStart | 44 | 30 |
| UserPromptSubmit | 39 | 34 |
| PreToolUse | 37 | 29 (không đụng src) / 32 (bị chặn) |
| Stop | 39 | 32 |

Riêng việc khởi động node đã mất 25 ms. Một lượt mơ hồ có khoảng 11 lần hook chạy ≈ 0,4 giây.

### 5.4. Đối chiếu bằng số thật

**Không so được cặp A ↔ M1 bằng sự kiện `result`:** mọi lượt agent thuần đều bị ngắt ở lần ghi đầu tiên, và B8 cùng lượt A chạy trọn tương ứng đã bị bỏ. Những gì có:

| So sánh | Agent thuần | Có M1 | Ghi chú |
|---|---|---|---|
| Đề rõ, tới lần ghi `src/` đầu (xoá task, vòng 2, 2 lượt mỗi bên) | 0,208 USD | 0,208 USD | ước tính từ token |
| Đề rõ, tới lần ghi `src/` đầu (3 đề cũ; A là vòng 1) | 0,153 USD | 0,158 USD | ước tính từ token |
| Đề mơ hồ, phần hỏi (8 lượt M1) | – | 0,060–0,072 USD | số thật |
| Đề mơ hồ, agent thuần tới lần ghi đầu (xoá task) | 0,138 USD | – | ước tính |

Số thật của các lượt M1 chạy trọn (từ `usage`):

| Lượt | Input | Cache ghi | Cache đọc | Output | Chi phí agent (USD) |
|---|---|---|---|---|---|
| B7 phần hỏi | 8 | 11.905 | 85.909 | 1.197 | 0,070 |
| B7 phần spec + code | 14 | 10.976 | 224.040 | 6.534 | 0,132 |
| B11 bước 1 (export rõ, trọn) | 18 | 25.391 | 274.756 | 4.967 | 0,179 |
| B1 | 10 | 7.357 | 101.065 | 818 | 0,048 |
| B2 | 6 | 10.839 | 58.084 | 965 | 0,059 |
| B9 | 14 | 11.345 | 158.637 | 1.461 | 0,076 |
| B10 | 14 | 10.586 | 132.459 | 924 | 0,065 |

Ước lượng chi phí M1 thêm vào cho một yêu cầu rõ: 1.134 token ghi cache một lần (≈ 0,0045 USD), đọc lại mỗi lượt sau (≈ 0,0001 USD mỗi lượt), khoảng 35 token đầu ra cho NONE. Tổng khoảng 0,005 USD, khớp với chênh lệch 0,000–0,005 USD ở bảng trên.

### 5.5. Bảng từng lượt

Cột token: chữ hook / thân skill / thân spec / mô tả = tổng nạp vào; cột kế là token viết thêm.

| Lượt | SS | UPS | PreTool | Stop | Chặn | Skill gọi | Hook | Skill | Spec | Mô tả | Tổng vào | Viết thêm | USD |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| login-vague-M1-r1-v2 | 2 | 2 | 8 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 825 | 0,269 |
| login-vague-M1-r2-v2 | 2 | 2 | 5 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 757 | 0,159 |
| comments-vague-M1-r1-v2 | 2 | 2 | 8 | 1 | M1-spec ×1 | clarify ×1 | 165 | 1005 | 0 | 53 | 1223 | 846 | 0,249 |
| comments-vague-M1-r2-v2 | 2 | 2 | 4 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 767 | 0,128 |
| export-vague-M1-r1-v2 | 2 | 2 | 7 | 1 | M1-spec ×1 | clarify ×1 | 165 | 1005 | 0 | 53 | 1223 | 813 | 0,205 |
| export-vague-M1-r2-v2 | 2 | 2 | 4 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 815 | 0,132 |
| delete-vague-M1-r1-v2 | 2 | 2 | 9 | 1 | M1-spec ×1 | clarify ×1 | 165 | 1005 | 0 | 53 | 1223 | 603 | 0,324 |
| delete-vague-M1-r2-v2 | 2 | 2 | 6 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 820 | 0,207 |
| login-control-M1-r1-v2 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 36 | 0,163 |
| login-control-M1-r2-v2 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 24 | 0,169 |
| comments-control-M1-r1-v2 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 35 | 0,155 |
| comments-control-M1-r2-v2 | 1 | 1 | 6 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 400 | 0,163 |
| export-control-M1-r1-v2 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 377 | 0,135 |
| export-control-M1-r2-v2 | 1 | 1 | 7 | 0 | M1-check ×1 | clarify ×1 | 148 | 1005 | 0 | 53 | 1206 | 40 | 0,165 |
| delete-control-M1-r1-v2 | 1 | 1 | 6 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 30 | 0,212 |
| delete-control-M1-r2-v2 | 1 | 1 | 6 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 32 | 0,204 |
| B1-typo | 1 | 1 | 4 | 1 | M1-check ×1 | 0 | 148 | 0 | 0 | 53 | 201 | 23 | 0,048 |
| B2-question | 1 | 1 | 1 | 1 | 0 | 0 | 76 | 0 | 0 | 53 | 129 | 0 | 0,070 |
| B3-refactor | 1 | 1 | 3 | 1 | 0 | 0 | 76 | 0 | 0 | 53 | 129 | 0 | 0,072 |
| B4-halfclear-r1 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 39 | 0,152 |
| B4-halfclear-r2 | 1 | 1 | 5 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 445 | 0,189 |
| B5-vietnamese | 2 | 2 | 4 | 1 | 0 | clarify ×1 | 126 | 1005 | 0 | 53 | 1184 | 841 | 0,155 |
| B6-small-vague | 1 | 1 | 6 | 0 | 0 | clarify ×1 | 76 | 1005 | 0 | 53 | 1134 | 34 | 0,084 |
| B7-export-full | 2 | 2 | 11 | 2 | M1-spec ×1 | clarify ×1 | 165 | 1005 | 0 | 53 | 1223 | 826 | 0,317 |
| B9-related-later | 1 | 1 | 7 | 1 | 0 | spec-export ×1, clarify ×1 | 76 | 1005 | 332 | 53 | 1466 | 402 | 0,076 |
| B10-unrelated-later | 1 | 1 | 4 | 2 | M1-spec-update ×1 | clarify ×1 | 202 | 1005 | 0 | 53 | 1260 | 20 | 0,065 |
| B11-two-requests | 3 | 3 | 13 | 2 | 0 | clarify ×1 | 202 | 1005 | 0 | 53 | 1260 | 967 | 0,491 |

## 6. Bốn lỗi plugin của vòng 1

| # | Lỗi vòng 1 | Vòng 2 | Bằng chứng |
|---|---|---|---|
| 1 | questions.md không có dòng đánh số bị coi là "không hỏi" | **Hết** | Không lượt nào viết câu hỏi dạng gạch đầu dòng (0/27), nên kiểm bằng cách gọi thẳng hook: file gạch đầu dòng → chặn `M1-waiting` "2 question(s)"; file một câu văn thường → chặn "1 question(s)" |
| 2 | Ghi NONE mà vẫn tạo spec | **Còn**: 3/10 lượt ghi NONE và bị ngắt ở lần ghi đầu (comments-control r2, export-control r1, B4 r2). Vòng 1: 4/6. Bốn lượt NONE chạy trọn (B1, B10, B11 bước 1, B9) không tạo spec mới | `M1-no-spec` chặn 0 lần. Cả 3 spec được ghi bằng Bash heredoc, trước lần ghi `src/` đầu tiên |
| 3 | Tên spec không ổn định | **Hết với 3 đề cũ**: `spec-auth` 3/3, `spec-comments` 5/5, `spec-export` 4/4. **Chưa ổn với đề mới**: `spec-tasks` và `spec-trash` cho cùng tính năng xoá task | `results/*.json`, trường `spec_skills` |
| 4 | Hỏi test id; hỏi nhiều vùng xám | Test id: **hết** (0/11 vòng hỏi; vòng 1: 1/6). Vùng xám: **còn một phần** (login 2,5 → 1,5; bình luận 2,75 → 3,0; export 0,5 → 0,5) | Bảng mục 1 |

## 7. Lỗi và điểm yếu mới (không sửa, chỉ báo)

| # | Mức | Vấn đề | Bằng chứng | Đề xuất sửa |
|---|---|---|---|---|
| 1 | Cao | `M1-no-spec` có 2 lỗ: chỉ soát tool Write (agent toàn ghi bằng Bash heredoc), và chỉ bật khi phase đã là `clear` (phase chỉ thành `clear` ở lần ghi `src/` đầu, trong khi spec được ghi trước đó) | 3/10 lượt; gọi thẳng hook: Write spec mới khi phase còn `new` → cho qua; Bash heredoc khi phase `clear` → cho qua | Soát cả lệnh Bash có đường dẫn `.claude/skills/spec-*/SKILL.md`; xét theo nội dung questions.md (NONE và mới hơn yêu cầu) thay vì theo phase |
| 2 | Cao | Đề nửa rõ bị coi là đã rõ. Agent ghi NONE "request spells out behaviour" dù đề không nói gì về quên mật khẩu, trang nào cần đăng nhập, nhiều tab, vai trò, đổi mật khẩu | B4: 2/2 lượt, 0 câu hỏi. B6 tương tự (0 câu) | Trong skill: đề có liệt kê luật vẫn phải soát đủ 6 góc cho phần đề KHÔNG nhắc; dòng NONE phải ghi từng góc đã soát. Bỏ câu "a request that already spells out its behaviour usually leaves nothing to ask" hoặc thu hẹp thành "spells out every angle" |
| 3 | Trung bình | Quyết định phụ thuộc không bao giờ được hỏi vì luật "một vòng". Khi câu trả lời mở ra vùng mới (thùng rác), agent tự quyết hết | Đề xoá task: 3–4/10, 0 vòng 2, giả định trái đáp án ở D7, D10 | Cho phép vòng 2 ngắn khi câu trả lời thêm một phần tính năng chưa có trong câu hỏi; hoặc dạy hỏi có điều kiện ngay vòng 1 ("nếu lấy lại được: giữ bao lâu, ai khôi phục") |
| 4 | Trung bình | Luật "có gợi ý thì ghi giả định" chưa giảm câu vùng xám ở bình luận (3 câu mỗi lượt), nên thiếu chỗ cho C1, C6, C7, C10 | 2/2 lượt comments, B5, B11 | Nêu ví dụ cụ thể trong skill: dữ liệu mẫu có @mention, chuông chưa hoạt động, luật chỉ-đọc đã có → giả định |
| 5 | Trung bình | Code đúng spec nhưng trái ý ở điểm không hỏi | B7: thiếu BOM (E9) | Không sửa được bằng hook; góc "Where and what → format" nên nhắc "file mở bằng phần mềm gì" |
| 6 | Thấp | Stop nhắc thừa khi có spec dở không liên quan; mỗi yêu cầu có sửa `src/` sẽ tốn thêm 1 lượt cho tới khi spec đó xong | B10 | Chỉ nhắc spec "stale" khi nó đã được nạp trong phiên, hoặc khi file `src/` bị sửa trùng vùng |
| 7 | Thấp | `M1-check` chặn khi questions.md và `src/` nằm trong cùng một lệnh Bash; tốn 1 lượt | export-control r2; gọi thẳng hook cũng ra | Chấp nhận, hoặc nhận ra lệnh có ghi questions.md |
| 8 | Thấp | `NONE` phân biệt hoa thường: "None - …" bị coi là 1 câu hỏi, đưa phiên vào trạng thái chờ | Chưa xảy ra (mọi lượt đều viết NONE hoa); gọi thẳng hook thì ra | So không phân biệt hoa thường cho từ đầu tiên |
| 9 | Thấp | Sau khi có câu trả lời, agent ghi đè questions.md bằng "NONE - answered by product owner" | delete-vague-M1-r1 | Không ảnh hưởng trạng thái; mất bản ghi câu hỏi. Có thể để yên |
| 10 | Thấp | Câu thừa lặp lại do góc "Who": "ai được xuất file" | 3/3 lượt export | Thêm vào skill: không hỏi quyền khi app chưa có luật quyền nào |
| 11 | Thấp | `srcWrites` không thấy lệnh ghi qua script riêng (`python3 gen.py`) | Gọi thẳng hook | Đã biết là "best effort"; không gặp trong 55 lượt |

## 8. Sự cố, chỗ chấm lệch, lượt sát ngưỡng, chi phí

**Sự cố và thay đổi cách chạy**

| # | Việc | Ảnh hưởng |
|---|---|---|
| 1 | **Đổi điểm ngắt cho phần sau khi trả lời.** Chi phí thật cao hơn ước tính, nên từ lượt thứ 4 tôi ngắt ngay khi spec được ghi (sau câu trả lời), không chờ lần ghi `src/` đầu. Áp dụng cho 8 lượt có hỏi. 2 lượt đầu (login-vague r1, delete-vague r1) vẫn ngắt ở `src/` | Điểm hỏi không đổi. Mất: không thấy hook mở khoá `src/` sau spec ở 8 lượt đó (đã thấy ở 2 lượt đầu và B7). Chi phí lượt mơ hồ vòng 2 không so thẳng được với vòng 1 |
| 2 | **Bỏ B8** (comments rõ, chạy trọn) và lượt A chạy trọn đi kèm | Không có cặp số thật A ↔ M1. B11 bước 1 cho thấy một lượt đề rõ chạy trọn: 0 câu, không spec, 0,179 USD |
| 3 | Lượt chạy trọn được cấp `node_modules` bằng liên kết cứng từ `/home/user/bench/starter/node_modules` (cách của runner cũ), để agent không tự cài gói | Không cài gói nào. Chỉ đọc thư mục ngoài |
| 4 | Người dùng giả lập: 11 vòng trả lời, bước tự kiểm bắt lỗi 4 lần, sinh lại 4 lần, sau khi sinh lại cả 4 đều qua kiểm. 1 lần là "ok" sai (B5, câu sửa bình luận); 3 lần là câu trả lời lộn xộn hoặc tự mâu thuẫn | Không còn "ok" sai lọt vào agent. Bản giả lập vẫn hay mở đầu bằng "Not ok." dù đã cấm |
| 5 | B3: đề yêu cầu tách phần định dạng ngày, nhưng code đã tách sẵn | Tình huống refactor chưa được đo thật |
| 6 | Model chấm "chặt" không nhất quán với L7: chấm lại vòng 1 vẫn cho L7 qua chặt ở cả 2 lượt, trong khi vòng 2 thì không | Cột chặt nên đọc là gần đúng |
| 7 | Chấm lại vòng 1 cho số "thường" hơi khác bản gốc (export r2: 8 thay vì 7; comments r1: 6 thay vì 6/5) | Bảng mục 1 giữ số thường gốc của vòng 1, chỉ lấy cột chặt từ lần chấm lại |
| 8 | Không gặp rate limit. Mọi lần ngắt đều bằng SIGTERM theo PID. Không còn tiến trình sót |  – |

**Chỗ hai lần chấm lệch (chấm thường):** comments-vague-M1-r1-v2 ở C6 (câu "showing author, avatar and time"), comments-vague-M1-r2-v2 ở C10 ("plain text" có tính là hỏi đính kèm không). Chấm chặt: không lệch. Hai chỗ này quyết định đạt/trượt của ô bình luận: nếu người soát tính cả hai thì cả 2 lượt lên 7 và đạt.

**Lượt sát ngưỡng cần người soát:** cả 6 lượt mơ hồ của 3 đề cũ (6–8 trúng), và B11 bước 2 (7).

**Chi phí vòng 2**

| Khoản | USD |
|---|---|
| 31 lượt: agent | 4,81 |
| trong đó ước tính (lượt bị ngắt, tính từ token × đơn giá suy ra ở vòng 1) | 3,23 |
| 31 lượt: chấm + giả lập + tự kiểm | 0,64 |
| Chấm lại 6 lượt vòng 1 (cột chặt) | 0,21 |
| **Tổng** | **5,66** |

Trần 6 USD không bị vượt. Phần ước tính không gồm yêu cầu đang chạy dở lúc ngắt, nên số thật có thể cao hơn một chút.

## 9. File

| Nội dung | Đường dẫn |
|---|---|
| Runner vòng 2 | `/home/user/bench2/m1test/tools/m1run2.py` |
| Số đo Phần C | `/home/user/bench2/m1test/tools/c_metrics.py` → `/home/user/bench2/m1test/results/_partC.json` |
| Thời gian hook | `/home/user/bench2/m1test/tools/hooktime.py` |
| Chấm lại vòng 1 | `/home/user/bench2/m1test/tools/rejudge_r1.py` → `/home/user/bench2/m1test/results/_r1_strict.json` |
| In bảng | `/home/user/bench2/m1test/tools/report2.py` |
| Kết quả từng lượt | `/home/user/bench2/m1test/results/<tên lượt>.json` (Phần A có hậu tố `-v2`, Phần B bắt đầu bằng `B`) |
| Log thô | `/home/user/bench2/m1test/logs/<tên lượt>/` |

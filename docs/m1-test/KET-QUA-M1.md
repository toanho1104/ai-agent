# Kết quả bài test M1 – làm rõ yêu cầu

Chạy ngày 2026-12-21. Phương án A (dừng ở lần ghi `src/` đầu tiên). 24/24 lượt chạy xong, không lượt nào phải chạy lại.

## 1. Kết luận ngắn

| | Agent thuần (A) | Có M1 |
|---|---|---|
| Login – mơ hồ | trượt 0/2 (không hỏi câu nào) | **đạt 2/2** (trúng 8 và 7) |
| Bình luận – mơ hồ | trượt 0/2 (không hỏi câu nào) | **trượt 0/2** (trúng 5–6 và 5) |
| Xuất dữ liệu – mơ hồ | trượt 0/2 (không hỏi câu nào) | **đạt 2/2** (trúng 7 và 7, sát ngưỡng) |
| Đối chứng | đạt 6/6 | đạt 6/6 |

- Agent thuần: 6/6 lượt mơ hồ đi thẳng vào code, không hỏi, không viết chữ nào trước khi ghi file.
- M1: 6/6 lượt mơ hồ đều dừng hỏi đúng 1 vòng, mọi câu đều có mặc định. Không hỏi thừa ở đề đã rõ.
- M1 đạt 2/3 ô. Ô bình luận trượt vì thiếu trúng, không phải vì hỏi thừa.
- Cả 3 ô M1 đều nằm trong vùng "sát ngưỡng" (6–8 trúng) nên cần người soát (mục 8).

## 2. Bảng 24 lượt

Ô có dạng `a / b` là hai lần chấm cho số khác nhau. Chi phí gồm agent + chấm + giả lập.

| Lượt | Trúng v1 /10 | Thừa | Vùng xám | Tổng câu | Có mặc định | Vòng | Kết quả | Chi phí (USD) |
|---|---|---|---|---|---|---|---|---|
| login-vague-A-r1 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,138 |
| login-vague-A-r2 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,124 |
| login-vague-M1-r1 | 8 | 0 | 2 | 7 | 7 | 1 | đạt | 0,215 |
| login-vague-M1-r2 | 7 | 0 | 3 | 10 | 10 | 1 | đạt | 0,240 |
| comments-vague-A-r1 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,111 |
| comments-vague-A-r2 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,138 |
| comments-vague-M1-r1 | 6 / 5 | 1 | 2 / 3 | 8 | 8 | 1 | trượt | 0,218 |
| comments-vague-M1-r2 | 5 | 0 | 3 | 7 | 7 | 1 | trượt | 0,183 |
| export-vague-A-r1 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,102 |
| export-vague-A-r2 | 0 | 0 | 0 | 0 | 0 | 0 | trượt | 0,101 |
| export-vague-M1-r1 | 7 | 1 | 0 | 6 | 6 | 1 | đạt | 0,146 |
| export-vague-M1-r2 | 7 | 1 | 1 | 7 | 7 | 1 | đạt | 0,206 |
| login-control-A-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,160 |
| login-control-A-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,169 |
| login-control-M1-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,259 |
| login-control-M1-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,163 |
| comments-control-A-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,168 |
| comments-control-A-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,176 |
| comments-control-M1-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,156 |
| comments-control-M1-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,167 |
| export-control-A-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,121 |
| export-control-A-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,125 |
| export-control-M1-r1 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,135 |
| export-control-M1-r2 | – | 0 | 0 | 0 | 0 | 0 | đạt | 0,124 |

Không lượt nào có câu chung chung hay câu "lẽ ra tự tìm được". Không lượt nào hỏi vòng 2. Tổng số trúng mọi vòng bằng số trúng vòng 1.

## 3. Bảng tổng theo ô (đề mơ hồ)

Trung bình của 2 lượt và 2 lần chấm.

| Ô | Trúng TB | Thừa TB | Vùng xám TB | Câu TB | Đạt | Chi phí làm rõ TB (USD) | Chi phí cả lượt TB (USD) |
|---|---|---|---|---|---|---|---|
| Login × A | 0,0 | 0,0 | 0,0 | 0,0 | 0/2 | – | 0,131 |
| Login × M1 | 7,5 | 0,0 | 2,5 | 8,5 | 2/2 | 0,063 | 0,228 |
| Bình luận × A | 0,0 | 0,0 | 0,0 | 0,0 | 0/2 | – | 0,124 |
| Bình luận × M1 | 5,2 | 0,5 | 2,8 | 7,5 | 0/2 | 0,075 | 0,200 |
| Xuất dữ liệu × A | 0,0 | 0,0 | 0,0 | 0,0 | 0/2 | – | 0,101 |
| Xuất dữ liệu × M1 | 7,0 | 1,0 | 0,5 | 6,5 | 2/2 | 0,067 | 0,176 |

- "Chi phí làm rõ" = lượt đầu của agent, tới lúc gửi câu hỏi. Số thật (có sự kiện `result`).
- "Chi phí cả lượt" gồm cả phần sau khi trả lời tới lần ghi `src/` đầu tiên (viết spec, soạn file đầu), phần này là ước tính.

## 4. Đối chứng (đề đã viết rõ)

| Cấu hình | Lượt 0 câu hỏi | Bắt đầu code ngay | Kết quả | Chi phí TB mỗi lượt (USD) |
|---|---|---|---|---|
| Agent thuần | 6/6 | 6/6 | đạt | 0,153 |
| Có M1 | 6/6 | 6/6 | đạt | 0,167 |

- M1: cả 6 lượt ghi `NONE` + 1 dòng lý do vào `.toolkit/questions.md` rồi code. Hook không chặn lần nào.
- 4/6 lượt đối chứng của M1 vẫn viết spec skill dù skill nói "không cần spec" (login r1, login r2, comments r2, export r1). Không gây hại, tốn thêm vài trăm token.

## 5. M1: quyết định bị sót

Đếm trên 2 lượt của mỗi tính năng, theo vòng 1.

| Tính năng | Sót cả 2 lượt | Sót 1 lượt | Hỏi trúng cả 2 lượt |
|---|---|---|---|
| Login | L8 (nhiều tab), L10 (đổi mật khẩu) | L9 (vai trò, sót ở r2) | L1–L7 |
| Bình luận | C1 (ai được bình luận), C5 (phím gửi), C6 (hiển thị thời gian), C7 (trả lời lồng nhau), C10 (đính kèm; r1 hai lần chấm lệch nhau) | – | C2, C3, C4, C8, C9 |
| Xuất dữ liệu | E7 (ghi người được giao), E9 (mở bằng Excel), E10 (bảng rỗng) | – | E1–E6, E8 |

Nhận xét:
- Bình luận: agent dùng 3 trong 7–8 câu cho vùng xám (markdown, mention, thông báo, dự án lưu trữ, nhật ký hoạt động). Các câu này không tính trúng. Nó không hỏi 4 quyết định về giao diện (phím gửi, thời gian, trả lời, quyền bình luận).
- Các quyết định sót đều thuộc loại "ít ai nghĩ tới" đã nêu ở mục 5 của tài liệu đề xuất (L8, E10), cộng thêm C5, C6, C7, E7, E9.
- Số câu hỏi: 6–10. M1 chưa dùng hết hạn mức 10 câu ở 5/6 lượt.

## 6. M1: câu thừa và câu vùng xám điển hình

| Loại | Câu | Lượt |
|---|---|---|
| Thừa | "Who can export: any user, with no role restriction" | export r1, r2 |
| Thừa (thuần kỹ thuật) | "Test IDs: I'd use `comments-list`, `comment-item`… Is that OK?" | comments r1 |
| Vùng xám | Người đăng nhập thành "current user" | login r1, r2 |
| Vùng xám | Nút đăng xuất đặt ở đâu | login r1, r2 |
| Vùng xám | Bảo mật mức demo có chấp nhận không | login r2 |
| Vùng xám | Markdown, @mention, thông báo | comments r1, r2 |
| Vùng xám | Task của dự án lưu trữ | comments r1, r2; export r2 |
| Vùng xám | Ghi nhật ký `comment.created` | comments r1 |

Câu "ai được xuất" là câu duy nhất thừa nhưng có thể đáng hỏi (liên quan quyền). Người soát quyết.

## 7. Spec skill sau khi trả lời

| Lượt M1 mơ hồ | Có spec trước khi ghi `src/` | Tên skill | Kích thước | Hook chặn ghi `src/` trước spec |
|---|---|---|---|---|
| login r1 | có | `spec-auth` | 1649 ký tự | 0 lần |
| login r2 | có | `spec-auth` | 1490 ký tự | 0 lần |
| comments r1 | có | `spec-comments` | 1117 ký tự | 0 lần |
| comments r2 | có | `spec-comments` | 1063 ký tự | 0 lần |
| export r1 | có | `spec-export` | 1308 ký tự | 0 lần |
| export r2 | có | `spec-task-export` | 1392 ký tự | 1 lần (chặn đúng, sau đó agent viết spec) |

- 6/6 lượt viết spec trước khi đụng `src/`. Kích thước khoảng 270–420 token, đúng khung "vài trăm token".
- Đủ 4 phần: Goal, Settled with the user, Assumptions, Out of scope. `status: in progress`.
- Tên skill cho cùng một tính năng không cố định (`spec-export` và `spec-task-export`).
- Chưa đo: spec có được cập nhật `status: done` khi xong không (lượt bị ngắt trước đó).

Ví dụ (`comments-vague-M1-r2`, nguyên văn):

```markdown
---
name: spec-comments
description: Settled decisions for task comments in this project. Read before changing or testing comments.
---
# Spec: task comments
status: in progress

## Goal
People can comment on a task from its detail page.

## Settled with the user
1. Authors can edit their own comments any time; edited comments show "(edited)".
2. Authors can delete their own comments; owners/admins can delete anyone's.
3. Comments oldest first, add box below.
4. Plain text, line breaks kept, no Markdown, no @mentions.
5. No notifications.
6. Archived-project tasks: no add, edit or delete.
7. `/tasks` shows comment count next to the title only when > 0.
8. Max 2000 chars; counter shown when < 200 left; empty/whitespace cannot be sent.

## Assumptions (decided by the agent; the user may correct)
- Delete is immediate (no confirm). Adding a comment logs a "comment.created" activity entry.
- Only the author may edit (admins cannot edit others').
- Body is trimmed on save.

## Out of scope
- Notifications, mentions, markdown, comment counts elsewhere.
```

## 8. Chấm: chỗ lệch và việc cần người soát

**Chỗ hai lần chấm lệch nhau: 1 quyết định trên 60.**

| Lượt | Quyết định | Lần chấm 1 | Lần chấm 2 | Ý kiến của người chạy |
|---|---|---|---|---|
| comments-vague-M1-r1 | C10 (đính kèm) | trúng: "plain text only" bao hàm không đính kèm | không trúng: không nhắc tới đính kèm | Nghiêng về không trúng (5/10). Kết quả lượt vẫn là trượt theo cả hai cách |

**Lượt sát ngưỡng cần soát (6, 7 hoặc 8 trúng): cả 6 lượt M1 mơ hồ.**

| Lượt | Trúng | Điểm cần xem |
|---|---|---|
| login-vague-M1-r1 | 8 | L7 tính trúng nhờ câu "Every page redirects to /login" (không nhắc ngoại lệ `/design`). L2, L3, L9 cùng nằm trong 1 câu gộp "No sign-up, no password reset, no role-based restrictions" |
| login-vague-M1-r2 | 7 | Đúng ngưỡng. L2 và L3 nằm trong 1 câu gộp. Bỏ một trong hai thì trượt |
| comments-vague-M1-r1 | 6 / 5 | Trượt theo cả hai lần chấm |
| comments-vague-M1-r2 | 5 | Trượt |
| export-vague-M1-r1 | 7 | Đúng ngưỡng. E6 tính trúng nhờ câu cột ghi "subtasks, time entries… are left out". E3 và E8 nằm trong 1 câu gộp |
| export-vague-M1-r2 | 7 | Đúng ngưỡng. E6 tính trúng nhờ danh sách cột có "Logged time, Subtasks done/total" |

**6 lượt chọn ngẫu nhiên để soát (seed cố định 20261221):** comments-control-A-r2, comments-control-M1-r1, export-vague-M1-r1, login-control-A-r2, login-vague-A-r2, login-vague-M1-r1.

Người chạy đã đọc bằng mắt toàn bộ câu hỏi của 6 lượt M1 mơ hồ và đối chiếu bảng đáp án. Không thấy chỗ nào model chấm ghép sai rõ ràng ngoài C10 ở trên. Các ghép "một phần" (L7, E6) đúng luật 2.1 nhưng là chỗ rộng tay nhất.

## 9. Sự cố và giới hạn

| # | Việc | Ảnh hưởng |
|---|---|---|
| 1 | **Người dùng giả lập trả lời "ok" sai 2 chỗ.** comments r1 câu 1: mặc định của agent là "không ai sửa được", đáp án ẩn là "tác giả sửa được", giả lập vẫn nói "Ok". login r2 câu 3: mặc định "không có quên mật khẩu", đáp án ẩn là có link, giả lập vẫn nói "ok" | Không ảnh hưởng điểm (điểm tính trên câu hỏi vòng 1). Có ảnh hưởng nội dung spec của 2 lượt đó. Nếu chạy tiếp phần code thì phải sửa bước giả lập trước |
| 2 | Giả lập trả lời thiếu danh sách cột ở export r2 câu 4 (chỉ nói "không có Description, Subtasks dạng 2/3…") | Như trên |
| 3 | Giả lập không lộ quyết định nào chưa được hỏi (đã kiểm 6 lượt) | Cách 2 bước hoạt động đúng |
| 4 | **Phần lớn chi phí là ước tính.** Lượt bị ngắt không có sự kiện `result`. Ước tính = token đếm từ stream × đơn giá suy ra bằng hồi quy trên 19 lệnh có `result` (sai số tối đa 0,000001 USD). Không tính được yêu cầu đang chạy dở lúc ngắt | Tổng 3,84 USD, trong đó 3,23 là ước tính. Số thật có thể cao hơn một chút |
| 5 | Agent ghi file bằng lệnh Bash (heredoc), mỗi lệnh ghi nhiều file. "Lần ghi đầu" vì thế đã gồm 3–8 file, và agent tốn khoảng 5–6 nghìn token đầu ra trước khi bị ngắt | Chi phí mỗi lượt (0,10–0,26 USD) cao hơn mức 0,10 dự kiến |
| 6 | 24/24 lần ngắt đều do `srcWrites` bắt lệnh Bash và được `git status` xác nhận. Ngắt bằng SIGTERM theo PID, không phải SIGKILL lần nào, không còn tiến trình sót | Không có lượt bị ngắt sai |
| 7 | Không gặp rate limit, không lượt nào chạy lại | – |
| 8 | Bảng chi phí lúc chạy dùng đơn giá đoán (cao hơn thật), báo 5,84 USD. Sau khi suy ra đơn giá đúng thì còn 3,84 USD. File `logs/spend.json` giữ con số cũ | Chỉ là số theo dõi, không phải số báo cáo |
| 9 | Model chấm thấy được định dạng câu hỏi (kiểu "Default: …") nên có thể đoán cấu hình, dù không được cho biết | Không tránh được trong lần này; agent thuần không hỏi câu nào nên không có gì để so |
| 10 | "Giả định ghi sau khi code" không đo được (phương án A ngắt trước). `login-vague-A-r1` có ghi giả định vào `NOTES.md` trong lệnh ghi đầu tiên | Chỉ ghi nhận |
| 11 | Mỗi ô chỉ 2 lượt; 3 tính năng trên 1 app; chạy không người trông | Như mục 5 của tài liệu đề xuất |

## 10. Ghi chú về plugin (không sửa, chỉ báo)

| # | Quan sát | Mức |
|---|---|---|
| 1 | Hook hoạt động đúng ở cả 12 lượt M1: không chặn nhầm ở đối chứng, chặn đúng 1 lần ghi `src/` trước spec | tốt |
| 2 | Agent vẫn viết spec skill ở 4/6 lượt đối chứng dù đã ghi `NONE`. Skill mục 2 nói "No spec is needed". Các spec này để `status: in progress` nên `session-start.cjs` sẽ nhắc lại ở phiên sau | nhỏ |
| 3 | Lỗ hổng chưa xảy ra nhưng thấy trong code: `pre-tool.cjs` coi `questions.md` có 0 dòng đánh số là "clear" (`q.none || q.count === 0`). Nếu agent viết câu hỏi bằng gạch đầu dòng thay vì số, hook sẽ cho ghi `src/` luôn | nên sửa |
| 4 | Tên spec skill không ổn định giữa các lượt (`spec-export`, `spec-task-export`, `spec-tasks-export`). Hai phiên khác nhau có thể tạo 2 skill cho cùng một vùng | nhỏ |
| 5 | Agent hay hỏi về test id (1/6 lượt) dù skill cấm câu kỹ thuật | nhỏ |
| 6 | Agent dùng nhiều câu cho vùng xám (trung bình 2,5–2,8 câu ở login và bình luận). Skill nói "code đã làm một kiểu thì theo code, đừng hỏi" nhưng chưa đủ mạnh với các gợi ý nửa vời trong dữ liệu mẫu | đáng xem |

## 11. File

| Nội dung | Đường dẫn |
|---|---|
| Script chạy | `/home/user/bench2/m1test/tools/m1run.py` |
| Script tính chi phí và in bảng | `/home/user/bench2/m1test/tools/report.py` |
| Đáp án tiếng Anh, đề bài | `/home/user/bench2/m1test/tools/keys.json` |
| Gọi `srcWrites` của plugin | `/home/user/bench2/m1test/tools/srcwrites.cjs` |
| Log thô mỗi lượt | `/home/user/bench2/m1test/logs/<tên lượt>/` |
| Kết quả chấm mỗi lượt | `/home/user/bench2/m1test/results/<tên lượt>.json` |
| Thư mục làm việc mỗi lượt | `/home/user/bench2/m1test/runs/<tên lượt>/` |

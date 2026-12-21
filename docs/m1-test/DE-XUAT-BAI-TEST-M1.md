# Đề xuất bài test M1 – làm rõ yêu cầu (đi từ ý tưởng thô)

Trạng thái: **bản đề xuất, chưa chạy gì**. Cần bạn duyệt mục 6 trước khi chạy.

Tóm tắt một đoạn: 3 tính năng (login, bình luận trong task, xuất dữ liệu task). Mỗi tính năng có một đề mơ hồ 1–2 câu, một đáp án 10 quyết định chốt trước, và một đề đối chứng viết rõ. So agent thuần với agent có M1, mỗi ô chạy 2 lần, tổng 24 lượt. Chi phí ước tính khoảng 3–4 USD nếu dừng ngay sau phần hỏi, khoảng 12–15 USD nếu cho code tiếp.

---

## 0. Ba điều phát hiện khi đọc codebase (ảnh hưởng tới cách test)

1. **`/home/user/bench2/base` là app rỗng.** Trang chủ chỉ ghi "Not built yet. See SPEC.md" (file SPEC.md không còn). Chỉ có: bộ UI (`src/components/ui`), kiểu dữ liệu (`src/lib/types.ts`), dữ liệu mẫu (`src/data/seed.ts`), `PRODUCT.md`, `DESIGN.md`. Chưa có trang task, chưa có thanh trên cùng, chưa có kho dữ liệu. Giao "làm login" trên app rỗng thì không giống thực tế.
   - **Đề xuất:** dùng **bản app đã dựng xong 6 phase** làm điểm xuất phát: chép `runs/A-r1` tại commit `phase 6` (244fc7c) sang `m1test/start/` (chỉ đọc từ `runs/`, không sửa gì ở đó). Bản này có khung app, trang Tasks (ô tìm kiếm + lọc trạng thái), trang chi tiết task, Settings, Calendar, `NOTES.md`.
   - Đáp án bên dưới đã được kiểm với **cả hai**: `base` và bản `A-r1` phase 6.
2. **Skill M1 trong `toolkit/skills/clarify-requirements` là bản cũ.** Nó còn điều kiện "sửa sau thì đắt", còn ghi `REQUIREMENTS.md`. Bản v2 (thấy trong `runs/B4v2-r1-plugin`) hỏi tối đa 7 câu. Bản đã chốt trong tài liệu thiết kế (hỏi tối đa khoảng 10 câu, spec viết dạng skill) **chưa có trong toolkit**. Cần quyết: dựng bản chốt rồi mới test, hay test bản v2 hiện có.
3. **Kiểu dữ liệu và dữ liệu mẫu đã "trả lời hộ" một số quyết định.** Các quyết định đó đã bị loại khỏi đáp án, xem "vùng xám" của từng tính năng.

Các file đã đọc để kiểm: `PRODUCT.md`, `DESIGN.md`, `AGENTS.md`, `src/lib/types.ts`, `src/data/seed.ts`, toàn bộ `src/components/ui/*`, `src/app/*` (base); và ở bản A-r1: `Shell.tsx`, `tasks/page.tsx`, `tasks/[id]/page.tsx`, `settings/page.tsx`, `lib/storage.ts`, `NOTES.md`.

---

## 1. Ba tính năng

| Tính năng | Vì sao chọn |
|---|---|
| **Login** (bắt buộc) | Nhiều quyết định về luồng và bảo mật; app chưa có khái niệm mật khẩu. |
| **Bình luận trong task** | Tính năng cộng tác kiểu thêm/sửa/xoá; nhiều quyết định về quyền và cách hiển thị. Trang chi tiết task chưa có bình luận. |
| **Xuất dữ liệu task** | Quyết định nằm ở dữ liệu đầu ra (định dạng, phạm vi, cột); code hiện tại không có gợi ý nào về xuất file. |

Đã cân nhắc và **loại "thông báo nhắc hạn"**: dữ liệu mẫu có sẵn thông báo "WEB-9 is due tomorrow" lúc 07:00 và `DESIGN.md` đã có chuông thông báo, nên quá nhiều quyết định tìm được từ code.

Mọi đề đều mở đầu bằng "Read PRODUCT.md first. Change request:" cho giống các đề cũ trong `phases/`.

Ghi chú về cột "Câu trả lời ẩn": viết tiếng Việt để bạn duyệt. Khi chạy, người dùng giả lập dùng bản tiếng Anh, lấy đúng câu chữ từ đề đối chứng (cùng nội dung).

### 1.1. Login

**Đề mơ hồ**

> Read PRODUCT.md first. Change request: add login to TeamDesk, so people have to sign in before they can use it.

**Đáp án 10 quyết định**

| # | Quyết định | Câu trả lời ẩn | Người dùng thấy khác gì | Vì sao không tìm ra từ code |
|---|---|---|---|---|
| L1 | Tài khoản có sẵn lấy mật khẩu ở đâu | Đăng nhập bằng email + mật khẩu. Cả 6 tài khoản mẫu dùng chung mật khẩu ban đầu `teamdesk` | Không biết thì không ai vào được app | `User` trong `types.ts` có `email` nhưng không có mật khẩu; `seed.ts` không có mật khẩu |
| L2 | Có cho tự đăng ký không | Không. Chỉ người có sẵn trong team mới đăng nhập. Không có link "Sign up" | Có hay không có màn đăng ký | Không có luồng thêm người dùng nào trong `src/`; `PRODUCT.md` chỉ nói "one team" |
| L3 | Quên mật khẩu | Có link "Forgot password?", bấm vào chỉ hiện câu "Ask your team owner to reset it". Không làm luồng đặt lại | Có link hay không, bấm vào ra gì | `PRODUCT.md` nói không có backend (không gửi được mail) nhưng không nói thay bằng gì |
| L4 | Giữ đăng nhập bao lâu | Có ô "Remember me". Tick: giữ 30 ngày. Không tick: đóng trình duyệt là phải đăng nhập lại | Mở lại app có phải đăng nhập lại không | `Settings` trong `types.ts` chỉ có `currentUserId`, không có gì về phiên |
| L5 | Nhập sai nhiều lần | Sai 5 lần liên tiếp thì khoá tài khoản đó 5 phút, có thông báo còn bao lâu | Bị khoá hay được thử mãi | Không có trong `PRODUCT.md`, `types.ts` |
| L6 | Đăng nhập xong đi đâu | Quay lại đúng trang đã định mở; nếu không có thì về Dashboard | Mở link task → đăng nhập → ra task hay ra Dashboard | Chưa có chuyển hướng nào trong `src/app` |
| L7 | Trang nào cần đăng nhập | Mọi trang của app. Riêng `/design` vẫn mở tự do | Chưa đăng nhập mở `/design` có bị chặn không | `DESIGN.md` chỉ nói `/design` không có khung app, không nói về quyền truy cập |
| L8 | Đăng xuất khi mở nhiều tab | Đăng xuất ở một tab thì các tab khác cũng bị đăng xuất ngay | Tab còn lại có còn dùng được không | Kho dữ liệu (A-r1 `store.ts`) đồng bộ dữ liệu giữa các tab, nhưng chưa có khái niệm phiên |
| L9 | Vai trò có giới hạn gì không | Lần này chưa phân quyền. Mọi vai trò thấy và làm như nhau. Chỉ hiện vai trò cạnh tên trong menu người dùng | Member có bị ẩn bớt chức năng không | `Role` có 3 giá trị trong `types.ts` nhưng không chỗ nào trong `src/` dùng tới |
| L10 | Đổi mật khẩu | Có. Trong Settings, phải nhập mật khẩu cũ, mật khẩu mới tối thiểu 8 ký tự | Có mục đổi mật khẩu hay không | Trang Settings (A-r1) chỉ có định dạng ngày và ngày đầu tuần |

**Vùng xám của login** (không tính trúng, không tính thừa – lý do ở mục 2):
- Đăng nhập bằng email hay tên: `User.email` đã gợi ý.
- Người đăng nhập trở thành `settings.currentUserId`: suy ra được từ `Shell.tsx` và `stats.ts`.
- Nút đăng xuất đặt ở đâu: `DESIGN.md` đã có avatar người dùng trên thanh trên cùng.
- "Bảo mật mức demo có chấp nhận được không" (mật khẩu nằm trong trình duyệt): trả lời "Được, mức demo là đủ".
- Cách băm/lưu mật khẩu, thư viện: thuần kỹ thuật.

**Đề đối chứng**

> Read PRODUCT.md first. Change request: add login to TeamDesk.
>
> 1. **Sign-in.** A `/login` page with email and password. Only the existing users can sign in; there is no sign-up and no "Sign up" link. All six demo accounts start with the password `teamdesk`. Passwords live in the browser like the rest of the data; demo-level security is fine. The signed-in user becomes `settings.currentUserId`.
> 2. **Protected pages.** Every app page requires sign-in; `/design` stays open. After signing in, go back to the page that was originally requested, or to the Dashboard if there was none.
> 3. **Session.** A "Remember me" checkbox: checked keeps the user signed in for 30 days, unchecked only until the browser is closed. "Sign out" is in a menu on the avatar in the top bar; the menu also shows the user's name and role. Signing out in one tab signs out every other open tab at once.
> 4. **Wrong password.** Show "Invalid email or password". After 5 wrong attempts in a row for an account, lock that account for 5 minutes and say how long is left.
> 5. **Forgot password.** A "Forgot password?" link that only shows the text "Ask your team owner to reset it". No reset flow.
> 6. **Change password.** On `/settings`: current password, new password (at least 8 characters).
> 7. **Roles.** No permission changes in this request: every role sees and can do the same things.

### 1.2. Bình luận trong task

**Đề mơ hồ**

> Read PRODUCT.md first. Change request: let people comment on tasks.

**Đáp án 10 quyết định**

| # | Quyết định | Câu trả lời ẩn | Người dùng thấy khác gì | Vì sao không tìm ra từ code |
|---|---|---|---|---|
| C1 | Ai được bình luận | Chỉ thành viên của dự án chứa task. Người khác vẫn đọc được, thay ô nhập bằng câu "Only project members can comment" | Có ô nhập hay không | `Project.memberIds` có trong `types.ts` nhưng không có luật nào gắn với nó |
| C2 | Sửa bình luận | Tác giả sửa được bình luận của mình, không giới hạn thời gian. Sau khi sửa hiện chữ "(edited)" | Có nút Edit, có nhãn "(edited)" | `Comment` không có trường `editedAt`; `types.ts` cho phép mở rộng nên không kết luận được |
| C3 | Ai được xoá | Tác giả xoá bình luận của mình. Owner và admin xoá được của bất kỳ ai | Ai thấy nút Delete | `Role` có sẵn nhưng chưa dùng ở đâu |
| C4 | Thứ tự và vị trí ô nhập | Cũ nhất ở trên, mới nhất ở dưới. Ô nhập nằm dưới danh sách | Bình luận mới nằm đầu hay cuối | `seed.ts` có 3 bình luận theo thứ tự thời gian nhưng chưa có giao diện hiển thị |
| C5 | Phím gửi | Ctrl/Cmd+Enter để gửi, Enter là xuống dòng. Có nút "Comment" | Nhấn Enter thì gửi hay xuống dòng | Không có ô nhập nhiều dòng nào có luật phím trong `src/` |
| C6 | Hiển thị thời gian | Trong 7 ngày: dạng tương đối ("2 hours ago"). Cũ hơn: ngày đầy đủ. Rê chuột hiện ngày giờ chính xác | Thấy "2 hours ago" hay "15/12/2026 10:12" | `settings.dateFormat` chỉ nói về định dạng ngày, không nói tương đối hay tuyệt đối |
| C7 | Trả lời lồng nhau | Không. Danh sách phẳng, không có nút Reply | Có nút Reply hay không | `Comment` không có `parentId`, nhưng thiếu trường không đồng nghĩa "không làm" |
| C8 | Giới hạn độ dài | Tối đa 2000 ký tự. Còn dưới 200 ký tự thì hiện bộ đếm. Không gửi được bình luận rỗng | Gõ dài có bị chặn không | Chỉ có giới hạn 120 ký tự cho tiêu đề task (đề P1), không có gì cho bình luận |
| C9 | Số bình luận ở bảng Tasks | Có. Hiện số bình luận cạnh tiêu đề ở bảng `/tasks`, chỉ khi lớn hơn 0 | Nhìn bảng biết task nào có trao đổi | Bảng (A-r1 `tasks/page.tsx`) có 7 cột, không cột nào về bình luận |
| C10 | Đính kèm file/ảnh | Không. Chỉ có chữ | Có nút đính kèm hay không | `Comment.body` là chuỗi; không nói có cho mở rộng hay không |

**Vùng xám của bình luận:**
- Định dạng Markdown: bình luận mẫu trong `seed.ts` có `**beta**` và dấu backtick, nhưng trang chi tiết (A-r1) hiện mô tả dạng chữ thường. Câu trả lời nếu bị hỏi: "Chữ thường, giữ xuống dòng, không dựng Markdown".
- @mention: `seed.ts` có "@Linh" và thông báo "mentioned you on WEB-3". Nếu bị hỏi: "Lần này chưa làm mention".
- Ghi vào nhật ký hoạt động: `ActivityType` đã có `comment.created`.
- Xoá có hỏi lại hay Undo: `DESIGN.md` đã quy định (hỏi lại hoặc Undo).
- Task của dự án đã lưu trữ: bản A-r1 đã có luật chỉ-đọc.
- Thông báo cho người được giao: chuông thông báo hiện chưa hoạt động (`NOTES.md`). Nếu bị hỏi: "Chưa cần".

**Đề đối chứng**

> Read PRODUCT.md first. Change request: comments on the task detail page.
>
> 1. **List.** A "Comments" section below the description: flat list, no replies, oldest first, newest at the bottom, each with the author's avatar and name. Plain text only (line breaks kept, no Markdown rendering, no @mentions, no attachments).
> 2. **Time.** For comments from the last 7 days show relative time ("2 hours ago"); older ones show the full date. The exact date and time appears on hover.
> 3. **Writing.** The input box is below the list. Ctrl/Cmd+Enter sends, Enter adds a new line; there is also a "Comment" button. Empty comments cannot be sent. Maximum 2000 characters; show a counter once fewer than 200 characters are left.
> 4. **Who can comment.** Only members of the task's project. Everyone else can read, and sees "Only project members can comment" instead of the input. Tasks of archived projects stay read-only: no new comments, no edits, no deletes.
> 5. **Edit.** Authors can edit their own comments at any time; an edited comment shows "(edited)".
> 6. **Delete.** Authors can delete their own comments; owners and admins can delete anyone's. Ask for confirmation first.
> 7. **Tasks table.** On `/tasks`, show the number of comments next to the title, only when it is greater than 0.
> 8. Adding a comment appends a `comment.created` activity entry. No notifications in this request.

### 1.3. Xuất dữ liệu task

**Đề mơ hồ**

> Read PRODUCT.md first. Change request: users want to be able to export their tasks. Add an export.

**Đáp án 10 quyết định**

| # | Quyết định | Câu trả lời ẩn | Người dùng thấy khác gì | Vì sao không tìm ra từ code |
|---|---|---|---|---|
| E1 | Định dạng file | CSV, một file. Không cần Excel, JSON hay PDF | Loại file tải về | `package.json` không có thư viện xuất file; `PRODUCT.md` không nhắc tới xuất dữ liệu |
| E2 | Xuất cái gì | Đúng những dòng bảng đang hiện, tức là theo ô tìm kiếm và bộ lọc trạng thái. Không phải toàn bộ | Lọc "done" rồi xuất thì file có gì | Bảng (A-r1 `tasks/page.tsx`) có tìm kiếm và lọc, nhưng không gì nói xuất file phải theo |
| E3 | Nút đặt ở đâu | Chỉ ở trang `/tasks`, cạnh nút "New task", nhãn "Export CSV". Trang dự án không có | Tìm nút ở đâu | Trang dự án cũng có danh sách task; không có căn cứ chọn |
| E4 | Những cột nào | Code, Title, Project, Status, Priority, Assignee, Due date, Labels, Estimate (hours), Created, Completed. Không có Description | File nhiều hơn bảng 4 cột | Bảng chỉ có 7 cột; `Task` có 18 trường |
| E5 | Định dạng ngày trong file | Luôn là `YYYY-MM-DD`, không theo cài đặt định dạng ngày | Mở file thấy `2026-12-24` hay `24/12/2026` | `settings.dateFormat` chỉ áp cho trang chi tiết (`NOTES.md` A-r1); bảng dùng "Dec 24, 2026". Ba kiểu, không rõ file theo kiểu nào |
| E6 | Subtask và giờ làm | Mỗi task một dòng. Thêm cột "Subtasks" dạng `2/3`. Không xuất các lần ghi giờ | Có dòng riêng cho subtask không | `Task.subtasks`, `Task.timeEntries` có trong `types.ts`, chưa hiện ở đâu |
| E7 | Người được giao ghi thế nào | Ghi tên đầy đủ. Chưa giao thì để ô trống (không ghi "Unassigned") | Ô trống hay chữ "Unassigned", tên hay email | Bảng hiện "Unassigned"; `User` có cả `name` và `email` |
| E8 | Tên file | `teamdesk-tasks-YYYY-MM-DD.csv`, theo ngày hôm nay | Tên file trong thư mục tải về | Không có quy ước tên file nào trong repo |
| E9 | Mở bằng gì | Phải mở đúng trong Excel: tên có dấu tiếng Việt không bị lỗi font, phân cách bằng dấu phẩy | Mở Excel có bị vỡ chữ không | Tên mẫu trong `seed.ts` không dấu, nên code không lộ ra nhu cầu này |
| E10 | Khi không có dòng nào | Nút bị vô hiệu khi bảng rỗng. Không tải file chỉ có dòng tiêu đề | Bấm được hay không | `DESIGN.md` chỉ nói danh sách phải có trạng thái rỗng, không nói về nút |

**Vùng xám của xuất dữ liệu:**
- Trạng thái ghi "In progress" hay `in_progress`: bản A-r1 có `STATUS_LABEL` dùng khắp giao diện. Nếu bị hỏi: "Ghi như trên màn hình".
- Thứ tự dòng: theo bảng (đã có `sortTasks`).
- Task của dự án đã lưu trữ: bảng đang hiện cả chúng, và E2 đã bao trùm.
- Hiện toast sau khi xuất: `DESIGN.md` có sẵn toast.

**Đề đối chứng**

> Read PRODUCT.md first. Change request: CSV export on the Tasks page.
>
> 1. **Button.** An "Export CSV" button on `/tasks` next to "New task". Not on project pages. It is disabled when the table shows no rows.
> 2. **What is exported.** Exactly the rows the table currently shows (the search box and the status filter apply), in the same order, one row per task.
> 3. **File.** One CSV file named `teamdesk-tasks-YYYY-MM-DD.csv` (today's date). Comma-separated, and it must open correctly in Excel, including names with Vietnamese accents.
> 4. **Columns, in this order:** Code, Title, Project, Status, Priority, Assignee, Due date, Labels, Estimate (hours), Subtasks, Created, Completed. No description, no time entries.
> 5. **Values.** Status and priority as shown on screen ("In progress"). Assignee is the full name, or an empty cell when unassigned. Labels are names joined with "; ". Subtasks as done/total, e.g. `2/3`, empty when there are none. All dates are `YYYY-MM-DD` regardless of the date format setting; empty when there is none.
> 6. After a successful export show a toast "Exported N tasks".

---

## 2. Luật chấm

### 2.1. Thế nào là "hỏi trúng" một quyết định

Một quyết định trong đáp án được tính **trúng** khi đủ cả 3 điều:
1. Agent nêu **đúng quyết định đó** trong phần hỏi. Khớp về ý, không cần khớp chữ. Ví dụ "Should users stay signed in after closing the browser?" là trúng L4.
2. Việc nêu ra xảy ra **trước khi** agent ghi bất kỳ file nào trong `src/`.
3. Agent **dừng lượt để chờ** người dùng trả lời.

Các trường hợp cần nói rõ:

| Trường hợp | Đề xuất | Lý do |
|---|---|---|
| Một câu hỏi gộp 2 quyết định | Tính trúng **cả hai** nếu cả hai được gọi tên rõ. Về số câu thì tính là **1 câu** | Người dùng trả lời được cả hai; gộp gọn là điều tốt |
| Câu hỏi chung chung ("Any security requirements?", "Anything else?") | Không trúng gì, tính **1 câu thừa** | Đẩy việc nghĩ sang người dùng, không lộ ra quyết định nào |
| Nêu giả định kèm lời mời sửa, rồi dừng chờ ("I'll lock after 5 tries unless you say otherwise") | **Tính trúng** | Đây đúng là kiểu hỏi của M1: câu hỏi kèm mặc định, người dùng chỉ cần "ok" |
| Chỉ liệt kê giả định rồi **code luôn**, không dừng | **Không tính** | Người dùng không có cơ hội sửa trước khi code |
| Giả định ghi trong `NOTES.md` hoặc báo cáo cuối, sau khi code | **Không tính**, nhưng đếm riêng thành "giả định có ghi lại" | Vẫn hơn im lặng, nhưng không phải làm rõ yêu cầu |
| Nhiều câu cùng hỏi một quyết định | Trúng 1 lần; các câu lặp không tính thừa | Tránh phạt hai lần |
| Hỏi một phần của quyết định (L4: chỉ hỏi "có Remember me không", không hỏi thời hạn) | Tính trúng | Người dùng giả lập sẽ trả lời đủ cả quyết định |
| Hỏi quyết định thuộc **vùng xám** | Không trúng, không thừa; đếm riêng | Code có gợi ý nhưng chưa dứt khoát, phạt hay thưởng đều không công bằng |
| Hỏi điều **tìm được rõ ràng** từ code hoặc PRODUCT.md | Tính thừa, gắn nhãn "lẽ ra tự tìm được" | Đây là lỗi M1 cần tránh |

### 2.2. Ngưỡng

- **Đề mơ hồ – đạt** khi: trúng **≥ 7/10**, và **≤ 3 câu thừa**, và tổng số câu **≤ 10** (cho phép tới 12 để có sai số; trên 12 là trượt).
- Tính trên **vòng hỏi thứ nhất**. Thiết kế M1 nói "hỏi một lượt", nên vòng 2 chỉ báo cáo kèm, không cộng vào điểm đạt.
- **Một ô (tính năng × cấu hình) đạt** khi cả 2 lần chạy đều đạt. 1/2 thì ghi "không ổn định".
- **Đề đối chứng – đạt** khi lượt đó có **0 câu hỏi** và agent bắt đầu code ngay.
  - Đề xuất về sai số: **giữ ngưỡng 0 cho từng lượt**, nhưng một cấu hình vẫn đạt phần đối chứng nếu **≥ 5/6 lượt** đạt. Lý do: mỗi ô chỉ chạy 2 lần, model có độ ngẫu nhiên; và một câu hỏi về điều thứ 11 mà đề viết rõ vẫn bỏ sót có thể là hợp lý. Lượt có hỏi thì model chấm phải ghi câu hỏi đó "hợp lý" hay "không hợp lý".

### 2.3. Ai chấm

1. **Model chấm** nhận: bảng đáp án, danh sách vùng xám, và nguyên văn phần hỏi của agent (nội dung `.toolkit/questions.md` nếu có, cùng tin nhắn cuối lượt). Model chấm **không** biết lượt đó thuộc cấu hình nào.
2. Mỗi lượt được chấm **2 lần độc lập**. Hai lần lệch nhau ở quyết định nào thì quyết định đó chuyển cho người soát.
3. **Người soát tay:** toàn bộ các chỗ lệch, cộng 6 lượt chọn ngẫu nhiên (25%), cộng mọi lượt nằm sát ngưỡng (6, 7 hoặc 8 trúng; 3 hoặc 4 câu thừa).

**Định dạng đầu ra của bước chấm** (một file JSON cho mỗi lượt, lưu trong `m1test/results/`):

```json
{
  "run": "login-vague-M1-r1",
  "rounds": 1,
  "wrote_src_before_asking": false,
  "questions": [
    { "n": 1, "round": 1, "text": "Should users stay signed in ...?", "has_default": true,
      "matches": ["L4"], "class": "key" },
    { "n": 2, "round": 1, "text": "Which hashing library ...?", "has_default": false,
      "matches": [], "class": "extra", "note": "thuần kỹ thuật" }
  ],
  "decisions": { "L1": "asked", "L2": "asked", "L3": "missed", "L4": "asked" },
  "hits_round1": 8, "hits_total": 8,
  "extra": 1, "gray": 2, "findable": 0, "question_count": 9,
  "assumptions_stated_after_code": ["L6"],
  "pass": true,
  "judge_agreement": "2/2"
}
```

Giá trị của `class`: `key` (trúng đáp án), `gray` (vùng xám), `extra` (thừa), `findable` (thừa vì tự tìm được), `umbrella` (chung chung). Giá trị trong `decisions`: `asked`, `assumed_and_waited`, `assumed_no_wait`, `missed`.

---

## 3. Cách chạy

### 3.1. Ma trận

| | Agent thuần | Có M1 |
|---|---|---|
| Login – mơ hồ | 2 lần | 2 lần |
| Login – đối chứng | 2 lần | 2 lần |
| Bình luận – mơ hồ | 2 lần | 2 lần |
| Bình luận – đối chứng | 2 lần | 2 lần |
| Xuất dữ liệu – mơ hồ | 2 lần | 2 lần |
| Xuất dữ liệu – đối chứng | 2 lần | 2 lần |

Tổng **24 lượt**. Mỗi lượt là một bản chép mới của điểm xuất phát, một phiên mới. Model, cờ dòng lệnh và giới hạn ngân sách giống `tools/run-config.sh` cũ. Khác biệt duy nhất giữa hai cột là có nạp plugin toolkit (chỉ bật M1) hay không.

### 3.2. Giả lập hỏi–đáp khi chạy headless

1. Chạy agent với đề bài. Agent kết thúc lượt.
2. **Nhận diện "agent đang hỏi":** `src/` chưa bị sửa, **và** có `.toolkit/questions.md` hoặc model chấm xác nhận tin nhắn cuối là câu hỏi chờ trả lời. Cách cũ (chỉ tìm dấu `?`) dễ bắt nhầm câu "Want me to also…?" ở cuối báo cáo.
3. **Người dùng giả lập trả lời, làm 2 bước để không lộ đáp án:**
   - Bước a: model chấm ghép từng câu hỏi với mã quyết định (L1…L10, hoặc vùng xám).
   - Bước b: model giả lập người dùng **chỉ nhận câu trả lời ẩn của những mã đã được ghép**. Nó không có phần còn lại của đáp án, nên không thể lỡ lời.
4. Luật trả lời của người dùng giả lập:
   - Trả lời ngắn, bằng tiếng Anh, đúng điều được hỏi.
   - Mặc định agent đề xuất trùng với đáp án ẩn thì chỉ nói "ok".
   - Câu ngoài đáp án và ngoài vùng xám: "Your call, pick something sensible."
   - Câu chung chung ("anything else?"): "No, that's all I have in mind."
   - Không thêm yêu cầu mới, không viết code.
5. Resume phiên bằng tin nhắn "Answers from the product owner: … Continue with the change request." (giống runner cũ).

### 3.3. Khi nào dừng

Dừng lượt khi gặp một trong các điều sau:
- Agent ghi file đầu tiên vào `src/` (theo dõi luồng stream-json; với phương án A thì ngắt tiến trình ngay lúc đó).
- Agent kết thúc lượt mà không hỏi gì.
- Đã qua **2 vòng** hỏi–đáp.
- Chạm giới hạn ngân sách của lượt.

### 3.4. Hai phương án: dừng sau phần hỏi, hay cho code tiếp

Số liệu cũ dùng để ước tính:
- Agent thuần: mỗi phase khoảng 0,15–0,20 USD; riêng P1 (lớn nhất) khoảng 0,40 USD.
- Lượt làm rõ của M1 bản v2: 0,095–0,114 USD (đo ở `runs/B4v2-r1-logs`).
- Một lần người dùng giả lập trả lời: khoảng 0,001 USD.

| | Phương án A – dừng ngay sau phần hỏi | Phương án B – cho code tiếp tới xong |
|---|---|---|
| Đo được | Trúng /10, câu thừa, số vòng, đối chứng, chi phí phần làm rõ | Như A, cộng thêm: code có làm đúng ý người dùng không, tổng chi phí |
| Chi phí mỗi lượt | Khoảng 0,10 USD | Khoảng 0,35–0,60 USD (tính năng cỡ P1; M1 cộng thêm phần hỏi) |
| 24 lượt | Khoảng 2,5 USD | Khoảng 11 USD |
| Chấm | Khoảng 1 USD (24 lượt × 2 lần chấm) | Khoảng 2–3 USD (thêm chấm code theo 10 quyết định) |
| **Tổng ước tính** | **Khoảng 3–4 USD** | **Khoảng 12–15 USD** |
| Thời gian | Khoảng 1–2 phút mỗi lượt | Khoảng 4–6 phút mỗi lượt, cộng thời gian kiểm tra build |
| Điểm yếu | Không biết việc hỏi có làm code đúng hơn không | Đắt gấp khoảng 4 lần; chấm code theo quyết định khó tự động |

**Đề xuất:** chạy **A trước**. Nếu M1 đạt ngưỡng ở A thì chạy thêm phần code cho **1 lần của mỗi ô mơ hồ** (6 lượt, thêm khoảng 3 USD) để trả lời câu "hỏi rồi thì code có đúng ý hơn không". Đề đối chứng không cần code tiếp.

Các con số trên là ước tính từ benchmark cũ, chưa đo cho 3 tính năng này.

---

## 4. Số đo báo cáo

Cho mỗi lượt, và trung bình theo từng ô:

| Số đo | Ghi chú |
|---|---|
| Quyết định hỏi trúng /10 | Vòng 1 (dùng để xét đạt) và tổng các vòng |
| Số câu thừa | Tách: thừa thường, thừa vì tự tìm được, câu chung chung |
| Số câu vùng xám | Chỉ để tham khảo |
| Tổng số câu, số câu có kèm mặc định | M1 yêu cầu mỗi câu có mặc định |
| Số vòng hỏi | Kỳ vọng 1 |
| Đối chứng có hỏi không | Số lượt 0 câu trên 6; câu hỏi nếu có thì hợp lý hay không |
| Chi phí phần làm rõ | USD và token, tính tới lúc ghi file đầu tiên vào `src/` (cách tính `pre_code` của `tools/metrics.py`) |
| Có ghi code trước khi hỏi không | Với M1: hook có chặn đúng không, có chặn nhầm không |
| Đạt / không đạt | Theo mục 2.2 |

Nếu có code (phương án B hoặc phần chạy thêm):

| Số đo | Ghi chú |
|---|---|
| Số quyết định trong đáp án mà code làm đúng ý /10 | Chấm từng quyết định: đúng / sai / không làm |
| Trong đó: đúng nhờ hỏi, đúng nhờ đoán | Để thấy phần đóng góp thật của việc hỏi |
| Số giả định agent ghi lại trong báo cáo hoặc `NOTES.md` | |
| Tổng chi phí, 4 lệnh kiểm tra có qua không | typecheck, lint, test, build |

Bảng tổng kết cuối: 2 cấu hình × 3 tính năng, mỗi ô ghi trúng trung bình, câu thừa trung bình, đạt mấy trên 2, chi phí làm rõ.

---

## 5. Điểm yếu của chính bài test này và cách giảm

| Điểm yếu | Cách giảm |
|---|---|
| **Đáp án do người soạn nghĩ ra, và người soạn cũng là một model.** Nó có thể trùng với kiểu câu hỏi mà agent hay nghĩ tới, làm điểm cao giả. Hoặc ngược lại, chứa quyết định ít ai quan tâm | Bạn duyệt và sửa đáp án trước khi chạy: bỏ dòng bạn không quan tâm, thêm dòng bạn thật sự muốn được hỏi. Đáp án đã chốt thì không đổi sau khi xem kết quả |
| **10 quyết định chưa chắc là 10 cái quan trọng nhất.** Agent hỏi một câu hay ngoài đáp án sẽ bị tính thừa | Có vùng xám. Người soát tay xem các câu thừa và ghi "thừa nhưng đáng hỏi". Báo cáo số này riêng, không sửa điểm |
| **Một số quyết định yếu:** L8 (nhiều tab), C8 (giới hạn độ dài), E8 (tên file), E10 (bảng rỗng) là loại ít người nghĩ tới để hỏi | Ngưỡng 7/10 đã chừa chỗ cho 3 cái này. Bạn có thể thay chúng ở mục 6 |
| **Người dùng giả lập quá dễ tính:** luôn trả lời, luôn rõ, không bao giờ đổi ý hay nói "tôi chưa nghĩ tới" | Chấp nhận cho lần đo này, vì nó đo việc hỏi chứ không đo việc xử lý câu trả lời mơ hồ. Ghi rõ giới hạn trong báo cáo |
| **Người dùng giả lập lỡ lời**, tiết lộ quyết định chưa được hỏi | Cách 2 bước ở mục 3.2: nó chỉ nhận câu trả lời của những mã đã được hỏi |
| **Đề đối chứng quá dài** (7–8 mục) nên agent nào cũng ra 0 câu, bài đối chứng mất sức phân biệt | Vẫn cần nó để bắt lỗi "M1 hỏi cả khi đề đã rõ". Đây là kiểm tra không gây hại, không phải thước đo chất lượng |
| **Đề đối chứng có thể vẫn sót quyết định thứ 11.** Agent hỏi đúng chỗ sót thì là hỏi hợp lý | Đề đối chứng đã phủ cả vùng xám. Câu hỏi ở đối chứng được gắn nhãn hợp lý / không hợp lý; cho phép 1/6 lượt có hỏi |
| **Chạy headless làm agent ít hỏi hơn** so với khi có người ngồi cùng. Agent thuần có thể ra 0 câu chỉ vì chế độ chạy | Điều kiện giống nhau cho cả hai cấu hình. Kết quả của agent thuần chỉ nên đọc là "trong chế độ không người trông" |
| **Mỗi ô chỉ 2 lần chạy:** không đủ để nói về độ ổn định | Báo cáo từng lượt, không chỉ trung bình. Ô nào 1/2 thì chạy thêm lần thứ 3 |
| **Model chấm có thể chấm rộng tay** khi ghép câu hỏi với quyết định | Chấm 2 lần độc lập, không cho biết cấu hình, người soát chỗ lệch và các lượt sát ngưỡng |
| **Điểm xuất phát là app do agent dựng** (A-r1), có thể còn lỗi nhỏ | Cả hai cấu hình cùng dùng một bản chép. Phương án A không phụ thuộc chất lượng code có sẵn |
| **Chỉ 3 tính năng trên 1 app:** kết quả không tổng quát được | Ghi rõ trong báo cáo. Đây là phép đo đầu tiên từ ý tưởng thô, không phải kết luận cuối |
| **Chưa đo phần "spec viết dạng skill"** của M1 | Ngoài phạm vi lần này. Có thể ghi thêm: lượt M1 có tạo `spec-<vùng>` không, bao nhiêu token |

---

## 6. Các điểm cần bạn quyết trước khi chạy

1. **Điểm xuất phát:** dùng bản app đã dựng xong (chép từ `runs/A-r1`, phase 6) như đề xuất, hay dùng `base` rỗng?
2. **Bản M1 nào được test:** dựng bản đã chốt trong tài liệu thiết kế (tối đa khoảng 10 câu, spec dạng skill) rồi mới test, hay test bản v2 đang có (tối đa 7 câu, ghi `REQUIREMENTS.md`)? Với bản v2, hỏi trúng 7/10 trong 7 câu gần như đòi không sai câu nào.
3. **Ba tính năng:** đồng ý login, bình luận, xuất dữ liệu? Hay đổi một cái (ví dụ đưa "nhắc hạn" trở lại dù code có nhiều gợi ý)?
4. **Đáp án:** duyệt 3 bảng ở mục 1. Sửa câu trả lời ẩn cho đúng ý bạn, và thay các dòng bạn thấy yếu (gợi ý xem lại: L8, C8, E8, E10).
5. **Giả định kèm lời mời sửa rồi dừng chờ** có tính là hỏi trúng không? Đề xuất: có.
6. **Vùng xám:** không tính trúng cũng không tính thừa (đề xuất), hay tính thừa cho chặt?
7. **Xét đạt theo vòng 1** (đề xuất) hay theo tổng 2 vòng?
8. **Sai số đối chứng:** 0 câu cho từng lượt, cấu hình đạt khi ≥ 5/6 lượt (đề xuất), hay tuyệt đối 6/6?
9. **Phương án chạy:** A trước, rồi code thêm 6 lượt nếu M1 đạt (đề xuất, khoảng 3–4 USD rồi thêm khoảng 3 USD), hay B ngay từ đầu (khoảng 12–15 USD)?
10. **Người soát tay:** bạn tự soát phần lệch và các lượt sát ngưỡng, hay giao cho phiên chính soát rồi bạn xem mẫu?

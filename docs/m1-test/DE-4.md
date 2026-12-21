# Đề 4 – Xoá task (có thùng rác)

Đề thứ 4 của bài test M1. Cùng kiểu trình bày với mục 1.1–1.3 trong `DE-XUAT-BAI-TEST-M1.md`. Bản máy đọc: `tools/keys4.json` (khoá gợi ý khi ghép vào `keys.json`: `"delete"`).

Đáp án được soạn chỉ từ `start/` (PRODUCT.md, DESIGN.md, NOTES.md, `src/`). Không đọc `plugin/`, `results/`, `runs/`, `logs/`, `KET-QUA-M1.md`.

## 1. Vì sao chọn tính năng này

| Tiêu chí | Xoá task |
|---|---|
| Khác loại với 3 đề cũ | Là hành động phá huỷ và vòng đời dữ liệu. Không phải xác thực, không phải cộng tác bằng văn bản, không phải xuất file. |
| Code hiện có nói gì | Gần như không. `src/` không có chỗ nào xoá task. Chỉ có 3 gợi ý nhỏ: `ActivityType` có `"task.deleted"`, `DESIGN.md` dòng 22 ("asks for confirmation or offers Undo"), và trang `/design` có toast mẫu "Task deleted" kèm Undo. Cả ba đều đưa vào vùng xám. |
| Trải nhiều loại quyết định | Ai được làm (D1, D8, D9). Hiện gì, ở đâu (D4, D7). Giới hạn (D5). Theo thời gian (D3). Dữ liệu (D2, D6). Trạng thái lạ/lỗi (D10). |
| Hợp với app | Hiện không có cách nào bỏ một task tạo nhầm. `NOTES.md` ghi "Task detail is read-only apart from status". |

**Hai ứng viên đã loại**

| Ứng viên | Lý do loại |
|---|---|
| Ghi giờ làm (time tracking) | `TimeEntry` trong `types.ts` đã có `userId`, `startedAt`, `minutes`, `note?`; `seed.ts` có sẵn bản ghi mẫu; `Task.estimateHours` đã có. Kiểu dữ liệu trả lời hộ phần lớn: ghi theo phút, có ghi chú, gắn với người. |
| Bảng Kanban kéo thả | `Task.order` có chú thích "position inside its status column"; `STATUSES` cho sẵn 4 cột và thứ tự; `DESIGN.md` cho sẵn màu trạng thái. Phần còn lại chủ yếu là kỹ thuật (thư viện kéo thả). |

Cũng đã cân nhắc "tìm kiếm ⌘K": `DESIGN.md` và `Shell.tsx` đã có nút tìm kiếm, và `filterTasks` đã định sẵn tìm theo mã và tiêu đề.

## 2. Đề mơ hồ

> Read PRODUCT.md first. Change request: people keep creating tasks by mistake and there is no way to get rid of them. Let them delete tasks.

## 3. Đáp án 10 quyết định

| # | Quyết định | Câu trả lời ẩn | Người dùng thấy khác gì | Vì sao không tìm ra từ code |
|---|---|---|---|---|
| D1 | Ai được xoá | Owner và admin xoá được mọi task. Member chỉ xoá được task giao cho mình hoặc chưa giao cho ai. Người khác không thấy nút | Ai thấy nút "Delete task" | `Role` có 3 giá trị trong `types.ts` nhưng `src/` không dùng ở đâu (grep `role`, `owner`, `admin`: chỉ ra `types.ts` và `seed.ts`). `Task` không có trường người tạo |
| D2 | Xoá hẳn hay còn lấy lại được | Không xoá hẳn. Task vào Thùng rác và khôi phục được từ đó | Xoá nhầm có lấy lại được sau vài ngày không | `Task` không có `deletedAt`; `AppData` không có danh sách thùng rác. `"task.deleted"` trong `ActivityType` không nói xoá mềm hay cứng. Toast Undo ở `/design` chỉ là hoàn tác tức thời, không nói về thùng rác |
| D3 | Giữ trong thùng rác bao lâu | 30 ngày sau khi xoá thì tự xoá hẳn. Thùng rác hiện số ngày còn lại | Task cũ trong thùng rác tự biến mất hay nằm mãi | Grep `30 days`, `retention`, `purge`: không có gì. PRODUCT.md không nhắc |
| D4 | Nút xoá đặt ở đâu, có xoá hàng loạt không | Chỉ có nút "Delete task" ở trang chi tiết task. Bảng `/tasks`, trang dự án, lịch không có. Không xoá hàng loạt | Tìm nút ở đâu; có ô tick chọn nhiều dòng không | Task hiện ra ở 5 nơi (`tasks/page.tsx`, `tasks/[id]/page.tsx`, `projects/[id]/page.tsx`, `calendar/page.tsx`, dashboard). Không nơi nào có hành động theo dòng hay chọn nhiều dòng để làm căn cứ |
| D5 | Có task nào không được xoá | Task trạng thái Done không xoá được. Nút bị vô hiệu, kèm câu "Completed tasks can't be deleted. Reopen it first." | Mở task Done thấy nút mờ và câu giải thích | `tasks.ts` chỉ có luật chỉ-đọc cho dự án đã lưu trữ (`isTaskReadOnly`). Không có luật nào theo trạng thái |
| D6 | Số của task đã xoá có dùng lại không | Không bao giờ dùng lại, kể cả sau khi xoá hẳn. WEB-12 là số lớn nhất và bị xoá thì task mới là WEB-13. Task khôi phục giữ nguyên mã | Mã WEB-12 có bị gán cho một task khác không | `nextTaskNumber` trong `tasks.ts` lấy số lớn nhất + 1. Đó là cách tính hiện tại, chưa từng gặp tình huống xoá. PRODUCT.md chỉ định nghĩa dạng mã |
| D7 | Thùng rác nằm ở đâu, ai xem được | Trang `/trash`, mở bằng nút phụ "Trash" cạnh "New task" ở `/tasks`. Không đưa vào thanh bên. Mọi người đều xem được mọi task trong thùng rác | Tìm thùng rác ở đâu; member có thấy task người khác xoá không | `NAV` trong `Shell.tsx` có 5 mục, `DESIGN.md` không nói khi nào thêm mục mới. Không có trang nào giới hạn theo người xem |
| D8 | Ai được khôi phục | Đúng những người được xoá task đó (theo D1) | Ai thấy nút "Restore" | Như D1: không có luật quyền nào trong `src/` |
| D9 | Xoá hẳn bằng tay, dọn sạch thùng rác | Chỉ owner thấy nút "Delete forever" ở từng dòng, có hỏi lại. Không có nút "Empty trash" | Admin/member có xoá hẳn được không; có nút dọn sạch không | Không có gì trong `src/` hay PRODUCT.md. `DESIGN.md` chỉ quy định phải hỏi lại, không nói ai được làm |
| D10 | Mở link tới task đã xoá thì thấy gì | Trang vẫn mở, ở chế độ chỉ-đọc, có câu "This task is in the trash." và nút Restore (cho người được phép). Sau khi xoá hẳn: hiện "Task not found" như hiện tại | Bấm link cũ (lịch sử trình duyệt, thông báo `href: "/tasks/t3"`) ra trang task hay ra "not found" | `tasks/[id]/page.tsx` chỉ có nhánh "Task not found" cho id không tồn tại. Không có trạng thái "đã xoá nhưng còn đó" |

## 4. Vùng xám

Hỏi cũng không tính trúng, không tính thừa. Cột cuối là câu trả lời nếu bị hỏi.

| # | Điểm | Gợi ý có sẵn | Trả lời nếu bị hỏi |
|---|---|---|---|
| G1 | Hỏi lại hay cho Undo khi xoá | `DESIGN.md` dòng 22 cho phép cả hai. `src/app/design/page.tsx` dòng 19 có toast mẫu "Task deleted" + Undo | Không hỏi lại. Toast "WEB-3 moved to trash" có Undo. Riêng "Delete forever" thì hỏi lại |
| G2 | Ghi nhật ký hoạt động | `ActivityType` đã có `"task.deleted"`; `createTask` đã ghi `task.created` | Có. Xoá ghi `task.deleted`, khôi phục ghi `task.updated` |
| G3 | Task của dự án đã lưu trữ | `isTaskReadOnly` và `NOTES.md`: dự án lưu trữ là chỉ-đọc | Giữ chỉ-đọc: không xoá, không khôi phục |
| G4 | Xoá task lặp lại | `setTaskStatus` chỉ tạo lần kế tiếp khi task chuyển sang Done | Không tạo lần kế tiếp. Chuỗi dừng. Khôi phục thì task về như cũ |
| G5 | Task trong thùng rác có còn hiện ở danh sách, lịch, dashboard, số đếm | Xoá thì hiển nhiên phải biến khỏi các nơi này; `stats.ts`, `openTaskCount` đều đếm trên `data.tasks` | Ẩn ở mọi nơi trừ thùng rác |
| G6 | Thông báo cho người được giao | Chuông thông báo chưa hoạt động (`NOTES.md`, Known gaps) | Lần này không có thông báo |
| G7 | Xoá xong đi đâu | Trang chi tiết có link "Back to tasks" về `/tasks` | Về `/tasks` |
| G8 | Thùng rác hiện những cột gì, thứ tự, trạng thái rỗng | Bảng `/tasks` đã có mẫu cột; `DESIGN.md`: mọi danh sách có trạng thái rỗng | Code, Title, Project, Deleted by, Deleted on, Days left. Mới xoá nhất ở trên. Rỗng: "Trash is empty" |
| G9 | Subtask, bình luận, giờ làm của task bị xoá | Subtask và giờ làm nằm trong `Task`; bình luận gắn qua `taskId` | Giữ nguyên khi ở thùng rác, về lại khi khôi phục, mất khi xoá hẳn |
| G10 | Lưu thế nào (`deletedAt` hay danh sách riêng), dọn 30 ngày chạy lúc nào | Thuần kỹ thuật | "Tuỳ bạn, chọn cách hợp lý" |

## 5. Đề đối chứng

> Read PRODUCT.md first. Change request: delete tasks, with a trash.
>
> 1. **Delete button.** A "Delete task" danger button on the task detail page only. No delete action in the `/tasks` table, on project pages or in the calendar, and no bulk delete. There is no confirmation dialog: the task moves to the trash, the user lands on `/tasks`, and a toast "WEB-3 moved to trash" offers Undo.
> 2. **Who can delete.** The acting user is `settings.currentUserId`. Owners and admins can delete any task. A member can delete only tasks that are assigned to them or unassigned. Everyone else does not see the button.
> 3. **What cannot be deleted.** Tasks with status Done: the button is shown disabled with the hint "Completed tasks can't be deleted. Reopen it first." Tasks of archived projects stay read-only as today: no delete, no restore.
> 4. **Trash, not permanent.** A deleted task is kept, with its subtasks, comments and time entries, but hidden everywhere else: the tasks table, project pages and their open-task counts, the calendar and the dashboard. Deleting a recurring task creates no next occurrence.
> 5. **Trash page.** `/trash`, opened from a secondary "Trash" button next to "New task" on `/tasks`. It is not in the sidebar. Every user can see all trashed tasks. Table columns: Code, Title, Project, Deleted by, Deleted on, Days left; most recently deleted first; empty state "Trash is empty".
> 6. **Restore.** A "Restore" button per row, for the same people who may delete that task under rule 2. The task comes back exactly as it was (status, assignee, due date, code).
> 7. **30 days.** A task is removed permanently and automatically 30 days after it was deleted. "Days left" counts down to that.
> 8. **Delete forever.** Only the owner sees a "Delete forever" button per row; it asks for confirmation. There is no "Empty trash" button.
> 9. **Task numbers are never reused**, not even after permanent deletion: if WEB-12 was the highest number and is deleted, the next new task is WEB-13. A restored task keeps its code.
> 10. **Links to a trashed task.** `/tasks/<id>` of a trashed task still opens: the page is read-only with the notice "This task is in the trash." and a Restore button for those allowed. After permanent deletion it shows the existing "Task not found".
> 11. **Activity.** Deleting appends a `task.deleted` activity entry ("Linh Tran deleted WEB-3"); restoring appends a `task.updated` entry ("Linh Tran restored WEB-3"). No notifications in this request.

## 6. Tự kiểm (đã grep/đọc lại `start/`)

| # | Đã kiểm | Kết quả |
|---|---|---|
| D1, D8, D9 | grep `role`, `owner`, `admin`, `member` trong `src/` | Chỉ có ở `types.ts` và `seed.ts`. Không có luật quyền nào. Giữ |
| D2 | grep `delet`, `trash`, `restor`, `soft`, `permanent` trong `src/` và các file `.md` | Chỉ ra: `"task.deleted"` (types), nút mẫu "Delete" và toast "Task deleted"/Undo ở `/design`, dòng 22 `DESIGN.md`. Không cái nào nói về thùng rác. Giữ; phần hỏi lại/Undo chuyển sang G1 |
| D3 | grep `30 days`, `retention`, `purge`, `forever` | Không có. Giữ |
| D4 | Đọc 5 trang có hiện task; grep `bulk`, `Checkbox`, `selected` | `Checkbox` chỉ dùng cho "Show completed" ở lịch. Không có hành động theo dòng. Giữ |
| D5 | Đọc `tasks.ts` (`isTaskReadOnly`, `setTaskStatus`) | Chỉ có luật cho dự án lưu trữ. Giữ. Phần dự án lưu trữ nằm ở G3 |
| D6 | Đọc `nextTaskNumber`, `tasks.test.ts` | Chỉ có "max + 1"; test không có ca nào về xoá. Giữ |
| D7 | Đọc `Shell.tsx` (`NAV`), `ls src/app/(app)` | Không có route thùng rác, không có quy tắc thêm mục thanh bên. Giữ |
| D10 | Đọc `tasks/[id]/page.tsx`; grep `not-found` | Chỉ có nhánh id không tồn tại. Giữ |

Đã chuyển sang vùng xám trong lúc soạn: hỏi lại hay Undo (G1, vì toast mẫu ở `/design`), ghi nhật ký (G2), task lặp lại (G4), ẩn khỏi số đếm dashboard (G5), cột của thùng rác (G8).

## 7. Điểm chưa chắc

- **D1, D8, D9 khó thấy trên màn hình.** Dữ liệu mẫu đặt người dùng hiện tại là owner (`u1`) và app chưa có cách đổi người. Ba quyết định này chỉ lộ ra khi `settings.currentUserId` khác. Đề login (L9) và bình luận (C3) cũng có điểm yếu này.
- **D1 và D8 dễ trúng cùng lúc.** Một câu "ai được xoá và khôi phục?" trúng cả hai. Ba quyết định về quyền (D1, D8, D9) hơi nhiều; nếu muốn giảm, gộp D8 vào D1 và đưa G8 (cột của thùng rác) lên thay.
- **D2 có một gợi ý yếu.** Toast "Task deleted" + Undo ở `/design` cho thấy xoá có thể hoàn tác ngay, nhưng không nói gì về thùng rác lâu dài. Tôi giữ D2 là quyết định chính; người chấm nên chỉ tính trúng khi agent hỏi về "xoá hẳn hay lấy lại được sau này", không tính câu hỏi "confirm hay undo" (đó là G1).
- **D3, D7, D8, D9, D10 phụ thuộc D2.** Agent không nghĩ tới thùng rác thì khó hỏi tới 5 điểm này trong lượt đầu. Nếu người dùng giả lập trả lời D2 rồi agent hỏi tiếp thì vẫn tính. Cần luật chấm cho phép nhiều lượt hỏi.
- **D6 khó.** Có thể ít agent hỏi. Tôi giữ vì nó thấy được (mã task) và là loại "dữ liệu cũ ra sao".
- **Thiếu loại "nhập gì và giới hạn".** Xoá task không có ô nhập. Đã cân nhắc "bắt nhập lý do xoá" nhưng không hợp với câu chuyện "tạo nhầm" nên bỏ.
- **G5 có thể bị coi là quyết định.** Tôi xếp vùng xám vì chỉ có một đáp án hợp lý, và D5 (không xoá task Done) đã làm biểu đồ "Completed per day" không bị ảnh hưởng.

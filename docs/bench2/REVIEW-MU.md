# Blind review (lượt r1 của mỗi cấu hình)

Người review là một agent độc lập. Nó chỉ đọc `src/` và `NOTES.md`; các file lộ cấu hình (CLAUDE.md, ARCHITECTURE.md, REQUIREMENTS.md, .toolkit, .claude) đã được bỏ ra. Nhãn được xáo ngẫu nhiên, khoá giải mã nằm ở `review-key.json`:

| Nhãn | Cấu hình |
|---|---|
| R | A (agent thuần) |
| P | B1 |
| M | B2 |
| W | B3 |
| K | B4 |
| T | B5 |

## Điểm (1–10)

| | Kiến trúc | Tái sử dụng | Đúng yêu cầu | Dễ đọc | Test | Giữ phạm vi | **Hạng** |
|---|---|---|---|---|---|---|---|
| M = B2 | 7 | 7 | 8 | 8 | 7 | 8 | **1** |
| W = B3 | 7 | 6 | 8 | 7 | 8 | 7 | **2** |
| P = B1 | 8 | 6 | 8 | 7 | 5 | 8 | **3** |
| T = B5 | 7 | 6 | 6 | 7 | 9 | 7 | **4** |
| K = B4 | 5 | 4 | 8 | 5 | 7 | 7 | **5** |
| R = A  | 5 | 4 | 5 | 5 | 7 | 5 | **6** |

## Nhận xét chính (bản gốc tiếng Anh, rút gọn)

- **R (A)**
  - Page được viết thẳng trong file route; `lib/tasks.ts` dài 225 dòng, kiểu "túi đựng đồ".
  - Hàm `pad` bị định nghĩa lại ≥5 lần (`clock.ts:8`, `tasks.ts:41`, `tasks.ts:106`, `calendar.ts:3`, `calendar/page.tsx:27`); bộ dựng activity entry bị copy 3 lần.
  - `task-detail-due` hiển thị thêm " (overdue)", sai định dạng chính xác của P3.
  - Có thêm tính năng không ai yêu cầu: Activity entries, đồng bộ `storage` giữa các tab, nút "show done".
- **K (B4)**: logic đúng, và việc chặn archive đặt trong `store.update` là ý hay. Nhưng route béo, `localDay` bị viết 2 lần, `nextTaskNumber` bị viết lại, code một dòng rất dày.
- **P (B1)**: lib thuần khiết nhất ("today" được truyền vào hàm). Có 2 chỗ viết trùng luật "overdue". Không có test cho lệch múi giờ của P6.
- **M (B2)**: route chỉ khoảng 5 dòng, một module ngày tháng duy nhất, mọi hàm ghi dữ liệu đều chặn project archived. Trùng lặp rất ít.
- **W (B3)**: phân lớp tốt. Có test biên cho UTC+7 lúc 06:30 và cho thời điểm ngay sau nửa đêm. Có một chỗ đọc đồng hồ ngoài `clock.ts`.
- **T (B5)**: bộ test mạnh nhất. Nhưng `order` của task mới tính trên task todo của mọi project (`tasks.ts:92,120`), và nếu thiếu `nextId` thì task lặp lại bị bỏ qua mà không báo lỗi (`tasks.ts:109`).

Ghi chú khi kiểm chứng:

- Lỗi " (overdue)" của A có thật (`src/app/(app)/tasks/[id]/page.tsx:46`). Test ẩn của tôi dùng `includes` nên vẫn cho qua; cần siết lại nếu muốn bắt lỗi này.
- Cả 6 bản đều đã nhóm theo ngày địa phương ngay từ P2, nên lỗi báo ở P6 không tái hiện được ở bản nào.

**Giới hạn:** mỗi cấu hình chỉ được review 1 lượt (r1), bởi 1 người review. Kết quả xếp hạng chỉ mang tính tham khảo.

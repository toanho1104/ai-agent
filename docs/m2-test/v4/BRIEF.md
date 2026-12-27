# Nhiệm vụ: so hai cấu hình của lệnh tra M2 — "không hook" và "in một lần"

Bạn làm việc tự chủ, không ai trả lời giữa chừng.

## Giới hạn cứng
- **Trần tiền `claude -p`: 8 USD.** Sổ cộng dồn `logs/spend-*.json` (mỗi tiến trình song song một file; với `--resume` thì `total_cost_usd` là luỹ kế cả phiên, đừng cộng trùng).
- **Hạn chót: 2 giờ kể từ lúc bắt đầu.**
- Chỉ ghi trong `/home/user/bench2/m2v4/`. Không sửa thư mục khác, không commit, không push. Chỉ dừng tiến trình của bạn theo PID; không pkill/killall; không `rm -rf` với biến shell. Không quá 4 `claude -p` cùng lúc. Lượt 429 là hỏng, không tính.
- **Không sửa mã lệnh tra.** Đây là bài so sánh, không phải vòng tối ưu.

## Hai cấu hình (cùng một mã `find.cjs` ở `/home/user/bench2/m2v3/plugin/`)
- **A – không hook:** cài bằng `init --no-hook`. Lệnh tra không biết phiên, nên lần nào không khớp chắc cũng in danh sách tên (dạng gọn).
- **B – in một lần:** cài mặc định, có hook SessionStart im lặng. Danh sách tên và luật đặt file chỉ in lần đầu mỗi phiên; lần sau chỉ in tên chưa in.
Đọc `/home/user/bench2/m2v3/KET-QUA-M2-V3.md` và `GHI-CHU-TRIEN-KHAI-M2-V3.md`; dùng lại app, nhiệm vụ, bộ chạy `go.py`, bộ chấm ở `/home/user/bench2/m2v3/` (chép sang). Trước khi tốn tiền, kiểm ngoài phiên rằng A thật sự in lại danh sách ở lần gọi thứ hai và B thì không.

## Câu hỏi cần trả lời
1. **Chất lượng (ưu tiên số một):** A có dùng lại đúng hàm nhiều hơn B không, nhất là ở **yêu cầu thứ hai và thứ ba trong cùng phiên** với hàm tên khó đoán (ca `tally` đã trượt ở B: 2/3). Đây là ô quyết định: **ít nhất 8 phiên mỗi cấu hình** cho ca hàm-tên-khó-ở-yêu-cầu-sau; nên có 2–3 nhiệm vụ khác nhau kiểu này (soạn thêm nếu thiếu, chốt đáp án trước khi chạy), không chỉ `tally`.
2. Vi phạm kiến trúc, test ẩn, `tsc` + test có sẵn: có khác nhau không.
3. **Token:** kết quả tra mỗi lần, mỗi yêu cầu, mỗi phiên; số lần danh sách tên được in mỗi phiên; nạp cố định; tổng token đầu vào (gồm cache); USD mỗi yêu cầu.
4. **Thời gian:** giây mỗi yêu cầu; ms mỗi lần lệnh chạy.
5. Gọi thừa: 2 phiên sửa chữ/kiểu mỗi cấu hình.
Chạy A và B xen kẽ cùng lúc để nhiễu theo giờ như nhau. Mỗi lượt "viết lại hàm" phải đọc tay diff để chắc không chấm oan.

## Sản phẩm (tiếng Việt, câu ngắn; viết từ đầu, cập nhật dần, đầu file ghi đang ở bước nào)
- `/home/user/bench2/m2v4/KET-QUA-M2-V4.md`: kết luận trước (nên chọn A hay B, độ chắc tới đâu); bảng A so B theo thứ tự chất lượng → token → thời gian, kèm số lượt; riêng ô yêu-cầu-sau-trong-phiên; điều chưa chắc.
- `tasks/`, `tools/`, `results/`, `logs/`.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

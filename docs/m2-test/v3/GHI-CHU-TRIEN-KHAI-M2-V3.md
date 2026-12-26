# Ghi chú triển khai M2, đợt 3 (theo kết quả đo đêm 26/12/2026)

Số liệu và giới hạn: `KET-QUA-M2-V3.md`. Bản mẫu: `plugin/` (`scripts/find.cjs`, `scripts/session.cjs`, `scripts/init.cjs`, `templates/`).

## Chọn bản nào

- **Dùng `plugin/` (bản chốt).** So với bản đợt trước: chất lượng ngang trên bộ dev, token kết quả tra giảm khoảng một nửa trong phiên nhiều yêu cầu, tiền và thời gian không đổi.
- **Biết trước một rủi ro:** trên bộ kiểm, 1/4 lượt nhiệm vụ `tally` (yêu cầu thứ hai trong phiên) agent viết hàm mới, vì tên hàm đã in ở yêu cầu trước và không in lại. Bản cũ 3/3. Chưa đủ lượt để kết luận.
- **Nếu đặt chất lượng tuyệt đối lên trên token:** cài với `init --no-hook`. Không có hook thì lệnh tra không biết phiên, và lần nào cũng in danh sách (dạng từng phần, khoảng 4.300 ký tự thay vì 6.000). Cấu hình này chưa đo riêng trong phiên; đầu ra của nó giống lần tra đầu tiên của bản chốt.

## Bản thật phải làm gì

1. **Lệnh tra sống `find.cjs`**, `init` chép vào `.toolkit/`. Mỗi lần gọi đọc lại code (0,3–0,5 giây trên 101 file). Không có file danh mục.
   - `node .toolkit/find.cjs <từ>`: 6 hàm khớp nhất, trong đó tối đa 3 chỗ dành cho hàm tiện ích chung. Rồi tới danh sách tên, rồi luật đặt file.
   - `--uses <tên>`: mọi nơi dùng trong cả dự án; hàm mà giá trị đi tiếp qua; hàm cùng chủ đề; **hàm đọc/ghi chuỗi cùng dạng**; **file không phải code có nhắc tên**.
   - `--all`: toàn bộ danh sách tên. `--where`: bảng kiến trúc đầy đủ.
2. **Tìm theo từ đồng nghĩa.** Bảng 52 nhóm từ tiếng Anh chung, nằm đầu `find.cjs` (hằng `SYN`). Dự án có từ riêng thì thêm nhóm vào đó.
3. **Danh sách tên in từng phần:** mọi hàm tiện ích chung (chữ ký không dùng kiểu dữ liệu của dự án) + các file khớp từ khoá + phần còn lại gộp "thư mục: số hàm".
4. **Mỗi tên chỉ in một lần mỗi phiên.** Lần tra sau chỉ in tên chưa in của các file khớp câu hỏi mới; nếu không có gì mới thì in một dòng nhắc kèm cách in lại (`--all`).
5. **Luật đặt file (5 dòng) in một lần mỗi phiên**, lần sau một dòng trỏ tới `--where`.
6. **Hook im lặng `session.cjs`** (`init` ghi vào `.claude/settings.json`, gộp với cấu hình có sẵn). Không in gì, không thêm token. Nó chỉ ghi `.toolkit/state/session.json` và xoá dấu "đã in" (`shown.json`) khi:
   - phiên mới, `/clear`, sau compact (`SessionStart` với nguồn khác `resume`), trước compact (`PreCompact`);
   - sắp chạy subagent (`PreToolUse` cho công cụ `Task|Agent`) và khi subagent dừng (`SubagentStop`).
7. **Hai dòng chỉ dẫn** (`templates/claude-block.md`): ghi vào `CLAUDE.md` nếu dự án có; nếu chỉ có `AGENTS.md` thì ghi vào `AGENTS.md`; nếu không có gì thì tạo `CLAUDE.md`.
8. **`.toolkit/architecture.md`**: như đợt trước (phần ngắn in kèm lệnh tra, bảng đầy đủ cho `--where`), nội dung riêng từng dự án.

## Điều bắt buộc, rút từ lỗi thật của đợt này

1. **Ranh giới subagent phải xoá dấu "đã in".** Bản R3 không làm: subagent chỉ nhận dòng nhắc. 3/4 lượt nó phải gọi thêm `--all`; 1/4 lượt nó viết lại hàm có sẵn. Sau khi sửa: 4/4 lượt subagent được in danh sách, dùng lại 6/6.
2. **Sau compact phải in lại.** Đã kiểm với `/compact` tay ở 3 phiên: lần tra kế tiếp in lại danh sách, dùng lại 9/9. Chưa kiểm với compact tự động thật.
3. **Luật "khớp chắc" (bỏ danh sách tên) chỉ được dựa vào TÊN hàm.** Luật cũ tính cả mô tả: câu tra "task list" khớp mô tả của một component không liên quan, danh sách bị bỏ, agent viết lại `partition`. Lỗi này có từ bản đợt trước.
4. **Đừng rút ngắn câu "Skip for questions and text-only or style-only edits".** Bản ngắn ("Not for questions or text/style-only edits") làm agent gọi lệnh tra khi chỉ đổi kiểu nút: 2/3 lượt (bản dài 0/5). Mỗi lượt thừa khoảng 1.050 token, gấp nhiều lần phần tiết kiệm.
5. **Đừng tạo `CLAUDE.md` chỉ để nhập `AGENTS.md`.** Lớp bọc tốn khoảng 60 token mỗi phiên. Ghi thẳng vào `AGENTS.md`: nạp cố định +214 → +155, agent vẫn gọi lệnh tra 35/35.
6. **Không có hook thì phải quay về in đầy đủ.** `find.cjs` chỉ giấu tên khi đọc được mã phiên. In hai lần thì rẻ; giấu tên với người chưa thấy thì đắt.

## Việc nên làm tiếp (chưa đo)

1. **Nhắc lại hàm tiện ích khớp từ đồng nghĩa.** Khi danh sách không in lại, thêm một dòng "cũng khớp theo từ khác: `tally`, …" cho các hàm tiện ích khớp câu hỏi bằng từ đồng nghĩa mà chưa vào 6 kết quả đầu. Đây là đúng chỗ bản chốt trượt. Ước 20–40 token mỗi lần tra. Phải đo trên nhiệm vụ `tally` trong phiên (ít nhất 8 lượt mỗi bản) trước khi tin.
2. **Xếp hạng:** hàm tiện ích có chữ khớp nguyên văn (`countNoun`, `wordCount`) đang đứng trên hàm khớp bằng từ đồng nghĩa (`tally`). `quarterLabel` bị đẩy khỏi 6 kết quả đầu ở 2 câu tra của bộ kiểm.
3. **`--uses` vẫn sót chỗ dùng đi qua khoá chuỗi** (`metricValue('cycle')`): 2 chỗ ở nhiệm vụ M8. Test ẩn vẫn qua vì agent tự dò thêm.
4. **Nạp cố định dưới 100 token: chưa có cách.** Hai dòng đã khoảng 110 token. Hướng còn lại là bỏ dòng thứ hai (`--uses`) và để dòng đầu trỏ tới nó; chưa thử, rủi ro là agent thôi gọi `--uses`.
5. Hai phiên cùng lúc trong một thư mục: kiểm xem `TOOLKIT_SESSION` (hook ghi qua `CLAUDE_ENV_FILE`) có tới lệnh Bash không. Nếu không, hai phiên dùng chung dấu "đã in" và một bên có thể chỉ nhận dòng nhắc.

## Bẫy của bộ chạy thử

- Với `--resume`, `total_cost_usd` là số luỹ kế cả phiên. Chi phí một yêu cầu = hiệu với yêu cầu trước.
- Mẫu chấm "đã dùng hàm X" phải nhận cả `[...X(`. Mẫu "viết lại" không được bắt các `.filter(` vô can. Đọc tay mọi lượt bị chấm "viết lại".
- Đừng chạy việc nặng khác trên máy khi đang đo thời gian.
- Chấm từng yêu cầu trong phiên: commit trong thư mục chạy tạm sau mỗi yêu cầu rồi chấm diff kế tiếp.

## Thư mục

- `plugin/`: bản chốt. `plugin-r0..r6/`, `plugin-r6b/`: từng vòng (r0 = bản đợt trước, chỉ thêm ghi sổ).
- `tools/replay.py`, `sessreplay.py`, `usescover.py`: ba phép thử miễn phí, chạy trước mỗi lần đổi lệnh tra.
- `tasks/replay-queries-*.json`: 168 câu tra thật của agent trên bộ dev, 49 trên bộ kiểm.

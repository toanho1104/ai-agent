# Nhiệm vụ: tối ưu lệnh tra cứu M2 qua 6 vòng đo, ưu tiên chất lượng code rồi mới tới token

Bạn làm việc tự chủ suốt đêm, không ai trả lời câu hỏi giữa chừng.

## Giới hạn cứng
- **Trần tiền `claude -p`: 20 USD.** Sổ cộng dồn sau mỗi lượt ở `logs/spend-*.json` (mỗi tiến trình song song một file riêng; không ghi đè).
- **Hạn chót: 5 giờ kể từ lúc bắt đầu** (`date -u`, ghi vào đầu file kết quả).
- Chỉ ghi trong `/home/user/bench2/m2v3/`. KHÔNG sửa thư mục khác trong `/home/user/bench2/` và repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do bạn khởi chạy, theo PID. Không pkill/killall. Không `rm -rf` với biến shell.
- Không quá 4 lượt `claude -p` cùng lúc. Lượt báo hết hạn mức (429) là hỏng, không tính, kể cả khi báo "success".
- Không dùng maestrokit làm tham chiếu. Báo cáo trung thực, kể cả số xấu.

## Bối cảnh (đọc trước)
- M2 đã chốt hướng "agent tự gọi khi cần": `/home/user/bench2/m2v2/plugin-v3/` (`scripts/find.cjs`, `scripts/init.cjs`, `templates/`), ghi chú `/home/user/bench2/m2v2/GHI-CHU-TRIEN-KHAI-M2-V2.md`, kết quả `/home/user/bench2/m2v2/KET-QUA-M2-V2.md`, bài compact `/home/user/ai-agent/docs/m2-test/compact/KET-QUA-M2-COMPACT.md`.
- App lớn `/home/user/bench2/m2v2/app-large/` (101 file, 229 export), nhiệm vụ + test ẩn `m2v2/tasks/`, bộ chạy + chấm `m2v2/tools/`. Thêm 8 nhiệm vụ ở `/home/user/bench2/m3test/tasks/`. Chép sang thư mục của bạn rồi dùng.
- Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N`.
- Nhiễu tự nhiên lớn: chênh dưới 1 điểm giữa hai ô 4 lượt không có nghĩa. Mỗi ô quyết định ít nhất 4 lượt.

## Vấn đề người dùng nêu
Người dùng lo lệnh tra nạp lặp vào context. Hiện trạng: khi không hàm nào khớp hết từ khoá, lệnh in thêm danh sách tên mọi export (tới 4.200 ký tự, khoảng 1.000 token); gọi 3 lần trong phiên thì phần này có thể vào context 3 lần. Trung bình 1.400–1.800 token kết quả tra mỗi nhiệm vụ, 1–3 lần gọi.
Điểm yếu khác đã biết: hàm tên khó đoán bị sót (tìm "truncate text" không ra `clip` trong 6 kết quả đầu; `tally` 0/2); `--uses` sót chỗ dùng theo chuỗi ví dụ trong JSDoc / file ngoài `src`; nạp cố định 216 token.

## Thứ tự ưu tiên (người dùng nói rõ)
1. **Chất lượng code trước:** dùng lại đúng hàm có sẵn, không viết trùng; đặt code đúng kiến trúc; sửa hàm dùng chung không làm hỏng chỗ khác (test ẩn); `tsc` và test có sẵn qua.
2. **Rồi mới tới token:** token kết quả tra mỗi lần và mỗi nhiệm vụ, token lặp trong phiên, nạp cố định, tổng token đầu vào, USD.
3. **Đo cả thời gian:** giây mỗi nhiệm vụ (toàn lượt) và mili giây mỗi lần lệnh tra chạy.
Một thay đổi giảm token mà làm chất lượng tụt thì KHÔNG giữ.

## Cách làm: đúng 6 vòng
- **Vòng 0 (mốc):** đo bản plugin-v3 hiện tại và agent thuần (P0) trên bộ dev và bộ kiểm để có số so. Dùng lại số cũ của m2v2 chỉ khi cùng nhiệm vụ, cùng cách chấm; nếu không thì đo lại.
- **Vòng 1→6:** mỗi vòng: nêu giả thuyết → sửa lệnh/2 dòng `CLAUDE.md` → thử ngoài phiên (miễn phí) → đo trên bộ dev → tự đánh giá → giữ hoặc bỏ, ghi lý do. Lưu mỗi bản ở `plugin-r1/` … `plugin-r6/`.
- **Bộ kiểm giữ kín:** chỉ chạy ở vòng 0 và vòng cuối (bản chốt), không dùng để chỉnh.
- Ý tưởng nên thử (bạn tự xếp thứ tự và thêm ý của mình): danh sách tên chỉ in lần đầu trong phiên, lần sau một dòng nhắc (cần dấu mốc phiên; phải kiểm sau compact phần đã in có mất không và lệnh có in lại được không); thu nhỏ danh sách tên (chỉ thư mục dùng chung, bỏ tham số, gộp theo thư mục); tìm theo mô tả JSDoc và từ đồng nghĩa/gốc từ (truncate≈shorten≈clip, count≈tally) để hàm đúng vào top 6 và không cần in danh sách; dòng luật kiến trúc chỉ in lần đầu; `--uses` khớp chuỗi ví dụ JSDoc và file ngoài `src`; rút nạp cố định dưới 100 token mà agent vẫn gọi.
- **Phải có nhiệm vụ nhiều lần tra trong một phiên** (một phiên 2–3 yêu cầu nối tiếp bằng `--resume`, hoặc một nhiệm vụ cần 3 phần logic) vì đó là chỗ nạp lặp xảy ra. Thêm nhiệm vụ hàm tên khó đoán. Thêm vài phiên trò chuyện/sửa chữ để chắc lệnh không bị gọi thừa. Một ô kiểm sau auto-compact cho bản chốt nếu còn tiền (cách ép compact: xem bài compact).
- Câu chữ lệnh in ra và 2 dòng `CLAUDE.md`: chung cho mọi dự án JS/TS, không chứa tên hàm hay nội dung nhiệm vụ thử.

## Phải ghi cho mỗi vòng (bảng, một dòng mỗi bản)
Dùng lại đúng hàm (x/y) · vi phạm kiến trúc mới (x/y) · test ẩn qua (x/y) · `tsc`+test có sẵn (x/y) · tỉ lệ lượt có gọi lệnh tra khi cần · số lần gọi mỗi nhiệm vụ · token kết quả tra mỗi lần và mỗi nhiệm vụ · token lặp (danh sách tên in mấy lần mỗi phiên) · nạp cố định · tổng token đầu vào (gồm cache) · số lượt gọi API · USD mỗi lượt · giây mỗi nhiệm vụ · ms mỗi lần lệnh chạy · số lượt đo.
Token kết quả tra: đếm từ nội dung tool_result trong log (ký tự/4 nếu không có số thật, ghi rõ cách đếm).

## Sản phẩm (tiếng Việt, câu ngắn; viết ngay từ đầu, cập nhật sau mỗi vòng, đầu file ghi "đang ở vòng nào, việc kế tiếp")
- `/home/user/bench2/m2v3/KET-QUA-M2-V3.md`: kết luận trước (bản chốt là gì, hơn bản cũ ở đâu, kém ở đâu); bảng 6 vòng + mốc; từng vòng: giả thuyết, thay đổi, số, giữ/bỏ; bộ kiểm: bản cũ vs bản chốt vs agent thuần; điều chưa chắc.
- `/home/user/bench2/m2v3/GHI-CHU-TRIEN-KHAI-M2-V3.md`: bản thật phải làm gì.
- `/home/user/bench2/m2v3/plugin/`: bản chốt. `plugin-r1..r6/`, `tasks/`, `tools/`, `results/`, `logs/`.
- Tin nhắn cuối: tóm tắt ngắn theo đúng thứ tự chất lượng → token → thời gian, tổng chi, đường dẫn.

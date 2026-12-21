# Nhiệm vụ: cải tiến M1 (làm rõ yêu cầu) qua 3 vòng lặp, với bài test quy mô lớn hơn

Bạn làm việc tự chủ, không ai trả lời câu hỏi giữa chừng. Người dùng yêu cầu: tăng quy mô bài test cho kết quả chuẩn hơn → tìm giải pháp trên bài test → cải tiến → test tiếp; đúng **3 vòng lặp**.

## Giới hạn cứng
- **Trần tiền `claude -p`: 25 USD** (agent, chấm, giả lập). Chia trước: khoảng 8 USD mỗi vòng, giữ 1 USD dự phòng. Ghi sổ sau mỗi lượt vào `logs/spend.json` (cộng dồn, không ghi đè; mỗi bộ chạy một file sổ riêng nếu chạy song song).
- **Hạn chót: 06:00 UTC ngày 2026-12-22.** Kiểm `date -u` trước mỗi vòng.
- Thư mục làm việc: `/home/user/bench2/m1v5/`. Chỉ ghi ở đây.
- KHÔNG sửa: `/home/user/bench2/m1test`, `/home/user/bench2/r2test`, `/home/user/bench2/m2test`, `/home/user/bench2/m2v2`, `/home/user/bench2/toolkit`, repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không pkill/killall. Không dùng `rm -rf` với biến shell chưa kiểm; dùng đường dẫn đầy đủ.
- Không dùng maestrokit làm tham chiếu.
- Một agent khác chạy song song ở `/home/user/bench2/m2v2` và cũng gọi `claude -p`. Đừng chạy quá 4 lượt `claude -p` cùng lúc.
- Đĩa còn khoảng 21 GB: dùng lại `node_modules` bằng hardlink/symlink, dọn thư mục chạy của chính bạn khi không cần.
- Nếu `claude -p` báo hết hạn mức (rate limit, 429): lượt đó là hỏng, không tính vào bảng; chờ rồi thử lại, đừng coi là kết quả.
- Báo cáo trung thực: lượt hỏng, số xấu, điều chưa kiểm đều phải ghi.

## Bối cảnh (đọc trước, theo thứ tự)
1. `/home/user/ai-agent/docs/design/TIEN-DO.md` mục 3 và 5b: thiết kế M1 đã chốt, kết quả 4 vòng và đợt R2.
2. `/home/user/bench2/r2test/KET-QUA-R2.md` và `GHI-CHU-TRIEN-KHAI-R2.md`: cơ chế hiện tại, cái gì ăn, cái gì không.
3. `/home/user/bench2/r2test/plugin/` (= `plugin-g3`): **điểm xuất phát**. `plugin-b8/`: bản thay thế "đề rõ gần như không dừng". Chép sang `m1v5/` rồi sửa ở bản chép; lưu ảnh chụp `plugin-v1`, `plugin-v2`, `plugin-v3` sau mỗi vòng.
4. `/home/user/bench2/r2test/tools/` (`r2run.py`, `r2report.py`, `hooktest.sh`, `keys6.json`, `keys7.json`) và `/home/user/bench2/m1test/tools/keys.json`, `keys4.json`: bộ chạy, bộ chấm, đáp án 7 tính năng đã có. `/home/user/bench2/m1test/start/`: app TeamDesk làm điểm xuất phát mỗi lượt (chép ra, đừng sửa tại chỗ).
5. Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`. Chi phí lấy ở sự kiện `result` cuối; lượt bị ngắt thì ước theo token và ghi là ước tính.

## Ba yêu cầu của người dùng với M1 (không đổi)
- R1: yêu cầu mập mờ → làm rõ → người dùng xác nhận → viết spec (đặt trong skill `spec-<vùng>`) → code.
- R2: yêu cầu rõ → làm rõ những thứ chưa rõ → người dùng xác nhận → viết spec → code.
- R3: không phải thêm tính năng hay sửa lỗi (phân tích code, tìm thông tin, giả định) → trò chuyện bình thường, không tốn token vô nghĩa.

## Vấn đề còn tồn đọng (mục tiêu của 3 vòng)
1. **Đề nửa rõ trên tính năng lạ:** "theo dõi task" chỉ 2/5 và 2/5. Agent coi cả một nhóm quyết định là "đề đã nói" khi đề chỉ nói một phần.
2. **Dao động lớn:** cùng một skill cho 2/5 tới 5/5. Mỗi ô trước đây chỉ 1–2 lượt nên chưa kết luận được gì chắc.
3. Mục kỹ thuật lọt ra cho người dùng (4 trên 26 lượt; 2 mục do cụm "other open tabs" trong skill).
4. Hook nhắc agent viết lại danh sách ở 20/26 lượt (tốn token); agent kể chuyện "hook đang chặn" với người dùng.
5. Hai sửa hook cuối (g2, g3) chưa đo lại trên lượt thật.
6. Đề rõ vẫn dừng hỏi 5/5 lượt cuối (3–6 dòng). Người dùng chưa chọn giữa bản cuối và b8; cần số liệu đủ lượt để họ quyết.

## Bài test quy mô lớn (dựng ở vòng 1, giữ nguyên qua 3 vòng)
- **Bộ phát triển (được dùng để chỉnh):** các tính năng đã có đáp án.
- **Bộ kiểm (KHÔNG được dùng để chỉnh):** soạn thêm ít nhất 4 tính năng mới, khác loại nhau (ví dụ: nhập dữ liệu hàng loạt, phân quyền, lịch lặp lại, tìm kiếm/lọc, thông báo, tích hợp ngoài). Đáp án 10 quyết định cho mỗi tính năng, có 3 dạng đề (mơ hồ, nửa rõ nêu 5/10, rõ nêu 10/10), chốt và ghi ra file **trước khi chạy**. Nếu được, thêm 1 tính năng trên một app khác hẳn TeamDesk (ví dụ dùng `/home/user/bench2/base` hoặc một app nhỏ bạn tự dựng) để kiểm ngoài app quen.
- **Mỗi ô quyết định ít nhất 4 lượt** (tính năng × dạng đề × bản plugin). Báo trung bình, thấp nhất, cao nhất và số lượt đạt; đừng kết luận từ chênh lệch nhỏ hơn dao động giữa các lượt.
- **Mốc nhiễu:** ngay vòng 1 chạy cùng một cấu hình 6 lượt trên 2 ô để biết dao động tự nhiên là bao nhiêu.
- Chấm hai lần độc lập; ghi cả điểm chấm chặt. Người dùng giả lập bám đáp án nhưng diễn đạt tự nhiên. Kiểm tay ít nhất 10% lượt và ghi tỉ lệ người chấm sai.
- Mỗi vòng có nhóm không thụt lùi: trò chuyện ×3 (0 gọi skill, 0 chặn), sửa lỗi thật ×2, refactor ×2, và ít nhất 2 lượt chạy trọn tới code (code khớp spec, typecheck và test qua).
- Để tiết kiệm: ngắt lượt ở lần ghi `src/` đầu khi chỉ cần đo phần hỏi.

## Ba vòng
- **Vòng 1 – đo chuẩn:** dựng bài test, đo bản xuất phát và b8 trên bộ phát triển + mốc nhiễu. Kết quả: bảng chuẩn và danh sách lỗi xếp theo tần suất thật, có ví dụ trích từ log.
- **Vòng 2 – sửa:** đề ra giải pháp cho các lỗi đứng đầu (ưu tiên đổi quyền mặc định và vị trí bước hơn là thêm câu khuyên; thử ngoài phiên mọi thay đổi hook trước). Đo lại trên bộ phát triển. Chỉ giữ thay đổi nào thắng rõ hơn mức nhiễu.
- **Vòng 3 – kiểm:** chạy bản tốt nhất và bản xuất phát trên **bộ kiểm** (chưa từng dùng để chỉnh), đủ lượt. Không chỉnh skill sau khi đã chạy bộ kiểm. Nếu còn tiền thì thêm phép đo còn thiếu (đề tiếng Việt, subagent, yêu cầu thứ hai trên vùng đã có spec).

Chống học tủ: skill không chứa tên tính năng hay nội dung đáp án; câu chữ chung cho mọi dự án; skill dưới 4.500 ký tự.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc; viết ngay từ vòng 1, cập nhật sau mỗi vòng)
- `/home/user/bench2/m1v5/KET-QUA-M1-V5.md`: kết luận trước; bảng R1/R2/R3 với số lượt, trung bình, khoảng dao động; so bản xuất phát, b8, bản mới; nhật ký 3 vòng; vấn đề 1–6 ở trên: cái nào xong, cái nào chưa và vì sao; chi phí (USD từng vòng, token nạp mỗi lượt, token agent viết thêm, số lần hook chạy và chặn); điều chưa chắc.
- `/home/user/bench2/m1v5/GHI-CHU-TRIEN-KHAI-M1-V5.md`: bản thật phải làm gì.
- `/home/user/bench2/m1v5/plugin/`: bản đề xuất. `tools/`: bộ chạy, đáp án, đề.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

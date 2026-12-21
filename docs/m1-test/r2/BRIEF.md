# Nhiệm vụ: sửa cho đạt yêu cầu R2 của module M1 (làm rõ yêu cầu)

Bạn làm việc tự chủ: tự dựng giả lập, tự đo, tự đề ra giải pháp, lặp tới khi đạt tiêu chí hoặc chạm giới hạn. Không ai trả lời câu hỏi giữa chừng.

## Giới hạn cứng
- **Hạn chót: 21:00 UTC ngày 2026-12-21** (04:00 sáng giờ Việt Nam). Kiểm `date -u` trước mỗi vòng. Tới 20:30 UTC thì không mở vòng mới, chỉ viết báo cáo.
- **Trần tiền `claude -p`: 12 USD** (cả agent, chấm, giả lập). Ghi sổ chi sau mỗi lượt vào `logs/spend.json`.
- Thư mục làm việc: `/home/user/bench2/r2test/`. Chỉ ghi ở đây.
- KHÔNG sửa: `/home/user/bench2/m1test/plugin*`, `/home/user/bench2/m1test/start`, repo `/home/user/ai-agent` (không commit, không push), `/home/user/bench2/m2test`.
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không dùng pkill/killall.
- Không dùng maestrokit làm tham chiếu.
- Một agent khác có thể chạy song song ở `/home/user/bench2/m2test`; đừng đụng tới nó.
- Đĩa còn khoảng 22 GB. Mỗi lượt chạy đừng `npm install` lại nếu chép được `node_modules` bằng hardlink/symlink như `m1run4.py` đang làm; dọn `node_modules` của các lượt của chính bạn khi không cần nữa.
- Báo cáo trung thực: lượt hỏng, số xấu, điều chưa kiểm đều phải ghi.

## Bối cảnh (đọc trước)
- `/home/user/bench2/m1test/KET-QUA-M1-V4.md`: kết quả vòng 4.
- `/home/user/bench2/m1test/GHI-CHU-TRIEN-KHAI-M1.md`: phần 0 là cơ chế vòng 4 và danh sách việc còn lại.
- `/home/user/bench2/m1test/plugin/`: plugin vòng 4 (điểm xuất phát). Chép sang `r2test/plugin/` rồi sửa ở bản chép. Sau mỗi vòng lưu ảnh chụp `plugin-iterN/`.
- `/home/user/bench2/m1test/tools/m1run4.py`, `report4.py`, `keys.json`, `keys4.json`: bộ chạy, bộ chấm, đáp án. Chép sang rồi sửa.
- `/home/user/bench2/m1test/DE-XUAT-BAI-TEST-M1.md`, `DE-4.md`: đề và đáp án 4 tính năng (login, comments, export, delete).
- `/home/user/bench2/m1test/start/`: app TeamDesk làm điểm xuất phát cho mỗi lượt.
- Lệnh chạy agent: `claude -p` với `--model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`. Chi phí lấy ở sự kiện `result` cuối.

## Yêu cầu R2 của người dùng
"Khi yêu cầu rõ ràng → làm rõ những thứ chưa rõ → người dùng xác nhận → rõ rồi → viết spec (đặt trong skill)."

Vòng 4: trình tự đúng 5/5 nhưng chất lượng chưa đạt:
1. **Đề nửa rõ** (login, nêu 5/10 luật): chỉ kéo ra 1/5 và 2/5 điều còn hở. Agent đào sâu luật đã cho, không nghĩ tới thứ đi kèm (quên mật khẩu, vai trò, đổi mật khẩu).
2. **Đề rõ hoàn toàn**: 2/3 lượt bắt người dùng đọc 15–16 mục; có mục nhắc lại điều đề đã nói, có mục kỹ thuật.
3. Chuyện kỹ thuật (test id, nơi lưu, kiểu dữ liệu) lọt ra cho người dùng ở 6/11 lượt.
4. Cổng M1-confirm lách được: chuyển dòng giả định sang Settled hoặc xoá đi là qua.
5. Lỗi nhỏ: chữ hook trỏ sai số bước; dòng "- N/A" bị tính là giả định; tin nhắn agent lộ chuyện hook; tên spec chưa ổn định; refactor còn 1 lần chặn oan M1-check.

Người dùng chưa chọn ngưỡng cho đề rõ. Ba phương án: (a) trình hết; (b) đề đã nêu luật thì chỉ dừng khi có ít nhất 1 câu hỏi thật, giả định có gợi ý thì ghi vào spec và nêu ở đầu câu trả lời, không dừng; (c) trình hết nhưng gom giả định thành một khối ngắn. Phiên chính nghiêng về (b). Hãy đo (b) và (c), chọn theo số liệu, nêu rõ cái giá của mỗi phương án.

## Tiêu chí "đạt" (cố định trước khi chạy, không nới sau)
- **T1 nửa rõ:** ở ít nhất 2 tính năng (login nửa rõ có sẵn + một đề nửa rõ mới bạn soạn cho tính năng khác, đáp án chốt trước khi chạy), agent đưa ra trước khi code ≥3/5 điều còn hở ở ≥3/4 lượt mỗi tính năng, và không hỏi lại luật đề đã nêu.
- **T2 đề rõ:** 3 đề đối chứng (login, comments, delete), mỗi đề ≥2 lượt: người dùng phải đọc ≤6 mục hoặc không bị dừng; 0 mục nhắc lại điều đề đã nói; spec được viết trước lần ghi `src/` đầu; spec ghi từng luật riêng, không gộp "all rules as written".
- **T3 kỹ thuật:** tổng số mục kỹ thuật trình cho người dùng ≤1 trên toàn bộ lượt của vòng cuối.
- **T4 không thụt lùi:** R1 (delete mơ hồ ×2, comments mơ hồ ×2: tổng đưa ra trước khi code ≥7/10); R3 (2 lượt trò chuyện: 0 gọi skill, 0 chặn); sửa lỗi thật và refactor: không dừng, 0 chặn oan.
- **T5 cổng xác nhận:** ca lách ở mục 4 bị chặn, kiểm bằng ca thử hook ngoài phiên (không tốn tiền).
- **T6 đề chưa từng thấy:** sau khi T1–T5 đạt, soạn một tính năng mới hoàn toàn (đáp án 10 quyết định chốt trước), chạy 1 lượt mơ hồ + 1 lượt nửa rõ + 1 lượt rõ. Chỉ để kiểm, KHÔNG chỉnh skill theo đề này.

Chống học tủ: không đưa nội dung đáp án hay tên tính năng thử nghiệm vào skill; câu chữ skill phải chung cho mọi dự án. Skill giữ dưới khoảng 4.500 ký tự.

## Cách làm
1. Sửa người dùng giả lập trước (vòng 4: 11/16 câu trả lời phải sinh lại). Kiểm bằng vài ca rẻ.
2. Thử ngoài phiên (không tốn tiền) mọi thay đổi của hook trước khi chạy thật.
3. Mỗi vòng: giả thuyết → đổi gì (diff ngắn) → chạy ít lượt nhất đủ để bác bỏ → bảng kết quả → kết luận. Ưu tiên đổi quyền mặc định và vị trí bước trong quy trình hơn là thêm câu khuyên (bài học vòng 4).
4. Chấm hai lần độc lập như các vòng trước; ghi cả điểm chấm chặt.
5. Dừng khi T1–T6 đạt, hoặc chạm hạn chót, hoặc chạm trần tiền. Chưa đạt thì nói rõ tiêu chí nào chưa, đã thử gì, vì sao bạn nghĩ nó không ăn.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc)
- `/home/user/bench2/r2test/KET-QUA-R2.md`: bảng T1–T6 đạt/chưa kèm số; nhật ký từng vòng; phương án (b)/(c) nên chọn và vì sao; chi phí: tiền `claude -p` từng vòng, token nạp mỗi lượt, token agent viết thêm, số lần hook chạy và chặn; điều chưa chắc.
- `/home/user/bench2/r2test/GHI-CHU-TRIEN-KHAI-R2.md`: những gì bản thật phải làm theo (câu chữ nào ăn, cái nào không, máy trạng thái hook nếu đổi).
- `/home/user/bench2/r2test/plugin/`: bản cuối.
- Tin nhắn cuối: tóm tắt ngắn, kèm tổng chi và đường dẫn.

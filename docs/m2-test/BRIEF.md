# Nhiệm vụ: tìm cách tốt nhất cho M2 + M2a (kiến trúc và hàm dùng chung)

Bạn làm việc tự chủ: tự dựng giả lập, tự đo, tự đề ra giải pháp, lặp tới khi có bằng chứng đủ hoặc chạm giới hạn. Không ai trả lời câu hỏi giữa chừng.

## Giới hạn cứng
- **Hạn chót: 21:00 UTC ngày 2026-12-21** (04:00 sáng 22/12 giờ Việt Nam). Kiểm `date -u` trước mỗi vòng. Tới 20:30 UTC thì không mở vòng mới, chỉ viết báo cáo.
- **Trần tiền `claude -p`: 12 USD.** Ghi sổ chi sau mỗi lượt vào `logs/spend.json`.
- Thư mục làm việc: `/home/user/bench2/m2test/`. Chỉ ghi ở đây.
- KHÔNG sửa: `/home/user/bench2/m1test`, `/home/user/bench2/r2test`, `/home/user/bench2/toolkit`, repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không dùng pkill/killall.
- Không dùng maestrokit làm tham chiếu.
- Một agent khác có thể chạy song song ở `/home/user/bench2/r2test`; đừng đụng tới nó.
- Đĩa có hạn: dùng lại `node_modules` bằng hardlink/symlink như `m1test/tools/m1run4.py`; dọn thư mục chạy của chính bạn khi không cần.
- Báo cáo trung thực: lượt hỏng, số xấu, điều chưa kiểm đều phải ghi.

## Bối cảnh (đọc trước)
- `/home/user/ai-agent/docs/design/TIEN-DO.md` (mục 4) và mục M2, M2a, M3 của `/home/user/ai-agent/docs/design/TOM-TAT-DA-CHOT.md`.
- `/home/user/bench2/toolkit/`: bản thử cũ. `templates/claude-M2.md`, `templates/ARCHITECTURE.md`, `scripts/catalog.cjs` (dựng index và danh mục), `scripts/session-start.cjs`, `pre-tool.cjs`, `stop.cjs`. Dùng lại được phần dựng index.
- `/home/user/bench2/m1test/tools/m1run4.py`: mẫu bộ chạy `claude -p` (cờ, cách lấy chi phí từ sự kiện `result`, cách ngắt). `/home/user/bench2/m1test/start/`: app TeamDesk (Next.js + TS) làm điểm xuất phát; chép ra, đừng sửa tại chỗ.
- Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`.
- Đã kiểm trên Claude Code bản này: subagent thấy skill của dự án và tự nạp được; skill không tự nạp theo từ khoá, model đọc dòng mô tả rồi tự quyết; nạp skill rồi compact trong cùng tiến trình thì skill được gắn lại, còn thoát rồi resume rồi compact thì không.

## Yêu cầu của người dùng (giữ nguyên ý)
1. Code đúng cấu trúc, kiến trúc được tối ưu.
2. Agent biết hàm nào là hàm dùng chung để **dùng lại**, không viết lại.
3. Khi **sửa code dùng chung thì không làm hỏng những chỗ khác** đang dùng nó.
4. Việc nạp vào ngữ cảnh phải tối ưu, **không nạp vô tội vạ nhiều lần**:
   - **Lý tưởng, ưu tiên cao nhất:** agent tự gọi khi cần. Cần nhiều phép thử để chứng thực.
   - **Tệ nhất chấp nhận được:** ép nạp đúng 1 lần ở đầu phiên, và cập nhật khi làm xong.
5. Người dùng nhận định: mẹo "viết thành skill" hợp với thứ ít đổi (spec, luật kiến trúc); danh mục hàm đổi theo mỗi lần sửa nên có thể cần cách khác. Người dùng muốn khai thác prompt cache nếu được.

## Các phương án cần so (bạn được thêm phương án tốt hơn)
- **P0** agent thuần (mốc so).
- **P1 gọi khi cần, không ép:** skill do script sinh (luật kiến trúc; danh mục hàm, có thể chia theo vùng) và/hoặc lệnh tra cứu agent tự chạy (ví dụ `node .toolkit/bin/find.cjs <từ khoá>`, `who-uses <hàm>` trả về chữ ký, mô tả, nơi đang dùng), kèm một dòng chỉ dẫn ngắn. Đo tỉ lệ agent tự gọi.
- **P2 gọi khi cần, có giữ cửa:** như P1, thêm hook chặn 1 lần ở lần ghi `src/` đầu của yêu cầu nếu chưa tra/nạp; và khi sửa một hàm dùng chung thì hook đưa ra danh sách nơi đang dùng (1 lần mỗi hàm).
- **P3 ép nạp 1 lần đầu phiên:** bản chụp danh mục nạp 1 lần, file trên đĩa sinh lại sau mỗi lần sửa (không vào ngữ cảnh), chỉ nối 1 dòng khi có thay đổi mà phiên chính không tự biết (subagent thêm/đổi/xoá hàm), nạp lại sau compact.
- Tuỳ chọn: bản thử cũ (`toolkit` M2+M2a) làm mốc thứ hai nếu rẻ.

## Phải đo
- **Dùng lại:** soạn ≥4 nhiệm vụ mà cách đúng là dùng một hàm dùng chung có sẵn (đáp án chốt trước: hàm nào). Chấm: dùng lại / viết lại / viết trùng một phần. Có cả hàm nhỏ kiểu `pad`, và hàm khó đoán tên.
- **Sửa hàm dùng chung không làm hỏng chỗ khác:** soạn ≥3 nhiệm vụ buộc đổi hành vi hoặc chữ ký một hàm có ≥3 nơi dùng, trong đó có nơi dùng mà test hiện có không phủ. Viết test ẩn cho các nơi dùng đó (agent không thấy), chạy sau. Chấm: test ẩn qua/không, agent có xem nơi dùng trước khi sửa không.
- **Kiến trúc:** vi phạm hướng import (dependency-cruiser với luật ở `toolkit/templates/depcruise.cjs`), file đặt sai chỗ.
- **Nạp:** mỗi lượt nạp bao nhiêu token, nạp mấy lần, vào lúc nào; tỉ lệ agent tự gọi ở P1; số lần hook chạy và chặn.
- **Prompt cache:** lấy `cache_read_input_tokens`, `cache_creation_input_tokens` từ log để chứng minh cách nạp không phá cache phía trước (so P3 với P0; so "nối thêm" với "sửa nội dung đã nạp").
- **Chi phí:** USD, số lượt gọi, token vào/ra mỗi lượt, so với P0.
- **Tình huống:** phiên mới; phiên sau (hàm do phiên trước thêm); sau compact; subagent (phiên chính giao việc cho subagent, subagent có dùng lại hàm không); phiên chỉ trò chuyện (phải gần 0 token thừa); danh mục bị cũ giữa phiên (file trên đĩa đổi sau khi đã nạp: Claude Code có nhận bản mới của skill không).
- Mỗi ô ít nhất 2 lượt; ô quyết định (tỉ lệ tự gọi của P1, dùng lại, sửa không hỏng) ít nhất 4 lượt. Người dùng nhấn mạnh: cần test nhiều để chứng thực phương án "tự gọi khi cần".

## Tiêu chí chọn (cố định trước)
Chọn phương án rẻ token nhất trong số các phương án đạt cả ba: (1) dùng lại đúng ≥80% nhiệm vụ dùng lại; (2) test ẩn qua ở ≥80% nhiệm vụ sửa hàm dùng chung; (3) 0 vi phạm kiến trúc mới. Ưu tiên P1 nếu đạt; không đạt thì P2; rồi P3. Phiên chỉ trò chuyện: thừa ≤100 token. Nếu P0 đã đạt cả ba thì nói thẳng là module không cần.

Chống học tủ: không đưa tên hàm hay nội dung nhiệm vụ thử vào câu chữ plugin; câu chữ phải chung cho mọi dự án JS/TS. Kiểm cuối trên 2 nhiệm vụ chưa dùng để chỉnh.

## Cách làm
1. Thử ngoài phiên (không tốn tiền) mọi script và hook trước khi chạy thật.
2. Mỗi vòng: giả thuyết → đổi gì → chạy ít lượt nhất đủ để bác bỏ → bảng kết quả → kết luận.
3. Dừng khi có phương án đạt tiêu chí với đủ số lượt, hoặc chạm hạn chót, hoặc chạm trần tiền. Chưa đạt thì nói rõ thiếu gì, đã thử gì.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc)
- `/home/user/bench2/m2test/KET-QUA-M2.md`: phương án đề xuất và vì sao; bảng so P0–P3 theo từng phép đo; nhật ký từng vòng; chi phí (USD từng vòng, token nạp mỗi lượt, số lần nạp, số cache); điều chưa chắc.
- `/home/user/bench2/m2test/GHI-CHU-TRIEN-KHAI-M2.md`: bản thật phải làm gì (script sinh, hook, câu chữ nào ăn, cái nào không).
- `/home/user/bench2/m2test/plugin/`: bản cuối của phương án đề xuất. `tasks/`: nhiệm vụ, đáp án, test ẩn.
- Tin nhắn cuối: tóm tắt ngắn, kèm tổng chi và đường dẫn.

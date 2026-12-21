# Nhiệm vụ: cải tiến M2 + M2a (kiến trúc và hàm dùng chung) qua 3 vòng lặp, với bài test quy mô lớn hơn

Bạn làm việc tự chủ, không ai trả lời câu hỏi giữa chừng. Người dùng yêu cầu: tăng quy mô bài test cho kết quả chuẩn hơn → tìm giải pháp trên bài test → cải tiến → test tiếp; đúng **3 vòng lặp**.

## Giới hạn cứng
- **Trần tiền `claude -p`: 20 USD.** Chia trước: khoảng 6 USD mỗi vòng, giữ 2 USD dự phòng. Ghi sổ sau mỗi lượt vào `logs/spend.json` (cộng dồn, không ghi đè; mỗi bộ chạy một file sổ riêng nếu chạy song song).
- **Hạn chót: 06:00 UTC ngày 2026-12-22.** Kiểm `date -u` trước mỗi vòng.
- Thư mục làm việc: `/home/user/bench2/m2v2/`. Chỉ ghi ở đây.
- KHÔNG sửa: `/home/user/bench2/m1test`, `/home/user/bench2/r2test`, `/home/user/bench2/m2test`, `/home/user/bench2/m1v5`, `/home/user/bench2/toolkit`, repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không pkill/killall. Không dùng `rm -rf` với biến shell chưa kiểm; dùng đường dẫn đầy đủ.
- Không dùng maestrokit làm tham chiếu.
- Một agent khác chạy song song ở `/home/user/bench2/m1v5` và cũng gọi `claude -p`. Đừng chạy quá 4 lượt `claude -p` cùng lúc.
- Đĩa còn khoảng 21 GB: dùng lại `node_modules` bằng hardlink/symlink, dọn thư mục chạy của chính bạn khi không cần.
- Nếu `claude -p` báo hết hạn mức (rate limit, 429): lượt đó là hỏng, không tính vào bảng, kể cả khi nó báo "success" (đợt trước có 18 lượt như vậy); chờ rồi thử lại.
- Báo cáo trung thực: lượt hỏng, số xấu, điều chưa kiểm đều phải ghi.

## Bối cảnh (đọc trước, theo thứ tự)
1. `/home/user/ai-agent/docs/design/TIEN-DO.md` mục 4 và 5b; mục M2, M2a, M3 trong `/home/user/ai-agent/docs/design/TOM-TAT-DA-CHOT.md`.
2. `/home/user/bench2/m2test/KET-QUA-M2.md`, `GHI-CHU-TRIEN-KHAI-M2.md`: kết quả đợt trước.
3. `/home/user/bench2/m2test/plugin/` (phương án P1b, **điểm xuất phát**), `plugin-p2/`, `plugin-p3/`, `tasks/`, `tools/run.py`, `scen.py`, `report.py`. Chép sang `m2v2/` rồi sửa ở bản chép; lưu ảnh chụp `plugin-v1`, `plugin-v2`, `plugin-v3`.
4. `/home/user/bench2/m1test/start/`: app TeamDesk (nhỏ). `/home/user/bench2/toolkit/templates/depcruise.cjs`: luật kiến trúc.
5. Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`.

## Yêu cầu của người dùng với M2 (không đổi)
1. Code đúng cấu trúc, kiến trúc được tối ưu.
2. Agent biết hàm nào dùng chung để **dùng lại**.
3. **Sửa code dùng chung không làm hỏng những chỗ khác.**
4. Nạp vào ngữ cảnh phải tối ưu, không nạp vô tội vạ nhiều lần. Lý tưởng và ưu tiên nhất: agent tự gọi khi cần (cần test nhiều để chứng thực). Tệ nhất chấp nhận được: ép nạp 1 lần đầu phiên và cập nhật khi xong.

## Kết quả đợt trước và chỗ còn hở (mục tiêu của 3 vòng)
P1b = lệnh tra cứu sống `node .toolkit/find.cjs <từ>` / `--uses <tên>` + 2 dòng trong `CLAUDE.md` + skill `architecture`. Tự gọi 62/62 lượt viết code; dùng lại 40/40 so với agent thuần 3/14.
1. **Yêu cầu 3 chưa có bằng chứng:** nhiệm vụ sửa hàm dùng chung quá dễ, agent thuần qua 10/10.
2. **Yêu cầu 1 chưa có bằng chứng:** không nhiệm vụ nào khiến agent thuần vi phạm kiến trúc hay đặt file sai chỗ.
3. **Chưa thử trên dự án lớn** (vài trăm hàm): lệnh tra trả về danh sách dài, chưa có trần; tỉ lệ tìm trúng có giữ được không.
4. Phiên chỉ trò chuyện thừa 189 token (mục tiêu ≤100).
5. Skill `architecture` chưa chứng minh có ích; tỉ lệ nạp không ổn định.
6. Hai nhiệm vụ kiểm cuối (R8, R9) không phân biệt được các phương án.
7. Các tình huống phụ mới 1–2 lượt: sau compact, subagent, phiên sau, danh mục cũ giữa phiên.
8. Nghi vấn: tạo `CLAUDE.md` mới có làm `AGENTS.md` có sẵn không còn được đọc không.
9. Lỗ hổng thiết kế đã biết: hai hàm cùng việc nhưng khác tên, khác cách viết (trùng về nghĩa). Lệnh tra có giúp agent tránh được không.

## Bài test quy mô lớn (dựng ở vòng 1, giữ nguyên qua 3 vòng)
- **App lớn hơn:** dựng một bản TeamDesk mở rộng có thật nhiều code dùng chung (mục tiêu ≥150 hàm export, ≥60 file, nhiều hàm tên gần giống nhau, vài hàm tên khó đoán, có hàm thiếu JSDoc), typecheck và test phải qua. Có thể sinh bằng script hoặc dùng `claude -p` (tính vào trần tiền). Giữ thêm app nhỏ gốc để so.
- **Nhiệm vụ dùng lại:** ≥8, đáp án chốt trước (hàm nào), có cả hàm nhỏ, hàm khó đoán tên, hàm nằm ở chỗ bất ngờ, và ca "trùng về nghĩa".
- **Nhiệm vụ sửa hàm dùng chung, phải đủ khó để agent thuần trượt một phần:** ≥6. Ví dụ: đổi nghĩa giá trị trả về mà kiểu không đổi (typecheck không bắt được); nơi dùng nằm ở file không có test; nơi dùng qua re-export hoặc tên đổi khi import; hai nơi dùng cần hành vi trái nhau. Test ẩn cho từng nơi dùng, agent không thấy. Chạy thử agent thuần trước: nhiệm vụ nào agent thuần qua ≥90% thì thay bằng nhiệm vụ khó hơn.
- **Nhiệm vụ kiến trúc, phải có cám dỗ thật:** ≥5. Ví dụ: cách nhanh nhất là để logic trong page, import ngược từ `lib` lên component, tạo file trùng vai trò với file đã có, đặt file sai thư mục. Chấm bằng dependency-cruiser + luật vị trí file.
- **Nhiệm vụ đối chứng** (không cần tra): ≥3, và phiên chỉ trò chuyện ≥3.
- Chia sẵn **bộ phát triển** và **bộ kiểm** (khoảng 1/3 số nhiệm vụ, không dùng để chỉnh).
- **Mỗi ô quyết định ít nhất 4 lượt.** Báo trung bình, khoảng dao động, số lượt đạt. Đọc tay ít nhất 10% diff để kiểm bộ chấm tự động (đợt trước chấm bằng regex) và ghi tỉ lệ chấm sai.
- Phương án đo: P0 (agent thuần), P1b (tự gọi), P3 (ép nạp bản chụp 1 lần đầu phiên), và bản cải tiến của bạn. P2 (hook giữ cửa) chỉ đo nếu tỉ lệ tự gọi tụt trên app lớn.
- Luôn ghi: token nạp cố định mỗi phiên, token lệnh tra trả về, số lần gọi, `cache_read`/`cache_creation`, USD, số lượt gọi API.

## Ba vòng
- **Vòng 1 – đo chuẩn:** dựng app lớn và bộ nhiệm vụ; đo P0, P1b, P3 trên bộ phát triển. Kết quả: bảng chuẩn, và lần đầu có số cho yêu cầu 1 và 3. Xác định P1b hỏng ở đâu trên app lớn (ví dụ: không tìm trúng, danh sách quá dài, không xem hết nơi dùng).
- **Vòng 2 – sửa:** cải tiến theo lỗi thật (ví dụ: xếp hạng và trần kết quả của lệnh tra, tìm theo mô tả JSDoc và từ đồng nghĩa, `--uses` nhìn xuyên re-export, đầu ra gọn hơn, câu chữ `CLAUDE.md`, giảm token phiên trò chuyện, quyết định giữ hay bỏ skill `architecture`). Đo lại trên bộ phát triển; chỉ giữ thay đổi thắng rõ hơn mức nhiễu.
- **Vòng 3 – kiểm:** chạy bản tốt nhất, P0 và P3 trên **bộ kiểm**, đủ lượt; thêm các tình huống phụ (sau compact, subagent, phiên sau) mỗi ô ≥3 lượt; trả lời nghi vấn `AGENTS.md`. Không chỉnh plugin sau khi đã chạy bộ kiểm.

Tiêu chí chọn (cố định): phương án rẻ token nhất đạt cả ba trên bộ kiểm: dùng lại đúng ≥80%; test ẩn qua ≥80% nhiệm vụ sửa hàm dùng chung; vi phạm kiến trúc mới ≤ một nửa của P0. Ưu tiên phương án tự gọi nếu đạt. Nếu không phương án nào đạt, nói thẳng thiếu gì.

Chống học tủ: câu chữ plugin không chứa tên hàm hay nội dung nhiệm vụ; chung cho mọi dự án JS/TS.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc; viết ngay từ vòng 1, cập nhật sau mỗi vòng)
- `/home/user/bench2/m2v2/KET-QUA-M2-V2.md`: kết luận trước; bảng so các phương án trên app nhỏ và app lớn, bộ phát triển và bộ kiểm, kèm số lượt và khoảng dao động; nhật ký 3 vòng; 9 chỗ hở ở trên: cái nào xong, cái nào chưa và vì sao; chi phí (USD từng vòng, token nạp, số lần nạp, số cache); điều chưa chắc.
- `/home/user/bench2/m2v2/GHI-CHU-TRIEN-KHAI-M2-V2.md`: bản thật phải làm gì.
- `/home/user/bench2/m2v2/plugin/`: bản đề xuất. `app-large/`, `tasks/`, `tools/`.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

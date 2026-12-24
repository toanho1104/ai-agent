# Nhiệm vụ: dựng M3 theo thiết kế mới và đo nó chạy cùng M2 trên app lớn

Bạn làm việc tự chủ, không ai trả lời câu hỏi giữa chừng.

## Giới hạn cứng
- **Trần tiền `claude -p`: 10 USD.** Ghi sổ cộng dồn sau mỗi lượt vào `logs/spend.json` (mỗi tiến trình chạy một file sổ riêng nếu chạy song song; đừng ghi đè).
- **Hạn chót: 3 giờ kể từ lúc bắt đầu** (ghi giờ bắt đầu bằng `date -u` vào đầu file kết quả).
- Thư mục làm việc: `/home/user/bench2/m3test/`. Chỉ ghi ở đây.
- KHÔNG sửa các thư mục khác trong `/home/user/bench2/` và repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không pkill/killall. Không `rm -rf` với biến shell; dùng đường dẫn đầy đủ.
- Không quá 4 lượt `claude -p` cùng lúc. Lượt báo hết hạn mức (429) là hỏng, không tính, kể cả khi nó báo "success".
- Không dùng maestrokit làm tham chiếu. Báo cáo trung thực, kể cả số xấu và điều chưa kiểm.

## Bối cảnh (đọc trước)
- `/home/user/ai-agent/docs/design/TOM-TAT-DA-CHOT.md` mục M2 và M3; `/home/user/ai-agent/docs/design/TIEN-DO.md` mục 5c và 5d.
- M2 đã chốt: `/home/user/bench2/m2v2/plugin-v3/` (lệnh `node .toolkit/find.cjs`, 2 dòng `CLAUDE.md`, `.toolkit/architecture.md`; không skill, không hook). `/home/user/bench2/m2v2/GHI-CHU-TRIEN-KHAI-M2-V2.md`.
- App lớn `/home/user/bench2/m2v2/app-large/` (101 file, 229 hàm export), nhiệm vụ và test ẩn ở `m2v2/tasks/`, bộ chạy và bộ chấm ở `m2v2/tools/` (`run.py`, `regrade.py`, `depcruise.cjs`). Chép sang thư mục của bạn rồi dùng.
- Bản thử M3 cũ: `/home/user/bench2/toolkit/scripts/stop.cjs` (phần "M3") và `/home/user/bench2/toolkit/templates/depcruise.cjs`. Dùng lại được ý, nhưng nó viết cứng luật cho app nhỏ và chỉ chặn 1 lần mỗi phiên.
- Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`.
- Điều đã biết: phần lớn lượt ghi `src/` của agent đi qua Bash (heredoc, script, `sed -i`), không qua Write/Edit. Hook Stop trả exit code 2 thì stderr tới agent và agent làm tiếp.

## M3 theo 6 điều người dùng đã duyệt (dựng đúng như vậy)
1. **Giữ M3** làm lưới an toàn phía sau M2.
2. **Phép kiểm:** dependency-cruiser (import sai hướng, import vòng); knip (file không ai dùng, export thừa); jscpd (chép trùng từ 50 token); cỡ file (quá 300 dòng); **thêm:** hàm export dùng chung thiếu mô tả JSDoc một dòng. **Không** có kiểm độ phức tạp eslint.
3. **Luật kiến trúc sinh theo dự án:** `init` sinh luật máy đọc được cùng lúc với `.toolkit/architecture.md`, để M2 nói luật nào thì M3 kiểm đúng luật đó. Một nguồn duy nhất; đừng để hai file lệch nhau.
4. **Chặn tối đa 2 lần mỗi yêu cầu.** Lần thứ ba còn lỗi thì không chặn nữa, nhưng agent phải nêu lỗi còn lại ở đầu tin nhắn cuối.
5. **Chỉ chạy khi yêu cầu đó có sửa code**, và chỉ xét file vừa sửa (theo `git status` / `git diff`). Phiên trò chuyện: không chạy, không tốn gì.
6. **Không** xử lý ca hai hàm cùng việc nhưng viết khác nhau.

Câu chữ thông báo lỗi: ngắn, mỗi lỗi một dòng, có file:dòng và cách sửa; chung cho mọi dự án JS/TS; không chứa tên hàm hay nội dung nhiệm vụ thử.

## Ba câu hỏi người dùng cần trả lời bằng số
- **Q1. M3 có bắt được gì mà M2 để lọt không?** Loại lỗi nào, bao nhiêu lượt.
- **Q2. Tỉ lệ chặn oan là bao nhiêu?** Mỗi lần chặn phải được đọc tay và xếp: đúng và đáng sửa / đúng nhưng vặt / oan (lỗi có từ trước, luật sai, công cụ báo nhầm). Số lượt ít nên đọc hết.
- **Q3. Chặn 2 lần có hơn chặn 1 lần không?** Sau lần chặn 1 còn bao nhiêu lỗi; lần 2 có dọn hết không; có ca nào agent sửa lỗi M3 mà làm hỏng test hoặc hành vi không.

## Cấu hình đo
- **M2** (chỉ plugin-v3): mốc so. Chạy M3 ở chế độ "chỉ ghi nhận, không chặn" trên kết quả của nó để biết M2 để lọt gì.
- **M2+M3** chặn tối đa 2 lần.
- **M2+M3** chặn tối đa 1 lần (ít lượt hơn, chỉ để trả lời Q3).
- **P0** (agent thuần) chỉ cần ghi nhận bằng M3 không chặn, 1 lượt mỗi nhiệm vụ, để biết M3 đứng một mình thấy gì.

## Nhiệm vụ
- Dùng nhiệm vụ có sẵn của m2v2 (dùng lại, sửa hàm dùng chung, kiến trúc, đối chứng).
- **Soạn thêm ít nhất 6 nhiệm vụ nhắm vào thứ M2 không đụng tới**, đáp án chốt trước khi chạy: làm cho một file hoặc export thành thừa (ví dụ thay hàm cũ bằng hàm mới mà quên xoá); cách nhanh nhất là chép một khối code từ file khác; thêm vào file đã gần 300 dòng; thêm hàm export dùng chung mà dễ quên mô tả; nhiệm vụ nhiều bước dễ để lại import sai hướng. Phải là việc bình thường, không gợi ý lỗi trong đề.
- Thêm ít nhất 3 phiên chỉ trò chuyện và 2 nhiệm vụ sửa chỉ về chữ/giao diện để kiểm M3 không chạy thừa.
- Mỗi ô quyết định ít nhất 3 lượt. Ước tính tiền từ vài lượt dò rồi mới quyết số lượt; ưu tiên Q1 và Q2.

## Phải ghi cho mỗi lượt
- M3 có chạy không; chặn mấy lần; từng lỗi (loại, file, có từ trước hay mới); lỗi còn lại sau mỗi lần chặn.
- Thời gian chạy của M3 mỗi lần (giây) và của từng công cụ. Nếu quá 20 giây trên app lớn thì ghi rõ và đề xuất cách giảm.
- Token thông báo lỗi đưa cho agent; số lượt gọi API và USD thêm so với M2 đơn thuần.
- `tsc`, test có sẵn, test ẩn sau khi agent sửa theo M3 (để bắt ca sửa theo M3 mà làm hỏng).
- Tin nhắn cuối có nêu lỗi còn lại không (khi hết 2 lần chặn).
- Kiểm lỗi nền: chạy M3 trên app lớn nguyên trạng, ghi số lỗi có sẵn theo loại. M3 không được chặn vì lỗi có sẵn ở file agent không đụng tới; nêu rõ cách bạn xử lý lỗi có sẵn trong file agent có đụng tới.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc; viết ngay từ đầu, cập nhật sau mỗi đợt, ghi "đang ở bước nào" ở đầu file)
- `/home/user/bench2/m3test/KET-QUA-M3.md`: kết luận trước (nên giữ M3 đầy đủ, rút gọn, hay bỏ; phép kiểm nào đáng giữ); trả lời Q1, Q2, Q3 kèm số lượt; bảng theo loại lỗi (bắt được bao nhiêu, đúng/vặt/oan); chi phí thêm (USD, lượt gọi, token, giây); điều chưa chắc.
- `/home/user/bench2/m3test/GHI-CHU-TRIEN-KHAI-M3.md`: bản thật phải làm gì (cách sinh luật một nguồn, cách tính file vừa sửa, xử lý lỗi có sẵn, câu chữ thông báo nào ăn).
- `/home/user/bench2/m3test/plugin/`: M2 + M3 bản đề xuất. `tasks/`, `tools/`, `results/`, `logs/`.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

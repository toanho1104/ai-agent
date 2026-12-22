# Nhiệm vụ: M2 "nạp khi cần" có còn hoạt động khi ngữ cảnh đầy và sau compact không

Bạn làm việc tự chủ, không ai trả lời câu hỏi giữa chừng.

## Người dùng muốn biết gì
Người dùng đã chốt M2/M2a theo hướng **agent tự gọi lệnh tra cứu khi cần**, không ép nạp mỗi phiên. Họ yêu cầu một bài test: **cố tình nạp ngữ cảnh vượt ngưỡng để Claude Code tự compact**, rồi xem agent trong chính phiên đó có còn tự gọi lệnh tra khi cần không. Đợt trước chỉ thử `/compact` bằng tay trên phiên ngắn (3/3 đạt); lần này phải là phiên dài thật và compact tự động thật.

## Giới hạn cứng
- **Trần tiền `claude -p`: 15 USD.** Ghi sổ cộng dồn sau mỗi lượt vào `logs/spend.json`. Phiên dài tốn tiền: ước tính chi phí một phiên từ lượt dò đầu tiên rồi mới quyết số lượt.
- **Hạn chót: 3 giờ kể từ lúc bắt đầu** (ghi giờ bắt đầu bằng `date -u` vào đầu file kết quả).
- Thư mục làm việc: `/home/user/bench2/m2compact/`. Chỉ ghi ở đây.
- KHÔNG sửa các thư mục khác trong `/home/user/bench2/` và repo `/home/user/ai-agent` (không commit, không push).
- Chỉ dừng tiến trình do chính bạn khởi chạy, theo PID. Không pkill/killall. Không `rm -rf` với biến shell; dùng đường dẫn đầy đủ.
- Không quá 3 lượt `claude -p` cùng lúc. Lượt báo hết hạn mức (429) là hỏng, không tính.
- Không dùng maestrokit làm tham chiếu. Báo cáo trung thực, kể cả số xấu và điều chưa kiểm.

## Bối cảnh (đọc trước)
- `/home/user/bench2/m2v2/KET-QUA-M2-V2.md`, `GHI-CHU-TRIEN-KHAI-M2-V2.md`.
- `/home/user/bench2/m2v2/plugin-v3/`: bản "tự gọi" (lệnh `node .toolkit/find.cjs <từ>` / `--uses <tên>` + 2 dòng `CLAUDE.md`, không hook ép nạp). Đây là cấu hình cần thử; kiểm lại cho chắc là nó không có hook nạp bản chụp. `/home/user/bench2/m2v2/plugin/` là bản có thêm hook ép nạp: không dùng, trừ khi làm mốc so.
- `/home/user/bench2/m2v2/app-large/` (101 file, 229 hàm export), `tasks/` (nhiệm vụ, đáp án, test ẩn), `tools/` (bộ chạy, bộ chấm). Chép sang thư mục của bạn rồi dùng.
- Lệnh: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N`, tiếp phiên bằng `--resume <session id>`.

## Việc phải xác minh trước khi đo (rẻ)
1. Compact tự động có xảy ra ở chế độ `-p` không, và nhận biết bằng gì trong stream-json (sự kiện ranh giới compact, trường cho biết tự động hay bằng tay, số token trước compact). Cửa sổ ngữ cảnh của model đang chạy là bao nhiêu (đừng để rơi vào bản cửa sổ 1 triệu token).
2. Có cách hạ ngưỡng compact tự động bằng biến môi trường hay cấu hình không (kiểm trong `claude --help`, tài liệu, hoặc chuỗi trong tệp chương trình). Nếu có thì dùng nó cho **phần lớn** lượt để rẻ, nhưng **vẫn phải có ít nhất 2 phiên nạp đầy thật tới ngưỡng mặc định**, vì đó là điều người dùng yêu cầu. Nếu không có thì mọi phiên là nạp đầy thật, số lượt ít hơn.
3. Sau compact, 2 dòng trong `CLAUDE.md` có còn trong ngữ cảnh không (lấy bằng chứng từ log, không suy đoán), và bản tóm tắt compact có nhắc tới lệnh tra không.

## Cách nạp đầy cho giống thật
Nạp bằng việc thật trong app: nhiều lượt yêu cầu đọc và phân tích code, trả lời câu hỏi về app, vài nhiệm vụ viết code không liên quan tới nhiệm vụ dò. Không nhét rác vô nghĩa. Ghi lại số token ngữ cảnh sau mỗi lượt.

## Tình huống cần đo
Nhiệm vụ dò lấy từ `tasks/`: ít nhất một nhiệm vụ dùng lại hàm tên dễ, một nhiệm vụ dùng lại hàm tên khó đoán, một nhiệm vụ sửa hàm dùng chung (có test ẩn), một nhiệm vụ kiến trúc có cám dỗ. Không dùng nhiệm vụ mà hàm đáp án đã bị đọc kỹ trong phần nạp đầy nếu tránh được; nếu không tránh được thì ghi rõ.

- **A. Sau compact tự động:** nạp đầy → compact tự động xảy ra → giao nhiệm vụ dò. Đây là tình huống chính, nhiều lượt nhất.
- **B. Ngữ cảnh gần đầy, chưa compact** (khoảng 70–90% ngưỡng): giao nhiệm vụ dò. Kiểm việc chỉ dẫn bị loãng trong ngữ cảnh dài.
- **C. Compact xảy ra giữa nhiệm vụ viết code:** giao nhiệm vụ dò ngay trước ngưỡng để compact rơi vào giữa lúc làm. Agent có tra lại không, có dùng kết quả tra trước compact không.
- **D. Hai biến thể của A:** trong phần nạp đầy agent đã từng gọi lệnh tra, và chưa từng gọi.
- **Mốc so:** phiên mới (ngữ cảnh trống) với cùng nhiệm vụ dò, và agent thuần (không plugin) ở tình huống A, mỗi cái 1–2 lượt.

## Phải ghi cho mỗi lượt
- Có compact không, tự động hay bằng tay, số token trước và sau.
- Agent có tự gọi lệnh tra **trước lần ghi `src/` đầu tiên** không; gọi mấy lần; lệnh trả về bao nhiêu token.
- Dùng lại đúng hàm không; test ẩn qua không; có vi phạm kiến trúc mới không (dependency-cruiser); `tsc` và test có sẵn.
- USD, số lượt gọi API, `cache_read` / `cache_creation`.
Đọc tay diff của mọi lượt dò (số lượt ít nên làm được), đừng chỉ tin bộ chấm tự động.

## Sản phẩm (tiếng Việt, câu ngắn, dễ đọc; viết ngay từ đầu, cập nhật sau mỗi đợt)
- `/home/user/bench2/m2compact/KET-QUA-M2-COMPACT.md`: kết luận trước (sau compact tự động agent có còn tự gọi không: x/y lượt); bảng theo tình huống A–D và mốc so; ba điều xác minh ở trên kèm bằng chứng; nếu có lượt agent không gọi thì trích log và nêu nguyên nhân bạn tin nhất, kèm đề xuất sửa (không tự sửa plugin rồi đo lại trừ khi còn tiền và ghi rõ đó là bản đã sửa); chi phí; điều chưa chắc.
- `tools/`, `logs/`, `results/`.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

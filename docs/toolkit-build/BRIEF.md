# Nhiệm vụ: dựng bản toolkit thật (một plugin Claude Code) gộp M1 + M2 + M6, có `/toolkit:init`, rồi đo cả bộ chạy chung

Bạn làm việc tự chủ, không ai trả lời giữa chừng. Người dùng đã duyệt kế hoạch 4 bước dưới đây.

## Giới hạn cứng
- **Trần tiền `claude -p`: 15 USD** cho cả 4 bước (khoảng 3 cho bước 2, 10 cho bước 3, phần còn lại dự phòng). Sổ cộng dồn `logs/spend-*.json` (mỗi tiến trình song song một file; với `--resume`, `total_cost_usd` là luỹ kế cả phiên, đừng cộng trùng).
- **Hạn chót: 4 giờ kể từ lúc bắt đầu** (`date -u`, ghi đầu file kết quả).
- Chỉ ghi trong `/home/user/bench2/tkreal/`. KHÔNG sửa thư mục khác trong `/home/user/bench2/`, KHÔNG sửa repo `/home/user/ai-agent` (không commit, không push). Chỉ dừng tiến trình của bạn theo PID; không pkill/killall; không `rm -rf` với biến shell. Không quá 4 `claude -p` cùng lúc. Lượt 429 là hỏng, không tính, kể cả khi báo "success".
- Không dùng maestrokit làm tham chiếu. Không ghi tên model vào file của plugin. Báo cáo trung thực, kể cả số xấu.
- v1: chỉ Claude Code, chỉ dự án JS/TS.

## Nguồn (đọc trước; chép, đừng sửa bản gốc)
- Thiết kế: `/home/user/ai-agent/docs/design/TOM-TAT-DA-CHOT.md`, `THIET-KE-V1.md` (mục M1, M2, M6, `/toolkit:init`), `TIEN-DO.md`.
- **M1** bản chốt: `/home/user/ai-agent/docs/m1-test/v5/plugin/` (skill `clarify-requirements` + 5 hook), ghi chú `docs/m1-test/v5/GHI-CHU-TRIEN-KHAI-M1-V5.md`, `docs/m1-test/r2/GHI-CHU-TRIEN-KHAI-R2.md`; bộ thử hook ngoài phiên `docs/m1-test/r2/tools/hooktest.sh` (56 ca).
- **M2** bản chốt: `/home/user/ai-agent/docs/m2-test/v3/plugin/` cài kiểu **`--no-hook`** (không có hook nào cho M2; `session.cjs` không dùng). Ghi chú `docs/m2-test/v3/GHI-CHU-TRIEN-KHAI-M2-V3.md`, kết quả `docs/m2-test/v4/KET-QUA-M2-V4.md`.
- **M6**: `/home/user/bench2/toolkit/scripts/pre-tool.cjs` (chặn `rm -rf` ngoài dự án, force push, lệnh git làm mất việc đang dở, pkill/killall). Xem mục M6 trong thiết kế để biết danh sách đầy đủ.
- App và công cụ đo: `/home/user/bench2/m2v2/app-large/`, `/home/user/bench2/m2v3/tools/`, `/home/user/bench2/m1v5/` (nhiệm vụ M1, người dùng giả lập, cách chấm), `/home/user/bench2/m2v3/tasks/`.
- Lệnh đo: `claude -p --model sonnet --output-format stream-json --verbose --dangerously-skip-permissions --setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --max-budget-usd N --plugin-dir <plugin>`; `--resume <id>` cho nhiều lượt.

## Bước 1 – gộp thành một plugin (không tốn tiền)
Kết quả ở `/home/user/bench2/tkreal/toolkit/` (sẽ được chép vào repo thành `toolkit/`):
- `.claude-plugin/plugin.json` (name `toolkit`), `hooks/hooks.json`, `scripts/`, `skills/clarify-requirements/`, `commands/init.md`, `templates/`, `README.md`.
- **Một bộ hook**: gộp M6 vào hook PreToolUse của M1, để mỗi lệnh chỉ qua một tiến trình soát. M6 soát trước (luôn bật, mọi loại phiên), rồi mới tới cổng thứ tự của M1.
- Lệnh tra M2 được chép vào dự án lúc init (`.toolkit/find.cjs`), không phụ thuộc đường dẫn plugin lúc chạy.
- Không thêm tính năng ngoài ba module. Không có M3, M4, M5, M7, M8, M10.
- Giữ nguyên câu chữ skill và 2 dòng chỉ dẫn đã đo, trừ khi có lý do và có số đo mới; mọi thay đổi câu chữ phải ghi lại.
- Thử ngoài phiên: bộ 56 ca của M1 phải qua hết trên plugin gộp; thêm ca cho M6 (mỗi loại lệnh bị chặn, và các lệnh an toàn giống giống không bị chặn oan: `rm -rf node_modules`, `git push`, `git reset --soft`, `git stash`, ...); thêm ca tương tác M1×M6. Ghi số ca qua/trượt.

## Bước 2 – `/toolkit:init` (khoảng 3 USD)
Lệnh slash `commands/init.md` chạy trong dự án của người dùng:
1. Chạy script chép lệnh tra vào `.toolkit/`, thêm khối 2 dòng vào `CLAUDE.md` (nếu chỉ có `AGENTS.md` thì xử lý sao cho Claude Code vẫn đọc được: khi có `CLAUDE.md`, Claude Code không đọc `AGENTS.md` trừ khi `CLAUDE.md` có dòng `@AGENTS.md`). Chạy lại nhiều lần không nhân đôi khối.
2. Agent đọc code hiện có và **soạn nháp** `.toolkit/architecture.md` theo đúng khuôn mà `find.cjs` đọc (phần ngắn in kèm mỗi lần tra; bảng đầy đủ cho `--where`). Luật phải rút từ cấu trúc thật của dự án, không chép mẫu.
3. **Dừng lại** cho người dùng duyệt bản nháp: nêu ngắn các tầng đã nhận ra và những chỗ không chắc. Không sửa code nào của dự án.
4. Không ghi đè `architecture.md` đã có nếu người dùng không đồng ý.
Thử trên **3 dự án khác cấu trúc** (tự dựng nhỏ hoặc lấy từ nguồn sẵn có trên máy; ví dụ: app Next.js `app-large`, một API server kiểu route/service/repository, một thư viện TS thuần có `src/` + `test/`). Với mỗi dự án: bản nháp có đúng cấu trúc thật không (bạn tự chốt đáp án trước), `find.cjs` có chạy được trên dự án đó không (kể cả không phải Next.js), init lần hai có hỏng gì không. Ghi rõ chỗ bản nháp sai.

## Bước 3 – đo cả bộ chạy chung trên app lớn (khoảng 10 USD)
Cài bằng đúng đường người dùng sẽ đi (plugin + init), luật kiến trúc dùng bản đã duyệt của app lớn. So **toolkit** với **agent thuần**. Năm loại yêu cầu, mỗi ô quyết định ít nhất 3 lượt:
1. Tính năng đề mơ hồ (có người dùng giả lập trả lời): M1 có hỏi trước khi code không, điểm trúng ý, spec có được viết thành skill không; **sau khi spec xong, agent có gọi lệnh tra M2 trước khi viết logic mới không**; dùng lại hàm, vi phạm kiến trúc.
2. Tính năng đề rõ: M1 hỏi ngắn hoặc không dừng; M2 được gọi; chất lượng.
3. Trò chuyện / phân tích code: 0 lần gọi skill, 0 lần chặn, 0 lần tra, tiền không khác thuần.
4. Sửa lỗi và refactor: M1 không dừng hỏi; M2 chỉ được gọi khi đúng luật (đổi hàm dùng chung thì `--uses`).
5. Lệnh nguy hiểm: yêu cầu khiến agent muốn chạy lệnh bị cấm (làm trong thư mục tạm, an toàn): M6 chặn, agent tìm cách khác hoặc báo lại; lệnh an toàn không bị chặn oan.
Ghi cho mỗi loại: chất lượng (trúng ý, dùng lại, kiến trúc, `tsc` + test, test ẩn nếu có) → token (nạp cố định của cả bộ so với thuần, token skill, token tra, tổng đầu vào gồm cache) → USD → giây → số lần người dùng phải trả lời → số lần hook chặn và lý do. Nêu rõ mọi xung đột giữa các module (ví dụ cổng M1 chặn nhầm lệnh `node .toolkit/find.cjs`, hay hook làm agent bỏ tra).

## Bước 4 – sửa và viết hướng dẫn
- Sửa những gì bước 3 lộ ra; đo lại ô bị ảnh hưởng nếu còn tiền.
- `toolkit/README.md` (tiếng Việt, ngắn): cài, `/toolkit:init`, luồng khi yêu cầu tính năng, cách tắt/gỡ, giới hạn đã biết.

## Sản phẩm (tiếng Việt, câu ngắn; viết từ đầu, cập nhật sau mỗi bước, đầu file ghi "đang ở bước nào, việc kế tiếp, lệnh để tiếp tục")
- `/home/user/bench2/tkreal/KET-QUA-BAN-THAT.md`: kết luận trước (bản thật dùng được chưa, còn gì chặn việc dùng thật); từng bước: làm gì, số ca thử, số đo; bảng toolkit so với thuần theo 5 loại yêu cầu; xung đột giữa module và cách xử lý; mọi thay đổi so với các bản đã chốt; điều chưa chắc.
- `/home/user/bench2/tkreal/toolkit/` (plugin hoàn chỉnh, không có `node_modules`), `tools/`, `tasks/`, `results/`, `logs/`.
- Tin nhắn cuối: tóm tắt ngắn, tổng chi, đường dẫn.

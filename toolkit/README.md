# toolkit

Plugin cho Claude Code, dành cho dự án JS/TS. Gồm ba phần chạy chung:

| Phần | Làm gì | Dạng |
|---|---|---|
| Làm rõ yêu cầu | Trước khi sửa `src/`, agent soát yêu cầu, hỏi bạn những điểm còn hở (kèm mặc định), rồi ghi luật đã chốt thành skill `spec-<vùng>` | 1 skill + hook |
| Tra code dùng chung | Lệnh `node .toolkit/find.cjs` cho agent biết hàm nào đã có, code mới đặt ở đâu, ai đang dùng một hàm | lệnh trong dự án + 2 dòng chỉ dẫn |
| Hàng rào an toàn | Chặn lệnh shell phá hoại trước khi nó chạy | hook |

## Cài

Cần Node 18 trở lên và Claude Code.

```
claude --plugin-dir /đường/dẫn/tới/toolkit
```

Hoặc thêm repo chứa thư mục này làm marketplace rồi `/plugin install toolkit`.

Hàng rào an toàn và phần làm rõ yêu cầu chạy ngay khi plugin được bật, không cần bước nào nữa.

## `/toolkit:init` (một lần cho mỗi dự án)

Chạy trong thư mục gốc dự án (nơi có `package.json`). Lệnh này:

1. Chép lệnh tra vào `.toolkit/find.cjs`.
2. Thêm khối 2 dòng "Shared code (live lookup)" vào `CLAUDE.md`. Dự án chỉ có `AGENTS.md` thì thêm vào `AGENTS.md`. Chưa có file nào thì tạo `CLAUDE.md`.
3. Thêm `.toolkit/state/` và `.toolkit/questions.md` vào `.gitignore`.
4. Đọc code và **soạn nháp** `.toolkit/architecture.md`: mỗi thư mục chứa gì, được import gì, luật nào code đang giữ. Rồi dừng lại, nêu các tầng đã nhận ra và những chỗ chưa chắc.

Việc của bạn: đọc và sửa `.toolkit/architecture.md`. Bản nháp chỉ ghi những gì code đang làm. Điều bạn **muốn** nhưng code chưa có (ví dụ "hook đặt ở `src/hooks/`") thì bạn tự thêm. Phần giữa `<!-- short -->` và `<!-- /short -->` được in kèm mỗi lần tra, nên giữ 3–5 dòng.

Chạy lại bao nhiêu lần cũng được: không nhân đôi khối chỉ dẫn, không ghi đè `architecture.md` đã có, chỉ cập nhật `find.cjs` nếu plugin có bản mới. Nên commit `.toolkit/find.cjs`, `.toolkit/architecture.md` và `.claude/skills/spec-*`.

Lệnh tra cần gói `typescript` trong `node_modules` của dự án.

## Khi bạn yêu cầu một tính năng

1. Agent đọc yêu cầu và code liên quan, thường tra `find.cjs` ngay lúc này.
2. Nếu còn điểm hở mà bạn sẽ nhìn thấy: agent gửi **một danh sách** rồi dừng. Câu hỏi đánh số, mỗi câu có mặc định; các dòng "Assuming, unless you object"; một dòng "Not adding, unless you ask". Bạn trả lời "ok" hoặc sửa từng điểm. Nhiều nhất hai vòng hỏi.
3. Agent ghi spec vào `.claude/skills/spec-<vùng>/SKILL.md`, rồi mới viết code. Hook chặn mọi lần sửa `src/` trước bước này.
4. Tin nhắn cuối mở đầu bằng các giả định chưa được bạn xác nhận (nếu có).

Sửa lỗi có một cách đúng, refactor, câu hỏi về code: agent không dừng hỏi và không viết spec.

Đề đã rõ agent vẫn có thể dừng một lần để bạn xác nhận giả định (đo được 4/7 lượt). Trả lời "ok" là đi tiếp.

Đề chỉ một câu thì agent hỏi nhiều hơn (tới 10 câu). Đề nêu từ 3 luật trở lên thì tối đa 6 điểm. Muốn ít bị hỏi: viết rõ luật ngay trong yêu cầu.

## Lệnh bị chặn

| Lệnh | Vì sao | Làm gì thay |
|---|---|---|
| `pkill`, `killall`, `kill -9 -1` | giết theo tên, dễ trúng tiến trình khác | `kill <pid>` |
| `rm -r` ra ngoài dự án, hoặc xoá cả dự án | không lấy lại được | agent báo lại, bạn tự xoá |
| `git push --force`, `-f`, `--mirror`, `+nhánh` | mất commit trên remote | bạn tự chạy nếu thật sự cần |
| `git reset --hard`, `git clean -f`, `git checkout -- .`, `git checkout -f`, `git restore .` | mất việc chưa commit | `git stash`, hoặc khôi phục từng file |

Không bị chặn: `rm -rf node_modules`, `rm -rf dist/*`, `git push`, `git push --force-with-lease`, `git reset --soft`, `git stash`, `git clean -n`, `git restore --staged .`, `git checkout -- <file>`, `kill <pid>`.

Hook không biết bạn có yêu cầu lệnh đó hay không, nên chặn cả khi bạn bảo agent chạy. Cần thì bạn tự gõ trong terminal (hoặc `! lệnh` trong Claude Code).

## Tắt, gỡ

- Tắt tạm cả bộ: `/plugin disable toolkit` (hoặc bỏ `--plugin-dir`). Hai dòng trong `CLAUDE.md` vẫn còn và lệnh tra vẫn chạy được, vì nó nằm trong dự án.
- Gỡ khỏi một dự án: `node <plugin>/scripts/init.cjs --remove`. Xoá `find.cjs`, `.toolkit/state/`, khối 2 dòng và các dòng `.gitignore`. Giữ `architecture.md` và các spec.
- Chỉ tắt phần tra code: xoá khối "Shared code (live lookup)" khỏi `CLAUDE.md` / `AGENTS.md`.
- Không tắt riêng được phần làm rõ yêu cầu hay hàng rào an toàn; hai phần này dùng chung một bộ hook.

## Giới hạn đã biết

- Chỉ Claude Code. Chỉ JS/TS. Cổng "chưa hỏi thì chưa sửa" chỉ canh thư mục `src/` ở gốc dự án; dự án không có `src/` thì phần làm rõ yêu cầu chỉ còn là lời nhắc.
- Hàng rào đọc lệnh theo mẫu, không phải sandbox. Nó không thấy lệnh nằm trong script do agent tự viết bằng ngôn ngữ khác (Python, Node), `find -delete`, hay `rm -r` có biến chưa biết giá trị (loại cuối bị chặn luôn cho chắc).
- `rm -r` vào `/tmp` cũng bị chặn. Agent nên để file tạm trong dự án.
- Bản nháp kiến trúc chỉ phản ánh code hiện có; file lạc chỗ có thể bị hiểu là thói quen. Phải có người duyệt.
- Agent đôi khi hỏi cả với yêu cầu "đổi hành vi một hàm dùng chung". Nếu bạn trả lời "ok" cho mặc định của nó, nó làm theo mặc định đó, không theo câu chữ ban đầu. Đọc mặc định trước khi "ok".
- Mỗi tin nhắn tốn thêm khoảng 75 token lời nhắc; mỗi phiên thêm khoảng 390 token cố định. Yêu cầu tính năng tốn hơn khoảng 50–70% tiền so với không dùng plugin; trò chuyện và lệnh thường gần như không đổi (số đo trong `KET-QUA-BAN-THAT.md`).
- Luật kiến trúc chưa duyệt thì agent vẫn có thể đặt code sai chỗ (đo được 1 lượt với bản nháp, 0 lượt với bản đã duyệt).
- Chưa đo: người dùng thật, đề tiếng Việt, monorepo nhiều gói, model khác.

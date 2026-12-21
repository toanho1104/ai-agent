# Ghi chú triển khai M2 + M2a (theo kết quả thử ngày 21/12/2026)

Số liệu và giới hạn của phép thử: xem `KET-QUA-M2.md`. Bản mẫu: `plugin/`.

## Bản thật nên làm gì

1. **Lệnh tra cứu sống `find.cjs`** (`plugin/scripts/find.cjs`), `/toolkit:init` chép vào `.toolkit/` của dự án.
   - `node .toolkit/find.cjs <từ>`: hàm export khớp từ khoá (chữ ký, mô tả JSDoc, file:dòng, số file khác đang dùng), rồi danh sách mọi hàm export còn lại.
   - `node .toolkit/find.cjs --uses <tên>`: mọi file và dòng đang dùng hàm đó, đánh dấu file không có test riêng.
   - Mỗi lần gọi đọc lại `src/` bằng parser của TypeScript (0,3 giây trên app thử). Không có file danh mục, không có hook cập nhật, nên không có danh mục cũ.
   - Cần `typescript` trong `node_modules` của dự án.
2. **Hai dòng trong `CLAUDE.md`** (`plugin/templates/claude-block.md`). `init` nối vào cuối file có sẵn, không ghi đè.
3. **Skill `architecture`** sinh từ mẫu (`plugin/templates/architecture-SKILL.md`), đặt ở `.claude/skills/architecture/SKILL.md`. Chỉ chứa thứ ít đổi: thư mục nào chứa gì, hướng import, 4 quy tắc.
4. **Không hook.** Không `SessionStart`, không `PreToolUse`.

## Câu chữ nào ăn, câu nào không

- Ăn: "even a tiny one" và việc nêu đúng lệnh phải chạy. 62/62 lượt viết code tự gọi.
- Ăn: "Skip it for questions and for text-only or style-only changes." Trước khi thêm câu này, 4/4 lượt đối chứng gọi thừa; sau khi thêm, 0/6.
- Ăn: dòng cuối của `--uses` ("open each file above and make it right"), và nhãn `[no test]`. Chưa tách được tác dụng riêng, vì agent thuần cũng tự `grep` nơi dùng.
- Không cần: hook giữ cửa (P2). Chỉ chặn 2 lần trong 16 lượt, không đổi kết quả.
- Chưa rõ: skill `architecture`. Không có nhiệm vụ nào làm agent vi phạm kiến trúc.

## Bẫy đã gặp

- Agent ghi `src/` chủ yếu qua Bash (heredoc python, `sed -i`), ít qua Write/Edit. Hook chỉ khớp Write/Edit sẽ sót. Đây là một lý do nữa để không dựa vào hook.
- Skill đã nạp thì trong cùng tiến trình không đọc lại file, dù file đã đổi. Đừng để nội dung hay đổi (danh mục hàm) trong skill.
- Đặt danh mục trong `CLAUDE.md` rồi sinh lại: mỗi lần đổi phải ghi lại khoảng 2.000 token cache (1 lượt đo).
- Agent tra bằng từ mô tả tính năng, ít khi trúng tên hàm. Phần lớn lần tra, hàm đúng nằm ở danh sách "mọi hàm export khác". Vì vậy mô tả JSDoc một dòng trên hàm dùng chung là thứ làm lệnh tra có ích; hàm không có JSDoc chỉ hiện tên.
- Danh sách "mọi hàm export khác" lớn dần theo dự án (app thử: 540–1.050 token mỗi lần gọi). Dự án lớn cần đặt trần, ví dụ chỉ in các thư mục dùng chung, hoặc in theo vùng. Chưa thử.
- `find.cjs` chỉ quét `src/` và chỉ thấy export ở cấp ngoài cùng của file `.ts/.tsx/.js`. Không theo re-export qua file `index`, không thấy nơi dùng qua tên khác (alias).
- Nếu dự án có `AGENTS.md` mà chưa có `CLAUDE.md`: có dấu hiệu Claude Code đọc `AGENTS.md` thay thế (chưa kiểm). `init` tạo `CLAUDE.md` mới có thể làm `AGENTS.md` không còn được đọc. Cần kiểm trước khi phát hành.
- Bộ chạy thử: hai tiến trình cùng ghi `spend.json` làm mất sổ; lượt bị chặn vì hết hạn mức vẫn trả `subtype=success`. Bản sau phải khoá file và dò câu "hit your limit" trong kết quả.

## Nếu sau này cần ép nạp (P3)

`plugin-p3/` chạy được: `SessionStart` nạp bản chụp khi mở phiên, `/clear`, compact; bỏ qua khi resume. Trên app thử nó đạt ngang P1 với ít lượt hơn, tốn ~1.070 token mỗi phiên kể cả phiên chỉ trò chuyện. Phần "nối 1 dòng khi subagent thêm hàm" chưa viết.

## Thư mục

- `plugin/`: bản đề xuất (P1b). `plugin-round2/`: câu chữ vòng 1–2. `plugin-p2/`, `plugin-p3/`: hai phương án so sánh.
- `tasks/tasks.json`: nhiệm vụ và đáp án. `tasks/hidden/`: test ẩn. `base/`: app thử (TeamDesk + các hàm dùng chung thêm vào).
- `tools/run.py`, `tools/scen.py`, `tools/report.py`: bộ chạy, tình huống, bảng tổng hợp.
- `results/`: kết quả từng lượt; `results/invalid/`: lượt bị ngắt. `logs/`: log thô và diff từng lượt.

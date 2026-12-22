# Ghi chú triển khai M2 + M2a, đợt 2 (theo kết quả thử đêm 21–22/12/2026)

Số liệu và giới hạn: xem `KET-QUA-M2-V2.md`. Bản mẫu: `plugin/` = `plugin-v3/` (lệnh tra, `init`, mẫu) + hook `SessionStart` của `plugin-p3v2/`.

## Chọn bản nào (theo tiêu chí đã chốt, trên bộ kiểm)

- **Bản ép nạp P3v2 là bản duy nhất đạt cả ba ngưỡng** (dùng lại 4/4, sửa 4/4, vi phạm kiến trúc 0/4). Cài: `init --no-claude-md` + hook `SessionStart` trong `plugin/hooks/`. Đây là cấu hình đã thử.
- **Bản tự gọi V3 trượt ngưỡng dùng lại: 6/8 = 75%** (cần 80%). Hai lượt trượt đều ở một nhiệm vụ: hàm có sẵn tên lạ, agent thấy tên trong chỉ mục mà không nhận ra. Sửa và kiến trúc thì đạt (8/8, 0/6). Cài: `init` mặc định, bỏ `plugin/hooks/`.
- Chưa thử cấu hình gộp (hook + 2 dòng `CLAUDE.md`). Đừng phát hành bản gộp khi chưa đo.
- Các mục dưới đây đúng cho cả hai bản, trừ mục 2 và 4 của "Bản thật phải làm gì" (chỉ cho bản tự gọi).

## Bản thật phải làm gì

1. **Một lệnh tra cứu sống, `find.cjs`** (`plugin/scripts/find.cjs`). `/toolkit:init` chép vào `.toolkit/` của dự án. Mỗi lần gọi đọc lại code (0,6 giây trên app 100 file), không có file danh mục, không có hook cập nhật.
   - `node .toolkit/find.cjs <từ>`: tối đa 6 hàm export khớp nhất (chữ ký, mô tả, file:dòng, số file đang dùng). Nếu không hàm nào khớp đủ mọi từ đã hỏi thì in thêm **chỉ mục tên** của mọi hàm export còn lại, mỗi file một dòng, có trần 4.200 ký tự. Cuối cùng là vài dòng "code mới đặt ở đâu".
   - `node .toolkit/find.cjs --all`: chỉ in chỉ mục tên.
   - `node .toolkit/find.cjs --uses <tên>`: mọi nơi đang dùng hàm đó trong **cả dự án**, kèm dòng code, nhãn `[no test]`.
   - `node .toolkit/find.cjs --where`: bảng kiến trúc đầy đủ.
2. **Hai dòng trong `CLAUDE.md`** (`plugin/templates/claude-block.md`). `init` nối vào cuối file có sẵn.
3. **File `.toolkit/architecture.md`** thay cho skill `architecture`. Có hai phần: 4–5 dòng ngắn (lệnh tra in kèm mỗi lần) và bảng đầy đủ (`--where`). Nội dung riêng cho từng dự án: `init` soạn nháp, người dùng duyệt. Phải ghi cả **ngoại lệ cũ** ("hai file này là đồ cũ, đừng thêm").
4. **Không skill, không hook.**

## Bốn điều bắt buộc, rút từ lỗi thật

1. **`--uses` phải quét cả dự án, không chỉ `src/`.** Bản cũ chỉ quét `src/`. Agent tin danh sách của lệnh và thôi không tự `grep`, nên bỏ sót hai file trong `scripts/`. Kết quả: bản cũ trượt 2/5 (tự gọi) và 3/5 (ép nạp) nhiệm vụ sửa hàm dùng chung, trong khi agent thuần qua 6/6. Một lệnh tra thiếu sót tệ hơn không có lệnh tra.
2. **`--uses` phải đi theo tên đổi khi import, file `index` re-export, `export *`, `import * as`.** Bản mới đọc cây cú pháp và `paths` trong `tsconfig.json`. Nó cũng in "giá trị đi tiếp qua hàm nào" (hàm export gọi hàm này và ai dùng hàm đó), và "hàm cùng chủ đề theo tên hoặc mô tả" (để bắt cặp tạo chuỗi / đọc chuỗi).
3. **Khi `init` tạo `CLAUDE.md` mới mà dự án có `AGENTS.md`: dòng đầu phải là `@AGENTS.md`.** Đã kiểm: Claude Code chỉ đọc `AGENTS.md` khi chưa có `CLAUDE.md`. Có dòng import thì đọc lại được.
4. **Đừng ép nạp qua hook quá 10.000 ký tự.** Hook `SessionStart` phát 15.778 ký tự thì Claude Code thay bằng "Output too large", chỉ để lại 2.000 ký tự đầu và một đường dẫn file. Bản chụp 5.310 ký tự thì vào trọn.

## Câu chữ nào ăn, câu nào không

- Ăn: "even a tiny one", nêu đúng lệnh phải chạy, "Skip for questions and text-only or style-only edits".
- Ăn: in luật đặt file ngay trong kết quả lệnh tra. Agent luôn gọi lệnh tra trước khi viết code mới, nên luật luôn tới đúng lúc, không phụ thuộc việc skill có được nạp hay không.
- Ăn: chỉ mục chỉ có tên. Agent tự suy ra nghĩa từ tên (`monogram`, `squash`, `share`, `weekBounds`) rồi mở file xem. Không cần mô tả cho mọi hàm trong danh sách dài. Với hàm một dòng không có JSDoc, in luôn biểu thức trả về (`squash ⇒ s.replace(/\s+/g, " ").trim()`).
- Không ăn: bỏ chỉ mục mỗi khi "có vẻ khớp". Thử trên các câu hỏi thật của agent: luật dễ dãi giấu mất đáp án ở 3/6 câu hỏi đầu. Luật đang dùng: chỉ bỏ chỉ mục khi có một hàm khớp **mọi** từ đã hỏi.
- Không cần: skill `architecture`. Bản không skill có số vi phạm kiến trúc bằng bản có skill (0), và đỡ một dòng mô tả skill nạp mỗi phiên.

## Bẫy đã gặp

- Agent hay nối nhiều lệnh trong một lần gọi Bash (`find.cjs ...; cat ...; grep ...`). Đo token lệnh tra phải dùng sổ của chính lệnh (`.toolkit/state/calls.jsonl`), đừng đo đầu ra của cả lần gọi Bash.
- Agent dùng lệnh tra như công cụ tìm code (hỏi "csv export", "new task dialog"). Mỗi lần như vậy bản V2 in lại cả chỉ mục. Bản V3 chỉ in chỉ mục khi không có hàm nào khớp mọi từ.
- `find.cjs` bỏ qua `node_modules`, `.next`, `dist`, `build`, `out`, `coverage`, `public`, thư mục bắt đầu bằng dấu chấm ở gốc, và file `*.config.*` ở gốc. Dự án có thư mục sinh code khác thì phải thêm vào danh sách.
- Chỉ mục có trần 4.200 ký tự. Dự án vượt trần: file ít liên quan nhất bị gộp thành "thư mục: số hàm". Chưa thử trên dự án vượt trần.
- Bộ chạy thử: mỗi tiến trình một file sổ chi và khoá file; dò câu báo hết hạn mức; không khởi chạy bộ mới khi bộ cũ chưa xong (đêm nay có khoảng 45 giây chạy 5 lượt cùng lúc vì lỗi này).

## Nếu vẫn muốn ép nạp (P3)

`plugin-p3v2/` chạy được: hook `SessionStart` nạp chỉ mục tên + vài dòng kiến trúc (5.310 ký tự) khi mở phiên, `/clear`, compact; bỏ qua khi resume. Giá: khoảng 2.500 token mỗi phiên, kể cả phiên chỉ trò chuyện. Lợi: agent gọi lệnh tra ít hơn (khoảng 450–570 token mỗi nhiệm vụ, so với 1.400–1.800 của bản tự gọi). Chưa thử P3v2 sau compact, qua subagent, hay khi code đổi giữa phiên (bản chụp không được gửi lại).

## Thư mục

- `plugin/`: bản đề xuất (lệnh tra V3 + hook ép nạp). `plugin-v3/`: bản tự gọi chốt cuối vòng 2, đóng băng trước khi chạy bộ kiểm (`logs/plugin-v3.frozen.sha256`). `plugin-v1/`: điểm xuất phát (P1b đợt trước). `plugin-v2/`: bản đầu vòng 2. `plugin-p3/`: ép nạp bản cũ. `plugin-p3v2/`: ép nạp với lệnh tra mới.
- `app-large/`, `app-small/`: hai app thử. `gen/`: nguồn sinh app lớn.
- `tasks/tasks.json` (sinh từ `tools/mk_tasks.py`), `tasks/hidden/`: test ẩn. `tasks/arch-large.*`: văn bản kiến trúc của app lớn. `tasks/small/`: nhiệm vụ app nhỏ của đợt trước.
- `tools/run.py`, `scen.py`, `report.py`, `regrade.py`, `variants.json`, `depcruise.cjs`.
- `results/large`, `results/small`: kết quả từng lượt. `results/gen1`: thế hệ nhiệm vụ đầu (đã thay). `logs/`: log thô, diff, sổ chi.

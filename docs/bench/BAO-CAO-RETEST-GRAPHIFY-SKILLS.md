# Test lại: graphify và skill Next.js khi agent BẮT BUỘC phải dùng

> Ngày 18/12/2026. Bổ sung cho [BAO-CAO-BENCHMARK.md](BAO-CAO-BENCHMARK.md).
> Ở lần chạy trước, agent không dùng graphify (D) và không gọi skill Next.js (E), nên kết quả hai nhánh đó không nói lên gì. Lần này hai công cụ được **ép dùng bằng hook** và có **log chứng minh** agent đã dùng.

## TL;DR

| Nhánh | Cấu hình | Có dùng thật không | Token | Chi phí | Thời gian | Turn | Test | Điểm senior (chấm mù) |
|---|---|---|---:|---:|---:|---:|---:|---:|
| A | thuần (lần trước) | — | 6.09 M | $2.51 | 20.1 phút | 48 | 65 | 85 · **chấm lại: 88** |
| D | graphify, tự do (lần trước) | ❌ 0 lần tra graph | 2.91 M | $1.75 | 11.3 phút | 29 | 52 | 85 |
| Dx | graphify, ép **lỏng** (chỉ chặn Write/Edit) | ⚠️ 4 lần tra, 5 lần update | 4.47 M | $1.95 | 10.1 phút | 45 | 34 | 83 |
| **Dy** | graphify, ép **chặt** (chặn cả lệnh ghi qua Bash) | ✅ **11 lần tra, 7 lần update, bị chặn 4 lần** | 4.51 M | $2.20 | 11.4 phút | 41 | 34 | 85 |
| E | skill Next.js, tự do (lần trước) | ❌ 0 lần gọi | 4.25 M | $2.14 | 13.2 phút | 40 | 32 | 84 |
| **Ex** | skill Next.js, ép | ✅ **gọi 4 lần** (2 lúc đầu, 2 lúc review cuối) | 3.97 M | $2.03 | 13.1 phút | 41 | 25 | 85 |

**Kết luận:**
1. **graphify khi được dùng thật: tốn hơn, không tốt hơn.** So với D (không dùng), Dy tốn **+55% token và +26% chi phí** nhưng điểm vẫn 85. Lý do là app được viết từ đầu, nên graph gần như không có gì để chỉ. Toàn bộ output graphify trả về cho agent chỉ khoảng **4,100 ký tự (~1k token)**, vì agent tra cho có, kiểu `graphify outline ... | head -3`. Agent vẫn viết code như cũ, còn graph chỉ thêm turn.
2. **Skill Next.js khi được gọi thật: không đổi chi phí, chất lượng ngang.** Ex tốn $2.03, so với E $2.14 và A $2.51, còn điểm 85 so với 84 và 85/88. Tác động thật duy nhất đo được nằm ở **bước review cuối**: agent sửa 3 lỗi hiệu năng theo đúng quy tắc của Vercel. Lịch trước đó quét lại toàn bộ task cho từng ô ngày, giờ dùng map. Activity list giờ dùng set để tra. Command palette không còn dựng lại danh sách sau mỗi phím gõ. Rubric senior không đo được loại cải thiện này.
3. **Sai số giữa các reviewer là khoảng ±3 điểm.** Bằng chứng: chính code của A được một reviewer chấm 85, reviewer khác chấm 88. Mọi chênh lệch điểm trong lần test lại đều nằm trong mức nhiễu này.
4. **Phát hiện phụ:** agent Sonnet ghi file chủ yếu bằng `cat > file <<EOF` trong Bash, không dùng Write/Edit. Điều này đúng ở mọi nhánh, kể cả A. Vì vậy hook chỉ chặn Write/Edit (nhánh Dx) bị **lách mà agent không hề cố ý**, và phải chặn ở tầng Bash (nhánh Dy) mới ép được thật.

---

## 1. Cách ép dùng (và bằng chứng)

**Giữ nguyên mọi điều kiện so với lần trước:** cùng commit starter `e525d2b`, cùng prompt gốc, cùng model Sonnet, cùng runner, cùng cách đo. Graph được dựng đúng như nhánh D, bằng `graphify install --project --platform claude` rồi `graphify update .`. Bộ skill giống hệt nhánh E. Prompt chỉ thêm đúng một câu báo rằng hook đang ép dùng (xem `setup/prompts/prompt-{Dx,Dy,Ex}.txt`).

**Hook** nằm ở `setup/gates/gate.py` và được nạp qua `.claude/settings.json` của mỗi nhánh (bản sao: `<nhánh>/claude-settings.json`):

| | graphify (Dx/Dy) | skill Next.js (Ex) |
|---|---|---|
| Trước khi sửa code | Chặn nếu chưa từng tra graph (`outline/def/callers/importers/query...`), hoặc đã sửa ≥12 file kể từ lần tra trước | Chặn nếu chưa gọi **cả hai** skill `vercel-react-best-practices` và `vercel-composition-patterns` bằng Skill tool |
| Graph cũ | Chặn nếu đã sửa ≥12 file mà chưa chạy `graphify update .` | — |
| Khi agent muốn dừng | Bắt chạy `graphify update .` rồi dùng graph rà lại công việc (một lần) | Bắt gọi lại cả hai skill và review `src/` theo quy tắc của chúng (một lần) |
| Cả hai | Cấm `pkill`/`killall`: lần trước D đã tắt nhầm server của nhánh khác. Dy cũng thử làm vậy và bị chặn. |  |

**Nhật ký** nằm ở `<nhánh>/gate/audit.jsonl` và `state.json`:

| | Số lần tra graph | `graphify update` | Bị hook chặn | Số file ghi vào src (đếm được) |
|---|---:|---:|---:|---:|
| D (lần trước) | 0 | 1 | — | — |
| Dx | 4 (1 outline, 2 query, 1 callers) | 5 | 1 lần dừng + 1 lần pkill | **0** (vì agent ghi qua Bash nên hook không thấy) |
| **Dy** | **11** (5 outline, 2 query, 2 importers, 2 callers) | 7 | **4** (2 lần sửa file, 1 pkill, 1 lần dừng) | 45 |
| **Ex** | Skill: `react-best-practices` ×2, `composition-patterns` ×2 | — | 1 (lần dừng) | — |

Lưu ý: Ex tự gọi cả hai skill ngay từ đầu nhờ câu dặn trong prompt, nên gate sửa file chưa phải chặn lần nào. Ex chỉ đọc SKILL.md, tức phần mục lục của skill (khoảng 10k ký tự). Agent **không mở** file quy tắc chi tiết nào trong `rules/`, trong khi bộ Vercel có 70 quy tắc.

## 2. Token và chi phí

| Nhánh | Input | Cache ghi | Cache đọc | Output | **Tổng** | Chi phí |
|---|---:|---:|---:|---:|---:|---:|
| D (tự do) | 58 | 130,984 | 2,683,653 | 95,992 | 2,910,687 | $1.75 |
| Dx (ép lỏng) | 88 | 135,788 | 4,238,268 | 98,214 | 4,472,358 | $1.95 |
| **Dy (ép chặt)** | 82 | 150,862 | 4,242,908 | 116,922 | **4,510,774** | **$2.20** |
| E (tự do) | 74 | 150,984 | 3,982,530 | 113,703 | 4,247,291 | $2.14 |
| **Ex (ép)** | 70 | 144,215 | 3,718,632 | 107,648 | **3,970,565** | **$2.03** |

- **graphify:** Dy so với D là **+55% token, +26% chi phí, +12 turn**. Phần tăng thêm đến từ các vòng tra cứu và update, không phải từ việc agent đọc code ít đi. Agent vẫn `cat`/`sed` file như cũ.
- **Skill:** Ex so với E là **−7% token, −5% chi phí**, nằm trong mức nhiễu ±20%. Nạp skill tốn chừng 2.5k token mỗi lần, khoảng 10k token cho 4 lần gọi. Cái giá này không đáng kể.

## 3. Chất lượng code (chấm mù, cùng rubric)

Bốn bản A, Dx, Ex, Dy được ẩn danh thành S1–S4 theo thứ tự ngẫu nhiên, mọi dấu vết thư viện bị xóa, và chấm bởi 4 reviewer **mới**. **A được chấm lại** để làm mốc hiệu chỉnh sai số. Bài review đầy đủ nằm ở `review-retest/`.

| Nhánh | Tổng | Tính năng /30 | Đúng /20 | Bảo mật /10 | DS /10 | A11y /10 | Test /10 | Kiến trúc /10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A (chấm lại) | **88** | 29 | 16 | 8 | 9 | 8 | 9 | 9 |
| Dy graphify ép chặt | 85 | 29 | 16 | 7 | 9 | 8 | 8 | 8 |
| Ex skill ép | 85 | 29 | 16 | 8 | 9 | 8 | 7 | 8 |
| Dx graphify ép lỏng | 83 | 29 | 15 | 7 | 9 | 8 | 7 | 8 |

- **Không nhánh nào bị ép dùng mà tốt hơn nhánh thuần.** A vẫn đứng đầu nhờ nhiều test hơn (65 so với 25–34) và code dễ đọc hơn.
- **Bug lặp lại y hệt các lần trước**, dù có hay không có graphify hoặc skill:
  - validate import nông, có thể làm app crash vĩnh viễn;
  - undo trên task lặp lại để lại bản sao;
  - đổi role bị ghi thành `member.added`;
  - lệch ngày do múi giờ khi nhập giờ làm thủ công.

  Đây là giới hạn của model và đề bài, không phải thứ graphify hay skill React sửa được.
- Ex có một bug riêng: nút "move down" trên board nhảy 2 vị trí. Dy có một bug riêng: dự án đã lưu trữ vẫn xóa được task.
- Tôi tự kiểm tra trên ảnh chụp: thẻ "Done in last 7 days" ở A, D và **Dy** hiển thị 6, các nhánh khác hiển thị 3. Theo biểu đồ, 7 ngày gần nhất chỉ có 3 task hoàn thành, nên 6 là lỗi lệch 1 ngày (tính thành cửa sổ 8 ngày). Reviewer không bắt được lỗi này.

## 4. UI

Ảnh ghép nằm trong `compare-forced/`, gồm A, D, Dy (hàng trên) và E, Ex, Dx (hàng dưới). Ảnh lẻ ở `<nhánh>/screenshots-v2/`. Các nhánh đều trả về 14/14 route 200 và 0 lỗi console.

![dashboard](compare-forced/01-dashboard.jpg)
![board](compare-forced/04-board.jpg)

Thêm: [chi tiết task](compare-forced/06-task-detail.jpg) · [danh sách task](compare-forced/05-tasks.jpg) · [reports](compare-forced/11-reports.jpg) · [command palette](compare-forced/17-command-palette.jpg)

Vì dùng chung design system nên UI gần như giống nhau. Ép dùng graphify hay skill không tạo khác biệt nào về giao diện.

## 5. Phán quyết sau khi test lại

| | Lần trước (tự do) | Lần này (ép dùng) | Kết luận |
|---|---|---|---|
| **graphify** | Không được dùng, nên số liệu rẻ là nhiễu | Được dùng thật: tốn hơn 26%, điểm không đổi, graph trả về ~1k token thông tin | ❌ **Với dự án viết mới, graphify là chi phí thuần.** Nó chỉ có lý do tồn tại khi phải *hiểu* một codebase có sẵn và lớn. Ngay cả trường hợp đó, bài test excalidraw cũng cho kết quả lẫn lộn (−37% và +75%). |
| **Skill Next.js (Vercel)** | Không được gọi | Được gọi thật: chi phí không đổi, có 3 sửa lỗi hiệu năng đúng sách ở vòng review, điểm không đổi | ➖/✅ **Rẻ và vô hại, có ích nhỏ khi dùng làm checklist review cuối.** Đừng kỳ vọng nó nâng chất lượng tổng thể. Agent chỉ đọc mục lục, không đọc 70 quy tắc chi tiết. |

**Gợi ý cho toolkit:**
- **graphify:** chỉ bật khi repo đã lớn (khoảng 50k dòng trở lên) và tác vụ là *sửa hoặc khám phá* code cũ, không phải viết mới. Nếu bật thì phải ép bằng hook ở tầng Bash; nhắc nhở mềm vô dụng.
- **Skill tri thức (Vercel):** đừng để chờ agent tự gọi. Gắn nó vào một **bước review bắt buộc lúc kết thúc** (Stop hook như Ex) là cách rẻ nhất để có tác dụng thật.
- **Hook phải chặn ở tầng Bash**, không chỉ Write/Edit, vì agent thường ghi file bằng heredoc.

### Vị trí các file
- Code: branch `bench/dx-graphify-forced-loose`, `bench/dy-graphify-forced`, `bench/ex-nextjs-skills-forced`.
- `docs/bench/{Dx,Dy,Ex}/`: runner.log, kết quả check, metrics-fixed.json, nhật ký gate, settings hook, ảnh chụp.
- `docs/bench/setup/gates/gate.py`: script hook dùng để ép.
- `docs/bench/review-retest/`: 4 bài review và ánh xạ ẩn danh.

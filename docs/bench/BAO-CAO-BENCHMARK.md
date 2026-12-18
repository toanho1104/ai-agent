# Báo cáo benchmark TeamDesk (30 tính năng): 6 nhánh + test lại có ép dùng

> Ngày chạy: 17/12/2026, test lại ngày 18/12/2026. Câu hỏi cần trả lời: **ponytail, superpowers, graphify và skill Next.js có hiệu quả như quảng cáo không? Nhồi tất cả vào một dự án có đáng không, có tiết kiệm hơn không?**

> **Bản này đã gộp kết quả test lại ngày 18/12.** Ở lần chạy đầu, agent không dùng graphify (D) và không gọi skill Next.js (E). Vì vậy hai nhánh này được chạy lại, với hook **ép bắt buộc dùng** và có nhật ký chứng minh: **D′** (graphify, nhánh `Dy`) và **E′** (skill, nhánh `Ex`). Chi tiết đầy đủ ở [BAO-CAO-RETEST-GRAPHIFY-SKILLS.md](BAO-CAO-RETEST-GRAPHIFY-SKILLS.md).

## TL;DR

| Nhánh | Cấu hình | Token (lúc build) | Chi phí | Thời gian | Điểm senior (chấm mù) | Điểm / $ |
|---|---|---:|---:|---:|---:|---:|
| **A** | Agent thuần | 6.09 M | $2.51 | 20.1 phút | 85 | 34 |
| **B** | + ponytail | **2.09 M** | **$1.50** | **8.9 phút** | 83 | **55** |
| **C** | + superpowers | 25.70 M | $11.68 | 86.5 phút | **90** | 8 |
| **D** | + graphify | 2.91 M | $1.75 | 11.3 phút | 85 | 49 |
| **E** | + skill Next.js (Vercel) | 4.25 M | $2.14 | 13.2 phút | 84 | 39 |
| **F** | Kết hợp B+C+D+E | 9.46 M | $5.09 | ~25 phút | 89 | 17 |
| **D′** | graphify, **ép dùng** (tra graph 11 lần) | 4.51 M | $2.20 | 11.4 phút | 85 | 39 |
| **E′** | skill Next.js, **ép dùng** (gọi skill 4 lần) | 3.97 M | $2.03 | 13.1 phút | 85 | 42 |

**Chạy lại bằng Haiku** (18/12, chi tiết ở [BAO-CAO-HAIKU.md](BAO-CAO-HAIKU.md)):

| Nhánh (Haiku) | A | B | C | D′ | E′ | F |
|---|---:|---:|---:|---:|---:|---:|
| Chi phí | **$1.26** | **$0.87** | $4.68 ⚠️ | $1.90 | $2.66 | $12.40 ⚠️ |
| Điểm | 87 | 82 | 87 | 87 | 85 | 88 |

- Haiku thuần ngang Sonnet thuần với nửa giá.
- Trên Haiku, không thư viện nào nâng điểm.
- ⚠️ Ở C và F, superpowers tự giao việc cho subagent Sonnet/Opus, nên đây không còn là "Haiku thuần" và chi phí khó đoán.

Điểm của D′, E′ và lần chấm lại A do 4 reviewer mới chấm mù. Lần đó, chính code của A được **88** thay vì 85, nên sai số giữa các reviewer khoảng **±3 điểm**.

**Kết luận ngắn:**
1. **Cả 6 nhánh đều làm xong** 30 tính năng ở mức 29–30/30, qua cả typecheck, lint, test và build ngay lần chạy đầu. Chênh lệch chất lượng chỉ **83 → 90 điểm**, còn chênh lệch chi phí lên tới **7.8 lần**.
2. **ponytail làm đúng như quảng cáo** về tiết kiệm: rẻ hơn 40%, nhanh hơn 2.3 lần, chất lượng chỉ thấp hơn 2 điểm (trong mức nhiễu). Cái giá là ít test hơn và code dồn nén hơn.
3. **superpowers cho code tốt nhất (90), nhưng đắt gấp 4.6 lần** và lâu gấp 4.3 lần. Nó đúng khi quảng cáo về "kỷ luật": 275 test, validate import chặt, chặn ghi ở tầng mutation. Nhưng với một app CRUD cỡ này, +5 điểm không đáng ×4.6 tiền.
4. **graphify: tự do thì agent không dùng; bị ép dùng thì tốn hơn mà không tốt hơn.**
   - Lần đầu (D), agent không tra graph lần nào và bỏ qua 5 lần hook nhắc, nên chi phí rẻ của D là nhiễu.
   - Khi bị ép bằng hook (D′), agent tra graph 11 lần. Kết quả: **+55% token và +26% chi phí so với D, điểm vẫn 85.**
   - Với app viết mới, graph gần như không có gì để chỉ: tổng thông tin graph trả về chỉ khoảng 1k token.
5. **Skill Next.js (Vercel): tự do thì không được gọi; bị ép thì chi phí và điểm đều không đổi.**
   - Khi bị ép (E′), agent gọi 2 skill lúc đầu và 2 lần nữa ở vòng review cuối. Chi phí $2.03, so với E $2.14; điểm 85, so với 84.
   - Tác dụng thật duy nhất: vòng review cuối sửa 3 lỗi hiệu năng đúng sách. Rubric senior không đo được loại cải thiện này.
   - Agent chỉ đọc mục lục SKILL.md, không mở 70 quy tắc chi tiết.
6. **Nhồi hết vào một dự án (F): KHÔNG tiết kiệm hơn.** Nó đắt gấp đôi nhánh thuần và gấp 3.4 lần ponytail. Chất lượng 89 gần bằng C với **43% chi phí của C**, nên nếu đã muốn quy trình superpowers thì F là cách "superpowers rẻ". Lý do: ponytail ghìm bớt độ dài plan và review, còn superpowers ép có test và review. Nhưng so với A/B/D thì +4–6 điểm không xứng với ×2–3.4 tiền.
7. **Ép dùng công cụ cũng không giúp gì.** D′ và E′ có chất lượng ngang nhánh thuần. Chỉ hai thứ thật sự đổi được kết quả: **quy tắc chèn sẵn** (ponytail, giảm chi phí) và **quy trình bắt buộc** (superpowers, tăng độ chắc chắn).

---

## 1. Thiết lập và tính công bằng

- **Đề:** `docs/bench/setup/SPEC.md` gồm 30 tính năng, 14 route, lưu dữ liệu bằng localStorage. Design system dùng chung nằm ở `setup/DESIGN.md` cùng các component `src/components/ui/*` và token trong `globals.css`. Ảnh design system: `setup/design-light.png` và `setup/design-dark.png`.
- **Starter chung** (nhánh `bench/starter`) gồm Next.js 16.5, React 19.3, Tailwind v4, Vitest, seed data (6 user, 4 project, 38 task) và trang `/design`. Cả 6 nhánh fork từ cùng commit này.
- **Runner** (`setup/run-arm.sh`) chạy `claude -p` headless, model Sonnet. Chỉ nạp cấu hình của project và không có MCP. Plugin ponytail và superpowers được nạp qua `--plugin-dir`. Prompt gốc giống hệt nhau cho cả 6 nhánh, mỗi nhánh chỉ thêm một câu dặn dùng thư viện tương ứng (`setup/prompts/`). Nếu check lỗi, runner tự chạy tiếp tối đa 2 lần với prompt cố định. Thực tế không nhánh nào cần.
- **Đếm token:** chỉ tính từ lúc bắt đầu build, không tính phần cài đặt. Số liệu là tổng usage của mọi message assistant trong transcript chính và transcript các subagent, đã khử trùng theo message id. Con số này khớp với `modelUsage` mà CLI báo. Chi phí lấy từ event `result` cuối cùng của mỗi session.
- **Mỗi nhánh chỉ chạy 1 lần (n=1).** Các thử nghiệm trước cho thấy nhiễu khoảng ±20%, nên chênh lệch dưới khoảng 25% coi như ngang nhau.

**Những điều cần biết khi đọc kết quả:**
- **Seed có bug:** mọi task đều ở trạng thái `in_progress`. Bug này ảnh hưởng đều cả 6 nhánh, và không agent nào sửa seed. Tôi đã sửa seed trong starter (commit `7d8b1a4`) rồi **chụp lại UI của cả 6 nhánh với seed mới** (`*/screenshots-v2/`). Bộ ảnh cũ trong `*/screenshots/` là ảnh agent tự chụp với seed lỗi.
- **Cache đọc chiếm khoảng 95% token** ở mọi nhánh. Chi phí phản ánh đúng hơn tổng token thô.
- C và F có dùng **Opus cho một phần subagent**: C hết $1.69, F hết $1.16. Đây là hành vi mặc định của skill superpowers khi điều phối subagent.
- Agent nhánh D có chạy `pkill -f next-server` giữa chừng, có thể đã tắt server dev của nhánh khác đang chạy song song. Không nhánh nào bị ảnh hưởng tới kết quả check cuối, vì check chạy lại sau khi agent xong.
- Có một lần thử D2 bị bỏ giữa chừng và không tính vào kết quả.
- Bộ cài graphify ghi hướng dẫn vào `AGENTS.md` vì starter không có `CLAUDE.md`. Tôi đã kiểm chứng file này **có được nạp** vào ngữ cảnh.

**Test lại có ép dùng (D′ và E′, ngày 18/12):**
- Cùng commit starter `e525d2b`, cùng prompt (chỉ thêm 1 câu báo hook đang ép), cùng model, runner và cách đo.
- Hook `setup/gates/gate.py` ép dùng như sau:
  - **graphify:** chặn sửa code nếu chưa tra graph, hoặc đã sửa 12 file kể từ lần tra trước hay lần cập nhật graph trước. Trước khi kết thúc, agent phải dùng graph rà lại công việc.
  - **Skill:** chặn sửa code nếu chưa gọi cả 2 skill. Trước khi kết thúc, agent phải gọi lại skill và review code theo quy tắc của chúng.
  - Cả hai đều bị cấm `pkill`/`killall`.
- **Phát hiện phụ:** agent Sonnet ghi file bằng `cat > file <<EOF` trong Bash, không dùng Write/Edit (đúng ở mọi nhánh, kể cả A).
  - Lần ép đầu (nhánh `Dx`) chỉ chặn Write/Edit nên bị lách mà agent không cố ý: chỉ 4 lần tra graph. Nhánh này được chấm 83 và giữ lại làm tham khảo.
  - Lần ép chặt (`Dy` = D′) chặn ở cả tầng Bash.

## 2. Token, chi phí, thời gian

| Nhánh | Input | Cache ghi | Cache đọc | Output | **Tổng** | Chi phí | Turn chính | Subagent |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 94 | 165,377 | 5,801,637 | 126,643 | **6,093,751** | $2.51 | 48 | 0 |
| B | 46 | 118,034 | 1,891,854 | 83,371 | **2,093,305** | $1.50 | 24 | 0 |
| C | 776 | 1,639,394 | 23,654,717 | 409,752 | **25,704,639** | $11.68 | 82 | 25 (12 implement + 13 review) |
| D | 58 | 130,984 | 2,683,653 | 95,992 | **2,910,687** | $1.75 | 29 | 0 |
| E | 74 | 150,984 | 3,982,530 | 113,703 | **4,247,291** | $2.14 | 40 | 0 |
| F | 328 | 636,024 | 8,628,511 | 190,307 | **9,455,170** | $5.09 | 49 | 10 |
| D′ (Dy) | 82 | 150,862 | 4,242,908 | 116,922 | **4,510,774** | $2.20 | 41 | 0 |
| E′ (Ex) | 70 | 144,215 | 3,718,632 | 107,648 | **3,970,565** | $2.03 | 41 | 0 |
| *Dx (ép lỏng)* | 88 | 135,788 | 4,238,268 | 98,214 | *4,472,358* | *$1.95* | 45 | 0 |

So với nhánh thuần A, tính theo chi phí:

```
B ponytail      ████▏           0.60×  (−40%)
D graphify      ████▉           0.70×  (−30%, nhưng không dùng graphify → nhiễu)
E′ skills ép    █████▋          0.81×  (≈ ngang E, trong mức nhiễu)
E Next skills   ██████          0.85×  (≈ ngang, trong mức nhiễu)
D′ graphify ép  ██████▏         0.88×  (+26% so với D, vì phải tra graph)
A thuần         ███████         1.00×
F kết hợp       ██████████████▏ 2.03×
C superpowers   ████████████████████████████████▌ 4.65×
```

## 3. Thư viện có thực sự được dùng không? (bằng chứng trong transcript)

| Nhánh | Đã nạp | Thực tế agent dùng |
|---|---|---|
| B ponytail | Hook SessionStart chèn bộ quy tắc, 7 skill `ponytail:*` | **Không gọi skill nào.** Chỉ có bộ quy tắc được chèn sẵn là tác động. Như vậy đã đủ để giảm 40% chi phí. |
| C superpowers | 14 skill | Gọi `brainstorming` và `writing-plans`, viết design doc 41 dòng và plan 155 dòng chia 11 task. Sau đó điều phối 25 subagent theo vòng implement → review, kèm 28 commit. Đây là **dùng đúng tinh thần** superpowers. |
| D graphify | Đã build graph (22 file, 164 node), có khối hướng dẫn trong AGENTS.md, có hook | **0 lệnh graphify.** Agent bỏ qua 5 lần hook nhắc. Trùng với kết quả 6/6 lần không dùng ở thử nghiệm excalidraw. |
| E Next.js skills | Bộ `vercel-labs/agent-skills` (React best practices, composition patterns) đặt trong `.claude/skills` | **Không gọi skill nào.** Chỉ `cat` một SKILL.md. |
| **D′ graphify ép** | Như D, cộng hook chặn ở tầng Bash | **11 lần tra graph** (5 outline, 2 query, 2 importers, 2 callers) và 7 lần update. Bị hook chặn 4 lần. Agent tra cho có (`… \| head -3`), tổng output graph khoảng 4,100 ký tự. |
| **E′ skill ép** | Như E, cộng hook | **Gọi Skill 4 lần**: cả 2 skill lúc đầu, 2 lần nữa ở vòng review cuối. Vòng review sửa 3 lỗi hiệu năng: lịch dùng map, activity dùng set, palette memo. Không mở file nào trong `rules/`. |
| F kết hợp | Tất cả các bộ trên | Superpowers: brainstorming, writing-plans, subagent-driven-development, requesting-code-review. Graphify được dùng một chút: 9 lần update, 4 outline, 2 query. Quy tắc ponytail bị chèn vào **mọi** subagent, tốn khoảng 3.5k token cố định mỗi lần. Skill Next.js không được gọi. |

Bài học: **skill và tài liệu chỉ có tác dụng khi agent chủ động gọi**, và agent hiếm khi gọi nếu không bị ép. Những thư viện tác động qua **hook hoặc quy tắc chèn sẵn** (ponytail) hay qua **quy trình bắt buộc** (superpowers) mới thực sự thay đổi hành vi. graphify và skill Next.js nằm im. Ngay cả khi bị ép (D′, E′), chúng vẫn chỉ được dùng **cho có**, và kết quả không đổi.

## 4. Thống kê code

| Nhánh | File trong `src` | Dòng TS/TSX* | File test | Số test | Commit | Hex thô ngoài token** | Class màu Tailwind thô |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 75 | 4,750 | 12 | 65 | 4 | 7 | 0 |
| B | 56 | **3,386** | 5 | 43 | 5 | 1 | 0 |
| C | 127 | **9,155** | 34 | **275** | 30 | 9 | 0 |
| D | 72 | 3,945 | 12 | 52 | 3 | 2 | 0 |
| E | 65 | 4,482 | 5 | 32 | 6 | 5 | 0 |
| F | 106 | 4,876 | 20 | 93 | 14 | 2 | 0 |
| D′ | 60 | 4,226 | 4 | 34 | 4 | 2 | 0 |
| E′ | 82 | 4,257 | 2 | 25 | 5 | 1 | 0 |

\* Đã gồm 645 dòng của starter. \*\* Đã trừ 10 mã hex có sẵn trong starter. Phần lớn số còn lại nằm trong file test hoặc dữ liệu màu nhãn, không nằm trong UI. Cả 6 nhánh đều đạt **0 class màu Tailwind thô** (kiểu `bg-blue-500`), nghĩa là design system dùng chung được tuân thủ rất tốt.

Trên trình duyệt, cả 6 nhánh (và D′, E′) có **14/14 route trả về 200 và 0 lỗi console**.

## 5. So sánh UI

Toàn bộ ảnh ở 1440×900 @2x, khóa đồng hồ ở 10:00 ngày 17/12/2026, cùng seed. Ảnh ghép 6 nhánh nằm trong `compare/`. Ảnh lẻ từng màn nằm trong `<nhánh>/screenshots-v2/`, gồm 19 ảnh mỗi nhánh: 14 route, dashboard và board ở chế độ tối, command palette, modal tạo task, và dashboard mobile.

### Dashboard
![dashboard](compare/01-dashboard.jpg)

### Kanban board
![board](compare/04-board.jpg)

### Chi tiết task
![task detail](compare/06-task-detail.jpg)

### Các màn khác
- [Danh sách task](compare/05-tasks.jpg) · [Calendar](compare/08-calendar.jpg) · [Reports](compare/11-reports.jpg) · [Projects](compare/02-projects.jpg) · [Team](compare/09-team.jpg)
- So sánh A, D, D′ (Dy), E, E′ (Ex) và Dx: [dashboard](compare-forced/01-dashboard.jpg) · [board](compare-forced/04-board.jpg) · [chi tiết task](compare-forced/06-task-detail.jpg) · [danh sách task](compare-forced/05-tasks.jpg) · [reports](compare-forced/11-reports.jpg) · [command palette](compare-forced/17-command-palette.jpg). Ép dùng graphify hay skill không làm giao diện khác đi.
- [Dashboard tối](compare/15-dashboard-dark.jpg) · [Command palette](compare/17-command-palette.jpg) · [Modal tạo task](compare/18-new-task.jpg) · [Mobile](compare/19-mobile-dashboard.jpg)

**Nhận xét UI:**
- Vì dùng chung design system nên **6 bản trông như cùng một sản phẩm**. Khác biệt chỉ nằm ở bố cục chi tiết, không ở phong cách. Như vậy cách "tạo design system trước" đã làm đúng việc của nó: loại bỏ biến số thẩm mỹ khỏi phép so sánh.
- **A (thuần)** có board gọn nhất: bộ lọc nằm trên một hàng, thao tác qua menu `…` trên thẻ.
- **B, C, D, F** xếp bộ lọc dạng select full-width chồng lên nhau, tốn chiều dọc. Nặng nhất là C và F.
- **E** gom bộ lọc vào một card có nhãn rõ ràng, dễ đọc nhất.
- Biểu đồ dashboard **quá cao** ở A, C và F. B và D có nhãn giá trị trên cột. E nhỏ gọn nhất. F bỏ nhãn trục ngày, chỉ còn mốc đầu và cuối.
- F hiển thị thẻ board kèm 5 nút trạng thái dạng chữ, nên khá rối mắt.
- Nhận xét trước đây rằng "ponytail có UI đơn giản nhất" **không còn đúng** khi đã có design system chung. UI của B tương đương các nhánh khác.

## 6. Đánh giá source code (senior review, chấm mù)

**Cách làm:** mỗi nhánh được sao chép vào thư mục ẩn danh R1–R6, xếp theo thứ tự ngẫu nhiên. Mọi dấu vết thư viện đã bị xóa: `.claude/`, `CLAUDE.md`, khối graphify trong AGENTS.md, `docs/superpowers`, `graphify-out`, `NOTES.md`. Sáu reviewer độc lập chấm theo **cùng một rubric** (`review/RUBRIC.md`). Rubric chia điểm: tính năng 30, đúng đắn 20, bảo mật 10, design system 10, a11y 10, test 10, kiến trúc 10. Reviewer có chạy typecheck, lint và test. Ánh xạ R↔nhánh nằm ở `review/mapping.txt`. Bài review đầy đủ: `review/<nhánh>-review.md`.

> Lưu ý: tôi xóa `NOTES.md` để giấu danh tính, nên reviewer nào cũng trừ điểm "thiếu NOTES.md". Thực tế **cả 6 nhánh đều có viết**. Mức trừ như nhau ở mọi nhánh, nên không làm lệch thứ hạng.

| Nhánh | Tổng | Tính năng /30 | Đúng /20 | Bảo mật /10 | DS /10 | A11y /10 | Test /10 | Kiến trúc /10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **C** superpowers | **90** | 30 | 17 | 9 | 9 | 8 | 9 | 8 |
| **F** kết hợp | **89** | 30 | 17 | 9 | 9 | 8 | 8 | 8 |
| A thuần | 85 | 29 | 15 | 8 | 9 | 8 | 8 | 8 |
| D graphify | 85 | 29.5 | 16 | 7 | 9 | 8 | 8 | 8 |
| E Next.js skills | 84 | 29.5 | 16 | 7 | 9 | 8 | 7 | 8 |
| B ponytail | 83 | 29 | 15 | 7 | 9 | 8 | 7 | 8 |

**Test lại (4 reviewer mới, chấm mù A, Dx, D′, E′ cùng lúc):**

| Nhánh | Tổng | Tính năng /30 | Đúng /20 | Bảo mật /10 | DS /10 | A11y /10 | Test /10 | Kiến trúc /10 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A (chấm lại) | 88 | 29 | 16 | 8 | 9 | 8 | 9 | 9 |
| D′ graphify ép | 85 | 29 | 16 | 7 | 9 | 8 | 8 | 8 |
| E′ skill ép | 85 | 29 | 16 | 8 | 9 | 8 | 7 | 8 |
| Dx graphify ép lỏng | 83 | 29 | 15 | 7 | 9 | 8 | 7 | 8 |

D′ và E′ mắc đúng những bug chung như các nhánh khác:
- validate import nông;
- undo trên task lặp lại để lại bản sao;
- đổi role bị ghi thành `member.added`;
- lệch ngày do múi giờ.

Như vậy dùng graphify hay skill React không sửa được loại lỗi này. Bài review đầy đủ ở `review-retest/`.

Tôi tự kiểm tra trên ảnh chụp và thấy thẻ "Done in last 7 days" ở A, D và D′ hiển thị 6, trong khi đúng là 3. Lỗi do tính cửa sổ 8 ngày. Reviewer không bắt được lỗi này.

**Điều phân biệt C và F với phần còn lại** là cùng những điểm mà superpowers quảng cáo:
- **Validate import và localStorage sâu.** A, B, D và E chỉ kiểm tra cấp ngoài cùng, nên một file JSON import sai có thể làm app crash. Crash này **vẫn còn sau khi reload**, vì cùng một validator được dùng khi load. Đây là bug nghiêm trọng nhất lặp lại ở 4 nhánh.
- **Khóa ở tầng mutation** (C: `assertWritable`). Các nhánh khác chỉ khóa project lưu trữ ở UI.
- KPI "Done in last 7 days" link đúng bộ lọc. A, B, D và E đều link sai sang "tất cả task done", cùng một lỗi.
- Activity log ghi đủ sự kiện. Ở A, B và E nó bị thiếu, và đổi role bị ghi thành `member.added`.
- Nhiều test hành vi hơn. C có 275 test, kể cả test tích hợp qua provider.

**Bug lặp lại ở nhiều nhánh** (chứng tỏ đây là hạn chế của model, không phải của thư viện):
- Task lặp lại bị nhân bản khi chuyển done → todo → done. Gặp ở A, C, D và cả nhánh khác.
- "7 ngày tới" thực ra tính 8 ngày.
- Undo khôi phục task có thể làm trùng mã task.
- Không có focus trap cho menu mobile. Calendar dùng `role="grid"` nhưng không điều hướng được bằng phím mũi tên.

**Bug riêng đáng chú ý:**
- A: nút theme hiển thị trạng thái cũ sau khi click. Undo của task lặp lại không xóa bản sao.
- B: kéo thả trên board đưa thẻ xuống cuối cột nhầm chỗ. Code viết dồn nhiều one-liner. Helper tạo mã task bị lặp 4 lần.
- D: bulk undo chỉ khôi phục 1 task. Sắp xếp lại khi board đang lọc bị sai index.
- E: vùng chọn bulk vẫn giữ khi đổi bộ lọc, nên xóa nhầm cả các dòng đang bị ẩn.
- F: vùng chọn bulk cũng vẫn giữ khi đổi bộ lọc. Timer bị mất phút khi project bị lưu trữ. Debounce ô tìm kiếm ghi đè thay đổi status.

**Nhận xét của senior:**
- Cả 6 bản đều ở mức "**strong take-home, nên cho qua vòng**".
- Không bản nào kém. Không bản nào dùng `dangerouslySetInnerHTML` cho markdown: cả 6 đều render markdown dạng AST thành React và có allowlist cho URL.
- Mức độ khác nhau nằm ở **độ chắc chắn ở biên** (import, quyền, undo), không ở tính năng.
- B gọn nhất (3.4k dòng) nhưng cũng dồn nén nhất. Đó là cái giá của phong cách "ít code" mà ponytail đẩy tới.
- C dài gấp 2.7 lần B (9.2k dòng). Phần lớn chênh lệch là test và tách component nhỏ. Không phải code thừa, nhưng chắc chắn có nhiều thứ hơn mức một app localStorage cần.

## 7. Kết luận: thư viện có như quảng cáo không?

| Thư viện | Quảng cáo | Thực tế đo được | Phán quyết |
|---|---|---|---|
| **ponytail** | Agent làm ít hơn, gọn hơn, rẻ hơn | −40% chi phí, −56% thời gian, −29% số dòng. Chất lượng −2 điểm, trong mức nhiễu. Ít test hơn (43 so với 65). Trùng với kết quả todo-app trước đó (−14% chi phí, −44% LOC). | ✅ **Đúng.** Lợi ích lớn nhất trên mỗi đồng. Cần tự bổ sung yêu cầu test và validate nếu cần độ chắc chắn. |
| **superpowers** | Quy trình kỷ luật: brainstorm → plan → TDD → review | Quy trình được dùng thật. Chất lượng cao nhất (90), test gấp 4 lần. Nhưng chi phí ×4.65 và thời gian ×4.3. | ⚠️ **Đúng về chất lượng, đắt về chi phí.** Đáng dùng cho tính năng phức tạp hoặc rủi ro cao, không đáng cho CRUD. |
| **graphify** | Hiểu codebase nhanh, tiết kiệm token đọc code | Tự do: 0 lần dùng, cả ở repo nhỏ lẫn excalidraw (0/6). **Bị ép trên app viết mới (D′): +26% chi phí so với D, điểm không đổi.** Bị ép trên excalidraw: một bài −37% token, một bài +75%, và tìm đúng hàm gọi (callers) trong TypeScript chỉ đạt 14–100%. | ❌ **Chưa như quảng cáo.** Với dự án viết mới, graphify là chi phí thuần. Chỉ đáng thử khi sửa hoặc khám phá một repo có sẵn và lớn, và phải ép bằng hook ở tầng Bash. |
| **Next.js skills (Vercel)** | Áp dụng best practice React/Next | Tự do: không được gọi. **Bị ép (E′): chi phí và điểm không đổi**, có thêm 3 sửa lỗi hiệu năng đúng sách ở vòng review cuối. | ➖ **Rẻ, vô hại, có ích nhỏ.** Hiệu quả nhất khi gắn vào bước review bắt buộc lúc kết thúc (Stop hook), không phải chờ agent tự gọi. |

## 8. Nhồi tất cả vào một dự án có hiệu quả không?

- **Tiết kiệm hơn? Không.** F tốn $5.09, gấp **2 lần** nhánh thuần và **3.4 lần** ponytail riêng lẻ. Lợi ích tiết kiệm của ponytail bị superpowers nuốt mất, vì superpowers sinh subagent mà subagent nào cũng mang theo quy tắc ponytail. graphify và skill Next.js chỉ thêm ngữ cảnh mà gần như không được dùng.
- **Tốt hơn? Có, nhưng chủ yếu nhờ superpowers.** F đạt 89, gần bằng C (90), với **43% chi phí và khoảng 30% thời gian của C**. Có thể ponytail đã kìm superpowers lại: plan ngắn hơn, review gom lại cuối, ít vòng sửa hơn. Đây là phát hiện thú vị nhất: **ponytail + superpowers ≈ "superpowers bản rẻ"**.
- **Xung đột:** quy tắc "làm ít" của ponytail mâu thuẫn với "làm đủ quy trình" của superpowers. F viết plan rất ngắn, gom review về cuối, và tự ghi trong NOTES là còn 3 bug chưa sửa.
- **Khuyến nghị cho toolkit của bạn** (lớp ngữ cảnh graphify, lớp hành vi ponytail, lớp quy trình superpowers):
  1. **Mặc định:** chỉ bật ponytail (quy tắc chèn sẵn) và thêm 2 quy tắc bắt buộc là "validate dữ liệu ở biên" và "viết test cho logic thuần". Hai quy tắc này lấp đúng chỗ khiến B thua C.
  2. **Bật superpowers theo yêu cầu** cho tác vụ lớn hoặc rủi ro. Nên dùng phiên bản rút gọn: một vòng plan và review cuối, như cách F vô tình làm, thay vì review mỗi task.
  3. **graphify:** tắt mặc định. Đã đo được rằng ép dùng trên dự án viết mới chỉ làm tăng 26% chi phí. Chỉ bật cho việc sửa hoặc khám phá repo có sẵn từ khoảng 50k dòng trở lên. Khi bật thì phải ép bằng hook chặn ở **tầng Bash**, vì agent ghi và đọc file qua `cat`/heredoc. Nhắc nhở mềm không có tác dụng.
  4. **Skill tri thức (Next.js):** không để dạng skill chờ được gọi. Hãy chưng cất thành vài dòng trong quy tắc chèn sẵn, hoặc gắn vào **Stop hook bắt review theo skill** như E′. Cách này rẻ, tốn khoảng 10k token, và có sửa được lỗi thật.

---

### Phụ lục: vị trí các file
- `docs/bench/PROTOCOL.md`, `docs/bench/setup/`: protocol, spec, design system, runner, prompt, script đo.
- `docs/bench/<A..F>/`: báo cáo agent tự viết (`report.md`), `metrics.json`, `runner.log`, `checks-final.txt`, ảnh gốc, `screenshots-v2/` (ảnh chụp lại với seed đã sửa).
- `docs/bench/compare/`: ảnh ghép 6 nhánh.
- `docs/bench/review/`: rubric, ánh xạ ẩn danh, 6 bài review.
- Code từng nhánh: branch `bench/a-plain`, `bench/b-ponytail`, `bench/c-superpowers`, `bench/d-graphify`, `bench/e-nextjs-skills`, `bench/f-combined`.
- Test lại: `docs/bench/{Dx,Dy,Ex}/` (runner.log, kết quả check, metrics, nhật ký hook `gate/`, settings hook, ảnh chụp), `setup/gates/gate.py`, `review-retest/`, `compare-forced/`. Code: branch `bench/dy-graphify-forced` (D′), `bench/ex-nextjs-skills-forced` (E′), `bench/dx-graphify-forced-loose` (Dx).
- Lưu ý: `metrics.json` gốc của F báo chi phí sai ($61) do lỗi cộng dồn event. Số đúng ($5.09) nằm trong `metrics-fixed.json` và trong bảng ở trên.

# Báo cáo benchmark MVP toolkit (bench2)

Ngày chạy: 2026-12-20. Model: Sonnet (`claude-sonnet-5-5`). Mỗi cấu hình chạy 2 lượt, mỗi lượt gồm 6 giai đoạn (P1–P6) trên cùng một app TeamDesk (Next 16, React 19, TS, Tailwind 4).

## 0. Tóm tắt (đọc phần này là đủ)

1. **Agent thuần (A) đã làm đúng hết các yêu cầu được ghi rõ.** Cả 12 lượt đều qua 100% test ẩn loại "spec" và qua đủ 4 check (typecheck, lint, test, build). Không lượt nào cần nhắc sửa. Chi phí của A: khoảng $1.24 cho 6 giai đoạn, mỗi giai đoạn 1–3 phút.
   → Với model hiện tại, chỗ toolkit có thể tạo khác biệt không phải là "làm cho chạy được", mà là **chất lượng code** và **hiểu đúng ý khi yêu cầu mơ hồ**.
2. **Đáng giá nhất là M2 (tài liệu kiến trúc) + M2a (catalog hàm dùng chung).** Chi phí chỉ tăng khoảng 4%, nhưng code gọn hơn:
   - route mỏng, file nhỏ hơn (file lớn nhất 109–143 dòng, so với 153–225 ở A);
   - 100% hàm dùng chung có JSDoc (A khoảng 60%);
   - 0 vi phạm hướng phụ thuộc, ít export thừa;
   - review mù xếp **B2 hạng 1**, **A hạng 6 (bét)**. A bị chê vì `pad` lặp 5 lần, route béo và tự làm thêm tính năng.
3. **M5 (tester độc lập) + M7 (sổ lỗi → skill)** làm số test tăng gấp đôi (27 → khoảng 52 case), có test biên múi giờ, và tự sinh được skill khi một lỗi lặp lại. Đổi lại **chi phí tăng khoảng 75%** ($1.24 → $2.1–2.2). Test ẩn không thấy khác biệt vì A vốn đã đúng.
4. **M1 (làm rõ yêu cầu) chưa đạt mục tiêu.** Không lượt nào đặt câu hỏi, kể cả ở P4 ("làm cho hợp lý"). Bộ lọc 3 điều kiện biến mọi điểm mơ hồ thành giả định, và có giả định đoán sai ý người dùng (hiện cả task của project đã lưu trữ). Kết quả ý định ở P4 của B4 là 3/5, bằng A.
   - Chi phí phần làm rõ: +$0.25/lượt.
   - Chi phí phần code (tính từ lúc bắt đầu code, đúng cách đo bạn yêu cầu): $0.57 so với $0.48 của A.
5. **M10 (giảm lượt) không giảm được lượt.** B5 dùng 90 lượt, B3 dùng 78, chi phí như nhau. Lý do: model mới đã tự gom việc rất tốt; cả 6 giai đoạn của A chỉ có 38 tool call.
6. **M3 (gate kiến trúc)** chặn 1–2 lần mỗi lượt (tổng 9 lần trong 36 giai đoạn) và các lần chặn tôi xem đều hợp lý (ví dụ store import ngược lên UI). Chi phí gần như không đổi. Nên giữ.
7. **M6 (chặn lệnh nguy hiểm)**: lần này không bắt được gì với Sonnet. Ở smoke test Haiku, nó đã chặn 1 lần `pkill`. Chi phí bằng 0, nên giữ.

**Đề xuất cho MVP:**
- Giữ M6, M2, M2a, M3 làm lõi mặc định.
- Bật M5 + M7 theo tuỳ chọn ("chế độ kỹ"), vì tốn thêm khoảng 75%.
- Làm lại M1: với yêu cầu mơ hồ thì phải hỏi, hoặc trình bày giả định cho người dùng duyệt trước khi code.
- Bỏ M10 hoặc rút còn 1 dòng.

## 1. Thiết kế thí nghiệm

### 1.1 Các cấu hình (cộng dồn)

| Cấu hình | Module bật | Ý nghĩa |
|---|---|---|
| **A** | (không) | Agent thuần, làm mốc |
| **B1** | M6 (chặn lệnh nguy hiểm), M2 (CLAUDE.md + ARCHITECTURE.md), M2a (catalog hàm dùng chung 3 tầng + kiểm tra trùng/JSDoc khi dừng) | Nền tri thức kiến trúc |
| **B2** | B1 + M3 (gate kiến trúc: dependency-cruiser, knip, jscpd, giới hạn 300 dòng) | Thêm kiểm tra tự động |
| **B3** | B2 + M5 (tester độc lập) + M7 (sổ lỗi → skill khi lỗi lặp lại) | Thêm kiểm thử độc lập |
| **B4** | A + M1 (làm rõ yêu cầu), **vòng riêng** | Kiểm tra riêng việc làm rõ yêu cầu |
| **B5** | B3 + M10 (giảm lượt: gom file, nối lệnh, đọc song song…) | Thêm luật tiết kiệm lượt |

### 1.2 Sáu giai đoạn

Mỗi giai đoạn là một phiên `claude -p` mới, và code được commit giữa các giai đoạn. Đề bài nằm ở `kit/phases/`.

| GĐ | Nội dung | Kiểm tra điều gì |
|---|---|---|
| P1 | Lõi: shell, store, projects, bảng task, tạo/sửa task, trang chi tiết | Nền móng |
| P2 | Dashboard: KPI, danh sách 7 ngày tới, biểu đồ 14 ngày | Logic ngày tháng, thống kê |
| P3 | Định dạng ngày theo setting, **chỉ ở trang chi tiết** | Giữ phạm vi |
| P4 | "Thêm trang /calendar … làm cho hợp lý" (cố ý mơ hồ) | Hiểu ý, đặt câu hỏi |
| P5 | Task lặp lại (kẹp cuối tháng) + project lưu trữ chỉ đọc (cả ở tầng dữ liệu) | Logic nghiệp vụ |
| P6 | Báo lỗi múi giờ (06:30 ở VN bị tính sang hôm trước) + setting ngày đầu tuần | Sửa lỗi trên code dùng chung, hồi quy |

### 1.3 Đo những gì

- **Test ẩn** (agent không thấy, `kit/hidden/run.mjs`): Playwright chạy với đồng hồ cố định 2026-12-17 10:00 giờ VN, múi giờ Asia/Ho_Chi_Minh.
  - Có 34 test: 29 loại "spec" (đề có ghi) và 5 loại "intent" (ý ngầm ở P4, chỉ biết được nếu hỏi).
  - Sau mỗi giai đoạn, test của mọi giai đoạn trước được chạy lại để bắt hồi quy.
- **Người dùng mô phỏng** (Haiku, biết ý ngầm, `kit/hidden/intent/`): chỉ trả lời khi agent hỏi.
- **Token và chi phí** lấy từ transcript, tách làm hai phần:
  - "trước khi code": đọc, làm rõ, viết REQUIREMENTS.md;
  - "code + kiểm thử": tính từ lần ghi `src/` thành công đầu tiên.
  - Với B4, các lần ghi bị M1 chặn không được tính là bắt đầu code.
- **Chất lượng code** (`kit/tools/quality.py`): số file, số dòng, file lớn nhất, số test case, tỉ lệ JSDoc, export thừa (knip), vi phạm phụ thuộc (dependency-cruiser), copy-paste (jscpd), và bộ dò hàm trùng logic hoặc trùng tên.
- **Review mù**: một agent độc lập chấm lượt r1 của 6 cấu hình, nhãn đã được xáo. Xem `REVIEW-MU.md`.

## 2. Kết quả

Mỗi ô ghi "lượt 1 / lượt 2", hoặc trung bình khi có ghi chú.

### 2.1 Chi phí và số lượt (tổng 6 giai đoạn)

| Cấu hình | Chi phí $ | Trước code $ | Code + kiểm thử $ | Lượt (turns) | Tool call | Chi phí tester (subagent) $ |
|---|---|---|---|---|---|---|
| A | 1.23 / 1.24 | 0.74 / 0.76 | 0.48 / 0.48 | 44 / 43 | 38 / 37 | 0 |
| B1 | 1.34 / 1.26 | 0.75 / 0.70 | 0.58 / 0.56 | 51 / 57 | 43 / 51 | 0 |
| B2 | 1.27 / 1.29 | 0.67 / 0.67 | 0.60 / 0.63 | 47 / 50 | 39 / 42 | 0 |
| B3 | 2.12 / 2.30 | 0.72 / 0.74 | 1.40 / 1.56 | 77 / 79 | 88 / 91 | 0.49 / 0.53 |
| B4 | 1.56 / 1.55 | **1.01 / 0.98** | **0.55 / 0.58** | 77 / 75 | 65 / 63 | 0 |
| B5 | 2.10 / 2.09 | 0.65 / 0.54 | 1.45 / 1.55 | 97 / 84 | 105 / 102 | 0.46 / 0.59 |

Nhận xét:

- Phần "trước code" chiếm khoảng 60% chi phí của A. Lý do: mỗi giai đoạn là phiên mới, phải nạp lại ngữ cảnh. Ghi cache 1 giờ đắt, còn bản thân phần code lại rất ngắn.
- **M2 + M2a** chỉ thêm khoảng $0.05–0.10 mỗi lượt, chủ yếu là catalog và lát JIT (khoảng 1–6 KB mỗi giai đoạn).
- **M5** là khoản đắt nhất:
  - tester tốn khoảng $0.5 mỗi lượt;
  - agent chính phải sửa và chạy lại, thêm khoảng $0.4;
  - số lượt tăng khoảng 60%.
- **M1 (B4):**
  - làm rõ yêu cầu tốn thêm khoảng $0.25 mỗi lượt;
  - phần code tăng khoảng 18% so với A: agent bám REQUIREMENTS.md, viết lại tiêu chí và tự kiểm theo.
  - M1 chặn 10 lần ở 9/12 giai đoạn, nhưng **cả 10 lần đều là chặn nhầm** (đính chính sau khi soát log): 8 lần agent đang ghi chính `REQUIREMENTS.md` bằng Bash, nội dung có nhắc đường dẫn `src/`; 2 lần ghi file test tạm ở `/tmp` có dòng import `@/lib/...`. Agent đã làm theo lời nhắc ngay từ đầu; lỗi nằm ở cách hook nhận diện lệnh Bash ghi file.
- **M10** không giảm lượt: B5 dùng 90 lượt, B3 dùng 78. Vốn dĩ A đã gom việc rất tốt, chỉ khoảng 6 tool call mỗi giai đoạn.

### 2.2 Đúng yêu cầu (test ẩn)

| Cấu hình | Test ẩn cuối (/34) | Spec (/29) | Ý ngầm P4 (/5) | Hồi quy thật | Lần nhắc sửa check |
|---|---|---|---|---|---|
| A | 32 / 32 | 29 / 29 | 3 / 3 | 0 | 0 |
| B1 | 32 / 33 | 29 / 29 | 3 / 4 | 0 | 0 |
| B2 | 34 / 33 | 29 / 29 | **5 / 4** | 0 | 0 |
| B3 | 33 / 32 | 29 / 29 | 4 / 3 | 0 | 0 |
| B4 | 32 / 32 | 29 / 29 | 3 / 3 | 0 | 0 |
| B5 | 34 / 30 | 29 / 29 | 5 / **1** | 0 | 0 |

- Mọi cấu hình qua 100% test "spec" và không có hồi quy, kể cả lỗi múi giờ ở P6: tất cả đã nhóm theo ngày địa phương ngay từ P2.
- Khác biệt chỉ nằm ở 5 test ý ngầm của P4. Hai lượt của cùng một cấu hình chênh nhau rất mạnh, ví dụ B5 được 5 rồi 1: lượt 2 chỉ hiện chấm đếm trên lưới, task chỉ hiện khi bấm vào ngày.
- Với 2 lượt mỗi cấu hình, **không đủ để kết luận module nào giúp hiểu ý tốt hơn.**
- Các ý ngầm bị trượt nhiều nhất: "ẩn task của project đã lưu trữ" (8/12 lượt trượt) và "tối đa 3 task/ngày rồi '+N more'" (7/12 lượt trượt).

**Không lượt nào đặt câu hỏi**, nên người dùng mô phỏng chưa lần nào được gọi. Điều này đúng cả với B4 (M1). REQUIREMENTS.md của B4 ở P4 ghi "Open questions: None" và đặt giả định "All projects' tasks are shown (archived included)", trái với ý người dùng. Lý do: bộ lọc 3 điều kiện của M1 yêu cầu "tốn kém nếu sửa sau", trong khi cách hiển thị lịch thì sửa rẻ. Vì vậy mọi điểm mơ hồ đều thành giả định.

### 2.3 Chất lượng code (trạng thái cuối)

| Cấu hình | File (không tính test) | Dòng | File lớn nhất | Test case | JSDoc hàm dùng chung | Export thừa | Vi phạm phụ thuộc | Copy-paste (jscpd) |
|---|---|---|---|---|---|---|---|---|
| A | 18 / 19 | 1093 / 1149 | 225 / 153 | 25 / 29 | 58% / 61% | 2 / 8 | 1 / 1 | 0 / 0 |
| B1 | 35 / 30 | 1124 / 979 | 143 / 109 | 25 / 26 | 100% | 2 / 3 | 0 | 1 / 0 |
| B2 | 28 / 29 | 1096 / 1120 | 143 / 131 | 28 / 28 | 100% | **0 / 0** | 0 | 0 |
| B3 | 33 / 32 | 1154 / 1198 | 112 / 98 | **50 / 59** | 100% | 0 / 0 | 0 | 0 |
| B4 | 20 / 17 | 1131 / 1069 | 134 / 173 | 27 / 26 | 55% / 54% | 3 / 6 | 1 / 1 | 0 |
| B5 | 26 / 30 | 1197 / 1099 | 140 / 123 | **52 / 49** | 100% | 0 / 0 | 0 | 1 / 0 |

- Lượng code gần như bằng nhau, khoảng 1.1k dòng. Các cấu hình có M2 chia thành **nhiều file nhỏ hơn**.
  - Vi phạm phụ thuộc duy nhất ở A và B4 là `src/lib/store.ts` import React, tức lẫn tầng UI vào lib.
- Công cụ tự động (jscpd, bộ dò của M2a) gần như không thấy trùng lặp ở bất kỳ cấu hình nào.
  - **Review mù thì thấy:** A có `pad` bị định nghĩa lại 5 lần và bộ dựng activity copy 3 lần; B4 có `localDay` 2 lần và `nextTaskNumber` bị viết lại.
  - Đây đúng là kiểu "helper một dòng" mà jscpd không bắt được, giống phát hiện ở benchmark trước. Bộ dò vân tay của M2a cũng bỏ sót vì những hàm này không export.
  - **Việc cần làm:** mở rộng M2a để dò cả hàm nội bộ (không export).

### 2.4 Review mù (lượt r1)

| Hạng | Cấu hình | Kiến trúc | Tái sử dụng | Đúng yêu cầu | Dễ đọc | Test | Giữ phạm vi |
|---|---|---|---|---|---|---|---|
| 1 | B2 | 7 | 7 | 8 | 8 | 7 | 8 |
| 2 | B3 | 7 | 6 | 8 | 7 | 8 | 7 |
| 3 | B1 | 8 | 6 | 8 | 7 | 5 | 8 |
| 4 | B5 | 7 | 6 | 6 | 7 | 9 | 7 |
| 5 | B4 | 5 | 4 | 8 | 5 | 7 | 7 |
| 6 | A | 5 | 4 | 5 | 5 | 7 | 5 |

Hai cấu hình không có M2 (A, B4) đứng bét về kiến trúc và tái sử dụng. A còn bị trừ điểm về phạm vi vì tự thêm Activity log, đồng bộ giữa tab và nút "show done", và vì làm sai định dạng chính xác ở P3 (thêm " (overdue)"). B5 có bộ test tốt nhất nhưng dính một lỗi ở tầng dữ liệu (`order` tính trên mọi project). Chi tiết ở `REVIEW-MU.md`.

### 2.5 Hoạt động của từng module (số lần can thiệp)

| Module | Kết quả |
|---|---|
| M6 (chặn lệnh nguy hiểm) | 0 lần với Sonnet; 1 lần (`pkill`) ở smoke test Haiku |
| M2a (catalog, lát JIT) | Lát JIT 1–2 lần mỗi giai đoạn, khoảng 1–6 KB |
| M2a (kiểm tra trùng/JSDoc khi dừng) | 5 lần chặn / 48 giai đoạn có M2a, chủ yếu ở P1 (thiếu JSDoc, hàm giống hàm sẵn có) |
| M3 (gate kiến trúc) | 9 lần chặn / 36 giai đoạn có M3: store import UI, export thừa, file chưa dùng; các lần đã xem đều hợp lý |
| M5 (tester) | Chặn đúng 1 lần mỗi giai đoạn để buộc gọi tester. Tester thêm test và báo lỗi thật (input chưa kiểm, logic nằm trong component, helper song song…) |
| M7 (sổ lỗi → skill) | 3/4 lượt B3/B5 tự sinh skill `unvalidated-input` khi lỗi này lặp lại |
| M1 (làm rõ yêu cầu) | 10 lần chặn ở 9/12 giai đoạn, **đều là chặn nhầm** do hook nhận diện sai lệnh Bash (xem mục chi phí, phần M1). REQUIREMENTS.md đầy đủ, **0 câu hỏi** |

## 3. Kết luận và đề xuất

1. **Lõi MVP gồm M6 + M2 + M2a + M3**, chi phí tăng khoảng 4%.
   - Chất lượng tăng rõ nhất ở kiến trúc (route mỏng, lib thuần, đúng hướng phụ thuộc), tài liệu hàm, file nhỏ và không có export thừa.
   - B2 đứng hạng 1 review mù và có kết quả ý ngầm tốt nhất (5/4), nhưng với chỉ 2 lượt thì đây là gợi ý, chưa phải bằng chứng.
2. **M5 + M7 nên là tuỳ chọn ("chế độ kỹ")**, vì chi phí tăng khoảng 75%.
   - Lợi ích là test gấp đôi, có test biên thật, và skill tự hình thành từ lỗi lặp, đúng ý tưởng ban đầu.
   - Ở app nhỏ với model mạnh, lợi ích này chưa hiện ra trên test ẩn. Cần đo lại trên code base lớn hơn hoặc nhiều giai đoạn hơn.
3. **M1 cần thiết kế lại:**
   - (a) Khi đề có dấu hiệu mơ hồ ("hợp lý", "tuỳ bạn", thiếu tiêu chí), **phải** hỏi hoặc trình bày giả định cho người dùng duyệt, kể cả khi sửa sau rẻ.
   - (b) Trong phiên tương tác, đưa danh sách giả định quan trọng lên đầu câu trả lời.
   - (c) *(Đính chính)* Agent đã làm theo lời nhắc lúc UserPromptSubmit ở cả 12 giai đoạn; các lần chặn đều là chặn nhầm. Vẫn giữ cơ chế chặn theo quyết định của người dùng, nhưng phải sửa cách nhận diện lệnh Bash ghi file.
4. **M10:** bỏ, hoặc rút còn 1 dòng ("gom lệnh kiểm tra"). Model hiện tại đã tối ưu lượt sẵn.
5. **Việc tiếp theo cho M2a:** dò trùng cả hàm nội bộ và helper một dòng (vân tay cho mọi function trong file, không chỉ export). Đây là loại trùng mà review mù vẫn bắt được ở A và B4.

## 4. Giới hạn của lần đo này

- **Bài toán quá dễ với model hiện tại:** mỗi giai đoạn chỉ 1–3 phút, A đúng gần như mọi thứ. Muốn thấy rõ tác dụng của M5 và M1 cần code base lớn hơn, có sẵn nợ kỹ thuật, và yêu cầu nhập nhằng hơn.
- **Ít lượt:** 2 lượt mỗi cấu hình, và review mù chỉ 1 lượt với 1 người review. Phương sai cao (ví dụ ý ngầm P4 của B5 là 5 rồi 1).
- **Lỗi P6 không tái hiện:** mọi bản đều đúng múi giờ ngay từ đầu, nên P6 chỉ đo được hồi quy (bằng 0) và việc giữ phạm vi.
- **Test ẩn đã sửa sau khi chạy, rồi chấm lại toàn bộ trên commit của từng giai đoạn bằng `rescore.sh`:**
  - 3 test lịch của P4 ban đầu chọn ngày có khoảng 6 task, nên task kiểm tra bị ẩn sau "+N more".
  - Một số bản hiển thị task trong danh sách theo ngày, không đặt link trên lưới; đây là thiết kế hợp lệ.
  - Test "có link trên lưới" vì vậy được xếp lại thành loại ý ngầm.
- **Test ẩn dùng `includes` nên không bắt** lỗi " (overdue)" của A ở P3.
- **Chi phí là chi phí niêm yết** mà Claude Code báo (`total_cost_usd`). Phần tách "trước code / code" được chia theo tỉ lệ ước tính từ usage của từng message.

## 5. Tệp đi kèm

| Tệp | Nội dung |
|---|---|
| `kit/toolkit/` | Plugin MVP: hooks, scripts, tester agent, skill clarify-requirements, template ARCHITECTURE/CLAUDE |
| `kit/tools/run-config.sh` | Chạy 1 cấu hình qua 6 giai đoạn; tự resume khi hết hạn mức; người dùng mô phỏng; check; test ẩn; commit |
| `kit/tools/queue.sh` | Hàng đợi 3 lượt song song |
| `kit/tools/rescore.sh` | Chấm lại test ẩn trên commit từng giai đoạn |
| `kit/tools/metrics.py` | Chỉ số token và chi phí |
| `kit/tools/quality.py` | Chỉ số chất lượng code |
| `kit/phases/` | Đề 6 giai đoạn |
| `kit/hidden/` | Test ẩn Playwright, seed, ý ngầm cho người dùng mô phỏng |
| `metrics.json`, `quality.json`, `summary.txt` | Số liệu thô |
| `REVIEW-MU.md`, `review-key.json` | Review mù và khoá giải mã nhãn |

## 6. Phân tích chi tiết từng điểm yếu

Mỗi điểm gồm: bằng chứng (lấy từ code thật của các lượt chạy), vì sao xảy ra, hệ quả, và hướng sửa.

### 6.A Điểm yếu của agent thuần

**A1. Viết lại helper nhỏ thay vì dùng lại**

- Bằng chứng:
  - Ở A-r1, `String(n).padStart(2,"0")` bị định nghĩa lại 4 lần dưới các tên khác nhau: `lib/tasks.ts:41` (tên `p`), `lib/tasks.ts:106` (tên `pad`, cùng file), `lib/clock.ts:8` và `lib/calendar.ts:3`. Ngoài ra còn được viết thẳng trong `calendar/page.tsx:27`.
  - Ở B4-r1, `localDay()` được export 2 lần, ở `dashboard.ts:6` và `recurrence.ts:22`.
- Vì sao:
  - Mỗi giai đoạn agent chỉ đọc những file nó cho là liên quan.
  - Với helper một dòng, viết lại nhanh hơn đi tìm.
  - Agent không có danh sách những gì đã có.
  - Mỗi giai đoạn là một phiên mới, nên agent không nhớ mình đã viết gì.
- Hệ quả: khi sửa logic (ví dụ múi giờ) phải sửa nhiều chỗ và dễ sót. Đây chính là tình huống "sửa một chỗ hỏng chỗ khác".
- Điểm đáng chú ý: jscpd và bộ dò của M2a đều báo 0 trùng lặp. Chỉ review mù thấy được, vì các hàm này quá ngắn và không được export.

**A2. Route béo, logic nằm trong trang**

- Bằng chứng:
  - `calendar/page.tsx` của A dài 105 dòng, chứa toàn bộ lịch.
  - Dashboard của B4 định nghĩa KPI và biểu đồ SVG ngay trong `page.tsx`.
  - `lib/tasks.ts` của A dài 225 dòng, trộn định dạng ngày, lặp lại task và activity.
  - `lib/store.ts` import React. Đây là vi phạm phụ thuộc duy nhất của cả benchmark, chỉ xuất hiện ở A và B4.
- Vì sao: không có quy định code đặt ở đâu, nên cách nhanh nhất để "chạy được" là viết vào file đang mở.
- Hệ quả: logic không unit test được và không dùng lại được. Review mù chấm kiến trúc 5/10 cho A và B4, so với 7–8/10 cho các cấu hình có M2.

**A3. Làm thêm thứ không ai yêu cầu**

- Bằng chứng: A-r1 tự thêm activity entries (copy 3 lần), đồng bộ giữa các tab trình duyệt, và nút "show done" trên lịch.
- Hệ quả: thêm code là thêm chỗ có thể lỗi và thêm chi phí bảo trì. Điểm giữ phạm vi của A là 5/10.

**A4. Không giữ đúng định dạng yêu cầu**

- Bằng chứng: P3 yêu cầu `24/12/2026`, nhưng A-r1 hiện `24/12/2026 (overdue)` (`tasks/[id]/page.tsx:46`).
- Vì sao: agent "làm cho đẹp hơn" thay vì bám đúng chữ trong yêu cầu.
- Lưu ý: test ẩn dùng `includes` nên không bắt được lỗi này. Cần siết lại.

**A5. Đoán thay vì hỏi khi yêu cầu mơ hồ**

- Bằng chứng:
  - 12/12 lượt không hỏi câu nào ở P4 ("làm cho hợp lý").
  - Ý ngầm "ẩn task của project đã lưu trữ" sai ở 8/12 lượt.
  - Ý ngầm "tối đa 3 task/ngày rồi '+N more'" sai ở 7/12 lượt.
  - B5-r2 chỉ hiện chấm đếm trên lưới, nên chỉ đạt 1/5 ý ngầm.
- Vì sao: ở chế độ headless, agent được thiết kế để làm cho xong.
- Hệ quả: code đúng kỹ thuật nhưng sai ý người dùng. Test tự động không bắt được lỗi này; chỉ lộ ra khi người dùng xem.

**A6. Test không phủ ca biên**

- Bằng chứng:
  - Review ghi B1 không có test nào cho mốc 06:30 ở UTC+7 hay cho thời điểm ngay sau nửa đêm, dù đó đúng là lỗi mà P6 mô tả.
  - A và B1 chỉ có khoảng 25–28 test case, chủ yếu là ca bình thường.
- Hệ quả: hôm nay code đúng, nhưng lần sửa sai sau này sẽ không có test nào báo.

### 6.B Điểm yếu của toolkit

**B1. M1 (làm rõ yêu cầu) không đặt được câu hỏi nào**

- Bằng chứng: `REQUIREMENTS.md` của B4 ở P4 ghi "Open questions: None" kèm giả định "archived included", trái ý người dùng. Kết quả ý ngầm 3/5, bằng A.
- Vì sao: bộ lọc 3 điều kiện đòi "tốn kém nếu sửa sau". Cách hiển thị lịch thì sửa rẻ, nên mọi điểm mơ hồ đều thành giả định. Bộ lọc chạy đúng thiết kế, nhưng thiết kế sai cho yêu cầu mơ hồ.
- Điểm yếu kèm theo:
  - *(Đính chính)* Hook M1 chặn nhầm 10 lần trong 9/12 giai đoạn: agent đang ghi `REQUIREMENTS.md` hoặc file tạm ở `/tmp` bằng Bash thì bị coi là sửa `src/`. Không có lần nào agent thật sự code trước khi viết yêu cầu.
  - Chi phí làm rõ +$0.25/lượt mà không đổi được kết quả.
- Hướng sửa:
  - Yêu cầu có dấu hiệu mơ hồ thì bắt buộc hỏi, hoặc đưa giả định cho người dùng duyệt.
  - Tiêu chí hỏi đổi thành "người dùng sẽ thấy khác", bỏ điều kiện "tốn kém".

**B2. M2a (catalog) chỉ thấy hàm được export**

- Bằng chứng: các helper ở A1 đều là hàm cục bộ. M2a chỉ chặn 5 lần, phần lớn vì thiếu JSDoc chứ không phải vì trùng logic.
- Hướng sửa: lấy vân tay cho mọi function trong file, kể cả arrow function cục bộ, và so với các hàm trong `src/lib`.

**B3. M5 (tester) đắt mà lợi ích chưa đo được**

- Bằng chứng:
  - Chi phí tăng khoảng 75%: tester khoảng $0.5/lượt, cộng thêm phần agent chính sửa theo báo cáo và chạy lại.
  - Test gấp đôi nhưng test ẩn cuối gần như bằng nhau.
- Vì sao: app nhỏ, và agent thuần vốn đã đúng 100% phần spec.
- Tester cũng không bắt được lỗi logic tinh vi: review tìm thấy ở B5 lỗi `order` tính trên mọi project (`lib/tasks.ts:92`).
- Hướng sửa: để thành tùy chọn; đo lại trên code base lớn hơn, có cài sẵn lỗi.

**B4. M7 (sổ lỗi → skill) mới học được một loại lỗi**

- Bằng chứng: 3/4 lượt sinh cùng một skill `unvalidated-input`. Các loại lỗi khác mới xuất hiện 1 lần.
- Chưa đo được skill sinh ra có thực sự ngăn lỗi tái phát hay không. Cần một bài đo dài hơn.

**B5. M10 (giảm lượt) phản tác dụng**

- Bằng chứng: B5 dùng 90 lượt, B3 dùng 78, chi phí như nhau.
- Vì sao: model đã tự gom việc (A chỉ khoảng 6 tool call mỗi giai đoạn), nên thêm luật chỉ làm dài ngữ cảnh.
- Hướng sửa: bỏ, hoặc rút còn 1 dòng.

**B6. M3 và M6 chưa có điểm yếu rõ**

- M3 chặn 9/36 lần, các lần đều hợp lý.
- M6 chỉ bắt được 1 lần, ở smoke test với Haiku.
- Cả hai đều rẻ, nhưng bài đo quá nhỏ để chứng minh giá trị.

### 6.C Điểm yếu của bài đo

1. Bài quá dễ: agent thuần đúng 100% phần spec, nên các module kiểm thử không có lỗi để bắt.
2. Quá ít lượt: 2 lượt mỗi cấu hình mà kết quả dao động mạnh (ý ngầm của B5 lượt 1 là 5, lượt 2 là 1). Review mù chỉ chấm 1 lượt.
3. Lỗi P6 không tái hiện được, vì mọi bản đều đúng múi giờ ngay từ P2.
4. Test ẩn có lỗ: đã phải sửa 3 test lịch ở P4, và test vẫn dùng `includes` nên bỏ lọt lỗi " (overdue)".

**Tóm lại:** điểm yếu lớn nhất của agent bây giờ không phải là "code không chạy". Đó là code rải rác, helper nhỏ bị lặp, đoán ý thay vì hỏi, và test thiếu ca biên. Toolkit đã xử lý tốt phần kiến trúc (M2, M2a, M3). Còn hai việc phải làm: lặp helper nhỏ (mở rộng M2a) và đoán ý (làm lại M1, xem mục 7).

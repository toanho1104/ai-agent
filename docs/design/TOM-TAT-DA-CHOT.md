# Tóm tắt những gì đã chốt (bản dễ đọc)

> Chi tiết đầy đủ xem `THIET-KE-V1.md`. File này giải thích bằng lời thường từng phần đã chốt, trạng thái của nó và lý do.

## 1. Định hướng chung

| Nội dung | Đã chốt |
|---|---|
| Phạm vi v1 | Chỉ hỗ trợ **Claude Code**. Chỉ hệ **JS/TS** (BE Node, FE Next/React, mobile React Native) |
| Ưu tiên MVP | **Chất lượng code đầu ra**: sạch, đúng kiến trúc, tái sử dụng hàm, không "đụng đâu code đó". Chi phí vừa phải |
| Đóng gói | **Plugin Claude Code**. Lõi viết bằng **Node**. Lệnh `/toolkit:init` sinh file riêng cho từng repo |
| Phát hành | v1: repo GitHub làm marketplace. Sau này có thể phát hành qua npm |
| Cách phát triển | **Thêm dần, mỗi lần thêm đều đo** bằng benchmark. Không nhồi nhiều thứ cùng lúc |
| Khi model mới ra | Chạy lại benchmark, tắt từng module. Tắt mà điểm không giảm thì gỡ module đó |
| Git | `main` và `dev` sạch, chỉ chứa sản phẩm. Nghiên cứu và thảo luận nằm ở `dev-local`, chỉ đẩy lên khi được yêu cầu. Commit đứng tên `toanho1104`, không thêm dòng ghi công AI |

## 2. Nguyên tắc thiết kế

1. **Hai loại tính năng:**
   - **Bù điểm yếu của model:** sẽ hết hạn khi model mạnh lên. Thiết kế sao cho dễ gỡ.
   - **Cung cấp và kiểm chứng:** ý định người dùng, quy ước dự án, test và lint, hàng rào an toàn. Gần như không hết hạn. Dồn công sức vào loại này.
2. **Bằng chứng hơn lời hứa:** ưu tiên kiểm tra tự động, rồi đến checklist, cuối cùng mới là lời nhắc.
3. **Rule, skill hay hook:**
   - **Nội dung** quy trình đặt trong **skill**, chỉ nạp khi cần.
   - **Kích hoạt** giao cho **hook**, vì agent hay quên gọi skill.
   - **Rule** (`CLAUDE.md`) chỉ chứa sự thật ngắn, luôn đúng.
4. **Viết skill theo cơ chế compact của Claude Code:**
   - mỗi skill dưới 5k token;
   - việc quan trọng viết ở đầu;
   - càng ít skill càng tốt (sau compact, các skill chỉ được giữ trong tổng ngân sách 25k token).
5. **Hook phải bắt cả lệnh Bash**, không chỉ Write/Edit. Thực tế agent hay sửa file bằng `cat >`, `sed`, Python.
6. **Ít nhiễu:** không nạp sẵn hướng dẫn dài hay best practice chung chung.
7. **Không nén code để tiết kiệm token.** Viết dồn một dòng chỉ bớt khoảng 7–12% token phần code, đổi lại code khó đọc.

## 3. Các module

### M1. Làm rõ yêu cầu ("hợp đồng yêu cầu") — **chốt, thuộc MVP** (đã đo 5 vòng)

**Bù điểm yếu:** agent tự đoán chỗ mơ hồ và đưa ra hàng chục quyết định ngầm mà không ai biết (riêng "làm login" đã khoảng 15 quyết định).

**Ba yêu cầu của người dùng:**
- **R1:** yêu cầu mập mờ → làm rõ → người dùng xác nhận → viết spec → code.
- **R2:** yêu cầu rõ → làm rõ phần còn chưa rõ → người dùng xác nhận → viết spec → code.
- **R3:** không phải thêm tính năng hay sửa lỗi (phân tích code, tìm thông tin, giả định) → trò chuyện bình thường, không tốn token vô nghĩa.

**Luật gốc:** người dùng quyết sản phẩm làm gì; agent chỉ quyết cách thực hiện một luật người dùng đã nêu. Agent không tự quyết một mình bất cứ điều gì người dùng nhìn thấy.

**Cách làm (bản sau vòng 5, 2026-12-22):**
1. **Khi nào chạy:** khi tin nhắn yêu cầu thêm, đổi hành vi sản phẩm hoặc sửa lỗi. Mỗi tin nhắn chỉ có một dòng nhắc ngắn có điều kiện (khoảng 45–70 token); skill chỉ được nạp khi đúng loại yêu cầu.
2. **Soát tính năng trước khi code**, để lại dấu vết trong `.toolkit/questions.md`:
   - đếm số luật đề đã nêu;
   - nêu 5 khả năng đi kèm mà sản phẩm cùng loại thường có;
   - đi từng thứ mới (đối tượng, trạng thái, trang, vai trò) qua 8 ô: ai được làm, phủ tới đâu, chứa gì, hiện ở đâu, nhập thế nào, trường hợp biên, vòng đời, ai được báo.
3. **Mỗi điểm được đánh một trong bốn dấu:** đề đã nói; **phải hỏi** (người dùng thấy được, không có gì chỉ ra câu trả lời); **giả định cần xác nhận** (người dùng thấy được, dự án có gợi ý); việc nội bộ của agent.
4. **Trình cho người dùng một danh sách, rồi dừng lượt:**
   - câu hỏi đánh số, câu đắt nhất trước, mỗi câu kèm mặc định để người dùng chỉ cần "ok" hoặc sửa;
   - các dòng "Giả định, trừ khi bạn phản đối";
   - một dòng cuối "Không làm, trừ khi bạn yêu cầu" nêu các khả năng đi kèm agent định bỏ.
   - Cỡ danh sách theo mức rõ của đề: đề nêu 0–2 luật thì tối đa khoảng 10 câu cộng giả định; đề nêu từ 3 luật thì tối đa **6 điểm**.
   - Không dòng nào nhắc lại điều đề đã nói hay nói chuyện kỹ thuật.
   - Câu trả lời mở ra thứ mới thì trình thêm đúng một vòng nữa.
5. **Không còn gì phải hỏi** (đề đã nêu hết): không dừng, viết spec rồi code. **Sửa lỗi chỉ có một cách đúng, refactor, câu hỏi:** khai một dòng rồi làm, không spec.
6. **Hook giữ trình tự** (chặn trước khi lệnh chạy):
   - chưa soát thì chưa được sửa `src/`;
   - đang chờ trả lời thì chưa được sửa `src/`;
   - phải có spec mới hơn yêu cầu rồi mới được sửa `src/`;
   - hook nhớ các dòng giả định đã thấy, nên xoá hay chuyển chỗ không qua được cổng;
   - hook đọc lệnh Bash ghi file (phần lớn lượt ghi `src/` đi qua Bash, không qua Write/Edit) và kiểm thêm `git status` sau mỗi lệnh Bash để bắt chỗ bộ đọc lệnh sót.
7. **Đầu ra: spec viết dưới dạng skill** `.claude/skills/spec-<vùng>/SKILL.md`.
   - **Mọi yêu cầu tính năng đều có spec**, kể cả đề rõ.
   - Mỗi **vùng tính năng** một skill (ví dụ `spec-auth`), tên là một danh từ thường; có rồi thì cập nhật.
   - Gồm: trạng thái (`in progress` / `done`); **Đã chốt với người dùng** (mỗi luật một dòng kiểm được, không gộp "như đề viết"); **Giả định, chưa xác nhận**; **Ghi chú nội bộ**.
   - **Hai vai trò:** (1) subagent dùng chung; (2) khi sửa lỗi hoặc làm tính năng liên quan, agent nạp skill để nắm logic đã chốt trước khi đọc code.
   - Vài trăm token mỗi spec. Chỉ dòng mô tả nằm sẵn trong ngữ cảnh; nội dung chỉ nạp khi liên quan.
   - **Không** có `REQUIREMENTS.md`, mã `R1…`, hay kiểm truy vết: bản đó đắt thêm khoảng 27% mà không cải thiện kết quả.
8. **Giữ spec qua các phiên:** `SessionStart` chèn một dòng nhắc cho mỗi spec đang dở (không chèn nội dung); `Stop` nhắc cập nhật spec khi phiên có sửa code liên quan. Bắt buộc, vì skill đã nạp bị mất khi thoát, resume rồi compact.
9. **Giữa chừng gặp quyết định mới** mà người dùng thấy được: agent chọn, ghi vào "Giả định, chưa xác nhận", nêu ở **đầu** tin nhắn cuối. Chỉ dừng hỏi khi trái một dòng đã chốt.

**Kết quả đo** (Sonnet, người dùng giả lập, tổng khoảng 480 lượt, khoảng $63):

| | Agent thuần | M1 |
|---|---|---|
| Đề mơ hồ: số quyết định được hỏi trước khi code | 0/10 | 8–10/10 ở 12/12 lượt |
| Code cuối đúng ý (đề xoá task, chạy trọn) | 1/10 | 9/10 |
| Trò chuyện, sửa lỗi, refactor | bình thường | bình thường: 0 gọi skill, 0 chặn, 0 dừng (21 lượt) |
| Đề rõ: người dùng phải đọc | 0 | 5–6 dòng, đều là chỗ đề chưa nói |
| Đề nửa rõ: số điều còn hở được nêu, trên 5 | 0 | trung bình 4,1 trên bộ kiểm |

- **Cái giá:** đề mơ hồ chạy trọn tốn khoảng $0.62 so với $0.16, và người dùng trả lời 1–2 lần. Skill khoảng 1.150 token, nạp một lần khi cần.
- **Chưa chứng minh được:** bản vòng 5 hơn bản trước ở đề nửa rõ trên tính năng lạ (hoà 4,1 = 4,1 trên bộ kiểm; bộ kiểm quá dễ).
- **Nhiễu:** cùng một cấu hình cho 1–3 điểm trên 5 giữa các lượt (lệch chuẩn khoảng 0,8). Chênh dưới 1 điểm không nói lên gì.
- **Chưa đo:** người thật, đề tiếng Việt với cơ chế mới, model khác.
- Chi tiết: `docs/m1-test/` (đề, đáp án, 5 bản plugin, ghi chú triển khai).

**Đóng gói:** skill `clarify-requirements` (dưới 4.500 ký tự) kèm 5 hook: SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, Stop. Bản mẫu: `docs/m1-test/v5/plugin/`.

### M2. Kiến trúc và hàm dùng chung: **agent tự gọi khi cần** — **chốt, thuộc MVP** (gộp M2 và M2a cũ)

**Bản chốt (27/12/2026, người dùng chọn): bản không hook.** Mã lệnh tra ở `docs/m2-test/v3/plugin/`, cài bằng `init --no-hook`. Không có hook nào cho M2; lệnh không biết phiên, nên mỗi lần tra không khớp chắc đều in danh sách tên (dạng gọn). So với bản đợt trước, bản này thêm: tìm theo từ đồng nghĩa (hàm đúng vào 6 kết quả đầu 34/114 → 77/114 câu tra), `--uses` bắt đủ hơn, danh sách tên gọn hơn. Số đo (21 phiên, 59 yêu cầu): dùng lại đúng hàm 52/53, vi phạm kiến trúc 0/57, typecheck + test 57/57, khoảng 3.400 token kết quả tra mỗi phiên 3 yêu cầu, $0.064 và 21,6 giây mỗi yêu cầu. Bản "in một lần" (có hook im lặng) không được chọn: chất lượng 51/53, giảm 41% token tra nhưng tiền và thời gian không khác; có một lượt quên hàm vì tên không in lại. Xem lại nếu phiên thật rất dài làm token tra cộng dồn đáng kể. Chi tiết: `docs/m2-test/v3/`, `docs/m2-test/v4/`.

**Bù điểm yếu:** agent không biết dự án đã có hàm nào nên viết lại; đặt file và logic sai chỗ; sửa hàm dùng chung mà không biết ai đang dùng.

**Bốn yêu cầu của người dùng:** kiến trúc tối ưu; biết hàm dùng chung để dùng lại; sửa code dùng chung không làm hỏng chỗ khác; **không nạp vô tội vạ**. Người dùng chốt ngày 2026-12-22: agent tự gọi khi cần, **không ép nạp mỗi phiên**.

**Cách làm:**
1. **Một lệnh tra cứu sống** `node .toolkit/find.cjs`, do `/toolkit:init` chép vào dự án. Mỗi lần gọi nó đọc lại code (khoảng 0,3–0,6 giây), nên **không có file danh mục để bị cũ và không cần hook cập nhật**.
   - `find.cjs <từ>`: tối đa 6 hàm export khớp nhất (chữ ký, mô tả, file:dòng, số nơi dùng). Không hàm nào khớp đủ mọi từ thì in thêm chỉ mục tên các hàm còn lại (trần 4.200 ký tự). Cuối cùng là 4–5 dòng "code mới đặt ở đâu".
   - `find.cjs --uses <tên>`: mọi nơi đang dùng hàm đó trong **cả dự án** (không chỉ `src/`), kèm dòng code và nhãn nơi chưa có test. Đi theo tên đổi khi import, re-export, `export *`.
   - `find.cjs --where`: bảng kiến trúc đầy đủ.
2. **Hai dòng trong `CLAUDE.md`** (khoảng 190–216 token mỗi phiên):
   - cần logic mới hoặc file mới, kể cả rất nhỏ: chạy `find.cjs <từ>` trước, dùng lại cái nó liệt kê, đặt code mới đúng chỗ nó chỉ; bỏ qua với câu hỏi và sửa chỉ về chữ, giao diện;
   - đổi cái một hàm export trả về, nhận vào hoặc ý nghĩa của nó: chạy `find.cjs --uses <tên>` trước, rồi sửa cho đúng mọi nơi nó liệt kê.
3. **`.toolkit/architecture.md`**: luật kiến trúc riêng của dự án. Phần ngắn (4–5 dòng) được lệnh tra in kèm mỗi lần; phần đầy đủ qua `--where`. `init` soạn nháp từ code, người dùng duyệt.
4. **Không skill, không hook, không danh mục nạp sẵn.**
5. Dự án có `AGENTS.md`: `init` thêm dòng `@AGENTS.md` vào đầu `CLAUDE.md`, vì Claude Code không đọc `AGENTS.md` khi đã có `CLAUDE.md`.
6. Hàm export dùng chung nên có JSDoc một dòng: agent tra bằng từ mô tả việc cần làm, ít khi trúng tên hàm.

**Kết quả đo** (Sonnet, khoảng 480 lượt, khoảng $44):

| | Agent thuần | Tự gọi khi cần |
|---|---|---|
| Tự gọi lệnh tra trước khi viết code | — | mọi lượt đã đo (hơn 100 lượt) |
| Dùng lại đúng hàm, app nhỏ | 3/14 | 40/40 |
| Dùng lại đúng hàm, app lớn (229 hàm), bộ kiểm | 3/4 | 6/8 |
| Lượt có vi phạm kiến trúc mới, app lớn | 5/10 | 0/12 |
| Test ẩn qua khi sửa hàm dùng chung, app lớn | 11/11 | 10/10 |
| Sau compact tự động thật (phiên nạp đầy 160 nghìn token) | 0/3 đúng | gọi 11/11, đúng 11/11 |
| Tiền mỗi lượt | $0.06–0.11 | gần như bằng |

- **Sống sót qua compact:** hai dòng `CLAUDE.md` còn nguyên văn sau compact, và bản tóm tắt compact cũng nhắc lệnh tra (16/16 phiên).
- **Yêu cầu "sửa không hỏng chỗ khác" chưa có bằng chứng là công cụ giúp:** agent thuần đã qua 11/11. Giữ `--uses` vì rẻ, không dựng gì thêm.
- **Một lệnh tra thiếu sót tệ hơn không có lệnh tra:** bản `--uses` chỉ quét `src/` làm agent tin danh sách thiếu và làm hỏng 2/5 nhiệm vụ.
- **Các cách đã thử và không chọn:**
  - ép nạp bản chụp danh mục đầu phiên: cũng đạt, nhưng tốn 1.070–2.560 token mỗi phiên kể cả phiên không viết code;
  - hook giữ cửa trước lần ghi code đầu: không thêm gì, vì agent đã tự tra;
  - viết danh mục hoặc luật kiến trúc thành skill: skill đổi trên đĩa giữa phiên không được đọc lại, và tỉ lệ nạp không ổn định. Skill chỉ hợp với thứ ít đổi.
- **Việc còn lại:** tìm theo mô tả và từ đồng nghĩa cho hàm tên khó đoán (trượt `tally` 0/2, đạt `sinceLabel` 2/2); `--uses` khớp thêm theo chuỗi ví dụ trong JSDoc; giảm nạp cố định xuống dưới 100 token; hai hàm cùng việc khác tên mới bắt được một phần.
- **Chưa đo:** dự án vượt trần chỉ mục; chuỗi nhiều lần compact; model khác.
- Chi tiết: `docs/m2-test/` (app lớn, nhiệm vụ, test ẩn, các bản plugin, ghi chú triển khai).

**Đóng gói:** `find.cjs` + `init.cjs` + 2 mẫu. Bản mẫu: `docs/m2-test/v2/plugin-v3/`.

### M3. Kiểm tra kiến trúc tự động — **gác lại, không thuộc MVP đầu**

**Gác lại ngày 25/12/2026 theo quyết định của người dùng; không nằm trong bản MVP đầu.** Lý do: khi đã có M2, phần lớn lỗi kiến trúc không còn; phần M3 bắt thêm chỉ là dọn dẹp (hàm thừa, file quá 300 dòng, thiếu mô tả). Bản thử, số liệu và ghi chú triển khai vẫn giữ ở `docs/m3-test/` để dùng lại nếu sau này cần. Phần dưới đây là thiết kế đã duyệt trước khi gác.

**Bù điểm yếu:** đặt file sai chỗ, file phình to, code chết, code trùng.

**Công cụ chạy ở cuối task:**
- **dependency-cruiser:** phụ thuộc đúng hướng theo `.toolkit/architecture.md` (xem M2);
- **knip:** code chết, export thừa, thư viện thừa;
- **jscpd:** code chép trùng;
- **eslint:** `max-lines`, `complexity`.

Có lỗi thì báo kèm cách sửa.

### M4. Kiểm tra UI — **đã bỏ khỏi MVP**

**Bỏ khỏi MVP ngày 25/12/2026 theo quyết định của người dùng ("không cần").** Chưa từng dựng hay đo. Phần dưới là ý tưởng cũ, giữ lại để tham khảo.

- Design system kèm catalog mẫu bố cục.
- Kiểm tra tự động: axe (khả năng truy cập), tràn layout, các trạng thái rỗng/tải/lỗi.
- Chụp màn hình bằng một lệnh, dùng dữ liệu và giờ cố định.
- Một subagent soi ảnh theo checklist.

### M5. Tester độc lập — **đã bỏ khỏi MVP**

Benchmark cho thấy agent thường vẫn tự viết và chạy test (25–29 test mỗi run). Bật thêm tester thì số test tăng nhưng không bắt thêm lỗi nào, còn chi phí tăng khoảng 70%. Nên bỏ.

### M6. Hàng rào an toàn — **chốt, thuộc MVP** (đã duyệt lại sau benchmark)

**Mục đích:** để agent tự làm lâu mà không gây hại.
- Là **hook**, không phải rule trong `CLAUDE.md`: script chạy trước mỗi lệnh Bash và chặn thật, agent quên hay cố tình cũng không chạy được. Không tốn token khi không có vi phạm.
- Chặn hẳn các lệnh sau, kèm lý do và cách thay thế:
  - `pkill` / `killall` (dễ giết nhầm tiến trình không phải của mình; dừng theo PID của chính mình);
  - `rm -r` ra ngoài thư mục dự án, hoặc xoá cả dự án;
  - `git push --force`;
  - lệnh git xoá việc đang làm không lấy lại được: `reset --hard`, `clean -f`, `checkout -- .`, `restore .`. Hook không biết người dùng có yêu cầu hay không, nên chặn hẳn; cần thì người dùng tự gõ.
- **Đã bỏ:** "mỗi dự án dùng cổng riêng". Đó là tiện ích chạy song song, không phải an toàn.
- Benchmark bench2: 0 lần chặn với model chính trong 10 run; 1 lần chặn `pkill` ở lượt chạy thử với model nhỏ. Chi phí 0.

### M7. Bài học từ lỗi — **đã bỏ khỏi MVP**

M7 dựa vào tester của M5 để tìm lỗi, nên bỏ M5 thì bỏ luôn M7. Muốn làm lại sau này thì phải có nguồn lỗi khác (lần typecheck/test fail, hoặc chỗ người dùng sửa) và đo riêng.

### M8. Bàn giao tiến độ — **chốt, làm sau**

File `PROGRESS.md` ghi: đã xong gì, đang làm gì, còn lại gì, các quyết định. Cập nhật mỗi khi dừng hoặc giao việc cho subagent.

### Cây quan hệ (sơ đồ ai gọi ai) — **tùy chọn, làm sau MVP**

**Bù điểm yếu:** agent chỉ nhìn theo chiều xuôi (file này dùng gì), không thấy chiều ngược (ai đang dùng hàm mình sửa). Hậu quả là "sửa một chỗ hỏng chỗ khác".

- **Bước 1 (đã có trong MVP):** lệnh `find.cjs --uses <tên>` của M2 liệt kê mọi nơi đang dùng một hàm, tính lúc gọi, không lưu bản đồ.
- **Bước 2:** mức hàm, dùng ts-morph. Nặng: 5,6 giây và 376 MB RAM. Có thể chỉ chạy ở cuối task.
- **Định vị:** công cụ giúp **đúng**, không phải công cụ tiết kiệm token.

## 4. Đã cân nhắc nhưng **chưa chốt**

| Nội dung | Ghi chú |
|---|---|
| **M9 Giữ phạm vi thay đổi** | Agent khai báo trước sẽ sửa những file nào, cuối task so với `git diff`; diff quá lớn so với một "sửa lỗi" thì báo |
| Nhắc dùng Edit thay cho `sed`/Python | Edit báo lỗi khi sửa trượt; `sed`/Python thì im lặng |
| Bản đồ UI | Trang → file → component → chữ hiển thị, giúp tìm code từ lời mô tả |

## 5. Đã quyết **không làm**

- Engine code graph riêng.
- Bộ skill chung chung lấy từ internet.
- Quy trình nặng bắt buộc cho mọi việc.
- **M5 Tester độc lập** và **M7 Bài học từ lỗi** trong MVP: đo thấy tốn thêm khoảng 70% chi phí mà không bắt thêm lỗi (xem mục M5, M7).
- Nén code thành một dòng để tiết kiệm token.
- Hỗ trợ agent khác hay ngôn ngữ khác trong v1.

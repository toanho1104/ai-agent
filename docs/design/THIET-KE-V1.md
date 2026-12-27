# Thiết kế bộ công cụ v1 — "may đo cho Claude"

> Trạng thái: **bản nháp để duyệt**. Chưa có gì được build.
> Phạm vi v1: chỉ Claude Code; hệ JS/TS gồm BE (Node), FE (Next/React) và mobile (React Native/Expo). Xem các quyết định đã chốt ở mục 9.

## 1. Mục tiêu

Người dùng cần ba thứ khi giao việc code cho agent:

1. **Làm đúng yêu cầu.**
2. **Cải tiến yêu cầu**: phát hiện chỗ thiếu, chỗ mơ hồ, trường hợp biên.
3. **Code chất lượng tốt**:
   - Kiến trúc: tuân thủ thư mục, đặt file đúng chỗ, tái sử dụng hàm.
   - UI/UX: bố cục hợp lý, nhất quán với design system.

Tool phục vụ đúng ba mục tiêu đó và không làm thêm gì khác.

## 2. Bằng chứng nền (từ các benchmark đã chạy)

Xem `docs/bench/BAO-CAO-BENCHMARK.md`, `BAO-CAO-RETEST-GRAPHIFY-SKILLS.md` và `BAO-CAO-HAIKU.md`.

- **Agent thuần đã tốt.** Nhánh không dùng thư viện nào đạt 85–88 điểm (chấm mù), cả ở model mạnh lẫn model nhỏ.
- **Thư viện không làm tăng điểm rõ rệt.** Ở mức sai số ±3 điểm của người chấm, không thư viện nào giúp được. Riêng quy trình nặng còn làm chi phí tăng gấp 2–5 lần.
- **Ép dùng công cụ không làm điểm tăng.** Ép tra graph tốn thêm 26% chi phí mà điểm vẫn vậy. Ép đọc skill Next.js chung chung cũng không đổi điểm. Lượt review cuối có sửa được 3 lỗi hiệu năng.
- **Lỗi lặp lại theo "họ model".** Các nhánh và các model khác nhau mắc cùng một lỗi, và người chấm cũng thường bỏ sót những lỗi này:
  - đếm "7 ngày" thành 8 ngày;
  - cắt ngày theo múi giờ sai;
  - link KPI dẫn tới bộ lọc sai;
  - trạng thái "lưu trữ" (archived) chỉ được chặn ở UI;
  - undo quên timer;
  - task lặp bị nhân bản.
- **Agent ghi file chủ yếu bằng Bash** (`cat > file`), nên hook nào chỉ bắt Write/Edit sẽ bỏ lọt.

**Kết luận:** giá trị nằm ở **thông tin agent không tự có** và ở **bằng chứng kiểm chứng**. Dạy agent những thứ nó đã biết không đem lại giá trị.

## 3. Nguyên tắc thiết kế

### 3.1. Hai loại tính năng

| Loại | Ý nghĩa | Tuổi thọ | Ví dụ |
|---|---|---|---|
| **Loại 1: bù điểm yếu** | Sửa hạn chế hiện tại của model | Hết hạn khi model mạnh lên | Bài học từ lỗi, checklist trường hợp biên, nhắc tra cứu |
| **Loại 2: cung cấp và kiểm chứng** | Thứ model giỏi đến đâu cũng không tự có | Gần như không hết hạn | Ý định người dùng, quy ước dự án, test/lint/check, hàng rào an toàn, góc nhìn độc lập |

Phần lớn công sức dồn vào loại 2. Loại 1 được thiết kế để **tự sinh ra và tự gỡ đi**.

### 3.2. Các quy tắc chung

1. **Mỗi tính năng là một module bật/tắt được**, không đan chặt vào nhau.
2. **Mỗi module có một phép đo** trên bộ benchmark sẵn có và một dòng **lý do tồn tại**, ví dụ: "có vì … (đo ngày …)".
3. **Bằng chứng hơn lời hứa.** Ưu tiên kiểm tra máy móc (test, lint, script) hơn lời nhắc bằng chữ. Thứ tự ưu tiên: kiểm tra tự động > checklist > lời nhắc.
4. **Ít nhiễu.** Không nạp sẵn hướng dẫn dài, không đưa best practice chung chung. Chỉ nạp đúng thứ liên quan, đúng lúc.
5. **Thông báo lỗi phải chỉ rõ sai ở đâu và sửa thế nào.**
6. **Hook phải bắt cả lệnh Bash**, không chỉ Write/Edit.
7. **Thêm dần, mỗi lần thêm đều đo.** MVP chỉ gồm phần cơ bản: code đẹp, chi phí vừa phải. Mỗi tính năng được thêm riêng lẻ, sau đó đo ngay bằng benchmark, để biết chính xác tính năng nào đáng giữ. Không thêm nhiều thứ cùng lúc, vì khi đó không biết chỗ nào cần tối ưu.
8. **Tool phải biết khi nào nó lỗi thời.** Khi có model mới, chạy lại benchmark với từng module bật và tắt. Tắt đi mà điểm không giảm thì gỡ module đó.

### 3.3. Rule, skill hay hook: chọn chỗ đặt nội dung

| | Rule (`CLAUDE.md`) | Skill (`.claude/skills/<ten>/SKILL.md`) | Hook |
|---|---|---|---|
| Nạp khi nào | Luôn nạp, từ đầu phiên | Lúc đầu chỉ nạp mô tả; nội dung nạp khi skill được gọi | Không nạp gì; là script chạy theo sự kiện |
| Dùng cho | Sự thật ngắn, luôn đúng | Quy trình chỉ cần vào lúc nhất định | Ép buộc chắc chắn |
| Điểm yếu | Gây nhiễu cho cả việc nhỏ | Agent có thể quên gọi (benchmark đã chứng minh) | Không chứa được hướng dẫn dài |

Cách phối hợp mặc định: **nội dung đặt trong skill, việc kích hoạt giao cho hook**, còn rule chỉ cần nhiều nhất một dòng trỏ tới skill.

**Chi phí nạp:** mỗi lượt, toàn bộ ngữ cảnh được gửi lại cho model, nhưng nhờ prompt cache các lượt sau chỉ tốn khoảng 10% giá. Vì vậy một đoạn quy tắc vài trăm token gần như không tốn gì. Vấn đề thật là **độ nhớ**: phiên càng dài, agent càng dễ quên áp dụng. Do đó cần hook nhắc đúng lúc.

### 3.4. Nguyên tắc viết skill (theo cơ chế compact của Claude Code)

Đã kiểm theo tài liệu chính thức ([skills](https://code.claude.com/docs/en/skills), [context window](https://code.claude.com/docs/en/context-window)). Khi ngữ cảnh bị nén, Claude Code gắn lại các skill đã gọi theo các quy tắc sau:
- Mỗi skill chỉ được gắn lại **lần gọi gần nhất**.
- Mỗi skill giữ **tối đa 5.000 token đầu**; phần vượt quá bị cắt.
- Tất cả skill dùng chung **ngân sách 25.000 token**, xếp từ skill gọi gần nhất. Skill cũ có thể bị bỏ hẳn.

Vì vậy, mọi skill của tool phải tuân thủ:
1. **Ngắn, dưới 5k token.** Mục tiêu khoảng 1k; skill "học từ lỗi" chỉ vài dòng.
2. **Việc quan trọng nhất viết ở đầu file.** Ví dụ minh họa để cuối.
3. **Ít skill.** Mặc định không có skill nào, chỉ sinh ra khi vấp lỗi. Như vậy các skill không phải tranh nhau ngân sách 25k.
4. **Không trông vào trí nhớ.** Được gắn lại không có nghĩa là agent sẽ áp dụng, nên việc kích hoạt vẫn cần hook.

> **Ghi chú cho README:** đây là một điểm cộng nên giới thiệu. Skill của tool được thiết kế theo đúng cơ chế compact của Claude Code: ngắn, việc quan trọng ở đầu, số lượng ít. Vì vậy skill không bị cắt hay rơi mất khi phiên dài, khác với các bộ skill dài và nhiều đang được chia sẻ.

## 4. Nhu cầu của agent khi code

Đây là nhu cầu do agent tự nêu, nên **chỉ là giả thuyết**, cần đo lại.

**Cần (theo thứ tự ưu tiên):**

1. Tiêu chí "xong" rõ ràng, và cách hỏi nhanh khi gặp chỗ mơ hồ.
2. Những sự thật không có trong code: lệnh chạy, quy ước, quyết định kèm lý do, bẫy đã biết. Viết ngắn và luôn cập nhật.
3. Phản hồi nhanh và chính xác: chạy được test của riêng phần liên quan, thông báo lỗi rõ ràng.
4. Được "nhìn" UI có hệ thống: tự động chụp các màn vừa đổi, kèm checklist soi.
5. Một góc nhìn khác mình: review theo rubric cố định, hoặc bằng model khác.
6. Hàng rào an toàn.
7. Tra nhanh "đã có hàm nào làm việc này chưa".
8. File bàn giao tiến độ cho việc dài hơi.
9. Ít nhiễu.

**Không cần:**
- quy tắc văn xuôi dài;
- best practice chung chung;
- bản đồ toàn bộ code khi viết dự án mới;
- nghi thức quy trình nặng cho việc nhỏ.

## 5. Các module v1

### M1. Hợp đồng yêu cầu (loại 2): ưu tiên cao nhất

Bản này thay cho bản "một lượt hỏi, chỉ khi đề mơ hồ". Đã đo 5 vòng; tóm tắt dễ đọc ở `TOM-TAT-DA-CHOT.md`, số liệu ở `TIEN-DO.md` mục 3, 5b, 5c.

- **Mục đích:** đúng yêu cầu và cải tiến yêu cầu.
- **Ba yêu cầu của người dùng:** R1 mập mờ → làm rõ → xác nhận → spec → code; R2 rõ → làm rõ phần chưa rõ → xác nhận → spec → code; R3 không phải tính năng hay sửa lỗi → trò chuyện bình thường.
- **Luật gốc:** người dùng quyết sản phẩm làm gì; agent chỉ quyết cách thực hiện một luật đã nêu. Ba vòng đầu cho agent quyền "có gợi ý thì tự theo, không hỏi"; mọi câu khuyên thêm vào sau đều thua quyền đó. **Bài học:** muốn đổi hành vi thì đổi quyền mặc định và vị trí của bước trong quy trình, rồi mới tới hook; thêm câu khuyên vào một quy trình có lối tắt hợp lệ thì không ăn.
- **Kích hoạt:**
  - `UserPromptSubmit` chèn một dòng nhắc ngắn có điều kiện: "chỉ khi tin này yêu cầu thêm, đổi hành vi sản phẩm hoặc sửa lỗi thì chạy skill trước khi sửa `src/`". 34 lượt trò chuyện, sửa chữ, refactor đã đo: 0 lần gọi skill thừa.
  - Skill không tự nạp theo từ khoá. Model đọc dòng mô tả rồi tự quyết.
- **Bước 1, soát tính năng** (trước khi sửa `src/`): đọc yêu cầu, code, tài liệu liên quan, và spec của vùng nếu có. Đếm số luật đề nêu (n). Nêu 5 khả năng đi kèm. Đi từng thứ mới qua 8 ô: who, reach, shape, shown, input, edges, life, told. Mỗi điểm một dấu:
  - `stated`: đề đã nói. Một ô đề chỉ nói một phần thì không phải `stated`.
  - `ASK`: người dùng thấy được, không có gì chỉ ra câu trả lời. "Không nhắc tới" không có nghĩa "không muốn".
  - `ASSUME`: người dùng thấy được, dự án có gợi ý: lấy làm mặc định.
  - `mine`: việc nội bộ (tên, file, nơi lưu, thư viện). Khi n ≥ 3 thì thêm: mọi điểm input và edges, và các chi tiết nhỏ của ô đề đã đề cập. Who, reach và khả năng đi kèm không bao giờ là của agent.
- **Bước 2, ghi `.toolkit/questions.md` ở một bước riêng**, theo khuôn cố định (STATED, COMPANIONS, WALK, FOR THE USER). Đây là dấu vết để hook kiểm được.
  - Có `ASK` (hoặc n ≤ 2 và có `ASSUME`) → danh sách gửi người dùng: câu hỏi đánh số kèm mặc định, đắt nhất trước; các dòng "Assuming, unless you object"; dòng cuối "Not adding, unless you ask" nêu khả năng đi kèm định bỏ. Cỡ: n ≤ 2 tối đa 10 câu cộng giả định; n ≥ 3 tối đa 6 điểm. Rồi **dừng lượt**; tin nhắn chỉ là danh sách, không nhắc skill, hook, `.toolkit`.
  - Không có `ASK`, là tính năng → `NONE: feature`: không dừng, viết spec trước khi sửa `src/`.
  - Sửa lỗi một cách đúng, refactor, không đổi code → `NONE: other - <lý do>`.
- **Bước 3, viết spec** (sau câu trả lời, hoặc ngay sau `NONE: feature`). "ok" là nhận mặc định. Câu trả lời mở ra thứ mới chưa trình thì hỏi thêm đúng một vòng.
- **Bước 4, làm và đối chiếu** với từng dòng đã chốt, đặt `status: done`. Tin cuối mở đầu bằng các dòng "Assumed, not confirmed".
- **Spec là skill** `.claude/skills/spec-<vùng>/SKILL.md`:
  - mọi yêu cầu tính năng đều có spec, kể cả đề rõ; mỗi vùng một skill, tên một danh từ thường; có rồi thì cập nhật;
  - mục: `status`; "Settled with the user" (mỗi luật một dòng kiểm được, không gộp); "Assumed, not confirmed" (n ≤ 2 thì phải rỗng khi code); "Internal notes";
  - hai vai trò: subagent dùng chung; phiên sau nạp để nắm logic đã chốt trước khi đọc code (đã thấy chạy đúng: phiên sau tự nạp `spec-export` trước khi sửa);
  - vài trăm token mỗi spec; chỉ dòng mô tả nằm sẵn trong ngữ cảnh;
  - không `REQUIREMENTS.md`, không mã `R1…`, không kiểm truy vết (bản đó đắt thêm khoảng 27%, điểm ý định không đổi).
- **Hook** (Node, 25–44 ms mỗi lần):
  - `UserPromptSubmit`: đặt trạng thái yêu cầu mới, hoặc ghi nhận "đây là câu trả lời".
  - `PreToolUse` (Bash, Write, Edit, MultiEdit, NotebookEdit, Skill): máy trạng thái. Chưa có `questions.md` mới → chặn; đang chờ trả lời → chặn; `NONE: feature` thiếu soát hoặc còn `ASK` → từ chối; phải có spec mới hơn yêu cầu; spec còn giả định người dùng chưa thấy → chặn (nhớ các dòng đã thấy, nên xoá hay chuyển sang Settled không qua được). Kiểm danh sách ngay khi tệp vừa được ghi.
  - `PostToolUse` (Bash): so `git status` của `src/` trước và sau; cổng còn đóng mà `src/` đổi thì báo. Lưới an toàn cho chỗ bộ đọc lệnh sót.
  - `Stop`: đánh dấu đã hỏi; nhắc spec còn dở hoặc đã nạp mà chưa cập nhật.
  - `SessionStart`: một dòng nhắc cho mỗi spec `in progress`.
  - **Bộ đọc lệnh Bash là bắt buộc:** trong 92 log, chỉ 5/116 lượt ghi `src/` đi qua Write/Edit; còn lại là script nội dòng 47%, heredoc 39%, `sed -i` 10%. Phải bắt: chuyển hướng, `tee`, `sed`/`perl -i`, `prettier --write`, `eslint --fix`, `mv`/`cp`/`rm`, `git apply`, script ghi file, `cd src` rồi đường dẫn tương đối, script ghi ra tệp rồi chạy.
- **Cơ chế skill đã kiểm** (Claude Code 2.1.353): subagent thấy và nạp được skill dự án; nạp rồi compact cùng tiến trình thì skill được gắn lại; thoát, resume rồi compact thì **không**, nên dòng nhắc `SessionStart` là bắt buộc; skill đổi trên đĩa giữa phiên không được đọc lại.
- **Kết quả và giới hạn:** xem bảng trong `TOM-TAT-DA-CHOT.md`. Điểm cần nhớ khi đo tiếp: nhiễu giữa các lượt khoảng 0,8 điểm trên 5, mỗi ô cần ít nhất 4 lượt; bộ kiểm phải có tính năng đủ khó; chưa đo người thật, đề tiếng Việt với cơ chế mới, model khác.
- **Bản mẫu:** `docs/m1-test/v5/plugin/`; ghi chú triển khai `docs/m1-test/v5/GHI-CHU-TRIEN-KHAI-M1-V5.md`, `docs/m1-test/r2/GHI-CHU-TRIEN-KHAI-R2.md`, `docs/m1-test/GHI-CHU-TRIEN-KHAI-M1.md`.

### M2. Kiến trúc và hàm dùng chung: agent tự gọi khi cần (loại 2; gộp M2 và M2a cũ)

**Bản chốt (27/12/2026, người dùng chọn): bản không hook.** Mã lệnh tra ở `docs/m2-test/v3/plugin/`, cài bằng `init --no-hook`. Không có hook nào cho M2; lệnh không biết phiên, nên mỗi lần tra không khớp chắc đều in danh sách tên (dạng gọn). So với bản đợt trước, bản này thêm: tìm theo từ đồng nghĩa (hàm đúng vào 6 kết quả đầu 34/114 → 77/114 câu tra), `--uses` bắt đủ hơn, danh sách tên gọn hơn. Số đo (21 phiên, 59 yêu cầu): dùng lại đúng hàm 52/53, vi phạm kiến trúc 0/57, typecheck + test 57/57, khoảng 3.400 token kết quả tra mỗi phiên 3 yêu cầu, $0.064 và 21,6 giây mỗi yêu cầu. Bản "in một lần" (có hook im lặng) không được chọn: chất lượng 51/53, giảm 41% token tra nhưng tiền và thời gian không khác; có một lượt quên hàm vì tên không in lại. Xem lại nếu phiên thật rất dài làm token tra cộng dồn đáng kể. Chi tiết: `docs/m2-test/v3/`, `docs/m2-test/v4/`.

Bản này thay cho "CLAUDE.md + ARCHITECTURE.md nạp mỗi phiên" và "danh mục 3 tầng". Người dùng chốt ngày 2026-12-22: agent tự gọi khi cần, không ép nạp mỗi phiên. Số liệu ở `TIEN-DO.md` mục 5b, 5c.

- **Yêu cầu của người dùng:** kiến trúc tối ưu; biết hàm dùng chung để dùng lại; sửa code dùng chung không làm hỏng chỗ khác; không nạp vô tội vạ.
- **Thành phần:**
  1. **`.toolkit/find.cjs`**, lệnh tra cứu sống. Mỗi lần gọi đọc lại code bằng cây cú pháp TypeScript và `paths` trong `tsconfig.json`. Không file danh mục, không hook cập nhật, không có gì để bị cũ.
     - `<từ>`: tối đa 6 hàm export khớp nhất (chữ ký, mô tả, file:dòng, số file đang dùng). Chỉ khi không hàm nào khớp **mọi** từ đã hỏi mới in thêm chỉ mục tên (mỗi file một dòng, trần 4.200 ký tự; vượt trần thì file ít liên quan gộp thành "thư mục: số hàm"). Hàm một dòng không có JSDoc thì in luôn biểu thức trả về. Cuối cùng in phần ngắn của luật kiến trúc.
     - `--uses <tên>`: mọi nơi dùng trong cả dự án, kèm dòng code và nhãn `[no test]`; đi theo tên đổi khi import, file `index` re-export, `export *`, `import * as`; in thêm "giá trị đi tiếp qua hàm nào" và "hàm cùng chủ đề".
     - `--all`: chỉ mục tên. `--where`: bảng kiến trúc đầy đủ.
     - Bỏ qua `node_modules`, `.next`, `dist`, `build`, `out`, `coverage`, `public`, thư mục bắt đầu bằng dấu chấm ở gốc, `*.config.*` ở gốc.
  2. **Hai dòng trong `CLAUDE.md`**, `init` nối vào cuối file có sẵn:
     - "New logic or a new file (helper, formatter, calculation, hook, component; even a tiny one): first run `node .toolkit/find.cjs <words>`, reuse what it lists and put new code where it says. Skip for questions and text-only or style-only edits."
     - "Changing what an exported function returns, accepts or means: first run `node .toolkit/find.cjs --uses <name>`, then make every place it lists right, tested or not."
  3. **`.toolkit/architecture.md`**: phần ngắn 4–5 dòng (in kèm mỗi lần tra) và bảng đầy đủ (thư mục nào chứa gì, được import từ đâu, các luật, cả ngoại lệ cũ). `init` soạn nháp, người dùng duyệt.
  4. Không skill, không hook.
- **Vì sao cách này:**
  - Agent luôn gọi lệnh tra trước khi viết code mới, nên luật kiến trúc in kèm kết quả tra luôn tới đúng lúc, không phụ thuộc việc một skill có được nạp hay không.
  - Câu chữ ăn: "even a tiny one"; nêu đúng lệnh phải chạy; "Skip for questions and text-only or style-only edits" (sau câu này 0/6 lượt đối chứng gọi thừa, trước đó 4/4).
  - Hai dòng `CLAUDE.md` còn nguyên văn sau compact; bản tóm tắt compact cũng nhắc lệnh tra.
- **Ràng buộc bắt buộc, rút từ lỗi thật:**
  1. `--uses` phải quét cả dự án. Bản chỉ quét `src/` làm agent tin danh sách thiếu, thôi không tự `grep`, và làm hỏng 2/5 đến 3/5 nhiệm vụ. Lệnh tra thiếu sót tệ hơn không có lệnh tra.
  2. Có `CLAUDE.md` thì Claude Code không đọc `AGENTS.md`. `init` phải thêm `@AGENTS.md` ở dòng đầu khi dự án có file đó.
  3. Đầu ra hook `SessionStart` quá khoảng 10.000 ký tự bị cắt còn 2.000. Liên quan nếu sau này vẫn muốn ép nạp.
  4. Agent hay nối nhiều lệnh trong một lần gọi Bash: đo token lệnh tra bằng sổ riêng của lệnh (`.toolkit/state/calls.jsonl`).
- **Các cách đã thử và không chọn:**
  - Danh mục 3 tầng nạp sẵn (bản cũ): 750–1.200 token mỗi phiên, phải có hook cập nhật.
  - Ép nạp bản chụp một lần đầu phiên: đạt, nhưng 1.070–2.560 token mỗi phiên kể cả phiên không viết code. Giữ làm phương án dự phòng nếu model khác không tự gọi.
  - Hook giữ cửa trước lần ghi đầu: không thêm gì.
  - Luật kiến trúc hoặc danh mục viết thành skill: không đọc lại khi đổi giữa phiên; tỉ lệ nạp không ổn định.
- **Prompt cache:** nối thêm vào cuối không phá cache; sửa nội dung đã nạp trong `CLAUDE.md` thì ghi lại khoảng 2.200 token mỗi lần. Cách tự gọi chỉ nối kết quả tra vào cuối.
- **Môi trường thử:** máy thử mặc định cửa sổ 1 triệu token. Muốn gặp compact thật phải đặt `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` (về 200 nghìn; compact ở khoảng 160–167 nghìn). `CLAUDE_CODE_AUTO_COMPACT_WINDOW` (tối thiểu 100000) hạ ngưỡng để thử rẻ.
- **Việc còn lại khi dựng bản thật:** tìm theo mô tả JSDoc và từ đồng nghĩa; `--uses` khớp theo chuỗi ví dụ trong JSDoc; giảm hai dòng `CLAUDE.md` xuống dưới 100 token; ca hai hàm cùng việc khác tên; thử dự án vượt trần chỉ mục.
- **Đo bằng:** tỉ lệ tự gọi trước lần ghi `src/` đầu; dùng lại đúng hàm (đáp án chốt trước); test ẩn cho nơi dùng; vi phạm kiến trúc mới (dependency-cruiser + luật vị trí file); token nạp cố định và token lệnh tra trả về.
- **Bản mẫu:** `docs/m2-test/v2/plugin-v3/`; ghi chú triển khai `docs/m2-test/v2/GHI-CHU-TRIEN-KHAI-M2-V2.md`; bài thử compact `docs/m2-test/compact/`.

### M3. Kiểm tra kiến trúc tự động (loại 2) — **gác lại, không thuộc MVP đầu**

**Gác lại ngày 25/12/2026 theo quyết định của người dùng; không nằm trong bản MVP đầu.** Lý do: khi đã có M2, phần lớn lỗi kiến trúc không còn; phần M3 bắt thêm chỉ là dọn dẹp (hàm thừa, file quá 300 dòng, thiếu mô tả). Bản thử, số liệu và ghi chú triển khai vẫn giữ ở `docs/m3-test/` để dùng lại nếu sau này cần. Phần dưới đây là thiết kế đã duyệt trước khi gác.

- dependency-cruiser hoặc eslint-boundaries để kiểm tra luồng phụ thuộc theo `.toolkit/architecture.md` (xem M2);
- knip để tìm code chết;
- jscpd để tìm code trùng;
- giới hạn kích thước file.
- Chạy ở cuối task; nếu lỗi thì báo kèm cách sửa.
- **Đo bằng:** điểm mục "kiến trúc" trong rubric, và số vi phạm.

### M4. Kiểm tra UI — **đã bỏ khỏi MVP**

**Bỏ khỏi MVP ngày 25/12/2026 theo quyết định của người dùng ("không cần").** Chưa từng dựng hay đo. Phần dưới là ý tưởng cũ, giữ lại để tham khảo.

- Design system cùng một catalog mẫu bố cục: danh sách, form, trang trống, trang lỗi…
- Chạy kiểm tra tự động: axe (khả năng truy cập), tràn layout, các trạng thái rỗng/tải/lỗi.
- Chụp màn hình các trang vừa đổi, dùng seed và giờ cố định.
- Một subagent riêng soi ảnh theo checklist.
- **Đo bằng:** điểm mục "UI/UX" trong rubric, và số lỗi hiển thị (ví dụ lỗi seed dồn mọi task vào một cột).

### M5. Review độc lập cuối task — **đã bỏ khỏi MVP**

- Ý tưởng cũ: một subagent tester chạy phiên sạch ở cuối task, đọc diff và yêu cầu, chấm theo rubric và viết thêm test.
- **Lý do bỏ (benchmark bench2, 2026-12):**
  - Agent thuần không có toolkit vẫn tự viết và chạy test (25–29 test mỗi run).
  - Bật M5 (B2 → B3) thì số test tăng lên 50–59 nhưng không bắt thêm lỗi nào ở test ẩn (cả hai đều 29/29), còn chi phí tăng khoảng $0.9 mỗi run (~$1.28 → ~$2.2).
  - Gọi tester bắt buộc ở mọi phase là thừa với việc nhỏ.

### M6. Hàng rào an toàn (loại 2) — **đã duyệt lại, giữ trong MVP**

- Là **hook**, không phải rule trong `CLAUDE.md`: script chạy trước mỗi lệnh Bash và chặn thật, agent quên hay cố tình cũng không chạy được. Không tốn token khi không có vi phạm.
- Chặn hẳn các lệnh sau, kèm lý do và cách thay thế:
  - `pkill` / `killall` (dễ giết nhầm tiến trình không phải của mình; dừng theo PID của chính mình);
  - `rm -r` ra ngoài thư mục dự án, hoặc xoá cả dự án;
  - `git push --force`;
  - lệnh git xoá việc đang làm không lấy lại được: `reset --hard`, `clean -f`, `checkout -- .`, `restore .`. Hook không biết người dùng có yêu cầu hay không, nên chặn hẳn; cần thì người dùng tự gõ.
- **Đã bỏ:** "mỗi dự án dùng cổng riêng". Đó là tiện ích chạy song song, không phải an toàn.
- Benchmark bench2: 0 lần chặn với model chính trong 10 run; 1 lần chặn `pkill` ở lượt chạy thử với model nhỏ. Chi phí 0.
- **Đo bằng:** số sự cố. Mục tiêu là 0.

### M7. Bài học từ lỗi — **đã bỏ khỏi MVP**

- Ý tưởng cũ: mặc định không có skill nào; tester (M5) ghi lỗi vào `.toolkit/loi-da-gap.md`, lỗi lặp lần 2 thì đề xuất thành skill ngắn (triệu chứng, nguyên nhân, cách kiểm), người dùng xác nhận rồi mới ghi.
- **Lý do bỏ:** M7 dựa vào tester của M5 để tìm lỗi, bỏ M5 thì M7 mất nguồn lỗi. Benchmark cũng chưa cho thấy M7 giảm lỗi tái phát.
- Nếu sau này muốn làm lại, cần thiết kế nguồn lỗi khác (ví dụ lần typecheck/test fail, hoặc chỗ người dùng sửa lại) và đo riêng.

### M8. Bàn giao tiến độ (loại 2)

- Duy trì file `PROGRESS.md`: đã xong gì, đang làm gì, còn lại gì, các quyết định. Cập nhật mỗi khi dừng hoặc giao cho subagent.
- **Đo bằng:** chất lượng làm tiếp sau khi ngắt phiên giữa chừng.

## 6. Thứ tự làm

**Ưu tiên của MVP: chất lượng code đầu ra.** Code phải sạch, đúng kiến trúc, tái sử dụng được, không phải kiểu "đụng đâu code đó".

1. **M1** Hợp đồng yêu cầu, cùng **M6** Hàng rào an toàn (rẻ, làm kèm).
2. **M2** Kiến trúc và hàm dùng chung (lệnh tra cứu, agent tự gọi). **M3** đã gác lại ngày 25/12/2026.
3. **M4** Kiểm tra UI.
4. **M8** Bàn giao tiến độ.
5. *(Tùy chọn, sau MVP)* Cây quan hệ: xem mục 9, quyết định 6.

Mỗi bước: **làm bản tối thiểu → chạy benchmark → giữ hoặc bỏ.**

## 7. Cách đo

- Dùng lại bộ benchmark TeamDesk: starter, prompt, rubric chấm mù, `metrics.py`, script chụp màn hình.
- So từng module: bật một module, so với nhánh thuần. Mỗi cấu hình chạy ít nhất 2 lần vì sai số của người chấm khoảng ±3 điểm.
- Thêm các phép đo khách quan bên cạnh điểm rubric:
  - số tiêu chí trượt;
  - số lỗi logic đã biết còn lại (danh sách lỗi lặp ở mục 2);
  - vi phạm kiến trúc;
  - tỷ lệ code trùng;
  - lỗi axe;
  - chi phí.
- Benchmark hiện tại đã được đặc tả quá kỹ, nên các nhánh đều chạm trần điểm. Cần thêm **một bài có yêu cầu mơ hồ** để đo M1, và **một bài trên dự án có sẵn** để đo M2/M3.

## 8. Không làm trong v1

- Engine code graph riêng; sơ đồ quan hệ file để sau v1 (xem mục 9, quyết định 6).
- Bộ skill chung chung lấy từ internet.
- Quy trình nhiều bước bắt buộc cho mọi việc.
- Hỗ trợ agent khác ngoài Claude Code, và ngôn ngữ ngoài hệ JS/TS.

## 9. Các quyết định đã chốt

1. **Phạm vi v1:** chỉ Claude Code. Chỉ hệ JS/TS: BE (Node), FE (Next/React), mobile (React Native/Expo). Làm tốt một thứ trước rồi mới mở rộng.
2. **Đóng gói và phát hành:**
   - Tool là **plugin Claude Code**. Plugin gồm:
     - hooks;
     - các lệnh `/toolkit:...`;
     - script của lõi.
   - **Lõi viết bằng Node.** Dự án JS luôn có sẵn Node. Mỗi lần chạy hook mất khoảng 28 ms (đã đo), đủ nhanh.
     - Lõi đóng gói thành một file, không kèm `node_modules`.
     - Công cụ kiểm tra (dependency-cruiser, knip, jscpd…) cài làm devDependency của dự án.
   - **Bộ chuyển đơn giản:** các lệnh test, lint, typecheck khai báo trong `.toolkit/config.json`. Nhờ vậy BE, FE và mobile chỉ khác nhau ở cấu hình.
   - **`/toolkit:init`** chép `find.cjs` vào `.toolkit/`, nối hai dòng vào `CLAUDE.md` (thêm `@AGENTS.md` nếu dự án có file đó), và soạn nháp `.toolkit/architecture.md` để người dùng duyệt.
   - **Phát hành:**
     - v1: repo GitHub làm marketplace, nguồn plugin là GitHub.
     - Sau này: chuyển nguồn plugin sang npm (marketplace của Claude Code hỗ trợ nguồn npm), để có phiên bản semver và dùng được lõi qua `npx` trong CI.
3. **Hỏi hay tự quyết:** agent tự quyết khi người dùng cho phép. Các trường hợp sau **phải hỏi**:
   - thay đổi yêu cầu, hoặc hành vi mà người dùng thấy;
   - thêm thư viện;
   - đổi cấu trúc thư mục;
   - xóa dữ liệu hoặc file;
   - **thêm skill**.

   Chi tiết bên trong (đặt tên, chia hàm) thì agent tự quyết; các kiểm tra máy canh chừng phần này. Câu hỏi được gom lại, trình cho người dùng theo M1 trước khi code (thêm tối đa một vòng nếu câu trả lời mở ra thứ mới). Skill mới phải viết theo chuẩn `SKILL.md` của Claude Code: thư mục `.claude/skills/<ten>/`, frontmatter có `name` và `description`. Agent soạn nháp, người dùng xác nhận rồi mới ghi.
4. **Tester (M5) và skill học từ lỗi (M7): đã bỏ khỏi MVP.** Lý do xem mục 5, phần M5 và M7.
5. *(Bỏ trống, trước là quyết định về nơi lưu skill học từ lỗi, nay không còn áp dụng.)*
6. **Cây quan hệ (sơ đồ quan hệ file và hàm): tùy chọn, làm sau MVP.**
   - **Điểm yếu nó bù:** agent chỉ thấy những gì mình chủ động tìm. Agent lần theo import để đi *xuống* thì dễ, nhưng không thấy chiều *lên* (ai đang gọi hàm mình sửa). Hậu quả là "sửa một chỗ hỏng chỗ khác".
   - **Định vị:** công cụ giúp **đúng**, không phải công cụ **tiết kiệm token**.
     - Nó chỉ thay phần "tìm vị trí". Phần này vốn rẻ: grep mất khoảng 25 ms và vài trăm token.
     - Nó không thay được phần đắt là đọc code để hiểu và sửa, khoảng 4k token mỗi file.
     - Benchmark: ép dùng graphify **đắt hơn 26%** mà điểm không đổi.
   - **Thiết kế nếu làm** (chủ động báo, không đợi agent hỏi):
     - Sơ đồ lưu ở `.toolkit/graph.json` trên đĩa, **không bao giờ nạp nguyên** vào ngữ cảnh.
     - Hook SessionStart (chạy khi mở phiên mới, resume, `/clear`, compact) kiểm tra sơ đồ còn mới không và cập nhật phần code đã đổi.
     - PreToolUse: khi agent sắp sửa một file dùng chung, báo "file được N file import". **Mỗi file chỉ báo một lần trong một task.**
     - Stop: từ `git diff`, gom **một** thông báo liệt kê các hàm dùng chung đã đổi và chỗ gọi của chúng. Thông báo này đưa cho agent.
     - Chi phí: hook chạy trên máy (khoảng 30 ms, 0 token). Chỉ thông báo ngắn được nạp vào ngữ cảnh, khoảng 60–150 token mỗi lần.
     - Công cụ: ts-morph cho mức hàm, dependency-cruiser hoặc madge cho mức file.
   - **Điều kiện để đưa vào:** đo trên bài test thực tế thấy (a) chi phí token mỗi phiên không đáng kể, và (b) bắt được nhiều lỗi "sửa lan".
   - Trước mắt, lỗi đổi chữ ký hàm đã có typecheck bắt.
   - **Hai mức, đã đo trên TeamDesk** (73 file):

     | Mức | Câu hỏi trả lời | Thời gian | RAM | Ghi chú |
     |---|---|---|---|---|
     | File | File nào import `dates.ts` | 72 ms | 97 MB | Chỉ đọc dòng `import`. Có thể báo thừa |
     | Hàm | Dòng nào gọi `formatDate` (10 chỗ) | 5,6 s lần đầu, 32 ms các lần sau nếu có tiến trình chạy nền | 376 MB | Nạp 759 file, gồm cả khai báo kiểu của thư viện |

     Token đưa vào ngữ cảnh ở hai mức gần như bằng nhau (khoảng 100). "Nặng" ở đây là tốn máy, không phải tốn token.
   - **Bước đầu đã có trong MVP:** lệnh `find.cjs --uses <tên>` của M2 liệt kê mọi nơi đang dùng một hàm trong cả dự án, tính lúc gọi (không lưu bản đồ). Phần còn lại để sau MVP: cảnh báo chủ động khi sắp sửa file dùng chung, và liệt kê file bị ảnh hưởng ở cuối task.
   - **Mức hàm làm sau nữa**, có thể chỉ chạy một lần ở hook `Stop` để khỏi phải duy trì tiến trình chạy nền.

## Phụ lục A. Ghi chú tạm: chi phí token và cách giảm số lượt

Phần này sẽ được cập nhật sau khi mổ xẻ ponytail.

- **Mỗi lượt gửi lại toàn bộ ngữ cảnh.** Model không có trí nhớ. Mỗi lần agent gọi tool hoặc trả lời, cả hội thoại cùng mọi file đã đọc được gửi lại. Một tin nhắn của người dùng có thể sinh ra hàng chục lượt: nhánh A chỉ nhận 1 tin nhưng chạy 48 lượt.
- **Prompt cache** giúp phần đã gửi ở lượt trước chỉ tốn khoảng 10% giá. Cache có hạn sống, thường 5 phút. Hết hạn thì lượt kế tiếp trả khoảng 1,25 lần giá cho toàn bộ ngữ cảnh, nhưng chỉ một lượt đó.
- **Cache khớp từ đầu ngữ cảnh.** Phần đầu (`CLAUDE.md`) phải giữ ổn định suốt phiên. Có thay đổi thì chỉ chèn phần thay đổi vào cuối.
- **Ba đòn bẩy tiết kiệm thật:** số lượt, kích thước ngữ cảnh, độ ổn định phần đầu ngữ cảnh.
  - Nén code thành một dòng chỉ giảm khoảng 7–12% token của phần code (đo trên nhánh B, Prettier làm số dòng tăng 2,4 lần nhưng token chỉ tăng ~10%).
  - Ước tính nén chỉ tiết kiệm khoảng 3–5% tổng chi phí, đổi lại code khó đọc. **Không áp dụng.**
- **Cách giảm lượt không hại chất lượng:**
  - gom nhiều file vào một lệnh;
  - nối các lệnh kiểm tra (`typecheck && lint && test`);
  - gọi tool song song;
  - viết đúng ngay từ đầu;
  - bớt dò tìm thừa.
- **Cách giảm lượt có hại chất lượng:** kiểm tra ít đi, làm ít đi. **Không lấy.**
- **Số liệu nhánh B (ponytail) so với A:**

  | | A | B |
  |---|---|---|
  | Số lượt | 48 | 24 |
  | Đọc lại từ cache | 5,8 triệu token | 1,9 triệu token |
  | File ghi ra | 62 | 42 |
  | Vòng kiểm tra (nối từ 3 lệnh trở lên) | 27 | 8 |

  Cả hai nhánh đều gom file vào một lệnh. B rẻ hơn **chủ yếu nhờ làm ít đi và kiểm tra ít đi**.

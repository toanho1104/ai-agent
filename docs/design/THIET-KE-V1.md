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

- **Mục đích:** đúng yêu cầu và cải tiến yêu cầu.
- **Cách làm (chốt lại sau benchmark bench2, 2026-12; thay cho bản 3 điều kiện + `REQUIREMENTS.md` có mã `R1…`):**
  - **Khi nào chạy:** chỉ khi yêu cầu là tính năng và còn mơ hồ. Yêu cầu rõ hoặc sửa nhỏ thì M1 không làm gì.
  - **Làm hiện các quyết định ngầm.** Trước khi code, agent liệt kê các quyết định thỏa **cả hai** điều kiện:
    1. *Người dùng thấy khác biệt:* chọn cách A hay cách B cho kết quả khác nhau mà người dùng nhìn thấy.
    2. *Không tự tìm ra được:* yêu cầu, code, tài liệu và quy ước đều chưa có câu trả lời.

    Danh sách rỗng thì code luôn. Không rỗng thì phải hỏi. Điều kiện cũ "đoán sai thì sửa đắt" đã bỏ: với nó, agent hỏi 0 câu trong 12 giai đoạn, kể cả giai đoạn cố ý mơ hồ, và đoán sai ý người dùng.
  - **Hỏi một lượt**, tối đa khoảng 10 câu, mỗi câu kèm đề xuất mặc định để người dùng chỉ cần "ok" hoặc sửa.
  - **Chặn:** hook chặn sửa code cho tới khi agent đã khai danh sách quyết định, và nếu có câu hỏi thì tới khi có câu trả lời. Hook kiểm **trước khi lệnh chạy**: ở bản thử đầu, 8/10 lần bị chặn là do agent gộp viết file yêu cầu và code vào cùng một lệnh Bash, nên việc khai quyết định phải nằm ở một bước riêng, trước lệnh sửa code. Hook đọc được lệnh Bash ghi file (`>`, `tee`, `sed -i`, `cp`/`mv`, script Python/Node) và bỏ qua nội dung heredoc ghi ra ngoài `src/`.
  - **Đầu ra: spec viết dưới dạng skill** (ý của người dùng).
    - **Mọi yêu cầu tính năng đều có spec.** Đề mơ hồ: hỏi xong rồi ghi. Đề đã rõ: không hỏi, ghi lại các luật người dùng đã nêu rồi làm. Sửa lỗi nhỏ, refactor, câu hỏi thuần thì không tạo spec mới; nếu làm đổi một luật đã ghi thì cập nhật spec đó. (Bản thử đầu cấm tạo spec khi đề rõ; đã bỏ luật cấm này.)
    - **Hai vai trò của spec:** (1) subagent dùng chung; (2) khi sửa lỗi hoặc làm tính năng liên quan, skill được nạp để agent nắm logic đã chốt trước khi đọc code. Đã thấy chạy đúng trong một lượt thử: phiên sau được giao "thêm cột vào file xuất", agent tự nạp `spec-export` trước khi sửa và cập nhật lại spec.
    - Chuẩn `SKILL.md`, đặt ở `.claude/skills/spec-<vùng tính năng>/` (ví dụ `spec-auth`). Mỗi vùng tính năng một skill, không phải mỗi lần giao việc một skill, để số skill không phình nhanh.
    - Thường vài trăm token, tối đa 5k. Gồm: trạng thái (`đang làm` / `xong`); mục tiêu; đã hỏi và chốt; giả định (bảo mật và mất dữ liệu đứng đầu); ngoài phạm vi.
    - Không có mã `R1…` và không có hook Stop kiểm truy vết: bản `REQUIREMENTS.md` đầy đủ làm B4 đắt hơn A khoảng 27% mà điểm ý định không đổi.
    - Lợi thế: chỉ dòng mô tả (30–50 token) nằm sẵn trong ngữ cảnh, nội dung chỉ nạp khi việc đang làm đụng tới tính năng đó; subagent cũng nạp được; sửa tính năng xong thì cập nhật chính skill đó, nên spec thành tài liệu sống.
    - Rủi ro đã biết: nhiều skill thì danh sách mô tả dài ra. Chấp nhận vì mỗi spec nhỏ; theo dõi khi số spec lớn.
  - **Giữ spec trong ngữ cảnh:**
    - Hook `SessionStart` (mở phiên, resume, `/clear`, sau compact): với spec `đang làm`, chèn một dòng nhắc nạp skill đó nếu liên quan. Không chèn nội dung.
    - Hook `Stop`: phiên có sửa code liên quan mà spec chưa cập nhật thì nhắc.
    - Kết quả thử thật (Claude Code 2.1.353, mỗi trường hợp 1 lần chạy):
      - subagent general-purpose thấy skill dự án trong danh sách và nạp được bằng Skill tool;
      - nạp skill rồi compact trong cùng tiến trình: skill được gắn lại (khối `invoked_skills`);
      - nạp skill, thoát, resume, rồi compact: skill **không** được gắn lại. Vì vậy hook nhắc là bắt buộc.
    - Lợi ích với việc dài (bị compact, kéo qua nhiều phiên) chưa đo bằng benchmark.
  - **Giữa chừng:** gặp quyết định mới mà người dùng thấy được thì agent tự chọn, ghi vào mục "Giả định" của spec và liệt kê ở cuối phiên. Chỉ dừng lại hỏi khi mâu thuẫn với điều đã chốt, hoặc đụng bảo mật / mất dữ liệu.
  - Mỗi lần giao việc M1 chỉ chạy một lượt, kể cả khi gồm nhiều tính năng. Spec không chia phase.
  - **Đóng gói thành skill `clarify-requirements`**, kèm hook làm "cò súng" (xem mục 3.3).
- **Đo bằng** bài test đi từ ý tưởng thô:
  - mỗi tính năng có đáp án khoảng 10 quyết định, chốt trước khi chạy; giao việc cố ý chung chung; đạt khi agent chủ động hỏi trúng ít nhất 7/10;
  - tối đa 3 câu hỏi ngoài đáp án;
  - bài đối chứng: yêu cầu rõ thì 0 câu hỏi;
  - so với agent thuần, 2–3 tính năng, mỗi cấu hình 2 lần.

### M2. Bối cảnh dự án ngắn (loại 2)

- `CLAUDE.md` dài 50–150 dòng, chỉ chứa sự thật không có trong code:
  - lệnh chạy;
  - quy ước;
  - quyết định kèm lý do;
  - bẫy đã biết.
- `ARCHITECTURE.md` mô tả thư mục nào chứa gì và luồng phụ thuộc được phép.
- **Danh mục export** sinh tự động: mỗi hàm hoặc component dùng chung kèm một dòng mô tả. Dùng để tái sử dụng thay vì viết lại.
- **Đo bằng:**
  - tỷ lệ code trùng lặp (jscpd);
  - số hàm viết lại trong khi đã có sẵn.

### M2a. Danh mục hàm dùng chung (đã chốt, thuộc MVP)

**Điểm yếu cần bù:** trong một phiên ngắn, agent nhớ các helper mình vừa viết. Khi sang phiên mới, sau `/clear` hoặc compact, hay ở subagent, agent không còn biết những hàm đã có, nên viết lại hàm tương tự.

Bằng chứng từ benchmark:
- jscpd: nhánh C (nhiều subagent) có 19 đoạn trùng, nhánh A (một phiên) chỉ có 3.
- Nhánh B: jscpd báo 0 đoạn trùng, nhưng người chấm mù tìm ra hàm tạo mã task bị viết lại 4 lần (`code` / `taskCode`). Các hàm này ngắn, khác tên, khác thứ tự tham số nên công cụ không bắt được.
- Kết luận: "trùng = 0" không có nghĩa là code tốt.

**Lưu 3 tầng** (đo trên TeamDesk: 25 file, 217 export, chỉ 12% có JSDoc):

| Tầng | File | Nội dung | Nạp vào ngữ cảnh | Token |
|---|---|---|---|---|
| 0 | `.toolkit/index.json` | Đầy đủ, cho máy đọc: hash từng file, export (tên, loại, chữ ký, kiểu, JSDoc, dòng), số nơi import, dấu vân tay thân hàm đã chuẩn hóa | **Không bao giờ** | (JSON đầy đủ ~10,5k) |
| 1 | `.toolkit/catalog.md` | Bản đồ: mỗi file một dòng, chỉ tên export (không kèm kiểu dữ liệu) | Qua `@.toolkit/catalog.md` trong `CLAUDE.md`: lúc mở phiên, `/clear`, compact, và khi subagent khởi động | ~750 |
| 2 | Sinh tại chỗ | Lát cắt chi tiết của các file liên quan: chữ ký, kiểu, mô tả JSDoc | Hook `PreToolUse`, **một lần mỗi task**, ở lần ghi đầu tiên vào `src/` | ~300–500 |

- So sánh: nạp cả danh mục đầy đủ tốn khoảng 3,6k token mỗi phiên; cách 3 tầng tốn khoảng 1,2k.
- JSON tốn gấp khoảng 9 lần markdown gọn, nên không bao giờ nạp JSON.

**Thời điểm nạp:**
- Mọi việc nạp tính theo **giai đoạn**, không theo số tin nhắn hay số lần sửa file.
- Hook chạy ở mỗi lần sửa file (trên máy, 0 token), nhưng chỉ nạp vào ngữ cảnh khi chưa nạp.
- `UserPromptSubmit` đặt lại trạng thái "chưa nạp" ở mỗi tin nhắn mới. Hook dựa vào **hành động** của agent (ghi vào `src/`), không dựa vào câu chữ của người dùng.
- Trạng thái "đã nạp" tính riêng cho phiên chính và cho từng subagent.
- Đang phiên mà file trên đĩa thay đổi: không nạp lại vào ngữ cảnh, để không phá prompt cache. Bản mới sẽ được nạp ở lần mở phiên, `/clear` hoặc compact tiếp theo.
- Hàm mới do subagent viết: hook `SubagentStop` chèn một dòng ngắn (~50 token) vào phiên chính.
- *(Tùy chọn)* Với task dài, nạp thêm tầng 2 khi lần đầu chạm vào một thư mục tính năng mới.

**Cập nhật** (chạy trên máy, 0 token):
- `SessionStart` khớp lại danh mục khi code bị đổi từ bên ngoài, ví dụ sau `git pull`.
- `PostToolUse` phân tích lại file vừa sửa trong `lib/`, `utils/`, `hooks/`, `components/ui/`. Với lệnh Bash thì dựa vào `git status` để biết file nào đổi.
- Chỉ phân tích lại file có hash thay đổi.

**Kiểm tra:**
- Khi tạo export mới trong thư mục dùng chung: nhắc các hàm có tên gần giống (~40 token).
- `Stop`: so các export mới với danh mục, theo tên gần giống và theo dấu vân tay thân hàm. Nghi trùng thì báo.
- Phần trùng về ý nghĩa (hai hàm khác tên, khác thân nhưng cùng việc): MVP chưa có bên nào kiểm, vì đã bỏ tester (M5).

**Quy tắc lưu:**
- Thứ tự cố định để kết quả sinh ra luôn giống nhau.
- Kiểu dữ liệu dài thì cắt còn khoảng 30 ký tự.
- Tầng 1 có trần khoảng 1,5k token. Vượt trần thì các file ít được import chỉ ghi số lượng export.
- JSDoc chỉ hiện ở tầng 2. Luật lint bắt buộc JSDoc cho hàm export trong thư mục dùng chung.
- Cả `.toolkit/` được đưa vào `.gitignore` và tự sinh lại trên mỗi máy.
- Chỗ cần kiểm khi build: file nhúng bằng `@` có được đọc lại sau compact không. Nếu không, dùng hook `SessionStart` in danh mục ra.

### M3. Kiểm tra kiến trúc tự động (loại 2)

- dependency-cruiser hoặc eslint-boundaries để kiểm tra luồng phụ thuộc theo `ARCHITECTURE.md`;
- knip để tìm code chết;
- jscpd để tìm code trùng;
- giới hạn kích thước file.
- Chạy ở cuối task; nếu lỗi thì báo kèm cách sửa.
- **Đo bằng:** điểm mục "kiến trúc" trong rubric, và số vi phạm.

### M4. Kiểm tra UI (loại 2)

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
2. **M3** Kiểm tra kiến trúc, cùng **M2** Bối cảnh ngắn (gồm danh mục export để tái sử dụng).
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
   - **`/toolkit:init`** sinh vào repo các file: `CLAUDE.md`, `ARCHITECTURE.md` và thư mục `.toolkit/`.
   - **Phát hành:**
     - v1: repo GitHub làm marketplace, nguồn plugin là GitHub.
     - Sau này: chuyển nguồn plugin sang npm (marketplace của Claude Code hỗ trợ nguồn npm), để có phiên bản semver và dùng được lõi qua `npx` trong CI.
3. **Hỏi hay tự quyết:** agent tự quyết khi người dùng cho phép. Các trường hợp sau **phải hỏi**:
   - thay đổi yêu cầu, hoặc hành vi mà người dùng thấy;
   - thêm thư viện;
   - đổi cấu trúc thư mục;
   - xóa dữ liệu hoặc file;
   - **thêm skill**.

   Chi tiết bên trong (đặt tên, chia hàm) thì agent tự quyết; các kiểm tra máy canh chừng phần này. Câu hỏi được gom lại, hỏi một lượt theo M1 trước khi code. Skill mới phải viết theo chuẩn `SKILL.md` của Claude Code: thư mục `.claude/skills/<ten>/`, frontmatter có `name` và `description`. Agent soạn nháp, người dùng xác nhận rồi mới ghi.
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
   - **Bước bổ sung đầu tiên, sau MVP:** lưu thêm bản đồ import ngược (mức file) vào tầng 0 của danh mục (M2a). Dùng để cảnh báo "file dùng chung được N file import" khi sắp sửa file đó, và để liệt kê các file bị ảnh hưởng ở cuối task.
   - **Mức hàm làm sau nữa**, có thể chỉ chạy một lần ở hook `Stop` để khỏi phải duy trì tiến trình chạy nền.

## Phụ lục A. Ghi chú tạm: chi phí token và cách giảm số lượt

Phần này sẽ được cập nhật sau khi mổ xẻ ponytail.

- **Mỗi lượt gửi lại toàn bộ ngữ cảnh.** Model không có trí nhớ. Mỗi lần agent gọi tool hoặc trả lời, cả hội thoại cùng mọi file đã đọc được gửi lại. Một tin nhắn của người dùng có thể sinh ra hàng chục lượt: nhánh A chỉ nhận 1 tin nhưng chạy 48 lượt.
- **Prompt cache** giúp phần đã gửi ở lượt trước chỉ tốn khoảng 10% giá. Cache có hạn sống, thường 5 phút. Hết hạn thì lượt kế tiếp trả khoảng 1,25 lần giá cho toàn bộ ngữ cảnh, nhưng chỉ một lượt đó.
- **Cache khớp từ đầu ngữ cảnh.** Phần đầu (`CLAUDE.md`, danh mục) phải giữ ổn định suốt phiên. Có thay đổi thì chỉ chèn phần thay đổi vào cuối.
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

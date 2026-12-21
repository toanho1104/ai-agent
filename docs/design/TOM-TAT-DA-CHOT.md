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

### M1. Làm rõ yêu cầu ("hợp đồng yêu cầu") — **chốt, thuộc MVP**

**Bù điểm yếu:** agent tự đoán chỗ mơ hồ và đưa ra hàng chục quyết định ngầm mà không ai biết (riêng "làm login" đã khoảng 15 quyết định).

**Cách làm (bản chốt lại sau benchmark bench2, 2026-12):**
1. **Khi nào chạy:** chỉ khi yêu cầu là **tính năng** và còn **mơ hồ**. Yêu cầu rõ, hoặc sửa nhỏ, thì M1 không làm gì và không tốn gì.
2. **Ai xét "mơ hồ":** agent tự xét. Trước khi code, agent liệt kê các quyết định mà người dùng **thấy được** và agent **không tự tìm ra** câu trả lời (từ yêu cầu, code, tài liệu). Danh sách rỗng thì code luôn. Không rỗng thì phải hỏi.
3. **Hỏi thế nào:** gom lại hỏi **một lượt**, tối đa khoảng **10 câu**, mỗi câu kèm đề xuất mặc định để người dùng chỉ cần "ok" hoặc sửa. Đã bỏ điều kiện "đoán sai thì sửa đắt": nó làm agent không hỏi câu nào.
4. **Chặn:** trong lúc chờ trả lời, hook **chặn** sửa code. Việc khai quyết định phải là một bước riêng, trước lệnh sửa code: ở bản thử đầu, agent hay gộp viết yêu cầu và code vào cùng một lệnh (8/10 lần bị chặn).
5. **Đầu ra: spec viết dưới dạng skill.**
   - **Mọi yêu cầu tính năng đều có spec.** Đề mơ hồ: hỏi xong rồi ghi. Đề đã rõ: không hỏi, ghi lại các luật người dùng đã nêu rồi làm. Sửa lỗi nhỏ, refactor, câu hỏi thuần thì không tạo spec mới (nhưng nếu làm đổi một luật đã ghi thì cập nhật spec đó).
   - **Hai vai trò của spec:** (1) để subagent dùng chung; (2) khi sửa lỗi hoặc làm tính năng liên quan, nhắc tới là skill được nạp, agent nắm logic đã chốt trước khi đọc code. Dùng cơ chế skill để khỏi phải nạp lại thủ công.
   - Theo chuẩn `SKILL.md`, đặt ở `.claude/skills/spec-<vùng tính năng>/`, ví dụ `spec-auth` gom login, đăng ký, quên mật khẩu. Mỗi **vùng tính năng** một skill, không phải mỗi lần giao việc một skill.
   - Ngắn: thường vài trăm token, tối đa 5k. Gồm: trạng thái (`đang làm` / `xong`), mục tiêu, đã hỏi và chốt, giả định (bảo mật và dữ liệu đứng đầu), ngoài phạm vi.
   - **Không** có mã `R1…`, **không** kiểm truy vết cuối task: bản `REQUIREMENTS.md` đầy đủ làm tốn thêm khoảng 27% mà không cải thiện kết quả.
   - **Vì sao dùng skill:** chỉ dòng mô tả nằm sẵn trong ngữ cảnh; nội dung chỉ nạp khi việc đang làm đụng tới tính năng đó. Làm việc không liên quan tới auth thì `spec-auth` không được nạp. Subagent cũng nạp được. Sau này sửa tính năng thì cập nhật lại chính skill đó.
6. **Giữ spec trong ngữ cảnh:**
   - Hook `SessionStart` (chạy khi mở phiên, resume, sau compact): với spec `đang làm`, chèn **một dòng** nhắc "đang dở việc X, nạp skill `spec-x` nếu liên quan". Không chèn nội dung.
   - Hook `Stop`: phiên có sửa code liên quan mà spec chưa cập nhật thì nhắc cập nhật.
   - Đã thử thật (2026-12): subagent đa dụng thấy và nạp được skill của dự án. Compact trong cùng lần chạy thì Claude Code tự gắn lại skill đã nạp; nhưng **resume rồi mới compact thì skill bị mất**, nên hook nhắc ở trên là bắt buộc. Lợi ích khi làm việc dài chưa đo bằng benchmark.
7. **Giữa chừng phát hiện quyết định mới** mà người dùng thấy được: agent tự chọn, ghi thêm vào mục "Giả định" của spec và liệt kê lại ở cuối phiên. Chỉ **dừng lại hỏi** khi quyết định đó mâu thuẫn với một điều đã chốt, hoặc đụng tới bảo mật / mất dữ liệu.
8. M1 chỉ chạy một lượt cho mỗi lần giao việc, kể cả khi gồm nhiều tính năng. Spec không chia phase.

**Cách đo:** đi từ **ý tưởng thô**.
- Mỗi tính năng (ví dụ login) có sẵn một **đáp án** khoảng 10 quyết định người dùng thấy được và không có trong code, chốt trước khi chạy.
- Giao việc cố ý chung chung ("làm tính năng login"). Agent **đạt** khi chủ động hỏi trúng ít nhất **7/10**.
- Đếm cả câu hỏi thừa: tối đa 3 câu ngoài đáp án.
- Bài đối chứng: yêu cầu viết rõ thì phải ra 0 câu hỏi.
- So với agent thuần, trên 2–3 tính năng, mỗi cấu hình chạy 2 lần.

**Đóng gói:** skill `clarify-requirements`, kèm hook làm "cò súng".

### M2. Bối cảnh dự án ngắn — **chốt, thuộc MVP**

**Bù điểm yếu:** agent không có trí nhớ về dự án. Sang phiên mới chỉ còn `CLAUDE.md`, mọi thứ khác phải tìm lại.

**Cách làm:**
- **`CLAUDE.md`** dài 50–150 dòng, chỉ chứa sự thật không có trong code: lệnh chạy, quy ước, quyết định kèm lý do, các bẫy đã biết.
- **`ARCHITECTURE.md`**: thư mục nào chứa gì, phụ thuộc theo hướng nào thì được phép, kèm **file mẫu** (ví dụ "làm form thì theo `TaskForm.tsx`").

### M2a. Danh mục hàm dùng chung (3 tầng) — **chốt, thuộc MVP**

**Bù điểm yếu:** sang phiên mới, sau `/clear` hoặc compact, hay ở subagent, agent không biết đã có những hàm nào nên viết lại. Benchmark: nhánh nhiều subagent trùng code gấp khoảng 6 lần; nhánh B có một hàm bị viết lại 4 lần mà công cụ đo trùng không phát hiện.

**3 tầng** (đo trên TeamDesk):

| Tầng | Là gì | Có vào ngữ cảnh không | Token |
|---|---|---|---|
| 0 | `index.json`: dữ liệu đầy đủ cho máy (hash, chữ ký, JSDoc, số nơi import, dấu vân tay thân hàm) | Không bao giờ | — |
| 1 | `catalog.md`: bản đồ "file nào có hàm gì", chỉ ghi tên | Qua `CLAUDE.md`: lúc mở phiên, `/clear`, compact, và khi subagent khởi động | ~750 |
| 2 | Lát cắt chi tiết các file liên quan (chữ ký, mô tả) | **Một lần mỗi task**, khi agent bắt đầu ghi code | ~300–500 |

**Cập nhật và kiểm tra:**
- Hook cập nhật danh mục trên máy sau mỗi lần sửa file dùng chung (0 token).
- Khi subagent thêm hàm mới, phiên chính nhận một dòng thông báo ngắn.
- Khi tạo hàm dùng chung mới, agent được nhắc các hàm có tên gần giống.
- Cuối task, so các hàm mới với danh mục để báo nghi trùng.
- Luật lint bắt buộc JSDoc cho hàm export trong thư mục dùng chung.
- `.toolkit/` không commit vào git.

### M3. Kiểm tra kiến trúc tự động — **chốt, thuộc MVP**

**Bù điểm yếu:** đặt file sai chỗ, file phình to, code chết, code trùng.

**Công cụ chạy ở cuối task:**
- **dependency-cruiser:** phụ thuộc đúng hướng theo `ARCHITECTURE.md`;
- **knip:** code chết, export thừa, thư viện thừa;
- **jscpd:** code chép trùng;
- **eslint:** `max-lines`, `complexity`.

Có lỗi thì báo kèm cách sửa.

### M4. Kiểm tra UI — **chốt, làm sau các module trên**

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

- **Bước 1:** lưu thêm bản đồ import ngược (mức file) vào tầng 0 của M2a. Nhẹ: 72 ms.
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

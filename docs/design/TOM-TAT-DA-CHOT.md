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

**Cách làm:**
- Trước khi code, agent **liệt kê các quyết định ngầm**, mỗi quyết định kèm một lựa chọn mặc định.
- Lọc từng quyết định qua **3 điều kiện**. Chỉ hỏi khi thỏa **cả ba**:
  1. người dùng **thấy được** sự khác biệt;
  2. đoán sai thì **sửa đắt**;
  3. **không tự tìm ra** câu trả lời từ yêu cầu, code hay tài liệu.
- Quyết định không cần hỏi thì **ghi thành giả định**. Quyết định về bảo mật hoặc mất dữ liệu luôn đứng đầu danh sách giả định.
- Số câu hỏi **không có chỉ tiêu**. Gom lại hỏi một lần, mỗi câu kèm đề xuất mặc định.
- Yêu cầu được coi là "đủ rõ" khi một tester độc lập đọc vào là chấm được đạt hay không đạt.
- Ghi vào `REQUIREMENTS.md`, mỗi tiêu chí có mã `R1`, `R2`… Cuối task, hook kiểm tra mỗi tiêu chí đều có bằng chứng.

**Đóng gói:** skill `clarify-requirements`, kèm hook làm "cò súng".

**Còn chờ chốt:** hook chỉ **nhắc** hay **chặn**; và cách phân biệt "yêu cầu tính năng" với "sửa nhỏ".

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

### M5. Tester độc lập — **chốt, thuộc MVP**

**Bù điểm yếu:** người tự làm thì không tự thấy lỗi của mình.

**Cách làm:**
- Subagent dùng **cùng model** nhưng chạy **phiên sạch**: chỉ nhận yêu cầu, code hoặc diff, và rubric. Không đọc lời giải thích của agent đã viết code.
- Chạy ở cuối task.
- Rubric gồm cả những gì máy không đo được: trùng về ý nghĩa, đặt tên, trừu tượng hóa quá sớm, tính nhất quán.

### M6. Hàng rào an toàn — **chốt, thuộc MVP**

**Mục đích:** để agent tự làm lâu mà không gây hại.
- Chặn `pkill` / `killall`, `rm -rf` ngoài thư mục dự án, push ép.
- Mỗi dự án dùng cổng riêng.

### M7. Bài học từ lỗi — **chốt, thuộc MVP**

**Ý tưởng của bạn:** mặc định không có skill nào. Skill chỉ hình thành khi agent vấp ngã.
1. Tester (M5) tìm lỗi rồi ghi mỗi lỗi một dòng vào `.toolkit/loi-da-gap.md`.
2. Lần test sau, nếu gặp lỗi tương tự thì tester **đề xuất** một skill. **Người dùng xác nhận** rồi mới ghi, theo chuẩn `SKILL.md`.
3. Skill ngắn gọn: triệu chứng, nguyên nhân, cách kiểm. Lưu riêng trong từng repo.
4. Khi có model mới, tắt skill rồi đo lại. Lỗi không quay lại thì gỡ.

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
| Hook M1 nhắc hay chặn | Xem mục M1 |

## 5. Đã quyết **không làm**

- Engine code graph riêng.
- Bộ skill chung chung lấy từ internet.
- Quy trình nặng bắt buộc cho mọi việc.
- Nén code thành một dòng để tiết kiệm token.
- Hỗ trợ agent khác hay ngôn ngữ khác trong v1.

# Thiết kế bộ công cụ v1 — "may đo cho Claude"

> Trạng thái: **bản nháp để duyệt**. Chưa có gì được build.
> Phạm vi v1: Claude Code, dự án web TypeScript/Next.js (giống TeamDesk trong benchmark).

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
7. **Tool phải biết khi nào nó lỗi thời.** Khi có model mới, chạy lại benchmark với từng module bật và tắt. Tắt đi mà điểm không giảm thì gỡ module đó.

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
- **Cách làm:**
  - Trước khi code, yêu cầu được viết thành `REQUIREMENTS.md`: danh sách tiêu chí nghiệm thu, mỗi tiêu chí có mã `R1`, `R2`, …
  - Agent bổ sung mục **"Câu hỏi / giả định"** cho những chỗ mơ hồ. Người dùng trả lời, hoặc chấp nhận giả định.
  - Hook Stop kiểm tra truy vết: mỗi `Rn` phải có test, hoặc bằng chứng (ảnh, lệnh kiểm), hoặc lý do bỏ qua. Thiếu thì chặn kết thúc và chỉ rõ `Rn` nào còn thiếu.
- **Đo bằng:**
  - số tiêu chí trượt khi chấm mù;
  - số lỗi logic tìm thấy (đếm ngày, KPI…).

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

### M5. Review độc lập cuối task (loại 2)

- Một lượt review theo rubric cố định, có thể dùng model khác. Reviewer chỉ đọc diff và yêu cầu, không đọc lời giải thích của agent.
- **Đo bằng:** số lỗi tìm thêm được, so với chi phí bỏ ra.

### M6. Hàng rào an toàn (loại 2)

- Chặn các lệnh `pkill` / `killall`, `rm -rf` ngoài thư mục dự án, push ép.
- Mỗi dự án dùng cổng riêng.
- **Đo bằng:** số sự cố. Mục tiêu là 0.

### M7. Bài học từ lỗi (loại 1, tự sinh và tự hết hạn)

Ý tưởng của người dùng: **mặc định không có skill nào.** Skill hình thành khi agent vấp ngã. Một lỗi mắc **từ 2 lần trở lên** thì tự thêm thành bài học cho lần sau. Không ai cần được dạy "1+1=2"; điều đáng nói trước là lỗi mà chính mình hay mắc.

Thiết kế cụ thể:

1. **Nguồn bằng chứng:** chỉ lấy lỗi có bằng chứng thật.
   - Test fail, check fail (M3, M4), phát hiện của review (M5), hoặc người dùng sửa.
   - Không lấy từ việc agent tự nhận "tôi hay sai chỗ này".
2. **Thời điểm chạy:** một lần ở **cuối mỗi quy trình**, không chạy liên tục.
   - Đọc kết quả test và review đã có sẵn.
   - Gom các lỗi thành "mẫu lỗi", mỗi mẫu có một khóa ổn định, ví dụ `date-range-off-by-one`.
   - Cập nhật sổ lỗi `.toolkit/lessons/ledger.json` gồm: số lần, lần gần nhất, ví dụ, nguồn.
3. **Ngưỡng:** một mẫu lỗi xuất hiện ở **≥2 task hoặc phiên khác nhau** thì sinh bài học. Hai lần trong cùng một lỗi không được tính là 2.
4. **Hình thức bài học:** ngắn, tối đa khoảng 5 dòng.
   - **Triệu chứng:** "Done in last 7 days" ra 6 thay vì 3.
   - **Nguyên nhân:** khoảng ngày tính cả hai đầu, và cắt ngày theo UTC.
   - **Cách kiểm:** viết test cho mốc biên, cố định múi giờ.
   - **Phạm vi kích hoạt:** đường dẫn file hoặc loại việc, ví dụ `**/*date*`, hoặc khi làm thống kê.
5. **Nạp đúng lúc:** hook nạp bài học khi agent sửa file khớp phạm vi. Không nạp tất cả ngay từ đầu phiên. Số bài học nạp cùng lúc có giới hạn, khoảng 10.
6. **Nâng cấp thành kiểm tra máy:** bài học nào chuyển được thành test hoặc lint rule thì chuyển, rồi bỏ phần chữ.
7. **Hết hạn:**
   - Mỗi bài học có bộ đếm: đã nạp bao nhiêu lần, lỗi tái phát bao nhiêu lần.
   - Khi có model mới, hoặc bài học không còn bị kích hoạt sau N task, thì chạy thử tắt bài học đó trên benchmark. Lỗi không quay lại thì gỡ.
8. **Phạm vi lưu:**
   - Bài học riêng của dự án lưu trong dự án.
   - Mẫu lỗi xuất hiện ở ≥2 dự án được nâng lên bài học chung.
9. **Kiểm soát của người dùng:** sổ lỗi và bài học là file đọc được. Người dùng xem, sửa hoặc xóa được. Mỗi bài học ghi rõ nguồn bằng chứng.

**Rủi ro và cách giảm:**

| Rủi ro | Cách giảm |
|---|---|
| Bài học sai do quá khớp một trường hợp | Ngưỡng ≥2 ở các task khác nhau; ghi nguồn; người dùng xóa được |
| Gom nhầm hai lỗi khác nhau vào một mẫu | Khóa mẫu lỗi do lượt cuối quy trình đặt, có ví dụ kèm theo để người dùng soát |
| Bài học phình to thành nhiễu | Giới hạn số bài học nạp; nạp theo phạm vi; tự hết hạn |

**Chi phí:** một lượt ở cuối quy trình, đọc kết quả đã có, cỡ vài nghìn token. So với $1–12 cho một lần build trong benchmark thì không đáng kể.

**Đo bằng:** chạy cùng một bộ việc nhiều vòng và so tỷ lệ tái phát của các mẫu lỗi khi bật và tắt M7.

### M8. Bàn giao tiến độ (loại 2)

- Duy trì file `PROGRESS.md`: đã xong gì, đang làm gì, còn lại gì, các quyết định. Cập nhật mỗi khi dừng hoặc giao cho subagent.
- **Đo bằng:** chất lượng làm tiếp sau khi ngắt phiên giữa chừng.

## 6. Thứ tự làm

1. **M1** Hợp đồng yêu cầu, cùng **M6** Hàng rào an toàn (rẻ, làm kèm).
2. **M3** Kiểm tra kiến trúc, cùng **M2** Bối cảnh ngắn.
3. **M5** Review cuối task.
4. **M7** Bài học từ lỗi. Cần có M1, M3, M5 trước để có nguồn bằng chứng.
5. **M4** Kiểm tra UI.
6. **M8** Bàn giao tiến độ.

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

- Engine code graph riêng.
- Bộ skill chung chung lấy từ internet.
- Quy trình nhiều bước bắt buộc cho mọi việc.
- Hỗ trợ agent khác ngoài Claude Code.

## 9. Câu hỏi mở

1. Tool đóng gói dạng gì: plugin Claude Code, hay một thư mục `.claude/` mẫu kèm script?
2. Ở M1, khi nào agent được tự quyết theo giả định và khi nào phải dừng để hỏi?
3. Ở M5, review bằng model khác hay cùng model nhưng phiên sạch?
4. Ở M7, ai đặt khóa mẫu lỗi (lượt cuối quy trình hay người dùng)? Bài học chung lưu ở đâu?

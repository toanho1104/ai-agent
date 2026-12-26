# Kết quả M2 đợt 3: tối ưu lệnh tra cứu qua 6 vòng đo

## 0. Đang ở đâu

- **Đã xong cả vòng mốc, 6 vòng tối ưu và bộ kiểm. Không còn tiến trình nào chạy.**
- Bắt đầu 19:08:53 UTC 26/12/2026. Xong phần đo 20:12 UTC. Hạn chót 00:08 UTC 27/12/2026.
- Đã chi **19,56 USD** / trần 20. 247 yêu cầu `claude -p` trong 140 phiên. 0 lượt hỏng, 0 lượt chạm hạn mức.
- Việc kế tiếp nếu làm tiếp: xem mục 8 (thêm lượt cho nhiệm vụ `tally` trong phiên; đo bản vá "nhắc lại hàm tiện ích khớp từ đồng nghĩa").
- Lệnh chạy lại: `cd /home/user/bench2/m2v3 && python3 tools/go.py -j 4 --ledger <tên> --cap <USD> BẢN:ĐƠN_VỊ:lần ...`. BẢN = `P0`, `R0`…`R6`, `R6b`, `F` (xem `tools/variants.json`). ĐƠN_VỊ = mã nhiệm vụ hoặc mã phiên trong `tasks/tasks.json`.
- Bảng: `python3 tools/report.py --split dev|test --md [--units ...] [BẢN ...]`. Thử miễn phí ngoài phiên: `tools/replay.py`, `tools/sessreplay.py`, `tools/usescover.py`.
- Tổng chi = cộng `logs/spend-*.json`. File `spend-r0-fix.json` là khoản trừ (xem mục 8, lỗi sổ).

## 1. Kết luận

1. **Bản chốt (`plugin/`, = R6b) giữ nguyên chất lượng của bản cũ trên bộ dev và giảm khoảng một nửa token kết quả tra trong phiên nhiều yêu cầu.** Trên bộ kiểm có **một lượt kém hơn bản cũ** (mục 5). Bằng chứng mỏng: mỗi ô 4–21 lượt.
2. **Chất lượng, bộ kiểm, cùng ngày, cùng nhiệm vụ (20 yêu cầu mỗi bản):** dùng lại đúng hàm: bản cũ 14/14, bản chốt 13/14. Test ẩn: 3/3 và 3/3. Vi phạm kiến trúc: 0/3 và 0/3. `tsc` + test có sẵn: 20/20 và 20/20. Agent thuần: dùng lại 3/5, vi phạm kiến trúc 1/1.
3. **Lượt trượt của bản chốt:** nhiệm vụ cần hàm `tally`, là yêu cầu thứ hai trong phiên. Tên `tally` đã in ở yêu cầu thứ nhất nên lần tra này không in lại. Agent viết hàm mới. Bản cũ in lại cả danh sách mỗi lần và qua 3/3. Chênh 1 lượt, chưa tách được khỏi nhiễu. Nhưng cơ chế hợp lý: **đây có thể là cái giá của việc "chỉ in một lần".**
4. **Token:** kết quả tra mỗi yêu cầu trong phiên: 1.419 → 732 token (bộ kiểm, cùng nhiệm vụ). Mỗi lần gọi: 1.182 → 636. Danh sách tên in lặp: 2,5 lần mỗi phiên → 1 lần. Nạp cố định: +214 → +151 token (chưa đạt mục tiêu dưới 100).
5. **Tiền gần như không đổi:** 0,071 → 0,070 USD mỗi yêu cầu. Kết quả tra chỉ chiếm khoảng 1% trong 136–145 nghìn token đầu vào (gồm cache) của một yêu cầu. Tối ưu này làm ngữ cảnh gọn hơn; nó không làm hoá đơn nhỏ đi thấy được.
6. **Thời gian không đổi:** 21,9 và 22,4 giây mỗi yêu cầu (đo sạch, hai bản chạy song song). Lệnh tra: 320–480 ms mỗi lần ở mọi bản.
7. Hai điểm yếu đã biết của bản cũ:
   - Hàm tên khó đoán: ngoài phiên, hàm đúng vào 6 kết quả đầu ở 34/114 câu tra thật → 77/114 (bộ dev); 13/29 → 17/29 (bộ kiểm). Trong phiên không thấy khác biệt vì bản cũ vẫn cứu được nhờ in cả danh sách tên.
   - `--uses` sót chỗ đọc chuỗi cùng dạng: 30/31 → 31/31 chỗ test ẩn kiểm (dev); 13/16 → 14/16 (bộ kiểm). Trong phiên: test ẩn qua 100% ở cả hai bản.
8. **Đổi so với hướng đã chốt ở đợt trước:** bản chốt có **một hook im lặng** (không in gì, 0 token) để biết phiên nào đang chạy. Không có hook thì lệnh tra tự quay về cách cũ (in mỗi lần).

### Trả lời thẳng câu hỏi của người dùng

- "Mỗi lần gọi có nạp lại hết không?" Bản cũ: có, khi không hàm nào khớp đủ từ khoá thì in thêm danh sách tên mọi hàm (đo được 2,5 lần mỗi phiên 3 yêu cầu). Bản chốt: tên đã in trong phiên thì không in lại; lần sau chỉ in tên chưa in của các file khớp câu hỏi.
- "Agent đã thấy rồi có dùng lại cho câu sau không?" Có, phần lớn: agent gõ luôn `tally`, `partition` vào câu tra sau khi đã thấy tên ở lần trước. Nhưng 1/4 lượt `tally` thì không (mục 5).

## 2. Bảng mốc + 6 vòng (bộ dev)

Mỗi dòng là một bản. Mỗi bản chồng lên bản giữ trước đó. "Yêu cầu" = một lượt `claude -p` (một phiên có 3 yêu cầu nối bằng `--resume`).

### 2a. Chất lượng

| Bản | Thay đổi | Dùng lại đúng hàm | trong đó tên khó | Vi phạm kiến trúc mới | Test ẩn qua | `tsc` + test có sẵn | Gọi lệnh tra trước khi viết code | Gọi thừa (trò chuyện / sửa chữ) | Số yêu cầu viết code | Giữ? |
|---|---|---|---|---|---|---|---|---|---|---|
| P0 | agent thuần | 5/6 | 2/3 | 0/1 | 0/1 | 8/8 | không có lệnh | — | 8 | — |
| R0 | mốc = plugin-v3 đợt trước | 12/12 | 6/6 | 0/4 | 4/4 | 20/20 | 20/20 | 0/2 | 20 | mốc |
| R1 | từ đồng nghĩa; luật "khớp chắc" chặt hơn | 11/12 | 5/6 | 0/4 | 4/4 | 20/20 | 20/20 | — | 20 | giữ |
| R2 | `--uses` tìm chuỗi cùng dạng và file không phải code; 3 chỗ cho hàm tiện ích chung | 12/12 | 6/6 | 0/4 | 6/6 | 22/22 | 22/22 | — | 22 | giữ |
| R3 | danh sách tên chỉ in một lần mỗi phiên | 12/12 | 6/6 | 0/4 | 4/4 | 20/20 | 20/20 | 0/1 | 20 | giữ |
| R4 | danh sách tên in từng phần, chỉ in tên chưa in; ranh giới subagent xoá dấu "đã in" | 13/14 | 5/6 | 0/8 | 2/2 | 24/24 | 24/24 | — | 24 | giữ |
| R5 | luật đặt file chỉ in một lần mỗi phiên; "khớp chắc" chỉ tính theo tên hàm | 9/9 | 3/3 | 0/6 | 2/2 | 17/17 | 17/17 | 0/3 | 17 | giữ |
| R6 | 2 dòng ngắn hơn, ghi vào `AGENTS.md` có sẵn | 6/6 | 3/3 | 0/3 | 3/3 | 12/12 | 12/12 | **2/7** | 12 | **bỏ** câu chữ ngắn |
| R6b | ghi vào `AGENTS.md`, giữ câu chữ cũ (= bản chốt) | 1/1 | 1/1 | — | — | 1/1 | 1/1 | 0/3 | 1 | giữ |

Phiên phụ (không tính ở bảng trên): R3 sau `/compact`: dùng lại 6/6. R3 giao cho subagent: 5/6. R4 giao cho subagent: 6/6.

### 2b. Token và thời gian

| Bản | Số lần gọi mỗi yêu cầu | Token mỗi lần gọi | Token tra mỗi yêu cầu (mọi yêu cầu) | Token tra mỗi yêu cầu (chỉ các phiên 3 yêu cầu) | Danh sách tên in mấy lần mỗi phiên | Nạp cố định so với P0 | Token đầu vào mỗi yêu cầu (gồm cache) | Lần gọi API mỗi yêu cầu | USD mỗi yêu cầu | Giây mỗi yêu cầu | ms mỗi lần lệnh chạy |
|---|---|---|---|---|---|---|---|---|---|---|---|
| P0 | 0 | 0 | 0 | 0 | 0 | 0 | 150.743 | 4,5 | 0,076 | 22 | — |
| R0 | 1,60 | 992 | 1.588 | 1.527 | 2,5 | +214 | 140.011 | 4,2 | 0,088 | 23 | 346 |
| R1 | 1,65 | 954 | 1.574 | 1.505 | 2,5 | +214 | 136.405 | 4,2 | 0,086 | 24 | 392 |
| R2 | 1,68 | 921 | 1.550 | 1.645 | 2,5 | +214 | 147.804 | 4,5 | 0,092 | 24 | 377 |
| R3 | 1,35 | 945 | 1.276 | 993 | **1,0** | +214 | 142.033 | 4,3 | 0,088 | 24 | 363 |
| R4 | 1,58 | 651 | 1.031 | 955 | 1,0 (sau đó chỉ in tên mới) | +214 | 145.426 | 4,4 | 0,079 | 21 | 324 |
| R5 | 1,29 | 619 | 801 | 722 | 1,0 (như R4) | +214 | 137.036 | 4,1 | 0,072 | 21 | 372 |
| R6 | 1,58 | 688 | 1.089 | 776 | 1,0 (như R4) | **+126** | 127.293 | 4,2 | 0,083 | 23 | 378 |
| R6b | — | — | — | — | như R5 | **+155** | — | — | — | — | — |

Lưu ý khi đọc bảng 2b:
- Token kết quả tra = số ký tự lệnh tra in ra (sổ của chính lệnh, `.toolkit/state/calls.jsonl`) chia 4. Không phải số token thật của API.
- Các bản không chạy đúng cùng một bộ nhiệm vụ (R4 thêm phiên SC, R5 và R6 chạy ít nhiệm vụ đơn hơn). So sánh sạch nhất là bảng 2c.
- R6b chỉ đo 4 lượt trên dev (3 lượt sửa kiểu, 1 lượt dùng lại). Phần còn lại của nó đo trên bộ kiểm (mục 4).

### 2c. Cùng một chuỗi câu tra, phát lại ngoài phiên (miễn phí, so sánh sạch)

Phát lại đúng các lần tra mà 4 phiên dev của R0 đã gọi (5 lần tra mỗi phiên), trên từng bản.

| Bản | Token kết quả tra mỗi phiên | Hàm đúng nằm trong 6 kết quả đầu (114 câu tra thật) | Hàm đúng có ở đâu đó trong kết quả | `--uses` nêu được chỗ test ẩn kiểm |
|---|---|---|---|---|
| R0 | 4.579 | 34/114 | 110/114 | 30/31 |
| R1 | 4.559 | 76/114 | 112/114 | 30/31 |
| R2 | 4.627 | 77/114 | 112/114 | 31/31 |
| R3 | 3.106 | 77/114 | 112/114 | 31/31 |
| R4 | 2.783 | 77/114 | 112/114 | 31/31 |
| R5 = bản chốt | **2.549** | 77/114 | 113/114 | 31/31 |

Cột 3 và 4 đo khi không có dấu phiên (mỗi câu tra như lần đầu của phiên). Số liệu: `logs/offline-dev.txt`.

## 3. Từng vòng

### Vòng 0 (mốc)

- R0 = `plugin-v3` của đợt trước. Đầu ra giống từng byte. Chỉ thêm 2 trường vào sổ: `ms` và "có in danh sách tên không".
- Đo lại hôm nay vì có nhiệm vụ mới và phiên nhiều yêu cầu. Số cũ của đợt trước chỉ dùng cho 12 nhiệm vụ kiểm cũ (mục 4b).
- Thấy đúng điều người dùng lo: **danh sách tên in 2,5 lần mỗi phiên 3 yêu cầu**, mỗi lần khoảng 6.000 ký tự (1.500 token).
- Chất lượng dev đã ở trần: dùng lại 12/12, test ẩn 4/4, kiến trúc 0/4. Vậy bộ dev chỉ bắt được **tụt chất lượng**, không đo được tăng.
- Agent thuần hôm nay: dùng lại 5/6 (viết lại `partition`), trượt test ẩn 1/1 (`taskCode` trong phiên).

### Vòng 1: từ đồng nghĩa (R1). Giữ.

- Giả thuyết: hàm tên khó đoán vào được 6 kết quả đầu thì ít phải dựa vào danh sách tên.
- Thay đổi: 52 nhóm từ đồng nghĩa chung của tiếng Anh lập trình (truncate≈shorten≈clip, count≈tally, group≈bucket…). Luật "khớp chắc" (bỏ danh sách) đòi ít nhất một từ khớp bằng tên hàm.
- Ngoài phiên: 34/114 → 76/114 câu tra có hàm đúng trong 6 kết quả đầu.
- Trong phiên: dùng lại 11/12 (R0 12/12). Lượt trượt: `partition`, agent thấy tên mà vẫn dùng hai `filter`. Chênh 1 lượt, coi là nhiễu. Token không đổi (1.574 so với 1.588).
- Tự đánh giá: không có lợi ích đo được trong phiên. Giữ vì là nền cho vòng 4 (khi không in cả danh sách thì 6 kết quả đầu phải đúng).

### Vòng 2: `--uses` đầy hơn, chỗ cho hàm tiện ích (R2). Giữ.

- Giả thuyết: `--uses` sót các hàm không gọi hàm đang sửa nhưng đọc cùng dạng chuỗi. Từ khoá nghiệp vụ ("task", "status") đẩy hàm tiện ích nhỏ ra khỏi 6 kết quả đầu.
- Thay đổi:
  - `--uses` lấy chuỗi ví dụ trong JSDoc ("WEB-12"), tìm hàm khác có mô tả cùng dạng hoặc có biểu thức chính quy khớp trọn ví dụ. Thêm dòng "file không phải code có nhắc tên" (md, json, yml…).
  - Tối đa 3 trong 6 chỗ khớp nhất dành cho hàm tiện ích chung (chữ ký không dùng kiểu dữ liệu của dự án).
- Ngoài phiên: `--uses taskCode` nêu thêm `taskRefsIn` (30/31 → 31/31). Hàm đúng trong 6 kết quả đầu: 76 → 77/114.
- Trong phiên: dùng lại 12/12, test ẩn 6/6, kiến trúc 0/4. Token không đổi.
- Tự đánh giá: lợi ích chỉ thấy ngoài phiên. Không hại. Giữ.

### Vòng 3: danh sách tên in một lần mỗi phiên (R3). Giữ, kèm một sửa.

- Giả thuyết: agent đã thấy danh sách thì không cần thấy lại; in lại là phí.
- Thay đổi: hook `SessionStart` / `PreCompact` im lặng ghi mã phiên vào `.toolkit/state/`. Lần tra đầu in danh sách và đánh dấu. Lần sau in một dòng nhắc, chỉ cách in lại (`--all`). Phiên mới, `/clear`, compact: xoá dấu.
- Số: danh sách in 2,5 → 1,0 lần mỗi phiên. Token tra mỗi yêu cầu trong phiên 1.645 → 993. Dùng lại 12/12, test ẩn 4/4, kiến trúc 0/4.
- Sau `/compact` (2 phiên): lần tra kế tiếp in lại danh sách đúng 2/2. Dùng lại 6/6.
- **Subagent (2 phiên, 4 yêu cầu giao cho subagent):** subagent nhận dòng nhắc chứ chưa từng thấy danh sách. 3/4 lượt tự gọi `--all` (tốn thêm 1 lần gọi). 1/4 lượt không gọi và viết lại hàm. Dùng lại 5/6.
- Sửa (đưa vào R4): hook thêm `PreToolUse` cho công cụ Agent/Task và `SubagentStop`; mỗi ranh giới subagent xoá dấu "đã in". Đo lại ở R4: subagent được in danh sách 4/4, không lượt nào phải gọi `--all`, dùng lại 6/6.

### Vòng 4: danh sách in từng phần, chỉ in cái chưa in (R4). Giữ.

- Giả thuyết: lần in đầu không cần đủ 229 tên. Hàm khó đoán là hàm tiện ích chung; hàm nghiệp vụ thì tìm được bằng từ nghiệp vụ.
- Thay đổi: lần đầu in (a) mọi hàm tiện ích chung, (b) các file khớp từ khoá, (c) phần còn lại gộp thành "thư mục: số hàm". Lần sau chỉ in tên **chưa in** của các file khớp câu hỏi mới. `--all` vẫn in hết.
- Số: lần in đầu khoảng 6.000 → 4.300 ký tự. Token mỗi lần gọi 945 → 651. Token tra mỗi yêu cầu 1.276 → 1.031.
- Chất lượng: dùng lại 13/14. Lượt trượt (`partition`): agent hỏi đúng hai từ "task list", luật "khớp chắc" bỏ danh sách. **Bản R0 trả về đúng cùng nội dung cho câu này**, nên lỗi không do R4. Sửa luật ở R5.
- Tự đánh giá: đây là thay đổi rủi ro nhất (đợt trước, "bỏ danh sách khi có vẻ khớp" đã giấu đáp án). Lần này tên hàm tiện ích luôn được in nên chưa thấy giấu đáp án trên dev.

### Vòng 5: luật đặt file in một lần; "khớp chắc" theo tên (R5). Giữ.

- Giả thuyết: 5 dòng "code mới đặt ở đâu" (220 token) lặp ở mọi lần tra; in một lần là đủ. Luật "khớp chắc" phải dựa vào tên hàm, không dựa vào mô tả.
- Thay đổi: lần sau trong phiên chỉ in 1 dòng trỏ tới `--where`. "Khớp chắc" chỉ khi **tên** một hàm nói đủ mọi từ đã hỏi.
- Số: 6 yêu cầu kiến trúc đến sau một lần tra trước đó trong phiên: vi phạm 0/6 (R4 cũng 0/6). Token tra mỗi yêu cầu ở các phiên này 968 → 733. Không lượt nào gọi `--where` (R4: 2/6 lượt, mỗi lượt 660 token). `partition` 2/2.
- Tự đánh giá: 6 lượt là ít. Không thấy hại.

### Vòng 6: nạp cố định (R6 bỏ, R6b giữ)

- Giả thuyết: +214 token mỗi phiên phần lớn do tạo `CLAUDE.md` mới để nhập `AGENTS.md`. Ghi thẳng 2 dòng vào `AGENTS.md` có sẵn thì bỏ được lớp bọc. Câu chữ ngắn hơn thì bớt thêm.
- R6 (ghi vào `AGENTS.md` + câu chữ ngắn): nạp cố định **+126**. Gọi lệnh tra khi cần 12/12, chất lượng giữ. **Nhưng yêu cầu chỉ sửa kiểu nút bấm bị gọi thừa 2/3 lượt** (mỗi lượt thừa khoảng 1.050 token). R5: 0/2. Tiết kiệm 29 token mỗi phiên không bù được. **Bỏ câu chữ ngắn.**
- R6b (ghi vào `AGENTS.md`, giữ nguyên câu chữ): nạp cố định **+155**. Gọi thừa 0/3. Giữ làm bản chốt.
- **Chưa đạt mục tiêu dưới 100 token.** Riêng 2 dòng đã khoảng 110 token; muốn xuống nữa phải cắt chữ, mà cắt chữ thì gọi thừa.

## 4. Bộ kiểm: bản cũ, bản chốt, agent thuần

Bộ kiểm chỉ chạy ở vòng 0 (R0, P0) và sau khi đóng băng bản chốt (`logs/plugin-final.frozen.sha256`, 19:59 UTC). Không sửa plugin sau đó.

### 4a. Cùng ngày, cùng nhiệm vụ: 2 loại phiên 3 yêu cầu (TA, TB) × 3 lượt + nhiệm vụ tên khó X2 × 2 lượt

| Phép đo | P0 (agent thuần) | R0 (bản cũ) | F (bản chốt) |
|---|---|---|---|
| Số yêu cầu viết code | 7 | 20 | 20 |
| Dùng lại đúng hàm | 3/5 | **14/14** | **13/14** |
| trong đó tên khó (`kebab`, `bucketBy`) | 1/2 | 5/5 | 5/5 |
| Vi phạm kiến trúc mới | 1/1 | 0/3 | 0/3 |
| Test ẩn qua | 1/1 | 3/3 | 3/3 |
| `tsc` + test có sẵn | 7/7 | 20/20 | 20/20 |
| Gọi lệnh tra trước khi viết code | — | 19/20 | 20/20 |
| Số lần gọi mỗi yêu cầu | 0 | 1,20 | 1,15 |
| Token mỗi lần gọi | 0 | 1.182 | **636** |
| Token tra mỗi yêu cầu | 0 | 1.419 | **732** |
| Danh sách tên in mấy lần mỗi phiên | 0 | 2,5 | 1 (sau đó chỉ tên mới) |
| Nạp cố định so với P0 | 0 | +214 | **+151** |
| Token đầu vào mỗi yêu cầu (gồm cache) | 147.511 | 140.940 | 144.575 |
| Lần gọi API mỗi yêu cầu | 4,3 | 4,0 | 4,3 |
| USD mỗi yêu cầu | 0,075 | 0,071 | 0,070 |
| Giây mỗi yêu cầu | 22 | 21 | 23 |
| Giây mỗi yêu cầu, đo sạch (lượt thứ 3, hai bản chạy song song, máy không làm việc khác) | — | 21,9 | 22,4 |
| ms mỗi lần lệnh chạy (đo sạch) | — | 462 | 411 |

Phát lại ngoài phiên các lần tra của 4 phiên kiểm đầu của R0: 3.971 → 2.191 token mỗi phiên.

### 4b. 12 nhiệm vụ kiểm cũ, mỗi nhiệm vụ một phiên riêng

Số của V3 và P0 lấy từ đợt trước (22/12, cùng nhiệm vụ, cùng bộ chấm). Bản chốt đo hôm nay, mỗi nhiệm vụ 1 lượt. Khác ngày, nên chỉ so được ở mức thô.

| Phép đo | P0 (22/12) | V3 = bản cũ (22/12) | F = bản chốt (26/12) |
|---|---|---|---|
| Dùng lại đúng (RB, RE, RI, RJ) | 3/4 | 6/8 (RI 0/2) | 4/4 |
| Test ẩn qua (M5, M6, M8, M10) | 5/5 | 8/8 | 4/4 |
| Vi phạm kiến trúc mới (AJ, AK, AG, AE) | 4/6 | 0/6 | 0/4 |
| Token tra mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0 | 1.638 / 1.436 / 1.796 | 1.104 / 1.478 / 1.205 |
| USD mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0,090 / 0,081 / 0,110 | 0,089 / 0,099 / 0,103 | 0,085 / 0,098 / 0,106 |
| Giây mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 21 / 29 / 30 | 25 / 29 / 26 | 25 / 35 / 36 (*) |

(*) Đợt chạy này trùng lúc tôi chạy các phép phát lại ngoài phiên trên cùng máy. Số giây bị đội lên. Xem dòng "đo sạch" ở 4a.

Phiên một yêu cầu thì "in một lần" không giúp gì; phần giảm (dùng lại −33%, kiến trúc −33%) đến từ danh sách in từng phần. Nhiệm vụ sửa hàm dùng chung không giảm (`--uses` in nhiều hơn một chút).

### 4c. Tổng của bản chốt trên bộ kiểm (mọi lượt)

- 35 yêu cầu viết code: dùng lại **20/21**, test ẩn **7/7**, vi phạm kiến trúc **0/7**, `tsc` + test có sẵn **35/35**, gọi lệnh tra trước khi viết **35/35**.
- Gọi thừa: 0/2 (một phiên trò chuyện, một phiên sửa chữ).
- Sau `/compact` (1 phiên, nhiệm vụ kiểm): lần tra kế tiếp in lại danh sách (4.297 ký tự). Dùng lại 3/3. Chưa thử compact tự động thật (mỗi phiên khoảng 1,2–1,5 USD, không đủ tiền).
- Ngoài phiên, bộ kiểm: hàm đúng trong 6 kết quả đầu 13/29 → 17/29 (`bucketBy` 0/6 → 5/6; **`quarterLabel` 2/2 → 0/2**, bị hàm tiện ích chiếm chỗ; trong phiên vẫn dùng lại 5/5 nhờ danh sách). `--uses`: 13/16 → 14/16 (thêm `invoiceFileName` trong `scripts/`; vẫn sót 2 chỗ đi qua khoá `metricValue('cycle')`).

## 5. Lượt trượt của bản chốt (đọc tay)

- Phiên `F-TB-3`, yêu cầu 2: "Open tasks by priority" (đáp án `tally`).
- Yêu cầu 1 của phiên đã in `tally` trong danh sách hàm tiện ích.
- Yêu cầu 2: agent tra "count open tasks by priority report card". 6 kết quả đầu là `openTaskCount`, `wipCount`, `TaskCount`, `countNoun`, `wordCount`, `taskRefsIn`. `tally` khớp "count" bằng từ đồng nghĩa nhưng xếp sau các hàm có chữ "count" trong tên. Danh sách không in lại `tally` vì đã in.
- Agent viết `openTasksByPriority` mới trong `lib/tasks.ts`, không dùng `tally`.
- Cùng nhiệm vụ, cùng vị trí trong phiên: bản chốt 2/3, bản cũ 3/3. Hai lượt bản chốt qua: một lượt agent tự gõ "tally" vào câu tra (nhớ từ lần in trước), một lượt đọc lại từ ngữ cảnh.
- Đề xuất chưa đo: khi không in lại danh sách, vẫn in lại một dòng các hàm tiện ích khớp câu hỏi bằng từ đồng nghĩa mà chưa vào 6 kết quả đầu. Chi phí ước 20–40 token mỗi lần tra.

## 6. Bài test

- App: `app-large/` (chép từ đợt trước: 101 file, 229 hàm export). Không đổi.
- Nhiệm vụ: `tasks/tasks.json` = 31 nhiệm vụ đợt trước + nhiệm vụ mới:
  - Tên khó đoán, dev: H1 (`clip`), H2 (`spanLabel`), H3 (`partition`). Kiểm: X1 (`kebab`), X2 (`bucketBy`).
  - Phiên 3 yêu cầu nối bằng `--resume`, dev: SA (dùng lại → sửa hàm dùng chung → kiến trúc), SB (3 lần dùng lại), SC (dùng lại → 2 lần kiến trúc). Kiểm: TA, TB (cùng khuôn với SA, SB).
  - Phiên phụ: SD, TD (có `/compact` ở giữa), SE (giao yêu cầu 2 và 3 cho subagent).
  - Đối chứng: C1–C4 (sửa chữ, sửa kiểu, hỏi), K1–K3 (trò chuyện).
- Chấm: như đợt trước (`tools/run.py`): mẫu "đã dùng hàm X / có dấu hiệu viết lại", test ẩn `new` + `keep`, dependency-cruiser + luật vị trí, `tsc`, `vitest`. Mỗi yêu cầu trong phiên được chấm trên diff của riêng nó (commit trong thư mục chạy tạm sau mỗi yêu cầu).
- Bộ dev dùng để chỉnh. Bộ kiểm không dùng để chỉnh. Bảng từ đồng nghĩa viết trước khi chạy bản chốt trên bộ kiểm; nó có các từ `tally`, `kebab`, `bucket` (xem mục 8).

## 7. Chi phí

| Vòng | 0 (mốc dev + kiểm) | 1 | 2 | 3 | 4 | 5 | 6 (R6, R6b) | Bộ kiểm bản chốt + đo sạch | Tổng |
|---|---|---|---|---|---|---|---|---|---|
| USD | 4,01 | 1,71 | 2,02 | 3,04 | 2,57 | 1,22 | 1,69 | 3,30 | **19,56** |

Thời gian chạy: mỗi yêu cầu 15–45 giây; mỗi vòng 5–8 phút với 4 lượt song song. Toàn bộ phần đo: 63 phút.

## 8. Điều chưa chắc, và lỗi của chính tôi

- **Mỗi ô quyết định chỉ 4–21 lượt.** Bộ dev ở trần chất lượng từ mốc, nên nó chỉ bắt được tụt lớn. Lượt trượt `tally` của bản chốt (1/4 so với 0/3) chưa phân biệt được với nhiễu, nhưng tôi không coi nó là nhiễu khi khuyến nghị (xem ghi chú triển khai: có nút tắt).
- **Bản chốt (R6b) chỉ có 4 lượt dev trước khi đóng băng.** Mã lệnh tra của nó giống hệt R5; chỉ khác chỗ ghi 2 dòng. Bộ kiểm xác nhận agent vẫn gọi (35/35).
- **Tôi sửa luật chấm 3 lần, đều công bố:** (1) H3: luật đầu coi mọi `.filter(` là viết lại; 2 lượt dùng `partition` rồi lọc nhóm rỗng bị chấm oan. Sửa sau 5 lượt đầu, chấm lại. (2) X2: mẫu mặc định không nhận `[...bucketBy(`; cả 5 lượt R0 và F bị chấm "viết lại" oan. Phát hiện sau khi chạy bộ kiểm, sửa cho mọi bản như nhau, chấm lại từ diff đã lưu. (3) `R2-H2-2`: sửa tay thành "dùng lại" sau khi đọc diff. Tôi đọc tay mọi lượt bị chấm "viết lại" còn lại: đúng là viết lại.
- **Lỗi sổ chi:** với `--resume`, `total_cost_usd` là số luỹ kế của cả phiên. Sổ vòng 0 cộng trùng 2,87 USD. Đã sửa bộ chạy, sửa các file kết quả, và ghi khoản trừ vào `logs/spend-r0-fix.json`. Tổng 19,56 USD là số sau khi sửa.
- **Thời gian của đợt chạy bộ kiểm chính bị nhiễu** do tôi chạy phát lại ngoài phiên cùng lúc. Đã đo lại một cặp sạch (4a). Chỉ 6 yêu cầu mỗi bản.
- **Tôi biết bộ kiểm khi viết bảng từ đồng nghĩa.** Các nhóm có `tally`, `kebab`, `bucket` là từ chung (đề bài cũng nêu count≈tally), nhưng không thể coi phần "tên khó" của bộ kiểm là mù hoàn toàn.
- **Không dùng 8 nhiệm vụ của `m3test/tasks`.** Đã chép (`tasks/tasks-m3.json`) nhưng chưa chạy: chúng chấm bằng bộ kiểm tra M3 (hàm thừa, file thừa), không đo việc tra cứu, và tiền đã hết. Đây là chỗ tôi làm thiếu so với bản giao việc.
- **Chưa thử:** compact tự động thật với bản chốt (chỉ `/compact` tay, 3 phiên); hai phiên cùng lúc trong một thư mục (dấu phiên dùng `session.json` chung; hook có ghi `TOOLKIT_SESSION` qua `CLAUDE_ENV_FILE` nhưng tôi chưa kiểm biến này có tới lệnh Bash không); dự án lớn hơn 229 hàm; app nhỏ; model khác sonnet.
- **Một bước dò môi trường bị hệ thống quyền từ chối** (tôi định in các biến môi trường có chữ "claude/session" để tìm mã phiên; lệnh bị chặn vì có thể lộ khoá). Tôi không làm lại bằng cách khác; thay vào đó lấy mã phiên từ dữ liệu hook, là đường chính thức.
- Số của V3 và P0 ở bảng 4b là của ngày 22/12. Hôm nay bản cũ làm `tally` trong phiên 3/3, trong khi ngày 22/12 làm 0/2 ở phiên riêng. Khác biệt này có thể do vị trí trong phiên (đã thấy danh sách ở yêu cầu trước), không chắc do ngày.
- Không commit, không push. Chỉ ghi trong `/home/user/bench2/m2v3/` và thư mục nháp của phiên. Không lúc nào quá 4 lượt `claude -p` cùng lúc (bộ chạy có khoá).

## 9. Thư mục

- `plugin/`: bản chốt. `plugin-r0/` … `plugin-r6/`, `plugin-r6b/`: từng vòng.
- `tasks/`: nhiệm vụ, test ẩn, câu tra thật dùng để phát lại (`replay-queries-*.json`).
- `tools/`: `go.py` (bộ chạy, có phiên nhiều yêu cầu), `run.py` (chấm), `report.py`, `replay.py`, `sessreplay.py`, `usescover.py`, `variants.json`.
- `results/`: một file mỗi phiên. `logs/runs/<tên>/`: log thô và diff từng yêu cầu. `logs/*.out`: nhật ký từng đợt. `logs/spend-*.json`: sổ chi. `logs/offline-dev.txt`, `logs/table-*.md`: bảng tự sinh.
- `GHI-CHU-TRIEN-KHAI-M2-V3.md`: bản thật phải làm gì.

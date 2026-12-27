# Kết quả M2 đợt 4: "không hook" (A) so với "in một lần" (B)

## 0. Đang ở đâu

- **Đã xong. Không còn tiến trình nào chạy.**
- Bắt đầu 02:29:59 UTC 27/12/2026. Xong phần đo 02:57 UTC. Hạn chót 04:29:59 UTC.
- Đã chi **7,33 USD** / trần 8 (`logs/spend-b1.json` 5,449 + `logs/spend-b2.json` 1,886). Dừng ở đây để không chạm trần.
- 118 yêu cầu `claude -p` trong 42 phiên (mỗi cấu hình 59 yêu cầu, 21 phiên). 0 lượt hỏng, 0 lượt 429.
- Chạy lại: `cd /home/user/bench2/m2v4 && python3 tools/go.py -j 4 --ledger <tên> --cap <USD> A:VA:8 B:VA:8 ...`. Bảng: `python3 tools/v4report.py --rows`.

## 1. Kết luận

1. **Nên chọn A (không hook), nếu giữ đúng thứ tự ưu tiên "chất lượng trước, token sau". Độ chắc: thấp đến vừa.**
2. **Chất lượng ở ô quyết định gần như bằng nhau:** A 33/34, B 32/34 (hàm tên khó ở yêu cầu thứ hai/thứ ba). Chênh 1 lượt. Không tách được khỏi nhiễu.
3. Vì sao vẫn nghiêng về A:
   - B có **một lượt trượt đúng theo cơ chế đã ngờ** (`B-VC-4`, yêu cầu 3): `tally` không được in lại, agent không nhớ, viết hàm mới. Đợt 3 cũng có 1 lượt y hệt (`F-TB-3`). A không có kiểu trượt này vì lần nào cũng in tên.
   - Hai lượt trượt còn lại (1 ở A, 1 ở B) là kiểu khác: agent biết có `tally`, mở đọc định nghĩa, rồi vẫn tự viết. In lại hay không cũng không cứu được.
   - Cái B đổi lại được là **1.383 token kết quả tra mỗi phiên 3 yêu cầu** (3.398 → 2.015, −41%). Đó là 0,35% trong 390 nghìn token đầu vào của phiên. Tiền và thời gian không khác nhau đo được.
   - Tức là: rủi ro nhỏ nhưng có thật ở B, đổi lấy khoản tiết kiệm không thấy trên hoá đơn. A còn đơn giản hơn (không hook, không file trạng thái).
4. **Nếu coi 1 lượt trên 34 là chấp nhận được thì B vẫn ổn.** Số liệu này không chứng minh B kém hơn. Nó chỉ không cho B lợi ích nào đủ lớn để bù rủi ro.
5. Mọi phép đo chất lượng khác: bằng nhau (kiến trúc 0 vi phạm, test ẩn 2/2, `tsc` + test 57/57, gọi lệnh tra trước khi viết 57/57, gọi thừa 0/2).

## 1a. Bảng A so B (chất lượng → token → thời gian)

Mỗi cấu hình: 21 phiên, 59 yêu cầu (19 phiên 3 yêu cầu + 2 phiên sửa chữ/kiểu). Phân số = số lượt đạt / số lượt.

| | A (không hook) | B (in một lần) |
|---|---|---|
| Số phiên / số yêu cầu | 21 / 59 | 21 / 59 |
| **Chất lượng** | | |
| **Ô quyết định: hàm tên khó ở yêu cầu thứ 2/3, dùng lại đúng** | 33/34 | 32/34 |
| — yêu cầu thứ 2 | 16/17 | 16/17 |
| — yêu cầu thứ 3 | 17/17 | 16/17 |
| — `bucketBy` | 4/4 (vị trí 2) | 4/4 (vị trí 2) |
| — `clip` | 4/4 (vị trí 3) | 4/4 (vị trí 3) |
| — `kebab` | 7/7 (vị trí 3) | 7/7 (vị trí 3) |
| — `partition` | 6/6 (vị trí 2) | 6/6 (vị trí 2) |
| — `tally` | 12/13 (vị trí 2,3) | 11/13 (vị trí 2,3) |
| — tên hàm đúng có trong kết quả tra của chính yêu cầu đó | 34/34 | 31/34 |
| — dùng lại khi tên có trong kết quả | 33/34 | 30/31 |
| — dùng lại khi tên KHÔNG có trong kết quả | - | 2/3 |
| — agent tự gõ tên hàm đúng vào câu tra (nhớ từ lần in trước) | 23/34 | 25/34 |
| Dùng lại, yêu cầu thứ 1 (tên dễ) | 19/19 | 19/19 |
| Dùng lại, mọi yêu cầu | 52/53 | 51/53 |
| Vi phạm kiến trúc mới (yêu cầu kiến trúc) | 0/2 | 0/2 |
| Vi phạm kiến trúc mới (mọi yêu cầu viết code) | 0/57 | 0/57 |
| Test ẩn qua (yêu cầu sửa hàm dùng chung) | 2/2 | 2/2 |
| `tsc` + test có sẵn qua | 57/57 | 57/57 |
| Gọi lệnh tra trước khi viết code | 57/57 | 57/57 |
| Gọi thừa (phiên sửa chữ / sửa kiểu) | 0/2 | 0/2 |
| **Token** | | |
| Số lần gọi lệnh tra mỗi yêu cầu | 1.16 | 1.11 |
| Token kết quả tra mỗi lần gọi | 978 | 608 |
| Token kết quả tra mỗi lần gọi: yêu cầu 1 / 2 / 3 | 1069 / 1144 / 965 (chỉ lần tra theo từ) | 1013 / 526 / 340 (chỉ lần tra theo từ) |
| Token kết quả tra mỗi yêu cầu | 1133 | 672 |
| Token kết quả tra mỗi yêu cầu: yêu cầu 1 / 2 / 3 | 1329 / 1104 / 965 | 1125 / 550 / 340 |
| Token kết quả tra mỗi phiên 3 yêu cầu | 3398 | 2015 |
| Danh sách tên đầy đủ in mấy lần mỗi phiên | 3.05 | 1.00 |
| Khối 'chỉ tên chưa in' in mấy lần mỗi phiên | 0.00 | 1.42 |
| Luật đặt file in đủ mấy lần mỗi phiên | 3.05 | 1.00 |
| Nạp cố định: token của lần gọi API đầu tiên (theo nhiệm vụ mở đầu) | C3 21684, C4 21687, RB 21719, RE 21709, RJ 21710 | C3 21684, C4 21687, RB 21719, RE 21709, RJ 21710 |
| Token đầu vào mỗi yêu cầu (gồm cache) | 130106 | 131091 |
| Token đầu vào mỗi phiên 3 yêu cầu (gồm cache) | 390319 | 393272 |
| Token đầu ra mỗi yêu cầu | 182 | 131 |
| Lần gọi API mỗi yêu cầu | 3.79 | 4.00 |
| USD mỗi yêu cầu | 0.0643 | 0.0614 |
| USD mỗi yêu cầu: yêu cầu 1 / 2 / 3 | 0.0794 / 0.0648 / 0.0488 | 0.0775 / 0.0594 / 0.0472 |
| USD mỗi phiên 3 yêu cầu | 0.193 | 0.184 |
| **Thời gian** | | |
| Giây mỗi yêu cầu (trung bình) | 21.6 | 22.1 |
| Giây mỗi yêu cầu: yêu cầu 1 / 2 / 3 | 22.9 / 23.4 / 18.4 | 22.6 / 24.3 / 19.5 |
| Giây mỗi yêu cầu (trung vị) | 20.4 | 21.4 |
| Giây mỗi phiên 3 yêu cầu | 65 | 66 |
| ms mỗi lần lệnh tra chạy | 482 (n=66) | 476 (n=63) |

Đọc bảng:
- Token kết quả tra = số ký tự lệnh tra in ra (sổ của chính lệnh) chia 4. Không phải token thật của API.
- Nạp cố định **giống nhau từng token** ở A và B: hook của B không in gì.
- Token đầu vào cả phiên: B còn nhỉnh hơn A (393 nghìn so với 390 nghìn) vì B ngẫu nhiên có nhiều lần gọi API hơn (4,00 so với 3,79). Phần tiết kiệm 1.383 token của B chìm trong dao động này.
- USD mỗi phiên: A 0,193, B 0,184. Chênh 0,009 USD (5%). Tôi không tách được bao nhiêu trong đó là do lệnh tra và bao nhiêu là nhiễu.
- Thời gian: không khác (21,6 và 22,1 giây mỗi yêu cầu; lệnh tra 482 và 476 ms).
- Dòng "tên hàm đúng có trong kết quả tra" tính cả khi agent nối `grep` vào cùng lệnh và `grep` in ra tên đó.

## 1b. Riêng ô yêu-cầu-sau-trong-phiên

| Hàm (vị trí trong phiên) | A | B |
|---|---|---|
| `tally` (yêu cầu 2, phiên VA) | 6/7 | 6/7 |
| `tally` (yêu cầu 3, phiên VC) | 6/6 | 5/6 |
| `kebab` (yêu cầu 3, VA) | 7/7 | 7/7 |
| `partition` (yêu cầu 2, VC) | 6/6 | 6/6 |
| `bucketBy` (yêu cầu 2, VB) | 4/4 | 4/4 |
| `clip` (yêu cầu 3, VB) | 4/4 | 4/4 |
| **Tổng** | **33/34** | **32/34** |

Ba lượt trượt, đều là `tally`. Đã đọc tay diff và nhật ký cả ba:

| Lượt | Lệnh tra có in `tally` trong yêu cầu đó? | Chuyện gì xảy ra | Lỗi do không in lại? |
|---|---|---|---|
| `A-VA-6` yêu cầu 2 | Có (trong danh sách) | Agent mở đọc định nghĩa `tally` rồi vẫn viết `filter(...).length` cho từng mức ưu tiên | Không |
| `B-VA-2` yêu cầu 2 | Không; agent tự nhớ và tự `grep "function tally"` | Đọc định nghĩa rồi vẫn viết vòng lặp đếm | Không |
| `B-VC-4` yêu cầu 3 | **Không** | Câu tra "count open tasks by priority". 6 kết quả đầu không có `tally`. Agent không nhắc tới `tally`, viết hàm mới | **Có** |

- Ở B, có 3/34 lượt mà tên hàm đúng không xuất hiện trong kết quả của yêu cầu đó (đều là `tally`). 2 lượt agent tự nhớ ra từ ngữ cảnh và dùng lại. 1 lượt trượt.
- Ở các lượt còn lại của B, tên vẫn tới được agent: agent tự gõ tên vào câu tra (25/34), hoặc hàm vào 6 kết quả đầu nhờ từ đồng nghĩa.
- Trả lời câu hỏi 1 của bản giao việc: A **không** dùng lại đúng hàm nhiều hơn B một cách đo được. Chênh 1 lượt trên 34. Nhưng lượt đó đúng là kiểu lỗi mà chỉ B mới có.

## 1c. Điều chưa chắc

- **Cỡ mẫu.** 34 lượt mỗi cấu hình ở ô quyết định. 33/34 so với 32/34 không loại được chênh thật vài điểm phần trăm theo chiều nào. Kiểu lỗi "không in lại" ở B: 1/34 đợt này, cộng 1 lượt đợt trước.
- **Chỉ `tally` trượt.** 4 hàm còn lại 21/21 ở cả hai cấu hình. Rủi ro của B được thấy trên đúng một hàm. `tally` chiếm 13/34 lượt vì tôi dồn đợt 2 vào hai loại phiên có `tally`.
- **Đợt 2 được quyết sau khi xem đợt 1** (đợt 1: A 24/24, B 22/24; đợt 2: A 9/10, B 10/10). Đây là thêm lượt theo tiền còn lại, không phải kế hoạch định trước.
- **Tôi sửa luật chấm một lần, cho cả hai cấu hình như nhau:** mẫu mặc định không nhận `...tally(` (toán tử trải). 2 lượt của A bị chấm "viết lại" oan. `tools/v4report.py` chấm lại từ diff đã lưu. Đã kiểm mọi diff `tally`: 23 lượt có gọi `tally(`, 3 lượt không.
- **Không soạn nhiệm vụ mới.** Bộ đợt 3 đã có 5 hàm tên khó; tôi xếp chúng vào vị trí 2 và 3. `tally` là hàm tôi tự gắn nhãn "tên khó" cho đợt này.
- **Phiên chỉ dài 3 yêu cầu.** Ở A, mỗi lần tra ở yêu cầu sau tốn hơn B khoảng 600 token. Phiên dài thì khoản này cộng dồn (ước 30 yêu cầu: khoảng 18 nghìn token ngữ cảnh). Chưa đo. Rủi ro quên tên ở B cũng có thể lớn dần theo độ dài phiên. Chưa đo.
- **Kiến trúc và test ẩn chỉ 2 lượt mỗi cấu hình** (phiên TA). Đủ thấy không vỡ, không đủ để so.
- **Gọi thừa chỉ 2 phiên mỗi cấu hình.** 0/2 và 0/2.
- Chưa đo: compact, subagent, model khác sonnet, dự án lớn hơn 229 hàm.
- Chưa đo hướng thứ ba (B + nhắc lại hàm tiện ích khớp từ đồng nghĩa): bản giao việc cấm sửa mã lệnh tra.
- Thời gian đo khi 4 phiên chạy song song trên cùng máy. A và B xen kẽ nên chịu nhiễu như nhau.
- Ngoài `/home/user/bench2/m2v4/` tôi có ghi vào thư mục nháp của phiên (hai bản cài thử cho bước kiểm ngoài phiên ở mục 2). Không commit, không push.

## 2. Kiểm ngoài phiên trước khi tốn tiền (miễn phí)

Ba câu tra liên tiếp trong cùng một thư mục. B có giả lập hook `SessionStart`.

| Lần gọi | A: ký tự / có danh sách đầy đủ / có `tally` | B: ký tự / có danh sách đầy đủ / có `tally` |
|---|---|---|
| 1 "quarter label due date" | 4.482 / có / có | 4.482 / có / có |
| 2 "count open tasks by priority report card" | 4.491 / có / có | 1.894 / không (chỉ tên mới) / **không** |
| 3 "lowercase words joined dashes project name" | 4.149 / có / có | 1.301 / không (chỉ tên mới) / không |

Đúng như mô tả: A in lại danh sách ở lần hai, B thì không. Trong phiên thật cũng vậy: danh sách đầy đủ in 3,05 lần mỗi phiên ở A, 1,00 lần ở B. Hook của B chạy thật (`SessionStart` với nguồn `startup`, rồi `resume`).

## 3. Thiết kế đo

- Model (sonnet), cờ, app (`app-large`, 229 hàm export), bộ chấm: như đợt 3.
- Mã lệnh tra: chép giống từng byte `/home/user/bench2/m2v3/plugin/` (`logs/plugin.sha256`). Không sửa.
- A = `init --no-hook`. B = `init` mặc định. Hai dòng chỉ dẫn trong `AGENTS.md` giống nhau.
- Ô quyết định: hàm tên khó ở yêu cầu thứ hai và thứ ba của phiên 3 yêu cầu (`--resume`).
  - VA: `quarterLabel` → **`tally`** → **`kebab`** (= phiên TB đợt 3). 7 phiên mỗi cấu hình.
  - VB: `sinceLabel` → **`bucketBy`** → **`clip`**. 4 phiên mỗi cấu hình.
  - VC: `PersonChip` → **`partition`** → **`tally`**. 6 phiên mỗi cấu hình.
- Đáp án và luật chấm lấy từ đợt 3, chốt trước khi chạy. Một lần sửa luật chấm: xem 1c.
- Phụ: phiên TA (dùng lại → sửa hàm dùng chung có test ẩn → kiến trúc) × 2; phiên sửa kiểu C4 và sửa chữ C3, mỗi loại 1 phiên mỗi cấu hình.
- A và B xen kẽ trong cùng một bộ chạy, 4 lượt song song.

## 4. Chi phí và thư mục

| Đợt | Nội dung (mỗi cấu hình) | USD |
|---|---|---|
| 1 | VA, VB, VC × 4; TA × 2; C3, C4 × 1 | 5,449 |
| 2 | VA × 3; VC × 2 | 1,886 |
| **Tổng** | 118 yêu cầu, 42 phiên | **7,335** |

- `tasks/tasks.json`: nhiệm vụ đợt 3 + ba loại phiên VA, VB, VC. `tasks/hidden/`: test ẩn.
- `tools/`: `go.py` (bộ chạy), `run.py` (chấm), `v4report.py` (bảng A so B, chấm lại từ diff), `mkdoc.py` (bảng tiếng Việt), `variants.json` (A, B).
- `results/`: một file mỗi phiên. `logs/runs/<phiên>/`: nhật ký thô và diff từng yêu cầu. `logs/b1.out`, `logs/b2.out`: nhật ký đợt. `logs/table-final.md`: bảng và từng dòng. `logs/spend-*.json`: sổ chi.
- `plugin/`: bản chép của bản chốt đợt 3.

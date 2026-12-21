# Kết quả thử M2 + M2a

Bắt đầu 18:31 UTC 21/12/2026. Bị ngắt 18:53 UTC vì hết hạn mức token, chạy tiếp 21:07 UTC. Hạn mới 22:15 UTC. Trần 12 USD.
Mục 1–5 viết lúc 21:07 UTC từ số liệu vòng 1, vòng 2 và phần vòng 3 đã xong. Mục 6 là phần chạy sau đó (vòng 3b); **chỗ nào mục 6 nói khác thì mục 6 đúng hơn**. Dừng chạy lúc 21:10 UTC vì tổng chi đã tới 11,00 USD.

## 1. Tóm tắt

- **Đề xuất: P1b** = lệnh tra cứu sống `node .toolkit/find.cjs` + 2 dòng trong `CLAUDE.md` + skill `architecture` do script sinh. Không có hook nào.
- Vì sao: P1 đạt cả ba tiêu chí với đủ số lượt (dùng lại 28/28, test ẩn 20/20, 0 vi phạm kiến trúc), và agent tự gọi lệnh ở 48/48 lượt viết code mà không cần ép.
- Danh mục hàm không nằm trong file nào được nạp. Lệnh đọc lại `src/` mỗi lần gọi (0,3 giây), nên không có chuyện danh mục cũ.
- Sau vòng 3b: P1b dùng lại 12/12 (gồm 2 nhiệm vụ chưa từng dùng để chỉnh), test ẩn 2/2, 6/6 lượt đối chứng không gọi thừa, token lệnh tra giảm còn ~730 mỗi nhiệm vụ.
- **Điều phải nói thẳng:**
  - P0 (agent thuần) đã qua 10/10 nhiệm vụ sửa hàm dùng chung và có 0 vi phạm kiến trúc. Ở hai tiêu chí này module không tạo khác biệt trên app thử. Khác biệt duy nhất đo được là **dùng lại hàm: P0 3/14 (21%), P1 28/28**.
  - P3 (ép nạp 1 lần đầu phiên) cũng đạt cả ba, và **không tốn hơn P1 về token** trên app nhỏ này: 1 lần ~1.070 token mỗi phiên, so với ~850–1.280 token mỗi nhiệm vụ của P1.
  - P2 (thêm hook giữ cửa) không thêm gì: agent đã tự tra trước khi ghi nên hook gần như không có dịp chặn (2 lần chặn trong 16 lượt).
  - Skill `architecture` chưa được chứng minh là có ích: trước khi ngắt không lượt nào nạp nó, sau khi chạy lại thì 8/12 lượt nạp (mục 6.1), và không phương án nào vi phạm kiến trúc, kể cả P0.
  - Phiên chỉ trò chuyện: P1b thừa khoảng 190 token cố định, **chưa đạt ngưỡng ≤100**.
  - App thử nhỏ (khoảng 2.000 dòng, 60 hàm export). Kết quả chưa nói gì về dự án lớn.

## 2. Các phương án

| Mã | Là gì |
|---|---|
| P0 | Agent thuần. Không `CLAUDE.md`, không plugin. |
| P1 | `init` chép `find.cjs` vào `.toolkit/`, sinh skill `architecture`, thêm 2 dòng vào `CLAUDE.md` bảo agent chạy `find.cjs <từ>` trước khi viết hàm mới và `find.cjs --uses <tên>` trước khi đổi hàm export. Không hook. Bản chữ vòng 1–2 lưu ở `plugin-round2/`. |
| P1b | P1 sửa sau vòng 2 (bản ở `plugin/`): câu chữ thêm "bỏ qua với câu hỏi và thay đổi chỉ về chữ hoặc giao diện"; lệnh tra bỏ hằng số khỏi danh sách dự phòng và rút gọn mô tả. Lý do: P1 gọi lệnh tra cả khi không cần (xem 3.4). |
| P2 | P1 + hook `PreToolUse`: chặn 1 lần ở lần ghi `src/` đầu của yêu cầu nếu chưa tra; chặn 1 lần mỗi hàm khi sửa hàm export có nơi khác dùng, kèm danh sách nơi dùng. Bản ở `plugin-p2/`. |
| P3 | Hook `SessionStart` nạp 1 bản chụp danh mục (tên hàm + mô tả ngắn, 4.293 ký tự) lúc mở phiên, `/clear`, compact; không nạp khi resume. Vẫn có lệnh `--uses`. Bản ở `plugin-p3/`. |
| P0c | P0 có `CLAUDE.md` một dòng, chỉ để đo token cố định. |

## 3. Bảng so (vòng 1 + 2, model sonnet, mọi lượt đều chạy hết, không lượt nào bị ngắt)

### 3.1. Ba tiêu chí chọn

| Phép đo | P0 | P1 | P2 | P3 | Ngưỡng |
|---|---|---|---|---|---|
| Dùng lại đúng (R1–R7) | 3/14 = 21% | **28/28 = 100%** | 9/9 | 9/9 | ≥80% |
| Test ẩn qua (M1–M5) | 10/10 | **20/20** | 7/7 | 7/7 | ≥80% |
| Vi phạm kiến trúc mới (dependency-cruiser) | 0/28 lượt | 0/52 | 0/20 | 0/20 | 0 |
| `tsc` và test có sẵn qua | mọi lượt | mọi lượt | mọi lượt | mọi lượt | — |

Số lượt: ô quyết định của P1 đủ (7 nhiệm vụ dùng lại × 4 lượt, 5 nhiệm vụ sửa × 4 lượt). P0 mỗi nhiệm vụ 2 lượt. P2, P3 mỗi nhiệm vụ 1 lượt (R1–R5, M1–M3) hoặc 2 lượt (R6, R7, M4, M5): **chỉ đủ để so sơ bộ**.

Theo từng nhiệm vụ dùng lại (đáp án chốt trước):

| Nhiệm vụ | Hàm đúng | P0 | P1 |
|---|---|---|---|
| R1 ước lượng dạng "1h 30m" | `spanLabel` (tên khó đoán) | viết lại 2/2 | dùng lại 4/4 |
| R2 cắt tiêu đề kèm "…" | `clip` (tên khó đoán) | viết lại 2/2 | 4/4 |
| R3 "1 task / 4 tasks" | `countNoun` (tên khó đoán) | viết lại 2/2 | 4/4 |
| R4 lọc "đến hạn trong tuần" | `addDays` (nằm ở `stats.ts`) | dùng lại 1/2 | 4/4 |
| R5 giờ tạo dạng HH:MM | `pad2` (hàm nhỏ kiểu pad, không JSDoc) | viết lại 2/2 | 4/4 |
| R6 "3 tasks over estimate" | `countNoun` | viết lại 2/2 | 4/4 |
| R7 cột "giờ còn lại" | `remainingHours` | dùng lại 2/2 | 4/4 |

Nhiệm vụ sửa hàm dùng chung: M1 đổi đơn vị giờ→phút, M2 đổi giá trị trả về "—"→"No date" (có nơi so sánh với "—"), M3 đảo thứ tự mảng trả về, M4 và M5 là yêu cầu chỉ cho một trang nhưng dễ sửa nhầm vào hàm chung. Mỗi hàm có 3–5 nơi dùng, có nơi không có test. **P0 qua cả 10/10.** Agent thuần tự `grep` nơi dùng ở M1–M3 và sửa tại chỗ ở M4–M5. Tức là bộ nhiệm vụ này quá dễ với model hiện tại, hoặc model đã tự làm tốt việc này; tôi không tách được hai khả năng đó.

### 3.2. Nạp: bao nhiêu token, mấy lần, lúc nào

| | P0 | P1 | P2 | P3 |
|---|---|---|---|---|
| Nạp cố định mỗi phiên | 0 | ~190 token (2 dòng `CLAUDE.md` + dòng mô tả skill), đo ở P1b | như P1 | ~1.070 token bản chụp + dòng mô tả skill; lần gọi đầu lớn hơn P0 1.855 token |
| Lượt viết code có tự gọi lệnh tra | — | **48/48** (luôn trước lần ghi `src/` đầu) | 16/16 | 0/9 ở nhiệm vụ dùng lại; 7/7 ở nhiệm vụ sửa (gọi `--uses`) |
| Số lần gọi mỗi nhiệm vụ | — | 1,2–1,3 lệnh Bash; trong đó thường 2 lần tra | như P1 | 0 hoặc 1 |
| Token lệnh tra trả về, mỗi nhiệm vụ dùng lại | 0 | ~1.280 (mỗi lần tra 540–1.050) | ~1.090 | 0 |
| Token lệnh tra trả về, mỗi nhiệm vụ sửa | 0 | ~850 | ~880 | ~250 |
| Gọi thừa ở nhiệm vụ đối chứng (C1 đổi một chữ, C2 hỏi về code) | — | **4/4 lượt gọi, 540–1.000 token thừa** | 4/4 | 0 |
| Hook chạy / chặn | — | không có hook | chặn 2 lần trong 16 lượt viết code (819 và 2.652 ký tự) | `SessionStart` 1 lần mỗi phiên |
| Skill `architecture` được nạp | — | 0/52 | 0/20 | 0/20 |

Token lệnh tra tính bằng số ký tự chia 4 (ước lượng). Trong phần lớn lần tra, hàm đúng không nằm ở phần "khớp từ khoá" mà ở danh sách dự phòng "mọi hàm export khác": agent tra bằng từ mô tả tính năng ("due week filter"), không phải tên hàm. Tức là trên app nhỏ, lệnh tra thực chất in gần hết danh mục mỗi lần gọi.

### 3.3. Chi phí mỗi lượt (trung bình)

| | P0 | P1 | P2 | P3 |
|---|---|---|---|---|
| USD, nhiệm vụ dùng lại | 0,063 | 0,065 | 0,066 | 0,061 |
| USD, nhiệm vụ sửa | 0,058 | 0,061 | 0,060 | 0,062 |
| Lượt gọi API | 4,6 / 4,0 | 4,4 / 4,5 | 4,6 / 4,4 | 4,2 / 4,1 |
| Token vào (gồm cache), dùng lại | 107.839 | 106.499 | 109.873 | 102.437 |
| trong đó ghi cache / đọc cache | 10.414 / 97.416 | 11.431 / 95.059 | 11.210 / 98.654 | 10.613 / 91.816 |
| Token ra | 311 | 302 | 303 | 282 |

Chênh lệch chi phí giữa các phương án nhỏ hơn dao động giữa các lượt. Không phương án nào đắt hơn P0 rõ rệt.

### 3.4. Vòng 3: P1b (bị ngắt giữa chừng)

P1 gọi lệnh tra cả ở C1 (đổi một chữ trên trang) và C2 (hỏi trang dashboard có gì). P1b sửa câu chữ để bỏ việc đó. Các lượt chạy hết trước khi bị ngắt:

| Lượt | Kết quả |
|---|---|
| P1b C1 (đổi một chữ) 1 lượt | không gọi lệnh tra |
| P1b C2 (hỏi về code) 2 lượt | không gọi lệnh tra |
| P1b C3 (hỏi kiến thức chung, không cần tool) 2 lượt | không gọi; lần gọi API đầu 20.775 token |
| P0c C3 1 lượt | lần gọi API đầu 20.586 token → P1b thừa **189 token** |
| P1b R3 1 lượt | dùng lại, 1 lần tra, 469 token |

Hai lượt P1b R1, R2 đã dùng lại hàm đúng rồi mới bị ngắt (không tính). Các lượt P1b còn lại bị ngắt trước khi làm gì: **chưa đo**.

### 3.5. Tình huống

| Tình huống | Trạng thái |
|---|---|
| Skill đổi trên đĩa giữa phiên | 1 lượt, P1b. Gọi skill lần 2 trong cùng tiến trình sau khi sửa file: Claude Code trả "skill đã nạp ở trên, nội dung không đổi" và **không đọc lại bản mới**. Vậy skill không hợp cho thứ đổi giữa phiên. Bước resume của lượt này bị ngắt. |
| Prompt cache | Chưa có cặp so sánh hợp lệ (lượt đối chứng bị ngắt). Có sẵn: P3 chỉ làm lần gọi đầu ghi cache nhiều hơn (7.690 so với 5.835 token), phần đọc cache 15.037 token phía trước không đổi ở mọi phương án. |
| Subagent | 1 lượt P1b bị ngắt sau khi subagent đã tự gọi `find.cjs`, tự nạp skill `architecture` và dùng lại hàm đúng. Không tính là kết quả. Các lượt khác bị ngắt. |
| Sau compact, phiên sau | Bị ngắt, chưa đo. |

## 4. Nhật ký vòng

| Vòng | Giờ UTC | Lượt | USD | Giả thuyết → kết luận |
|---|---|---|---|---|
| 1 | 18:36–18:40 | 24 | 1,59 | Hai dòng `CLAUDE.md` + lệnh tra sống đủ để agent tự gọi → đúng: 16/16 lượt gọi, dùng lại 10/10. P0 dùng lại 1/5. M1–M3 quá dễ, P0 qua 3/3. |
| 2 | 18:41–18:50 | 96 | 5,65 | Thêm M4, M5 (bẫy sửa nhầm hàm chung), R6, R7, đối chứng C1, C2, và P2, P3 → P0 vẫn qua M4, M5. P2 không thêm gì. P3 đạt ngang P1. P1 gọi thừa ở C1, C2. |
| 3 | 18:52–18:53 | 16 + 11 tình huống, phần lớn bị ngắt | 0,96 | Sửa câu chữ để bỏ gọi thừa (P1b) → 5/5 lượt đối chứng không gọi thừa nữa. Phần còn lại chưa đo. |

Tổng đã chi tới lúc bị ngắt: **8,20 USD** (sổ ở `logs/spend.json`). Lượt bị ngắt được dời sang `results/invalid/`.

## 5. Điều chưa chắc

- P0 qua mọi nhiệm vụ sửa hàm dùng chung. Chưa có bằng chứng `--uses` giúp gì ở đây.
- P2, P3 ít lượt (mỗi nhiệm vụ 1–2).
- P1b mới có số ở nhiệm vụ đối chứng và 1 lượt dùng lại.
- App nhỏ: danh sách dự phòng của lệnh tra và bản chụp của P3 đều lớn dần theo số hàm. Chưa đo ở dự án vài trăm hàm.
- P0 không có `CLAUDE.md` nhưng lần gọi đầu lại lớn hơn P1 124 token. Tôi đoán Claude Code đọc `AGENTS.md` khi không có `CLAUDE.md`; chưa kiểm.
- Chấm "dùng lại" bằng regex trên diff (có gọi hàm đúng và không có dấu hiệu viết lại). Tôi đã đọc tay 5 diff, khớp; chưa đọc hết.
- Nhiệm vụ R8, R9 (để kiểm cuối sau khi sửa câu chữ) đã soạn nhưng chưa chạy.

## 6. Vòng 3b (21:07–21:10 UTC, 16 lượt + 10 tình huống, 2,79 USD)

Chạy lại các lượt bị ngắt. Mọi lượt đều chạy hết. Điều kiện có đổi so với trước khi ngắt: phần đầu ngữ cảnh do Claude Code tự nạp là 15.615 token (trước là 15.037), và giá mỗi lượt cao hơn khoảng 20–30%. Vì vậy đừng so thẳng USD của vòng 3b với vòng 1–2.

### 6.1. P1b trên các nhiệm vụ

| Phép đo | P1b | P0 cùng đợt |
|---|---|---|
| Dùng lại R1–R7 (mỗi nhiệm vụ 1 lượt, R3 2 lượt) | 8/8 | không chạy lại |
| Dùng lại R8, R9 (nhiệm vụ mới, chưa dùng để chỉnh câu chữ) | 4/4 | **2/2** |
| Test ẩn M2, M4 | 2/2 | không chạy lại |
| Tự gọi lệnh tra ở lượt viết code | 14/14 | — |
| Gọi thừa ở C1, C2, C3 | 0/6 | — |
| Token lệnh tra trả về mỗi nhiệm vụ dùng lại | ~730 (trước là ~1.280) | 0 |
| Số lần gọi mỗi nhiệm vụ | 1,4 | — |
| Skill `architecture` được nạp | 8/12 lượt dùng lại | — |
| Vi phạm kiến trúc | 0 | 0 |

- R8, R9 không phân biệt được: P0 cũng dùng lại đúng (hàm tên dễ đoán: `MONTH_NAMES`, `openTaskCount`). Chúng chỉ cho thấy câu chữ mới không làm P1b tệ đi.
- Skill `architecture` trước khi ngắt không được nạp lần nào (0/72 lượt P1, P2), sau khi chạy lại thì 8/12. Câu chữ skill không đổi. Tôi không biết vì sao; có thể do bản Claude Code hoặc model phía máy chủ đổi trong lúc nghỉ.
- Gộp P1 và P1b: **dùng lại 40/40, test ẩn 22/22, tự gọi 62/62 lượt viết code.**

### 6.2. Tình huống (mỗi ô 1–2 lượt: mới là dấu hiệu, chưa đủ để chứng thực)

| Tình huống | Lượt | Kết quả |
|---|---|---|
| Phiên sau | P1b 1 | Phiên 1 thêm hàm `firstName` vào `src/lib/text.ts`. Phiên 2 (mới hoàn toàn) tra, thấy hàm đó, dùng lại. |
| Sau compact | P1b 1 | Nhiệm vụ R3 → `/compact` → nhiệm vụ R1: agent vẫn tự gọi lệnh tra và dùng lại đúng. |
| Sau compact | P3 1 | Hook chạy 4 lần: mở phiên (nạp 4.293 ký tự), resume (0), compact (nạp lại 4.293), resume (0). Sau compact dùng lại đúng. |
| Subagent | P1b 2 | Cả 2 lượt: subagent tự gọi `find.cjs` (1–2 lần), tự nạp skill `architecture`, dùng lại đúng. |
| Subagent | P3 1 | Dùng lại đúng. Bản chụp không vào subagent; subagent tự chạy `find.cjs --uses`. |
| Subagent | P0 1 | **Cũng dùng lại đúng** (subagent đọc `src/lib` kỹ hơn phiên chính). Vậy tình huống này không phân biệt được các phương án. |
| Skill đổi trên đĩa giữa phiên | P1b 1 (+1 lượt bị ngắt cho cùng kết quả ở bước đầu) | Cùng tiến trình: gọi skill lần 2 chỉ nhận "đã nạp ở trên, nội dung không đổi", **không thấy bản mới**. Sau khi thoát và resume: gọi skill nhận bản mới. |
| Phiên chỉ trò chuyện | P1b C3 2, P0c 1 | P1b thừa 189 token ở lần gọi đầu. Không gọi tool nào. |

### 6.3. Prompt cache (phiên 2 câu hỏi, đo lần gọi API đầu của câu thứ hai)

| Cách | Ghi cache | Đọc cache | Ý nghĩa |
|---|---|---|---|
| A. Không đổi gì giữa hai câu | 202 | 24.482 | mốc |
| C. Giữa hai câu agent gọi `find.cjs` (kết quả nối vào cuối) | 105 | 25.896 | nối thêm không phá cache phía trước |
| B. Danh mục nằm trong `CLAUDE.md`, sửa 1 dòng giữa hai câu | **2.238** | 24.767 | sửa nội dung đã nạp làm ghi lại khoảng 2.000 token |

- Mỗi cách 1 lượt. B chạy trước khi ngắt, A và C chạy sau; phần đầu ngữ cảnh khác nhau 578 token nên con số chỉ so được về cỡ.
- Tôi tưởng sửa `CLAUDE.md` sẽ làm mất toàn bộ cache phía sau; thực tế chỉ ghi lại khoảng 2.000 token, cỡ bằng chính khối `CLAUDE.md`. Tức là nó có giá, nhưng nhỏ hơn tôi nghĩ. Nếu danh mục nằm trong `CLAUDE.md` và sinh lại sau mỗi lần sửa code thì trả giá này sau mỗi lần sửa.
- P3 so với P0: lần gọi đầu ghi cache nhiều hơn 1.855 token, đọc cache phía trước không đổi. Các lần gọi sau đọc lại phần đó từ cache.

### 6.4. Tổng chi

| Đợt | USD |
|---|---|
| Vòng 1 | 1,59 |
| Vòng 2 | 5,65 |
| Vòng 3 (bị ngắt) | 0,96 |
| Vòng 3b | 2,79 |
| **Tổng** | **11,00** (trần 12) |

`logs/spend.json` bị ghi đè về 0 lúc chạy tiếp (hai bộ chạy cùng ghi một file). Tôi đã dựng lại: 8,2013 trước khi ngắt + 2,7945 cộng từ các file kết quả sau đó. Bộ chạy cũng không tự nhận ra lượt bị chặn vì hết hạn mức; tôi lọc tay 18 lượt như vậy sang `results/invalid/`.

### 6.5. Chưa đo

- P2, P3 trên bản câu chữ P1b; P2, P3 với ≥4 lượt mỗi nhiệm vụ.
- M1, M3, M5 với P1b.
- Dự án lớn (vài trăm hàm export): lúc đó danh sách dự phòng của lệnh tra và bản chụp P3 đều to lên.
- Danh mục cũ giữa phiên với P3 (subagent thêm hàm sau khi bản chụp đã nạp): chưa viết phần "nối 1 dòng", chưa đo.
- Nhiệm vụ vi phạm kiến trúc: không nhiệm vụ nào khiến agent, kể cả P0, đặt file sai chỗ hay import ngược.
- Giả thuyết `AGENTS.md` ở mục 5.

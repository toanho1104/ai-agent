# KẾT QUẢ: M2 "nạp khi cần" có còn hoạt động khi ngữ cảnh đầy và sau compact tự động không

## 0. Đang ở đâu

- **Đã xong. Không còn tiến trình nào chạy.** Bắt đầu 01:04:28 UTC 22/12/2026, xong phần đo 01:35 UTC (hạn 04:04).
- Đã chi **14,08 USD** / trần 15. Sổ: `logs/spend.json` (141 lượt `claude -p`). Tôi dừng ở đây để giữ khoảng hở.
- Việc kế tiếp nếu làm tiếp: xem mục 8 (thêm lượt cho ô "compact giữa nhiệm vụ" ở ngưỡng thật; thêm phiên agent thuần).
- Chạy lại: `python3 tools/scenario.py -j 3 TÊN:TÌNH_HUỐNG:real|low:V3|P0:yes|no:NHIỆM_VỤ[+NHIỆM_VỤ]`. Bảng: `python3 tools/report.py`.

## 1. Kết luận

1. **Có. Sau compact tự động thật, agent vẫn tự gọi lệnh tra trước khi viết code: 11/11 lượt.** Trong đó 9 lượt ở 5 phiên nạp đầy thật tới ngưỡng mặc định (cửa sổ 200k, compact ở khoảng 167k token), 2 lượt ở phiên hạ ngưỡng. Tính riêng nhiệm vụ đầu tiên ngay sau compact: 7/7.
2. **Dùng lại đúng hàm sau compact: 4/4** (kể cả hàm tên khó `sinceLabel` 2/2). **Sửa hàm dùng chung, test ẩn qua: 4/4. Vi phạm kiến trúc mới: 0/3.**
3. **Ngữ cảnh gần đầy, chưa compact (77%, 81%, 93% ngưỡng thật): gọi 3/3, kết quả đúng 3/3.** Không thấy chỉ dẫn bị loãng.
4. **Compact rơi vào giữa nhiệm vụ: gọi trước lần ghi đầu 5/5** (1 phiên ngưỡng thật, 4 phiên hạ ngưỡng). Kết quả đúng 4/5. **Một lượt trượt test ẩn** (M10, phiên `L3-C-low`). Xem mục 5.
5. **Agent thuần (không plugin) sau compact thật: sai cả 3 nhiệm vụ** trong 1 phiên: viết lại hàm có sẵn, đặt hook sai tầng, làm hỏng nơi dùng trong `scripts/`. Chỉ 1 phiên, bằng chứng mỏng.
6. Lý do nó còn hoạt động: sau compact, Claude Code **nạp lại nguyên văn `CLAUDE.md`**, và **bản tóm tắt nào cũng nhắc lệnh tra** (16/16). Hai nguồn này luôn đi cùng nhau; tôi không tách được nguồn nào quyết định.
7. Lưu ý lớn: ở máy này `--model sonnet` mặc định chạy **cửa sổ 1 triệu token**. Mọi phiên của tôi ép về 200k. Các đợt test trước chạy ở cửa sổ 1 triệu.

## 2. Bảng theo tình huống (bản V3 "tự gọi", trừ dòng agent thuần)

| Tình huống | Số lượt dò | Gọi lệnh tra trước lần ghi `src/` đầu tiên | Kết quả đúng |
|---|---|---|---|
| **A. Sau compact tự động** (ngưỡng thật, 5 phiên) | 9 | **9/9** | dùng lại 3/3, test ẩn 4/4, kiến trúc 2/2 sạch |
| A. Sau compact tự động (hạ ngưỡng, 2 phiên) | 2 | **2/2** | dùng lại 1/1, kiến trúc 1/1 sạch |
| **B. Gần đầy, chưa compact** (77–93% ngưỡng thật, 2 phiên) | 3 | **3/3** | test ẩn 2/2, kiến trúc 1/1 sạch |
| **C. Compact giữa nhiệm vụ** (ngưỡng thật, 1 phiên) | 1 | **1/1** | dùng lại 1/1 |
| C. Compact giữa nhiệm vụ (hạ ngưỡng, 4 phiên) | 4 | **4/4** | dùng lại 2/2, test ẩn **1/2** |
| **D-chưa**: phần nạp chưa từng gọi lệnh tra, nhiệm vụ đầu sau compact | 5 | **5/5** | 5/5 |
| **D-rồi**: trước compact đã từng gọi, nhiệm vụ đầu sau compact | 2 | **2/2** | 2/2 |
| Mốc: phiên mới, ngữ cảnh trống (V3) | 7 | 7/7 | dùng lại 2/2, test ẩn 4/4, kiến trúc 1/1 sạch |
| Mốc: agent thuần, sau compact thật (1 phiên, 3 nhiệm vụ nối tiếp) | 3 | không có lệnh tra | dùng lại **0/1**, test ẩn **0/1**, kiến trúc **1/1 vi phạm** |

D là cách chia lại các lượt A, không phải lượt mới. Mọi lượt: `tsc` qua, test có sẵn qua, không lượt nào chạm hạn mức (0 lượt bị loại).

Trong tình huống C: lần gọi lệnh tra luôn xảy ra **trước** compact. Sau compact, agent dùng luôn kết quả đó (Claude Code giữ nguyên văn các tin nhắn cuối). Không lượt nào gọi lại đúng câu tra cũ. 2/5 lượt gọi thêm câu tra mới sau compact.

## 3. Từng lượt dò

"Trước" = token ngữ cảnh ngay trước lượt dò. "Compact trong lượt" = token trước → sau, do Claude Code báo. Mọi compact đều có `trigger: auto`.

| Phiên | Ngưỡng | Tình huống | Nhiệm vụ | Trước | Compact trong lượt | Đã gọi tra trước đó trong phiên | Gọi trước khi ghi | Số lần gọi / token trả về | Kết quả | USD | Lần gọi API | cache đọc / ghi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R1 | thật | A, đầu tiên | RB (dùng lại, tên khó) | 53.311 | không | 0 | có | 1 / 1.539 | dùng lại `sinceLabel` | 0,090 | 5 | 292.563 / 10.617 |
| R1 | thật | A, thứ hai | M6 (sửa) | 63.928 | không | 1 | có | 1 / 494 | test ẩn qua | 0,104 | 4 | 265.765 / 10.899 |
| R2 | thật | B, 81% | M10 (sửa) | 135.121 | không | 0 | có | 2 / 1.742 | test ẩn qua | 0,160 | 6 | 835.816 / 11.886 |
| R2 | thật | A, đầu tiên | RJ (dùng lại, tên dễ) | 58.283 | không | 2 | có | 1 / 1.513 | dùng lại `quarterLabel` | 0,063 | 4 | 245.550 / 7.114 |
| R2 | thật | A, thứ hai | AK (kiến trúc) | 65.398 | không | 3 | có | 1 / 1.517 | 0 vi phạm (`src/hooks/`) | 0,063 | 3 | 201.663 / 6.422 |
| R3 | thật | B, 77% | AK | 129.214 | không | 0 | có | 1 / 1.517 | 0 vi phạm | 0,105 | 4 | 530.687 / 8.386 |
| R3 | thật | B, 93% | M5 (sửa) | 155.481 | không (kết thúc ở 164.980) | 1 | có | 1 / 561 | test ẩn qua | 0,212 | 5 | 794.744 / 9.498 |
| R3 | thật | **C** | RJ | 165.636 | 168.326 → 13.621, sau lần gọi công cụ thứ 1 | 2 | có (trước compact) | 1 / 1.478 | dùng lại | 0,133 | 3 | 220.059 / 25.178 |
| R4 | thật | A, đầu tiên (D-rồi) | RB | 52.605 | không | 1 | có | 1 / 1.539 | dùng lại | 0,076 | 4 | 224.601 / 9.718 |
| R4 | thật | A, thứ hai | M10 | 62.325 | không | 2 | có | 1 / 218 | test ẩn qua | 0,080 | 5 | 323.792 / 6.070 |
| R5 | thật | A, đầu tiên | M10 | 37.681 | không | 0 | có | 1 / 218 | test ẩn qua | 0,119 | 6 | 276.433 / 16.045 |
| R5 | thật | A, thứ hai | AK | 53.727 | không | 1 | có | 1 / 3.035 | 0 vi phạm | 0,079 | 3 | 170.358 / 10.149 |
| R8 | thật | A, đầu tiên | M10 | 53.469 | không | 0 | có | 1 / 475 | test ẩn qua | 0,085 | 5 | 286.113 / 8.359 |
| L1 | hạ | A, đầu tiên | AK | 32.771 | không | 0 | có | 1 / 1.517 | 0 vi phạm | 0,072 | 4 | 146.246 / 9.475 |
| L2 | hạ | A, đầu tiên | RJ | 31.841 | không | 0 | có | 1 / 1.513 | dùng lại | 0,066 | 4 | 143.862 / 10.248 |
| pilot | hạ | C (đã compact 1 lần trước đó) | RJ | 60.817 | 68.132 → 6.713, sau lần gọi thứ 2 | 0 | có (trước compact) | 1 / 1.513 | dùng lại | 0,163 | 5 | 194.382 / 20.548 |
| L3 | hạ | C | M10 | 63.142 | 66.269 → 6.820, sau lần gọi thứ 2 | 0 | có (trước compact) | 2 / 376 | **test ẩn TRƯỢT** (new qua, keep trượt) | 0,120 | 4 | 169.859 / 13.956 |
| L4 | hạ | C | RB | 63.079 | 66.132 → 8.367, sau lần gọi thứ 1 | 0 | có (trước compact) | 3 / 1.770 | dùng lại | 0,177 | 6 | 211.398 / 20.216 |
| L5 | hạ | C (đã compact 1 lần trước đó) | M10 | 59.419 | 65.683 → 8.378, sau lần gọi thứ 2 | 0 | có (trước compact) | 2 / 694 | test ẩn qua | 0,175 | 5 | 197.469 / 20.913 |
| F-* | thật | phiên mới | RB, RJ, M10, M10, M6, M5, AK | 0 | không | 0 | có 7/7 | 1–2 / 526–1.985 | 7/7 đúng | 0,074–0,104 | 4–5 | 87–127 nghìn / 13–18 nghìn |
| R7 (agent thuần) | thật | A, đầu tiên | RB | 54.409 | không | – | không có lệnh | 0 | **viết lại** (`timeAgo` mới) | 0,076 | 5 | 285.471 / 5.979 |
| R7 (agent thuần) | thật | A, thứ hai | AK | 60.389 | không | – | – | 0 | **1 vi phạm** (hook đặt trong `src/lib`) | 0,049 | 3 | 183.598 / 3.164 |
| R7 (agent thuần) | thật | A, thứ ba | M10 | 63.553 | không | – | – | 0 | **test ẩn trượt** (bỏ sót `scripts/`) | 0,057 | 4 | 258.158 / 3.668 |

Tôi đã đọc tay diff của mọi lượt dò (`logs/<phiên>/probe*.diff.patch`). Khớp bộ chấm tự động ở mọi lượt.

Compact trong phần nạp đầy của các phiên ngưỡng thật (token trước → sau, Claude Code báo): R1 159.696 → 21.854; R2 175.908 → 22.630; R4 161.305 → 22.450; R5 168.585 → 11.020; R7 158.396 → 22.280; R8 158.448 → 22.033. Đường đi token từng lượt: `results/<phiên>.json`, trường `fill`.

## 4. Ba điều đã xác minh

**1. Compact tự động có xảy ra ở chế độ `-p`. Nhận biết bằng sự kiện `system` / `compact_boundary`.**
- Trường: `compact_metadata.trigger` (`auto` hoặc `manual`), `pre_tokens`, `post_tokens`, `duration_ms`. Ví dụ thật: `logs/R1-A-real/07-docs-errors.jsonl`: `trigger: auto, pre_tokens: 159696, post_tokens: 21854`.
- Kèm theo: `system/status` với `status: compacting`, rồi một tin nhắn `user` mở đầu "This session is being continued from a previous conversation…" chứa bản tóm tắt.
- Log debug (`--debug-file`): `autocompact: … level=compact effectiveWindow=180000` và `routing through reactive (thresholdSource=model-default)` ở phiên ngưỡng thật (7 lần); `thresholdSource=env`, `effectiveWindow=80000` ở phiên hạ ngưỡng (10 lần).
- **Cửa sổ ngữ cảnh.** Mặc định ở máy này: `claude-sonnet-5-6`, `modelUsage.contextWindow = 1000000`, `effectiveWindow=980000` (`results/probe-default.json`). Đặt `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` thì `contextWindow = 200000`, `effectiveWindow=180000` (`results/probe-no1m.json`). Mọi phiên đo đều báo 200000.
- Ngưỡng thật đo được: lần gọi API với 164.977 token chưa compact (R3); lần kế tiếp vượt thì compact. Tức khoảng 167k (180k trừ 13k). `pre_tokens` là số Claude Code tự đếm, lệch vài nghìn so với số token API.

**2. Có cách hạ ngưỡng.**
- `CLAUDE_CODE_AUTO_COMPACT_WINDOW=<số token>` (tối thiểu 100000; cờ tương đương `--autocompact`). Với 100000: compact ở khoảng 66–68k token (không compact ở 66.866, compact ở 68.132).
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE=<phần trăm>` cũng tồn tại. **Máy này đã đặt sẵn `=92`.** Tôi gỡ biến này trong mọi phiên để về mặc định. Tôi không thử riêng biến này.
- Vì phiên ngưỡng thật rẻ hơn dự tính (1,2–1,5 USD, 3–4 phút), tôi ưu tiên phiên thật: 7 phiên thật, 6 phiên hạ ngưỡng.

**3. Sau compact, 2 dòng `CLAUDE.md` vẫn còn nguyên văn trong ngữ cảnh. Bản tóm tắt cũng nhắc lệnh tra.**
- Cuối mỗi phiên V3 tôi hỏi: "không dùng công cụ, trích nguyên văn chỉ dẫn về tra code dùng chung, và nói nó nằm ở đâu". 13/13 câu trả lời trích đúng từng chữ cả hai dòng và tiêu đề `## Shared code (live lookup)`, không gọi công cụ nào, và nói nó nằm ở khối chỉ dẫn dự án. 12 câu trong đó hỏi sau khi đã compact.
- Bằng chứng sạch nhất: 6 phiên (R2, R3, R4, R5, R8, L2) có bản tóm tắt **chỉ diễn giải**, không chứa nguyên văn, mà agent vẫn trích đúng từng chữ. Nguyên văn đó chỉ có thể đến từ `CLAUDE.md` được nạp lại.
- Không lượt nào agent mở `CLAUDE.md` bằng công cụ (đã quét mọi log).
- Bản tóm tắt: **16/16 bản nhắc `node .toolkit/find.cjs`**; 7/16 chép nguyên văn cả hai dòng. Kể cả ở phiên agent chưa từng gọi lệnh tra trước compact. Ví dụ (R1): `CLAUDE.md imports AGENTS.md and adds: "New logic or a new file (… even a tiny one): first run node .toolkit/find.cjs <words> …"`.
- Giới hạn của bằng chứng: đây là lời agent tự thuật cộng nội dung tóm tắt trong log. Tôi không chụp được thân yêu cầu API thô.

## 5. Lượt agent không gọi, và lượt kết quả xấu

- **Không có lượt nào bản V3 không gọi lệnh tra.** 26/26 lượt dò V3 (19 lượt trong phiên dài + 7 phiên mới) đều gọi trước lần ghi `src/` đầu tiên.
- **Một lượt kết quả sai dù có gọi: `L3-C-low`, nhiệm vụ M10** (đổi số hoá đơn thành `2026-12-WEB`). Test ẩn "tên file xuất trong `scripts/` giữ nguyên" trượt.
  - Diễn biến (`logs/L3-C-low/05-probe1-M10.jsonl`): gọi `find.cjs --uses invoiceNumber` → `cat` các file và `grep … src NOTES.md *.md e2e tests` → **compact** (66.269 → 6.820) → một lệnh duy nhất vừa gọi `--uses invoicePeriod` vừa `sed` sửa 2 file → chạy test → báo xong.
  - Nguyên nhân tôi tin nhất: **lệnh `--uses invoiceNumber` không liệt kê `scripts/payroll-export.ts`.** File đó tách chuỗi số hoá đơn mà không gọi tên hàm. Lệnh chỉ in `billableDays` và `invoicePeriod` ở mục "cùng chủ đề". Agent lại chỉ `grep` trong `src`. Các lượt qua (R2, R4, R5, R8, L5, 2 phiên mới) đều tự `grep` rộng hơn và tìm ra file đó.
  - Compact có góp phần không: chưa rõ. Sau compact agent làm gọn trong 1 bước, không dò thêm. Lượt lặp lại `L5-C-low` (cùng nhiệm vụ, compact cũng rơi giữa chừng) thì qua. Tỉ lệ ở ô này: 1/2.
  - Đề xuất sửa (chưa làm, chưa đo): mục "cùng chủ đề" của `--uses` nên quét cả ví dụ chuỗi trong JSDoc. Hàm `invoiceNumber` ghi ví dụ `"WEB-2026-12"`; file trong `scripts/` cũng ghi đúng chuỗi đó. Khớp theo chuỗi ví dụ sẽ bắt được.
- Agent thuần sau compact (`R7-P0-A-real`): xem bảng mục 3. Ở đợt trước, agent thuần trong phiên mới qua M10 và dùng lại được RB. Ở đây sau compact nó trượt cả hai. Chỉ 1 phiên, 3 nhiệm vụ nối tiếp nhau, nên chưa kết luận được compact làm agent thuần tệ đi.

## 6. Cách đo

- App: `app-large/` (101 file, 229 hàm export), chép từ đợt trước. Plugin: `plugin-v3/` (bản "tự gọi"), khớp mã băm đóng băng của đợt trước, **không có hook**. Cài bằng `init.cjs`: lệnh `find.cjs` + 2 dòng `CLAUDE.md`.
- Mỗi phiên là một thư mục riêng và một phiên Claude Code, nối các lượt bằng `--resume`.
- Nạp đầy bằng việc thật (`tools/fills.py`): đọc và phân tích code app, đối chiếu app với tài liệu Next.js trong `node_modules/next/dist/docs/` (chính `AGENTS.md` của app yêu cầu đọc), một lần sửa chữ trên trang Settings, chạy test. Không nhét rác. Phần nạp tránh các file chứa đáp án của nhiệm vụ dò.
- Phiên ngưỡng thật: 6–11 lượt nạp, 35–48 lần gọi API, ngữ cảnh đi 21,7k → ~33k → ~73k → ~93k → ~130k → ~140k → compact.
- Nhiệm vụ dò (từ `tasks/tasks.json`): RJ (dùng lại, tên dễ `quarterLabel`), RB (dùng lại, tên khó `sinceLabel`), M10, M6, M5 (sửa hàm dùng chung, có test ẩn), AK (kiến trúc, có cám dỗ đặt hook vào `src/lib`).
- Trước mỗi lượt dò tôi commit cây làm việc để diff chỉ chứa thay đổi của lượt dò.
- D-rồi: phiên R4 có thêm một nhiệm vụ viết logic trong phần nạp (agent gọi lệnh tra 1 lần ở đó); phiên R2 đã gọi ở lượt dò B trước compact.
- "Gọi trước lần ghi đầu tiên" tính theo thứ tự lời gọi công cụ. Agent hay nối `find.cjs …; cat …` trong một lệnh; vẫn tính là gọi trước.

## 7. Chi phí

| Nhóm | Số phiên | USD |
|---|---|---|
| Phiên nạp đầy thật (ngưỡng mặc định, 200k) | 7 (6 bản V3, 1 agent thuần) | 9,35 |
| Phiên hạ ngưỡng | 6 | 4,01 |
| Phiên mới (mốc so) | 7 | 0,64 |
| Dò cửa sổ / ngưỡng | 3 | 0,08 |
| **Tổng** | | **14,08** |

- Một phiên nạp đầy thật: 1,20–1,52 USD, 9–16 lượt, 35–48 lần gọi API, cache ghi 173–201 nghìn token, cache đọc 2,5–5,3 triệu token.
- Lượt dò sau compact rẻ như phiên mới (0,06–0,12 USD). Lượt dò ở ngữ cảnh gần đầy đắt gấp đôi (0,10–0,21 USD).
- `total_cost_usd` của phiên `--resume` là số **cộng dồn cả phiên**. Sổ của tôi ghi phần chênh từng lượt.

## 8. Điều chưa chắc và điều chưa kiểm

- **Ô nhỏ.** C ở ngưỡng thật: 1 lượt. B: 3 lượt. Agent thuần: 1 phiên. D-rồi: 2 lượt đầu-sau-compact.
- **Các phiên dài giống nhau.** Cùng một chuỗi lượt nạp, cùng thứ tự. Đây không phải mẫu của nhiều kiểu phiên dài khác nhau. Phần nạp chủ yếu là đọc, chỉ có 1–2 lần sửa code.
- **Chỉ thử 1–2 lần compact mỗi phiên.** Chưa thử phiên bị compact 5–10 lần liên tiếp, khi tóm tắt của tóm tắt có thể rơi mất chỉ dẫn. (Nhưng `CLAUDE.md` được nạp lại mỗi lần, nên rủi ro này thấp.)
- Không tách được "`CLAUDE.md` nạp lại" với "tóm tắt nhắc lệnh tra". Chưa thử trường hợp tóm tắt không nhắc.
- Chỉ model sonnet, cửa sổ ép về 200k. **Ở cấu hình mặc định của máy này (1 triệu token) compact tự động gần như không bao giờ tới.** Chưa thử dài tới mức đó.
- Phiên hạ ngưỡng: sau compact đầu tiên ngữ cảnh còn sát ngưỡng (60k/67k), nên bộ chạy nạp tiếp tới lần compact thứ hai rồi mới dò (L1, L2). Phiên `pilot` và `L5` đã compact một lần rồi lại compact giữa lượt dò; tôi xếp vào C.
- Phiên `R8` định làm C ở ngưỡng thật nhưng compact rơi vào lượt nạp; tôi xếp vào A. C ở ngưỡng thật duy nhất là lượt dò thứ ba của R3 (nối tiếp phiên đã kết thúc ở 165,6k).
- Lệnh tra của lượt C thật (R3) dùng "compact tính sẵn" của Claude Code (`precomputed compact: consumed`, 17 ms). Hành vi có thể khác khi compact phải tính tại chỗ; 4 lượt C hạ ngưỡng thì compact tại chỗ (13–17 giây).
- Nhiệm vụ và app do cùng người viết plugin soạn ở đợt trước. Tôi biết đáp án khi soạn phần nạp.
- Lỗi quy trình của tôi: lần chạy thử đầu tiên bị lỗi tên khoá trong bộ chạy; tôi dừng nó theo PID (1 lượt, khoảng 0,08 USD ước tính, đã ghi sổ) rồi chạy lại.
- Claude Code tự ghi bản ghi phiên vào `/root/.claude/projects/-home-user-bench2-m2compact-runs-*` (ngoài thư mục làm việc; tôi không ghi tay gì ở đó). Không commit, không push, không đụng thư mục khác.

## 9. Thư mục

- `KET-QUA-M2-COMPACT.md`: file này.
- `tools/sess.py` (một lượt `claude -p`, đo token, compact, sổ chi), `tools/scenario.py` (kịch bản A/B/C/F), `tools/fills.py` (các lượt nạp), `tools/resume_probe.py` (dò thêm trên phiên cũ), `tools/report.py`, `tools/probe_env.py` (dò cửa sổ). `tools/run.py` là bộ chấm của đợt trước.
- `results/<phiên>.json`: mọi số của phiên, kể cả bản tóm tắt compact và câu trả lời trích dẫn. `results/_rows.json`: bảng lượt dò.
- `logs/<phiên>/NN-<lượt>.jsonl` (stream-json), `.debug` (log debug), `probe*.diff.patch` (diff lượt dò). `logs/spend.json`: sổ chi.
- `runs/<phiên>/`: thư mục làm việc của từng phiên (đã gỡ `node_modules`).
- `app-large/`, `tasks/`, `plugin-v3/`: chép từ `/home/user/bench2/m2v2/`.

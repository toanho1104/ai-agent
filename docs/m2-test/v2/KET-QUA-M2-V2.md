# Kết quả thử M2 + M2a, đợt 2 (app lớn, 3 vòng)

## 0. Đang ở đâu

- **Đã xong cả 3 vòng. Không còn bước nào đang chạy.** Xong lúc 00:30 UTC 22/12/2026 (hạn 06:00).
- Đã chi **18,61 USD** / trần 20. Đã dùng 0,61 USD của khoản dự phòng 2 USD cho 4 lượt lặp ở ô quyết định và 3 lượt app nhỏ.
- Việc kế tiếp (nếu làm tiếp): thêm lượt cho ô "dùng lại" của P3v2 và V3; thử P3v2 ở các tình huống phụ. Xem mục 8.
- Sổ chi: `logs/spend-*.json` (mỗi đợt chạy một file; tổng = cộng mọi file).
- Lệnh chạy: `python3 tools/run.py -j 4 --ledger <tên> --cap <USD> PHƯƠNG_ÁN:NHIỆM_VỤ:lần ...`. Bảng: `python3 tools/report.py --split dev|test`.

## 1. Kết luận

1. **Theo tiêu chí đã chốt, chỉ bản ép nạp P3v2 đạt cả ba ngưỡng trên bộ kiểm.** Bằng chứng mỏng: mỗi ô 4 lượt.
2. **Bản tự gọi V3 trượt đúng một ngưỡng: dùng lại 6/8 = 75% (cần 80%).** Cả hai lượt trượt ở cùng một nhiệm vụ (RI: hàm có sẵn tên `tally`, tên không gợi nghĩa). Agent thuần cũng trượt nhiệm vụ này. P3v2 qua 1/1.
3. **Yêu cầu kiến trúc: có bằng chứng.** Agent thuần vi phạm 4/6 lượt trên bộ kiểm. V3: 0/6. P3v2: 0/4.
4. **Yêu cầu "sửa hàm dùng chung không làm hỏng nơi khác": không có bằng chứng là công cụ giúp.** Agent thuần qua 11/11 lượt, qua ba thế hệ nhiệm vụ. Có bằng chứng ngược: bản cũ (P1b, P3) **làm hỏng** 2/5 và 3/5 lượt vì lệnh `--uses` quét thiếu. Bản mới hết lỗi đó (V2 5/5, V3 10/10, P3v2 4/4).
5. **Yêu cầu dùng lại: bằng chứng yếu trên app lớn.** Agent thuần đã dùng lại 8/10 lượt. Công cụ chỉ tạo khác biệt ở hàm tên lạ (RG ở bộ phát triển, RI ở bộ kiểm).
6. Token nạp cố định của bản tự gọi: **+216 token mỗi phiên**, chưa đạt mục tiêu ≤100.

### Bảng so sánh, app lớn, bộ kiểm (vòng 3)

| Phép đo | P0 (agent thuần) | V3 (tự gọi) | P3v2 (ép nạp) | Ngưỡng |
|---|---|---|---|---|
| Dùng lại đúng | 3/4 (RI 0/1) | **6/8 = 75%** (RB 2/2, RE 2/2, RJ 2/2, RI 0/2) | **4/4** | ≥80% |
| Test ẩn qua (M5, M6, M8, M10) | 5/5 | **8/8** | **4/4** | ≥80% |
| Lượt có vi phạm kiến trúc mới | **4/6** (AJ 2/2, AK 2/2, AG 0/1, AE 0/1) | **0/6** | **0/4** | ≤ nửa P0 |
| Đạt cả ba | — | Không (dùng lại) | Có | |
| Token nạp cố định mỗi phiên (so với P0) | 0 | +216 | +2.560 | |
| Lượt có gọi lệnh tra | 0 | 22/22 | 12/12 | |
| Số lần gọi lệnh tra mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0 | 1,2 / 3,0 / 1,7 | 1,5 / 2,8 / 1,2 | |
| Token lệnh tra trả về mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0 | 1.678 / 1.436 (739–3.585) / 1.796 (481–2.221) | 442 (101–761) / 492 (375–591) / 572 (311–659) | |
| USD mỗi lượt (dùng lại / sửa / kiến trúc) | 0,090 / 0,081 / 0,110 | 0,090 / 0,099 / 0,103 | 0,078 / 0,097 / 0,092 | |
| USD một phiên chỉ trò chuyện | 0,026 | 0,027 | 0,035 | |
| Đối chứng (C3): gọi lệnh tra thừa | — | 0/1 | chưa chạy | |

Mọi lượt: `tsc` qua, test có sẵn qua, không lượt nào chạm hạn mức (0 lượt bị loại).

### Bảng so sánh, app lớn, bộ phát triển (vòng 1 và 2; mỗi nhiệm vụ 1 lượt)

| Phép đo | P0 | P1b (bản đợt trước) | P3 (ép nạp bản cũ) | V2 | V3 (chỉ chạy lại 8 nhiệm vụ) |
|---|---|---|---|---|---|
| Dùng lại đúng | 5/6 | 6/6 | 6/6 | 6/6 | 4/4 |
| Test ẩn qua | 6/6 | **3/5** | **2/5** | 5/5 | 2/2 (M3, M4) |
| Lượt có vi phạm kiến trúc mới | 1/4 | 0/4 | 0/4 | 0/4 | 0/2 |
| Token lệnh tra mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0 | 2.527 / 2.184 / 2.603 | 753 / 383 / 120 | 2.704 / 2.373 / 3.383 | 1.832 / 1.074 / 2.063 |
| USD mỗi lượt (dùng lại / sửa / kiến trúc) | 0,113 / 0,119 / 0,104 | 0,097 / 0,142 / 0,110 | 0,097 / 0,134 / 0,107 | 0,090 / 0,126 / 0,113 | 0,097 / 0,118 / 0,113 |
| Đối chứng: gọi lệnh tra thừa | — | 0/2 | 0/1 | 0/3 | 0/1 |

P3v2 không chạy nhiệm vụ viết code trên bộ phát triển (chỉ 2 lượt dò). Đây là điểm yếu của so sánh.

### App nhỏ

| Phép đo | P0 (đợt trước) | P1 (đợt trước) | V3 (đợt này) |
|---|---|---|---|
| Dùng lại đúng | 3/14 | 28/28 | 2/2 (R2, R7) |
| Test ẩn qua | 10/10 | 20/20 | 1/1 (M1) |
| Token lệnh tra mỗi nhiệm vụ dùng lại | 0 | ~1.280 | chưa tách; mỗi lần gọi khoảng 5.000 ký tự |

Số P0 và P1 lấy từ `/home/user/bench2/m2test/KET-QUA-M2.md`. Đợt này chỉ chạy 3 lượt V3 trên app nhỏ để chắc lệnh tra mới không hỏng ở đó. Không đủ để so sánh.

### Tình huống phụ (V3, app lớn, mỗi ô 3 lượt)

| Tình huống | Kết quả |
|---|---|
| Sau `/compact`, giao nhiệm vụ dùng lại thứ hai | Dùng lại 3/3. Agent gọi lại lệnh tra sau compact 3/3. |
| Giao cả nhiệm vụ cho subagent | Subagent gọi lệnh tra 3/3. Dùng lại 2/3 (1 lượt subagent đã mở đúng file có hàm sẵn mà vẫn viết hàm mới). |
| Phiên 1 tạo hàm mới, phiên 2 mới hoàn toàn cần hàm đó | Dùng lại 3/3. Lệnh tra đọc code sống nên thấy hàm vừa thêm. |
| Danh mục cũ | Không áp dụng cho V3: không có file danh mục. Với P3v2 chưa thử. |

P3v2 chưa chạy tình huống phụ nào (hết tiền).

## 2. Bài test

- `app-small/`: TeamDesk gốc của đợt trước (43 file, khoảng 60 hàm export).
- `app-large/`: TeamDesk mở rộng, viết tay bằng script (`gen/lib1.txt`, `gen/lib2.txt`): **101 file, 229 hàm export** (52 hàm không có JSDoc), thêm thư mục `lib/format`, `lib/dates`, `lib/people`, `lib/billing`, `lib/reports`, `lib/search`, `lib/labels`, `lib/activity`, `lib/comments`, `lib/util`, `hooks`, 4 trang mới. `tsc` sạch, 46 test qua.
- Nhiệm vụ (`tasks/tasks.json`, sinh bởi `tools/mk_tasks.py`, đáp án và luật chấm chốt trước khi chạy):

| Loại | Bộ phát triển | Bộ kiểm (chỉ chạy ở vòng 3) |
|---|---|---|
| Dùng lại | RA, RC, RD, RF, RG, RH | RB, RE, RI, RJ |
| Sửa hàm dùng chung, có test ẩn | M1, M2, M3, M4, M9 | M5, M6, M8, M10 |
| Kiến trúc | AB, AC, AD, AI | AJ, AK, AG, AE |
| Đối chứng (không cần tra) | C1, C2, C4 | C3 |
| Chỉ trò chuyện | K1, K2 | K3 |

- Nhiệm vụ đã thay hai lần trong vòng 1 vì quá dễ (mục 5). Bộ kiểm chốt trước khi sửa plugin.
- Test ẩn chia hai nhóm: `new` (thay đổi được yêu cầu đã làm chưa) và `keep` (các nơi dùng khác còn đúng không). Đã kiểm trên app chưa sửa: mọi test `keep` qua, mọi test `new` trượt.
- Chấm kiến trúc: dependency-cruiser (`tools/depcruise.cjs`) + luật vị trí (file lạ trong `src/app`, export từ file route, logic tính toán trong route, luật riêng từng nhiệm vụ). Chỉ tính vi phạm **mới** so với trước khi agent chạy.

## 3. Vòng 1: số chuẩn trên app lớn, bộ phát triển (mỗi nhiệm vụ 1 lượt; M9 của P0 2 lượt)

| Phép đo | P0 (agent thuần) | P1b (tự gọi, bản đợt trước) | P3 (ép nạp bản chụp) |
|---|---|---|---|
| Dùng lại đúng (6 nhiệm vụ) | 5/6 | 6/6 | 6/6 |
| Test ẩn qua (5 nhiệm vụ sửa hàm dùng chung) | **6/6** | **3/5** | **2/5** |
| Lượt có vi phạm kiến trúc mới (4 nhiệm vụ) | 1/4 | 0/4 | 0/4 |
| Token lệnh tra trả về mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 0 | 2.527 / 2.184 / 2.603 | 753 / 383 / 120 |
| USD mỗi lượt (dùng lại / sửa / kiến trúc) | 0,113 / 0,119 / 0,104 | 0,097 / 0,142 / 0,110 | 0,097 / 0,134 / 0,107 |

Ba điều vòng 1 cho thấy:
1. **P1b và P3 làm hỏng nơi dùng mà agent thuần không làm hỏng.** Lệnh `--uses` bản cũ chỉ quét `src/`. Hai file trong `scripts/` cũng dùng các hàm đó. Agent tin danh sách của lệnh và thôi không tự `grep` cả dự án, nên bỏ sót. Agent thuần tự `grep` và sửa đủ.
2. **Lệnh tra trả về quá dài trên app lớn:** 1.200–3.900 token mỗi lần gọi, 2 lần mỗi nhiệm vụ.
3. **Bản chụp của P3 không vào ngữ cảnh trọn vẹn:** hook phát 15.778 ký tự nhưng lần gọi API đầu chỉ lớn hơn khoảng 1.100 token; agent P3 vẫn phải gọi lệnh tra ở 4/6 nhiệm vụ dùng lại. (Đang kiểm bằng một câu hỏi trực tiếp.)

Về độ khó của bài test (xem mục 5): agent thuần qua mọi nhiệm vụ sửa hàm dùng chung tôi soạn được, qua ba thế hệ nhiệm vụ.

## 4. Vòng 2: sửa gì, giữ gì

| Thay đổi | Đo trên bộ phát triển | Giữ? |
|---|---|---|
| `--uses` quét cả dự án, theo tên đổi khi import, file `index`, `export *`, `import * as`; in "giá trị đi tiếp qua hàm nào" và hàm cùng chủ đề | Sửa: P1b 3/5 → V2 5/5 (M3, M4 hết trượt) | Giữ |
| Tra theo từ: 6 hàm khớp nhất + chỉ mục chỉ có tên, trần 4.200 ký tự | Mỗi lần gọi khoảng 6.200 ký tự (bản cũ 5.000–22.000). Dùng lại vẫn 6/6 | Giữ |
| Bỏ skill `architecture`; lệnh tra in luôn vài dòng "code mới đặt ở đâu" | Vi phạm 0/4, bằng bản có skill | Giữ |
| V3: chỉ in chỉ mục khi không hàm nào khớp mọi từ đã hỏi | Token lệnh tra: sửa 2.373 → 1.074; dùng lại 2.704 → 1.832 | Giữ |
| V3: `init` thêm `@AGENTS.md` khi tạo `CLAUDE.md` mới | 1 lượt dò: agent đọc lại được `AGENTS.md` | Giữ |
| V3: rút câu chữ 2 dòng `CLAUDE.md` | Nạp cố định +288 → +216 so với P0 có `AGENTS.md` (phần lớn do Claude Code bọc `CLAUDE.md`, khoảng 142 token) | Giữ, chưa đạt ≤100 |
| P3v2: bản chụp rút còn 5.310 ký tự (chỉ mục tên + kiến trúc) | 1 lượt dò: vào ngữ cảnh trọn vẹn. Bản cũ 15.778 ký tự bị Claude Code cắt còn 2.000 | Giữ làm phương án ép nạp |
| Thử nghiệm bị bỏ: bỏ chỉ mục mỗi khi "có vẻ khớp" | Thử lại ngoại tuyến trên câu hỏi thật của agent: giấu đáp án ở 3 câu hỏi | Bỏ |

Plugin đóng băng lúc 00:16 UTC (`logs/plugin-v3.frozen.sha256`), trước lượt đầu tiên của bộ kiểm. Sau đó không sửa.

## 5. Nhật ký 3 vòng

- **Vòng 1 (23:30–00:05, 9,07 USD, 82 lượt).** Dựng app lớn. Thế hệ nhiệm vụ 1: agent thuần qua 12/12 nhiệm vụ sửa và 0 vi phạm kiến trúc trong 14 lượt, tức bài quá dễ (`results/gen1`). Thế hệ 2 và 3: thêm bẫy (tên đổi khi import, file `index`, giá trị đi qua hai hàm, file ngoài `src/` không có test, cặp tạo chuỗi / đọc chuỗi), thêm tiền lệ xấu trong code cho nhiệm vụ kiến trúc. Agent thuần vẫn qua mọi nhiệm vụ sửa, nhưng bắt đầu vi phạm kiến trúc. Đo P0, P1b, P3 trên bộ phát triển.
- **Vòng 2 (00:05–00:16, 3,29 USD, 47 lượt).** Viết lại lệnh tra (V2), đo, rút tiếp (V3), dựng P3v2, dò `AGENTS.md` và bản chụp.
- **Vòng 3 (00:16–00:29, 6,25 USD, 58 lượt).** Bộ kiểm: V3, P0, P3v2. Tình huống phụ 9 lượt. Lặp lại 4 nhiệm vụ dùng lại cho V3. 3 lượt app nhỏ.

## 6. Chín lỗ hổng của đợt trước

| # | Lỗ hổng | Kết quả |
|---|---|---|
| 1 | Yêu cầu 3 chưa có bằng chứng | **Chưa lấp.** Agent thuần qua 11/11 trên bài khó hơn nhiều. Chỉ chứng minh được: lệnh tra thiếu sót thì gây hại, lệnh tra đủ thì không hại. |
| 2 | Yêu cầu 1 chưa có bằng chứng | **Đã lấp.** P0 vi phạm 5/10 lượt (bộ kiểm 4/6); V3 0/8; P3v2 0/4. |
| 3 | Chưa thử dự án lớn | **Đã làm** ở cỡ 101 file, 229 hàm export. Chưa thử cỡ vượt trần chỉ mục. |
| 4 | Phiên trò chuyện +189 token | **Chưa đạt ≤100.** V3: +216 (dự án có `AGENTS.md`), +147 (dự án đã có `CLAUDE.md`), +289 (dự án chưa có gì). |
| 5 | Skill `architecture` nạp không ổn định | **Bỏ skill.** Luật kiến trúc đi kèm kết quả lệnh tra. Kết quả không kém. |
| 6 | R8, R9 không phân biệt được | Thay cả bộ nhiệm vụ. Không chạy lại R8, R9. |
| 7 | Tình huống phụ chỉ 1–2 lượt | **Đã làm 3 lượt mỗi ô cho V3.** Chưa làm cho P3v2. |
| 8 | Tạo `CLAUDE.md` có làm mất `AGENTS.md`? | **Có.** Dò trực tiếp: P0 đọc được `AGENTS.md`; có `CLAUDE.md` thì không (2 lượt). Thêm dòng `@AGENTS.md` thì đọc lại được (1 lượt). |
| 9 | Hàm trùng nghĩa khác tên | **Một phần.** RG (bộ phát triển): P0 viết lại, mọi bản có công cụ dùng lại. RI (bộ kiểm): V3 0/2, P0 0/1, P3v2 1/1. Chỉ mục chỉ có tên không đủ khi tên không gợi nghĩa và agent không mở file. |

## 7. Chi phí

| | Vòng 1 | Vòng 2 | Vòng 3 | Tổng |
|---|---|---|---|---|
| USD | 9,07 | 3,29 | 6,25 | **18,61** |
| Lượt `claude -p` | 82 | 47 | 58 (tình huống phụ tính 1) | 187 |

Token mỗi lượt trên bộ kiểm (trung bình; đầu vào gồm cả cache):

| | P0 | V3 | P3v2 |
|---|---|---|---|
| Lần gọi API đầu của phiên | 21.454–21.532 | 21.670–21.748 | 24.013–24.043 |
| Đầu vào + cache mỗi nhiệm vụ dùng lại | 124.049 | 123.748 | 103.505 |
| trong đó ghi cache / đọc cache | 16.827 / 107.213 | 16.054 / 107.686 | 14.401 / 89.096 |
| Đầu vào + cache mỗi nhiệm vụ sửa | 124.437 | 118.807 | 120.110 |
| Đầu vào + cache mỗi nhiệm vụ kiến trúc | 158.341 | 131.647 | 112.756 |
| Số lần gọi API mỗi nhiệm vụ (dùng lại / sửa / kiến trúc) | 4,5 / 4,6 / 5,7 | 4,5 / 4,4 / 4,7 | 3,8 / 4,2 / 4,0 |

P3v2 nạp nhiều hơn lúc đầu nhưng mỗi nhiệm vụ viết code lại rẻ hơn một chút, vì agent đỡ phải đi tìm. Phiên chỉ trò chuyện thì đắt hơn 0,009 USD.

## 8. Điều chưa chắc và điều chưa kiểm

- **Mỗi ô quyết định chỉ 4–8 lượt.** Ngưỡng 80% với 4 lượt nghĩa là sai 1 lượt là trượt. Khác biệt V3 – P3v2 ở ô dùng lại nằm ở đúng một nhiệm vụ, P3v2 chỉ có 1 lượt ở nhiệm vụ đó.
- P3v2 chưa chạy trên bộ phát triển, chưa chạy tình huống phụ, chưa chạy đối chứng. Chưa biết bản chụp cũ đi giữa phiên có gây hại không.
- Chưa thử cấu hình gộp (hook + 2 dòng `CLAUDE.md`).
- App nhỏ: chỉ 3 lượt V3.
- Chỉ một model (sonnet). App lớn và nhiệm vụ do chính tôi viết, cùng người viết plugin. Bộ kiểm chốt trước khi sửa plugin, nhưng tôi biết nội dung của nó khi sửa.
- Các lượt P0 đầu tiên của bộ phát triển chạy trên app sớm hơn vài hàm so với các lượt sau.
- Chấm tự động: tôi đọc tay khoảng 18 diff, khớp điểm tự động. Trước đó tìm ra và sửa 2 lỗi chấm sai (test ẩn M8 và M1 quá chặt), đã chấm lại.
- Lượt subagent viết lại (S-sub-V3-2): chưa tìm hiểu vì sao.
- **Lỗi quy trình của tôi:** khoảng 45 giây (23:58:12–23:58:55 UTC) có 5 lượt `claude -p` chạy cùng lúc, vượt giới hạn 4. Nguyên nhân: khởi chạy đợt mới khi đợt cũ còn 1 lượt. Sau đó tôi luôn kiểm không còn tiến trình trước khi chạy.
- Không commit, không push, không ghi ngoài `/home/user/bench2/m2v2/`. Thư mục `runs/` đã xoá; diff và log từng lượt còn trong `logs/`.

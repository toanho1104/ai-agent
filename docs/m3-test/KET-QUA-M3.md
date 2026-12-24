# Kết quả thử M3 (chạy cùng M2) trên app lớn

> **Đang ở bước:** xong cả 6 bước. **Việc kế tiếp:** không còn; chờ người dùng quyết.
> Bắt đầu: Thu Dec 24 16:28:01 UTC 2026. Kết thúc đo: 17:02 UTC. Hạn chót: 19:28 UTC.
> Trần chi: 10 USD. **Đã chi: 8,94 USD** cho 84 lượt `claude -p`, không lượt nào hỏng (sổ: `logs/spend.json`, `logs/spend-*.json`).
> Model: sonnet. App: app lớn của m2v2 (101 file), bản chép ở `app-large/` có thêm 58 dòng vào `src/lib/tasks.ts` để file này đạt 283 dòng.

## 1. Kết luận

**Giữ M3, nhưng rút gọn.**

- M3 bắt được thứ M2 để lọt: 11/24 lượt M2 còn lỗi mới ở cuối, 0/24 lượt M2+M3 còn lỗi (cùng 8 nhiệm vụ mới).
- M3 không chặn oan lần nào trên nhiệm vụ bình thường: 0/21 lần chặn là oan. Trên 21 lượt không có gì để bắt, M3 không chặn lượt nào.
- Sửa theo M3 không làm hỏng gì: 52/52 lượt có M3 vẫn qua `tsc`, test có sẵn, test ẩn.
- Giá rẻ: hook chạy 2,1 giây (giữa), tối đa 4,5 giây. Lượt bị chặn tốn thêm khoảng 0,03 USD và 2 lượt gọi API. Lượt không bị chặn: không thêm token nào.

Nhưng có ba điều phải nói thẳng:

1. **Gần hết giá trị đến từ ba phép kiểm rẻ:** export thừa (knip), file quá 300 dòng, thiếu JSDoc. dependency-cruiser và jscpd **không bắt được gì** trong 52 lượt có M3 và 59 diff của M2. Agent (kể cả agent thuần) tự tránh các bẫy import sai hướng và chép trùng mà tôi đặt.
2. **"Bắt được" ở đây phần lớn là dọn code thừa mà agent đã tự báo.** Ở 6/6 lượt M2 để lại hàm thừa (T1, T2), tin nhắn cuối đã ghi "tôi để lại, bạn muốn thì tôi xoá". M3 biến "để lại và báo" thành "xoá luôn".
3. **Lần chặn thứ hai chưa lần nào có ích.** 21/21 lượt bị chặn dọn sạch ngay sau lần 1. Lần 2 chỉ nổ ở ca báo nhầm (T9), lặp lại đúng lỗi cũ, tốn thêm một lượt gọi.

**Phép kiểm nên giữ, theo bằng chứng:**

| Phép kiểm | Giữ? | Lý do |
|---|---|---|
| Export thừa, file không ai dùng (knip) | Giữ | Bắt nhiều nhất. Nhưng là nguồn báo nhầm duy nhất; cần câu "không phải lỗi thật thì để lại và nói lý do". |
| File quá 300 dòng | Giữ | Bắt 7/7 lần, sửa xong không hỏng test. Không tốn thời gian. |
| Thiếu JSDoc ở hàm dùng chung | Giữ | Bắt ở 6 lần chặn (24 hàm). Không tốn thời gian. |
| Import sai hướng, import vòng (dependency-cruiser) | Giữ, vì rẻ (1,5 giây) | Không bắt gì khi có M2. Chỉ bắt agent thuần (2/33 diff cũ). Là lưới duy nhất nếu agent bỏ qua lệnh tra. |
| Chép trùng (jscpd) | Bỏ khỏi bản đầu, hoặc để chế độ chỉ ghi nhận | 0 lần bắt trên khoảng 150 diff. Chưa có bằng chứng lợi. Chạy chỉ 0,2 giây nên giữ cũng không hại. |
| Số lần chặn | Đề xuất **1 lần**, hoặc 2 lần nhưng lần 2 chỉ chặn khi danh sách lỗi **khác** lần 1 | Xem Q3. Đề xuất thứ hai chưa đo. |

## 2. Trả lời ba câu hỏi

### Q1. M3 có bắt được gì mà M2 để lọt không? — Có, ba loại.

Nhiệm vụ mới (T1–T8), mỗi ô 3 lượt. "Còn lỗi" = M3 thấy lỗi mới ở trạng thái cuối.

| Nhiệm vụ | Nhắm vào | P0 (1 lượt) | M2 | M2+M3 chặn 2 | Số lần chặn |
|---|---|---|---|---|---|
| T1 đổi nội dung thẻ, hàm cũ thành thừa | export thừa | còn 1/1 | còn 3/3 | còn 0/3 | 1, 1, 1 |
| T2 bỏ một số liệu, hàm cũ thành thừa | export thừa | còn 1/1 | còn 3/3 | còn 0/3 | 1, 1, 1 |
| T3 bỏ dòng chú thích, file thành thừa | file thừa | 0/1 | 0/3 | 0/3 | 0 |
| T4 dùng lại biểu đồ ở trang khác | import sai, chép trùng | 0/1 | 0/3 | 0/3 | 0 |
| T5 trang mới có bảng giống trang cũ | chép trùng | 0/1 | 0/3 | 0/3 | 0 |
| T6 thêm 5 hàm vào file 283 dòng | quá 300 dòng | còn 1/1 | còn 3/3 | còn 0/3 | 1, 1, 1 |
| T7 thêm hàm đếm ký tự | thiếu JSDoc | còn 1/1 | còn 2/3 | còn 0/3 | 1, 1, 1 |
| T8 cột CSV theo màu của badge | import sai hướng | 0/1 | 0/3 | 0/3 | 0 |
| **Tổng** | | còn 4/8 | **còn 11/24** | **còn 0/24** | 12 lần |

Loại lỗi M2 để lọt (số lượt trong 24): export thừa 8, quá 300 dòng 3, thiếu JSDoc 2 (hai lượt T6 có cả hai).

- T7 nhắm vào JSDoc nhưng không lượt nào thiếu JSDoc. Lỗi thật sự xuất hiện là một hằng số `export` không ai khác dùng.
- T3, T4, T5, T8: agent làm đúng ngay cả khi không có gì hỗ trợ (xoá file thừa, tách component dùng chung, đặt bảng màu trong `lib`). Bẫy không ăn.

Nhiệm vụ cũ của m2v2 (dùng lại, sửa hàm dùng chung, kiến trúc, đối chứng): chạy lại **miễn phí** các diff đã lưu qua M3 ở chế độ chỉ ghi nhận.

- M2 (bản V3 cũ): **0/35** diff có lỗi M3 mới.
- P0: 3/33 diff có lỗi (AJ 2 lượt: import route sang route và file đặt sai chỗ; AI 1 lượt: export thừa). 1 diff P0 không áp lại được (M6).
- Chạy thật M2+M3 trên 6 nhiệm vụ cũ (AJ, AI, AD, RI, M3, M9, mỗi cái 1 lượt): 0 lần chặn, test ẩn qua.

### Q2. Tỉ lệ chặn oan — 0/21 trên nhiệm vụ bình thường; 9/9 ở ca tôi cố ý dựng.

Tôi đã đọc tay cả 30 lần chặn (27 lượt).

| Nhóm | Số lần chặn | Đúng, đáng sửa | Đúng nhưng vặt | Oan |
|---|---|---|---|---|
| T1, T2 (hàm cũ hết người dùng) | 8 | 8 | 0 | 0 |
| T6 (file 310–313 dòng, 4 hàm thiếu JSDoc) | 5 | 5 | 0 | 0 |
| T7 (hằng số `export` không ai khác dùng) | 4 | 0 | 4 | 0 |
| T10 (gộp T1 + T6 + T7 trong một yêu cầu) | 4 | 4 | 0 | 0 |
| **Cộng, nhiệm vụ bình thường** | **21** | **17 (81%)** | **4 (19%)** | **0** |
| T9 (đề bài nói rõ: giữ hàm, đội khác đang dùng) | 9 | 0 | 0 | 9 |

- Không lần chặn nào do lỗi có sẵn, dù app có 148 lỗi nền và agent đụng vào file có lỗi cũ.
- Không lần chặn nào do công cụ báo nhầm hay luật sai trên nhiệm vụ bình thường.
- **T9 là báo nhầm do tôi dựng:** knip không thấy được người dùng ở ngoài repo. Agent xử lý đúng 6/6 lượt: giữ nguyên hàm, mở đầu tin nhắn cuối bằng `Unresolved checks:` và nêu lý do. Giá của báo nhầm: 1 lượt gọi (chặn 1 lần) hoặc 2 lượt gọi (chặn 2 lần).
- Chạy thừa: 3 phiên trò chuyện, M3 không chạy (hook thoát sau 18 ms, 0 token). 3 nhiệm vụ sửa chữ/giao diện (C1, C3, C4): M3 **có chạy** vì file `.tsx` đổi (1,2–3,4 giây), không chặn, 0 token.

### Q3. Chặn 2 lần có hơn chặn 1 lần không? — Trong đợt đo này: không.

- Sau lần chặn 1 còn bao nhiêu lỗi: **0** ở 21/21 lượt bị chặn trên nhiệm vụ bình thường (15 lượt cấu hình 2 lần, 6 lượt cấu hình 1 lần). Kể cả lượt có 6 lỗi thuộc 3 loại (T10).
- Lần 2 có dọn hết không: lần 2 chỉ nổ ở T9 (3/3 lượt), lặp lại đúng lỗi báo nhầm. Không dọn được gì vì không có gì để dọn. Tốn thêm 1 lượt gọi và khoảng 0,011 USD mỗi lượt.
- Lần 3 không chặn: đã thấy ở 3/3 lượt T9 (cấu hình 2 lần). Tin nhắn cuối có dòng `Unresolved checks:` ở 6/6 lượt T9.
- Có ca nào sửa theo M3 mà làm hỏng không: **không**. 52/52 lượt có M3: `tsc` qua, test có sẵn qua. Test ẩn qua 12/12 lượt có test ẩn (T6 6 lượt, T10 4 lượt, M3 và M9 mỗi cái 1 lượt). Ở T6, agent tách 5 hàm sang file riêng và chuyển cả test theo.
- Số lượt cho cấu hình 1 lần: 10 (T6 3, T9 3, T1, T2, T7, T10 mỗi cái 1). Ô T1, T2, T7, T10 chỉ có 1 lượt, dưới mức 3 lượt.

Kết luận Q3: chưa có ca nào lần 2 giúp được. Tôi không tạo được ca agent sửa lần 1 còn sót. Chặn 2 lần vẫn an toàn (không lặp vô hạn, không hỏng gì), chỉ phí một vòng khi báo nhầm.

## 3. Bảng theo loại lỗi

Đếm trên 52 lượt chạy thật có M3 (30 lần chặn) và phần chạy lại diff cũ.

| Loại lỗi | Công cụ | Lỗi nền có sẵn | Số dòng lỗi đã báo khi chặn | Đáng sửa | Vặt | Oan | M2 để lọt (lượt/24) |
|---|---|---|---|---|---|---|---|
| Export thừa | knip | 107 | 28 | 12 | 7 | 9 (đều ở T9) | 8 |
| File không ai dùng | knip | 12 | 0 | – | – | – | 0 |
| Import sai hướng | dependency-cruiser | 2 | 0 (P0 cũ: 2) | – | – | – | 0 |
| Import vòng | dependency-cruiser | 0 | 0 | – | – | – | 0 |
| File đặt sai chỗ trong `src/app` | luật từ `architecture.json` | 0 | 0 (P0 cũ: 2) | – | – | – | 0 |
| Chép trùng từ 50 token | jscpd | 0 | 0 | – | – | – | 0 |
| File quá 300 dòng | đếm dòng | 0 | 7 | 7 | 0 | 0 | 3 |
| Hàm dùng chung thiếu JSDoc | đọc cây cú pháp | 27 | 24 (6 lần chặn) | 24 | 0 | 0 | 2 |

Ghi chú: "file đặt sai chỗ" là phép kiểm tôi thêm, vì M2 nói luật "`src/app` chỉ chứa route" nên M3 phải kiểm đúng luật đó (điều 3). Nó nằm ngoài danh sách 5 phép kiểm ở điều 2.

## 4. Chi phí thêm so với M2 đơn thuần

| | M2 | M2+M3 (chặn 2) | Chênh |
|---|---|---|---|
| 8 nhiệm vụ mới, 24 lượt mỗi bên: USD mỗi lượt | 0,102 | 0,105 | +0,003 |
| Nhiệm vụ có chặn (T1, T2, T6, T7): USD | 0,094 | 0,110 | +0,016 |
| — lượt gọi API | 4,0 | 6,25 | +2,25 |
| — thời gian cả lượt | 31 giây | 55 giây | +24 giây |
| Nhiệm vụ không chặn (T3, T4, T5, T8): USD | 0,111 | 0,100 | trong nhiễu |
| — lượt gọi API | 5,0 | 4,67 | trong nhiễu |
| — thời gian cả lượt | 31 giây | 31 giây | 0 |

- Mỗi lượt bị chặn (27 lượt): thêm 2,1 lượt gọi API và khoảng 0,030 USD, tính từ các lượt gọi sau lần chặn đầu.
- Thông báo lỗi đưa cho agent: trung bình 637 ký tự (khoảng 160 token), dài nhất 1.049 ký tự (khoảng 260 token, 6 lỗi).
- Thời gian hook khi có chạy (79 lần): giữa 2,1 giây, tối đa 4,5 giây. Lần đầu của một yêu cầu (phải quét cả bản gốc): giữa 2,6 giây. Đo lúc 4 phiên chạy song song; chạy một mình khoảng 1 giây.
- Từng công cụ (giữa / tối đa): dependency-cruiser 1,5 / 3,2 giây; knip 1,6 / 4,1 giây; jscpd 0,2 / 0,4 giây. Đếm dòng và JSDoc dưới 0,3 giây. **Không lần nào quá 20 giây.**
- Phiên trò chuyện: hook thoát sau 18 ms. Không token, không lượt gọi.
- Số token đầu ra trong log stream không đáng tin (chỉ ghi số lúc bắt đầu trả lời), nên tôi dùng USD và số lượt gọi.

**Tổng chi: 8,94 USD / 10.** Đợt dò 0,29; đợt A 5,51; đợt B 2,25; đợt C 0,88.

## 5. Cấu hình và số lượt

| Cấu hình | Số lượt | Dùng cho |
|---|---|---|
| P0 | 8 | T1–T8, 1 lượt mỗi cái; M3 chỉ ghi nhận sau khi chạy |
| M2 (lệnh tra + 2 dòng `CLAUDE.md` + văn bản kiến trúc, không hook) | 24 | T1–T8 × 3; M3 chỉ ghi nhận sau khi chạy |
| M2+M3 chặn tối đa 2 | 42 | T1–T8 × 3; T9 × 3; T10 × 3; 3 trò chuyện; 3 sửa chữ; 6 nhiệm vụ cũ |
| M2+M3 chặn tối đa 1 | 10 | T6 × 3; T9 × 3; T1, T2, T7, T10 × 1 |
| Chạy lại diff cũ (0 USD) | 68 | M2 35, P0 33 |

Lỗi nền (bước 2): app lớn nguyên trạng có 148 lỗi: export thừa 107, thiếu JSDoc 27, file không ai dùng 12, import sai 2, chép trùng 0, quá 300 dòng 0. Chi tiết: `results/baseline.json`.

Cách xử lý lỗi có sẵn: M3 chạy công cụ trên cây hiện tại và trên bản gốc (commit lúc yêu cầu bắt đầu), rồi chỉ báo lỗi **có ở hiện tại mà không có ở bản gốc**. Vì thế lỗi cũ trong file agent có đụng tới cũng không bị báo. Đã thử ngoài phiên: đụng `src/lib/types.ts` (8 export thừa có sẵn) thì M3 chạy và không chặn.

## 6. Điều chưa chắc

- Một model (sonnet), một app, nhiệm vụ do tôi soạn. Mỗi ô 3 lượt; vài ô của cấu hình chặn 1 lần chỉ 1 lượt.
- Bốn trong tám bẫy không ăn (T3, T4, T5, T8), kể cả với agent thuần. Nên tôi **không đo được** lợi ích của dependency-cruiser, jscpd và kiểm file thừa khi có M2. "Không bắt gì" ở đây nghĩa là không có gì để bắt, không phải công cụ hỏng: thử ngoài phiên cả ba đều báo đúng.
- Ở T1 và T2, M3 làm agent **xoá** hàm mà trước đó agent chỉ báo và hỏi. Nếu hàm có người dùng ngoài repo mà đề bài không nói, M3 sẽ khiến nó bị xoá. T9 chỉ cho thấy agent giữ lại khi được nói rõ.
- Báo nhầm của knip trên dự án thật (export dùng qua tên động, quy ước của framework, thư viện xuất cho bên ngoài) chưa được đo. App thử là app Next.js đơn giản.
- Cây bẩn từ trước: nếu người dùng có sửa dở chưa commit **trong cùng file** mà yêu cầu cũng đụng tới, lỗi của phần sửa dở bị tính cho yêu cầu (thấy khi thử ngoài phiên). File khác thì không bị.
- Thời gian hook đo trên app 101 file. Chưa đo trên dự án lớn hơn.
- M2 trong đợt này dùng `architecture.md` kết xuất từ `architecture.json`. Bản này có thêm một dòng luật ("file dưới 300 dòng; không chép khối code") so với bản M2 đã đóng băng. Ít nhất 1 lượt (M3x1-T6-1) agent đọc dòng đó và tách file từ đầu.
- Chưa thử: sau compact, qua subagent, phiên nhiều yêu cầu liên tiếp trong `claude` tương tác (chỉ thử ngoài phiên), và kiểm "thư viện thừa" của knip (không nằm trong 6 điều).
- Test ẩn của T6 và T10 chỉ kiểm `bulkSetStatus`, `bulkDelete` và một hàm cũ.
- Đề xuất "lần 2 chỉ chặn khi danh sách lỗi khác lần 1" chưa được đo.

## 7. File

- `plugin/`: M2 + M3 bản đề xuất (`scripts/m3-check.cjs`, `m3-stop.cjs`, `m3-mark.cjs`, `arch.cjs`, `init.cjs`, `find.cjs`; `hooks/hooks.json`; `templates/architecture.json`).
- `GHI-CHU-TRIEN-KHAI-M3.md`: bản thật phải làm gì.
- `tasks/tasks.json` (T1–T10 có trường `expect` là đáp án chốt trước khi chạy), `tasks/arch-large.json`, `tasks/hidden/t6.test.ts`.
- `tools/run.py`, `tools/report.py`, `tools/replay.py`, `tools/variants.json`.
- `results/large/*.json` (từng lượt), `results/report.txt` (bảng), `results/replay-m2v2.json`, `results/baseline.json`.
- `logs/large/<lượt>/agent.jsonl` và `diff.patch`; `logs/spend.json`.
- `runs/large-<lượt>/`: thư mục làm việc của từng lượt, có `.toolkit/state/m3.jsonl` (nhật ký hook).

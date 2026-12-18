# Benchmark Haiku: 6 nhánh chạy lại bằng model nhỏ hơn

> Ngày 18/12/2026. Bổ sung cho [BAO-CAO-BENCHMARK.md](BAO-CAO-BENCHMARK.md) (bản Sonnet).
> **Giả thuyết cần kiểm:** "Model hiện tại đã đủ giỏi nên thư viện không giúp nhiều. Thư viện chỉ phát huy khi model yếu hơn."

## TL;DR

| Nhánh | Haiku: chi phí | Haiku: điểm | Sonnet: chi phí | Sonnet: điểm |
|---|---:|---:|---:|---:|
| A thuần | **$1.26** | **87** | $2.51 | 85 / 88 |
| B ponytail | **$0.87** | 82 | $1.50 | 83 |
| C superpowers | $4.68 ⚠️ | 87 | $11.68 | 90 |
| D′ graphify (ép dùng) | $1.90 | 87 | $2.20 | 85 |
| E′ skill Next.js (ép dùng) | $2.66 | 85 | $2.03 | 85 |
| F kết hợp | $12.40 ⚠️ | 88 | $5.09 | 89 |

⚠️ Ở C và F, Haiku chỉ làm điều phối. Superpowers tự giao việc cho subagent chạy **Sonnet và Opus**:
- C: 13 subagent Sonnet, 1 Opus. Chi phí Haiku chỉ $0.37 trên tổng $4.68.
- F: 27 subagent Sonnet, 3 Opus. Riêng Opus tốn $5.99.

**Kết luận:**
1. **Haiku thuần ngang Sonnet thuần với nửa giá** (87 so với 85/88; $1.26 so với $2.51). Với một đề rõ ràng cỡ này, model nhỏ đã chạm trần chất lượng.
2. **Giả thuyết "thư viện giúp model yếu" không đúng trong bài này.** Trên Haiku, không thư viện nào đưa điểm vượt nhánh thuần: tất cả nằm trong khoảng 82–88, mà sai số giữa các reviewer đã là ±3. Muốn thấy thư viện có giá trị thì cần đề khó hoặc mơ hồ hơn, chứ không phải model yếu hơn.
3. **ponytail vẫn rẻ nhất** (−31% so với Haiku thuần). Nhưng điểm thấp nhất (82): bỏ sót chi tiết spec như email không được lưu, thiếu modal sửa task, và thông báo chỉ có chấm đỏ không có số. Model nhỏ cộng với "làm ít" thì dễ cắt nhầm phần cần làm.
4. **superpowers phá vỡ lựa chọn model.** Chọn Haiku để tiết kiệm, nhưng skill subagent-driven-development vẫn gọi Sonnet và Opus. F trên Haiku còn **đắt gấp 2.4 lần F trên Sonnet**, vì Haiku điều phối kém hiệu quả và gọi Opus nhiều hơn. Chi phí trở nên khó đoán.
5. **Ép dùng công cụ trên Haiku làm số turn tăng vọt:** D′ 143 turn, E′ 151 turn, so với 75 của nhánh thuần. Token tăng 1.7–2.6 lần, chi phí tăng 50–110%, điểm không đổi. Haiku bị hook chặn nhiều hơn (D′ bị chặn 8 lần, Sonnet 4 lần) và xoay xở với cổng chặn vụng hơn.

---

## 1. Thiết lập
- Cùng commit starter `e525d2b`, cùng prompt, runner và cách đo như bản Sonnet. Chỉ đổi `--model haiku` (log ghi nhận model `claude-haiku-5-5`).
- **D và E dùng bản ép dùng** (hook `gate.py` giống D′ và E′ của Sonnet). Lý do: ở bản Sonnet, chạy tự do thì agent không dùng công cụ, nên kết quả không có ý nghĩa.
- Cả 6 nhánh chạy song song. Không nhánh nào gặp rate limit, và **cả 6 qua đủ typecheck, lint, test, build ngay lần đầu**.
- Chấm mù như các lần trước: 6 reviewer mới, ẩn danh H1–H6 theo thứ tự ngẫu nhiên, cùng rubric. Bài review và ánh xạ ở `review-haiku/`.
- Mọi bản đều trả về 14/14 route 200 và 0 lỗi console.

## 2. Token, chi phí, thời gian

| Nhánh | Tổng token | Output | Chi phí | Theo model | Thời gian | Turn | Subagent |
|---|---:|---:|---:|---|---:|---:|---:|
| A thuần | 14,009,850 | 206,924 | $1.26 | Haiku 1.26 | 20.0 phút | 75 | 0 |
| B ponytail | 7,754,418 | 189,598 | $0.87 | Haiku 0.87 | 16.6 phút | 60 | 0 |
| C superpowers | 12,753,822 | 235,403 | $4.68 | Haiku 0.37 · **Sonnet 3.53 · Opus 0.78** | 29.7 phút | 3 điều phối | 14 (13 Sonnet, 1 Opus) |
| D′ graphify ép | 23,531,931 | 249,389 | $1.90 | Haiku 1.90 | 20.7 phút | **143** | 0 |
| E′ skill ép | 36,038,159 | 426,810 | $2.66 | Haiku 2.66 | 34.0 phút | **151** | 4 |
| F kết hợp | 40,488,282 | 419,507 | **$12.40** | Haiku 1.36 · **Sonnet 5.04 · Opus 5.99** | 63.5 phút | 126 | 30 (27 Sonnet, 3 Opus) |

- Haiku dùng **nhiều token hơn Sonnet**: nhánh thuần tốn 14.0M so với 6.1M, và 75 turn so với 48. Nhưng giá mỗi token rẻ hơn nhiều, nên tổng chi phí chỉ bằng một nửa.
- Mức độ dùng công cụ: D′ tra graph 7 lần, cập nhật graph 21 lần, bị chặn 8 lần. E′ gọi 2 skill lúc đầu và 2 lần ở vòng review cuối. C và F gọi brainstorming, writing-plans, subagent-driven-development; F gọi thêm finishing-a-development-branch.

## 3. Chất lượng code (chấm mù)

| Nhánh | Tổng | Tính năng /30 | Đúng /20 | Bảo mật /10 | DS /10 | A11y /10 | Test /10 | Kiến trúc /10 | Số test | Dòng TS/TSX |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| F kết hợp | **88** | 29.5 | 16 | 9 | 9 | 8 | 9 | 8 | 144 | 5,454 |
| A thuần | 87 | 29.5 | 15 | 9 | 9 | 8 | 8 | 8 | 65 | 6,350 |
| C superpowers | 87 | 28 | 16 | 9 | 9 | 8 | 9 | 8 | 132 | 6,163 |
| D′ graphify ép | 87 | 29 | 15 | 9 | 9 | 8 | 9 | 8 | 69 | 6,863 |
| E′ skill ép | 85 | 29 | 16 | 8 | 9 | 8 | 7 | 8 | 70 | 8,365 |
| B ponytail | 82 | 27.5 | 15 | 8 | 9 | 8 | 7 | 7.5 | 43 | 5,053 |

- **Haiku viết code dài hơn Sonnet:** nhánh thuần 6.4k dòng so với 4.8k, và có file tới 600 dòng (TaskDetailView ở D′). Test nhiều tương đương.
- **Bảo mật và validate dữ liệu trên Haiku lại tốt hơn:** 4/6 bản đạt 9/10 nhờ validate import sâu và sao lưu dữ liệu hỏng. Ở bản Sonnet, lỗi import làm app crash vĩnh viễn gặp ở 7/10 bản. Mỗi nhánh chỉ chạy một lần, nên đây có thể là may rủi, chưa thể kết luận Haiku cẩn thận hơn.
- **Bug lặp lại y như Sonnet:**
  - KPI "Done in last 7 days" link sai sang "tất cả task done" (4/6 bản);
  - task lặp lại bị nhân bản;
  - project lưu trữ chỉ khóa ở UI;
  - state cục bộ cũ sau khi đổi người dùng;
  - undo không khôi phục timer đang chạy;
  - lệch ngày do múi giờ.

  Đây là **điểm mù chung của cả họ model**, đổi model to hay nhỏ cũng không hết.
- **Bug riêng của Haiku** (nặng hơn một chút so với Sonnet):
  - A: xóa ngày khi nhập giờ thủ công làm app crash (`RangeError`);
  - B: sửa email báo "đã lưu" nhưng không lưu;
  - D′: ô tìm kiếm không gõ được dấu cách;
  - F: bấm Hủy ở hộp xác nhận lồng nhau đóng luôn form cha.

## 4. UI

Ảnh ghép nằm trong `compare-haiku/`. Ảnh lẻ ở `H-<nhánh>/screenshots-v2/`.

![dashboard](compare-haiku/01-dashboard.jpg)
![board](compare-haiku/04-board.jpg)

Thêm: [chi tiết task](compare-haiku/06-task-detail.jpg) · [danh sách task](compare-haiku/05-tasks.jpg) · [reports](compare-haiku/11-reports.jpg) · [command palette](compare-haiku/17-command-palette.jpg) · [dashboard tối](compare-haiku/15-dashboard-dark.jpg) · [mobile](compare-haiku/19-mobile-dashboard.jpg)

- Nhờ design system dùng chung, UI của Haiku **đồng nhất ngang Sonnet**.
- **A** có dashboard gọn nhất trong cả hai đợt: biểu đồ nhỏ nằm cạnh activity.
- **F** để lộ bảng dữ liệu của biểu đồ ra màn hình. Đó là bảng dành cho trình đọc màn hình, đáng lẽ phải ẩn: lỗi hiển thị rõ nhưng không agent hay reviewer nào bắt được.
- **D′** lại hiện "Done in last 7 days" = 6 (đúng là 3), lỗi lệch 1 ngày giống bản Sonnet.
- B, C và F vẫn xếp bộ lọc board chồng full-width. D′ và E′ gom bộ lọc vào một card có nhãn.

## 5. Trả lời giả thuyết

| Câu hỏi | Kết quả |
|---|---|
| Model hiện tại đã đủ giỏi? | **Đúng, kể cả Haiku.** Haiku thuần đạt 87, ngang Sonnet thuần, với nửa giá. |
| Thư viện chỉ có ích cho model yếu? | **Chưa thấy.** Trên Haiku, không thư viện nào nâng điểm. Có lẽ đề rõ ràng đến mức Haiku cũng đã chạm trần. Biến số quan trọng là **độ khó và độ mơ hồ của đề**, không phải cỡ model. |
| Rẻ hơn khi dùng thư viện? | Chỉ ponytail (−31%). superpowers làm chi phí khó đoán vì tự nâng lên Sonnet/Opus. Ép dùng công cụ khiến Haiku tốn gấp 1.5–2 lần. |

**Hệ quả cho toolkit:**
1. **Cân nhắc Haiku làm model mặc định** cho việc có spec rõ: chất lượng ngang Sonnet, rẻ một nửa. Dùng model lớn khi việc mơ hồ hoặc cần lập luận sâu.
2. **Kiểm soát model của subagent:** tool phải ghim model cho subagent, nếu không quy trình kiểu superpowers sẽ tự nâng lên Opus.
3. **Cổng chặn phải gọn:** model nhỏ xoay xở với hook kém hơn, nên mỗi cổng chặn phải nói rõ cần làm gì để qua. Thông báo mơ hồ chỉ làm tăng số turn.
4. **Các lỗi chung của cả họ model là chỗ toolkit cần vá bằng checklist và quy tắc** (trụ 1–3 đã đề xuất): cửa sổ N ngày, undo đầy đủ, ràng buộc ở tầng domain, đồng bộ state. Đổi model không sửa được những lỗi này.

### Vị trí các file
- `docs/bench/H-{A..F}/`: runner.log, kết quả check, metrics, nhật ký hook (D′ và E′), ảnh chụp.
- `docs/bench/review-haiku/`: 6 bài review và ánh xạ ẩn danh.
- `docs/bench/compare-haiku/`: ảnh ghép.
- Code các nhánh Haiku không đẩy lên GitHub, vì bạn đang dọn bớt nhánh. Bản code còn nằm trong container ở `/home/user/bench/haiku/` cho tới khi phiên kết thúc.

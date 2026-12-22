# Ghi chú triển khai M1 v5 – bản thật phải làm gì

Nguồn: `KET-QUA-M1-V5.md` (139 lượt, 3 vòng, 22/12/2026). Plugin để chép: `/home/user/bench2/m1v5/plugin/` (= `plugin-c3`).
Tệp này bổ sung cho `r2test/GHI-CHU-TRIEN-KHAI-R2.md`. Chỗ nào mâu thuẫn thì tin tệp này.

Nhãn độ tin: **chắc** = ô ≥ 4 lượt, chênh lớn hơn dao động; **tạm** = thấy trên bộ phát triển, bộ kiểm không xác nhận; **chưa đo**.

## 1. Chép gì

1. `plugin/skills/clarify-requirements/SKILL.md` (4.487 ký tự). Không chứa tên tính năng nào.
2. `plugin/scripts/lib.cjs`, `post-tool.cjs` (hai tệp có đổi). Các tệp hook khác giống `r2test/plugin-g3`.
3. Chạy `tools/hooktest.sh <đường dẫn tuyệt đối tới plugin>` sau mỗi lần đổi hook. Bản đề xuất: 63/63 ca.

## 2. Đổi trong skill so với bản xuất phát (g3)

| Chỗ | Bản xuất phát | Bản mới | Vì sao | Độ tin |
|---|---|---|---|---|
| Cuối danh sách | không có | Một dòng `Not adding, unless you ask:` nêu tên mọi khả năng đi kèm đề chưa nói mà agent định bỏ | Agent nghĩ ra khả năng đi kèm rồi cắt im lặng để vừa trần 6 dòng (thấy ở 6/6 lượt "theo dõi") | tạm |
| Cách đếm trần | "6 lines in all" | "6 points in all (a question or an assumption is a point, however joined; the `Not adding` line is one)" | Agent đếm "Assuming: a; b; c" là 1 dòng, hook đếm 3: lời nhắc "quá 6 dòng" nổ 42 lần trên 44 lượt | chắc (về nguyên nhân) |
| Ô who, reach trong mẫu WALK | `who = <mark>` | `who = <mark> (<open part>)`, kèm câu "a slot it covers only in part is not `stated`" | Ô bị đánh `stated` nguyên ô khi đề chỉ nói một phần | tạm (W7 từ 0/6 lên 1/4: gần như không ăn) |
| Ô who | "do roles differ" | thêm "may one do it for or to another" | Gợi quyết định "làm thay người khác" | tạm |
| Ô life | có "other open tabs" | bỏ | Từng kéo ra giả định kỹ thuật ở đợt R2 | chưa đo được (v0 cũng 0 mục kỹ thuật ở đợt này) |
| Rút gọn | 4.552 ký tự | 4.487 | Bỏ tiêu đề, mục "Goal" trong mẫu spec, vài cụm lặp | chắc (không thụt lùi ở ô nào) |

Giữ nguyên văn các câu cốt lõi của R2: "before weighing the request, name the five capabilities…", định nghĩa who/reach, "Who, reach and companions are never yours".

## 3. Đổi trong hook

1. `lib.cjs` `readQuestions`: thêm `compOpen` (tên các khả năng đi kèm đánh ASK/ASSUME) và `whoNotes` (số ô who/reach có ngoặc ghi chú).
2. `lib.cjs` `lint`:
   - Khả năng đi kèm trong `compOpen` mà danh sách không nhắc tới (không trùng từ có nghĩa nào) → nhắc "hỏi về nó, hoặc nêu tên ở dòng `Not adding`". Đây là thứ thực sự kéo điểm lên: lời nhắc này nổ 11 lần trên 24 lượt c1, và dòng `Not adding` thường chỉ xuất hiện **sau** nó.
   - Dòng `Not adding` tính 1 điểm dù có bao nhiêu tên.
   - Đề nêu ≥ 3 luật mà ô who/reach thiếu ngoặc ghi chú → nhắc. Chưa nổ lần nào trên lượt thật (agent theo mẫu).
   - Chữ lời nhắc đổi từ "lines" sang "points" và nói rõ cách đếm.
3. `post-tool.cjs`: **kiểm sớm**. Ngay khi `.toolkit/questions.md` vừa được ghi và đã có danh sách, chạy `lint` và trả lời nhắc qua `additionalContext` (không chặn). Dùng chung bộ đếm `lints` (tối đa 2) và `lintedM` với hook Stop, nên Stop không nhắc lại cùng một bản tệp. Chỉ chạy khi `q.listed > 0` (agent hay ghi phần walk trước, danh sách sau).
4. `lib.cjs` `stripDataHeredocs`: script được ghi ra tệp bằng heredoc rồi **chạy trong cùng lệnh** (`cat > /tmp/x.py <<EOF … EOF; python3 /tmp/x.py`) được coi là mã, không phải dữ liệu, nên các lần ghi `src/` bên trong được thấy. Ca thử 17a/17b.

## 4. Cái gì ăn, cái gì không (đợt này)

- **Ăn (bộ phát triển):** cho khả năng đi kèm một chỗ riêng không cạnh tranh với câu hỏi (dòng `Not adding`), kèm hook kiểm. "Theo dõi": 2,3 → 3,8; "duyệt": 3,8 → 4,8.
- **Ăn:** đưa bước kiểm danh sách lên ngay sau khi ghi tệp. Lượt nửa rõ hết bị chặn ở Stop (0,81 lần/lượt → 0).
- **Không ăn:** câu chữ skill một mình. Agent không tự thêm dòng `Not adding` ở bản nháp đầu; phải có lời nhắc của hook.
- **Không ăn rõ:** ngoặc ghi chú ở who/reach. Quyết định "ai được làm thay người khác" vẫn lọt (1/4).
- **Không đổi được:** tần suất agent phải viết lại danh sách (khoảng 4/10 lượt). Nguyên nhân còn lại: bản nháp đầu vượt 6 điểm.
- **Không lặp lại:** "b8 gần như không dừng với đề rõ". Với 12 lượt, b8 dừng 12/12.

## 5. Việc còn lại, theo mức

| # | Mức | Vấn đề | Bằng chứng | Gợi ý (chưa đo) |
|---|---|---|---|---|
| 1 | Cao | Chưa chứng minh được cải thiện trên tính năng chưa thấy | Bộ kiểm: 4,1 = 4,1; 3/4 tính năng sát trần | Soạn bộ kiểm mới gồm tính năng nhiều người dùng, nhiều trạng thái (kiểu theo dõi, duyệt). Trước khi chốt đáp án, kiểm từng điều ẩn có dựa vào màn hình app đang có không |
| 2 | Cao | Điều agent không nghĩ ra thì cơ chế mới không cứu | "Riêng tư": lịch sử/thông báo chỉ hiện cho người có quyền, 0/4 và 1/4 | Thêm một lượt "đi qua từng trang hiện có và hỏi: trang này hiện gì của thứ mới?" vào ô reach; đo trên ≥ 2 tính năng |
| 3 | Vừa | Dòng `Not adding` là liệt kê, không phải câu hỏi | Chấm chặt "theo dõi" 3,2 so với 3,8 | Cho phép 2 khả năng đáng giá nhất thành câu hỏi có phương án, phần còn lại ở dòng liệt kê |
| 4 | Vừa | Agent vẫn phải viết lại danh sách ở khoảng 4/10 lượt | c3: 8 nhắc sớm + 3 chặn trên 26 lượt | Cho agent ghi số điểm vào tệp (`POINTS: n`) để tự đếm trước khi gửi |
| 5 | Vừa | Hai chỗ trong 6 điểm bị câu hỏi "app còn thiếu X" chiếm | 6/6 lượt "theo dõi" | Đây là đặc thù app thử (thiếu chỗ sửa hạn, đổi người dùng). Trên dự án thật cần đo lại |
| 6 | Vừa | Bộ đọc lệnh Bash vẫn là dò theo mẫu | Lỗ mới ở vòng 2 (ghi script rồi chạy) | Hook sau (PostToolUse, so trạng thái git của `src/`) là lưới an toàn thật; giữ nguyên |
| 7 | Thấp | Sửa lỗi luôn nạp skill (≈1.120 token) dù chỉ khai `NONE: other` | 6/6 lượt | Đưa câu "bug một đáp án đúng → khai NONE: other" vào lời nhắc đầu lượt; tốn thêm token mỗi tin nhắn, cần cân |
| 8 | Thấp | Sau vòng hỏi 2, câu đã được trả lời "ok" vẫn nằm ở "Assumed, not confirmed" | `full-half-approval-r1-c2` | Câu trả lời tự nhiên bị lẫn; không sửa bằng hook được |
| 9 | Chưa đo | Đề tiếng Việt, subagent, yêu cầu thứ hai trên vùng đã có spec, phiên tương tác | – | – |

## 6. Công cụ để lại

- `tools/v5run.py <tên lượt>… -j N`. Tên lượt: `<half|ctl|vague>-<tính năng>-rN-<bản>` (dừng ở danh sách đầu), `full-<half|ctl|vague>-<tính năng>-rN-<bản>`, `full-pin-rN-<bản>`, `chat-<a|b|c|d>-rN-<bản>`, `bugfix-rN-<bản>`, `refactor-rN-<bản>`. `<bản>` = hậu tố thư mục `plugin-<bản>`. Biến: `V5SPEND` (tên sổ chi của lô), `V5CAP` (trần tổng mọi sổ), `R2AGENTUSD` (trần mỗi lần gọi agent; lượt trọn cần 0,8), `R2NAT=1` (người dùng giả lập nói tự nhiên).
- Tính năng có đáp án: bộ phát triển `login, comments, export, delete, approval, timelog, watch`; bộ kiểm `import, private, search, reminder, holds` (**từ nay coi là đã dùng**; `private` có 2 điều ẩn dựa vào màn hình app không có).
- `tools/v5report.py <bản>…` (bảng theo ô), `tools/v5cost.py <bản>…` (số đo mỗi lượt), `tools/hooktest.sh` (63 ca).
- `apps/bookshelf/`: app thứ hai để kiểm ngoài TeamDesk (5 test, typecheck sạch).
- Lưu ý bộ chạy: lượt chỉ bị cắt khi ghi `src/`, hoặc khi ghi spec sau khi đã khai `NONE`. Cắt sớm hơn sẽ đếm oan lượt "viết spec nháp rồi mới hỏi" là không hỏi.

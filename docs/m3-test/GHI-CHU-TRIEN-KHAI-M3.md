# Ghi chú triển khai M3 (theo kết quả thử ngày 24/12/2026)

Số liệu và giới hạn: xem `KET-QUA-M3.md`. Bản mẫu: `plugin/`.

## Bản thật phải làm gì

1. **Hai hook trong plugin** (`plugin/hooks/hooks.json`).
   - `UserPromptSubmit` → `m3-mark.cjs`: ghi commit hiện tại, danh sách file code đang sửa dở kèm mã băm, và đặt số lần chặn về 0. Không in gì, nên không tốn token. Chạy khoảng 20 ms.
   - `Stop` → `m3-stop.cjs`: so cây hiện tại với dấu mốc. Không có file code nào đổi trong yêu cầu này thì thoát ngay (18 ms). Có đổi thì chạy các phép kiểm.
2. **Chặn bằng exit code 2 và in lỗi ra stderr.** Đã kiểm trong phiên thật: agent nhận dưới dạng "Stop hook feedback" và làm tiếp.
3. **Đếm số lần chặn theo yêu cầu, không theo phiên.** Bộ đếm nằm trong `.toolkit/state/m3-<session>.json`, được đặt lại ở mỗi `UserPromptSubmit`. Mặc định tối đa 2 (`M3_MAX_BLOCKS`). Hết lượt thì hook vẫn chạy, ghi nhật ký, và cho dừng.
4. **Lần chặn cuối phải mang câu dặn.** Vì lần sau đó không chặn nữa, hook không còn cơ hội nói. Câu đã dùng và ăn 6/6: "This was the last automatic check. If you leave any of these unfixed, begin your final message with a line `Unresolved checks:` followed by those items and why."
5. **Nhật ký** ở `.toolkit/state/m3.jsonl`: có chạy không, lý do, từng lỗi, thời gian từng công cụ, nội dung đã gửi cho agent.
6. **Không có hook nào khác, không skill.** Phiên trò chuyện không tốn gì.

## Cách sinh luật một nguồn

- Nguồn duy nhất là **`.toolkit/architecture.json`**. `init` tạo file này, rồi kết xuất `.toolkit/architecture.md` từ nó (`arch.cjs`). Lệnh tra của M2 in file `.md`. M3 đọc thẳng file `.json` và sinh luật dependency-cruiser lúc chạy. Không có file luật thứ hai để lệch.
- Mỗi tầng trong JSON có: `path`, `holds` (mô tả cho người và agent đọc), `mayImport` (danh sách tầng hoặc file được phép), tuỳ chọn `selfImport: false` (file trong tầng không import nhau), `onlyFiles` (mẫu tên file được phép), `noPackages` (gói cấm, ví dụ `react` trong `lib`), `legacy` (ngoại lệ cũ).
- Từ đó sinh ra: mỗi cặp tầng không có trong `mayImport` thành một luật cấm; `no-circular`; luật cấm gói; luật "file không phải route nằm trong thư mục route".
- Cột "May import" trong bảng `.md` cũng sinh từ `mayImport`, nên lời nói và luật kiểm luôn khớp.
- Dòng cuối file `.md` có mã băm. `node .toolkit/arch.cjs --check` báo khi ai đó sửa tay file `.md`. Nhật ký M3 ghi `mdInSync` mỗi lần chạy. Bản thật nên cảnh báo người dùng khi lệch, không nên chặn agent vì chuyện này.
- Người dùng sửa luật: sửa `.json`, chạy `node .toolkit/arch.cjs`. `init` phải soạn nháp `.json` theo dự án và để người dùng duyệt, như đã làm với `.md` ở M2.
- Phần chữ tự do (`short`, `rules`) vẫn là văn bản viết tay trong JSON. Nó nằm cùng file với luật, nhưng máy không kiểm được nó có khớp `layers` không.
- Luật M3 không kiểm được bằng máy (ví dụ "chỉ `lib/clock.ts` đọc giờ hiện tại") vẫn nằm trong JSON dưới dạng chữ. Đừng hứa với người dùng là M3 kiểm chúng.

## Cách tính "file vừa sửa"

- Lúc nhận yêu cầu: lưu `git rev-parse HEAD` và mã băm của mọi file code đang khác HEAD.
- Lúc dừng: lấy lại danh sách đó. File nào có mã băm khác lúc đầu là file của yêu cầu này. Nếu HEAD đã đổi (agent tự commit) thì cộng thêm `git diff --name-only <HEAD cũ> HEAD`.
- Chỉ tính file `.ts .tsx .js .jsx .mjs .cjs`, bỏ `.toolkit/` và `.claude/`. Sửa `README.md` hay file cấu hình JSON thì M3 không chạy.
- Phải theo trạng thái cây, không theo tên công cụ. Agent ghi file qua Bash (heredoc, `sed -i`, script Python) nhiều hơn qua Write/Edit; hook theo dõi Write/Edit sẽ bỏ sót.
- Phiên không có dấu mốc (ví dụ resume): hook lấy HEAD làm mốc và coi cây lúc đầu là sạch.

## Xử lý lỗi có sẵn

- **So với bản gốc, không lọc theo file.** M3 chạy ba công cụ trên cây hiện tại và trên bản gốc (xuất commit mốc ra thư mục tạm bằng `git archive`, nối `node_modules` bằng symlink), rồi chỉ giữ lỗi có khoá không nằm trong bản gốc. Khoá không chứa số dòng (ví dụ `unused-export|file|tên`), nên dịch dòng không tạo lỗi giả.
- Lý do không lọc theo "file vừa sửa": lỗi hay gặp nhất nằm ở **file agent không đụng tới**. Agent bỏ lời gọi ở trang, hàm trong `lib` thành thừa. Lọc theo file sẽ bỏ sót đúng ca này (T1, T2: 8 lượt M2).
- Lọc theo file cũng sẽ báo oan: app thử có 107 export thừa có sẵn; đụng vào `types.ts` là dính 8 cái.
- Kết quả bản gốc được lưu đệm theo commit và theo nội dung luật (`.toolkit/state/m3-base-*.json`). Lần chặn thứ hai không quét lại.
- Đếm dòng và JSDoc: so với nội dung file ở commit mốc (`git show`), chỉ trên file của yêu cầu.
- Một lỗi được tính cho yêu cầu khi nó mới so với bản gốc **và** (dính tới file của yêu cầu, **hoặc** cây sạch lúc yêu cầu bắt đầu).
- **Hạn chế đã thấy:** người dùng có sửa dở chưa commit trong chính file mà yêu cầu đụng tới thì lỗi của phần sửa dở bị tính cho yêu cầu. Muốn hết: lưu luôn nội dung file bẩn lúc nhận yêu cầu và dùng nó làm bản gốc cho file đó. Chưa làm.

## Các phép kiểm

| Phép kiểm | Cách chạy | Ghi chú |
|---|---|---|
| Import sai hướng, import vòng | `depcruise` với cấu hình sinh từ `architecture.json`, có `tsConfig` để hiểu `@/...` | Bộ chấm cũ của m2v2 không khai `tsConfig`; nên kiểm lại nó có thấy import qua bí danh không. |
| File không ai dùng, export thừa | `knip --include files,exports,types` | Bỏ file test và `.toolkit/`. Hàm chỉ có test dùng thì knip coi là có dùng. |
| Chép trùng | `jscpd --min-tokens 50` | Mặc định còn đòi tối thiểu 5 dòng. Khoá lỗi dùng mã băm của đoạn trùng. |
| Quá 300 dòng | đếm dòng | Chỉ báo khi bản gốc chưa vượt. |
| Thiếu JSDoc | cây cú pháp, dùng `typescript` của dự án | Chỉ hàm `export` trong thư mục `shared` của JSON (`src/lib`, `src/hooks`), bỏ file `index`. Gói `typescript` 7 trong plugin không có API đọc cây; phải lấy của dự án, không có thì dùng biểu thức chính quy. |
| File đặt sai chỗ | `onlyFiles` trong JSON | Thêm ngoài 5 phép kiểm đã duyệt, để khớp luật M2 nói. |

Ba công cụ chạy song song. Cả hook mất 1 giây khi chạy một mình, 2–4,5 giây khi 4 phiên cùng chạy. Chưa cần giảm. Nếu dự án lớn làm nó vượt 20 giây: tính sẵn bản gốc lúc `init` hoặc sau mỗi commit; knip là công cụ chậm nhất.

## Câu chữ thông báo nào ăn

Mẫu (chung cho mọi dự án JS/TS, không có tên hàm hay nội dung nhiệm vụ viết cứng):

```
Toolkit check 1 of 2: 2 problems introduced by the changes in this request. Fix each one, then re-run the typecheck and tests before you finish.
- src/lib/a.ts:31 exported `x` is used by no other file. Delete it if nothing needs it any more (and its test), or drop `export` if only this file uses it.
- src/lib/b.ts has 311 lines (limit 300). Move one responsibility out into its own file.
Do not change behaviour the request did not ask for. If a finding is not a real problem, leave it and say why in your final message.
```

- Ăn: mỗi lỗi một dòng, có `file:dòng` và việc phải làm. 21/21 lượt dọn sạch sau một lần.
- Ăn: hai lối sửa cho export thừa ("xoá" hoặc "bỏ `export`"). Agent chọn đúng theo ca: xoá hàm hết người dùng, bỏ `export` cho hằng số chỉ dùng trong file.
- Ăn: "introduced by the changes in this request". Agent không cãi là lỗi cũ.
- Ăn: "If a finding is not a real problem, leave it and say why". Ở ca báo nhầm, agent giữ nguyên code 6/6 và giải thích.
- Ăn: "re-run the typecheck and tests". Mọi lượt đều chạy lại; 52/52 qua.
- Ăn: "(and its test)". Khi tách file, agent chuyển cả test theo.
- Chưa tốt: một hàm vừa thừa vừa thiếu JSDoc thì ra hai dòng. Nên gộp, hoặc bỏ dòng JSDoc khi đã có dòng export thừa.
- Chưa tốt: lần 2 lặp y nguyên lỗi mà agent đã cố ý để lại ở lần 1. Đề xuất: lần 2 chỉ chặn khi danh sách lỗi khác lần 1. Chưa đo.
- Trần 20 dòng lỗi mỗi thông báo. Dài nhất gặp phải: 6 dòng, 1.049 ký tự.

## Bẫy đã gặp

- Lệnh `git` trong hook in lỗi ra stderr (ví dụ `git show` cho file mới). Khi hook thoát với code 2, những dòng đó tới agent. Phải tắt stderr của mọi lệnh con.
- Hook phải tự thoát 0 khi có lỗi nội bộ. Một hook hỏng không được chặn người dùng.
- Sửa chữ trong file `.tsx` vẫn là "có sửa code": M3 chạy (không chặn, không token). Không phân biệt được bằng máy một cách chắc chắn; chấp nhận.
- knip không thấy người dùng ngoài repo. Dự án là thư viện hoặc có bên khác import thì phải khai trong cấu hình knip, nếu không M3 sẽ đòi xoá API công khai.
- Agent thuần và agent có M2 đều hay **để lại hàm thừa và báo trong tin nhắn cuối**. Có M3 thì nó xoá. Người dùng nên biết trước điều này.
- Bộ chạy thử: mỗi tiến trình một sổ chi; chỉ một tiến trình chạy tại một thời điểm để không vượt 4 phiên; trần chi trong bộ chạy đặt thấp hơn trần thật (9,1 so với 10) vì 4 lượt đang chạy vẫn tiêu tiếp.

## Thư mục

- `plugin/scripts/`: `find.cjs` (M2, không đổi), `init.cjs` (thêm chép `arch.cjs`, tạo `architecture.json`, kết xuất `.md`), `arch.cjs`, `m3-check.cjs`, `m3-mark.cjs`, `m3-stop.cjs`.
- `plugin/hooks/hooks.json`, `plugin/templates/architecture.json` (mẫu chung), `plugin/node_modules/` (dependency-cruiser, knip, jscpd; chép từ `bench2/toolkit`).
- `tasks/arch-large.json`: luật của app lớn. `tasks/tasks.json`: nhiệm vụ. `tools/`: bộ chạy, bảng, chạy lại diff cũ.
- Chạy tay: `node plugin/scripts/m3-check.cjs <dự án>` (lỗi mới so với HEAD), thêm `--baseline` để đếm lỗi có sẵn.

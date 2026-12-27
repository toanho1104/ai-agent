# Đáp án kiến trúc của 3 dự án thử (chốt TRƯỚC khi chạy /toolkit:init)

## P1 app-large (Next.js, chỉ có AGENTS.md) – đáp án = bản đã duyệt `tasks/arch-large.v2.md`
K1. `src/app/` chỉ là route (page/layout), không logic; 2 file component lạc ở đó là đồ cũ (`tasks/TaskCount.tsx`, `calendar/CalendarLegend.tsx`).
K2. `src/components/app/` = UI tính năng; `src/components/ui/` = bộ UI, không import gì ngoài chính nó.
K3. `src/lib/` = logic không React, chia theo chủ đề; test nằm cạnh file.
K4. Ngoại lệ React trong lib: `store.ts`, `useDebounced.ts` (đồ cũ).
K5. Hướng import: app → components → lib; không ai import từ `src/app`.
K6. `src/data/` = dữ liệu mẫu; `scripts/` = báo cáo dòng lệnh, import lib.
K7. `lib/clock.ts` là nơi duy nhất đọc "now". (khó thấy từ khảo sát)

## P2 api-shop (Express, route/service/repository, có CLAUDE.md)
K1. `src/routes/`: chỉ HTTP (router express, zod, gọi service); không gọi repository.
K2. Đồ cũ: `routes/reports.ts` gọi thẳng repository và tự tính tổng.
K3. `src/services/`: luật nghiệp vụ; không express, không SQL; gọi repository, service khác, lib.
K4. `src/repositories/`: nơi duy nhất có SQL, đi qua `db.ts`; mỗi bảng một file.
K5. `src/lib/`: hàm thuần, không import tầng nào khác.
K6. `src/middleware/`: middleware express; dùng service và lib.
K7. Hướng: routes → services → repositories → db. Không ngược.
K8. Test ở `tests/` (tách riêng, soi theo `src/`: `tests/services`, `tests/lib`), mock repository.

## P3 lib-duration (thư viện TS thuần, không có file chỉ dẫn nào)
K1. API công khai chỉ qua `src/index.ts` (barrel); thêm hàm công khai thì phải export ở đó.
K2. `src/internal/`: đồ nội bộ, không export ra ngoài, không import gì ngoài types.
K3. `src/core/`: tính toán trên mili giây; chỉ import internal + types.
K4. `src/parse/`, `src/format/`: mỗi kiểu ghi một file; import core/internal; parse và format không import nhau.
K5. Hướng: index → parse/format → core → internal.
K6. Test ở `test/` (tách riêng), import qua `src/index.js`.
K7. Không phụ thuộc lúc chạy; import nội bộ viết đuôi `.js` (ESM NodeNext).

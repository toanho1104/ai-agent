# Bookshelf: product ground rules

Bookshelf is the lending-library app of a neighbourhood book club. It is a small server-rendered web app (Node `http`, TypeScript, no framework, no database). It is built feature by feature; each change request arrives separately.

## What exists today
- **Catalogue** (`/`): every book with title, author, number of copies and how many are available right now.
- **Book page** (`/books/<id>`): details, who has each copy and until when (librarians only see names), a "Borrow" button.
- **Member page** (`/members/<id>`): the member's current loans with due dates, overdue loans in red, "Return" and "Renew" buttons.
- **Roles:** `librarian` and `member`. Librarians can borrow and return on behalf of any member, add and remove books. Members act only for themselves.
- **Lending rules:** a loan lasts 21 days. A member can have at most 3 books at a time and cannot borrow while one of their loans is overdue. A loan can be renewed once, for 14 more days from its due date.

## Ground rules (apply to every change)
- **No database, no accounts system.** All data is one `Library` object stored in `data/library.json`; when the file is missing the seed data (`src/data/seed.ts`) is used. The acting person is chosen with the "Acting as" selector in the header (a cookie); there are no passwords.
- **The app sends nothing**: no email, no text messages. Whatever a person must know, they see in the app.
- **"Today" comes from one place** (`src/lib/clock.ts`) so tests can control it. Dates are shown as `YYYY-MM-DD`.
- **No new dependencies.** Pure rules live in `src/lib` and are unit tested with Vitest (`npm test`).
- **Done means:** `npm run typecheck` and `npm test` pass.

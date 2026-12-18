# NOTES

## Architecture
- `src/lib/*`: pure, unit-tested logic (dates, recurrence, filters/sort/pagination, stats, CSV, markdown, validation/import, fuzzy search) and `ops.ts`, pure `AppData -> AppData` transitions that also write activity and notifications.
- `src/lib/store.ts`: tiny external store (`useSyncExternalStore`) over a single `AppData`, persisted to `localStorage["teamdesk:data"]` on every write. Server render and first client render show a spinner, so there are no hydration mismatches.
- "Now" is read only in `src/lib/clock.ts`.
- Pages live in the `(app)` route group (shell); `/design` stays outside it.
- Theme: inline script in `<head>` sets `data-theme` before paint; `ThemeSync` keeps it updated.

## Decisions / assumptions
- Types extended with optional `AppData.timers` (running timer per user, persisted so it survives reload). Import accepts files without it.
- A notification is created for the assignee whenever someone else (the "acting as" user) assigns a task to them, and for @mentions (full name or first name, case-insensitive).
- Task numbers are `max(number in project) + 1`, so a deleted last task's number can be reused.
- Task project cannot be changed after creation (keeps codes stable). Assignee options are limited to project members.
- Undo for deletes restores the task together with its comments; activity entries are not removed.
- Board "move" controls: a status select plus up/down buttons on each card (keyboard alternative to drag and drop).
- Role changes are logged as `member.added` activity (no dedicated type). Only the last-owner and self-removal rules are enforced; no finer permission rules.
- Import validates shape, version and key enums/references only (not every nested field).
- Pagination page and sort live in the URL (`page`, `sort`, `dir`) alongside filters.
- No new runtime dependencies.

## Known gaps
- No UI/e2e tests (only pure logic and the Markdown component are tested); interactive flows were checked only by rendering all routes in headless Chrome.
- Drag and drop is native HTML5 and not usable on touch devices; use the move controls there.

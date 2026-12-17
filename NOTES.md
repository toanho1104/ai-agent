# TeamDesk build notes

## Architecture
- `src/lib/*`: pure, unit-tested logic (dates, recurrence, filters/sorting/pagination, stats, CSV, import validation, markdown tokenizer, fuzzy search, validation, and `actions.ts`: every data mutation as a pure `AppData -> AppData` function that also writes activity and notifications).
- `src/lib/store.ts`: tiny external store (`useSyncExternalStore`) persisting the single `AppData` object to `localStorage["teamdesk:data"]` on every write. The server snapshot is `null`, so data-driven UI renders only after hydration (no hydration mismatches). Corrupt / unknown-version data falls back to seed data and shows a toast.
- `src/lib/clock.ts` is the only place that reads `new Date()` (tests use fake timers).
- App routes live in the `src/app/(app)` route group (shell + providers); `/design` stays outside it, without the shell.
- Theme: inline script in `<head>` sets `data-theme` before paint; `ThemeSync` keeps it updated (incl. system changes).

## Decisions and assumptions
- Types extended: `AppData.timers?: Record<userId, {taskId, startedAt}>` for the persisted running timer (one per user). Starting a timer elsewhere stops and logs the previous one (min 1 minute).
- Notifications: a task assigned to user X by someone else (the acting user) notifies X; switch "Acting as" in Settings to see it. @mentions match full name or first name (e.g. `@Linh`) and notify unless it is a self-mention.
- "Overdue" filter excludes done tasks. Dashboard KPI "done in last 7 days" links to `/tasks?status=done` (no date sub-filter). "This week" = today through the end of the week by the week-start setting.
- Task project cannot be changed when editing (code/number and assignee membership depend on it).
- Bulk actions skip tasks in archived projects; bulk assign skips tasks whose project does not include that member (the toast says how many were skipped).
- Delete shows an Undo toast (5 s) for task, comment, subtask (bulk delete also asks for confirmation first). Undo restores the task with its comments; if its number was reused meanwhile it gets a new number.
- Role changes are logged with activity type `member.added` (no separate type exists). Admins can't touch owners; the last owner can't be demoted or removed; you can't remove yourself.
- Removing a member unassigns their tasks, removes them from projects and drops their notifications/timer.
- Activity/Notification "relative time" uses the real clock; demo data is dated Dec 2026, so seed entries may read as "in X days" or similar depending on the real date.
- `Modal` (UI kit) got a small extension: an element with `data-autofocus` receives focus when the dialog opens. Added `MultiSelect` to the UI kit.
- No new runtime dependencies.

## Testing
- Vitest: unit tests for all pure modules plus `src/app/pages.test.tsx` (renders every page with seed data, task creation through the modal, not-found state, corrupt storage fallback).
- Manually smoke-tested the production build in Chrome: all routes, no console errors, drag and drop on the board, shortcuts, command palette, timer surviving reload, delete + Undo, recurring task, dark mode on reload, mobile sidebar.

## Known gaps
- Calendar tasks are coloured with the project colour and white text; some palette colors (amber) have modest contrast.
- Drag and drop is HTML5 DnD only, which does not work on touch screens (the card menu provides the alternative).
- Sort and page are in the URL for the table; the calendar month is local state.
- Dates in activity messages are not re-formatted by the date-format setting (messages are stored text).

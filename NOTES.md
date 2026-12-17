# TeamDesk notes

## Architecture
- `src/lib/*`: pure, unit-tested logic (dates, recurrence, filters/sort/pagination, stats, CSV, markdown, fuzzy search, import validation, form validation, and `actions.ts` with every data mutation as a pure `(data, args, ctx) => data` function). Tests in `src/lib/lib.test.ts`.
- `src/lib/store.ts`: external store over `localStorage["teamdesk:data"]`, read with `useSyncExternalStore` (server snapshot is `null`, so data-dependent UI renders client-only after a spinner and there are no hydration mismatches). Writes persist immediately. Corrupt, unknown-version or invalid data falls back to seed data and shows a toast.
- The real clock is read only in `src/lib/dates.ts` (`now()`).
- Routes live in `src/app/(app)` (shell layout); `/design` stays outside the shell. Page UIs are in `src/components/pages`, shared app components in `src/components/app`; the new shared `MultiSelect` is in `src/components/ui`.
- Theme: inline script in `<head>` sets `data-theme` before paint; `ThemeSync` keeps it current (including OS changes for "system").

## Decisions and assumptions
- `AppData` got an optional `timers` array (running timers, one per user) so a timer survives reload. Import accepts files without it.
- "Notification when assigned": created for the assignee whenever someone else assigns them (visible when acting as that user).
- Mentions match `@First` or `@First Last` (case-insensitive) against member names.
- "Done in the last 7 days" = completed today or in the previous 6 days (local dates). Member hours use time-entry start times in the last 7/30 x 24h.
- "This week" (filters) uses the configured week start; My tasks "This week" is the remainder of the week after today.
- Starting a timer while another runs stops and logs the previous one.
- Undo restores the specific deleted item (task + its comments, comment at its index, subtask at its index), not a full snapshot.
- Board filters apply per column; dropping into a filtered column maps the visible position to the full column order.
- Task detail is read-only for tasks in archived projects.
- Due-date inputs use the browser's native date picker (display follows browser locale); all dates rendered as text use the configured date format.
- No new runtime dependencies.

## Known gaps
- No component/UI tests (pure-logic tests only). UI was smoke-tested in a browser: all routes, task creation, palette, drag and drop, corrupt-data recovery.
- The provided seed puts all tasks of a project in one status, so the demo board looks lopsided.
- Cross-tab sync is basic (a storage event replaces the state).

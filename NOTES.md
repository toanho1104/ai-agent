# TeamDesk notes

## Structure
- `src/lib/*`: pure, unit-tested logic (dates, filters, stats, csv, markdown, fuzzy, validate, actions). `actions.ts` holds every state transition over `AppData`.
- `src/lib/store.ts`: external store over `localStorage` (`teamdesk:data`), read via `useSyncExternalStore`. `clock.ts` is the only place that reads the real clock.
- `src/components/app/*`: shell, palette, task/project modals, filter bar. Pages are client components; the shell renders a spinner until data loads on the client (no hydration mismatch).

## Decisions
- `AppData.timers` (optional) stores running timers so they survive reload; `member.updated` activity type added. Old exports without `timers` still import.
- Assignment notification goes to the assignee whenever the actor differs from the assignee (so it shows when "acting as" that user).
- Mentions match `@Full Name` or `@First` (case-insensitive); the author is never notified.
- Filters (text, status, priority, assignee, labels, project, due) live in the URL; table sort/page too (`sort`, `dir`, `page`). Label filter is "any of".
- "Done in last 7 days" = today and the 6 previous days. Logged hours use entry `startedAt` vs real now.
- Archived projects: no new tasks, board disabled, task detail rendered read-only (`<fieldset disabled>`).
- Bulk assign skips tasks whose project the assignee isn't a member of; bulk edits skip archived projects. Bulk delete confirms; it has no Undo (confirmation instead).
- Theme: inline script in `<head>` sets `data-theme` before paint; the shell keeps it in sync (and follows system changes).
- No new dependencies.

## Known gaps
- No browser/E2E testing was done (only unit tests plus jsdom render smoke tests of every page); drag-and-drop is untested in a real browser.
- Corrupt-data fallback toast and multi-tab sync are implemented but not unit tested.
- The calendar shows all tasks (including done ones, struck through); subtask "reorder" is up/down buttons only.
- Seed notifications/activity stay as-is; relative times use the real clock.

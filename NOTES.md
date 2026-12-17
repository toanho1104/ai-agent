# NOTES

## Architecture
- `src/lib/*`: pure, unit-tested logic (dates, recurrence, filters/sort/pagination, stats, CSV, markdown, fuzzy search, validation/import, pure state transitions in `actions.ts`).
- `src/lib/store.ts`: one `AppData` object in `localStorage` (`teamdesk:data`), exposed through `useSyncExternalStore` (server snapshot is `null`, so no hydration mismatch; pages render once data is loaded on the client). Corrupt/unknown-version data falls back to seed and shows a toast.
- The real clock is read only in `src/lib/clock.ts` (`now()`).
- `src/app/(app)/*` holds all routes using the shell; `/design` stays outside the shell.

## Decisions / assumptions
- Types extended: `Project.nextTaskNumber` (keeps task codes unique after deletes) and `AppData.timers` (running timers, persisted so they survive reloads; one per user, starting another stops the previous one and logs its time).
- Notifications are stored per user; assigning a task to someone other than the acting user notifies the assignee (switch "Acting as" in Settings to see them). @mentions match first name or full name.
- Archived projects: tasks are read-only (detail page disabled, no new tasks, board disabled, bulk actions skip them).
- A task cannot change project when edited (its code would change). Bulk "set assignee" skips tasks whose project the user is not a member of and reports it.
- "Last 7 days" = today and the 6 days before. Timer stop logs at least 1 minute.
- Filters, sort and page are kept in the URL query string. Board filters ignore the project filter.
- Theme: inline script in the root layout sets `data-theme` before paint; "system" is resolved in JS.
- No new runtime dependencies.

## Known gaps
- No automated UI/E2E tests (only pure logic + store tests); every route was smoke-tested by rendering it in headless Chrome against `next start`.
- Multi-tab sync of localStorage is not implemented.
- Drag and drop is mouse-only (native HTML5 DnD); the keyboard alternative is the up/down buttons and "Move to…" menu on each card.

# TeamDesk notes

## Architecture
- All data is one `AppData` object in `localStorage` (`teamdesk:data`), held in a tiny external store (`src/lib/store.ts`, read with `useSyncExternalStore`). The server snapshot is `null`, so every page renders a spinner first and data-dependent UI only on the client (no hydration mismatch).
- Pure logic lives in `src/lib` (dates, filters, stats, recurrence, markdown, csv, import validation, search, mutations, task form validation) and has Vitest tests. UI tests were not written.
- "Now" is read only through `src/lib/clock.ts` (`now()`); tests can override it with `setNowForTests`.
- `AppData` got an optional `timers` array (running timers, one per user) so the timer survives reload. Import still accepts files without it.
- Pages are client components using `useParams`/`useSearchParams`; the shell is wrapped in `Suspense` because the project uses Cache Components.
- Theme: inline script in `<head>` sets `data-theme` before paint from the stored settings; the shell keeps it in sync (including `system` changes).
- Markdown is tokenized to a tree and rendered as React nodes, never as HTML; only http(s), mailto, and relative links render as links.

## Decisions / assumptions
- `@Name` matches a user's full name or first name, case-insensitive. Mentions notify everyone mentioned except the author.
- Assignment notifications go to the assignee when the actor (current user) is someone else.
- Archived projects: no new tasks (modal lists only active projects, buttons disabled), board has no drag/move controls, task detail fields are read-only.
- Timer: starting a timer while another is running stops and logs the first. Stopped timers log at least 1 minute.
- Multi-select filters use toggle chips (status, priority, label) instead of dropdowns.
- Board filters apply to what is shown; moving a card in a filtered column positions it relative to the full column order, so it may land in a slightly different visual slot.
- Bulk assignee/label/status changes skip tasks in archived projects; bulk assignee skips tasks whose project does not include that user.
- Role changes are logged as `member.added` activity (no dedicated type in `ActivityType`).
- "Done in last 7 days" KPI links to the `status=done` filter (the table has no completed-date filter).
- Removing a member also removes their notifications and running timer.
- Toast Undo for deleted tasks restores the task, its comments and its timers (not the activity entry).

## Known gaps
- No UI/component tests and no real end-to-end test; pages were smoke-checked by loading each route in headless Chrome against the production build (no console errors).
- Drag and drop is native HTML5 DnD (no touch support); the keyboard/menu alternative covers touch.
- No new runtime dependencies were added.

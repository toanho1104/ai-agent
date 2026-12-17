# NOTES

## Decisions
- **Architecture:** pure TypeScript core in `src/lib` (mutations, filters, stats, recurrence, markdown, csv, validation/import, storage, fuzzy, shortcuts), a small external store in `src/store` (`useSyncExternalStore`, server snapshot `null`, persists to `localStorage["teamdesk:data"]` on every write), thin client views in `src/components`. Pages are server components that render a client view inside `<Suspense>` (the project uses `cacheComponents`), ids come from `useParams()`.
- **No new runtime dependencies.** Charts, icons, DnD, markdown and CSV are hand-written.
- **Clock:** `src/lib/clock.ts` is the only place that reads the real time (`now()`, `today()`, `setNow()` for tests).
- **Types:** extended additively with `RunningTimer` and optional `AppData.timers` (one running timer per user; persists across reloads).
- **Theme:** inline script in the root layout sets `data-theme` from stored settings before paint; `ThemeApplier` keeps it in sync and follows the OS in "system" mode.
- **Notifications:** a task assigned to a user by someone else notifies the assignee; `@Name` mentions (full name or first name, case-insensitive) notify project members other than the author.
- **Members:** only owners/admins can add, change roles and remove; there is always at least one owner; you can't remove yourself. Removing a member unassigns their tasks and drops them from projects.
- **Archived projects:** read-only at the data layer. Task/subtask/comment/time writes and timer starts throw "Project is archived and read-only" (restore* for undo and stopTimer stay allowed); bulk actions in the table skip such tasks and toast the count. Assignees must be members of the task's project (also enforced in `updateTask`).
- **Activity:** subtask, comment-delete, time-entry, timer-stop, role and profile changes are logged (`comment.deleted`, `member.updated` added to `ActivityType`).
- **Undo:** delete task/subtask/comment keep exact restore data (positions, comments, timers) and restore it from the 5s toast.
- **Filters:** URL query (`q,status,priority,assignee,label,project,due,completed`); the table also keeps `sort`, `dir`, `page` in the URL. The "Done in last 7 days" KPI links to `status=done&completed=7d`.
- **Import:** validated strictly (version, shapes, enums, unique ids, references). Anything invalid changes nothing.
- **Process:** built via superpowers flow (design doc, plan, subagent-driven tasks with per-task review). Artifacts in `docs/superpowers/`.

## Assumptions / known gaps
- The demo seed puts every non-archived task in `in_progress` (and only medium/urgent priorities). `src/data/seed.ts` is provided and left untouched, so the board shows one populated column and "done this week" is 0 on first load.
- Drag and drop uses native HTML5 events; the pure drop-index logic is unit-tested but pointer DnD itself is not covered by automated tests. The keyboard "Move" menu is.
- Activity absolute timestamps use `Intl.DateTimeFormat` (the date-format setting only covers date-only values).
- No import size cap; the browser will parse whatever file is selected.
- Reports and Activity filters are local state, not URL-backed.
- `Toast.tsx` (provided kit) reads `Date.now()` for toast ids; left as is.

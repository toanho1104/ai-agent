# TeamDesk build notes

## Architecture
- `src/lib/*`: pure, unit-tested logic (dates, filters/sort/pagination, stats, CSV, markdown, fuzzy search, validation, import validation, storage, and `ops.ts` with every data mutation as `(AppData) => AppData`).
- `src/lib/store.ts`: external store over `localStorage` (`teamdesk:data`), read with `useSyncExternalStore` (server snapshot is `null`, so data-dependent UI renders only on the client; no hydration mismatch). Writes persist immediately. Corrupt or unknown-version data falls back to seed data and shows a toast.
- `src/lib/clock.ts` is the only place that reads `new Date()`.
- `src/components/AppProvider.tsx`: context with `data`, current user, `today` and an `actions` object (wraps ops, toasts, Undo). `components/app/ui-context.tsx` owns dialogs (task/project forms, confirm), command palette and global shortcuts.
- App routes live in the `(app)` route group (shell); `/design` stays outside it.

## Decisions and assumptions
- `AppData` got an optional `timers` array (running timers, one per user) so a timer survives reloads; export/import accept files without it.
- Assignment notifications: whenever a task is assigned to a user who is not the actor, that user gets a notification (visible when acting as them in Settings).
- "Done in the last 7 days" = completed today or in the 6 days before. Overdue = due before today and not done.
- Recurrence copy is created on any transition to done (form, detail page, board, bulk). The original keeps its recurrence setting.
- Task numbers are `max(number in project) + 1` (a number can be reused if the newest task was deleted).
- Mentions match `@FirstName` or `@Full Name` (case-insensitive) against team members.
- Task project cannot be changed after creation (it would change the code). Assignee choices are limited to project members; bulk assignee change allows any user.
- Archived projects: no new tasks, board disabled, task detail read-only, bulk actions skip their tasks.
- Native `<input type="date">` is used for date entry, so the picker follows the browser locale; every displayed date uses the configured format.
- Filter chips (multi-select) are toggle buttons rather than a dropdown. Text filter is debounced (250 ms) before it hits the URL.
- Shortcuts are ignored while a dialog is open. The palette uses `<dialog>` via the kit `Modal`; the kit's `Modal` gained support for a `data-autofocus` element.
- No new runtime dependencies.

## Known gaps
- No UI (component) tests, only unit tests for the pure modules. Verified manually with headless Chrome (all routes load without console errors; DnD, keyboard moves, palette, timer persistence, theme persistence checked).
- Switching "Acting as" does not re-check permissions beyond the Team page (owners/admins manage members).
- Cross-tab sync only via the `storage` event (last write wins).

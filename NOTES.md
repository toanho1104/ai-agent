# NOTES

## Decisions
- Architecture: pure TS in `src/lib` (unit tested), `useSyncExternalStore` store over `localStorage["teamdesk:data"]`, thin client views under server pages. Root layout wraps children in `<Suspense>` (needed by `cacheComponents`). Data renders client-only (server snapshot is `null`), so no hydration mismatch.
- Clock: only `src/lib/clock.ts` reads `new Date()` (`now()`/`setNow()`); `dates.ts` builds dates from arguments only.
- Types extended: `AppData.timers`, `AppData.nextNumber` (task numbers are never reused after delete), `Task.recurredAt`, ActivityType `comment.deleted`, `member.role`.
- Notifications: created for the assignee when assigner ≠ assignee, and for @mentions (any member except the author). Mention syntax: `@FirstName` or `@Full Name`.
- Starting a timer stops the user's other running timer and logs its minutes. Manual entries are stored at 12:00Z of the chosen date.
- Delete (task/comment/subtask) returns a `restore` closure used by the 5s Undo toast.
- Project key is editable; task codes are derived from it, so they change with it.
- Members with role `member` can't add/remove members or change roles; there is always one owner; nobody removes themselves.
- No runtime dependencies were added.

## Known gaps
- Never exercised in a real browser by me: drag-and-drop, popovers (native `<details>`, don't close on outside click), mobile overlay and dark-mode contrast were verified by code reading and build only. UI tests are limited to a few smoke tests.
- Calendar ignores project filters.
- Notifications for deleted tasks still link to a not-found page.
- Process: superpowers workflow was followed (design doc, plan, subagent-driven execution, whole-branch review). Per-task reviews were run only for Task 1; later tasks were covered by the whole-branch review.

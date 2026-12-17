# TeamDesk design (decided autonomously; unattended run)

## Intent
Build all 30 SPEC.md features as a client-only app on the provided design system, types and seed.

## Goals / non-goals
Goals: every feature in SPEC.md; pure logic unit-tested; typecheck/lint/test/build green.
Non-goals: backend, auth, new runtime deps, UI tests beyond a few smoke tests.

## Approaches considered
1. **Pure-function mutations + external store (chosen).** `src/lib/*` plain TS modules (`(AppData, args) => AppData`) tested with Vitest; a tiny `useSyncExternalStore` store over localStorage; thin client views.
2. React Context + useReducer. Same purity, but needs a provider re-render model and is harder to read from non-React code (timer, shortcuts). Rejected.
3. Zustand etc. Needs a dependency. Rejected.

## Architecture
- `next.config` has `cacheComponents: true`: root layout wraps `children` in `<Suspense>`; every page is a tiny server component rendering a `"use client"` view; dynamic routes read ids via `useParams()`; filters via `useSearchParams()`.
- Store (`src/lib/store.ts`): module singleton, key `teamdesk:data`, `getServerSnapshot = null` so first render is a loading state (no hydration mismatch). Corrupt/unknown version -> seed + `loadError` flag -> toast. Every `update(fn)` persists synchronously.
- Clock: `src/lib/clock.ts` `now()` is the only `new Date()` reader; tests override via `setNow`.
- Mutations (`src/lib/mutations.ts`) take `(data, actorId, args)` and append `Activity` + `Notification` entries; return new AppData.
- Types extended: `AppData.timers?: {userId, taskId, startedAt}[]` (one per user; survives reload).
- Dates: stored as ISO; displayed via `formatDate(iso, settings.dateFormat)`. "Today" = local date of `now()`.
- Theme: inline head script sets `data-theme` from localStorage before paint; `<html suppressHydrationWarning>`.
- Undo: delete removes item(s); toast action restores the captured snapshot at same position.
- Task modal: one global `TaskModalProvider` (`openTaskModal({taskId?, projectId?, dueDate?, status?})`).
- Subtask reorder: up/down buttons. Board: native DnD + per-card move menu buttons.
- Recurrence: on transition to `done` in `updateTask`/`setStatus`, `recur.ts` creates the copy.
- Mention: `@FirstName` or `@Full Name` matched case-insensitively against member names; notify (not self).
- Markdown: `parseMarkdown(text)` -> token tree rendered by React elements (never innerHTML); links only `http(s):`/`mailto:`.
- Import: `validateImport(json)` -> `{ok, data, counts}|{ok:false, errors}` (checks version 1, arrays, ids referential basics).

## Decisions on gaps (also in NOTES.md)
- Notification for assignment only when assignee === current user and actor differs: since actor == current user always, assignment by "someone else" is modeled as: when acting as X assigns a task to Y, a notification for Y is stored; the bell shows those for the current user. So notifications are created for any assignee != actor.
- "Active projects" = status active. Done last 7 days uses `completedAt`.
- Week = weekStartsOn-based calendar week containing today.
- Time-entry minutes of running timers are added on stop.

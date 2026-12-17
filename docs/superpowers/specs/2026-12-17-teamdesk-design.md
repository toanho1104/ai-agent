# TeamDesk design

## Intent
Build the 30-feature TeamDesk app in SPEC.md as a fully client-side Next.js 16 app (App Router, cacheComponents on). A small team gets tasks, projects, boards, reports with no backend. All state lives in one `AppData` in `localStorage["teamdesk:data"]`.

## Goals / non-goals / anti-goals
- Goals: every SPEC feature; pure logic in tested TS modules; DESIGN.md tokens and the existing UI kit; typecheck, lint, test, build all green.
- Non-goals: server persistence, auth, i18n, new runtime deps, drag-and-drop libraries, chart libraries.
- Anti-goals: hydration errors, theme flash, raw HTML injection, hex colors in components, UI logic that is untestable because it lives in components.

## Constraints discovered
- Next 16 with `cacheComponents: true`: pages stay thin server components that render a client component inside `<Suspense>`. Dynamic routes read ids with `useParams()` in client components (no `params` prop, so no `generateStaticParams` is needed). `useSearchParams` always sits under Suspense.
- "Today" for the demo is 2026-12-17, but "now" comes from the real clock via a single `now()` in `src/lib/clock.ts`, so tests can override it.

## Approaches considered
1. **Pure core + external store (chosen).** Pure functions `(AppData, input) => AppData` in `src/lib/*` (mutations, filters, stats, recurrence, csv, markdown, import validation). A tiny store (`useSyncExternalStore`) wraps them, persists on each write, and exposes hooks. UI components are thin. Best testability, no context re-render storms, SSR snapshot is `null` so first render is a loading-safe skeleton.
2. React context + `useReducer`. Similar, but persistence in effects risks lost writes and lagging persistence.
3. Zustand or similar. Rejected: a new dependency with no clear need.

## Architecture
- `src/lib/`: `clock`, `dates` (format, add days or months with clamp, week start, relative time), `ids`, `recurrence`, `mutations` (all domain writes, each appends Activity and Notifications), `filters` (parse and serialize URL query, filter, sort, paginate), `stats` (KPIs, 14-day series, reports, member hours), `csv`, `markdown` (parses to an AST that React renders as elements; never `dangerouslySetInnerHTML`), `validate` (import schema and version check, forms), `fuzzy`, `storage` (load, save, corrupt fallback).
- `src/store/`: `store.ts` (external store, load once on client, `dispatch(fn)`), `hooks.ts` (`useData`, `useCurrentUser`, `useActions`).
- `src/components/`: `shell/` (Sidebar, TopBar, CommandPalette, ShortcutsHelp, Notifications, TimerChip, ThemeToggle), `task/` (TaskForm modal, TaskCard, TaskFilters, SubtaskList, Comments, TimeTracker), `project/`, `charts/`, plus a few new shared kit parts in `ui/` (DropdownMenu or Popover, ConfirmDialog).
- Routes are thin pages that render `<Suspense><XView/></Suspense>`. The shell lives in a route group `(app)` so `/design` stays shell-free.
- Theme: an inline script in `<head>` reads `teamdesk:data` and sets `data-theme` before paint; `ThemeApplier` keeps it in sync and follows `prefers-color-scheme` for "system".
- Timer: `AppData.timers?: RunningTimer[]` (optional extension; one per user), so it persists and survives reload. Stopping creates a `TimeEntry`.
- Modals (task form, command palette, confirm) are opened through a small UI-state store (`openTaskForm({projectId?, dueDate?, taskId?})`) so the `n` shortcut, board "+" and calendar days share one modal.

## Decisions (my calls, unattended)
- Current user = `settings.currentUserId`; "assigned by someone else" notification fires when assignee equals current user and actor differs, and also when the acting user assigns another user (notification goes to the assignee, which is how teammates see it after switching).
- Mentions match `@FirstName` or `@Full Name` case-insensitively among project members (seed uses `@Linh`).
- Week start affects calendar and "this week" (the week containing today).
- Due range "this week" = the week containing today by the week-start setting.
- Deleting a user from a project is out of scope; removing a team member unassigns tasks and removes them from projects.
- Notifications for deleted members are dropped.

## Testing
Vitest unit tests (TDD) for every pure module, plus a few component tests for the markdown renderer and store persistence. No e2e.

## Left to the builder
Visual polish details and exact icon glyphs (inline SVG, no icon lib).

## Score: 85/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 59/60; only the KPI links point to views that don't match the card |
| Correctness | 16/20 | Pure transitions; bugs in recurrence, undo and nested import checks |
| Security & robustness | 8/10 | No HTML injection, link allowlist, storage validated with backup; nested arrays unchecked |
| Design-system adherence | 9/10 | UI kit and tokens throughout; 1 raw hex, 4 palette classes; dark mode tokenized, no flash |
| Accessibility | 8/10 | Native dialogs, combobox palette, board move buttons, sr-only chart table |
| Tests | 7/10 | 70/70 pass, real behaviour; no UI tests; sort and fuzzy untested |
| Architecture | 8/10 | Clean lib/state/features split, small files; NOTES.md missing |

typecheck clean, lint clean, `npm test`: 11 files, 70 passed, 0 failed.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | Shell | 2 | AppShell.tsx (drawer below md), Sidebar aria-current |
| 2 | Theme | 2 | layout.tsx:19 pre-paint script; ThemeSync; TopBar toggle |
| 3 | Palette | 2 | CommandPalette.tsx fuzzy tasks, projects and actions; arrows, Enter, Esc |
| 4 | Shortcuts | 2 | AppProviders.tsx:82-121 |
| 5 | KPIs | 1 | DashboardView.tsx:42-45: links don't match the counts |
| 6 | Chart | 2 | CompletionChart.tsx role=img, sr-only table |
| 7 | Upcoming/recent | 2 | DashboardView.tsx:28-35 |
| 8 | Project list | 2 | ProjectsView.tsx tabs, avatars, progress |
| 9 | Project CRUD/archive | 2 | ProjectFormModal, validate.ts:37, actions.ts:41 |
| 10 | Overview | 2 | ProjectOverview.tsx |
| 11 | Task modal | 2 | TaskFormModal.tsx, actions.ts:61 nextNumber |
| 12 | Task detail | 2 | TaskProperties/TextFields inline; MissingItem |
| 13 | Subtasks | 2 | TaskSubtasks.tsx; BoardCard.tsx:78 |
| 14 | Comments/markdown | 2 | markdown.ts AST, Markdown.tsx; actions.ts:293 mentions |
| 15 | Undo | 2 | Task, comment and subtask toasts (5s) |
| 16 | Recurring | 2 | recurrence.ts, dates.ts:30 clamp |
| 17 | Time | 2 | start/stop/logTime; RunningTimer.tsx |
| 18 | Kanban | 2 | BoardView.tsx native DnD; move buttons |
| 19 | Table | 2 | TaskTable.tsx sort, aria-sort, 20 per page |
| 20 | Filters | 2 | filters.ts URL round-trip; Clear; empty states |
| 21 | Bulk | 2 | TasksBulkBar.tsx |
| 22 | My tasks | 2 | MyTasksView.tsx buckets, Mark done |
| 23 | Calendar | 2 | CalendarView.tsx week start, +N more, click a day |
| 24 | Team | 2 | admin.ts:157-205 guards |
| 25 | Activity | 2 | ActivityView.tsx filters, relative times |
| 26 | Notifications | 2 | NotificationsMenu.tsx; recipients() leaves out the actor |
| 27 | Reports | 2 | ReportsView.tsx; csv.ts RFC 4180 |
| 28 | Labels | 2 | LabelsView/LabelRow, usage count in the confirm |
| 29 | Data | 2 | DataView.tsx preview, confirm, reset |
| 30 | Settings | 2 | SettingsView.tsx |

## Top bugs
1. **Bad nested import data can crash every load.** validate.ts:207 only checks `Array.isArray(subtasks/timeEntries)`. An import with `subtasks:[null]` is saved, BoardCard.tsx:39 (`s.done`) throws, and initStore accepts the same data on every reload. Activity `type` is unchecked too (ActivityView.tsx:117 label is undefined).
2. **Recurring tasks duplicate.** actions.ts:170 creates a copy on every transition to done, so Done → To do → Done makes two next occurrences.
3. **Task undo isn't a full restore.** deleteTask drops the task's running timer (actions.ts:211); restoreTask never brings it back.
4. **Subtask undo clobbers later edits.** restoreSubtasks (actions.ts:380) writes back the whole old array, reverting toggles or renames made within the 5s window.
5. **KPI counts don't match their links.** Open and Overdue count only active projects (DashboardView.tsx:22), but the linked `/tasks` views include archived ones. "Done 7d" links to all done tasks.
6. **Board up/down with a filter.** BoardView.tsx:93 uses positions in the full column, so "Move up" can swap the card with a hidden one and nothing visibly changes.
7. **Tooltip shows the UTC day.** people.tsx:74 uses `iso.slice(0,10)`, which is the wrong local day for late-evening entries in UTC+ timezones.
8. **Archived-project tasks offer actions that always fail.** My tasks and Dashboard list them, so "Mark done" only shows an error toast (MyTasksView.tsx:33). Re-picking the same import file doesn't fire onChange (DataView.tsx:33).

## Strengths
- Pure, immutable action layer (`lib/actions.ts`, `lib/admin.ts`) with a single commit path (`useRun`). Errors become toasts, and "now" comes from `lib/clock.ts`.
- Markdown is parsed to an AST and rendered as React elements, with a safeHref allowlist. The only `dangerouslySetInnerHTML` is the static theme script.
- Corrupt storage is backed up, replaced with seed data and reported in a toast. The store uses `useSyncExternalStore` with a null server snapshot and syncs across tabs.
- Accessibility is above average: native dialogs, a keyboard path on the board, aria-current, and overdue marked with sr-only text as well as color.
- Small components (no feature file over 210 lines) and a derived Workspace memo.

## Weaknesses
- NOTES.md (required) is missing, and README.md is the create-next-app boilerplate.
- Shallow nested validation in import and storage loading; duplicate ids are not checked.
- No UI tests; sort.ts and fuzzy.ts are untested.
- Duplication: `plural` appears in 4 files, status/priority lists are repeated, and admin.ts:209 hard-codes 60 instead of using LIMITS.
- Largest files: lib/actions.ts 480, lib/validate.ts 261, TaskFormModal.tsx 239. Design-system greps outside ui/ and globals.css: 1 hex (people.tsx:72), 4 palette classes (`text-white` ×3, `bg-black/40`).

## Verdict
This is a strong, near-complete take-home with production-minded architecture: pure tested transitions, a safe markdown renderer, robust storage loading and real accessibility work. The remaining issues are edge cases (duplicate recurring copies, incomplete undo, shallow nested import validation) plus the missing NOTES.md. I'd hire at a solid mid-to-senior level.

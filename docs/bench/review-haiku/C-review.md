## Score: 87/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 28/30 | 57/60, all features present, minor gaps |
| Correctness | 16/20 | No crashers; timezone drift, duplicate recurrences, partial archived read-only |
| Security & robustness | 9/10 | Token-based markdown, strict import/storage validation, seed fallback with toast |
| Design-system adherence | 9/10 | UI kit and tokens; 1 hex, 1 palette class outside starter |
| Accessibility | 8/10 | Native dialogs, combobox palette, board keyboard moves; no mobile-nav focus trap |
| Tests | 9/10 | 132/132 pass across 24 files; tests check behaviour |
| Architecture | 8/10 | Pure reducers plus external store; some dead code; no NOTES.md |

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx, Sidebar.tsx aria-current |
| 2 | Theme | 2 | layout.tsx:17 pre-paint script, ThemeSync |
| 3 | Command palette | 2 | CommandPalette.tsx fuzzy search over code+title, projects, actions |
| 4 | Shortcuts | 2 | GlobalShortcuts.tsx; listed "/" not implemented |
| 5 | KPI cards | 1 | page.tsx:33 "done 7d" links to all done tasks |
| 6 | Completion chart | 2 | CompletionChart.tsx aria-label on each bar + sr-only table |
| 7 | Upcoming/recent | 2 | page.tsx:22-25 |
| 8 | Project list | 2 | projects/page.tsx Tabs, ProjectCard |
| 9 | Project CRUD/archive | 2 | ProjectFormModal confirm step; validation.ts:15 |
| 10 | Project overview | 2 | projects/[id]/page.tsx |
| 11 | Task modal | 2 | TaskFormModal.tsx, actions.ts:61 |
| 12 | Task detail | 2 | TaskDetailView.tsx InlineEdit, NotFound |
| 13 | Subtasks | 2 | SubtaskList.tsx |
| 14 | Comments | 2 | markdown.ts safe schemes; actions.ts:292 mentions |
| 15 | Undo | 2 | UndoToast.ts 5 s, restore at original index |
| 16 | Recurrence | 2 | recurrence.ts, dates.ts addMonths clamps |
| 17 | Time tracking | 2 | per-user activeTimers, TimerControl, TimeLog |
| 18 | Kanban | 2 | TaskBoard.tsx native DnD + Select/up-down |
| 19 | Tasks table | 1 | TaskTable.tsx:253-262, only 4/8 columns sortable |
| 20 | Filters | 2 | filters.ts, URL sync FilterBar.tsx:130 |
| 21 | Bulk actions | 2 | TaskTable.tsx:298-326 |
| 22 | My tasks | 2 | MyTasksGroups.tsx |
| 23 | Calendar | 2 | CalendarGrid.tsx |
| 24 | Team | 2 | actions.ts:404-431 guards |
| 25 | Activity | 1 | no logs for subtask/settings changes; role change typed member.added (actions.ts:412) |
| 26 | Notifications | 2 | NotificationsMenu.tsx |
| 27 | Reports | 2 | ReportsView.tsx, csv.ts |
| 28 | Labels | 2 | labels/page.tsx |
| 29 | Data | 2 | data/page.tsx preview + confirm |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Archived projects are not read-only outside the board** (TaskDetailView.tsx:205, TaskTable.tsx:298). An archived project's task can still be edited from /tasks.
2. **Manual time entries drift by a day** (actions.ts:351 stores UTC midnight; stats.ts:33 reads it as a local day). In UTC-5, time logged for the 17th counts on the 16th.
3. **Timer entries show the UTC date** (TimeLog.tsx:55, `slice(0,10)`). In UTC+7, a 06:00 start is listed under the previous day.
4. **Duplicate recurrences** (actions.ts:146). Done, then reopen, then done again creates two copies.
5. **KPI link mismatch** (page.tsx:33). The "done 7d" card links to every done task.
6. **Date format ignored on older items** (dates.ts:66). Items older than 7 days always show dd/MM/yyyy.
7. **"/" shortcut does nothing** (shortcuts.ts:6). It is listed in help but has no handler.
8. **Undo is incomplete** (actions.ts:193). Undoing a task delete does not restore its running timer, and bulk delete has no Undo.

## Strengths
- Pure `(data, ctx) => data` reducers in actions.ts with `now` injected, thoroughly unit-tested.
- Defensive persistence: shape, version and reference checks, seed fallback with a toast, save errors surfaced.
- Safe markdown rendered as React tokens; the only `dangerouslySetInnerHTML` is the static theme script.
- Good accessibility basics: `<dialog>`, ARIA combobox, aria-sort, a skip link, a hidden chart table.
- Design tokens throughout: 1 raw hex (actions.ts:395) and 1 raw palette class (AppShell.tsx:47 `bg-black/40`) in built code.

## Weaknesses
- NOTES.md is missing (the spec requires it).
- The archived rule is enforced only partially.
- UTC and local dates are mixed in time tracking.
- Dead code: openEditTask, useData, useCurrentUser, replaceData. ROUTES lives in store.tsx, and the download helper is duplicated.
- Largest files: actions.ts 458, actions.test.ts 380, TaskDetailView.tsx 192. Lookups are O(n·m) per row.

## Verdict
This is a strong submission: a well-tested pure domain layer, defensive persistence, safe rendering, and an accessible UI on the design system covering nearly the whole spec. The remaining issues are polish-level: archived read-only enforcement, timezone handling and a missing NOTES.md. I would advance this candidate.

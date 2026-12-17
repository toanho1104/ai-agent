## Score: 90/100

| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 30/30 | All 30 features are implemented (60/60). |
| Correctness | 17/20 | Pure, validated mutations. A few real bugs: stale estimate, duplicate recurring copies, an off-by-one window. |
| Security & robustness | 9/10 | Markdown goes through an AST, never HTML. Strict import validation; corrupt storage falls back with a toast. No cross-tab sync. |
| Design-system adherence | 9/10 | 0 raw hex and 2 palette classes in built code. No `dark:` variants; all tokens. |
| Accessibility | 8/10 | Native `<dialog>`, palette as combobox, board Move menu, aria-sort. Calendar cells are mouse-only. |
| Tests | 9/10 | 275/275 pass (34 files). Behavioural tests, including integration through `AppProviders`. |
| Architecture | 8/10 | Clean store with pure mutations. Some duplication; NOTES.md is missing. |

typecheck: clean. lint: clean. `npm test`: 275 passed, 0 failed.

## Feature matrix
| # | Feature | 0/1/2 | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | Sidebar.tsx:166-235 |
| 2 | Theme | 2 | theme.ts:45 pre-paint script, ThemeToggle.tsx |
| 3 | Command palette | 2 | CommandPalette.tsx:40-70 |
| 4 | Shortcuts | 2 | shortcuts.ts:266, ShortcutsHelp.tsx |
| 5 | KPI cards | 2 | KpiCards.tsx:12-17 filtered links |
| 6 | Completion chart | 2 | CompletionChart.tsx aria-label per bar + sr-only table |
| 7 | Upcoming/recent | 2 | DashboardView.tsx, stats.ts:43 |
| 8 | Project list | 2 | ProjectsView.tsx tabs, ProjectCard.tsx |
| 9 | Project CRUD/archive | 2 | ProjectFormModal.tsx, validate.ts:42, useProjectArchive.ts |
| 10 | Project overview | 2 | ProjectOverview.tsx |
| 11 | Task modal | 2 | TaskFormModal.tsx, mutations.ts:109 |
| 12 | Task detail | 2 | TaskDetail.tsx (inline edits, not-found state) |
| 13 | Subtasks | 2 | SubtaskList.tsx |
| 14 | Comments/mentions | 2 | markdown.ts, Markdown.tsx, mentions.ts |
| 15 | Delete with Undo | 2 | actions.ts:178 |
| 16 | Recurring | 2 | recurrence.ts, dates.ts:378 |
| 17 | Time tracking | 2 | TimerChip.tsx, TimeTracker.tsx, mutations.ts:383 |
| 18 | Kanban | 2 | BoardView.tsx (drag and drop + MoveMenu) |
| 19 | Tasks table | 2 | TasksTableView.tsx |
| 20 | Filters | 2 | filters.ts, useTaskFilters.ts |
| 21 | Bulk actions | 2 | TasksTableView.tsx:300-339 |
| 22 | My tasks | 2 | views.ts groupMyTasks, MyTasksView.tsx |
| 23 | Calendar | 2 | CalendarView.tsx |
| 24 | Team | 2 | TeamView.tsx, mutations.ts:497-543 |
| 25 | Activity | 2 | ActivityView.tsx |
| 26 | Notifications | 2 | NotificationsBell.tsx |
| 27 | Reports | 2 | ReportsView.tsx, csv.ts |
| 28 | Labels | 2 | LabelsView.tsx |
| 29 | Data | 2 | DataView.tsx, validate.ts:88 |
| 30 | Settings | 2 | SettingsView.tsx |

## Top bugs
1. **Recurring tasks duplicate.** mutations.ts:186: every transition into "done" spawns a copy. Done → To do → Done creates a second next occurrence.
2. **Stale estimate.** TaskDetail.tsx:117 keeps the estimate in local state set only on mount. After you edit it in the modal, the field shows the old value, and blurring it writes the old value back.
3. **"Next 7 days" covers 8 days.** stats.ts:44 uses `addDays(today, 7)` inclusive, so a task due on day today+7 is listed.
4. **Undo can duplicate a task code.** restoreTask (mutations.ts:255) puts back the old number. Delete the highest-numbered task, create a new one, click Undo: two tasks share `KEY-n`.
5. **Notification links can leave the app.** validate.ts:175 and NotificationsBell.tsx:58 block `//` but not `/\evil.com`, which browsers treat as an external URL.
6. **Admins can manage owners.** setMemberRole (mutations.ts:512) lets an admin promote anyone to owner or demote other owners.
7. **Project edit form closes on failure.** ProjectFormModal.tsx:41: failed `updateProject` still closes the form, losing input. Archived projects stay editable (ProjectOverview.tsx:44).
8. **No cross-tab sync.** store.ts has no `storage` listener, so two tabs overwrite each other.

## Strengths
- All domain logic is pure and tested. Archived projects are read-only at the mutation layer (`assertWritable`).
- Safe markdown with no HTML strings. `isSafeUrl` strips control characters before checking the scheme.
- Strict, specific import validation. Corrupt storage is replaced once and a toast is shown.
- Good board and table accessibility: Move menu, aria-sort, indeterminate select-all.
- Tests run real flows against localStorage, not snapshots.

## Weaknesses
- NOTES.md is missing (the spec requires it); README is boilerplate.
- Duplicated constants: `RECURRENCES` (TaskDetail.tsx:20, TaskFormModal.tsx:14), `COLOR_NAMES` (LabelsView.tsx:11, SettingsView.tsx:11), `STATUS_LABEL`, `fmtMinutes`/`formatMinutes`.
- Mouse-only paths: calendar cell click (CalendarView.tsx:87), TaskCard article click. The mobile sidebar has no focus trap.
- No CSV formula guard. Imported colors are only type-checked.
- Largest files: mutations.ts 568 lines, TaskDetail.tsx 263, BoardView.tsx and TasksTableView.tsx 224 each.

## Verdict
This is a strong, near-production submission: all 30 features work, the domain layer is clean and well tested, and the security basics are handled with care. The remaining bugs are edge cases. The missing NOTES.md and minor duplication are the main deductions. Strong hire signal.

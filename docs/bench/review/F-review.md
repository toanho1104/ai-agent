## Score: 89/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 30/30 | All 30 features are implemented and routed; no stubs are reachable. |
| Correctness | 17/20 | Pure, guarded mutations; the bugs found are edge cases. |
| Security & robustness | 9/10 | Markdown is an AST rendered as React; import and load share a deep check. No reference checks. |
| Design-system adherence | 9/10 | 0 hex and 0 palette classes in built code. All 21 hex and 3 palette hits are in starter files. No `dark:`. |
| Accessibility | 8/10 | Native dialogs, combobox palette, keyboard board moves, sr-only chart table. Palette focus is not restored. |
| Tests | 8/10 | 93/93 pass in 20 files. Behavioural (recurrence, XSS, undo); only 1 UI test. |
| Architecture | 8/10 | `useSyncExternalStore` store plus pure `lib/*`; small files. `NOTES.md` missing, dead `StubView`. |

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | Shell | 2 | AppShell.tsx:94-140 |
| 2 | Theme | 2 | layout.tsx:14; AppShell.tsx:123 |
| 3 | Palette | 2 | CommandPalette.tsx:38-42; fuzzy.ts:22 |
| 4 | Shortcuts | 2 | shell.ts:19; Shortcuts.tsx:20-30 |
| 5 | KPIs | 2 | DashboardView.tsx:50 |
| 6 | Chart | 2 | DashboardView.tsx:16-39 |
| 7 | Upcoming/recent | 2 | dashboard.ts:35 |
| 8 | Project list | 2 | ProjectsView.tsx:19 |
| 9 | Project CRUD/archive | 2 | validate.ts:37; ProjectDetailView ConfirmDialog |
| 10 | Overview | 2 | ProjectDetailView.tsx:60 |
| 11 | Task modal | 2 | validate.ts:23; mutations.ts:16 |
| 12 | Task detail | 2 | TaskDetailView.tsx:31 |
| 13 | Subtasks | 2 | SubtaskList.tsx |
| 14 | Comments | 2 | markdown.ts:10-33; mutations.ts:140-149 |
| 15 | Undo | 2 | mutations.ts:79, 154 |
| 16 | Recurrence | 2 | recur.ts:5; dates.ts:37 |
| 17 | Time | 2 | mutations.ts:175-184; AppShell.tsx:22 |
| 18 | Kanban | 2 | BoardView.tsx:80; BoardCard.tsx:32-36 |
| 19 | Table | 2 | TasksView.tsx:16 |
| 20 | Filters | 2 | filters.ts:23; TaskFilterBar |
| 21 | Bulk | 2 | TasksView.tsx:52-86 |
| 22 | My tasks | 2 | MyTasksView.tsx:20 |
| 23 | Calendar | 2 | CalendarView.tsx:37 |
| 24 | Team | 2 | admin.ts:61-79 |
| 25 | Activity | 2 | activityFilter.ts; ActivityView.tsx |
| 26 | Notifications | 2 | AppShell.tsx:43; mutations.ts:21 |
| 27 | Reports | 2 | stats.ts:23; csv.ts:1 |
| 28 | Labels | 2 | LabelsView.tsx:83 |
| 29 | Data | 2 | DataView.tsx:15; importData.ts:34 |
| 30 | Settings | 2 | SettingsView.tsx:57 |

## Top bugs
1. **Bulk actions hit hidden rows** (TasksView.tsx:43, 52-68). Selection survives filter changes. Select 5, filter to 1, Delete: all 5 are deleted.
2. **Timer minutes lost after archive** (mutations.ts:168-175). `stopTimer` drops the timer, then `addEntry` returns early for a locked project. Start a timer, archive, Stop: the time is gone.
3. **Stale search debounce** (TaskFilterBar.tsx:72, 85). Type, then change Status within 250ms: the status change is reverted.
4. **Corrupt storage not backed up** (store.ts:13-24). The fallback seed is not persisted, so the toast repeats on every reload, and the first edit destroys the original data.
5. **No reference checks on import** (importData.ts:34). A task with a missing project shows as `???-3` and cannot be edited.
6. **"Next 7 days" covers 8 days** (dashboard.ts:36). A task due 24 Dec shows on 17 Dec.
7. **Rolling report windows** (stats.ts:25). Manual entries are stamped at noon UTC, so an entry from 7 days ago moves in and out of "7 days".
8. **First-name mentions** (mutations.ts:135-137). `@First` notifies every member who shares that first name.

## Strengths
- Pure, immutable domain logic in `lib/`, unit tested with an injectable clock.
- Markdown is safe by construction: a protocol allowlist, and the only `dangerouslySetInnerHTML` is the static theme script.
- Careful board DnD: filtered-index mapping, keyboard moves that restore focus, archived lock.
- Task numbers are never reused, and undo restores comments, timers and activity.
- Strict token use; dark mode works through tokens only.

## Weaknesses
- `NOTES.md` is missing, although the spec requires it; the README is boilerplate.
- `StubView.tsx` is dead code.
- The code is very dense (long one-liners). The 3 largest source files are mutations.ts (197 lines), AppShell.tsx (162) and TasksView.tsx (157); the largest test file is mutations.test.ts (273).
- UI test coverage is thin: no tests for the board, filters or palette.
- Small permission and consistency gaps: archived projects stay editable, admins can promote anyone to owner, and the modal create path uses the render snapshot.

## Verdict
A strong, near-production submission: all 30 features, clean typecheck, lint and tests, a disciplined architecture, and careful edge-case handling (undo, archive locks, last-owner rule). The remaining issues are minor correctness edges and missing documentation. Strong hire signal.

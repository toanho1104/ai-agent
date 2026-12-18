## Score: 85/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 58/60: nearly every feature is complete; the board's "move down" is broken and the activity log is incomplete |
| Correctness | 16/20 | Few stale-state bugs; some real logic and timezone bugs |
| Security & robustness | 8/10 | Markdown rendered as React nodes with a link allowlist; import validation shallow |
| Design-system adherence | 9/10 | UI kit used everywhere; 1 raw hex and 4 palette classes in built code; 0 `dark:` variants |
| Accessibility | 8/10 | Native dialogs, combobox palette, aria-sort, board buttons; overlay focus gaps |
| Tests | 7/10 | 25/25 pass, real behaviour of pure logic; no UI tests |
| Architecture | 8/10 | Clean action/store split; duplicated helpers, some dead code, NOTES.md missing |

typecheck: clean. lint: clean. `npm test`: 25 passed, 0 failed.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
|1|App shell|2|Shell.tsx:40-63; Sidebar.tsx aria-current; mobile overlay at Shell.tsx:41|
|2|Theme|2|Pre-paint script at layout.tsx:14|
|3|Command palette|2|CommandPalette.tsx: fuzzy search, arrow keys, Enter, actions|
|4|Shortcuts|2|Shortcuts.tsx:28-52: `g` sequences; ignored while typing or when a dialog is open|
|5|KPI cards|2|Dashboard.tsx:17-22|
|6|Completion chart|2|BarChart.tsx: aria-label per bar, sr-only table|
|7|Upcoming/recent|2|Dashboard.tsx:23-24; filters.ts:149|
|8|Project list|2|Projects.tsx: Active/Archived tabs, avatars, progress|
|9|Project CRUD/archive|2|ProjectForm.tsx, validation.ts:21; archive confirm at ProjectDetail.tsx:32|
|10|Project overview|2|ProjectDetail.tsx: stats, tasks grouped by status, "Open board"|
|11|Task modal|2|TaskModal.tsx; validateTaskForm; next number at actions.ts:37|
|12|Task detail|2|TaskDetail.tsx: inline fields, not-found state at line 24|
|13|Subtasks|2|TaskDetail.tsx:136-177|
|14|Comments/markdown|2|markdown.ts (AST, isSafeUrl), mention notifications at actions.ts:162|
|15|Delete + Undo|2|useOps.ts (task, comment, subtask, bulk)|
|16|Recurring|2|recurrence.ts; addMonthsClamped at dates.ts:32|
|17|Time tracking|2|actions.ts:180-198; TimerIndicator; manual entry form|
|18|Kanban|1|Native DnD works; keyboard "move down" is off by one (Board.tsx:52)|
|19|Tasks table|2|Sort toggles via URL, 20 per page (TasksTable.tsx)|
|20|Filters|2|filters.ts parse/serialize to URL; Clear button; empty state|
|21|Bulk actions|2|TasksTable.tsx:177-201; delete asks for confirmation|
|22|My tasks|2|groupMyTasks; quick "✓ Done"|
|23|Calendar|2|Week-start grid, "+N more", opens New task with the date|
|24|Team|2|Role guards at actions.ts:236-248; unassigns tasks on removal|
|25|Activity log|1|Role changes (actions.ts:236), profile/settings edits and comment deletes are not logged|
|26|Notifications|2|Notifications.tsx; assignments by others and @mentions|
|27|Reports|2|stats.ts projectReport/memberReport; csv.ts escaping|
|28|Labels|2|Labels.tsx; confirmation shows the usage count|
|29|Data|2|DataSettings.tsx: preview, confirmation, errors, reset|
|30|Settings|2|Settings.tsx: all five settings|

## Top bugs
1. **Board "move down" skips a position.** Board.tsx:52 passes `target + 1`, but `vis` already excludes the moved card. Moving B down in [A,B,C,D] gives [A,C,D,B], not [A,C,B,D]. This breaks the keyboard alternative.
2. **Stale inline title and estimate on task detail.** TaskDetail.tsx:39 and :124 keep local `useState(task.title)` and never re-sync. If you edit the title in the Edit modal, then focus and blur the inline title field, the old title is written back.
3. **Manual time entries show the wrong date east of UTC+9.** actions.ts:196 stores local 09:00 as UTC. TaskDetail.tsx:267 shows `startedAt.slice(0,10)`, so in Sydney an entry for the 17th is listed as the 16th.
4. **Reports drop today's manual entries before 09:00.** stats.ts:172-173 requires `at <= now`, but the entry is stamped at 09:00 local, so an entry logged at 08:00 is excluded from the 7-day and 30-day hours.
5. **Archived projects are not fully read-only.** Bulk status, assignee, label and delete (TasksTable.tsx:177-200) and the My tasks quick "Done" (MyTasks.tsx:38) all change tasks in archived projects.
6. **Undo of a task delete does not restore its running timer.** deleteTask returns `timers`, but restoreTask (actions.ts:121) ignores them.
7. **Recurring copies can duplicate.** If a task is set to done, then back, then done again, updateTask (actions.ts:79) creates another copy each time.
8. **Unknown top-level routes fall back to Next's default 404**, outside the shell. There is no `not-found.tsx`.

## Strengths
- Every mutation is a pure `(data, args, ctx) => data` function (actions.ts). `useMutate` always reads the latest store snapshot (AppProvider.tsx:50), which avoids stale-closure bugs.
- The markdown is XSS-safe by construction: it is parsed to an AST and rendered as React elements, links use a scheme allowlist, and nothing goes through `dangerouslySetInnerHTML` except the static theme script.
- No theme flash; the store is SSR-safe, and corrupt data falls back to the seed with a toast.
- Filters, sort and page all live in the URL, so the table, board and My tasks share one filter model.
- Tokens and the UI kit are used throughout.

## Weaknesses
- Import validation is shallow (importData.ts:28-37). Task status and priority enums and activity `at` fields are not checked, so a well-shaped but bad file can still crash the app: Dashboard.tsx:24 calls `localeCompare` on `at`. CSV formula injection is not handled.
- Helpers are duplicated: three task-code functions (actions.ts:28, filters.ts:61 which is unused, TaskBits.tsx:40) and three copies of the colour picker. TaskLink is dead code. ThemeControls and Settings bypass `useMutate`.
- The code is very dense: long one-line JSX makes review hard. Largest files: actions.ts 291 lines, TaskDetail.tsx 277, lib.test.ts 212.
- NOTES.md, which the spec requires, is missing.
- Accessibility gaps: the mobile nav overlay and notification dropdown have no focus trap or initial focus, and the calendar uses `role="grid"` without grid keyboard navigation.

## Verdict
This is a strong, well-architected submission that covers almost all 30 features. The core design is solid: pure actions, a correct external store, and safe markdown. The remaining issues are a handful of real but contained bugs (board keyboard reorder, stale inline edits, timezone handling of time entries) and missing polish (NOTES.md, deeper import validation). I would hire at mid-to-senior level.

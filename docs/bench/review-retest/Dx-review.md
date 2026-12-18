## Score: 83/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 28 features complete, 2 partial (58/60) |
| Correctness | 15/20 | Pure, immutable actions are sound. Real bugs: import enums not validated (crash), stale Settings name, undo edge cases |
| Security & robustness | 7/10 | Markdown is an AST rendered as React nodes with an allowlist of URL schemes. Import validation is shallow |
| Design-system adherence | 9/10 | UI kit used everywhere. 10 raw hex (8 are the avatar palette), 3 raw palette classes |
| Accessibility | 8/10 | Native `<dialog>`, combobox palette, board move menu plus aria-live, skip link. The mobile overlay and the calendar grid are weak |
| Tests | 7/10 | 34/34 pass on real pure logic, but only 1–3 assertions per area |
| Architecture | 8/10 | Clean `useSyncExternalStore` store and pure action layer. Dense lines, some duplication, NOTES.md missing |

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
|1|App shell|2|Shell.tsx:14-24, 216-222 (md overlay)|
|2|Theme|2|layout.tsx:14 no-flash script, AppProvider.tsx:127-135 system listener|
|3|Command palette|2|CommandPalette.tsx: fuzzy, arrows, Enter, actions|
|4|Shortcuts|2|Shell.tsx:188-211, input guard at :197|
|5|KPI cards|1|page.tsx:45-48: "Done in last 7 days" links to `/tasks?status=done` (all done tasks, not the last 7 days)|
|6|Completion chart|2|SVG with per-bar aria-label and an sr-only table, page.tsx:10-39|
|7|Upcoming/recent|2|page.tsx:50-53|
|8|Project list|2|projects/page.tsx (tabs, avatars, progress)|
|9|Project CRUD/archive|2|validate.ts:19-26, confirm in projects/[id]/page.tsx:22-31|
|10|Project overview|2|projects/[id]/page.tsx|
|11|Task modal|2|TaskFormModal.tsx, validateTaskForm, members-only assignee|
|12|Task detail|2|tasks/[id]/page.tsx, not-found at :253|
|13|Subtasks|2|SubtaskRow with up/down, rename, delete|
|14|Comments/markdown/mentions|2|markdown.ts, actions.ts:172-184 notifications|
|15|Delete with Undo|2|AppProvider.tsx:59-95, subtask undo tasks/[id]:140-144|
|16|Recurring|2|recurrence.ts, addMonths clamps (dates.ts:21)|
|17|Time tracking|2|actions.ts:258-274, TimerWidget, manual entry|
|18|Kanban|2|board/page.tsx native DnD, ↑/↓ plus "Move to…" select|
|19|Tasks table|2|Sort toggles, paginate 20|
|20|Filters|2|filters.ts plus URL sync (FilterBar.tsx:10-34), Clear button, empty state|
|21|Bulk actions|2|tasks/page.tsx:40-65|
|22|My tasks|2|groupMyTasks, quick done|
|23|Calendar|2|week start, +N more, empty-day new task|
|24|Team|2|actions.ts:220-240 owner/self rules|
|25|Activity log|1|Role changes (setRole, actions.ts:220), comment deletes, subtask and time edits are never logged|
|26|Notifications|2|Shell.tsx:101-153|
|27|Reports|2|stats.ts, CSV escaping in csv.ts|
|28|Labels|2|validateLabelName, usage count in confirm|
|29|Data import/export/reset|2|settings/data/page.tsx (preview, confirm, errors)|
|30|Settings|2|profile, acting-as, date format, week start, theme|

## Top bugs
1. **Import accepts invalid enum values and crashes the app.** validate.ts:79 never checks `status`/`priority`, and comments, activity and notifications are not validated at all. A file with `"status":"blocked"` passes the preview. `StatusBadge` (common.tsx:29, `find(...)!`) then throws, and every task view crashes. The same validator backs `parseStored`, so a corrupted localStorage entry is not caught either.
2. **Stale name in Settings.** settings/page.tsx:12 holds `useState(me.name)`, but `key={me.id}` sits on a child div, not on the stateful component. After switching "Acting as" from Alice to Bob, the field still shows "Alice". Blurring it or pressing Enter renames Bob to "Alice".
3. **"Mark done" Undo leaves the recurring copy behind.** my-tasks/page.tsx:38 only reverts the status. For a weekly task, Done followed by Undo leaves the original open and also keeps a new copy.
4. **Subtask Undo overwrites later edits.** tasks/[id]/page.tsx:141-143 restores the whole `before` array. If you delete a subtask, toggle another one, then press Undo, the toggle is lost.
5. **Bulk selection outlives filters and pages.** tasks/page.tsx:27 keeps selected ids that are now hidden. Select 3 rows, change the filter, then "Delete": hidden tasks get deleted too.
6. **The KPI link doesn't match the KPI.** page.tsx:47 shows a 7-day count that links to all done tasks.
7. **Activity log is incomplete.** Role changes, comment deletes and subtask and time changes are never logged (actions.ts:110, 185, 220).
8. **Search box drifts from the URL.** FilterBar.tsx:55 copies `q` from the URL once. On back/forward navigation the text box keeps the old query while the results change.

## Strengths
- A clear split between pure logic and the UI: every mutation is a pure `(data, ctx) => data` in actions.ts, run through one `mutate` helper and the `useSyncExternalStore` store. Load is hydration-safe (`getServerState` returns null).
- Markdown is safe by construction: it is parsed to an AST and rendered to React elements, never through `dangerouslySetInnerHTML`. Links use an allowlist (`isSafeUrl`).
- Strong board keyboard alternative: ↑/↓ buttons, a "Move to…" select, an aria-live announcement, and index mapping that stays correct when filters hide cards (board/page.tsx:29-34).
- The clock is read in one place (clock.ts), and dates are handled as ISO strings with UTC math, which avoids timezone drift.
- Good use of the UI kit and tokens; dark mode is driven entirely by tokens.

## Weaknesses
- Import validation is shallow: enum fields and the comments, activity and notifications arrays are unchecked.
- Tests are thin: one test per area with few edge cases, and no tests for the board or import edge cases.
- Files are dense, with very long one-line JSX. Largest files: actions.ts 288, Shell.tsx 264, tasks/[id]/page.tsx 255 lines.
- Code is duplicated: `taskCode` vs `taskCodeOf`, STATUSES in both filters.ts and common.tsx, and estimate validation in both validate.ts and tasks/[id]/page.tsx:73.
- NOTES.md is missing, which the spec requires. Mobile nav overlay has no Esc or focus handling; color radios are labelled with hex codes.

## Verdict
This is a near-complete, well-architected take-home. It has a clean pure-action/store design, safe markdown, and a genuinely accessible board, and typecheck, lint and all 34 tests pass. Its gaps are robustness (shallow import validation that can crash the app), a few stale-state and undo edge cases, and thin tests. I'd call it a strong hire signal for a mid-to-senior frontend role.

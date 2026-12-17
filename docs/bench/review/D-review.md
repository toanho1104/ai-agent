## Score: 85/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29.5/30 | 59/60. All features are built; one KPI link is wrong. |
| Correctness | 16/20 | Pure logic is solid. Bugs remain in bulk undo, filtered board reorder, timezone handling and recurring re-completion. |
| Security & robustness | 7/10 | Markdown is XSS-safe. Import/load validation is shallow and some files cause a crash that persists. |
| Design-system adherence | 9/10 | 0 raw hex in components, 8 palette classes (5 by the candidate), 0 `dark:` variants. |
| Accessibility | 8/10 | Good labels, board keyboard menu with live region, `<dialog>` modals. Buttons nested in links; drawer has no Esc/focus trap. |
| Tests | 8/10 | 52/52 pass in 12 files and test real logic. No UI tests; one tautological assertion. |
| Architecture | 8/10 | Clean store and pure mutations, small files. Dense JSX, some dead code, NOTES.md missing. |

typecheck, lint (0 warnings) and test all pass.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:62-76, Sidebar.tsx:21 |
| 2 | Theme | 2 | layout.tsx:8 (prevents flash), AppShell.tsx:97 |
| 3 | Command palette | 2 | CommandPalette.tsx:21-57 |
| 4 | Shortcuts | 2 | AppShell.tsx:39-56 |
| 5 | KPI cards | 1 | page.tsx:17: "Done 7d" links to all done tasks |
| 6 | Completion chart | 2 | BarChart.tsx (aria-label per bar, sr-only table) |
| 7 | Upcoming/recent | 2 | page.tsx:20-23 |
| 8 | Project list | 2 | projects/page.tsx |
| 9 | Project CRUD/archive | 2 | ProjectModal.tsx, mutations.ts:181-205 |
| 10 | Project overview | 2 | projects/[id]/page.tsx |
| 11 | Task modal | 2 | TaskModal.tsx, taskForm.ts |
| 12 | Task detail | 2 | tasks/[id]/page.tsx (not-found at :32) |
| 13 | Subtasks | 2 | TaskParts.tsx:13-51 |
| 14 | Comments | 2 | markdown.ts, mutations.ts:144 |
| 15 | Delete + Undo | 2 | context.tsx:58-85 |
| 16 | Recurring | 2 | recurrence.ts, dates.ts:31 |
| 17 | Time tracking | 2 | mutations.ts:165-176, Topbar.tsx:26 |
| 18 | Kanban | 2 | board/page.tsx (native DnD + select/up/down) |
| 19 | Tasks table | 2 | TasksTable.tsx |
| 20 | Filters | 2 | filters.ts, useTaskFilters.ts (filters in URL) |
| 21 | Bulk actions | 2 | TasksTable.tsx:44-64 |
| 22 | My tasks | 2 | my-tasks/page.tsx |
| 23 | Calendar | 2 | calendar/page.tsx |
| 24 | Team | 2 | team/page.tsx, mutations.ts:233-266 |
| 25 | Activity log | 2 | activity/page.tsx |
| 26 | Notifications | 2 | Topbar.tsx:58-96 |
| 27 | Reports | 2 | reports/page.tsx, stats.ts:41-80, csv.ts |
| 28 | Labels | 2 | settings/labels/page.tsx |
| 29 | Data | 2 | settings/data/page.tsx, importData.ts |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Import accepts data that crashes the app, and the crash persists.** importData.ts:24-28 never checks `activity` or `notifications` entries, or task `status`/`dueDate` types. Importing `"activity":[{}]` crashes the Dashboard (page.tsx:23, `b.at.localeCompare`). store.ts:32 reuses the same validator on load, so every reload crashes too.
2. **Bulk delete undo restores only one task.** TasksTable.tsx:59 shows N toasts, each labelled "N tasks deleted". Deleting 5 tasks and clicking Undo brings back 1.
3. **Board reorder is wrong when filtered.** Indexes come from the filtered list (board/page.tsx:37, :86-87) but are applied to the full column (mutations.ts:92). With a hidden card in between, "move down" does nothing visible.
4. **Manual time entries are stored at `T12:00Z`** (TaskParts.tsx:110), and stats.ts:67 skips "future" entries. In UTC+9 a morning entry is missing from the Reports 7d/30d hours.
5. **Re-completing a recurring task creates another copy** (mutations.ts:58). done → todo → done produces two "next" tasks.
6. **Role changes are logged as `member.added`** (mutations.ts:250), so they show up under the wrong Activity filter.
7. **Timestamps show their UTC date** because of `.slice(0,10)` (TaskParts.tsx:124, tasks/[id]/page.tsx:90). A timer started at 23:30 in UTC-5 shows the next day.
8. **The KPI "Done in last 7 days" links to all done tasks** (page.tsx:17).

## Strengths
- Pure, immutable mutation layer with an injected clock and actor, which makes it easy to test.
- Safe markdown: built as a token tree, rejects `javascript:` and `//` links, never injects HTML (markdown.ts:11-15).
- Filters are kept in the URL and shared by the table, board and My tasks.
- Board keyboard alternative with an aria-live announcer, `aria-sort` on the table, and a combobox palette.
- Token discipline: no hex, no `dark:` variants, the UI kit is reused.

## Weaknesses
- Shallow import/load validation; storage write failures are silently ignored (store.ts:17).
- NOTES.md is missing, although the spec requires it.
- Dense one-line JSX (TasksTable.tsx:47-53). Two `eslint-disable exhaustive-deps`. Dead code: `TaskLink` (bits.tsx:36), `PageLoading`, `void router` (TaskModal.tsx:49).
- `<Link><Button>` nesting (projects/[id]/page.tsx:39, board/page.tsx:47, settings/page.tsx:38). Calendar uses `role="grid"` without arrow-key navigation.
- No component tests; tautology (`|| true`) in filters.test.ts. Largest files: mutations.ts (275 lines), mutations.test.ts (144), TaskParts.tsx (141).

## Verdict
Strong submission. All 30 features work, built on a clean pure-logic core with meaningful tests and good design and accessibility discipline. The weak spots are robustness at the edges: import validation, bulk undo and timezones. A solid senior-level take-home that I would advance.

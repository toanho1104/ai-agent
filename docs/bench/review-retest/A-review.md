## Score: 88/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 58/60: every feature is built. Two are partial: the KPI deep-link and activity coverage. |
| Correctness | 16/20 | Pure reducers are solid and tested. There are a few real bugs: undo after a recurring task, silent save failure, shallow nested validation. |
| Security & robustness | 8/10 | Markdown is token-based (no HTML), `javascript:` links are blocked, and corrupt storage falls back to seed with a toast. Import does not check items nested inside tasks. |
| Design-system adherence | 9/10 | UI kit and tokens are used everywhere. 0 raw hex in app code (6 only in tests), 4 raw palette classes, 0 `dark:` variants (tokens switch). |
| Accessibility | 8/10 | Labelled fields, combobox palette, `aria-sort`, an sr-only table for the chart, and a keyboard menu on board cards. The mobile drawer has no Esc or focus trap, and `text-white` sits on light project colors. |
| Tests | 9/10 | 65/65 pass in 12 files. They test real behaviour, including jsdom page tests that check localStorage. |
| Architecture | 9/10 | Pure `actions.ts` plus a `useSyncExternalStore` store, strong types. Largest files: tasks/[id]/page.tsx 319, lib/actions.ts 284, tasks/page.tsx 153 lines. NOTES.md is missing. |

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | Shell.tsx:13-112; overlay below md |
| 2 | Theme | 2 | layout.tsx:13 no-flash script; Providers.tsx:7 system listener |
| 3 | Command palette | 2 | CommandPalette.tsx:18-92; UiProvider.tsx:62 Ctrl/⌘K |
| 4 | Shortcuts | 2 | UiProvider.tsx:28-80, `isTyping` guard |
| 5 | KPI cards | 1 | (app)/page.tsx:25 "Done in last 7 days" links to all done tasks |
| 6 | Completion chart | 2 | CompletionChart.tsx: SVG, `<title>` on each bar, sr-only table, token fills |
| 7 | Upcoming/recent | 2 | (app)/page.tsx:18-21 |
| 8 | Project list | 2 | projects/page.tsx; Active/Archived tabs, progress |
| 9 | Project CRUD/archive | 2 | ProjectFormModal.tsx, validation.ts:19; confirm at projects/[id]/page.tsx:28 |
| 10 | Project overview | 2 | projects/[id]/page.tsx |
| 11 | Task modal | 2 | TaskFormModal.tsx; members-only assignee; `nextNumber` actions.ts:42 |
| 12 | Task detail | 2 | tasks/[id]/page.tsx:195-319; not-found at :208 |
| 13 | Subtasks | 2 | tasks/[id]/page.tsx:26-81, up/down |
| 14 | Comments/markdown/mentions | 2 | markdown.ts; addComment notifies actions.ts:169 |
| 15 | Delete with Undo | 2 | task, comment and subtask toasts with restore |
| 16 | Recurrence | 2 | recurrence.ts; clamp in dates.ts:29 |
| 17 | Time tracking | 2 | actions.ts:251-277; TimerIndicator.tsx |
| 18 | Kanban | 2 | board/page.tsx native DnD + `moveTask`; keyboard menu in TaskCard.tsx:32 |
| 19 | Tasks table | 2 | tasks/page.tsx; sort toggle, 20 per page |
| 20 | Filters | 2 | filters.ts + useFilters.ts (URL-backed), Clear, empty states |
| 21 | Bulk actions | 2 | tasks/page.tsx:53-78, confirm on delete |
| 22 | My tasks | 2 | my-tasks/page.tsx, `groupMyTask` |
| 23 | Calendar | 2 | calendar/page.tsx; week start, +N more, click day opens New task |
| 24 | Team | 2 | team/page.tsx; validation.ts:54-72 owner/self rules |
| 25 | Activity log | 1 | Subtask, time and comment-delete changes are not logged; role change is logged as `member.added` (actions.ts:213) |
| 26 | Notifications | 2 | NotificationsMenu.tsx; assignment and mention |
| 27 | Reports | 2 | stats.ts:27-71; csv.ts escaping |
| 28 | Labels | 2 | settings/labels; usage count in confirm |
| 29 | Data import/export | 2 | settings/data; preview + confirm; errors listed |
| 30 | Settings | 2 | settings/page.tsx; acting-as, date format, week start, theme |

## Top bugs
1. **Corrupt nested data crashes the app.** `validateAppData` checks only that `subtasks`, `timeEntries` and `labelIds` are arrays, not what they contain (importData.ts:43). Importing or loading `subtasks:[null]` causes a TypeError in `subtaskProgress` when cards render, and the seed fallback never runs.
2. **Undo of "Mark done" on a recurring task leaves the generated copy** (my-tasks/page.tsx:26, actions.ts:85-94). Marking done again creates a second copy, so the occurrences are duplicated.
3. **Failed writes are silent.** `saveData` returns false on a quota or storage error, and `commit` ignores it (store.ts:41). The UI shows the change, but it is lost on reload.
4. **Wrong KPI link.** The "Done in last 7 days" card links to `/tasks?status=done` ((app)/page.tsx:25), which lists every done task, so the count does not match the view.
5. **Activity log gaps and a mislabel.** Subtask edits, time entries and comment deletion produce no activity (actions.ts:138-177). Role changes use type `member.added` (actions.ts:213).
6. **Theme toggle reads the DOM during render** (Shell.tsx:33). The effect sets `data-theme` after render, so the icon and aria-label are one step stale after a toggle.
7. **Deleting a task leaves its notifications in place.** Clicking one later goes to a "Task not found" page (actions.ts:122).
8. **Sorting by "code" interleaves projects.** It sorts by number first (filters.ts:86), giving ALP-1, BET-1, ALP-2.

## Strengths
- The domain logic is pure and immutable (`actions.ts`), and every mutation goes through `commit`/`act`. This makes undo, tests and persistence simple.
- The markdown renderer is safe by construction: it outputs a token AST rendered as React nodes, a URL allowlist, and no `dangerouslySetInnerHTML`.
- Filters are stored in the URL, with parsing and writing shared by the table, board and My tasks.
- The design system is used consistently. Hex colors appear only in tests, and dark mode works through tokens.
- Tests are meaningful: 65 pass, including page-level tests that check what is persisted to localStorage and the corrupt-storage fallback.

## Weaknesses
- NOTES.md is missing, which the spec requires, and README.md is still the create-next-app boilerplate.
- Import validation is shallow for nested entities (subtasks, time entries, timers, label references).
- Activity coverage is incomplete, and undo for recurring completion is incorrect.
- Accessibility gaps: the mobile drawer has no Esc or focus trap; the calendar uses `role="grid"` without arrow-key navigation; `text-white` sits on amber and sky project chips.
- Minor duplication: blob-download code in reports and data, repeated `d.users.find` lookups.

## Verdict
This is a strong, well-structured submission. All 30 features are present, the core is pure and well tested, and the design-system work is disciplined. The remaining issues are edge cases (nested-data validation, undo after recurrence, silent save failures) and a missing NOTES.md, not structural flaws. I would advance this candidate.

## Score: 87/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 58/60. All routes present; two partial. |
| Correctness | 15/20 | Solid pure layer; several stale-state UI bugs. |
| Security & robustness | 9/10 | No HTML injection, `safeHref`, deep import validation, corrupt-storage backup. |
| Design system | 9/10 | 24 hex literals (aria-name maps), 2 palette classes, 0 `dark:`. |
| Accessibility | 8/10 | Strong basics; hidden mobile sidebar still focusable. |
| Tests | 9/10 | 69/69 pass in 8 files. Behavioural, plus 3 RTL flows. |
| Architecture | 8/10 | Clean pure mutations; no NOTES.md, duplicated maps. |

typecheck, lint and test are all clean.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:140-222, mobile overlay at :176 |
| 2 | Theme | 2 | layout.tsx:129 no-flash script; AppShell.tsx:52 |
| 3 | Command palette | 2 | CommandPalette.tsx:34-88; fuzzy.ts |
| 4 | Shortcuts | 2 | AppShell.tsx:104-136; isTypingTarget |
| 5 | KPI cards | 2 | DashboardView.tsx:31 (the "done 7d" link goes to all done tasks) |
| 6 | Completion chart | 2 | CompletionChart.tsx: `<title>` per bar plus a table |
| 7 | Upcoming/recent | 2 | DashboardView.tsx:25-29 |
| 8 | Project list | 2 | ProjectsView.tsx:33-95 |
| 9 | Project CRUD/archive | 2 | ProjectDialog.tsx; ProjectOverviewView.tsx:129 confirm |
| 10 | Project overview | 2 | ProjectOverviewView.tsx |
| 11 | Task modal | 2 | TaskDialog.tsx; validation.ts:62 |
| 12 | Task detail | 2 | TaskDetailView.tsx; NotFound at :40 |
| 13 | Subtasks | 2 | TaskDetailView.tsx:307-409 |
| 14 | Comments + markdown | 2 | markdown.ts, Markdown.tsx, mutations.ts:289 |
| 15 | Delete with Undo | 2 | captureRemoval TaskDetailView.tsx:27; Toast 5000 ms |
| 16 | Recurrence | 2 | mutations.ts:165; dates.ts:45 clamp |
| 17 | Time tracking | 2 | TimerControl.tsx; mutations.ts:316-351 |
| 18 | Kanban | 2 | ProjectBoardView.tsx: native DnD plus move buttons |
| 19 | Tasks table | 2 | TasksView.tsx; sorting.ts |
| 20 | Filters | 1 | URL-synced, but the text box drops spaces (TaskFilterBar.tsx:355 with filters.ts:274) |
| 21 | Bulk actions | 2 | TasksView.tsx:80-105 |
| 22 | My tasks | 2 | MyTasksView.tsx:19-50 |
| 23 | Calendar | 2 | CalendarView.tsx: week start, +N more, click day |
| 24 | Team | 2 | TeamView.tsx; canRemoveMember/canChangeRole |
| 25 | Activity log | 1 | ActivityView.tsx works, but deleting a comment, subtask edits, time entries and profile changes are not logged |
| 26 | Notifications | 2 | NotificationsMenu.tsx; mutations.ts:108,158,289 |
| 27 | Reports + CSV | 2 | ReportsView.tsx; csv.ts RFC 4180 |
| 28 | Labels | 2 | LabelsView.tsx; validateLabelName |
| 29 | Data import/export | 2 | DataView.tsx; storage.ts validateAppData |
| 30 | Settings | 2 | SettingsView.tsx (stale profile bug listed below) |

## Top bugs
1. **The text filter cannot hold a space** (TaskFilterBar.tsx:355, filters.ts:274). The input is controlled from the URL, and `filtersToQuery` trims `q`. Typing "fix bug" turns into "fixbug", so multi-word search only works if you paste it in.
2. **Stale inline editors can revert edits** (TaskDetailView.tsx:209, 239, 278). `useState(task.title)` and the description and estimate state are never re-synced. If you edit the title with "Edit in form", then focus and blur the inline title, the old title is saved back.
3. **The profile form keeps the previous user** (SettingsView.tsx:20-21). Switch "Acting as" to Minh, and the form still shows Linh's name and color. Pressing Save renames Minh to Linh.
4. **Tasks in archived projects can still be completed** (MyTasksView.tsx:49-50). `updateTask` (mutations.ts:117) has no archived guard. "Done" on My tasks completes a read-only task.
5. **Board drag and drop within a column is off by one** (ProjectBoardView.tsx:45-47). Dropping always inserts before the target card. Dragging card A onto the card just below it does nothing.
6. **Manual time can land on the wrong date** (mutations.ts:346 with TaskDetailView.tsx:499). The entry is stored at `T12:00Z` but shown through local `toISODate`. In UTC+12 or later it displays the next day.
7. **Import does not check `settings.currentUserId`** (storage.ts:131). A file with an unknown current user imports fine. The app then acts as "Unknown".
8. **First-name mentions are ambiguous** (mentions.ts:6). `@Linh` notifies every user whose first name is Linh.

## Strengths
- Every write goes through a pure, tested `mutations.ts` that takes the actor and the time as parameters.
- Security is done right. Markdown is parsed to tokens and rendered as React elements, `safeHref` allows only http(s), mailto and relative links, and external links get `noopener`.
- Robust persistence: corrupt data is backed up with a toast, and write failures are surfaced.
- Good accessibility on the hard parts: an ARIA combobox palette, `<dialog>`-based modals, keyboard move buttons on the board, `aria-sort`, and a table alternative for the chart.
- Tokenised UI: 0 `dark:` variants, and only 2 palette classes (`text-white` NotificationsMenu.tsx:50, `bg-black/40` AppShell.tsx:161).

## Weaknesses
- NOTES.md is missing, although the spec explicitly requires it.
- Local form state is seeded once and never re-synced (bugs 2 and 3). This is a systemic pattern in the detail and settings views.
- Duplication: `COLOR_NAMES` is copied into 3 files (ProjectDialog, LabelsView, SettingsView), the color radiogroup is copied 3 times, and priority-name maps are copied 3 times. Team and Settings hand-roll the page header instead of using `PageHeader`.
- Largest files: TaskDetailView.tsx 603 lines, mutations.ts 531, TasksView.tsx 280. `buildIndex` runs on every provider render without memoisation.
- Accessibility gaps: the off-canvas sidebar stays in the tab order when closed, the color radiogroups have no arrow-key navigation, and focus is not managed in the notification dropdown.

## Verdict
This is a strong, close-to-complete take-home. The domain logic is pure and tested, persistence and import are safe and validated, and the design system is followed closely. The remaining issues are UI state bugs (stale local state, the text-filter spacing) and a missing NOTES.md, not structural flaws. I would advance this candidate; they write maintainable React and TypeScript at a solid senior level.

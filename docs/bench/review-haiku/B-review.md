## Score: 82/100

| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 27.5/30 | 55/60: all 30 present, 5 partial |
| Correctness | 15/20 | Pure immutable ops are solid. Several real bugs (dropped email, read-only leaks, stale filter text) |
| Security & robustness | 8/10 | Markdown renders React nodes only, with `safeHref`. Import/load validated, corrupt data backed up + toast. Nested arrays not validated |
| Design-system adherence | 9/10 | UI kit used throughout. 0 raw hex, 1 palette class (`bg-black/40`, AppShell.tsx:113), 0 `dark:` |
| Accessibility | 8/10 | `<dialog>` modals, ARIA combobox palette, board keyboard menu, `aria-sort`. Weak calendar grid semantics and popovers |
| Tests | 7/10 | 43/43 pass (6 files). Real behaviour tests for ops, filters, markdown, validation. No stats tests, no UI tests |
| Architecture | 7.5/10 | Clean `useSyncExternalStore` store + pure ops.ts. No NOTES.md, some duplication |

typecheck and lint are clean.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:16-26, mobile overlay :111 |
| 2 | Theme | 2 | layout.tsx:15 no-flash script; AppShell.tsx:65 |
| 3 | Command palette | 2 | Palette.tsx + search.ts |
| 4 | Shortcuts | 2 | AppShell.tsx:79-101 |
| 5 | KPI cards | 1 | "Done in last 7 days" links to all done tasks (Dashboard.tsx:27) |
| 6 | Completion chart | 2 | Dashboard.tsx:104 SVG, titles + sr-only table |
| 7 | Upcoming/recent | 2 | Dashboard.tsx:20-24 |
| 8 | Project list | 2 | Projects.tsx |
| 9 | Project CRUD/archive | 1 | Read-only leaks (TaskDetail.tsx:75, :263) |
| 10 | Project overview | 2 | Project.tsx:29-127 |
| 11 | Task create/edit modal | 1 | Create modal only; editing is inline on the detail page |
| 12 | Task detail | 2 | TaskDetail.tsx, not-found :33 |
| 13 | Subtasks | 2 | TaskDetail.tsx:218-284 |
| 14 | Comments/mentions | 2 | markdown.ts, ops.ts addComment |
| 15 | Delete + Undo | 2 | Task, comment and subtask toasts |
| 16 | Recurring | 2 | recurrence.ts, dates.ts addMonths clamp |
| 17 | Time tracking | 2 | ops.ts timers, Timer.tsx |
| 18 | Kanban | 2 | Project.tsx:156-258 DnD + ↑/↓/select |
| 19 | Tasks table | 2 | Tasks.tsx sort, 20/page |
| 20 | Filters | 2 | filters.ts URL round-trip, FilterBar |
| 21 | Bulk actions | 2 | Tasks.tsx:65-182 |
| 22 | My tasks | 2 | MyTasks.tsx |
| 23 | Calendar | 2 | Calendar.tsx |
| 24 | Team | 2 | Team.tsx, validation.ts guards |
| 25 | Activity log | 1 | Comment delete, restores and profile edits not logged (ops.ts:210) |
| 26 | Notifications | 1 | Dot only, no visible count (Notifications.tsx:40) |
| 27 | Reports | 2 | Reports.tsx, csv.ts |
| 28 | Labels | 2 | Labels.tsx |
| 29 | Data | 2 | DataSettings.tsx preview + confirm |
| 30 | Settings | 2 | Settings.tsx |

## Top bugs
1. **Settings.tsx:95**: the profile validates email but saves only name and color. An edited email shows "Profile saved" and is lost.
2. **TaskDetail.tsx:75, :263**: `EditableText` has no `disabled` prop. On an archived project you can still rename the task and its subtasks, and comments stay enabled.
3. **Tasks.tsx:76-99**: bulk delete skips the archived filter that `bulk()` applies (:65-70), so tasks in archived projects get deleted.
4. **Tasks.tsx:164 + FilterBar.tsx:55**: the empty-state "Clear filters" resets the URL but not the local `text`. The input keeps showing the old query.
5. **Tasks.tsx:37**: selection persists across filter and page changes, so bulk actions can hit rows the user can't see.
6. **Dashboard.tsx:27**: the KPI count (done in the last 7 days) and the linked list (all done tasks) disagree.
7. **ops.ts:210-218**: comment delete and the Undo-restores append no Activity.
8. **Notifications.tsx:17-18**: unread is counted after `slice(0,20)`, so older unread notifications are ignored.

## Strengths
- A pure `(AppData)=>AppData` ops layer that records activity and notifications centrally. It is easy to test.
- Hydration-safe store (null server snapshot + `Gate`) and a no-flash theme script.
- Safe token-based markdown. Validated import/load, with the corrupt copy preserved.
- Strong use of design tokens and the UI kit.
- Thoughtful accessibility details: `aria-activedescendant`, sr-only "(overdue)", chart table, board keyboard controls.

## Weaknesses
- NOTES.md is missing, although the spec requires it.
- Archived read-only is enforced per widget, not in ops (`updateTask` has no check), so it leaks.
- Duplication: the task code is rebuilt inline (Tasks.tsx, Timer.tsx, Calendar.tsx) instead of using `codeOf`, and profile saving bypasses ops. Largest files: TaskDetail.tsx 404, ops.ts 360, Project.tsx 259 (overview and board mixed).
- No tests for stats/KPIs or for components.
- Import validation skips subtask, time-entry and timer element shapes.

## Verdict
A well-engineered, nearly complete submission. The architecture is sound, input handling is safe, and it follows the design system closely. The bugs are spec-edge issues rather than structural ones: a dropped email field, archive read-only leaks and a stale filter input. Strong hire signal for a mid-to-senior frontend role, conditional on tighter spec compliance.

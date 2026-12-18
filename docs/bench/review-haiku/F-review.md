## Score: 88/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29.5/30 | 59/60. Every feature is built; the task detail page is the only partial one. |
| Correctness | 16/20 | Pure, well-tested mutations, but cancelling a nested confirm dialog closes the parent modal, and there are a few logic gaps. |
| Security & robustness | 9/10 | Markdown is parsed into React nodes (no raw HTML), import is validated deeply with reference checks, corrupt storage is backed up. No CSV formula escaping. |
| Design-system adherence | 9/10 | 0 Tailwind palette classes, 0 `dark:` variants, 0 hex colors in non-test app code (the 14 hex hits are tests and fixtures). Status in the table is plain text, not a toned badge. |
| Accessibility | 8/10 | Native `<dialog>`, an ARIA combobox palette, a board "Move" menu, `aria-sort`. The detail title is edit-by-click only and the mobile nav has no focus handling. |
| Tests | 9/10 | 23 files, 144/144 pass. They test behaviour (undo, timers, recurrence, id reuse, archived rules), not snapshots. |
| Architecture | 8/10 | `commit(fn)` over pure `Result`-returning mutations is clean. Some helper duplication, constants exported from a component, and NOTES.md is missing. |

## Feature matrix
| # | Feature | Pts | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:33-43, Sidebar.tsx:25 active link, mobile overlay |
| 2 | Theme | 2 | ThemeScript.tsx (pre-paint), ThemeSync.tsx, ThemeToggle.tsx |
| 3 | Command palette | 2 | CommandPalette.tsx: fuzzy search, arrow keys, Enter, actions |
| 4 | Shortcuts | 2 | Shortcuts.tsx:24-38, shortcuts.ts ignores typing |
| 5 | KPI cards | 2 | (app)/page.tsx:31-35, filtered links incl. `completed=7d` |
| 6 | Completion chart | 2 | CompletionChart.tsx aria-label per bar + table |
| 7 | Upcoming/recent | 2 | page.tsx:23-26 |
| 8 | Project list | 2 | ProjectsList.tsx, ProjectCard.tsx |
| 9 | Project CRUD/archive | 2 | ProjectModal.tsx, collab.ts:62-105; archive enforced in mutations |
| 10 | Project overview | 2 | ProjectOverview.tsx |
| 11 | Task modal | 2 | TaskModal.tsx, validation.ts:18; members-only assignee |
| 12 | Task detail | 1 | TaskDetail.tsx: description not editable inline, no edit/delete entry point, title edits only by mouse (:206) |
| 13 | Subtasks | 2 | TaskDetail.tsx:250-263, tasks.ts:220-267 |
| 14 | Comments/markdown/mentions | 2 | markdown.ts, Markdown.tsx, collab.ts:19-37 |
| 15 | Delete with Undo | 2 | TaskModal.tsx:62, TaskDetail.tsx:187/193, BulkBar.tsx:180 (single-task delete only via the edit modal) |
| 16 | Recurring | 2 | recurrence.ts, dates.ts:21 month clamp |
| 17 | Time tracking | 2 | tasks.ts:270-304, TimerBar.tsx |
| 18 | Kanban | 2 | Board.tsx, BoardCard.tsx native DnD + Move menu |
| 19 | Tasks table | 2 | TasksTable.tsx sort/reverse/pagination |
| 20 | Filters | 2 | TaskFilters.tsx URL-backed, Clear, empty state |
| 21 | Bulk actions | 2 | BulkBar.tsx |
| 22 | My tasks | 2 | my-tasks/page.tsx groups + Mark done |
| 23 | Calendar | 2 | CalendarGrid.tsx, dates.ts:415 week start |
| 24 | Team | 2 | TeamTable.tsx, collab.ts:111-153 |
| 25 | Activity log | 2 | activity/page.tsx, activityFilter.ts |
| 26 | Notifications | 2 | Notifications.tsx, notifyAssignee tasks.ts:40 |
| 27 | Reports + CSV | 2 | ReportsView.tsx, reports.ts, csv.ts |
| 28 | Labels | 2 | LabelsManager.tsx, collab.ts:157-195 |
| 29 | Data import/export/reset | 2 | DataManager.tsx, teamdata.ts, storage.ts:17 |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Cancelling a nested confirm closes the parent modal.** React passes the non-bubbling `close` event up the React tree (confirmed in react-dom: only scroll events stay on the target). So Cancel or Esc on "Delete task?" (TaskModal.tsx:120) or "Archive project?" (ProjectModal.tsx:166) also fires the outer `onClose`. The whole edit form closes and unsaved edits are lost.
2. **Recurring tasks duplicate.** tasks.ts:134 creates a copy on every move into done. Done → To do → Done spawns a second next occurrence.
3. **Admins can manage owners.** collab.ts:126-142 only checks `canManage`. An admin can demote or remove an owner while another owner exists, or promote themselves to owner.
4. **Project membership edits leave stale assignees.** updateProject (collab.ts:82) does not unassign tasks of a removed member, so tasks stay assigned to a non-member.
5. **Text filter ignores task codes.** tasks.ts:297 matches the title only, so searching "WEB-12" in the table returns nothing.
6. **Single-task delete is hard to reach.** It only exists in the edit modal, which only the command palette opens (CommandPalette.tsx:39). There is no edit or delete action on /tasks/[id].
7. **Timer display has no hours.** TimerBar.tsx:255 shows mm:ss, so 2 hours displays as "120:00". The timer also sits in a strip below the top bar, not inside it.
8. **@mentions match first names only.** collab.ts:21: users who share a first name are all notified.

## Strengths
- A pure mutation layer (`Result`, `commit`) with careful undo: id-collision handling and timer re-arming (tasks.ts:184-204).
- Thorough import and storage validation (cross-references, enums, dates). Corrupt data is backed up to `.bak` and a toast is shown (AppProvider.tsx:30-36).
- A safe custom markdown tokenizer: href allow-list, protocol-relative links blocked, no `innerHTML`.
- Strict token use: 0 palette classes and 0 `dark:` variants, and the UI kit is reused throughout.
- Typecheck and lint are clean. 144 meaningful tests cover the edge cases the spec calls out.

## Weaknesses
- The task detail page is incomplete as an editor: no inline description editing, no delete, and the title can't be edited from the keyboard.
- Helpers are duplicated (`cap` in 3 files, `hm` in 2, `COLOR_NAMES` in 2). STATUSES and PRIORITIES are exported from the TaskModal component.
- Dense one-line JSX (e.g. TaskDetail.tsx:216-229) hurts readability. The 3 largest files are mutations/tasks.ts 310, collab.ts 215 and TaskDetail.tsx 184 lines.
- NOTES.md, which the spec requires, is missing.
- No protection against CSV formula injection. The mobile nav dialog and the Move menu have no focus trapping or arrow-key navigation.

## Verdict
This is a strong, disciplined submission. All 30 features are present, the domain logic is pure and well-tested, the data handling is robust, and design-system compliance is near-perfect. The remaining issues are polish: the nested-dialog close bug, a few permission and logic gaps, and a thin task-detail editor. It reads as solid senior-level work, a clear hire for a take-home.

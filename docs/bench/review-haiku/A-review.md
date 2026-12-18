## Score: 87/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29.5/30 | 59/60: all 30 features present; board reordering within a column is off by one |
| Correctness | 15/20 | Crash on manual time entry, stale profile state, dead bulk "Unassigned" |
| Security & robustness | 9/10 | No user HTML injected, link allow-list, deep import validation, corrupt-data fallback with toast |
| Design-system adherence | 9/10 | 2 hex, 2 palette classes (`text-white`, `bg-black/40`), 0 `dark:` |
| Accessibility | 8/10 | Native dialogs, combobox palette, board move buttons; bell dropdown has no focus management |
| Tests | 8/10 | 65/65 pass, behavioural tests plus RTL form/palette tests; stats untested |
| Architecture | 8/10 | Pure mutations and thin routes; some duplication, dead exports, NOTES.md missing |

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | Sidebar.tsx:24-73 |
| 2 | Theme | 2 | layout.tsx:17 no-flash script |
| 3 | Command palette | 2 | CommandPalette.tsx:34-58 |
| 4 | Shortcuts | 2 | GlobalKeys.tsx:23-53 |
| 5 | KPI cards | 2 | Dashboard.tsx:33-38 |
| 6 | Completion chart | 2 | Dashboard.tsx:63-83 SVG + sr-only table |
| 7 | Upcoming/recent | 2 | Dashboard.tsx:28,91 |
| 8 | Project list | 2 | Projects.tsx:32-79 |
| 9 | Project CRUD/archive | 2 | ProjectForm.tsx; ProjectDetail.tsx:121 |
| 10 | Project overview | 2 | ProjectDetail.tsx:63-117 |
| 11 | Task form | 2 | TaskFormModal.tsx; mutations.ts:56 |
| 12 | Task detail | 2 | TaskDetail.tsx:34-204 |
| 13 | Subtasks | 2 | TaskDetail.tsx:247-307 |
| 14 | Comments | 2 | markdown.tsx; mutations.ts:262 |
| 15 | Delete with Undo | 2 | Toast.tsx:24 5s; restore* |
| 16 | Recurring | 2 | recurrence.ts; dates.ts:46 |
| 17 | Time tracking | 2 | TimerBar.tsx; mutations.ts:282-317 |
| 18 | Kanban board | 1 | Board.tsx; within-column drop off by one |
| 19 | Tasks table | 2 | TasksTable.tsx:18,65 |
| 20 | Filters | 2 | tasks.ts:28-106; useQueryFilters.ts |
| 21 | Bulk actions | 2 | TasksTable.tsx:77-114 |
| 22 | My tasks | 2 | MyTasks.tsx:39-90 |
| 23 | Calendar | 2 | Calendar.tsx:29,98,107 |
| 24 | Team | 2 | Team.tsx; mutations.ts:377-394 |
| 25 | Activity log | 2 | Activity.tsx:22-59 |
| 26 | Notifications | 2 | NotificationsMenu.tsx |
| 27 | Reports | 2 | Reports.tsx; csv.ts |
| 28 | Labels | 2 | LabelsSettings.tsx:81 |
| 29 | Data | 2 | DataSettings.tsx; storage.ts:21 |
| 30 | Settings | 2 | Settings.tsx |

## Top bugs
1. **Manual time entry with no date crashes the app.** mutations.ts:310: clear the date (TaskDetail.tsx:390) and `new Date(NaN…).toISOString()` throws a RangeError in the `setData` updater. With no error boundary, the whole app goes down.
2. **Profile form keeps the previous user's name.** Settings.tsx:22 `useState(me.name)`: switch "Acting as" to Minh, click Save profile, and Minh is renamed to the previous user's name.
3. **Downward drag lands one slot too low.** Board.tsx:127 passes the hovered index `i` to moveTaskTo (mutations.ts:154), which first removes the dragged card. Dropping A on C in [A,B,C,D] gives [B,C,A,D], not [B,A,C,D]. With filters on, the filtered index is applied to the unfiltered column.
4. **Bulk "Unassigned" does nothing.** TasksTable.tsx:137-139: that option's value is `""`, and the handler ignores `""`.
5. **Archived-project edits report success but change nothing.** Edit stays enabled (ProjectDetail.tsx:52, Projects.tsx:58). updateProject returns early for archived projects, yet the toast says "Project saved". Bulk actions on archived tasks do the same.
6. **Multi-word mentions repeat the surname.** markdown.tsx:57: "@Minh Nguyen" renders as "@Minh Nguyen Nguyen". The token matches only "@Minh", but the mark prints the full name.
7. **KPI counts don't match their links.** stats.ts:13-20 counts only active projects for open and overdue, but `/tasks?due=overdue` lists archived ones too. `doneLast7` counts every project.
8. **Some deletes are never logged.** Comment delete and subtask changes write no activity (mutations.ts:269), and undoing a task delete doesn't restore its running timer.

## Strengths
- Every write goes through a pure, unit-tested function in `lib/mutations.ts` with a single `Ctx` (actor and clock).
- Markdown is built from React nodes with a URL allow-list. The only `dangerouslySetInnerHTML` is a static theme script.
- Import validation is thorough: shape, nested items and cross-references, with readable errors and a preview before anything is replaced.
- Lint and typecheck are clean, there are no `dark:` variants, and token use is close to perfect.

## Weaknesses
- NOTES.md, which the spec requires, is missing.
- Duplicated code: `localDay`/`localDayOf` (TaskDetail.tsx:211,417) duplicate `dayOfTimestamp`, and COLOR_NAMES is copied in two files. Several exports are unused (settingsOf, isRole, isDateFormat, statusLabel, daysUntilDue).
- Largest files: mutations.ts 471 lines, TaskDetail.tsx 420, TasksTable.tsx 236. TimeCard takes 12 props.
- The bell dropdown and mobile nav don't trap or return focus, avatar swatches are labelled with hex codes, and the CSV export doesn't escape formula injection.

## Verdict
A strong, well-structured submission. The domain logic is clean, pure and tested, and almost the whole spec is built carefully. The bugs are real but sit at the edges (one crash path, stale form state, board drag-and-drop order). I'd hire; it's above a typical take-home but a little short of production-ready.

## Score: 83/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 58/60: all 30 features present; one KPI link and activity coverage partial |
| Correctness | 15/20 | Sound core; bugs in drag-drop placement, import robustness, date format, theme toggle |
| Security & robustness | 7/10 | No innerHTML for markdown, URL allowlist, try/catch storage; nested import validation shallow |
| Design-system adherence | 9/10 | 0 raw hex in built code, 3 palette classes, 0 `dark:` variants |
| Accessibility | 8/10 | Native dialogs, labels, combobox palette, board move controls; mobile nav has no Esc/focus trap |
| Tests | 7/10 | 43/43 pass in 5 files; real lib tests, page tests are smoke only |
| Architecture | 8/10 | Pure reducers + `useSyncExternalStore`; very dense lines, duplicated helpers, no NOTES.md |

## Feature matrix
| # | Feature | Pts | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | Shell.tsx:118-169 |
| 2 | Theme | 2 | layout.tsx:17, Shell.tsx:24 |
| 3 | Command palette | 2 | Palette.tsx, fuzzy.ts |
| 4 | Shortcuts | 2 | Shell.tsx:100-114, 174 |
| 5 | KPI cards | 1 | page.tsx:46, "done 7d" links to all done |
| 6 | Completion chart | 2 | page.tsx:10-37, sr-only table |
| 7 | Upcoming/recent | 2 | page.tsx:49-86 |
| 8 | Project list | 2 | projects/page.tsx |
| 9 | Project CRUD/archive | 2 | ProjectModal.tsx, actions.ts:167-189 |
| 10 | Project overview | 2 | projects/[id]/page.tsx |
| 11 | Task modal | 2 | TaskModal.tsx, actions.ts:28,49 |
| 12 | Task detail | 2 | tasks/[id]/page.tsx, NotFound :123 |
| 13 | Subtasks | 2 | tasks/[id]/page.tsx:16-46 |
| 14 | Comments/mentions | 2 | markdown.ts, bits.tsx:38 |
| 15 | Delete + Undo | 2 | context.tsx:55-78 |
| 16 | Recurring | 2 | actions.ts:63, dates.ts:18 |
| 17 | Time tracking | 2 | actions.ts:146-163, Shell.tsx:157 |
| 18 | Kanban | 2 | board/page.tsx DnD + select/↑↓ |
| 19 | Tasks table | 2 | tasks/page.tsx |
| 20 | Filters | 2 | filters.ts, FilterBar.tsx |
| 21 | Bulk actions | 2 | tasks/page.tsx:55-69 |
| 22 | My tasks | 2 | my-tasks/page.tsx |
| 23 | Calendar | 2 | calendar/page.tsx |
| 24 | Team | 2 | team/page.tsx, actions.ts:192-222 |
| 25 | Activity log | 1 | comment delete unlogged, actions.ts:142 |
| 26 | Notifications | 2 | Shell.tsx:45-87 |
| 27 | Reports | 2 | reports/page.tsx, csv.ts |
| 28 | Labels | 2 | settings/labels/page.tsx |
| 29 | Data | 2 | settings/data/page.tsx |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Drag-drop placement.** board/page.tsx:74 maps `next === drag` to `null`, which means "end of column". Hovering over the lower half of the card just above the dragged card sends it to the bottom.
2. **Import/load crash.** validate.ts:13-21 checks only a few fields per item. A comment without `createdAt` crashes tasks/[id]/page.tsx:51, and a numeric `dueDate` crashes dates.ts:37. The same validator guards localStorage.
3. **KPI link.** page.tsx:46 sends "Done in last 7 days" to `/tasks?status=done`, which lists every done task.
4. **Date format.** tasks/[id]/page.tsx:93 shows time-entry dates as raw ISO and ignores `dateFormat`.
5. **Theme toggle.** Shell.tsx:131/164: with "system" on a dark OS, the first click changes nothing visible.
6. **Mentions.** Notify is case-insensitive (markdown.ts:24) but highlight is case-sensitive (:31), so `@linh` notifies without being highlighted.
7. **Activity gap.** Comment delete is not logged (actions.ts:142).
8. **Undo/bulk delete.** `restoreTask` (actions.ts:117) leaves out the deleted timer. Bulk delete ignores archived (read-only) projects (tasks/page.tsx:44).

## Strengths
- Pure, tested reducers (`lib/actions.ts`), one clock module, hydration-safe store (store.ts:52).
- Safe markdown: tokens rendered as React nodes, `http(s)`/`mailto` allowlist (markdown.ts:12).
- Token discipline: 0 hex (the only hex is in lib.test.ts:158). 3 palette classes in built code (`text-white` ×2, `bg-black/40`); 2 more are in the starter ui kit.
- Edge rules done well: last-owner and self-removal guards, members-only assignees, archived projects read-only through a disabled fieldset, URL-persisted sort, filters and page.
- Good a11y basics: aria-sort, non-colour overdue marker (bits.tsx:26), labelled board controls.

## Weaknesses
- Import validation is shallow: no checks on nested items, enums such as recurrence or activity type, or references between records.
- Very dense one-line handlers (tasks/page.tsx:58-64, tasks/[id]/page.tsx:168).
- Task-code helper duplicated 4 times (actions.ts:12, filters.ts:51, bits.tsx:29, Palette.tsx:27).
- No tests for store corruption fallback, drag-drop index logic or import UI; page tests only check an h1.
- NOTES.md missing (the spec requires it); README is the template. Largest files: actions.ts 249, Shell.tsx 207, tasks/[id]/page.tsx 184 lines.

## Verdict
A strong, nearly feature-complete submission with disciplined architecture: pure reducers, one store and one clock, safe markdown, and faithful use of the design system. typecheck, lint and all 43 tests pass. The gaps are robustness (shallow import validation), a few UX bugs, dense code style and the missing NOTES.md. A clear hire signal for mid-to-senior.

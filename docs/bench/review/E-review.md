## Score: 84/100

| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29.5/30 | 59/60. All 30 features are present. Activity logging has gaps. |
| Correctness | 16/20 | Pure reducers are solid. Bugs are edge cases: bulk selection leak, a mislabeled activity type, task-number reuse after Undo. |
| Security & robustness | 7/10 | Markdown renders as React nodes with a safe-URL allowlist. Import and storage validation is shallow: nested fields are not type-checked. |
| Design-system adherence | 9/10 | Uses the UI kit and tokens throughout. 0 raw hex and 0 palette classes in built code. Dark mode works through tokens. |
| Accessibility | 8/10 | Native `<dialog>` modals, combobox palette, board move buttons, sr-only chart table. Mobile menu has no focus trap. |
| Tests | 7/10 | 32/32 pass across 5 files. They test real behaviour in pure logic, but there are no UI tests and a few weak assertions. |
| Architecture | 8/10 | Clean reducers behind `useSyncExternalStore`. Largest files: ops.ts 307, AppShell.tsx 249, AppProvider.tsx 176 lines. No NOTES.md. |

Typecheck, lint and tests all pass (32/32). Build was not run (the rubric doesn't allow it).

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:24-50,194-216 |
| 2 | Theme | 2 | layout.tsx:14 pre-paint script |
| 3 | Command palette | 2 | CommandPalette.tsx |
| 4 | Shortcuts | 2 | ui-context.tsx:55-76 |
| 5 | KPI cards | 2 | (app)/page.tsx:36-39 |
| 6 | Completion chart | 2 | BarChart.tsx (sr-only table) |
| 7 | Upcoming/recent | 2 | (app)/page.tsx:26-30 |
| 8 | Project list | 2 | projects/page.tsx |
| 9 | Project CRUD/archive | 2 | ProjectForm.tsx; validation.ts:25-38 |
| 10 | Project overview | 2 | projects/[id]/page.tsx |
| 11 | Task form | 2 | TaskForm.tsx; ops.ts:44 |
| 12 | Task detail | 2 | tasks/[id]/page.tsx:76 |
| 13 | Subtasks | 2 | Subtasks.tsx |
| 14 | Comments/markdown | 2 | markdown.ts; ops.ts:195 |
| 15 | Delete + Undo | 2 | AppProvider.tsx:98-134 |
| 16 | Recurring | 2 | ops.ts:85-126; dates.ts:26-32 |
| 17 | Time tracking | 2 | TimeTracking.tsx; `data.timers` |
| 18 | Kanban | 2 | Board.tsx; TaskCard.tsx:58-62 |
| 19 | Tasks table | 2 | tasks/page.tsx |
| 20 | Filters | 2 | filters.tsx (URL sync) |
| 21 | Bulk actions | 2 | tasks/page.tsx:59-77 |
| 22 | My tasks | 2 | my-tasks/page.tsx |
| 23 | Calendar | 2 | calendar/page.tsx |
| 24 | Team | 2 | validation.ts:50-75 |
| 25 | Activity log | 1 | Comment delete and time entries not logged; ops.ts:277 |
| 26 | Notifications | 2 | AppShell.tsx:83-144 |
| 27 | Reports | 2 | stats.ts:45-92; csv.ts |
| 28 | Labels | 2 | settings/labels/page.tsx |
| 29 | Data | 2 | settings/data/page.tsx |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Bulk actions hit hidden rows.** tasks/page.tsx:27,37. Selection survives filter and page changes. Failure: select 5 rows, filter them out, bulk delete; the hidden tasks are deleted.
2. **Malformed import can crash the app.** importData.ts:18,36 checks only `id` and a few task fields. Failure: a comment with a numeric `body` passes, then markdown.ts:90 throws and the task page crashes (no error boundary).
3. **Wrong activity type.** ops.ts:277 logs role changes as `member.added`. Failure: the "Member added" filter shows role changes.
4. **Undo can duplicate a task code.** ops.ts:44-46,156-159. Failure: delete PROJ-13, create a task (also 13), press Undo; two tasks are PROJ-13.
5. **Bulk reassign ignores membership.** tasks/page.tsx:65-68 lists all users. Failure: a task is assigned to a non-member.
6. **Done-7d KPI links to all done tasks.** (app)/page.tsx:38. Failure: the card says 4, the view shows 30.
7. **Stale `today`.** AppProvider.tsx:165 recomputes it only when data changes. Failure: a tab open past midnight shows wrong overdue and today views.
8. **Silent write failure.** store.ts:46: the `saveData` result is ignored. Failure: with storage full, changes vanish on reload with no message.

## Strengths
- Every mutation is a pure reducer in `ops.ts`, and the store uses `useSyncExternalStore`. Hydration is handled correctly, with a cross-tab `storage` listener.
- The markdown renderer is safe: React nodes only, an http/mailto allowlist, and raw HTML stays as text (it has a test).
- Design-system discipline is excellent: 0 raw hex outside starter, seed and test files, and the 3 palette classes are all in the starter `ui/`.
- Archived read-only mode is enforced consistently: in the form, board, detail page and bulk actions.

## Weaknesses
- NOTES.md is missing, although the spec requires it, and README is the create-next-app boilerplate.
- Import and storage validation stops at the top level.
- There are no UI or component tests. Some tests are weak: ops.test.ts:34 is a tautology, and the test at :36 says "no due date" but sets one.
- The mobile nav dialog has no focus trap and does not return focus. Color swatches are announced as raw hex values (ProjectForm.tsx:61).
- Activity coverage is incomplete (see #25).

## Verdict
This is a strong, well-structured submission. It covers essentially the whole spec, with a clean reducer and store design and excellent design-system discipline. The bugs are edge cases rather than broken flows. The main misses are shallow import validation, leaking bulk selection, and the missing NOTES.md. I would recommend hiring; it is above the solid take-home bar.

## Score: 85/100
| Area | Score | One-line justification |
|---|---|---|
| Feature completeness | 29/30 | 59/60; only activity logging is partial |
| Correctness | 16/20 | Pure ops; TZ date shift, archived read-only gaps, stale theme icon |
| Security & robustness | 7/10 | Safe markdown; shallow import validation can brick app |
| Design-system adherence | 9/10 | UI kit + tokens; 0 raw hex, 3 palette classes |
| Accessibility | 8/10 | Good labels/dialogs/board alternative; calendar cells mouse-only |
| Tests | 8/10 | 34/34 pass; real behaviour tests, no board/table UI tests |
| Architecture | 8/10 | Clean store + pure ops; dense one-liners, no NOTES.md |

typecheck: clean · lint: clean · test: 34 passed, 0 failed.

## Feature matrix
| # | Feature | Score | Evidence |
|---|---|---|---|
| 1 | App shell | 2 | AppShell.tsx:18-28, :92-97 |
| 2 | Theme | 2 | ThemeSync.tsx:23, AppShell.tsx:127 |
| 3 | Command palette | 2 | CommandPalette.tsx:25-57 |
| 4 | Shortcuts | 2 | Shortcuts.tsx:21-50 |
| 5 | KPI cards | 2 | page.tsx:52-57 |
| 6 | Completion chart | 2 | page.tsx:11-44 (sr-only table) |
| 7 | Upcoming/recent | 2 | page.tsx:50-51, dueSoon filters.ts:153 |
| 8 | Project list | 2 | projects/page.tsx:10-41 |
| 9 | Project CRUD/archive | 2 | validate.ts:7-15, projects/[id]/page.tsx:22-30 |
| 10 | Project overview | 2 | projects/[id]/page.tsx:62-83 |
| 11 | Task modal | 2 | TaskFormModal.tsx:32-56, ops.ts:60 |
| 12 | Task detail | 2 | tasks/[id]/page.tsx:20-126 |
| 13 | Subtasks | 2 | tasks/[id]/page.tsx:128-178, ops.ts:180-198 |
| 14 | Comments/markdown/mentions | 2 | markdown.ts, ops.ts:202-214 |
| 15 | Delete + Undo | 2 | tasks/[id]/page.tsx:41,134,250 |
| 16 | Recurring | 2 | dates.ts:23-30, ops.ts:106-120 |
| 17 | Time tracking | 2 | ops.ts:227-247, AppShell.tsx:142 |
| 18 | Kanban | 2 | board/page.tsx:37-56, :97-103 |
| 19 | Tasks table | 2 | tasks/page.tsx:13,56,121 |
| 20 | Filters | 2 | FilterBar.tsx:12-26, filters.ts:62 |
| 21 | Bulk actions | 2 | tasks/page.tsx:72-99 |
| 22 | My tasks | 2 | filters.ts:136-150 |
| 23 | Calendar | 2 | calendar/page.tsx:20,78 |
| 24 | Team | 2 | ops.ts:292-313 |
| 25 | Activity log | 1 | role change typed `member.added` (ops.ts:297); comment delete/subtask edits unlogged |
| 26 | Notifications | 2 | AppShell.tsx:167-210 |
| 27 | Reports | 2 | stats.ts:43-82, csv.ts |
| 28 | Labels | 2 | validate.ts:29-37, labels/page.tsx:45 |
| 29 | Data import/export/reset | 2 | settings/data/page.tsx:35-44 |
| 30 | Settings | 2 | settings/page.tsx |

## Top bugs
1. **Import/storage validation is shallow** (validate.ts:79-97): comments/activity/notifications items, subtasks, timeEntries and `timers` are never shape-checked. Import a file with a notification missing `at` → `b.at.localeCompare` throws at AppShell.tsx:180 on every page; storage reuses this validator (storage.ts:12), so reload never recovers.
2. **Manual time entry date shifts in UTC+ zones** (ops.ts:244 stores `new Date(date+"T09:00").toISOString()`, page shows `startedAt.slice(0,10)` at tasks/[id]/page.tsx:218): in UTC+10, logging for 18 Dec displays 17 Dec.
3. **Archived "read-only" leaks**: Delete is enabled on archived tasks (tasks/[id]/page.tsx:73, deleteTask has no archived check ops.ts:138); comments still addable; bulk status change silently no-ops on archived tasks (ops.ts:83).
4. **Theme toggle icon/label stale** (AppShell.tsx:113): `dark` read from DOM during render, but `data-theme` is updated in ThemeSync's effect afterwards → after clicking, icon and aria-label show the old state until another render.
5. **Role change mislabelled** (ops.ts:297) as `member.added`, so the Activity type filter shows role changes as "Member added".
6. **Text filter round-trips through `router.replace` per keystroke** (FilterBar.tsx:21,44): input value comes from the URL, so fast typing can drop characters.
7. **Undo of task delete doesn't restore a running timer** (ops.ts:147 removes timer; restoreTask :153 doesn't re-add) — timer silently lost.
8. KPI "Done in last 7 days" links to `/tasks?status=done` (page.tsx:55), showing all-time done tasks.

## Strengths
- All state transitions are pure, immutable functions in `src/lib/ops.ts`, persisted through a small `useSyncExternalStore` store with cross-tab `storage` sync (store.ts:22-31).
- Safe markdown: token parser + React rendering, `javascript:` (incl. whitespace-obfuscated) rejected; a DOM test proves it.
- No-flash theme via inline pre-hydration script; clock read in one place (clock.ts) and tests use fake timers.
- Board has both native HTML5 DnD with drop indicator and a keyboard alternative (column select + up/down).
- Typecheck, lint, tests clean; `Field` wires labels/errors/aria-describedby.

## Weaknesses
- Robustness depends on a validator that only checks top-level and task shape (bug 1).
- NOTES.md required by the spec is missing.
- Very dense code: many 200+ char JSX one-liners; largest files `src/lib/ops.ts` 320, `src/app/(app)/tasks/[id]/page.tsx` 296, `src/components/AppShell.tsx` 213 lines; one `eslint-disable exhaustive-deps` (tasks/page.tsx:44).
- A11y gaps: calendar day cell is a `div onClick` (calendar/page.tsx:48) under a row-less `role="grid"`; mobile nav has no focus trap.
- No UI tests for board/table/import; design grep: 0 raw hex, 3 raw palette classes in built code (AppShell.tsx:95 `bg-black/40`, :186 `text-white`, calendar/page.tsx:65 `text-white`).

## Verdict
A strong, near-complete take-home: every feature is implemented with a clean pure-logic core, safe markdown and real (if not exhaustive) unit tests, and all quality gates pass. The main risks are a shallow data validator that can brick the app on a crafted import, a timezone slip in time entries, and terse code density; I'd hire, with a note to tighten validation and readability.

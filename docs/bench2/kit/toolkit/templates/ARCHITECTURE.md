# Architecture

Where code goes. Keep to it; the toolkit's gates check the dependency rules.

| Path | Holds | May import |
|---|---|---|
| `src/app/**` | Routes only: thin `page.tsx`/`layout.tsx` that compose feature components. No business logic. | anything below |
| `src/components/<feature>/` | Feature UI: `layout/`, `tasks/`, `projects/`, `dashboard/`, `settings/`, ... One component per file. | `components/ui`, `store`, `lib`, `hooks` |
| `src/components/ui/` | Provided UI kit (see DESIGN.md). Reuse it; do not re-create buttons, modals, selects, badges. | `lib` only |
| `src/store/` | The single data store: load/save `AppData`, the React context/hooks that read and update it. The only code that touches `localStorage`. | `lib`, `data` |
| `src/hooks/` | Reusable React hooks that are not the store. | `store`, `lib` |
| `src/lib/` | Pure TypeScript domain logic: dates, task rules, statistics, recurrence, filtering, formatting. No React, no Next, no browser storage. Unit-tested next to the file (`x.ts` + `x.test.ts`). | `lib`, `data` |
| `src/lib/clock.ts` | The one place that reads "now" (`new Date()`). | nothing |

Rules:
1. **One home per concept.** Date formatting/parsing/day-grouping lives in one module (`src/lib/date.ts`); task codes, status labels and the like in one module each. Before writing a helper, check the code catalog; extend the existing function instead of adding a parallel one.
2. **Direction of imports:** `app → components → store/hooks → lib`. Nothing imports from `src/app`. `src/lib` never imports React or components. No import cycles.
3. **Small files.** At most 300 lines per file; split by responsibility.
4. **Shared exports carry a one-line `/** JSDoc */`** saying what they do (the catalog shows it).
5. **Stay in scope.** Change what the request asks for. Do not reformat or refactor unrelated code; if something nearby is broken, note it in NOTES.md.

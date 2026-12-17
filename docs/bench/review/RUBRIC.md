# Senior code review rubric (blind)

You are a senior frontend engineer (Next.js / React / TypeScript, 10+ years) reviewing ONE codebase
for a take-home: "TeamDesk", a 30-feature project-management web app. The spec is SPEC.md, the design
system rules are DESIGN.md; both are in the project root. Data lives in localStorage (no backend).
The shared starter already provided: src/components/ui/* (design-system components), src/app/globals.css
(tokens), src/lib/types.ts, src/data/seed.ts, src/app/design/page.tsx. Judge what was BUILT on top.

Do NOT modify any file. Do NOT start a dev server. You MAY run, from the project root:
`npm run typecheck`, `npm run lint`, `npm test` (node_modules is present). Do not run `npm install`.

Score each area, citing evidence (file:line). Be concrete and fair; you will be compared with other reviewers
using the same rubric, so calibrate: 100 = production-ready, 70 = solid take-home, 50 = works but shaky.

1. Feature completeness (30 pts): for each of the 30 SPEC features give 0 (missing/broken), 1 (partial),
   2 (complete). Verify by reading code, not by trusting comments. Score = sum/60*30.
2. Correctness (20 pts): top real bugs (logic errors, stale state, broken persistence/import, date/timezone,
   wrong filters, missing route handling). Each with file:line and a 1-line failure scenario.
3. Security & robustness (10 pts): markdown/HTML rendering (XSS via dangerouslySetInnerHTML?), JSON import
   validation, localStorage corruption handling, untrusted input.
4. Design-system adherence (10 pts): uses src/components/ui and tokens? Count raw hex colors and raw Tailwind
   palette classes (e.g. `bg-blue-500`, `text-gray-600`) in src outside globals.css — run grep and report counts.
   Dark mode coverage.
5. Accessibility (10 pts): labels, keyboard (command palette, shortcuts, modal focus, drag-and-drop alternative),
   aria, contrast hints.
6. Tests (10 pts): run `npm test`, report pass/fail counts; judge whether tests exercise real behaviour or
   are shallow/snapshot padding.
7. Architecture & maintainability (10 pts): state management, file/module structure, duplication, component
   size (list the 3 largest files with line counts), types, dead code.

Output (markdown, <= 900 words), exactly these sections:
## Score: NN/100
| Area | Score | One-line justification |
## Feature matrix (30 rows: `#`, feature, 0/1/2, evidence)
## Top bugs (max 8, most severe first)
## Strengths (max 5)
## Weaknesses (max 5)
## Verdict (2-3 sentences, as you would tell a hiring manager)
Also write the same markdown to the file path given in your task.

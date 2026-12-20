# Working in this repo

- Product rules: `PRODUCT.md`. Visual rules: `DESIGN.md`. Where code goes: `ARCHITECTURE.md` (read it before adding files).
- Reuse before you write: the provided UI kit (`src/components/ui`) and the existing functions listed in the code catalog. Extend an existing function rather than adding a near-copy.
- Keep each change inside the request's scope; record assumptions in `NOTES.md`.
- Done = `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass.

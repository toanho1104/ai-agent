---
name: clarify-requirements
description: Use at the start of every change request, before writing code: restate it as testable requirements in REQUIREMENTS.md and decide whether anything must be asked.
---
# Clarify requirements

1. Read the request, PRODUCT.md and the code it touches.
2. Write or update `REQUIREMENTS.md` with a section for this request:
   - **Goal** (one sentence, in the user's terms).
   - **Acceptance criteria**: numbered, each observable and testable (what the user sees or what data changes), including required `data-testid`s.
   - **Out of scope**: what must not change.
   - **Assumptions**: decisions you are making yourself. Put security and data-loss decisions first.
   - **Open questions**: only decisions that pass all three tests:
     1. the user would notice the difference (behaviour or what they see),
     2. it is costly to change later (data shape, a visible flow, many files),
     3. you cannot find the answer in the request, PRODUCT.md, DESIGN.md, the types, the data or the code.
     Everything else becomes an assumption. There is no quota: zero questions is fine.
3. If there are open questions, write them (numbered, each with your proposed default) to `.toolkit/questions.md` and stop: end your turn with a short message saying you are waiting for answers. Do not write code yet. The answers will arrive as the next message; then move the answers into REQUIREMENTS.md and delete `.toolkit/questions.md`.
4. If there are none, continue with the implementation right away and check your work against the acceptance criteria at the end.

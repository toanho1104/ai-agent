---
name: clarify-requirements
description: Use when a message asks for a change to the product, before editing code. Finds the decisions the user would see and that you cannot look up, asks them in one round, and records the outcome as a short spec skill.
---
# Clarify requirements

## 1. Decision check (before editing src/)
Read the request and the code and docs it touches. If a `spec-*` skill covers the area, load it: its rules are already decided.

List what the request leaves open, angle by angle. A request that states some rules is not complete for the rest, and a one-line request can hide a choice ("stand out more": how?), so check what it does NOT say:
- **Who** may do it or see it; differences per role or owner.
- **Where/what**: where it appears, what is shown, order, format.
- **Input**: what is entered, limits, validation, how it is submitted.
- **Edges**: empty, error, many items; archived, done or deleted items.
- **Over time**: edit, undo, expiry, what happens to existing data.
- **Scope**: nearby things the user may expect with it, or not want.

An open decision is a QUESTION only if the user would see the difference AND nothing in the request, docs, types, seed data or code settles it or hints at it. Where there is a hint (an existing field, a pattern used elsewhere, a design rule), follow it and note an assumption; do not ask. Never ask about internals (names, files, libraries, test ids).

## 2. Write `.toolkit/questions.md`, in a step of its own
- Nothing to ask, feature request: `NONE: feature - <angles checked>`. Then write the spec (step 4) from the rules the request states, and implement.
- Nothing to ask, bug fix / refactor / question: `NONE: other - <why>`. No new spec; do the work. If it changes a rule in an existing spec, update that spec.
- Otherwise the questions, then END YOUR TURN with them in your message. Do not edit src/ first.

## 3. Asking
- One round, at most about 10 numbered questions. One decision each, in the user's terms, with **your proposed default** so the user can say "ok" or correct it. Spread them over the angles; keep those where a wrong guess changes most for the user.
- If an answer would open further decisions, ask them in the same round as conditionals ("If yes: how long are they kept? Default 30 days").
- No umbrella questions. Below the questions you may list up to 5 hinted assumptions ("Assuming, unless you object: ...").
- After the answers, only if an answer opened an area you could not foresee: one short follow-up round (at most 5 questions), same way.

## 4. Spec as a skill
"ok" accepts your default; anything else replaces it. One spec per feature area, named as the user would call it, shortest form: `spec-auth`, `spec-comments`, `spec-export`. Update an existing spec for the area instead of adding one. Path `.claude/skills/spec-<area>/SKILL.md`, a few hundred tokens:

```markdown
---
name: spec-<area>
description: Settled decisions for <feature> in this project. Read before changing or testing <feature>.
---
# Spec: <feature>
status: in progress

## Goal
One sentence, in the user's terms.

## Settled with the user
1. One checkable line per decision, from the answers or from the request itself.

## Assumptions (agent's choice; user may correct)
- Security and data loss first.

## Out of scope
- What this request must not add or change.
```

Implement, then check the work against every "Settled" line. Set `status: done` when complete; if stopping early, keep `in progress` and add `## Remaining`.

## 5. New decisions while working
Choose, add a line under Assumptions, continue, and list new assumptions in your final message. Stop and ask only if it contradicts a "Settled" line or concerns security or data loss.

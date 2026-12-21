---
name: clarify-requirements
description: Use before editing code when a message asks to add or change product behaviour or fix a bug. Surfaces every decision the user would see, gets the user's confirmation, then records the result as a short spec skill.
---
# Clarify requirements

The rule: **you do not decide alone anything the user would see.** Every such decision is either stated in the request, or shown to the user (as a question or as an assumption to confirm) before you code.

## 1. Find the decisions (before editing src/)
Read the request and the code and docs it touches. If a `spec-*` skill covers the area, load it: its "Settled" lines are decided.

Work out what you would have to decide to build this, including what the request does NOT say (a request that states some rules is not complete for the rest; a one-line request can hide a choice). Angles: **who** may do or see it; **where/what** is shown, order, format; **input**, limits, how it is submitted; **edges** (empty, error, many, archived/done/deleted items); **over time** (edit, undo, expiry, existing data); **scope** (what comes with it, what must not).

Sort each decision the user would see:
- **Question**: nothing in the request, docs, types, seed data or code points to an answer.
- **Assumption to confirm**: something points to an answer (an existing field, a pattern elsewhere, a design rule). Take that answer as your default.
Internals (names, files, libraries, storage, test ids) are yours; never show them.

## 2. Write `.toolkit/questions.md`, in a step of its own
- Anything for the user: numbered questions (at most about 10, one decision each, in the user's terms, each with **your proposed default**; if an answer would open more decisions, ask them as conditionals: "If yes: kept how long? Default 30 days"), then `Assuming, unless you object:` with the assumptions to confirm as short lines. Then END YOUR TURN with the same text in your message. Do not edit src/. The user answers "ok" or corrects lines.
- Nothing for the user, and the message is a feature request that states all its rules: `NONE: feature`. Go to step 3.
- Bug fix with one correct behaviour, refactor, or no code change: `NONE: other - <why>`. Do the work; no new spec. If it changes a rule in an existing spec, update that spec.

## 3. After the user confirms: write the spec as a skill
"ok" accepts a default; anything else replaces it. If the answers open decisions the user would see and you did not show, do not pick: write them to `.toolkit/questions.md` and end your turn once more (one extra round at most).

One spec per feature area, named as the user would call it, shortest form (`spec-auth`, `spec-comments`, `spec-export`); update the area's existing spec instead of adding one. Path `.claude/skills/spec-<area>/SKILL.md`, a few hundred tokens:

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
1. One checkable line per decision: stated in the request, answered, or confirmed.

## Assumptions the user would see
- Must be empty before you code. Anything here has to be shown to the user first.

## Internal notes
- Technical choices, security and data-loss notes first.

## Out of scope
- What this request must not add or change.
```

Implement, then check the work against every "Settled" line. Set `status: done` when complete; if stopping early keep `in progress` and add `## Remaining`.

## 4. New decisions while working
A new decision the user would see: choose, add it under "Assumptions the user would see", continue, and list it in your final message so the user can correct it. Stop and ask at once only if it contradicts a "Settled" line or concerns security or data loss.

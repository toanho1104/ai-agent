---
name: clarify-requirements
description: Use when a message asks for a change to the product, before editing code. Finds the decisions the user would see and that you cannot look up, asks them in one round, and records the outcome as a short spec skill.
---
# Clarify requirements

## 1. Decision check (always, before editing src/)
Read the request and the code and docs it touches. List every decision that passes BOTH tests:
- **The user would see the difference**: behaviour, screens, wording, data they get, who is allowed to do what.
- **You cannot look it up**: the request, the docs and the existing code do not settle it. If the code already does it one way elsewhere, follow the code and do not ask.

Internal choices (names, file layout, libraries, algorithms) never count. A bug fix, a refactor or a request that already spells out its behaviour usually has no such decision.

## 2. Nothing to ask
Write `.toolkit/questions.md` containing the word `NONE` and one line saying why, then do the work. No spec is needed.

## 3. Something to ask
Write `.toolkit/questions.md` with the questions, then END YOUR TURN with the same questions in your message. Do not edit src/ first.
- One round. At most about 10 questions; ask the ones where a wrong guess changes the most for the user.
- Number them. Each question: one decision, in the user's terms, with **your proposed default**, so the user can answer "ok" or correct it.
- No umbrella questions ("anything else?"), no technical questions.
- Decisions you do not ask about become assumptions in the spec (step 4).

## 4. After the answers: write the spec as a skill
Create or update `.claude/skills/spec-<feature-area>/SKILL.md` (one skill per feature area, for example `spec-auth` for login, sign-up and password reset; reuse an existing one if the area already has it). Keep it short, a few hundred tokens:

```markdown
---
name: spec-<feature-area>
description: Settled decisions for <feature> in this project. Read before changing or testing <feature>.
---
# Spec: <feature>
status: in progress

## Goal
One sentence, in the user's terms.

## Settled with the user
1. One line per decision, written so it can be checked (e.g. "5 wrong passwords lock the account for 15 minutes").

## Assumptions (decided by the agent; the user may correct)
- Security and data-loss decisions first.

## Out of scope
- What this request must not add or change.
```

Then implement. Check your work against every "Settled" line before you finish, and set `status: done` when the feature is complete.

## 5. New decisions while you work
If you meet a new user-visible decision mid-task: choose, add one line to **Assumptions** in the spec, keep going, and list the new assumptions in your final message. Stop and ask only if it contradicts a "Settled" line, or it concerns security or data loss.

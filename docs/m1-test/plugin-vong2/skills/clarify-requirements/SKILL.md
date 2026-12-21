---
name: clarify-requirements
description: Use when a message asks for a change to the product, before editing code. Finds the decisions the user would see and that you cannot look up, asks them in one round, and records the outcome as a short spec skill.
---
# Clarify requirements

## 1. Decision check (always, before editing src/)
Read the request and the code and docs it touches. If a `spec-*` skill covers this feature area, load it first: its "Settled" lines are already decided.

Walk through these angles and note every decision the request leaves open:
- **Who**: who may do it, who sees it, what is different per role or per owner.
- **Where and what**: where the feature appears, what exactly is shown, in which order, in which format.
- **Input**: what the user types or picks, limits, validation, how it is submitted (button, keys).
- **Edges**: empty state, errors, large amounts, items that are archived, done or deleted.
- **Change over time**: can it be edited or undone, what happens to existing data, how long something lasts.
- **Scope**: nearby things the user may expect to come with it (and may not want).

Keep a decision as a QUESTION only if it passes both tests:
- **The user would see the difference**: behaviour, screens, wording, data they get, who is allowed to do what.
- **You cannot look it up**: the request, the docs, the types, the seed data and the existing code neither settle it nor hint at it.

If the code, the data or the docs hint at an answer (a field that already exists, a pattern used elsewhere, a rule in the design doc), follow the hint and record it as an assumption. Do not ask it.

Never ask about internals: names, file layout, libraries, algorithms, test ids, storage keys. A bug fix, a refactor, a question, or a request that already spells out its behaviour usually leaves nothing to ask.

## 2. Nothing to ask
Write `.toolkit/questions.md` containing the word `NONE` and one line saying why. Then do the work. Do NOT create a spec skill for this request. (If an existing spec covers what you change, update that spec.)

## 3. Something to ask
Write `.toolkit/questions.md` with the questions, in a step of its own, then END YOUR TURN with the same questions in your message. Do not edit src/ first.
- One round. At most about 10 questions. If you have more, keep the ones where a wrong guess changes the most for the user; cover different angles from step 1 rather than several questions on one angle.
- Number them. One decision per question, in the user's terms, with **your proposed default**, so the user can answer "ok" or correct it.
- No umbrella questions ("anything else?").
- Open decisions you do not ask become assumptions in the spec (step 4).

## 4. After the answers: write the spec as a skill
Read each answer carefully: "ok" accepts your default, anything else replaces it.

One spec skill per feature area, named with one plain noun: `spec-auth` (login, sign-up, password reset), `spec-comments`, `spec-export`. If a spec for the area already exists, update it; do not create a second one. Path: `.claude/skills/spec-<area>/SKILL.md`. Keep it short, a few hundred tokens:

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
1. One line per decision, written so it can be checked (e.g. "5 wrong passwords lock the account for 15 minutes").

## Assumptions (decided by the agent; the user may correct)
- Security and data-loss decisions first.

## Out of scope
- What this request must not add or change.
```

Then implement. Before you finish, check your work against every "Settled" line. Set `status: done` when the feature is complete; if you must stop early, keep `in progress` and add a `## Remaining` section.

## 5. New decisions while you work
If you meet a new user-visible decision mid-task: choose, add one line to **Assumptions** in the spec, keep going, and list the new assumptions in your final message. Stop and ask only if it contradicts a "Settled" line, or it concerns security or data loss.

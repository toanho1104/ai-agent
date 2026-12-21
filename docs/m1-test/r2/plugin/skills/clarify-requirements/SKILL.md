---
name: clarify-requirements
description: Use before editing code when a message asks to add or change product behaviour or fix a bug. Finds what the request leaves open, asks the user, then records the result as a spec skill.
---
# Clarify requirements

**The user decides what the product does.** You do not decide alone what the user would see, unless it only carries out a rule the user stated.

## 1. Walk the feature (before editing src/)
Read the request and the code and docs it touches. If a `spec-*` skill covers the area, load it: its "Settled" lines are decided. Count the rules the request itself states: n (a one-line wish states 0). Then:
- **Companions**: before weighing the request, name the five behaviours (no more) most products with such a feature also have (the textbook list: getting back in or out, changing it, removing it, seeing it elsewhere, who else it touches). Then mark each against the request.
- **Walk** each new thing the feature brings (object, state, page, permission): **who** may do or see it, and whether roles differ; **reach**: which existing pages, items and abilities it covers or changes, which stay as they are; **shown**: what, where, order, format; **input**, limits, how submitted; **edges** (empty, error, many, archived/done/deleted items); **life** (changed, undone, ended, expired; existing data; other open tabs).

Marks:
- `stated`: the request says it.
- `ASK`: the user would see it and nothing in the request, docs, data or code points to an answer. An unmentioned companion is ASK: "not mentioned" is not "not wanted".
- `ASSUME`: the user would see it and the project points to an answer; that is your default.
- `mine`: internals (names, files, fields, libraries, storage, test ids, algorithms). When n ≥ 3 also every shown, input, edges or life point the request leaves open: it refines stated rules (wording, default state, feedback, edge cases), so take the plain reading.

## 2. Write `.toolkit/questions.md`, in a step of its own
```
STATED: <n>
COMPANIONS
- <behaviour> = <mark>
WALK
- <thing>: who = <mark>; reach = <mark>; shown = <mark>; input = <mark>; edges = <mark>; life = <mark>
FOR THE USER
<the full list as you will send it, or NONE: feature>
```
- **Any ASK** (or n ≤ 2 and any ASSUME) → the list: numbered questions from the ASK marks, costliest-if-wrong first, one decision each, in the user's words, each with **your default**; then `Assuming, unless you object:` and the ASSUME marks as short lines. Size: n ≤ 2: up to 10 questions plus the assumptions; n ≥ 3: **only companions, who and reach** go to the user, 6 lines in all. No line may repeat or re-ask what the request states; none may mention internals. END YOUR TURN: your message is the list only (never mention this skill, hooks, `.toolkit` or the walk). Do not edit src/.
- **No ASK**, feature request → `NONE: feature`. Do not stop; write the spec (step 3) before any src/ edit.
- Bug fix with one correct behaviour, refactor, or no code change → the whole file is `NONE: other - <why>`. Do the work; no new spec, but keep existing specs true.

## 3. Write the spec as a skill (after the answer, or right after `NONE: feature`)
"ok" accepts a default; anything else replaces it. If an answer brings in something new (an object, state, place or role you did not show), do not pick its rules: walk it, write the questions to `.toolkit/questions.md` and end your turn once more (one extra round at most). Never re-ask.

One spec per feature area, named with one plain noun (`spec-billing`, `spec-search`); update the area's spec if it exists. Path `.claude/skills/spec-<area>/SKILL.md`:

```markdown
---
name: spec-<area>
description: Settled decisions for <feature>. Read before changing or testing <feature>.
---
# Spec: <feature>
status: in progress

## Goal
One sentence.

## Settled with the user
1. One checkable line per rule: each rule the request states, one by one (never "as written"); each answer; each confirmed assumption.

## Assumed, not confirmed
- User-visible choices the user has not seen. If n ≤ 2: must be empty before you code (show them first).

## Internal notes
- Technical choices.

## Out of scope
- What the user excluded.
```

Implement, then check the work against every "Settled" line. Set `status: done` when complete; else add `## Remaining`. Start your final message with the "Assumed, not confirmed" lines.

While working, a new user-visible decision: choose, add it under "Assumed, not confirmed", continue. Stop and ask only if it contradicts a "Settled" line or concerns security or data loss.

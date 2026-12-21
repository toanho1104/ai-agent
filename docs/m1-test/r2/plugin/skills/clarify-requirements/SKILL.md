---
name: clarify-requirements
description: Use before editing code when a message asks to add or change product behaviour or fix a bug. Finds what the request leaves open, asks the user, records the result as a spec skill.
---
# Clarify requirements

**The user decides what the product does.** You decide alone only how a rule the user stated is carried out.

## 1. Walk the feature (before editing src/)
Read the request and the code and docs it touches. Load the area's `spec-*` skill if any: its "Settled" lines are decided. Count the rules the request itself states: n (a one-line wish states 0). Then:
- **Companions**: before weighing the request, name the five capabilities most products put beside such a feature, each with its own action, screen, list or message (not a case of a rule). Then mark each against the request.
- **Walk** every new thing the feature brings, one line each (each new object, state, page, role), through eight slots. **who** may do or see it; do roles differ. **reach**: which existing pages, items and abilities it covers or changes. **shape**: what one holds (kinds of content, limits), how several relate (order, flat or nested). **shown**: where it and its state appear (own place, lists, overviews), how those who must act find it. **input**: how it is entered. **edges**: empty, error, many, archived/done/deleted items. **life**: changed, undone or reopened, ended, expired; existing data; other open tabs. **told**: who learns of it (notices, history).

Marks:
- `stated`: the request says it.
- `ASK`: the user would see it and nothing in the request, docs, data or code points to an answer. An unmentioned companion, or a slot the request is silent on, is never yours: "not mentioned" is not "not wanted".
- `ASSUME`: the user would see it and the project points to an answer; that is your default.
- `mine`: internals (names, files, fields, libraries, storage, test ids). When n ≥ 3 also: every input and edges point; and the finer points (wording, defaults, feedback) of a shape, shown, life or told slot the request already addresses. Who, reach and companions are never yours.

## 2. Write `.toolkit/questions.md`, in a step of its own
```
STATED: <n>
COMPANIONS
- <capability> = <mark>
WALK
- <thing>: who = <mark>; reach = <mark>; shape = <mark>; shown = <mark>; input = <mark>; edges = <mark>; life = <mark>; told = <mark>
FOR THE USER
<the full list as you will send it, or NONE: feature>
```
- **Any ASK** (or n ≤ 2 and any ASSUME) → the list: numbered questions, one per ASK mark, costliest-if-wrong first, in the user's words, with **your default**; then `Assuming, unless you object:` and one short line per ASSUME mark. Size: n ≤ 2: up to 10 questions plus assumptions; n ≥ 3: **6 lines in all**. No line repeats or re-asks what the request states; none mentions internals. END YOUR TURN: your message is the list only (never mention this skill, hooks, `.toolkit` or the walk).
- **No ASK**, feature request → `NONE: feature`. Do not stop; write the spec (step 3) before any src/ edit.
- Bug fix with one correct behaviour, refactor, no code change → the whole file is `NONE: other - <why>`. Do the work; no new spec; keep existing specs true.

## 3. Write the spec skill (after the answer, or right after `NONE: feature`)
"ok" accepts a default; anything else replaces it. If an answer brings in a new thing you did not show, do not pick its rules: walk it, write the questions to `.toolkit/questions.md` and end your turn once more (one extra round at most).

One spec per feature area, named with one plain noun (`spec-billing`, `spec-search`); update the area's spec if it exists. Path `.claude/skills/spec-<area>/SKILL.md`:

```markdown
---
name: spec-<area>
description: Settled decisions for <feature>. Read before changing <feature>.
---
# Spec: <feature>
status: in progress

## Goal
One sentence.

## Settled with the user
1. One checkable line per rule: each rule the request states (never "as written"), each answer, each confirmed assumption.

## Assumed, not confirmed
- User-visible choices the user has not seen. If n ≤ 2: empty before you code (show them first).

## Internal notes
- Technical choices; what the user excluded.

```

Implement, check the work against every "Settled" line, set `status: done` (else add `## Remaining`). Start your final message with the "Assumed, not confirmed" lines.

A new user-visible decision while working: choose, add it under "Assumed, not confirmed", go on. Ask only if it contradicts a "Settled" line or risks security or data loss.

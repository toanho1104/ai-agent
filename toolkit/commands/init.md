---
description: Set up the toolkit in this project - install the code lookup, add its two instruction lines, draft the architecture rules for you to review
---
Set up the toolkit in this project. Change no project code.

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init.cjs"` from the project root and read all of its output. It installs `.toolkit/find.cjs`, adds two instruction lines to `CLAUDE.md` (or `AGENTS.md`), and prints a survey of the code. If it says nothing was changed, tell the user why and stop.

2. If the output says `.toolkit/architecture.md: EXISTS`: do not write to that file. Read it, compare it with the survey, and go to step 4 reporting only the places where it no longer fits the code (or that it still fits).

3. If it says `MISSING`: draft `.toolkit/architecture.md` in the format the output ends with.
   - Take the rules from this project's code: the survey's folders, import directions and library use. Open one or two typical files of each folder that has a role of its own, to see what it holds and how files are named and tested. Do not copy the format's placeholder wording or the layout of another project.
   - One table row per folder that has a role of its own (use the paths that exist; group subfolders that play the same role). "May import" states the direction the survey shows.
   - Write only rules the existing code keeps. Where a few files break a rule most files keep, state the rule and name those files as leftovers ("do not add more"); the files the survey lists as "the others" in a folder of one kind are leftovers, not a habit to continue. Where the code shows no rule (imports both ways, mixed content), write none. Every leftover you name, and every rule you were not sure of, goes into your questions in step 4.
   - The short part says where each kind of new code goes; it is printed with every lookup, so keep it to 3-5 lines.
   - Then run `node .toolkit/find.cjs --where` and one search such as `node .toolkit/find.cjs <a word from this project>` to check that the lookup runs here and prints your short part.

4. End your turn with a short message for the user: what was installed; the layers you recognised and the import direction (one line each); the points you are unsure about, as questions; and that `.toolkit/architecture.md` is a draft for them to edit or approve. Do not run the project's tests or typecheck, and do not start any other work.

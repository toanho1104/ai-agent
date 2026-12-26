## Shared code
- Before writing new logic or a new file (even a tiny helper): run `node .toolkit/find.cjs <words>`, reuse what it lists, put new code where it says. Not for questions or text/style-only edits.
- Before changing what an exported function returns, accepts or means: run `node .toolkit/find.cjs --uses <name>` and fix every place it lists.

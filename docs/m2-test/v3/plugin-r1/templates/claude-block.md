## Shared code (live lookup)
- New logic or a new file (helper, formatter, calculation, hook, component; even a tiny one): first run `node .toolkit/find.cjs <words>`, reuse what it lists and put new code where it says. Skip for questions and text-only or style-only edits.
- Changing what an exported function returns, accepts or means: first run `node .toolkit/find.cjs --uses <name>`, then make every place it lists right, tested or not.

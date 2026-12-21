## Shared code (live lookup, always current)
- When a change needs new logic (a helper, formatter, calculation or component, even a tiny one): first run `node .toolkit/find.cjs <words>` and reuse what it lists. Skip it for questions and for text-only or style-only changes.
- Before changing what an exported function returns, accepts or means: run `node .toolkit/find.cjs --uses <name>`, then update or re-check every caller it lists, tested or not.

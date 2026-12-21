## Shared code (live lookup, always current)
- Before writing any helper, formatter, calculation or component, even a tiny one: run `node .toolkit/find.cjs <words>` and reuse what it lists.
- Before changing what an exported function returns, accepts or means: run `node .toolkit/find.cjs --uses <name>`, then update or re-check every caller it lists, tested or not.


## Working efficiently (fewer turns, same checks)
Every tool call re-sends the whole conversation, so fewer, larger steps cost less. Never skip a check to save turns.
1. **Batch file writes:** when you know the contents of several new files, create them in one step (one Bash heredoc script or consecutive writes without re-reading in between).
2. **Chain checks:** run them in one command, e.g. `npm run typecheck && npm run lint && npm test && npm run build`, and read only the failures.
3. **Parallel reads:** read the files you need in one turn (several Read calls at once), not one per turn.
4. **Write it right the first time:** read the types, the UI kit and the catalog before writing, so you don't rewrite the same file three times.
5. **Don't search for what you already know:** no repeated `ls`/`grep` of the same folders; the catalog lists the exports.

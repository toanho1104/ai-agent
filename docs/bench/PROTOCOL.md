# Benchmark protocol: 6 ways to build TeamDesk (30 features)

## Shared starting point
- `/home/user/bench/starter` (pushed as branch `bench/starter`): Next.js 16, TypeScript, Tailwind v4, Vitest, the design system (`DESIGN.md`, `src/app/globals.css`, `src/components/ui`, `/design`), domain types, deterministic seed data, and `SPEC.md` with 30 features. Dependencies are already installed.
- **Tokens are counted only for the build runs.** Creating the starter, installing a library, and building a graphify graph are not counted. Graph build time is reported separately.

## Arms (model: Sonnet for every run)
| Arm | Setup (not counted) | Extra claude flags | Prompt |
|---|---|---|---|
| A | none | none | `prompt-A.txt` = base |
| B | ponytail as a Claude Code plugin (its documented plugin; loaded with `--plugin-dir`, which is how its own benchmark loads it) | `--plugin-dir <ponytail clone>` | base |
| C | superpowers as a Claude Code plugin | `--plugin-dir <superpowers clone>` | base + "use superpowers end to end" |
| D | graphify, project install per its docs (`graphify install --project --platform claude`), graph built before the run, auto-update hook if the docs recommend one | none | base + "use graphify" |
| E | Vercel's official skills `react-best-practices` and `composition-patterns` (github.com/vercel-labs/agent-skills) copied into `.claude/skills/` | none | base + "follow the skills" |
| F | everything from B, C, D and E together | both `--plugin-dir` | base + C, D and E suffixes |

Prompts are in `/home/user/bench/tools/prompts/`. Library clones are in `/tmp/claude-0/s/369106252233/scratchpad/refs/{ponytail,superpowers,graphify,agent-skills}`: ponytail `c018488`, superpowers `522986d`, graphify `08d047a`, agent-skills `18e8440`.

## Run
`/home/user/bench/tools/run-arm.sh <arm dir> <prompt file> [extra flags]` runs headless `claude -p --model sonnet` with the same base flags for every arm:
- stream-json output;
- `--setting-sources project`, so the user's global settings are excluded;
- no MCP servers;
- `--max-budget-usd 60` per invocation.

The runner also handles retries and continuations:
- **Rate limit or API error:** it waits and resumes the same session with a fixed "continue" message.
- **Checks:** after a finished run it runs typecheck, lint, test and build. If any fail, it resumes at most 2 times with a fixed "fix the failing checks" message. Every arm gets the same rule.
- **Final state:** it commits the final state.

Logs are in `/home/user/bench/arms/<arm>-logs/`.

## Measure
- `python3 -I /home/user/bench/tools/metrics.py <arm dir> <log dir>` reads every transcript of the arm (main session and subagents, deduplicated by message id) and reports tokens, tool calls, cost, turns and duration.
- Code: file count, LOC by area (src/app, src/components, src/lib, tests), test count, dependencies added, commits.
- Screenshots: `node /home/user/bench/tools/screenshots.js http://localhost:<port> <out dir> <arm>` against `next start`, with the same seed and the clock frozen at 2026-12-17 10:00.

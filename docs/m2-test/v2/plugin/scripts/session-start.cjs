// P3 with the v2 lookup: push one compact index of the shared code at session start (startup, clear, compact). Not on resume: it is already in the transcript.
const fs = require("fs"); const path = require("path");
let input = {}; try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
const dir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const log = (r) => { try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/hooks.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...r }) + "\n"); } catch {} };
if (input.source === "resume") { log({ hook: "SessionStart", source: input.source, chars: 0 }); process.exit(0); }
let cat = ""; try { cat = require(path.join(dir, ".toolkit/find.cjs")).snapshot(); } catch (e) { log({ hook: "SessionStart", error: String(e) }); process.exit(0); }
const text = "Shared code in this project (index taken now; files you edit later are not re-sent). Reuse these instead of writing a new helper, formatter, calculation, hook or component, even a tiny one; open the file for details. Before changing what an exported function returns, accepts or means, run `node .toolkit/find.cjs --uses <name>` and make every place it lists right, tested or not.\n" + cat;
log({ hook: "SessionStart", source: input.source, chars: text.length });
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));

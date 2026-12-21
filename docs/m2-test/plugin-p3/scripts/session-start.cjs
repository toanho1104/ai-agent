// P3: push one snapshot of the shared-code catalog at session start (startup, clear, compact). Not on resume: it is already in the transcript.
const fs = require("fs"); const path = require("path");
let input = {}; try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
const dir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const log = (r) => { try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/hooks.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...r }) + "\n"); } catch {} };
if (input.source === "resume") { log({ hook: "SessionStart", source: input.source, chars: 0 }); process.exit(0); }
let cat = ""; try { cat = require(path.join(dir, ".toolkit/find.cjs")).snapshot(); } catch (e) { log({ hook: "SessionStart", error: String(e) }); process.exit(0); }
const text = "Shared code in this project (snapshot taken now; files you edit later are not re-sent). Reuse these instead of writing a new helper, formatter, calculation or component, even a tiny one. Before changing what an exported function returns, accepts or means, run `node .toolkit/find.cjs --uses <name>` and update or re-check every caller it lists, tested or not. Where code goes: skill `architecture`.\n" + cat;
log({ hook: "SessionStart", source: input.source, chars: text.length });
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));

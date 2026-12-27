// SessionStart (startup, resume, clear, compact): point at spec skills that are still in progress. One line each, no content.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const open = L.specs(dir).filter((s) => s.inProgress);
L.log(dir, { hook: "SessionStart", source: input.source, openSpecs: open.map((s) => s.name) });
if (!open.length) process.exit(0);
const ctx = "Toolkit M1: unfinished work has a spec in this project. If the current request is about it, load the skill before changing code; otherwise ignore this line.\n" + open.map((s) => `- skill \`${s.name}\` (status: in progress)`).join("\n");
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: L.emit(dir, "SessionStart", "open-specs", ctx) } }));

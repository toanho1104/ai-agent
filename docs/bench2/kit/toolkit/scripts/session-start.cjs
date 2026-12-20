const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input); const cfg = L.config(dir);
const st = L.loadState(dir, input.session_id);
if (!st.startedAt) { st.startedAt = Date.now(); L.saveState(dir, input.session_id, st); }
if (!L.on(cfg, "M2a")) process.exit(0);
let files;
try { files = L.buildCatalog(dir); L.writeCatalog(dir, files); } catch (e) { L.log(dir, { hook: "SessionStart", error: String(e) }); process.exit(0); }
const base = L.path.join(dir, ".toolkit/state/baseline.json");
if (!L.fs.existsSync(base)) L.fs.writeFileSync(base, JSON.stringify(files));
const md = L.tier1(files);
L.log(dir, { hook: "SessionStart", source: input.source, catalogChars: md.length });
const ctx = md
  ? "## Code catalog (existing exports in src/, generated)\nReuse these before writing a new helper/component. Format: file: name (purpose); ... Full signatures are shown when you first write to src/.\n" + md
  : "## Code catalog\nsrc/ has no shared exports yet beyond the provided UI kit and types. Put shared logic where ARCHITECTURE.md says so it can be reused.";
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: ctx } }));

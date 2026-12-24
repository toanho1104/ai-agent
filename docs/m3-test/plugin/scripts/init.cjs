// node init.cjs <projectDir> [--no-claude-md] [--arch-json <file>] : installs the lookup tool (M2), the architecture source
// (.toolkit/architecture.json) with the text rendered from it (.toolkit/architecture.md), and the CLAUDE.md block. No skill.
// The M3 hooks live in the plugin (hooks/hooks.json); they read .toolkit/architecture.json, the same source the text comes from.
const fs = require("fs"); const path = require("path");
const dir = path.resolve(process.argv[2] || process.cwd()); const R = path.join(__dirname, "..");
const ai = process.argv.indexOf("--arch-json"); const arch = ai > 0 ? process.argv[ai + 1] : path.join(R, "templates/architecture.json");
fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
for (const f of ["find.cjs", "arch.cjs"]) fs.copyFileSync(path.join(__dirname, f), path.join(dir, ".toolkit", f));
if (!fs.existsSync(path.join(dir, ".toolkit/architecture.json"))) fs.copyFileSync(arch, path.join(dir, ".toolkit/architecture.json"));
const A = require("./arch.cjs"); fs.writeFileSync(path.join(dir, ".toolkit/architecture.md"), A.render(A.load(dir)));
if (!process.argv.includes("--no-claude-md")) {
  const p = path.join(dir, "CLAUDE.md"); const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; const block = fs.readFileSync(path.join(R, "templates/claude-block.md"), "utf8");
  // Claude Code reads AGENTS.md only while there is no CLAUDE.md. When this creates CLAUDE.md, keep AGENTS.md loaded by importing it.
  const keep = !cur && fs.existsSync(path.join(dir, "AGENTS.md")) ? "@AGENTS.md\n\n" : "";
  if (!cur.includes("## Shared code (live lookup")) fs.writeFileSync(p, keep + (cur ? cur.trimEnd() + "\n\n" : "") + block);
}
const gi = path.join(dir, ".gitignore"); const g = fs.existsSync(gi) ? fs.readFileSync(gi, "utf8") : "";
if (!g.includes(".toolkit/state")) fs.writeFileSync(gi, g + "\n.toolkit/state/\n");

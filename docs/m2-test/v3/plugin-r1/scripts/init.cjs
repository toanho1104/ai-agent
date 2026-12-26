// node init.cjs <projectDir> [--no-claude-md] [--arch <file>] : installs the lookup tool, the architecture notes it prints, and the CLAUDE.md block. No skill, no hook.
const fs = require("fs"); const path = require("path");
const dir = path.resolve(process.argv[2] || process.cwd()); const R = path.join(__dirname, "..");
const ai = process.argv.indexOf("--arch"); const arch = ai > 0 ? process.argv[ai + 1] : path.join(R, "templates/architecture.md");
fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "find.cjs"), path.join(dir, ".toolkit/find.cjs"));
if (!fs.existsSync(path.join(dir, ".toolkit/architecture.md"))) fs.copyFileSync(arch, path.join(dir, ".toolkit/architecture.md"));
if (!process.argv.includes("--no-claude-md")) {
  const p = path.join(dir, "CLAUDE.md"); const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; const block = fs.readFileSync(path.join(R, "templates/claude-block.md"), "utf8");
  // Claude Code reads AGENTS.md only while there is no CLAUDE.md. When this creates CLAUDE.md, keep AGENTS.md loaded by importing it.
  const keep = !cur && fs.existsSync(path.join(dir, "AGENTS.md")) ? "@AGENTS.md\n\n" : "";
  if (!cur.includes("## Shared code (live lookup")) fs.writeFileSync(p, keep + (cur ? cur.trimEnd() + "\n\n" : "") + block);
}
const gi = path.join(dir, ".gitignore"); const g = fs.existsSync(gi) ? fs.readFileSync(gi, "utf8") : "";
if (!g.includes(".toolkit/state")) fs.writeFileSync(gi, g + "\n.toolkit/state/\n");

// node init.cjs <projectDir> [--no-claude-md]  : installs the lookup tool, the generated architecture skill and the CLAUDE.md block.
const fs = require("fs"); const path = require("path");
const dir = path.resolve(process.argv[2] || process.cwd()); const R = path.join(__dirname, "..");
fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "find.cjs"), path.join(dir, ".toolkit/find.cjs"));
fs.mkdirSync(path.join(dir, ".claude/skills/architecture"), { recursive: true });
fs.copyFileSync(path.join(R, "templates/architecture-SKILL.md"), path.join(dir, ".claude/skills/architecture/SKILL.md"));
if (!process.argv.includes("--no-claude-md")) {
  const p = path.join(dir, "CLAUDE.md"); const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; const block = fs.readFileSync(path.join(R, "templates/claude-block.md"), "utf8");
  if (!cur.includes("## Shared code (live lookup")) fs.writeFileSync(p, (cur ? cur.trimEnd() + "\n\n" : "") + block);
}
const gi = path.join(dir, ".gitignore"); const g = fs.existsSync(gi) ? fs.readFileSync(gi, "utf8") : "";
if (!g.includes(".toolkit/state")) fs.writeFileSync(gi, g + "\n.toolkit/state/\n");

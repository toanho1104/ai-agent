// node init.cjs <projectDir> [--no-claude-md] [--arch <file>] : installs the lookup tool, the architecture notes it prints, and the CLAUDE.md block. No skill. One silent hook (prints nothing) that marks the live session; --no-hook leaves it out.
const fs = require("fs"); const path = require("path");
const dir = path.resolve(process.argv[2] || process.cwd()); const R = path.join(__dirname, "..");
const ai = process.argv.indexOf("--arch"); const arch = ai > 0 ? process.argv[ai + 1] : path.join(R, "templates/architecture.md");
fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "find.cjs"), path.join(dir, ".toolkit/find.cjs"));
if (!fs.existsSync(path.join(dir, ".toolkit/architecture.md"))) fs.copyFileSync(arch, path.join(dir, ".toolkit/architecture.md"));
if (!process.argv.includes("--no-claude-md")) {
  // Where the two lines go: CLAUDE.md when the project has one. When it only has AGENTS.md, append there: Claude Code reads AGENTS.md as long as
  // there is no CLAUDE.md, and creating a CLAUDE.md just to import it costs about 140 tokens of wrapping in every session.
  const cm = path.join(dir, "CLAUDE.md"); const am = path.join(dir, "AGENTS.md");
  const p = fs.existsSync(cm) || !fs.existsSync(am) ? cm : am; const cur = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
  const block = fs.readFileSync(path.join(R, "templates/claude-block.md"), "utf8");
  if (!cur.includes(".toolkit/find.cjs")) fs.writeFileSync(p, (cur ? cur.trimEnd() + "\n\n" : "") + block);
}
// A silent hook (no output, no tokens) that tells the lookup which session is live: the name index is then printed once per session, not on every call.
fs.copyFileSync(path.join(__dirname, "session.cjs"), path.join(dir, ".toolkit/session.cjs"));
if (!process.argv.includes("--no-hook")) {
  const sp = path.join(dir, ".claude/settings.json"); let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(sp, "utf8")); } catch {}
  const cmd = 'node "$CLAUDE_PROJECT_DIR/.toolkit/session.cjs"'; cfg.hooks = cfg.hooks || {};
  for (const ev of ["SessionStart", "PreCompact", "SubagentStop", "PreToolUse"]) { const L = (cfg.hooks[ev] = cfg.hooks[ev] || []); if (!JSON.stringify(L).includes(".toolkit/session.cjs")) L.push({ ...(ev === "PreToolUse" ? { matcher: "Task|Agent" } : {}), hooks: [{ type: "command", command: cmd }] }); }
  fs.mkdirSync(path.join(dir, ".claude"), { recursive: true }); fs.writeFileSync(sp, JSON.stringify(cfg, null, 2) + "\n");
}
const gi = path.join(dir, ".gitignore"); const g = fs.existsSync(gi) ? fs.readFileSync(gi, "utf8") : "";
if (!g.includes(".toolkit/state")) fs.writeFileSync(gi, g + "\n.toolkit/state/\n");

// UserPromptSubmit hook: remember what the tree looked like when this request began, and reset the block counter. Prints nothing (no tokens).
const fs = require("fs"); const path = require("path");
let inp = {}; try { inp = JSON.parse(fs.readFileSync(0, "utf8")); } catch {}
const dir = process.env.CLAUDE_PROJECT_DIR || inp.cwd || process.cwd();
try {
  if (!fs.existsSync(path.join(dir, ".toolkit/architecture.json"))) process.exit(0);
  const C = require("./m3-check.cjs");
  const head = C.git(dir, ["rev-parse", "HEAD"]).trim();
  const st = { head, start: C.dirty(dir, "HEAD"), blocks: 0, at: new Date().toISOString() };
  fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".toolkit/state", `m3-${inp.session_id || "session"}.json`), JSON.stringify(st));
} catch {}
process.exit(0);

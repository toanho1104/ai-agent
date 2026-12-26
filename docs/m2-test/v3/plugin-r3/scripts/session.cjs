#!/usr/bin/env node
// SessionStart / PreCompact hook. Prints nothing (adds no tokens). It only notes which session is live, so that the lookup
// prints its long name index once per session instead of on every call, and prints it again after /clear or a compaction.
const fs = require("fs"); const path = require("path");
const dir = path.resolve(__dirname, ".."); const st = path.join(dir, ".toolkit/state");
let inp = {}; try { inp = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
try {
  fs.mkdirSync(st, { recursive: true });
  const id = String(inp.session_id || ""); const ev = inp.hook_event_name || ""; const src = inp.source || "";
  // the earlier output is still in context only when the same conversation simply continues (resume); otherwise forget what was shown
  if (ev === "PreCompact" || src !== "resume") { try { fs.unlinkSync(path.join(st, "shown.json")); } catch {} }
  if (ev !== "PreCompact" && id) {
    fs.writeFileSync(path.join(st, "session.json"), JSON.stringify({ id, source: src, at: new Date().toISOString() }));
    if (process.env.CLAUDE_ENV_FILE) fs.appendFileSync(process.env.CLAUDE_ENV_FILE, `export TOOLKIT_SESSION=${JSON.stringify(id)}\n`);
  }
  fs.appendFileSync(path.join(st, "hooks.jsonl"), JSON.stringify({ at: new Date().toISOString(), event: ev, source: src, id: id.slice(0, 8), envfile: !!process.env.CLAUDE_ENV_FILE }) + "\n");
} catch {}

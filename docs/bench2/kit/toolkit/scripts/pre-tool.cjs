const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input); const cfg = L.config(dir);
const deny = (msg, tag) => { L.log(dir, { hook: "PreToolUse", block: tag, tool: input.tool_name }); process.stderr.write(msg); process.exit(2); };
const ti = input.tool_input || {};

// M6: guard against destructive shell commands.
if (input.tool_name === "Bash" && L.on(cfg, "M6")) {
  const c = String(ti.command || "");
  if (/\b(pkill|killall)\b|\bkill\s+-9\s+-1\b/.test(c)) deny("Toolkit M6: pkill/killall can kill processes you did not start. Stop only your own processes by PID (e.g. save $! when you start a server, then kill that PID).", "M6-kill");
  if (/\bgit\s+push\b[^\n]*(\s--force\b|\s-f\b|--force-with-lease)/.test(c)) deny("Toolkit M6: force push is not allowed.", "M6-push");
  if (/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|checkout\s+--\s+\.|restore\s+\.)/.test(c)) deny("Toolkit M6: this git command discards work irreversibly. Revert specific files instead, or ask.", "M6-git");
  const rm = c.match(/\brm\s+(-[a-zA-Z]*[rR][a-zA-Z]*\s+|-[a-zA-Z]+\s+-[a-zA-Z]+\s+)+([^;&|\n]+)/);
  if (rm) {
    const targets = rm[2].trim().split(/\s+/);
    const bad = targets.filter((t) => { if (/^[~$]/.test(t) || t === "/" || t === "*" ) return true; const abs = L.path.resolve(dir, t.replace(/['"]/g, "")); return !abs.startsWith(dir + L.path.sep) || abs === dir; });
    if (bad.length) deny(`Toolkit M6: rm -r outside the project (or of the whole project) is not allowed: ${bad.join(" ")}`, "M6-rm");
  }
}

// M5: remember that the tester subagent ran.
if ((input.tool_name === "Task" || input.tool_name === "Agent") && /tester/.test(String(ti.subagent_type || ""))) {
  const st = L.loadState(dir, input.session_id); st.testerRan = true; L.saveState(dir, input.session_id, st);
  L.log(dir, { hook: "PreToolUse", tester: "started" });
  process.exit(0);
}

const targets = L.srcWrites(input, dir);
if (!targets.length) process.exit(0);
const st = L.loadState(dir, input.session_id);

// M1: no code before the requirements are written down.
if (L.on(cfg, "M1") && !st.reqDone) {
  let m = 0; try { m = L.fs.statSync(L.path.join(dir, "REQUIREMENTS.md")).mtimeMs; } catch {}
  if (m > (st.startedAt || 0)) { st.reqDone = true; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "requirements-ok" }); }
  else deny("Toolkit M1: update REQUIREMENTS.md for this request first (use the clarify-requirements skill). If there are open questions that pass its filter, write them to .toolkit/questions.md and stop without coding.", "M1-block");
}

// M2a: once per prompt, show the relevant part of the catalog with full signatures (JIT slice).
if (L.on(cfg, "M2a") && !st.jit) {
  st.jit = true; L.saveState(dir, input.session_id, st);
  let files = []; try { files = JSON.parse(L.fs.readFileSync(L.path.join(dir, ".toolkit/catalog.json"), "utf8")); } catch {}
  const slice = L.tier2(files, L.words((st.lastPrompt || "") + " " + targets.join(" ")));
  L.log(dir, { hook: "PreToolUse", jit: slice.length });
  if (slice) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: "Toolkit M2a, catalog detail for this task (signatures of existing exports most related to it). Reuse or extend these instead of writing a parallel helper:\n" + slice } }));
}

// Shared helpers for the M1 hooks.
const fs = require("fs");
const path = require("path");

function readInput() { try { return JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { return {}; } }
function projectDir(input) { return path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()); }
function statePath(dir, sid) { return path.join(dir, ".toolkit/state", `${sid || "nosession"}.json`); }
function loadState(dir, sid) { try { return JSON.parse(fs.readFileSync(statePath(dir, sid), "utf8")); } catch { return {}; } }
function saveState(dir, sid, st) { fs.mkdirSync(path.dirname(statePath(dir, sid)), { recursive: true }); fs.writeFileSync(statePath(dir, sid), JSON.stringify(st)); }
function log(dir, event) {
  try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/events.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...event }) + "\n"); } catch {}
}
const mtime = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };

/** Removes heredoc bodies that are file content (fed to cat/tee), keeps those fed to an interpreter. */
function stripDataHeredocs(cmd) {
  const lines = cmd.split("\n"); const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]; out.push(line);
    const m = line.match(/<<-?\s*(['"]?)([A-Za-z_][\w]*)\1/);
    if (!m) continue;
    const seg = line.slice(0, m.index).split(/&&|\|\||;|\|/).pop().trim();
    const isData = /^(cat|tee)\b/.test(seg);
    let j = i + 1; const body = [];
    while (j < lines.length && lines[j].trim() !== m[2]) { body.push(lines[j]); j++; }
    if (!isData) out.push(...body);
    if (j < lines.length) out.push(lines[j]);
    i = j;
  }
  return out.join("\n");
}

/** Paths under src/ that this tool call writes to (best effort for Bash). Empty when it writes elsewhere. */
function srcWrites(input, dir) {
  const ti = input.tool_input || {};
  const inSrc = (p) => { const r = path.relative(dir, path.resolve(dir, String(p).replace(/^['"]|['"]$/g, ""))); return r.startsWith("src" + path.sep) ? r : null; };
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name)) {
    const p = ti.file_path || ti.notebook_path; const r = p && inSrc(p); return r ? [r] : [];
  }
  if (input.tool_name !== "Bash") return [];
  const c = stripDataHeredocs(String(ti.command || ""));
  if (!/src\//.test(c)) return [];
  const hits = new Set();
  const add = (p) => { const r = inSrc(p); if (r) hits.add(r); };
  for (const m of c.matchAll(/(?:^|[^<>0-9&])>>?\s*(['"]?)([^\s'"&|;<>()]+)\1/g)) add(m[2]);         // > file, >> file
  for (const m of c.matchAll(/\btee\s+(?:-a\s+)?(['"]?)([^\s'"&|;<>]+)\1/g)) add(m[2]);                  // tee file
  // In-place editors: their scripts may contain "|" or ";", so look at whole lines instead of pipeline segments.
  for (const line of c.split("\n")) if (/\b(sed|perl)\s[^\n]*?-[a-zA-Z]*i\b/.test(line) || /\b(prettier\s[^\n]*--write|eslint\s[^\n]*--fix)\b/.test(line))
    for (const w of line.split(/\s+/)) if (/src\//.test(w)) add(w.replace(/[;&|)]+$/, ""));
  for (const seg of c.split(/&&|\|\||;|\n|\|/)) {
    const s = seg.trim();
    if (/^(mv|cp|rm|touch|mkdir)\b/.test(s))
      for (const w of s.split(/\s+/).slice(1)) if (!w.startsWith("-")) add(w);
    if (/^(git\s+(apply|checkout|restore|stash\s+pop)|patch)\b/.test(s) && /src\//.test(s)) for (const w of s.split(/\s+/)) add(w);
  }
  // Inline scripts (python/node) that open files for writing and mention src/.
  if (/(writeFile|appendFile|write_text|open\([^)]*['"][wa]\+?['"])/.test(c)) for (const m of c.matchAll(/['"`]((?:\.\/)?src\/[\w./[\]()@-]+)['"`]/g)) add(m[1]);
  return [...hits].slice(0, 10);
}

const QUESTIONS = ".toolkit/questions.md";
/** Reads the M1 declaration: {none:boolean, count:number} or null when absent. */
function readQuestions(dir) {
  let t; try { t = fs.readFileSync(path.join(dir, QUESTIONS), "utf8"); } catch { return null; }
  // Only an explicit NONE on the first non-empty line means "nothing to ask". Anything else is a list of questions,
  // whether numbered, bulleted or plain lines.
  const none = /^\s*NONE\b/i.test(t);
  const feature = none && /^\s*NONE\W{0,3}feature\b/i.test(t);
  const listed = (t.match(/^\s*(\d+[.)]|[-*•])\s+\S/gm) || []).length;
  const count = none ? 0 : Math.max(listed, t.trim() ? 1 : 0);
  return { none, feature, count, text: t };
}
/** Sends text to the model (stdout context or stderr block message) and records its size for metering. */
function emit(dir, hook, kind, text, extra) {
  log(dir, { hook, emit: kind, chars: text.length, ...(extra || {}) });
  return text;
}
/** Spec skills of this project: [{name, file, inProgress, mtime}]. */
function specs(dir) {
  const root = path.join(dir, ".claude/skills"); let names = [];
  try { names = fs.readdirSync(root).filter((n) => n.startsWith("spec-")); } catch {}
  return names.map((n) => { const file = path.join(root, n, "SKILL.md"); let t = ""; try { t = fs.readFileSync(file, "utf8"); } catch {} return { name: n, file, inProgress: /status:\s*in progress/i.test(t), mtime: mtime(file), ok: !!t }; }).filter((s) => s.ok);
}
/** Lines under "## Assumptions the user would see" in a spec: decisions shown to nobody yet. */
function visibleAssumptions(file) {
  let t = ""; try { t = fs.readFileSync(file, "utf8"); } catch { return []; }
  const m = t.match(/^##\s*Assumptions the user would see[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/mi);
  if (!m) return [];
  return m[1].split("\n").map((l) => l.trim()).filter((l) => /^([-*•]|\d+[.)])\s+\S/.test(l) && !/^([-*•]|\d+[.)])\s+\(?none\b/i.test(l));
}
/** Fingerprint of the working-tree state of src/ (empty string when not a git repo). */
function srcState(dir) {
  try {
    const { execFileSync } = require("child_process");
    const o = { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] };
    return execFileSync("git", ["status", "--porcelain", "--", "src"], o) + "\u0000" + execFileSync("git", ["diff", "--stat", "--", "src"], o);
  } catch { return ""; }
}
module.exports = { visibleAssumptions, srcState, emit, readInput, projectDir, loadState, saveState, log, srcWrites, stripDataHeredocs, readQuestions, specs, mtime, QUESTIONS, fs, path };

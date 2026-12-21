// P2: P1 plus a gate. (a) First write into src/ of a request with no lookup yet -> blocked once. (b) An edit that touches an exported function other files depend on -> blocked once per function, with its callers.
const fs = require("fs"); const path = require("path");
let input = {}; try { input = JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch {}
const dir = path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
const sp = path.join(dir, ".toolkit/state", `${input.session_id || "nosession"}.json`);
let st = {}; try { st = JSON.parse(fs.readFileSync(sp, "utf8")); } catch {}
const save = () => { fs.mkdirSync(path.dirname(sp), { recursive: true }); fs.writeFileSync(sp, JSON.stringify(st)); };
const log = (r) => { try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/hooks.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...r }) + "\n"); } catch {} };
if (process.argv[2] === "prompt") { st.looked = false; st.gated = false; st.shown = st.shown || []; save(); process.exit(0); }
const ti = input.tool_input || {}; const tool = input.tool_name; const cmd = ti.command || "";
st.shown = st.shown || [];
if (tool === "Bash" && /find\.cjs/.test(cmd)) {
  st.looked = true; const m = cmd.match(/--uses\s+([^|;&>]+)/); if (m) for (const n of m[1].trim().split(/\s+/)) st.shown.includes(n) || st.shown.push(n);
  save(); process.exit(0);
}
const rel = (p) => path.relative(dir, path.resolve(dir, p)).split(path.sep).join("/");
let targets = [];
if (tool === "Bash") {
  if (!/src\//.test(cmd) || !/(>\s*['"]?\S*src\/|tee\s+\S*src\/|sed\s+-i|perl\s+-[a-z]*i|writeFile|write_text|open\([^)]*['"]w|git apply|patch\s)/.test(cmd)) process.exit(0);
  targets = (cmd.match(/src\/[\w./[\]()@-]+\.[jt]sx?/g) || []).slice(0, 10);
} else { const r = ti.file_path ? rel(ti.file_path) : ""; if (r.startsWith("src/")) targets = [r]; }
targets = [...new Set(targets)].filter((f) => !/\.(test|spec)\./.test(f));
if (!targets.length) process.exit(0);
let F; try { F = require(path.join(dir, ".toolkit/find.cjs")); } catch { process.exit(0); }
// Which exported functions does this write touch?
const touched = [];
for (const f of targets) {
  const text = F.texts[f]; if (!text) continue; const exps = F.all.filter((e) => e.file === f && e.kind !== "type");
  if (tool === "Edit" || tool === "MultiEdit") {
    const olds = ti.edits ? ti.edits.map((e) => e.old_string) : [ti.old_string];
    for (const o of olds) { const i = o ? text.indexOf(o) : -1; if (i < 0) continue; for (const e of exps) if (i < e.end && i + o.length > e.start) touched.push(e); }
  } else if (tool === "Write") {
    const next = ti.content || ""; for (const e of exps) if (!next.includes(text.slice(e.start, e.end))) touched.push(e);
  } else for (const e of exps) if (new RegExp("(^|[^\\w$])" + e.name + "(?![\\w$])").test(cmd)) touched.push(e);
}
const need = [...new Set(touched.map((e) => e.name))].filter((n) => !st.shown.includes(n) && F.usage(n, touched.find((e) => e.name === n).file).some((h) => !F.isTest(h.file)));
if (need.length) {
  st.shown.push(...need); st.looked = true; save(); const text = F.usesText(need);
  log({ hook: "PreToolUse", action: "block-callers", names: need, tool, chars: text.length });
  process.stderr.write("Toolkit: this edit changes shared code that other files depend on. Shown once per function:\n" + text + "Check each caller against your change, then repeat the edit (it will go through).\n"); process.exit(2);
}
if (!st.looked && !st.gated) {
  st.gated = true; save();
  log({ hook: "PreToolUse", action: "block-lookup", tool, chars: 260 });
  process.stderr.write("Toolkit: first write to src/ in this request and no lookup yet. Run `node .toolkit/find.cjs <words for what you are about to write>` to see whether a helper, formatter, calculation or component for it already exists, reuse what it lists, then repeat the write (it will go through).\n"); process.exit(2);
}
log({ hook: "PreToolUse", action: "pass", tool }); save(); process.exit(0);

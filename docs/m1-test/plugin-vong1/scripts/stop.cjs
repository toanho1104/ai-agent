// Stop: record that questions were asked; remind once to bring the spec up to date after code changed.
const L = require("./lib.cjs");
const { execFileSync } = require("child_process");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
if (st.phase === "new") { // questions written but no src write attempted: they still count as asked
  const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
  if (q && !q.none && q.count > 0) { st.phase = "asked"; st.questions = q.count; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "Stop", m1: "asked", questions: q.count }); }
  process.exit(0);
}
if (st.phase === "asked") { L.log(dir, { hook: "Stop", m1: "asked", questions: st.questions }); process.exit(0); }
if (st.specNudged) process.exit(0);
let changed = ""; try { changed = execFileSync("git", ["status", "--porcelain", "--", "src"], { cwd: dir, encoding: "utf8" }); } catch {}
const open = L.specs(dir).filter((s) => s.inProgress);
if (!changed.trim() || !open.length) process.exit(0);
if (open.some((s) => s.mtime > (st.reqAt || 0))) process.exit(0);
st.specNudged = true; L.saveState(dir, input.session_id, st);
L.log(dir, { hook: "Stop", block: "M1-spec-update", specs: open.map((s) => s.name) });
process.stderr.write("Toolkit M1: src/ changed and these specs are still marked in progress: " + open.map((s) => s.name).join(", ") + ". If this work touched one of them, update it now: add any new user-visible decision you made to Assumptions, and set `status: done` if the feature is finished. List the new assumptions in your final message. If none is related, just finish.");
process.exit(2);

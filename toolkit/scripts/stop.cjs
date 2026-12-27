// Stop: record that questions were asked; once per request, ask for specs to be brought up to date after code changed.
const L = require("./lib.cjs");
const { execFileSync } = require("child_process");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
const qfile = L.path.join(dir, L.QUESTIONS);
const stated = (q) => (q && q.stated != null ? q.stated : st.stated != null ? st.stated : st.promptRules || 0);
/** Before the user is made to read the list: one chance to trim it. Returns true when it blocked. */
function lintOnce(q) {
  const m = L.mtime(qfile);
  if ((st.lints || 0) >= 2 || st.lintedM === m) return false;
  const problems = L.lint(q, stated(q), st.prompt || "", st.round || 0);
  if (!problems.length) return false;
  st.lints = (st.lints || 0) + 1; st.lintedM = m; L.saveState(dir, input.session_id, st);
  process.stderr.write(L.emit(dir, "Stop", "block", "Toolkit M1: before the user reads your list, fix .toolkit/questions.md: " + problems.join("; ") + ". Then end your turn again with the corrected list as your whole message.", { block: "M1-lint", problems: problems.length }));
  process.exit(2);
}
function asked(q, extra) {
  lintOnce(q);
  if (q.stated != null && st.stated == null) st.stated = q.stated;
  st.phase = "asked"; st.questions = q.count; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "Stop", m1: "asked", questions: q.count, stated: stated(q), ...(extra || {}) });
  process.exit(0);
}
if (st.phase === "new") { // questions written but no src write attempted: they still count as asked
  const q = L.mtime(qfile) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
  if (q && !q.none && q.count > 0) asked(q);
  process.exit(0);
}
if (st.phase === "asked") { const q = L.readQuestions(dir); if (q && !q.none && q.count > 0) asked(q); L.log(dir, { hook: "Stop", m1: "asked", questions: st.questions }); process.exit(0); }
if ((st.phase === "answered" || st.phase === "clear-feature") && (st.round || 0) < 2 && L.mtime(qfile) > Math.max(st.answeredAt || 0, st.checkedAt || 0)) {
  const f = L.readQuestions(dir);
  if (f && !f.none && f.count > 0 && L.unseenLines(f, st.shown).length) asked(f, { round: 2 });
}
if (st.nudgedFor === st.reqAt) process.exit(0);
let changed = ""; try { changed = execFileSync("git", ["status", "--porcelain", "--", "src"], { cwd: dir, encoding: "utf8" }); } catch {}
if (!changed.trim()) process.exit(0);
const all = L.specs(dir); const since = st.reqAt || 0;
const hasRemaining = (s) => { try { return /^##\s*Remaining/m.test(L.fs.readFileSync(s.file, "utf8")); } catch { return false; } };
// (a) a spec written or updated for this request is still "in progress" with nothing listed as remaining
const unfinished = all.filter((s) => s.inProgress && s.mtime > since && !hasRemaining(s)).map((s) => s.name);
// (b) a spec was loaded as the basis for this work but was not touched
const loaded = new Set(st.loadedSpecs || []);
const stale = all.filter((s) => s.mtime <= since && loaded.has(s.name)).map((s) => s.name);
if (!unfinished.length && !stale.length) process.exit(0);
st.nudgedFor = st.reqAt; L.saveState(dir, input.session_id, st);
let msg = "Toolkit M1: src/ changed. Before you finish:";
if (unfinished.length) msg += "\n- " + unfinished.join(", ") + ": still `status: in progress`. If the feature is complete set `status: done`; otherwise add a `## Remaining` section listing what is left.";
if (stale.length) msg += "\n- " + stale.join(", ") + ": not updated in this request. If this work changed a settled decision or added a user-visible one, update the spec (new decisions you made go under \"Assumed, not confirmed\"). If it is unrelated, leave it.";
msg += "\nList the \"Assumed, not confirmed\" lines in your final message.";
process.stderr.write(L.emit(dir, "Stop", "block", msg, { block: "M1-spec-update", unfinished, stale }));
process.exit(2);

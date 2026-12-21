// PostToolUse (Bash): the command parser in PreToolUse is best effort. This is the ground truth: if src/ changed while the
// gate was closed, say so right away so the damage stays at one command.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
if (!st.phase || st.phase === "clear" || st.phase === "spec-ok") process.exit(0);
if (st.phase === "new" && !st.specHint) {
  const q0 = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
  if (q0 && q0.feature && L.srcState(dir) === (st.srcState || "")) {
    st.specHint = 1; L.saveState(dir, input.session_id, st);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: L.emit(dir, "PostToolUse", "spec-first", "Toolkit M1: nothing to ask. Next step: write the spec skill (.claude/skills/spec-<area>/SKILL.md, template in clarify-requirements). src/ edits are blocked until it exists.") } }));
    process.exit(0);
  }
}
// The command parser in PreToolUse may have missed that this was a src/ change (cd src; relative paths). If the agent had already
// declared "nothing to ask, not a feature", the change was allowed: record that instead of complaining.
if (st.phase === "new") {
  const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
  if (q && q.none && !q.feature) { st.phase = "clear"; st.srcState = L.srcState(dir); L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PostToolUse", m1: "clear" }); process.exit(0); }
}
const now = L.srcState(dir);
if (now === (st.srcState || "") || now === "") process.exit(0);
st.srcState = now; L.saveState(dir, input.session_id, st);
const why = st.phase === "asked" ? "the user has not answered your questions yet" : st.phase === "new" ? "the decision check (clarify-requirements skill) has not been done" : "the spec skill for this request is not settled yet";
process.stderr.write(L.emit(dir, "PostToolUse", "block", "Toolkit M1: that command changed files under src/, but " + why + ". Make no further src/ changes until that is done; if the change was not intended, undo it.", { block: "M1-late" }));
process.exit(2);

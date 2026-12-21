// PreToolUse: no src/ change before the decision check, and none while questions are waiting for the user.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const targets = L.srcWrites(input, dir);
if (!targets.length) process.exit(0);
const st = L.loadState(dir, input.session_id);
const deny = (tag, msg) => { L.log(dir, { hook: "PreToolUse", block: tag, tool: input.tool_name, targets }); process.stderr.write(msg); process.exit(2); };
if (st.phase === "clear" || st.phase === "spec-ok") process.exit(0);
if (st.phase === "answered") {
  const fresh = L.specs(dir).some((s) => s.mtime > (st.reqAt || 0));
  if (fresh) { st.phase = "spec-ok"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "spec-ok" }); process.exit(0); }
  deny("M1-spec", "Toolkit M1: first record what was settled as a spec skill at .claude/skills/spec-<feature-area>/SKILL.md (clarify-requirements skill, step 4), then edit src/.");
}
if (st.phase === "asked") deny("M1-waiting", "Toolkit M1: your questions are waiting for the user. Do not edit src/. End your turn now with the questions in your message.");
const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
if (!q) deny("M1-check", "Toolkit M1: do the decision check first (clarify-requirements skill). Write .toolkit/questions.md: the single word NONE plus one line of why if nothing needs asking, otherwise the numbered questions. Then either continue (NONE) or end your turn with the questions.");
if (q.none || q.count === 0) { st.phase = "clear"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "clear" }); process.exit(0); }
st.phase = "asked"; st.questions = q.count; L.saveState(dir, input.session_id, st);
deny("M1-waiting", "Toolkit M1: you listed " + q.count + " question(s) for the user. Do not edit src/ yet. End your turn now with the questions in your message.");

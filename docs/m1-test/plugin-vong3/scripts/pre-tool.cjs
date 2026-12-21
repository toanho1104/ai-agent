// PreToolUse: no src/ change before the decision check, and none while questions are waiting for the user.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
const ti = input.tool_input || {};
const deny = (tag, msg) => { process.stderr.write(L.emit(dir, "PreToolUse", "block", msg, { block: tag, tool: input.tool_name })); process.exit(2); };

// Remember which spec skills this session loaded, so Stop can ask for them to be kept up to date.
if (input.tool_name === "Skill") {
  const name = String(ti.skill || "").split(":").pop();
  if (name.startsWith("spec-")) { st.loadedSpecs = [...new Set([...(st.loadedSpecs || []), name])]; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", specLoaded: name }); }
  process.exit(0);
}
const targets = L.srcWrites(input, dir);
if (!targets.length) process.exit(0);
if (st.phase === "clear" || st.phase === "spec-ok") process.exit(0);
if (st.phase === "answered" || st.phase === "clear-feature") {
  if (st.phase === "answered" && (st.round || 0) < 2 && L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.answeredAt || 0)) {
    const f = L.readQuestions(dir); // a follow-up round written after the answers
    if (f && !f.none && f.count > 0) { st.phase = "asked"; st.questions = f.count; L.saveState(dir, input.session_id, st); deny("M1-waiting", "Toolkit M1: you listed " + f.count + " follow-up question(s). Do not edit src/ yet. End your turn now with them in your message."); }
  }
  const fresh = L.specs(dir).some((s) => s.mtime > (st.reqAt || 0));
  if (fresh) { st.phase = "spec-ok"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "spec-ok" }); process.exit(0); }
  deny("M1-spec", "Toolkit M1: first record the rules for this feature as a spec skill at .claude/skills/spec-<area>/SKILL.md (clarify-requirements skill, step 4; update the existing spec if the area has one), then edit src/.");
}
if (st.phase === "asked") deny("M1-waiting", "Toolkit M1: your questions are waiting for the user. Do not edit src/. End your turn now with the questions in your message.");
const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
if (!q) deny("M1-check", "Toolkit M1: do the decision check first (clarify-requirements skill). Write .toolkit/questions.md in a step of its own: `NONE: feature - ...` or `NONE: other - ...` if nothing needs asking, otherwise the numbered questions. Then either continue (NONE) or end your turn with the questions.");
if (q.none && !q.feature) { st.phase = "clear"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "clear" }); process.exit(0); }
if (q.none) {
  st.phase = "clear-feature"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "clear-feature" });
  if (L.specs(dir).some((s) => s.mtime > (st.reqAt || 0))) { st.phase = "spec-ok"; L.saveState(dir, input.session_id, st); process.exit(0); }
  deny("M1-spec", "Toolkit M1: this is a feature request with nothing to ask. First record its rules as a spec skill at .claude/skills/spec-<area>/SKILL.md (clarify-requirements skill, step 4; update the existing spec if the area has one), then edit src/.");
}
st.phase = "asked"; st.questions = q.count; L.saveState(dir, input.session_id, st);
deny("M1-waiting", "Toolkit M1: you listed " + q.count + " question(s) for the user. Do not edit src/ yet. End your turn now with the questions in your message.");

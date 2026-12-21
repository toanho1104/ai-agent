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
// NONE means no new spec: only an existing spec may be edited when nothing was asked.
if (input.tool_name === "Write" && st.phase === "clear") {
  const rel = L.path.relative(dir, L.path.resolve(dir, String(ti.file_path || "")));
  if (/^\.claude\/skills\/spec-[^/]+\/SKILL\.md$/.test(rel) && !L.fs.existsSync(L.path.join(dir, rel)))
    deny("M1-no-spec", "Toolkit M1: you answered NONE for this request, so it needs no new spec skill. Carry on with the work. (Updating a spec that already exists is fine.)");
}

const targets = L.srcWrites(input, dir);
if (!targets.length) process.exit(0);
if (st.phase === "clear" || st.phase === "spec-ok") process.exit(0);
if (st.phase === "answered") {
  const fresh = L.specs(dir).some((s) => s.mtime > (st.reqAt || 0));
  if (fresh) { st.phase = "spec-ok"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "spec-ok" }); process.exit(0); }
  deny("M1-spec", "Toolkit M1: first record what was settled as a spec skill at .claude/skills/spec-<feature-area>/SKILL.md (clarify-requirements skill, step 4), then edit src/.");
}
if (st.phase === "asked") deny("M1-waiting", "Toolkit M1: your questions are waiting for the user. Do not edit src/. End your turn now with the questions in your message.");
const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
if (!q) deny("M1-check", "Toolkit M1: do the decision check first (clarify-requirements skill). Write .toolkit/questions.md in a step of its own: the single word NONE plus one line of why if nothing needs asking, otherwise the numbered questions. Then either continue (NONE) or end your turn with the questions.");
if (q.none) { st.phase = "clear"; L.saveState(dir, input.session_id, st); L.log(dir, { hook: "PreToolUse", m1: "clear" }); process.exit(0); }
st.phase = "asked"; st.questions = q.count; L.saveState(dir, input.session_id, st);
deny("M1-waiting", "Toolkit M1: you listed " + q.count + " question(s) for the user. Do not edit src/ yet. End your turn now with the questions in your message.");

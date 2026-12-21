// PreToolUse: no src/ change before the decision check, none while the user is being asked, none before the spec is settled.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
const ti = input.tool_input || {};
const save = () => L.saveState(dir, input.session_id, st);
const deny = (tag, msg) => { process.stderr.write(L.emit(dir, "PreToolUse", "block", msg, { block: tag, tool: input.tool_name })); process.exit(2); };
const SPEC_HINT = ".claude/skills/spec-<area>/SKILL.md (clarify-requirements skill, step 4; update the existing spec if the area has one)";

// Remember which spec skills this session loaded, so Stop can ask for them to be kept up to date.
if (input.tool_name === "Skill") {
  const name = String(ti.skill || "").split(":").pop();
  if (name.startsWith("spec-")) { st.loadedSpecs = [...new Set([...(st.loadedSpecs || []), name])]; save(); L.log(dir, { hook: "PreToolUse", specLoaded: name }); }
  process.exit(0);
}
const targets = L.srcWrites(input, dir);
if (!targets.length) process.exit(0);
if (st.phase === "clear" || st.phase === "spec-ok") process.exit(0);

// The user is shown things in at most two rounds; after that the agent goes on with what it has.
const MAX_ROUNDS = 2;
function specGate() {
  // A list written to questions.md after the last answers is a further round for the user.
  if ((st.round || 0) < MAX_ROUNDS && L.mtime(L.path.join(dir, L.QUESTIONS)) > Math.max(st.answeredAt || 0, st.checkedAt || 0)) {
    const f = L.readQuestions(dir);
    if (f && !f.none && f.count > 0) { st.phase = "asked"; st.questions = f.count; save(); deny("M1-waiting", "Toolkit M1: you listed " + f.count + " item(s) for the user. Do not edit src/ yet. End your turn now with them in your message."); }
  }
  const fresh = L.specs(dir).filter((s) => s.mtime > (st.reqAt || 0));
  if (!fresh.length) deny("M1-spec", "Toolkit M1: first record the rules for this feature as a spec skill at " + SPEC_HINT + ", then edit src/.");
  const open = fresh.flatMap((s) => L.visibleAssumptions(s.file));
  if (open.length && (st.round || 0) < MAX_ROUNDS)
    deny("M1-confirm", "Toolkit M1: the spec lists " + open.length + " assumption(s) under \"Assumptions the user would see\". Move the ones the user already confirmed to \"Settled with the user\". Do not decide the rest alone: write them to .toolkit/questions.md (numbered, each with your default) and END YOUR TURN with them in your message.");
  st.phase = "spec-ok"; save(); L.log(dir, { hook: "PreToolUse", m1: "spec-ok", unconfirmed: open.length });
  process.exit(0);
}
if (st.phase === "answered" || st.phase === "clear-feature") specGate();
if (st.phase === "asked") deny("M1-waiting", "Toolkit M1: the user has not answered yet. Do not edit src/. End your turn now with your questions and assumptions in your message.");

const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
if (!q) deny("M1-check", "Toolkit M1: do the decision check first (clarify-requirements skill). In a step of its own, write .toolkit/questions.md: the questions and user-visible assumptions for the user, or `NONE: feature` / `NONE: other - why` if there are none. Then end your turn (if there is anything for the user) or continue.");
st.checkedAt = Date.now();
if (q.none && !q.feature) { st.phase = "clear"; save(); L.log(dir, { hook: "PreToolUse", m1: "clear" }); process.exit(0); }
if (q.none) { st.phase = "clear-feature"; save(); L.log(dir, { hook: "PreToolUse", m1: "clear-feature" }); specGate(); }
st.phase = "asked"; st.questions = q.count; save();
deny("M1-waiting", "Toolkit M1: you listed " + q.count + " item(s) for the user. Do not edit src/ yet. End your turn now with them in your message.");

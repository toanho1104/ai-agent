const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input); const cfg = L.config(dir);
const st = L.loadState(dir, input.session_id);
st.startedAt = st.startedAt || Date.now();
st.prompts = (st.prompts || 0) + 1; st.jit = false; st.lastPrompt = String(input.prompt || "").slice(0, 4000);
L.saveState(dir, input.session_id, st);
if (L.on(cfg, "M1") && st.prompts === 1) {
  L.log(dir, { hook: "UserPromptSubmit", m1: "reminder" });
  process.stdout.write("Toolkit M1: before writing any code in src/, use the clarify-requirements skill: restate this request in REQUIREMENTS.md (goal, acceptance criteria, assumptions, open questions). Writes to src/ are blocked until REQUIREMENTS.md has been updated in this session.");
}

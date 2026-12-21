// UserPromptSubmit: every new request needs an M1 declaration before src/ can change; a message that follows questions is the answer.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
st.prompts = (st.prompts || 0) + 1;
if (st.phase === "asked") {
  st.phase = "answered"; L.saveState(dir, input.session_id, st);
  L.log(dir, { hook: "UserPromptSubmit", m1: "answers" });
  process.stdout.write("Toolkit M1: this message answers your questions. Record the outcome as a spec skill (see the clarify-requirements skill, step 4), then implement. Writes to src/ are blocked until the spec skill is written.");
} else {
  st.phase = "new"; st.reqAt = Date.now(); L.saveState(dir, input.session_id, st);
  L.log(dir, { hook: "UserPromptSubmit", m1: "reminder" });
  process.stdout.write("Toolkit M1: if this message asks for a change to the product, use the clarify-requirements skill before editing src/. Writes to src/ are blocked until you have written your decision check to .toolkit/questions.md (either NONE, or the questions you are asking the user).");
}

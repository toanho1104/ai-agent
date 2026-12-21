// UserPromptSubmit: every new request needs an M1 decision check before src/ can change; a message that follows questions is the answer.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
st.startedAt = st.startedAt || Date.now();
st.prompts = (st.prompts || 0) + 1;
if (st.phase === "asked") {
  st.phase = "answered"; st.answeredAt = Date.now(); st.round = (st.round || 0) + 1; L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Existing spec skills: " + names.join(", ") + ". If one covers this feature area, update it instead of creating another." : "";
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "answers", "Toolkit M1: this message answers your questions. Record the outcome as a spec skill (clarify-requirements skill, step 4), then implement. Writes to src/ are blocked until the spec skill is written." + have));
} else {
  st.phase = "new"; st.reqAt = Date.now(); st.round = 0; L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Spec skills in this project: " + names.join(", ") + " (load the one for the area you touch)." : "";
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "reminder", "Toolkit M1: if this message asks for a change to the product, use the clarify-requirements skill before editing src/. Writes to src/ are blocked until you have written your decision check to .toolkit/questions.md (NONE, or the questions you are asking the user). If it asks for no code change, ignore this." + have));
}

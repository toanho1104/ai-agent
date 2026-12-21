// UserPromptSubmit: a new request re-arms the gate; a message that follows questions is the answer.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
st.startedAt = st.startedAt || Date.now();
st.prompts = (st.prompts || 0) + 1;
st.srcState = L.srcState(dir);
if (st.phase === "asked") {
  st.phase = "answered"; st.answeredAt = Date.now(); st.round = (st.round || 0) + 1; L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Existing specs: " + names.join(", ") + " (update the one for this area instead of adding another)." : "";
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "answers", "Toolkit M1: this message answers your questions. Now write the spec skill (clarify-requirements, step 4), then implement." + have));
} else {
  st.phase = "new"; st.reqAt = Date.now(); st.round = 0; L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Specs: " + names.join(", ") + "." : "";
  // Kept short on purpose: most messages are not change requests and must cost next to nothing.
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "reminder", "Toolkit M1: only if this asks to add or change product behaviour or fix a bug, run the clarify-requirements skill before editing src/ (edits are blocked until then)." + have));
}

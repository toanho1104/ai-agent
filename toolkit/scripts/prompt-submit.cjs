// UserPromptSubmit: a new request re-arms the gate; a message that follows questions is the answer.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
const prompt = String(input.prompt || input.user_prompt || "");
if (/^\s*\/toolkit:/.test(prompt)) process.exit(0);   // the toolkit's own commands are not change requests: no reminder, no gate
st.startedAt = st.startedAt || Date.now();
st.prompts = (st.prompts || 0) + 1;
st.srcState = L.srcState(dir);
if (st.phase === "asked") {
  st.phase = "answered"; st.answeredAt = Date.now(); st.round = (st.round || 0) + 1;
  // What the user has now seen: the list they were shown and their reply.
  const q = L.readQuestions(dir);
  st.shown = ((st.shown || "") + "\n" + (q ? q.user : "") + "\n" + prompt).slice(-20000);
  L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Existing specs: " + names.join(", ") + " (update the one for this area instead of adding another)." : "";
  // The answers often widen the job after the code lookup was done (a trash page, a countdown, a new list): say so once, where the lookup is installed.
  const look = L.fs.existsSync(L.path.join(dir, ".toolkit/find.cjs")) ? " The answers may add logic you have not looked up yet (a list, a count, a date or text rule): run `node .toolkit/find.cjs <words>` for each such piece before writing it." : "";
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "answers", "Toolkit M1: this message answers your questions. If an answer brings in something new that you did not show, ask once more. Otherwise write the spec skill first (clarify-requirements; src/ edits are blocked until it exists), then implement." + look + have));
} else {
  st.phase = "new"; st.reqAt = Date.now(); st.round = 0;
  st.stated = null; st.shown = ""; st.mustAsk = []; st.lints = 0; st.lintedM = 0; st.walkDenied = 0; st.specHint = 0;
  st.prompt = prompt.slice(0, 8000);
  st.promptRules = (prompt.match(/^\s*(\d+[.)]|[-*•])\s+\S/gm) || []).length;
  L.saveState(dir, input.session_id, st);
  const names = L.specs(dir).map((s) => s.name);
  const have = names.length ? " Specs: " + names.join(", ") + "." : "";
  // Kept short on purpose: most messages are not change requests and must cost next to nothing.
  process.stdout.write(L.emit(dir, "UserPromptSubmit", "reminder", "Toolkit M1: only if this asks to add or change product behaviour or fix a bug, run the clarify-requirements skill before editing src/. For any other code change (refactor, tooling), first write `NONE: other - <why>` to .toolkit/questions.md (edits to src/ are blocked until then; do not mention this to the user)." + have));
}

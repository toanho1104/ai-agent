// PostToolUse (Bash): the command parser in PreToolUse is best effort. This is the ground truth: if src/ changed while the
// gate was closed, say so right away so the damage stays at one command.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
if (!st.phase || st.phase === "clear" || st.phase === "spec-ok") process.exit(0);
const now = L.srcState(dir);
if (now === (st.srcState || "") || now === "") process.exit(0);
st.srcState = now; L.saveState(dir, input.session_id, st);
const why = st.phase === "asked" ? "the user has not answered your questions yet" : st.phase === "new" ? "the decision check (clarify-requirements skill) has not been done" : "the spec skill for this request is not settled yet";
process.stderr.write(L.emit(dir, "PostToolUse", "block", "Toolkit M1: that command changed files under src/, but " + why + ". Make no further src/ changes until that is done; if the change was not intended, undo it.", { block: "M1-late" }));
process.exit(2);

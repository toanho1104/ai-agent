// PreToolUse: M6 safety guard for shell commands, then the M1 order gate: no src/ change before the decision check, none while the user is being asked, none before the spec is settled.
const L = require("./lib.cjs");
const input = L.readInput(); const dir = L.projectDir(input);
const st = L.loadState(dir, input.session_id);
const ti = input.tool_input || {};
const save = () => L.saveState(dir, input.session_id, st);
const deny = (tag, msg) => { save(); process.stderr.write(L.emit(dir, "PreToolUse", "block", msg, { block: tag, tool: input.tool_name })); process.exit(2); };

// M6 first, in every kind of session and whatever the M1 phase: destructive shell commands never run.
if (input.tool_name === "Bash") {
  const bad = require("./guard.cjs").check(String(ti.command || ""), input.cwd || dir, dir);
  if (bad) { process.stderr.write(L.emit(dir, "PreToolUse", "block", bad.msg, { block: bad.tag, tool: "Bash" })); process.exit(2); }
}
const SPEC_HINT = ".claude/skills/spec-<area>/SKILL.md (template in the clarify-requirements skill; update the existing spec if the area has one)";
const ASK = "write them to .toolkit/questions.md (numbered, each with your default) and END YOUR TURN with them in your message";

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
const stated = () => (st.stated != null ? st.stated : st.promptRules || 0);
function specGate() {
  const round = st.round || 0;
  // A list written to questions.md after the last answers is a further round for the user.
  if (round < MAX_ROUNDS && L.mtime(L.path.join(dir, L.QUESTIONS)) > Math.max(st.answeredAt || 0, st.checkedAt || 0)) {
    const f = L.readQuestions(dir);
    if (f && !f.none && f.count > 0 && L.unseenLines(f, st.shown).length) { st.phase = "asked"; st.questions = f.count; deny("M1-waiting", "Toolkit M1: you listed " + f.count + " item(s) for the user. Do not edit src/ yet. End your turn now with them in your message."); }
  }
  const fresh = L.specs(dir).filter((s) => s.mtime > (st.reqAt || 0));
  if (!fresh.length) deny("M1-spec", "Toolkit M1: first record the rules for this feature as a spec skill at " + SPEC_HINT + ", then edit src/.");
  const lines = fresh.flatMap((s) => L.settled(s.file));
  if (lines.length < Math.min(3, Math.max(1, stated())) || (lines.length < 3 && lines.some((l) => /\bas (written|stated|given|specified)\b/i.test(l))))
    deny("M1-spec-thin", "Toolkit M1: the spec's \"Settled with the user\" section must hold one line per rule, each rule of the request copied out on its own (not \"as written\"). Fix the spec, then edit src/.");
  // Unconfirmed user-visible choices. For a request that stated its rules they may stay (they are listed to the user at the end).
  // For a request that stated few rules the user has to see them first. Lines once seen here are remembered: deleting them
  // or moving them to "Settled" does not open the gate; only showing them to the user (or running out of rounds) does.
  const shown = st.shown || "";
  const isShown = (l) => L.overlap(l, shown) >= 0.6;
  const open = fresh.flatMap((s) => L.visibleAssumptions(s.file));
  const strict = stated() < 3;
  if (strict) st.mustAsk = [...new Set([...(st.mustAsk || []), ...open.filter((l) => !isShown(l))])];
  const pending = (st.mustAsk || []).filter((l) => !isShown(l));
  if (strict && pending.length && round < MAX_ROUNDS) {
    const gone = pending.filter((l) => !open.includes(l));
    deny("M1-confirm", "Toolkit M1: " + pending.length + " user-visible choice(s) in the spec have not been shown to the user" + (gone.length ? " (removing them or moving them to \"Settled\" does not confirm them)" : "") + ":\n" + pending.map((l) => "  " + l).join("\n") + "\nDo not decide them alone: " + ASK + ".");
  }
  st.phase = "spec-ok"; save(); L.log(dir, { hook: "PreToolUse", m1: "spec-ok", unconfirmed: open.length, stated: stated() });
  process.exit(0);
}
if (st.phase === "answered" || st.phase === "clear-feature") specGate();
if (st.phase === "asked") deny("M1-waiting", "Toolkit M1: the user has not answered yet. Do not edit src/. End your turn now with your questions and assumptions in your message.");

const q = L.mtime(L.path.join(dir, L.QUESTIONS)) > (st.reqAt || 0) ? L.readQuestions(dir) : null;
if (!q) deny("M1-check", "Toolkit M1: do the decision check first (clarify-requirements skill). In a step of its own, write .toolkit/questions.md: the questions and assumptions for the user, or `NONE: feature` / `NONE: other - <why>` if there is nothing to ask. Then end your turn (if there is anything for the user) or continue.");
if (q.stated != null) st.stated = q.stated;
if (q.none && !q.feature) { st.phase = "clear"; save(); L.log(dir, { hook: "PreToolUse", m1: "clear" }); process.exit(0); }
if (q.none && (q.marks < 6 || q.companions < 4 || !q.slots || q.asks > 0) && (st.walkDenied || 0) < 2) {
  st.walkDenied = (st.walkDenied || 0) + 1;
  deny("M1-check", q.asks > 0 ? "Toolkit M1: your walk marks " + q.asks + " point(s) ASK, so this is not `NONE: feature`. Put them to the user: write the list under FOR THE USER in .toolkit/questions.md and END YOUR TURN with it as your message."
    : "Toolkit M1: `NONE: feature` needs the walk first. Rewrite .toolkit/questions.md as: `STATED: <n>`, `COMPANIONS` with five marked lines, `WALK` with all eight slots marked per new thing (see the clarify-requirements skill), `FOR THE USER`, then the list or `NONE: feature`.");
}
st.checkedAt = Date.now();
if (q.none) { st.phase = "clear-feature"; save(); L.log(dir, { hook: "PreToolUse", m1: "clear-feature", stated: stated() }); specGate(); }
st.phase = "asked"; st.questions = q.count;
deny("M1-waiting", "Toolkit M1: you listed " + q.count + " item(s) for the user. Do not edit src/ yet. End your turn now with them in your message.");

// Shared helpers for the M1 hooks.
const fs = require("fs");
const path = require("path");

function readInput() { try { return JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { return {}; } }
function projectDir(input) { return path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()); }
function statePath(dir, sid) { return path.join(dir, ".toolkit/state", `${sid || "nosession"}.json`); }
function loadState(dir, sid) { try { return JSON.parse(fs.readFileSync(statePath(dir, sid), "utf8")); } catch { return {}; } }
function saveState(dir, sid, st) { fs.mkdirSync(path.dirname(statePath(dir, sid)), { recursive: true }); fs.writeFileSync(statePath(dir, sid), JSON.stringify(st)); }
function log(dir, event) {
  try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/events.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...event }) + "\n"); } catch {}
}
const mtime = (p) => { try { return fs.statSync(p).mtimeMs; } catch { return 0; } };

/** Removes heredoc bodies that are file content (fed to cat/tee), keeps those fed to an interpreter. */
function stripDataHeredocs(cmd) {
  const lines = cmd.split("\n"); const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]; out.push(line);
    const m = line.match(/<<-?\s*(['"]?)([A-Za-z_][\w]*)\1/);
    if (!m) continue;
    const seg = line.slice(0, m.index).split(/&&|\|\||;|\|/).pop().trim();
    const isData = /^(cat|tee)\b/.test(seg);
    let j = i + 1; const body = [];
    while (j < lines.length && lines[j].trim() !== m[2]) { body.push(lines[j]); j++; }
    // A script written to a file and run later in the same command is code, not data: keep its body so its writes are seen.
    const tm = isData && (line.match(/>\s*(['"]?)([^\s'"<>|;&]+)\1/) || line.match(/\btee\s+(?:-a\s+)?(['"]?)([^\s'"<>|;&]+)\1/));
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const ran = tm && new RegExp("(?:^|[\\s;&|(])(?:python3?|node|bash|sh|zsh|tsx|ts-node|bun|deno|ruby|perl|source|\\.)\\s+(?:-\\S+\\s+)*['\"]?" + esc(tm[2]) + "(?:['\"\\s;&|)]|$)").test(lines.slice(j + 1).join("\n"));
    if (!isData || ran) out.push(...body);
    if (j < lines.length) out.push(lines[j]);
    i = j;
  }
  return out.join("\n");
}

/** Paths under src/ that this tool call writes to (best effort for Bash). Empty when it writes elsewhere. */
function srcWrites(input, dir) {
  const ti = input.tool_input || {};
  const inSrc = (p) => { const r = path.relative(dir, path.resolve(dir, String(p).replace(/^['"]|['"]$/g, ""))); return r.startsWith("src" + path.sep) ? r : null; };
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name)) {
    const p = ti.file_path || ti.notebook_path; const r = p && inSrc(p); return r ? [r] : [];
  }
  if (input.tool_name !== "Bash") return [];
  const c = stripDataHeredocs(String(ti.command || ""));
  if (!/\bsrc\b/.test(c)) return [];
  const hits = new Set();
  const add = (p) => { const r = inSrc(p); if (r) hits.add(r); };
  // `cd src` (or into a folder below it) and then writing with relative paths: the paths no longer mention src/.
  const cdm = [...c.matchAll(/(?:^|[;&|\n(])\s*cd\s+(['"]?)([^\s'"&|;<>()]+)\1/g)].filter((m) => { const r = path.relative(dir, path.resolve(dir, m[2])); return r === "src" || r.startsWith("src" + path.sep); }).pop();
  if (cdm) {
    const cwd = path.resolve(dir, cdm[2]); const rest = c.slice(cdm.index + cdm[0].length);
    const rel = (p) => { const q = String(p).replace(/^['"]|['"]$/g, ""); if (q && !q.startsWith("/") && !q.startsWith("~") && !q.startsWith("$")) add(path.resolve(cwd, q)); };
    for (const m of rest.matchAll(/(?:^|[^<>0-9&])>>?\s*(['"]?)([^\s'"&|;<>()]+)\1/g)) rel(m[2]);
    for (const m of rest.matchAll(/\btee\s+(?:-a\s+)?(['"]?)([^\s'"&|;<>]+)\1/g)) rel(m[2]);
    if (/(writeFile|appendFile|write_text|open\([^)]*['"][wa]\+?['"])/.test(rest) || /\b(sed|perl)\s+(?:-[a-zA-Z0-9]+\s+|--[\w-]+\s+)*-[a-zA-Z0-9]*i\b/.test(rest) || /(?:^|[;&|\n])\s*(mv|cp|rm|touch|mkdir|patch|git\s+apply)\b/.test(rest)) hits.add(path.relative(dir, cwd) + path.sep + "*");
  }
  for (const m of c.matchAll(/(?:^|[^<>0-9&])>>?\s*(['"]?)([^\s'"&|;<>()]+)\1/g)) add(m[2]);         // > file, >> file
  for (const m of c.matchAll(/\btee\s+(?:-a\s+)?(['"]?)([^\s'"&|;<>]+)\1/g)) add(m[2]);                  // tee file
  // In-place editors: their scripts may contain "|" or ";", so look at whole lines instead of pipeline segments.
  for (const line of c.split("\n")) if (/\b(sed|perl)\s+(?:-[a-zA-Z0-9]+\s+|--[\w-]+\s+)*-[a-zA-Z0-9]*i\b/.test(line) || /\b(prettier\s[^\n]*--write|eslint\s[^\n]*--fix)\b/.test(line))
    for (const w of line.split(/\s+/)) if (/src\//.test(w)) add(w.replace(/[;&|)]+$/, ""));
  for (const seg of c.split(/&&|\|\||;|\n|\|/)) {
    const s = seg.trim();
    if (/^(mv|cp|rm|touch|mkdir)\b/.test(s))
      for (const w of s.split(/\s+/).slice(1)) if (!w.startsWith("-")) add(w);
    if (/^(git\s+(apply|checkout|restore|stash\s+pop)|patch)\b/.test(s) && /src\//.test(s)) for (const w of s.split(/\s+/)) add(w);
  }
  // Inline scripts (python/node) that open files for writing and mention src/.
  if (/(writeFile|appendFile|write_text|open\([^)]*['"][wa]\+?['"])/.test(c)) for (const m of c.matchAll(/['"`]((?:\.\/)?src\/[\w./[\]()@-]+)['"`]/g)) add(m[1]);
  return [...hits].slice(0, 10);
}

const QUESTIONS = ".toolkit/questions.md";
/** Top-level list lines of a questions file (the lines the user has to read). */
function itemLines(t) { return t.split("\n").filter((l) => /^(\d+[.)]|[-*•])\s+\S/.test(l)); }
/** Reads the M1 declaration: {none, feature, count, stated, marks, asks, user, text} or null when absent.
 *  Layout: `STATED: n`, a `WALK` block of marked points, then `FOR THE USER` and the list (or `NONE: feature`).
 *  A file that is just `NONE: ...` needs no walk. */
function readQuestions(dir) {
  let t; try { t = fs.readFileSync(path.join(dir, QUESTIONS), "utf8"); } catch { return null; }
  const sm = t.match(/^\s*STATED\s*:\s*(\d+)/mi);
  const cut = t.search(/^[#*\s]*FOR THE USER\b.*$/mi);
  const head = cut >= 0 ? t.slice(0, cut) : "";
  const user = (cut >= 0 ? t.slice(cut).replace(/^.*\n?/, "") : t.replace(/^\s*STATED\s*:.*$/mi, "")).trim();
  const ws = head.search(/^[#*\s]*(WALK|COMPANIONS)\b/mi);
  const walk = ws >= 0 ? head.slice(ws) : "";
  // Only an explicit NONE at the start of the user part means "nothing to ask". Anything else is a list for the user.
  const none = /^[`*\s]*NONE\b/i.test(user);
  const feature = none && /^[`*\s]*NONE\W{0,3}feature\b/i.test(user);
  const asks = (walk.match(/\bASK\b/g) || []).length;
  const comp = walk.search(/^[#*\s]*COMPANIONS\b/mi);
  const compEnd = comp >= 0 ? walk.slice(comp + 5).search(/^[#*\s]*WALK\b/mi) : -1;
  const compText = comp >= 0 ? (compEnd >= 0 ? walk.slice(comp, comp + 5 + compEnd) : walk.slice(comp)) : "";
  const companions = itemLines(compText).length;
  // A companion capability marked "mine" (and not ASK/ASSUME/stated on the same line): the agent kept a product decision to itself.
  const compMine = compText.split("\n").filter((l) => /=\s*`?mine\b/i.test(l)).length;
  // Companions the request does not state (marked ASK or ASSUME): each has to be visible in the list.
  const compOpen = itemLines(compText).filter((l) => /=\s*`?(ASK|ASSUME)\b/.test(l)).map((l) => l.replace(/^(\d+[.)]|[-*•])\s+/, "").replace(/\s*=\s*`?(ASK|ASSUME)\b.*$/, ""));
  // who/reach carry a bracket note saying what the request leaves open there.
  const whoNotes = (walk.match(/\b(who|reach)\s*=\s*`?\w+`?\s*\(/gi) || []).length;
  const slots = /\bwho\b/i.test(walk) && /\breach\b/i.test(walk) && /\bshown\b/i.test(walk) && /\blife\b/i.test(walk);
  // A walk with nothing under FOR THE USER still means "there are things to ask" (the list went into the message only).
  const count = none ? 0 : Math.max(itemLines(user).length, user ? 1 : 0, cut >= 0 && !user ? Math.max(asks, 1) : 0);
  return { none, feature, count, stated: sm ? Number(sm[1]) : null, marks: (walk.match(/\b(stated|ASK|ASSUME|mine)\b/g) || []).length, asks, companions, compMine, compOpen, whoNotes, slots, listed: itemLines(user).length, user, text: t };
}
const STOP = new Set("this that with from have will would should could they them their there then than when what which where your yours default assuming unless object user users also only each into after before about same other still does page".split(" "));
/** Significant words of a line, crudely stemmed. */
function words(s) { return [...new Set(String(s).toLowerCase().replace(/[^a-z0-9/ ]+/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, "")))]; }
/** Share of a line's significant words that also occur in a text (0..1); 0 for very short lines. */
function overlap(line, text) { const w = words(line); if (w.length < 4) return 0; const T = new Set(words(text)); return w.filter((x) => T.has(x)).length / w.length; }
const INTERNALS = /data-testid|\btest[- ]?ids?\b|localStorage|sessionStorage|IndexedDB|\bsrc\/|\.(tsx?|jsx?|json|css)\b|\b(hash(ed|ing)?|schema|enum|boolean|reducer|migration|typescript|storage key|field name|data model)\b/i;
const CAMEL = /`[a-z]+[A-Z]\w*`/;
/** Problems in a questions file the user should not have to read: too many lines for a request that states its rules, internals, repeats of the request. */
function lint(q, stated, prompt, round) {
  const lines = itemLines(q.user); const out = [];
  // Things to read: every question line; every assumption, also when several are folded into one line with ";".
  let toRead = 0, inAssume = false, notAdding = "";
  for (const l of q.user.split("\n")) {
    const head = /^\s*[*_#\s]*(I'm also |I am also |Also )?assuming\b[^:]*:/i.test(l) || /^\s*[*_#\s]*unless you object\b[^:]*:/i.test(l);
    const parts = (s) => Math.max(1, s.split(";").filter((x) => x.trim().length > 3).length);
    if (/^\s*[*_#\s]*(\d+[.)]\s*|[-*•]\s*)?[*_]*not adding\b/i.test(l)) { toRead += 1; inAssume = false; notAdding = l; continue; }
    if (head) { inAssume = true; const rest = l.slice(l.indexOf(":") + 1).replace(/[*_\s]/g, ""); if (rest) toRead += parts(l.slice(l.indexOf(":") + 1)); continue; }
    if (/^(\d+[.)]|[-*•])\s+\S/.test(l)) toRead += inAssume ? parts(l) : 1;
  }
  // The walk is checked on the first list only; a follow-up round is about what the answers opened.
  if (round) { /* no walk checks */ }
  else if (q.marks < 6 || q.companions < 4 || !q.slots) out.push("the walk is incomplete (layout: STATED, COMPANIONS with five marked lines, WALK with one line per new thing and all eight slots marked, then FOR THE USER and the list): complete it, add to the list what it turns up, and keep the walk out of your message");
  else if (stated <= 2 && toRead < Math.min(q.asks, 10)) out.push("the walk marks " + q.asks + " points ASK but the list has " + toRead + " lines: give every ASK mark its own numbered question (up to 10, costliest first) and every ASSUME mark its own line; do not fold several decisions into one line");
  if (!round && q.marks >= 6 && q.whoNotes < 2 && stated >= 3) out.push("the who and reach marks lack their bracket note: after each, say in brackets what the request still leaves open there (who else may act, for or on whom, on which other pages or items) or (nothing); what is open becomes a question or an assumption");
  if (!round && q.compOpen && q.compOpen.length) {
    const U = new Set(words(q.user));
    const gone = q.compOpen.filter((c) => { const w = words(c); return w.length && !w.some((x) => U.has(x)); });
    if (gone.length) out.push("these companions are not stated by the request but the list does not show them: " + gone.map((c) => JSON.stringify(c.slice(0, 50))).join(", ") + ". Ask about them, or name the ones you would leave out on one last line `Not adding, unless you ask: ...` (that line counts as one point)");
  }
  if (!round && q.compMine) out.push(q.compMine + " companion line(s) are marked mine: whether the product has such a capability is the user's call; mark it ASK or ASSUME and give it a line in the list");
  if (!q.listed) out.push("the list for the user is missing under FOR THE USER: put the same numbered list there that you send as your message");
  if (stated >= 3 && toRead > 6) out.push("it has " + toRead + " points (every question and every assumption counts, also when joined with \";\"; the `Not adding` line counts once), but the request states its own rules: keep at most 6 (the ones a wrong guess would cost most) and decide the rest yourself (record them in the spec under \"Assumed, not confirmed\")");
  const tech = lines.filter((l) => INTERNALS.test(l) || CAMEL.test(l)).map((l) => l.slice(0, 60));
  if (tech.length) out.push("these lines mention internals, which are yours to decide; drop them or reword them as what the user sees: " + tech.map((l) => JSON.stringify(l)).join(", "));
  // A repeat is a line that says what one sentence of the request says (not: uses words found somewhere in a long request).
  const sentences = String(prompt || "").split(/\n+|(?<=[.!?])\s+/).filter((s) => s.trim().length > 20);
  const rep = lines.filter((l) => sentences.some((s) => overlap(l, s) >= 0.8)).map((l) => l.slice(0, 60));
  if (rep.length) out.push("these lines repeat what the request already states; drop them: " + rep.map((l) => JSON.stringify(l)).join(", "));
  return out;
}
/** Lines of a list the user has not been shown yet (compared literally, ignoring case, spacing and list markers).
 *  A questions file that was merely touched after the answers still holds the old list: that is not a further round. */
function unseenLines(q, shown) {
  const norm = (s) => String(s).toLowerCase().replace(/^\s*(\d+[.)]|[-*•])\s*/gm, "").replace(/[*_`\s]+/g, " ").trim();
  const S = norm(shown || "");
  return itemLines(q.user).filter((l) => { const n = norm(l); return n.length > 3 && !S.includes(n); });
}
/** Sends text to the model (stdout context or stderr block message) and records its size for metering. */
function emit(dir, hook, kind, text, extra) {
  log(dir, { hook, emit: kind, chars: text.length, ...(extra || {}) });
  return text;
}
/** Spec skills of this project: [{name, file, inProgress, mtime}]. */
function specs(dir) {
  const root = path.join(dir, ".claude/skills"); let names = [];
  try { names = fs.readdirSync(root).filter((n) => n.startsWith("spec-")); } catch {}
  return names.map((n) => { const file = path.join(root, n, "SKILL.md"); let t = ""; try { t = fs.readFileSync(file, "utf8"); } catch {} return { name: n, file, inProgress: /status:\s*in progress/i.test(t), mtime: mtime(file), ok: !!t }; }).filter((s) => s.ok);
}
const LISTLINE = /^([-*•]|\d+[.)])\s+\S/;
const EMPTYLINE = /^([-*•]|\d+[.)])\s+[(\[_*]*(none|n\/a|nothing|empty|no assumptions?|[-–—])[)\]_*.]*\s*([.:(–—-].*)?$/i;
function section(file, re) {
  let t = ""; try { t = fs.readFileSync(file, "utf8"); } catch { return []; }
  const m = t.match(new RegExp("^##\\s*(?:" + re + ")[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))", "mi"));
  if (!m) return [];
  return m[1].split("\n").map((l) => l.trim()).filter((l) => LISTLINE.test(l) && !EMPTYLINE.test(l));
}
/** Lines of a spec's unconfirmed section: user-visible decisions shown to nobody yet. */
function visibleAssumptions(file) { return section(file, "Assumed, not confirmed|Assumptions the user would see"); }
/** Lines of a spec's "Settled" section. */
function settled(file) { return section(file, "Settled"); }
/** Fingerprint of the working-tree state of src/ (empty string when not a git repo). */
function srcState(dir) {
  try {
    const { execFileSync } = require("child_process");
    const o = { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] };
    return execFileSync("git", ["status", "--porcelain", "--", "src"], o) + "\u0000" + execFileSync("git", ["diff", "--stat", "--", "src"], o);
  } catch { return ""; }
}
module.exports = { unseenLines, settled, lint, overlap, itemLines, visibleAssumptions, srcState, emit, readInput, projectDir, loadState, saveState, log, srcWrites, stripDataHeredocs, readQuestions, specs, mtime, QUESTIONS, fs, path };

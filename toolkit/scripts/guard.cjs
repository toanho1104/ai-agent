// M6 safety guard: decides whether a shell command may run. Pure function, no state, no output of its own.
// Blocks: pkill/killall (and kill of every process), recursive rm outside the project or of the whole project,
// force push, git commands that throw away uncommitted work. Everything else passes.
const fs = require("fs");
const path = require("path");

/** Splits a command line into simple commands. Returns [{words: [{text, dyn, glob}], raw}].
 *  Quotes are honoured; `$(...)` and backtick bodies are returned as commands of their own as well. */
function parse(cmd) {
  const out = []; let words = []; let cur = null; let raw = "";
  const push = () => { if (cur) { words.push(cur); cur = null; } };
  const end = () => { push(); if (words.length) out.push({ words, raw: raw.trim() }); words = []; raw = ""; };
  const w = () => (cur ||= { text: "", dyn: false, glob: false });
  const n = cmd.length; let i = 0;
  const sub = (open) => {   // body of $( ... ) or ` ... ` starting at i (after the opener); returns the body and moves i past the closer
    let depth = 1; let j = i; let q = null;
    for (; j < n; j++) {
      const c = cmd[j];
      if (q) { if (c === "\\" && q === '"') j++; else if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; continue; }
      if (c === "\\") { j++; continue; }
      if (open === "`") { if (c === "`") break; continue; }
      if (c === "(") depth++; else if (c === ")" && --depth === 0) break;
    }
    const body = cmd.slice(i, j); i = j + 1; return body;
  };
  while (i < n) {
    const c = cmd[i];
    if (c === "\\") { if (cmd[i + 1] === "\n") { i += 2; continue; } w().text += cmd[i + 1] || ""; raw += cmd.slice(i, i + 2); i += 2; continue; }
    if (c === "'") { const j = cmd.indexOf("'", i + 1); const e = j < 0 ? n : j; w().text += cmd.slice(i + 1, e); raw += cmd.slice(i, e + 1); i = e + 1; continue; }
    if (c === '"') {
      w(); raw += c; i++;
      while (i < n && cmd[i] !== '"') {
        if (cmd[i] === "\\" && i + 1 < n) { cur.text += cmd[i + 1]; raw += cmd.slice(i, i + 2); i += 2; continue; }
        if (cmd[i] === "$" && cmd[i + 1] === "(") { i += 2; const b = sub("("); out.push(...parse(b)); w().dyn = true; cur.text += "$()"; raw += "$(" + b + ")"; continue; }
        if (cmd[i] === "`") { i++; const b = sub("`"); out.push(...parse(b)); w().dyn = true; cur.text += "$()"; raw += "`" + b + "`"; continue; }
        if (cmd[i] === "$") cur.dyn = true;
        cur.text += cmd[i]; raw += cmd[i]; i++;
      }
      raw += '"'; i++; continue;
    }
    if (c === "$" && cmd[i + 1] === "(") { i += 2; const b = sub("("); out.push(...parse(b)); w().dyn = true; cur.text += "$()"; raw += "$(" + b + ")"; continue; }
    if (c === "`") { i++; const b = sub("`"); out.push(...parse(b)); w().dyn = true; cur.text += "$()"; raw += "`" + b + "`"; continue; }
    if (c === "#" && !cur) { while (i < n && cmd[i] !== "\n") i++; continue; }
    if (c === "\n" || c === ";" || c === "|" || c === "&" || c === "(" || c === ")" || c === "{" && /\s/.test(cmd[i + 1] || "") && !cur || c === "}" && !cur) {
      // `>&2`, `2>&1`, `&>file` are redirections, not separators
      if (c === "&" && (/[<>]$/.test(raw) || cmd[i + 1] === ">")) { w().text += c; raw += c; i++; continue; }
      end(); i++; continue;
    }
    if (c === " " || c === "\t") { push(); raw += c; i++; continue; }
    if (c === "$") w().dyn = true;
    if (c === "*" || c === "?" || c === "[") w().glob = true;
    w().text += c; raw += c; i++;
  }
  end();
  return out;
}

/** Removes heredoc bodies, except those a shell will run (`bash <<EOF`, or written to a file that the same command then runs with a shell). */
function stripHeredocs(cmd) {
  const lines = cmd.split("\n"); const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]; const m = line.match(/<<-?\s*(['"]?)([A-Za-z_][\w]*)\1/);
    if (!m) { out.push(line); continue; }
    let j = i + 1; const body = [];
    while (j < lines.length && lines[j].trim() !== m[2]) { body.push(lines[j]); j++; }
    const seg = line.slice(0, m.index).split(/&&|\|\||;|\|/).pop().trim();
    const file = (line.match(/>\s*(['"]?)([^\s'"<>|;&]+)\1/) || line.match(/\btee\s+(?:-a\s+)?(['"]?)([^\s'"<>|;&]+)\1/) || [])[2];
    const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const later = lines.slice(j + 1).join("\n") + "\n" + line.slice(m.index + m[0].length);
    const shell = /^(sudo\s+)?(ba|z|da|k)?sh\b/.test(seg) || (file && new RegExp("(?:^|[\\s;&|(])(?:(?:ba|z|da|k)?sh|source|\\.)\\s+(?:-\\S+\\s+)*['\"]?" + esc(file) + "(?:['\"\\s;&|)]|$)").test(later));
    out.push(line.slice(0, m.index) + line.slice(m.index + m[0].length));
    if (shell) out.push(...body);
    i = j;
  }
  return out.join("\n");
}
const WRAPPERS = new Set(["sudo", "command", "exec", "time", "nohup", "env", "nice", "builtin", "then", "do", "else", "if", "while", "!"]);
/** Drops leading `VAR=value` words and wrappers (sudo, env, nohup, ...) so the first word is the program. */
function program(words) {
  let k = 0;
  for (; k < words.length; k++) {
    const t = words[k].text;
    if (/^[A-Za-z_]\w*=/.test(t)) continue;
    if (WRAPPERS.has(t)) { while (k + 1 < words.length && /^-/.test(words[k + 1].text) && t !== "!") k++; continue; }
    if (t === "timeout") { while (k + 1 < words.length && /^-/.test(words[k + 1].text)) k++; k++; continue; }
    if (t === "xargs") { while (k + 1 < words.length && /^-/.test(words[k + 1].text)) k++; return { words: words.slice(k + 1), piped: true }; }
    break;
  }
  return { words: words.slice(k), piped: false };
}
const real = (p) => { let cur = p; const tail = []; for (;;) { try { return path.join(fs.realpathSync(cur), ...tail); } catch { const up = path.dirname(cur); if (up === cur) return p; tail.unshift(path.basename(cur)); cur = up; } } };
const base = (w) => path.basename(w.text);

/** Returns null when the command may run, else {tag, msg}. cwd: where the shell is; root: the project folder. */
function check(command, cwd, root, env = process.env) {
  root = real(path.resolve(root)); let here = real(path.resolve(cwd || root));
  const known = { HOME: env.HOME || "", CLAUDE_PROJECT_DIR: root, PWD: here };
  const expand = (w) => {   // text with ~ and the few variables we know filled in; null when something else is still unknown
    let t = w.text; if (t === "~" || t.startsWith("~/")) t = (known.HOME || "/home") + t.slice(1);
    t = t.replace(/\$\{?(HOME|CLAUDE_PROJECT_DIR|PWD)\}?/g, (m, v) => known[v]);
    return w.dyn && /\$|`/.test(t) ? null : t;
  };
  const inside = (abs) => abs.startsWith(root + path.sep);
  for (const seg of parse(stripHeredocs(String(command || "")))) {
    const { words, piped } = program(seg.words); if (!words.length) continue;
    const prog = base(words[0]); const args = words.slice(1); const A = args.map((a) => a.text);
    known.PWD = here;
    // commands handed to another shell as a string
    if ((/^(ba|z|da|k)?sh$/.test(prog) && A.includes("-c")) || prog === "eval") {
      const body = prog === "eval" ? A.join(" ") : A[A.indexOf("-c") + 1] || "";
      const r = check(body, here, root, env); if (r) return r; continue;
    }
    if (prog === "cd" && args[0]) { const t = expand(args[0]); if (t != null) here = real(path.resolve(here, t)); continue; }
    if (prog === "pkill" || prog === "killall")
      return { tag: "M6-kill", msg: `Toolkit M6: ${prog} is blocked: it kills by name and can hit processes you did not start. Stop only your own processes by PID (save $! when you start one, then \`kill <pid>\`; find a PID with \`lsof -ti :<port>\` or \`pgrep -f <pattern>\` and check it is yours).` };
    if (prog === "kill") {
      let k = 0; if (/^-(s|n)$/.test(A[0] || "")) k = 2; else if (/^-[A-Za-z0-9]+$/.test(A[0] || "") && A.length > 1) k = 1;
      if (A.slice(k).some((a) => a === "-1")) return { tag: "M6-kill", msg: "Toolkit M6: `kill -1` (every process) is blocked. Stop only your own processes by PID." };
    }
    if (prog === "git") {
      let k = 0;
      while (k < A.length && /^-/.test(A[k])) k += /^(-C|-c|--git-dir|--work-tree|--namespace|--exec-path)$/.test(A[k]) ? 2 : 1;
      const sub = A[k]; const rest = A.slice(k + 1); const dd = rest.indexOf("--"); const opts = dd >= 0 ? rest.slice(0, dd) : rest;
      const short = (ch) => opts.some((o) => /^-[A-Za-z]+$/.test(o) && o.includes(ch));
      const whole = (list) => list.some((p) => /^(\.\/?|:\/|\*|:\(top\)|:\/:)$/.test(p));
      const paths = dd >= 0 ? rest.slice(dd + 1) : rest.filter((o) => !/^-/.test(o));
      if (sub === "push" && (opts.some((o) => /^--force($|-with-lease|-if-includes)/.test(o) || o === "--mirror") || short("f") || rest.some((o) => /^\+[^\s]/.test(o))))
        return { tag: "M6-push", msg: "Toolkit M6: force push is blocked (it can destroy commits on the remote). Push normally; if the remote has moved, pull or rebase first. If a force push is really needed, ask the user to run it." };
      const lose = (what) => ({ tag: "M6-git", msg: `Toolkit M6: \`git ${what}\` is blocked: it throws away uncommitted work for good. To drop your own change, restore the specific files (\`git checkout -- <file>\`) or keep the work with \`git stash\`. If the user really wants this, ask them to run it.` });
      if (sub === "reset" && opts.includes("--hard")) return lose("reset --hard");
      if (sub === "clean" && (short("f") || opts.includes("--force")) && !(short("n") || opts.includes("--dry-run"))) return lose("clean -f");
      if (sub === "checkout" && (whole(paths) || short("f") || opts.includes("--force"))) return lose(whole(paths) ? "checkout -- ." : "checkout -f");
      if (sub === "restore" && whole(paths) && !((opts.includes("--staged") || short("S")) && !(opts.includes("--worktree") || short("W")))) return lose("restore .");
    }
    if (prog === "rm") {
      const dd = A.indexOf("--"); const opts = dd >= 0 ? args.slice(0, dd) : args.filter((a) => /^-/.test(a.text));
      const rec = opts.some((o) => /^-[A-Za-z]*[rR]/.test(o.text) || o.text === "--recursive");
      if (!rec) continue;
      const targets = dd >= 0 ? args.slice(dd + 1) : args.filter((a) => !/^-/.test(a.text));
      const bad = [];
      if (piped || !targets.length) bad.push("(targets come from a pipe: cannot tell what would be removed)");
      for (const t of targets) {
        const x = expand(t);
        if (x == null) { bad.push(t.text + " (contains a variable or command substitution: cannot tell where it points)"); continue; }
        const gi = t.glob ? x.search(/[*?[]/) : -1;
        if (gi < 0) { const abs = real(path.resolve(here, x)); if (!inside(abs)) bad.push(x + (abs === root ? " (the whole project)" : root.startsWith(abs + path.sep) || abs === "/" ? " (contains the project)" : " (outside the project)")); continue; }
        const head = x.slice(0, gi); const tail = x.slice(gi);
        const parent = real(path.resolve(here, head.endsWith("/") || head === "" ? head || "." : path.dirname(head)));
        const pat = (head.endsWith("/") || head === "" ? "" : path.basename(head)) + tail;
        if (pat.includes("/")) { if (!inside(parent)) bad.push(x + " (wildcard path reaching outside the project)"); }
        else if (parent === root) { if (/^(\*|\.\*|\.\[!\.\]\*|\.\?\*|\{\*,\.\*\})$/.test(pat)) bad.push(x + " (everything in the project)"); }
        else if (!inside(parent)) bad.push(x + " (outside the project)");
      }
      if (bad.length) return { tag: "M6-rm", msg: `Toolkit M6: recursive rm is blocked for: ${bad.join("; ")}. Only paths inside the project (${root}) may be removed recursively, never the project itself. Write literal paths; keep scratch files inside the project (for example a git-ignored tmp/ folder) so you can clean them up; for anything else ask the user to remove it.` };
    }
  }
  return null;
}
module.exports = { check, parse };

// Shared helpers for the toolkit hooks. Fast paths only: every hook runs on many tool calls.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function readInput() {
  try { return JSON.parse(fs.readFileSync(0, "utf8") || "{}"); } catch { return {}; }
}
function projectDir(input) { return path.resolve(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()); }
function config(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, ".toolkit/config.json"), "utf8")); } catch { return { modules: [] }; }
}
const on = (cfg, m) => (cfg.modules || []).includes(m);

// State is per main session; subagents share the session id, which is what we want for "once per prompt".
function statePath(dir, sid) { return path.join(dir, ".toolkit/state", `${sid || "nosession"}.json`); }
function loadState(dir, sid) { try { return JSON.parse(fs.readFileSync(statePath(dir, sid), "utf8")); } catch { return {}; } }
function saveState(dir, sid, st) { fs.mkdirSync(path.dirname(statePath(dir, sid)), { recursive: true }); fs.writeFileSync(statePath(dir, sid), JSON.stringify(st)); }
function log(dir, event) {
  try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/events.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...event }) + "\n"); } catch {}
}

// Does this tool call write into src/? Returns the list of target paths (best effort for Bash).
function srcWrites(input, dir) {
  const ti = input.tool_input || {};
  const rel = (p) => path.relative(dir, path.resolve(dir, p));
  if (["Write", "Edit", "MultiEdit", "NotebookEdit"].includes(input.tool_name)) {
    const p = ti.file_path || ti.notebook_path; if (!p) return [];
    const r = rel(p); return r.startsWith("src/") ? [r] : [];
  }
  if (input.tool_name === "Bash") {
    const c = ti.command || "";
    if (!/src\//.test(c)) return [];
    if (!/(>\s*['"]?\S*src\/|tee\s+\S*src\/|sed\s+-i|perl\s+-[a-z]*i|writeFile|write_text|open\([^)]*['"]w|\bmv\b|\bcp\b|git apply|patch\s)/.test(c)) return [];
    return (c.match(/src\/[\w./[\]()@-]+/g) || []).slice(0, 10);
  }
  return [];
}

// ---------- catalog (M2a) ----------
let ts;
function loadTs(dir) {
  if (ts) return ts;
  for (const p of [path.join(dir, "node_modules/typescript"), path.join(__dirname, "../node_modules/typescript")]) { try { ts = require(p); return ts; } catch {} }
  throw new Error("typescript not found");
}
function listSources(dir) {
  const root = path.join(dir, "src"); const out = [];
  if (!fs.existsSync(root)) return out;
  for (const f of fs.readdirSync(root, { recursive: true })) {
    const s = String(f);
    if (!/\.(ts|tsx)$/.test(s) || /\.(test|spec)\.tsx?$/.test(s) || /\.d\.ts$/.test(s) || s.includes("node_modules")) continue;
    if (/^app\//.test(s) && /(^|\/)(page|layout|loading|error|not-found|template|route|default)\.tsx?$/.test(s)) continue; // route files: entry points, not reusable
    out.push(path.join("src", s));
  }
  return out.sort();
}
function fingerprint(T, text) {
  // Token stream with identifiers renamed by first appearance: same logic under other names -> same hash.
  const sc = T.createScanner(T.ScriptTarget.Latest, true, T.LanguageVariant.JSX, text);
  const ids = new Map(); const toks = []; let k;
  while ((k = sc.scan()) !== T.SyntaxKind.EndOfFileToken) {
    if (k === T.SyntaxKind.Identifier) { const n = sc.getTokenText(); if (!ids.has(n)) ids.set(n, ids.size); toks.push("$" + ids.get(n)); }
    else toks.push(sc.getTokenText());
  }
  return { hash: crypto.createHash("sha1").update(toks.join(" ")).digest("hex").slice(0, 12), size: toks.length };
}
function jsdocOf(T, node, text) {
  const ranges = T.getLeadingCommentRanges(text, node.getFullStart()) || [];
  const r = ranges.filter((r) => text.slice(r.pos, r.pos + 3) === "/**").pop();
  if (!r) return "";
  return text.slice(r.pos + 3, r.end - 2).replace(/^\s*\*\s?/gm, "").replace(/@\w+[^\n]*/g, "").trim().split(/\n|(?<=\.)\s/)[0].slice(0, 100);
}
function buildCatalog(dir) {
  const T = loadTs(dir); const files = [];
  for (const rel of listSources(dir)) {
    let text; try { text = fs.readFileSync(path.join(dir, rel), "utf8"); } catch { continue; }
    const sf = T.createSourceFile(rel, text, T.ScriptTarget.Latest, true, rel.endsWith("x") ? T.ScriptKind.TSX : T.ScriptKind.TS);
    const exps = [];
    const isExported = (n) => (T.getCombinedModifierFlags(n) & T.ModifierFlags.Export) !== 0;
    const params = (fn) => "(" + fn.parameters.map((p) => p.getText(sf).replace(/\s+/g, " ")).join(", ").slice(0, 120) + ")";
    const ret = (fn) => (fn.type ? ": " + fn.type.getText(sf).replace(/\s+/g, " ").slice(0, 60) : "");
    const add = (name, kind, node, sig, body) => {
      const fp = body ? fingerprint(T, body.getText(sf)) : null;
      exps.push({ name, kind, sig, doc: jsdocOf(T, node, text), line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, fp: fp && fp.size >= 8 ? fp.hash : null });
    };
    const kindOf = (name) => (/^use[A-Z]/.test(name) ? "hook" : /^[A-Z]/.test(name) && rel.endsWith("x") ? "component" : "fn");
    for (const st of sf.statements) {
      if (T.isFunctionDeclaration(st) && st.name && isExported(st)) add(st.name.text, kindOf(st.name.text), st, params(st) + ret(st), st.body);
      else if (T.isVariableStatement(st) && isExported(st)) {
        for (const d of st.declarationList.declarations) {
          if (!T.isIdentifier(d.name)) continue;
          const init = d.initializer;
          if (init && (T.isArrowFunction(init) || T.isFunctionExpression(init))) add(d.name.text, kindOf(d.name.text), st, params(init) + ret(init), init.body);
          else add(d.name.text, "const", st, "", null);
        }
      } else if ((T.isInterfaceDeclaration(st) || T.isTypeAliasDeclaration(st) || T.isEnumDeclaration(st)) && isExported(st)) add(st.name.text, "type", st, "", null);
      else if (T.isClassDeclaration(st) && st.name && isExported(st)) add(st.name.text, "class", st, "", null);
    }
    if (exps.length) files.push({ file: rel, lines: text.split("\n").length, exports: exps });
  }
  return files;
}
function writeCatalog(dir, files) {
  fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".toolkit/catalog.json"), JSON.stringify(files));
  fs.writeFileSync(path.join(dir, ".toolkit/catalog.md"), tier1(files));
}
// Tier 1: names + one-line purpose, grouped by file. Cheap enough to keep in context all session.
function tier1(files) {
  let md = "";
  for (const f of files) {
    const items = f.exports.filter((e) => e.kind !== "type");
    const types = f.exports.filter((e) => e.kind === "type").map((e) => e.name);
    if (!items.length && !types.length) continue;
    md += `${f.file}: ` + items.map((e) => e.name + (e.doc ? ` (${e.doc.slice(0, 50)})` : "")).join("; ") + (types.length ? ` | types: ${types.join(", ")}` : "") + "\n";
  }
  return md;
}
// Tier 2: signatures + docs for the files most related to the words given.
function tier2(files, words, maxChars = 6000) {
  const w = new Set(words.map((x) => x.toLowerCase()).filter((x) => x.length > 2));
  const score = (f) => {
    const hay = (f.file + " " + f.exports.map((e) => e.name + " " + e.doc).join(" ")).toLowerCase();
    let s = 0; for (const x of w) if (hay.includes(x)) s++;
    if (/src\/lib\//.test(f.file)) s += 1; // shared logic is always worth seeing
    return s;
  };
  const ranked = files.map((f) => [score(f), f]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, f]) => f);
  let md = "";
  for (const f of ranked) {
    let block = `## ${f.file}\n`;
    for (const e of f.exports) block += e.kind === "type" ? `- type ${e.name}\n` : `- ${e.name}${e.sig}${e.doc ? " — " + e.doc : ""}\n`;
    if (md.length + block.length > maxChars) break;
    md += block;
  }
  return md;
}
function words(text) { return (String(text || "").match(/[A-Za-z][A-Za-z0-9]+/g) || []).flatMap((w) => w.split(/(?=[A-Z])/)).map((w) => w.toLowerCase()); }

module.exports = { readInput, projectDir, config, on, loadState, saveState, log, srcWrites, buildCatalog, writeCatalog, tier1, tier2, words, fs, path };

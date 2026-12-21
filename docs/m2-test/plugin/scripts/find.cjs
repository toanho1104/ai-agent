#!/usr/bin/env node
// Live lookup of shared code. Nothing is cached: every call parses src/ again, so the answer is never stale.
//   node .toolkit/find.cjs <words...>      exports whose name, doc or file match the words
//   node .toolkit/find.cjs --uses <name>   every file and line that depends on an export
const fs = require("fs"); const path = require("path");
const dir = path.resolve(__dirname, "..");
let T; try { T = require(path.join(dir, "node_modules/typescript")); } catch { console.log("typescript not installed in this project; run the package install first."); process.exit(0); }
const isTest = (f) => /\.(test|spec)\.[jt]sx?$/.test(f) || /(^|\/)(test|tests|__tests__)\//.test(f);
const isRoute = (f) => /(^|\/)app\/.*(page|layout|loading|error|not-found|template|route|default)\.[jt]sx?$/.test(f);
function sources() {
  const root = path.join(dir, "src"); if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { recursive: true }).map(String).filter((s) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(s) && !/\.d\.ts$/.test(s) && !s.includes("node_modules")).map((s) => "src/" + s.split(path.sep).join("/")).sort();
}
function doc(node, text) {
  const r = (T.getLeadingCommentRanges(text, node.getFullStart()) || []).filter((r) => text.slice(r.pos, r.pos + 3) === "/**").pop();
  return r ? text.slice(r.pos + 3, r.end - 2).replace(/^\s*\*\s?/gm, "").replace(/\s+/g, " ").trim().slice(0, 140) : "";
}
function exportsOf(rel, text) {
  const sf = T.createSourceFile(rel, text, T.ScriptTarget.Latest, true, /x$/.test(rel) ? T.ScriptKind.TSX : T.ScriptKind.TS);
  const out = []; const exported = (n) => (T.getCombinedModifierFlags(n) & T.ModifierFlags.Export) !== 0;
  const sig = (fn) => "(" + fn.parameters.map((p) => p.getText(sf).replace(/\s+/g, " ")).join(", ").slice(0, 110) + ")" + (fn.type ? ": " + fn.type.getText(sf).replace(/\s+/g, " ").slice(0, 50) : "");
  const add = (name, kind, node, s) => out.push({ name, kind, sig: s, doc: doc(node, text), file: rel, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, start: node.getStart(sf), end: node.getEnd() });
  for (const st of sf.statements) {
    if (T.isFunctionDeclaration(st) && st.name && exported(st)) add(st.name.text, "fn", st, sig(st));
    else if (T.isVariableStatement(st) && exported(st)) for (const d of st.declarationList.declarations) {
      if (!T.isIdentifier(d.name)) continue; const i = d.initializer;
      if (i && (T.isArrowFunction(i) || T.isFunctionExpression(i))) add(d.name.text, "fn", st, sig(i));
      else if (i && T.isCallExpression(i) && i.arguments[0] && (T.isArrowFunction(i.arguments[0]) || T.isFunctionExpression(i.arguments[0]))) add(d.name.text, "fn", st, "(…)");
      else add(d.name.text, "const", st, "");
    } else if ((T.isInterfaceDeclaration(st) || T.isTypeAliasDeclaration(st) || T.isEnumDeclaration(st)) && exported(st)) add(st.name.text, "type", st, "");
    else if (T.isClassDeclaration(st) && st.name && exported(st)) add(st.name.text, "class", st, "");
  }
  return out;
}
const files = sources(); const texts = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]));
const all = files.filter((f) => !isTest(f) && !isRoute(f)).flatMap((f) => exportsOf(f, texts[f]));
function usage(name, own) {
  const re = new RegExp("(^|[^\\w$.])" + name.replace(/[$]/g, "\\$") + "(?![\\w$])"); const hits = [];
  for (const f of files) {
    if (f === own) continue; const lines = texts[f].split("\n"); const at = [];
    lines.forEach((l, i) => { if (re.test(l) && !/^\s*(import|export)\b.*\bfrom\b/.test(l) && !/^\s*(\/\/|\*)/.test(l)) at.push([i + 1, l.trim().slice(0, 130)]); });
    if (at.length || lines.some((l) => re.test(l) && /\bfrom\b/.test(l))) hits.push({ file: f, at });
  }
  return hits;
}
const hasTest = (f) => { const b = f.replace(/\.[jt]sx?$/, ""); return files.some((x) => isTest(x) && x.startsWith(b + ".")); };
const stem = (w) => w.toLowerCase().replace(/(ing|ed|es|s)$/, "");
const parts = (s) => (s.match(/[A-Za-z][a-z0-9]*|[A-Z]+(?![a-z])/g) || []).map(stem).filter((x) => x.length > 1);
function log(rec, out) { try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/calls.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...rec, chars: out.length }) + "\n"); } catch {} }
function usesText(names) {
  let out = "";
  for (const name of names) {
    const defs = all.filter((e) => e.name === name);
    if (!defs.length) { out += `${name}: no export with this name under src/. Try: node .toolkit/find.cjs ${name}\n`; continue; }
    for (const d of defs) {
      const hits = usage(name, d.file); const code = hits.filter((h) => !isTest(h.file)); const tests = hits.filter((h) => isTest(h.file));
      const untested = code.filter((h) => !hasTest(h.file));
      out += `${d.name}${d.sig} — ${d.file}:${d.line}${d.doc ? "\n  " + d.doc : ""}\n`;
      const inFile = texts[d.file].split("\n").filter((l) => new RegExp("(^|[^\\w$.])" + name + "\\(").test(l)).length - 1;
      if (inFile > 0) out += `  also called ${inFile}x inside ${d.file}\n`;
      out += `Depends on it: ${code.length} file(s), ${untested.length} of them with no test file of their own (a change there will not be caught by the test suite):\n`;
      for (const h of code) { out += `- ${h.file}${hasTest(h.file) ? "" : "  [no test]"}\n`; for (const [n, l] of h.at.slice(0, 4)) out += `    ${n}: ${l}\n`; }
      out += tests.length ? `Tests that mention it: ${tests.map((h) => h.file).join(", ")}\n` : "No test mentions it.\n";
      out += "If you change what it returns, accepts or means: open each file above and make it right for the new behaviour.\n";
    }
  }
  return out;
}
function snapshot() {
  let out = ""; const by = {};
  for (const e of all) if (e.kind !== "type") (by[e.file] ||= []).push(e.doc && !/x$/.test(e.file) ? `${e.name} (${e.doc.slice(0, 70)})` : e.name);
  for (const f of Object.keys(by)) out += `${f}: ${by[f].join("; ")}\n`;
  return out;
}
module.exports = { all, usage, usesText, snapshot, texts, files, isTest, dir };
if (require.main !== module) return;
const args = process.argv.slice(2); let out = "";
if (args[0] === "--snapshot") out = snapshot();
else if (args[0] === "--uses") {
  out = usesText(args.slice(1));
  log({ mode: "uses", args: args.slice(1) }, out);
} else if (args.length) {
  const words = args.flatMap((a) => a.split(/[\s,]+/)).flatMap(parts).filter((w) => w.length > 2);
  const scored = all.map((e) => {
    const n = parts(e.name), dd = parts(e.doc), ff = parts(path.basename(e.file)); let s = 0;
    for (const w of words) { if (n.some((x) => x === w || (w.length > 3 && (x.includes(w) || w.includes(x) && x.length > 3)))) s += 3; else if (dd.includes(w)) s += 2; else if (ff.includes(w)) s += 1; }
    return [s, e];
  }).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 8);
  if (scored.length) { out += "Existing exports matching your words (reuse or extend instead of writing a new one):\n"; for (const [, e] of scored) out += `- ${e.name}${e.sig}${e.doc ? " — " + e.doc : ""}  [${e.file}:${e.line}, used in ${usage(e.name, e.file).filter((h) => !isTest(h.file)).length} other file(s)]\n`; }
  else out += "No export matches those words by name or description.\n";
  const shown = new Set(scored.map(([, e]) => e.name)); const by = {}; const few = scored.length < 3;
  for (const e of all) if (e.kind === "fn" && !shown.has(e.name)) (by[e.file] ||= []).push(few && e.doc && !/x$/.test(e.file) ? `${e.name} (${e.doc.slice(0, 60)})` : e.name);
  out += few ? "Every other exported function under src/, in case it goes by another name:\n" : "Other exported functions under src/ (names only; ask again with a name for details):\n";
  for (const f of Object.keys(by)) out += `${f.replace(/^src\//, "")}: ${by[f].join(few ? "; " : ", ")}\n`;
  log({ mode: "find", args }, out);
} else out = "usage: node .toolkit/find.cjs <words...> | --uses <exportName>\n";
process.stdout.write(out);

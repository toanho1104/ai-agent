#!/usr/bin/env node
// Live lookup of shared code. Nothing is cached: every call parses the project again, so the answer is never stale.
//   node .toolkit/find.cjs <words...>      exports that fit the words, best first; when nothing fits well, also the index of every exported name
//   node .toolkit/find.cjs --all            the index alone
//   node .toolkit/find.cjs --uses <name>   every place that depends on an export (follows renames and re-exports)
//   node .toolkit/find.cjs --where         where new code goes in this project
const fs = require("fs"); const path = require("path");
const dir = path.resolve(__dirname, "..");
let T; try { T = require(path.join(dir, "node_modules/typescript")); } catch { console.log("typescript not installed in this project; run the package install first."); process.exit(0); }
const SKIP = new Set(["node_modules", ".next", ".git", "dist", "build", "out", "coverage", "public", ".toolkit", ".claude", ".vercel", "vendor"]);
const BUDGET = 4200;   // characters of the "rest" index printed after the best matches
const isTest = (f) => /\.(test|spec)\.[jt]sx?$/.test(f) || /(^|\/)(test|tests|__tests__|e2e)\//.test(f);
const isRoute = (f) => /(^|\/)app\/.*(page|layout|loading|error|not-found|template|route|default)\.[jt]sx?$/.test(f);
const isConfig = (f) => !f.includes("/") && /\.config\.[cm]?[jt]s$/.test(f);
function sources() {
  const out = [];
  (function walk(rel) {
    for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      if (e.name.startsWith(".") && rel === "" && e.isDirectory()) continue;
      const r = rel ? rel + "/" + e.name : e.name;
      if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(r); }
      else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(e.name) && !/\.d\.ts$/.test(e.name) && !isConfig(r)) out.push(r);
    }
  })("");
  return out.sort();
}
const files = sources(); const texts = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]));
const fileSet = new Set(files);
const sfs = {}; const sfOf = (f) => (sfs[f] ||= T.createSourceFile(f, texts[f], T.ScriptTarget.Latest, true, /x$/.test(f) ? T.ScriptKind.TSX : T.ScriptKind.TS));
const lineOf = (sf, pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
function doc(node, text) {
  const r = (T.getLeadingCommentRanges(text, node.getFullStart()) || []).filter((r) => text.slice(r.pos, r.pos + 3) === "/**").pop();
  return r ? text.slice(r.pos + 3, r.end - 2).replace(/^\s*\*\s?/gm, "").replace(/\s+/g, " ").trim() : "";
}
function exportsOf(rel) {
  const sf = sfOf(rel); const text = texts[rel]; const out = [];
  const exported = (n) => (T.getCombinedModifierFlags(n) & T.ModifierFlags.Export) !== 0;
  const sig = (fn) => "(" + fn.parameters.map((p) => p.getText(sf).replace(/\s+/g, " ")).join(", ").slice(0, 110) + ")" + (fn.type ? ": " + fn.type.getText(sf).replace(/\s+/g, " ").slice(0, 50) : "");
  const gist = (fn) => {   // what the code does when nobody wrote it down: the returned expression
    let b = fn.body; if (!b) return "";
    if (T.isBlock(b)) { const r = b.statements.find((s) => T.isReturnStatement(s) && s.expression); b = r ? r.expression : null; }
    return b ? b.getText(sf).replace(/\s+/g, " ").slice(0, 60) : "";
  };
  const add = (name, kind, node, fn) => out.push({ name, kind, sig: fn ? sig(fn) : "", doc: doc(node, text), gist: fn ? gist(fn) : "", body: node.getText(sf), file: rel, line: lineOf(sf, node.getStart(sf)), start: node.getStart(sf), end: node.getEnd() });
  for (const st of sf.statements) {
    if (T.isFunctionDeclaration(st) && st.name && exported(st)) add(st.name.text, "fn", st, st);
    else if (T.isVariableStatement(st) && exported(st)) for (const d of st.declarationList.declarations) {
      if (!T.isIdentifier(d.name)) continue; const i = d.initializer;
      if (i && (T.isArrowFunction(i) || T.isFunctionExpression(i))) add(d.name.text, "fn", st, i);
      else if (i && T.isCallExpression(i) && i.arguments[0] && (T.isArrowFunction(i.arguments[0]) || T.isFunctionExpression(i.arguments[0]))) add(d.name.text, "fn", st, null);
      else add(d.name.text, "const", st, null);
    } else if ((T.isInterfaceDeclaration(st) || T.isTypeAliasDeclaration(st) || T.isEnumDeclaration(st)) && exported(st)) add(st.name.text, "type", st, null);
    else if (T.isClassDeclaration(st) && st.name && exported(st)) add(st.name.text, "class", st, null);
  }
  return out;
}
const all = files.filter((f) => !isTest(f) && !isRoute(f)).flatMap(exportsOf);

// ---------- import graph (renames, barrels, export *, namespace imports, tsconfig paths) ----------
let paths = {}; let baseUrl = ".";
try { const c = T.readConfigFile(path.join(dir, "tsconfig.json"), T.sys.readFile).config.compilerOptions || {}; paths = c.paths || {}; baseUrl = c.baseUrl || "."; } catch {}
function resolve(from, spec) {
  let base = null;
  if (spec.startsWith(".")) base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  else for (const [k, v] of Object.entries(paths)) {
    const pre = k.replace(/\*$/, ""); if (!spec.startsWith(pre) || !v[0]) continue;
    base = path.posix.normalize(path.posix.join(baseUrl, v[0].replace(/\*$/, "") + spec.slice(pre.length))); break;
  }
  if (base === null) return null;
  for (const c of [base, base + ".ts", base + ".tsx", base + ".js", base + ".jsx", base + "/index.ts", base + "/index.tsx", base + "/index.js"]) if (fileSet.has(c)) return c;
  // ESM-style TypeScript writes the import as "./x.js" while the file is x.ts
  const m = base.match(/^(.*)\.(js|jsx|mjs|cjs)$/);
  if (m) for (const c of [m[1] + ".ts", m[1] + ".tsx", m[1] + ".mts", m[1] + ".cts"]) if (fileSet.has(c)) return c;
  return null;
}
const links = {};   // file -> { imports: [{from, name, local, ns}], reexports: [{from, name, as, star}] }
for (const f of files) {
  const L = (links[f] = { imports: [], reexports: [] });
  for (const st of sfOf(f).statements) {
    if (T.isImportDeclaration(st) && st.importClause) {
      const from = resolve(f, st.moduleSpecifier.text); if (!from) continue; const nb = st.importClause.namedBindings;
      if (nb && T.isNamedImports(nb)) for (const e of nb.elements) L.imports.push({ from, name: (e.propertyName || e.name).text, local: e.name.text });
      else if (nb && T.isNamespaceImport(nb)) L.imports.push({ from, ns: nb.name.text });
    } else if (T.isExportDeclaration(st) && st.moduleSpecifier) {
      const from = resolve(f, st.moduleSpecifier.text); if (!from) continue;
      if (st.exportClause && T.isNamedExports(st.exportClause)) for (const e of st.exportClause.elements) L.reexports.push({ from, name: (e.propertyName || e.name).text, as: e.name.text });
      else L.reexports.push({ from, star: true });
    }
  }
}
const hasTest = (f) => { const b = f.replace(/\.[jt]sx?$/, ""); return files.some((x) => isTest(x) && x.startsWith(b + ".")); };
const short = (f) => f.replace(/^src\//, "");
/** Every (file, local name) through which an export can be reached, and the lines that use it. */
function usage(def) {
  const known = new Map([[def.file + "\0" + def.name, null]]);   // exported as (file, name) -> via
  for (let grew = true; grew; ) {
    grew = false;
    for (const f of files) for (const r of links[f].reexports) {
      for (const k of [...known.keys()]) {
        const [kf, kn] = k.split("\0"); if (kf !== r.from) continue;
        const as = r.star ? kn : r.name === kn ? r.as : null; if (!as) continue;
        const nk = f + "\0" + as; if (!known.has(nk)) { known.set(nk, kn === as ? "re-exported" : `re-exported as ${as}`); grew = true; }
      }
    }
  }
  const hits = [];
  for (const f of files) {
    if (f === def.file) continue; const locals = new Set(); const nss = new Set();
    for (const i of links[f].imports) {
      if (i.ns) { for (const k of known.keys()) { const [kf, kn] = k.split("\0"); if (kf === i.from) nss.add(i.ns + "." + kn); } }
      else if (known.has(i.from + "\0" + i.name)) locals.add(i.local);
    }
    const reexp = links[f].reexports.some((r) => [...known.keys()].some((k) => k.split("\0")[0] === r.from && (r.star || r.name === k.split("\0")[1])));
    if (!locals.size && !nss.size) { if (reexp) hits.push({ file: f, at: [], as: [], barrel: true }); continue; }
    const res = [...locals].map((n) => new RegExp("(^|[^\\w$.])" + n.replace(/[$]/g, "\\$") + "(?![\\w$])")).concat([...nss].map((n) => new RegExp("(^|[^\\w$])" + n.replace(/[.$]/g, "\\$&") + "(?![\\w$])")));
    const at = []; texts[f].split("\n").forEach((l, i) => { if (res.some((re) => re.test(l)) && !/^\s*(import|export)\b/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)) at.push([i + 1, l.trim().slice(0, 120)]); });
    hits.push({ file: f, at, as: [...locals].filter((n) => n !== def.name).concat([...nss]) });
  }
  return hits;
}
/** Name of the exported top-level declaration that contains a line, if any. */
function enclosing(f, line) { return all.find((e) => e.file === f && e.kind !== "type" && line >= e.line && line <= lineOf(sfOf(f), e.end)); }
const stem = (w) => { w = w.toLowerCase(); return w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : w.replace(/s$/, ""); };
// Everyday words that mean roughly the same thing in code. A word asked for also finds exports named or described with another word of its group.
const SYN = `truncate shorten clip cut crop ellipsis abbreviate excerpt elide
count tally frequency occurrences histogram
group bucket categorize classify cluster
initials monogram acronym
percent percentage share ratio proportion fraction progress
whitespace space squash collapse normalize condense tidy clean sanitize
duration span elapsed timespan
ago since relative elapsed
slug kebab dash hyphen dashed
clamp bound limit constrain restrict cap
sum total add
average mean avg
median middle
unique uniq distinct dedupe deduplicate
sort order rank arrange
join sentence enumerate conjunction list
money currency amount price dollar cash
compact short brief abbreviated
username handle mention nickname alias
strip remove delete drop
find search lookup query filter
validate check verify valid
capitalize uppercase titlecase
late overdue delay behind
person user member people assignee
chunk batch page slice split
round decimal precision digits
ordinal nth rank position
escape quote sanitize
parse read decode
serialize encode stringify
convert transform map
empty blank missing
plural pluralize noun
color colour tone
start begin first bounds
end finish last bounds
week weekly
quarter quarterly
weekday dayname
hour hours time
minute minutes time
between within inside range
difference diff delta distance
pad zero prefix
id identifier key code
label text caption title name
split divide separate partition
merge combine concat union
done finished completed closed complete
show visible display reveal
hide hidden conceal`.split("\n").map((l) => l.trim().split(/\s+/).map(stem));
const SYN_OF = new Map(); SYN.forEach((g, i) => g.forEach((w) => { if (!SYN_OF.has(w)) SYN_OF.set(w, new Set()); SYN_OF.get(w).add(i); }));
const alike = (a, b) => { const x = SYN_OF.get(a), y = SYN_OF.get(b); if (!x || !y || a === b) return false; for (const i of x) if (y.has(i)) return true; return false; };
const STOP = new Set(["the", "and", "for", "with", "from", "that", "this", "into", "new", "add", "get", "set", "use", "make", "show", "page", "when", "each", "all", "its"]);
const parts = (s) => (String(s).match(/[A-Za-z][a-z0-9]*|[A-Z]+(?![a-z])/g) || []).map(stem).filter((x) => x.length > 1);
function related(def, direct) {
  const np = [...new Set(parts(def.name))].filter((p) => p.length > 2); if (np.length < 2) return [];
  const skip = new Set(direct);
  return all.filter((e) => e !== def && e.kind === "fn" && !skip.has(e.name)).filter((e) => {
    const words = new Set(parts(e.name).concat(parts(e.doc)));
    return np.every((p) => words.has(p)) || e.doc.includes(def.name);
  }).slice(0, 5);
}
/** Written examples of what an export produces ("WEB-12", "1h 30m"): quoted in its own description, else in the descriptions of exports about the same thing. */
function examplesOf(def, rel) {
  const pick = (t) => (t.match(/"[^"\n]{3,30}"/g) || []).map((q) => q.slice(1, -1)).filter((x) => !/\s/.test(x) && /[A-Za-z0-9]/.test(x) && /[^A-Za-z0-9]/.test(x));
  const own = pick(def.doc); return [...new Set(own.length ? own : rel.flatMap((e) => pick(e.doc)))].slice(0, 3);
}
const shapeOf = (ex) => ex.replace(/[A-Z]+|[a-z]+|[0-9]+|[^A-Za-z0-9]/g, (m) => /[A-Z]/.test(m) ? "[A-Z]+" : /[a-z]/.test(m) ? "[a-z]+" : /[0-9]/.test(m) ? "[0-9]+" : "\\" + m);
/** Exports that never call `def` yet read or write text of the same form: a pattern in their code matches the example, or their description shows one. */
function sameForm(def, examples, skip) {
  if (!examples.length) return [];
  const edge = (x) => "[^A-Za-z0-9" + [...new Set(x.replace(/[A-Za-z0-9]/g, ""))].map((c) => "\\" + c).join("") + "]";   // a longer text of the same kind ("WEB-2026-12" for "WEB-12") is another form
  const shapes = examples.map((x) => new RegExp("(^|" + edge(x) + ")" + shapeOf(x) + "($|" + edge(x) + ")"));
  const fits = (e) => {
    if (shapes.some((re) => re.test(e.doc))) return true;
    for (const m of e.body.matchAll(/\/((?:[^\/\\\n]|\\.)+)\/[dgimsuy]*/g)) {   // a regular expression written in the code that takes the example whole and rejects a mangled one
      let re; try { re = new RegExp(m[1]); } catch { continue; }
      for (const x of examples) { const hit = re.exec(x); if (hit && hit[0].length === x.length && !re.test(x.replace(/[^A-Za-z0-9]/g, "~")) ) return true; }
    }
    return false;
  };
  return all.filter((e) => e !== def && e.kind === "fn" && !skip.has(e.name) && fits(e)).slice(0, 6);
}
/** Files that are not code (docs, config, data) and spell the name out. */
function namedElsewhere(name) {
  const out = []; const re = new RegExp("(^|[^\\w$])" + name.replace(/[$]/g, "\\$") + "(?![\\w$])");
  (function walk(rel, depth) {
    let list; try { list = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      if (e.name.startsWith(".") || SKIP.has(e.name)) continue; const r = rel ? rel + "/" + e.name : e.name;
      if (e.isDirectory()) { if (depth < 6) walk(r, depth + 1); continue; }
      if (!/\.(md|mdx|json|ya?ml|sh|sql|html|txt|graphql|toml)$/.test(e.name) || /lock/.test(e.name)) continue;
      try { if (fs.statSync(path.join(dir, r)).size > 200000) continue; const i = fs.readFileSync(path.join(dir, r), "utf8").split("\n").findIndex((l) => re.test(l)); if (i >= 0) out.push(`${r}:${i + 1}`); } catch {}
    }
  })("", 0);
  return out.slice(0, 6);
}
function usesText(names) {
  let out = "";
  for (const name of names) {
    let defs = all.filter((e) => e.name === name);
    if (!defs.length) {   // maybe a name given by a re-export or an import rename: follow it back to the real export
      const alias = files.flatMap((f) => links[f].reexports.filter((r) => r.as === name && r.name !== name).map((r) => r.name).concat(links[f].imports.filter((i) => i.local === name && i.name !== name).map((i) => i.name)));
      if (alias.length) { out += `${name} is another name for ${alias[0]}.\n`; defs = all.filter((e) => e.name === alias[0]); }
    }
    if (!defs.length) { out += `${name}: no export with this name. Try: node .toolkit/find.cjs ${name}\n`; continue; }
    for (const d of defs) {
      const hits = usage(d); const code = hits.filter((h) => !isTest(h.file) && !h.barrel); const tests = hits.filter((h) => isTest(h.file));
      const untested = code.filter((h) => !hasTest(h.file));
      out += `${d.name}${d.sig} — ${d.file}:${d.line}${d.doc ? "\n  " + d.doc.slice(0, 160) : ""}\n`;
      const wrappers = new Map();   // exported things that call it and hand the value on
      const note = (f, line) => { const e = enclosing(f, line); if (e && e !== d) wrappers.set(e.file + "\0" + e.name, e); };
      const own = []; texts[d.file].split("\n").forEach((l, i) => { if (new RegExp("(^|[^\\w$.])" + name + "\\(").test(l) && (i + 1 < d.line || i + 1 > lineOf(sfOf(d.file), d.end))) { own.push(i + 1); note(d.file, i + 1); } });
      out += `Used in ${code.length} other file(s); ${untested.length} of them have no test of their own, so the test suite will not notice a change there:\n`;
      for (const h of code) {
        out += `- ${h.file}${h.as.length ? "  (as " + h.as.join(", ") + ")" : ""}${hasTest(h.file) ? "" : "  [no test]"}\n`;
        for (const [n, l] of h.at.slice(0, 3)) { out += `    ${n}: ${l}\n`; note(h.file, n); }
        if (h.at.length > 3) { out += `    … and lines ${h.at.slice(3).map((x) => x[0]).join(", ")}\n`; h.at.slice(3).forEach(([n]) => note(h.file, n)); }
      }
      if (own.length) out += `- ${d.file} itself, lines ${own.join(", ")}\n`;
      const pass = [...wrappers.values()].filter((w) => w.kind === "fn").map((w) => { const u = usage(w).filter((h) => !isTest(h.file) && !h.barrel).map((h) => short(h.file)); return u.length ? `  ${w.name} → ${u.slice(0, 6).join(", ")}${u.length > 6 ? ", …" : ""}` : null; }).filter(Boolean);
      if (pass.length) out += `Its value travels on through these exports (their users see the change too):\n${pass.slice(0, 8).join("\n")}\n`;
      const rel = related(d, [...wrappers.values()].map((w) => w.name));
      if (rel.length) out += `Not calling it, but about the same thing by name or description (check they still agree):\n${rel.map((e) => `  ${e.name} — ${(e.doc || e.gist).slice(0, 90)}  [${short(e.file)}:${e.line}]`).join("\n")}\n`;
      const ex = examplesOf(d, rel); const form = sameForm(d, ex, new Set([...rel.map((e) => e.name), ...[...wrappers.values()].map((w) => w.name)]));
      if (form.length) out += `Not calling it, but reading or writing text of the same form (${ex.map((x) => JSON.stringify(x)).join(", ")}):\n${form.map((e) => `  ${e.name} — ${(e.doc || e.gist).slice(0, 90)}  [${short(e.file)}:${e.line}]`).join("\n")}\n`;
      const other = namedElsewhere(d.name); if (other.length) out += `Also named in files that are not code: ${other.join(", ")}\n`;
      out += tests.length ? `Tests that mention it: ${tests.map((h) => h.file).join(", ")}\n` : "No test mentions it.\n";
      out += "If you change what it returns, accepts or means: open each place above and make it right for the new behaviour.\n";
    }
  }
  return out;
}
function placement() {
  try { const a = fs.readFileSync(path.join(dir, ".toolkit/architecture.md"), "utf8"); const m = a.match(/<!-- short -->\n([\s\S]*?)<!-- \/short -->/); return { short: m ? m[1].trim() : "", full: a.replace(/<!-- \/?short -->\n?/g, "").replace(/^---[\s\S]*?---\n/, "") }; } catch { return { short: "", full: "" }; }
}
const isUiFile = (f) => /\.[jt]sx$/.test(f);
const TYPE_NAMES = new Set(all.filter((e) => e.kind === "type" || e.kind === "class").map((e) => e.name));
/** A general-purpose helper: its signature names no type of this project (strings, numbers, lists in and out). Its name is the hardest to guess from a feature request. */
const isGeneric = (e) => e.kind === "fn" && e.sig && !isUiFile(e.file) && !(e.sig.match(/[A-Za-z_$][\w$]*/g) || []).some((w) => TYPE_NAMES.has(w));
/** Names only: one line per file for logic, one line per folder for UI components; cut at a fixed size however large the project is.
 *  opt.partial: only general-purpose helpers and the files that fit the words asked for; opt.seen: names already printed in this session are not printed again. */
function indexText(shown, rank, opt = {}) {
  const keyName = (e) => short(e.file) + ":" + e.name; const seen = opt.seen || new Set();
  const rest = all.filter((e) => e.kind === "fn" && !shown.has(e) && !isTest(e.file));
  const keyOf = (e) => isUiFile(e.file) ? path.posix.dirname(short(e.file)) + "/" : short(e.file);
  const by = new Map(); for (const e of rest) { const k = keyOf(e); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
  const best = (k) => Math.max(...by.get(k).map((e) => rank.get(e) || 0));
  const label = (e) => e.name + (!e.doc && e.gist && !isUiFile(e.file) && e.gist.length <= 44 ? " ⇒ " + e.gist : "");
  const fresh = (k) => by.get(k).filter((e) => !seen.has(keyName(e)));
  const fitKeys = new Set();   // partial mode: files that fit the words are listed whole, the others only with their general-purpose helpers
  const members = (k) => !opt.partial ? by.get(k) : fitKeys.has(k) ? fresh(k) : fresh(k).filter(isGeneric);
  const line = (k) => `${k}: ${members(k).map(label).join(", ")}\n`;
  const keys = [...by.keys()]; const logic = keys.filter((k) => !k.endsWith("/")); const ui = keys.filter((k) => k.endsWith("/"));
  const keep = new Set(); let size = 0; let cand = [...logic].sort((x, y) => best(y) - best(x)).concat(ui);
  if (opt.partial) {
    const top = Math.max(0, ...rank.values()); const fits = (k) => best(k) > 0 && best(k) >= top * 0.35; let fitSize = 0;
    const fit = cand.filter((k) => fits(k) && fresh(k).length).filter((k) => { fitKeys.add(k); if ((fitSize += line(k).length) <= 1800) return true; fitKeys.delete(k); return false; });
    cand = fit.concat(logic.filter((k) => !fit.includes(k) && fresh(k).some(isGeneric)));
  }
  for (const k of cand) { const n = line(k).length; if (size + n > BUDGET) continue; keep.add(k); size += n; }
  let out = ""; const printed = [];
  const body = [...logic, ...ui].filter((k) => keep.has(k)).map((k) => { for (const e of members(k)) printed.push(keyName(e)); return line(k); }).join("");
  const done = new Set(printed); const dirs = {};
  for (const k of keys) { const n = (opt.partial ? fresh(k) : by.get(k)).filter((e) => !done.has(keyName(e))).length; if (!n || (!opt.partial && keep.has(k))) continue; const d = k.endsWith("/") ? k : path.posix.dirname(k) + "/"; dirs[d] = (dirs[d] || 0) + n; }
  const cut = Object.keys(dirs);
  const tail = Object.entries(dirs).map(([d, n]) => `${d} ${n}`).join(", ");
  if (!opt.partial) {
    if (body) out += "Every other exported function by file, in case it goes by another name (open the file for details):\n" + body;
    if (cut.length) out += "Not listed (ask with other words): " + tail + "\n";
  } else if (body) {
    out += (seen.size ? "More exported names for these words (not printed before in this session):\n" : "Other exported names, in case it goes by another name: general-purpose helpers and the files that fit these words (open the file for details):\n") + body;
    if (!seen.size && cut.length) out += "Left out, nothing there fits these words (other words or `node .toolkit/find.cjs --all` list them): " + tail + "\n";
  }
  return { text: out, printed };
}
// ---------- once per session: the long name index is printed the first time it is needed, later calls get one line ----------
const stateDir = path.join(dir, ".toolkit/state");
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(stateDir, f), "utf8")); } catch { return null; } };
/** The live session, as noted by the SessionStart hook; null when the hook is not installed (then nothing is ever held back). */
function sessionId() { return process.env.TOOLKIT_SESSION || (readJson("session.json") || {}).id || null; }
const nameKeys = () => all.filter((e) => e.kind === "fn" && !isTest(e.file)).map((e) => short(e.file) + ":" + e.name);
/** Names already printed in this session (empty when there is no live session or nothing was printed yet). */
function seenNames() { const sid = sessionId(); const cur = sid && readJson("shown.json"); return new Set(cur && cur.session === sid ? cur.names || [] : []); }
function markShown(names) {
  const sid = sessionId(); if (!sid || !names.length) return;
  const cur = readJson("shown.json"); const rec = cur && cur.session === sid ? cur : { session: sid, names: [] };
  rec.at = rec.at || new Date().toISOString(); rec.names = [...new Set([...(rec.names || []), ...names])];
  try { fs.mkdirSync(stateDir, { recursive: true }); fs.writeFileSync(path.join(stateDir, "shown.json"), JSON.stringify(rec)); } catch {}
}
const REMINDER = "Other exported names were already listed earlier in this session and are not repeated. Not in your context (you are a subagent, or the conversation was compacted)? Run `node .toolkit/find.cjs --all`.\n";
/** The few lines on where new code goes: in full the first time in a session, one line after that. */
function placementOnce() {
  const pl = placement().short; if (!pl) return "";
  const sid = sessionId(); const cur = sid && readJson("shown.json");
  if (cur && cur.session === sid && cur.where) return "Where new code goes: same rules as listed earlier in this session (`node .toolkit/find.cjs --where` prints the full table).\n";
  if (sid) { const rec = cur && cur.session === sid ? cur : { session: sid, names: [] }; rec.where = true; try { fs.mkdirSync(stateDir, { recursive: true }); fs.writeFileSync(path.join(stateDir, "shown.json"), JSON.stringify(rec)); } catch {} }
  return "Where new code goes (full table: node .toolkit/find.cjs --where):\n" + pl + "\n";
}
function findText(args) {
  const words = [...new Set(args.flatMap((a) => a.split(/[\s,]+/)).flatMap(parts).filter((w) => w.length > 2 && !STOP.has(w)))];
  const near = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));
  const pool = all.filter((e) => e.kind !== "type");
  const feats = pool.map((e) => ({ e, n: parts(e.name), dd: parts(e.doc), ff: parts(e.file.replace(/\.[a-z]+$/, "")), bb: new Set(parts(e.body)) }));
  // 6 the name says the word · 4 nearly · 3.5 the name says a synonym · 3 the description says it · 2 nearly · 1.8 the description says a synonym · 1.5 file path · 1 body
  const grade = (f, w) => f.n.some((x) => x === w) ? 6 : f.n.some((x) => near(x, w)) ? 4 : f.n.some((x) => alike(x, w)) ? 3.5 : f.dd.some((x) => x === w) ? 3 : f.dd.some((x) => near(x, w)) ? 2 : f.dd.some((x) => alike(x, w)) ? 1.8 : f.ff.includes(w) ? 1.5 : f.bb.has(w) ? 1 : 0;
  // a word that fits half the project says little; a word that fits three exports says a lot
  const weight = Object.fromEntries(words.map((w) => { const df = feats.filter((f) => grade(f, w) >= 2).length; return [w, 1 + Math.log((feats.length + 1) / (df + 1))]; }));
  const scored = feats.map((f) => {
    let s = 0; let said = 0;
    let named = 0;
    for (const w of words) { const p = grade(f, w); if (p >= 2) said++; if (p >= 3.5) named++; s += p * weight[w]; }
    return [s, f.e, words.length > 0 && named === words.length, Math.max(0, ...words.map((w) => grade(f, w)))];
  }).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
  // Words of the feature ("task", "status") pull in exports named after the feature and push out the small general-purpose helper that does the actual work.
  // So up to 3 of the 6 places go to the best general-purpose helpers whose name or description says one of the words (or a synonym).
  const lane = scored.filter(([, e, , strongest]) => isGeneric(e) && strongest >= 1.8).slice(0, 3);
  const head = scored.filter((t) => !lane.includes(t)).slice(0, 6 - lane.length);
  const top = scored.filter((t) => head.includes(t) || lane.includes(t)); let out = "";
  const usedIn = (e) => usage(e).filter((h) => !isTest(h.file) && !h.barrel).length;
  if (top.length) { out += "Best matches (reuse or extend instead of writing a new one):\n"; for (const [, e] of top) out += `- ${e.name}${e.sig.slice(0, 90)}${e.doc ? " — " + e.doc.slice(0, 120) : e.gist && !isUiFile(e.file) ? " ⇒ " + e.gist : ""}  [${short(e.file)}:${e.line}, used in ${usedIn(e)} file(s)]\n`; }
  else out += "No export matches those words by name, description or body.\n";
  // sure hit = one export whose NAME says every word asked for (the word itself, nearly, or a synonym): only then is the index below left out.
  // A description that happens to contain the words is not enough: "task list" fits many descriptions and names nothing.
  const strong = top.slice(0, 3).some((t) => t[2]);
  if (strong) out += "Not it? `node .toolkit/find.cjs --all` lists every exported name by file.\n";
  else {
    // rank for the index counts only what a name, description or path says (a word somewhere in a body is too weak to call a file fitting)
    const seen = seenNames(); const ix = indexText(new Set(top.map(([, e]) => e)), new Map(scored.filter(([, , , strongest]) => strongest >= 1.5).map(([s, e]) => [e, s])), { partial: true, seen });
    out += ix.text || (seen.size ? REMINDER : ""); markShown(ix.printed);
  }
  out += placementOnce();
  return out;
}
function snapshot() {   // for a forced load at session start: the index, then where code goes
  const pl = placement().short; return indexText(new Set(), new Map()).text + (pl ? "Where new code goes (full table: node .toolkit/find.cjs --where):\n" + pl + "\n" : "");
}
function log(rec, out) { try { fs.mkdirSync(path.join(dir, ".toolkit/state"), { recursive: true }); fs.appendFileSync(path.join(dir, ".toolkit/state/calls.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...rec, chars: out.length, index: /Every other exported function|Other exported names, in case|More exported names for these words/.test(out), reminder: out.includes("are not repeated"), where: out.includes("Where new code goes (full table"), ms: Math.round(performance.now()) }) + "\n"); } catch {} }
module.exports = { all, usage, usesText, findText, snapshot, texts, files, isTest, dir };
if (require.main !== module) return;
const args = process.argv.slice(2); let out = "";
if (args[0] === "--snapshot") out = snapshot();
else if (args[0] === "--all") { const pl = placement().short; out = indexText(new Set(), new Map()).text + (pl ? "Where new code goes (full table: node .toolkit/find.cjs --where):\n" + pl + "\n" : ""); markShown(nameKeys()); log({ mode: "all" }, out); }
else if (args[0] === "--where") { out = placement().full || "No architecture notes in this project (.toolkit/architecture.md is missing).\n"; log({ mode: "where" }, out); }
else if (args[0] === "--uses") { out = usesText(args.slice(1).filter((a) => !a.startsWith("-"))); log({ mode: "uses", args: args.slice(1) }, out); }
else if (args.length) { out = findText(args); log({ mode: "find", args }, out); }
else out = "usage: node .toolkit/find.cjs <words...> | --all | --uses <exportName> | --where\n";
process.stdout.write(out);

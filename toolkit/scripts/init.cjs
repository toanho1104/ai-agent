#!/usr/bin/env node
// node init.cjs [projectDir] : installs the lookup tool into the project and adds the two instruction lines.
// Safe to run again: nothing is duplicated, an existing .toolkit/architecture.md is never touched.
// Prints what it did and a survey of the code (folders, import directions) for drafting .toolkit/architecture.md.
// Flags: --quiet (no survey), --remove (undo what init added; keeps architecture.md and specs).
const fs = require("fs"); const path = require("path");
const argv = process.argv.slice(2); const flags = new Set(argv.filter((a) => a.startsWith("--")));
const dir = path.resolve(argv.find((a) => !a.startsWith("--")) || process.env.CLAUDE_PROJECT_DIR || process.cwd());
const R = path.join(__dirname, "..");
const read = (p) => { try { return fs.readFileSync(p, "utf8"); } catch { return null; } };
const say = (s) => process.stdout.write(s + "\n");
const block = read(path.join(R, "templates/claude-block.md")).trimEnd() + "\n";
const cm = path.join(dir, "CLAUDE.md"); const am = path.join(dir, "AGENTS.md"); const gi = path.join(dir, ".gitignore");
const IGNORES = [".toolkit/state/", ".toolkit/questions.md"];
/** A text without the instruction block (the heading and the bullet lines that follow it). */
function withoutBlock(t) {
  const head = block.split("\n")[0]; const lines = t.split("\n"); const i = lines.findIndex((l) => l.trim() === head.trim());
  if (i < 0) return t;
  let j = i + 1; while (j < lines.length && (/^- /.test(lines[j]) || (lines[j].trim() === "" && /^- /.test(lines[j + 1] || "")))) j++;
  let k = i; while (k > 0 && lines[k - 1].trim() === "") k--;
  const out = [...lines.slice(0, k), ...(k > 0 && j < lines.length ? [""] : []), ...lines.slice(j)].join("\n");
  return out.trim() ? out.replace(/\n*$/, "\n") : "";
}
const importsAgents = (t) => /^\s*@(\.\/)?AGENTS\.md\s*$/m.test(t || "");

if (flags.has("--remove")) {
  for (const p of [cm, am]) { const t = read(p); if (t != null && t.includes(".toolkit/find.cjs")) { const n = withoutBlock(t); if (n) fs.writeFileSync(p, n); else fs.rmSync(p); say(`- ${path.basename(p)}: instruction lines removed${n ? "" : " (file was empty, deleted)"}`); } }
  for (const f of ["find.cjs", "questions.md"]) fs.rmSync(path.join(dir, ".toolkit", f), { force: true });
  fs.rmSync(path.join(dir, ".toolkit/state"), { recursive: true, force: true });
  const g = read(gi); if (g != null) fs.writeFileSync(gi, g.split("\n").filter((l) => !IGNORES.includes(l.trim())).join("\n"));
  say("- .toolkit/find.cjs, .toolkit/state/ removed. Kept: .toolkit/architecture.md and .claude/skills/spec-* (delete them yourself if unwanted).");
  process.exit(0);
}
if (!fs.existsSync(path.join(dir, "package.json"))) { say(`No package.json in ${dir}: the toolkit supports JS/TS projects only (run this in the project root). Nothing was changed.`); process.exit(1); }

// ---------- 1. the lookup tool ----------
fs.mkdirSync(path.join(dir, ".toolkit"), { recursive: true });
const had = read(path.join(dir, ".toolkit/find.cjs")); const src = read(path.join(__dirname, "find.cjs"));
if (had !== src) fs.writeFileSync(path.join(dir, ".toolkit/find.cjs"), src);
say("## Done by the script");
say(`- .toolkit/find.cjs: ${had == null ? "installed" : had === src ? "already up to date" : "updated"}`);

// ---------- 2. the two instruction lines ----------
// CLAUDE.md when the project has one. With only AGENTS.md the lines go there: Claude Code reads AGENTS.md as long as there is no CLAUDE.md.
// Once a CLAUDE.md exists, AGENTS.md is read only through an `@AGENTS.md` line in it; then the lines move to CLAUDE.md.
const C = read(cm); const A = read(am);
const target = C != null || A == null ? cm : am; const other = target === cm ? am : cm;
const cur = read(target) || "";
if (cur.includes(".toolkit/find.cjs")) say(`- ${path.basename(target)}: instruction lines already there`);
else { fs.writeFileSync(target, (cur.trim() ? cur.trimEnd() + "\n\n" : "") + block); say(`- ${path.basename(target)}: instruction lines ${cur ? "appended" : "written (file created)"}`); }
const o = read(other);
if (o != null && o.includes(".toolkit/find.cjs") && !(other === am && importsAgents(read(cm)))) {   // an older copy in a file that is no longer read
  const n = withoutBlock(o); if (n) fs.writeFileSync(other, n); else fs.rmSync(other);
  say(`- ${path.basename(other)}: older copy of the lines removed (they are in ${path.basename(target)} now)`);
} else if (o != null && o.includes(".toolkit/find.cjs") && other === am) {   // CLAUDE.md imports AGENTS.md: one copy is enough
  fs.writeFileSync(target, withoutBlock(read(target)) || "@AGENTS.md\n"); say("- CLAUDE.md imports AGENTS.md, which already has the lines: kept one copy");
}
const notes = [];
if (C != null && A != null && !importsAgents(read(cm))) notes.push("AGENTS.md exists, but Claude Code does not read it while CLAUDE.md exists and has no `@AGENTS.md` line. Tell the user; do not change this yourself.");

// ---------- 3. .gitignore ----------
const g = read(gi) || ""; const miss = IGNORES.filter((l) => !g.split("\n").some((x) => x.trim() === l));
if (miss.length) fs.writeFileSync(gi, g + (g && !g.endsWith("\n") ? "\n" : "") + miss.join("\n") + "\n");
say(`- .gitignore: ${miss.length ? "added " + miss.join(", ") : "already ignores the toolkit's working files"}`);

// ---------- 4. architecture notes ----------
const hasArch = fs.existsSync(path.join(dir, ".toolkit/architecture.md"));
say(`- .toolkit/architecture.md: ${hasArch ? "EXISTS (kept as it is; do not overwrite it)" : "MISSING (to be drafted)"}`);
const hasTs = fs.existsSync(path.join(dir, "node_modules/typescript"));
if (!hasTs) notes.push("`typescript` is not installed in this project's node_modules: `node .toolkit/find.cjs` only prints a notice until it is (run the package install; for a plain-JS project add typescript as a dev dependency).");
if (notes.length) { say("\n## Notes"); for (const n of notes) say("- " + n); }
if (flags.has("--quiet")) process.exit(0);

// ---------- 5. survey of the code, for the draft ----------
const SKIP = new Set(["node_modules", ".next", ".git", "dist", "build", "out", "coverage", "public", ".toolkit", ".claude", ".vercel", "vendor", ".turbo", ".cache"]);
const isCode = (n) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(n) && !/\.d\.ts$/.test(n);
const isTest = (f) => /\.(test|spec)\.[jt]sx?$/.test(f) || /(^|\/)(test|tests|__tests__|e2e)\//.test(f);
const files = [];
(function walk(rel, depth) {
  let ents = []; try { ents = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
  for (const e of ents) {
    if (e.name.startsWith(".") && e.isDirectory()) continue;
    const r = rel ? rel + "/" + e.name : e.name;
    if (e.isDirectory()) { if (!SKIP.has(e.name) && depth < 12) walk(r, depth + 1); }
    else if (isCode(e.name) && files.length < 5000) files.push(r);
  }
})("", 0);
let pkg = {}; try { pkg = JSON.parse(read(path.join(dir, "package.json"))); } catch {}
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.peerDependencies || {}) };
const KNOWN = ["next", "react", "react-native", "expo", "vue", "svelte", "express", "fastify", "koa", "hono", "elysia", "@nestjs/core", "drizzle-orm", "prisma", "@prisma/client", "mongoose", "typeorm", "zod", "vitest", "jest", "mocha", "@playwright/test", "tailwindcss", "typescript"];
say("\n## Survey (facts read from the code; the draft has to follow these, not a template)");
say(`- package: ${pkg.name || "(unnamed)"}${pkg.workspaces ? " (has workspaces: " + JSON.stringify(pkg.workspaces) + ")" : ""}; uses: ${KNOWN.filter((k) => deps[k]).join(", ") || "(none of the usual frameworks)"}`);
say(`- scripts: ${Object.keys(pkg.scripts || {}).join(", ") || "(none)"}`);
let paths = {}; let baseUrl = ".";
try { const t = read(path.join(dir, "tsconfig.json")).replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"); const c = JSON.parse(t).compilerOptions || {}; paths = c.paths || {}; baseUrl = c.baseUrl || "."; } catch {}
if (Object.keys(paths).length) say(`- import aliases: ${Object.entries(paths).map(([k, v]) => `${k} → ${v[0]}`).join(", ")}`);
// a "unit" is a folder that plays one role: two levels below the source root, one level elsewhere
const roots = ["src", "app", "lib", "server", "packages", "apps"].filter((r) => files.some((f) => f.startsWith(r + "/")));
const direct = {}; for (const f of files) { const p = f.split("/"); if (p.length === 2) direct[p[0]] = (direct[p[0]] || 0) + 1; }
const unitOf = (f) => { const p = f.split("/"); if (p.length === 1) return "(root)"; if (p.length === 2 && direct[p[0]] <= 8 && files.some((x) => x.startsWith(p[0] + "/") && x.split("/").length > 2)) return f; /* a few files beside the folders (index.ts, types.ts, app.ts): each is its own unit */ const deep = p[0] === "src" || p[0] === "packages" || p[0] === "apps"; const n = Math.min(p.length - 1, deep ? (p[1] === "components" || p[0] !== "src" ? 3 : 2) : 1); return p.slice(0, n).join("/") + "/"; };
const units = {};
for (const f of files) { const u = (units[unitOf(f)] ||= { n: 0, tests: 0, sub: new Set(), names: [], kinds: {} }); u.n++; if (isTest(f)) u.tests++; else if (u.names.length < 4) u.names.push(path.basename(f)); const rest = f.slice(unitOf(f) === "(root)" || unitOf(f) === f ? 0 : unitOf(f).length).split("/"); if (unitOf(f) === f) rest.length = 1; if (rest.length > 1) u.sub.add(rest[0]); const ext = path.extname(f); u.kinds[ext] = (u.kinds[ext] || 0) + 1; }
say(`- ${files.length} code files, ${files.filter(isTest).length} of them tests. Folders (files / tests / file types / subfolders / examples):`);
for (const [u, v] of Object.entries(units).sort()) say(`  ${u}  ${v.n} / ${v.tests} / ${Object.entries(v.kinds).map(([k, n]) => k + "×" + n).join(" ")}${v.sub.size ? " / sub: " + [...v.sub].slice(0, 12).join(", ") + (v.sub.size > 12 ? ", …" : "") : " / flat"} / e.g. ${v.names.join(", ") || "(tests only)"}`);
// folders where nearly every file is of one kind: the few others are probably leftovers
const ROUTE = /^(page|layout|route|loading|error|not-found|template|default|global-error)\.[jt]sx?$/;
const kindOf = (f) => { const b = path.basename(f); if (ROUTE.test(b)) return "route files (page/layout/route…)"; const m = b.match(/([A-Z][a-z]+)\.[jt]sx?$/); if (m && /^[a-z]/.test(b)) return "*" + m[1] + path.extname(b); const d = b.match(/\.([a-z]+)\.[jt]sx?$/); return d ? "*." + d[1] + path.extname(b) : null; };
const odd = [];
for (const [u, v] of Object.entries(units)) {
  const fl = files.filter((f) => unitOf(f) === u && !isTest(f)); if (fl.length < 4) continue; const by = {};
  for (const f of fl) { const k = kindOf(f); if (k) (by[k] ||= []).push(f); }
  const top = Object.entries(by).sort((x, y) => y[1].length - x[1].length)[0];
  if (top && top[1].length >= 0.7 * fl.length && top[1].length < fl.length && fl.length - top[1].length <= 4) odd.push(`  ${u}  ${top[1].length} of ${fl.length} are ${top[0]}; the others: ${fl.filter((f) => !top[1].includes(f)).join(", ")}`);
}
if (odd.length) { say("- folders of one kind of file, with the few files that are not (leftovers, unless the code shows they are a habit):"); for (const l of odd) say(l); }
const colocated = files.filter((f) => /\.(test|spec)\.[jt]sx?$/.test(f) && !/(^|\/)(test|tests|__tests__|e2e)\//.test(f)).length; const apart = files.filter(isTest).length - colocated;
say(`- tests: ${colocated} next to the file they test, ${apart} in separate test folders`);
// import edges between units
const set = new Set(files);
function resolve(from, spec) {
  let base = null;
  if (spec.startsWith(".")) base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  else for (const [k, v] of Object.entries(paths)) { const pre = k.replace(/\*$/, ""); if (!spec.startsWith(pre) || !v[0]) continue; base = path.posix.normalize(path.posix.join(baseUrl, v[0].replace(/\*$/, "") + spec.slice(pre.length))); break; }
  if (base === null) return null;
  base = base.replace(/\.(js|mjs|cjs)$/, (m) => (set.has(base) ? m : ""));
  for (const c of [base, base + ".ts", base + ".tsx", base + ".js", base + ".jsx", base + ".mjs", base + ".cjs", base + "/index.ts", base + "/index.tsx", base + "/index.js"]) if (set.has(c)) return c;
  return null;
}
const edges = {}; const ext = {};
for (const f of files) {
  if (isTest(f)) continue; const t = read(path.join(dir, f)) || ""; const from = unitOf(f);
  for (const m of t.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const spec = m[1] || m[2] || m[3]; const to = resolve(f, spec);
    if (!to) { if (!spec.startsWith(".")) { const lib = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]; ((ext[from] ||= {})[lib] ||= new Set()).add(path.basename(f)); } continue; }
    const tu = unitOf(to); if (tu !== from) { const k = from + " → " + tu; const e = (edges[k] ||= { n: 0, eg: f + " imports " + to, from: new Set() }); e.n++; e.from.add(f); }
  }
}
say("- imports between folders (count; a pair listed in both directions has no clear direction):");
const keys = Object.keys(edges).sort();
for (const k of keys.slice(0, 60)) { const [a, b] = k.split(" → "); const back = edges[b + " → " + a]; say(`  ${k}  ${edges[k].n}${!back && edges[k].from.size === 1 && edges[k].eg.split(" ")[0] !== a ? ` (only from ${edges[k].eg.split(" ")[0]})` : ""}${back ? `   (BOTH WAYS: reverse ${back.n}; e.g. ${back.n <= edges[k].n ? back.eg : edges[k].eg})` : ""}`); }
if (!keys.length) say("  (none found)");
const never = Object.keys(units).filter((u) => !keys.some((k) => k.endsWith(" → " + u)) && units[u].n > units[u].tests);
if (never.length) say(`- imported by no other folder: ${never.join(", ")}`);
const total = (u) => units[u].n - units[u].tests;
const fw = Object.entries(ext).map(([u, l]) => [u, Object.keys(l).filter((x) => /^(react|react-dom|react-native|next|express|fastify|koa|hono|elysia|@nestjs\/\w+|drizzle-orm|@prisma\/client|mongoose|typeorm|pg|mysql2|better-sqlite3|node:fs|fs|node:http|http)$/.test(x)).map((x) => { const fl = [...l[x]]; return fl.length <= 3 && fl.length < total(u) ? `${x} (only ${fl.join(", ")})` : `${x} (${fl.length} of ${total(u)} files)`; })]).filter(([, l]) => l.length);
if (fw.length) { say("- framework / IO libraries imported, per folder (shows which folders are free of them):"); for (const [u, l] of fw.sort()) say(`  ${u}  ${l.join(", ")}`); const free = Object.keys(units).filter((u) => !fw.some(([x]) => x === u) && units[u].n > units[u].tests); if (free.length) say(`  none of these: ${free.join(", ")}`); }
const big = files.filter((f) => !isTest(f)).map((f) => [f, (read(path.join(dir, f)) || "").split("\n").length]).filter(([, n]) => n > 300).sort((a, b) => b[1] - a[1]).slice(0, 5);
if (big.length) say(`- files over 300 lines: ${big.map(([f, n]) => `${f} (${n})`).join(", ")}`);
say("\n## Format of .toolkit/architecture.md (the lookup prints the short part with every search and the whole file for `--where`)");
say(read(path.join(R, "templates/architecture.md")).trimEnd());

// M3 checks, shared by the Stop hook and the command line.
// An issue is reported only when it is NEW since the base commit (the state the request started from), so problems that were already
// in the project never block, not even inside a file the request touched.
//   node m3-check.cjs <projectDir> [--base <sha>] [--json] [--baseline]
//     --baseline : list what the untouched project (base commit) already has, by kind
const fs = require("fs"); const path = require("path"); const os = require("os"); const crypto = require("crypto");
const { execFile, execFileSync } = require("child_process");
const ARCH = require("./arch.cjs");
const BIN = path.join(__dirname, "../node_modules/.bin");
const CODE = /\.(ts|tsx|js|jsx|mjs|cjs)$/; const TEST = /\.(test|spec)\.[jt]sx?$|(^|\/)(__tests__|tests?|e2e)\//;
const git = (dir, args) => execFileSync("git", ["-c", "core.quotepath=off", ...args], { cwd: dir, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] });
const sh = (cmd, args, cwd) => new Promise((res) => { const t = Date.now(); execFile(cmd, args, { cwd, encoding: "utf8", timeout: 90000, maxBuffer: 64 << 20 }, (err, stdout, stderr) => res({ stdout, stderr, err, ms: Date.now() - t })); });
const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);

/** Code files that differ from the base commit (modified, added, deleted, untracked), with a content hash ("" when deleted). */
function dirty(dir, base = "HEAD") {
  const out = {};
  const add = (f) => { if (!CODE.test(f) || f.startsWith(".toolkit/") || f.startsWith(".claude/")) return; let h = ""; try { h = hash(fs.readFileSync(path.join(dir, f))); } catch {} out[f] = h; };
  for (const l of git(dir, ["status", "--porcelain", "--untracked-files=all"]).split("\n")) { if (!l) continue; const f = l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""); add(f); }
  try { if (git(dir, ["rev-parse", "HEAD"]).trim() !== git(dir, ["rev-parse", base]).trim()) for (const f of git(dir, ["diff", "--name-only", base, "HEAD"]).split("\n")) if (f) add(f); } catch {}
  return out;
}

async function depcruise(dir, A, roots) {
  const { config, meta } = ARCH.depRules(A);
  const cfg = path.join(os.tmpdir(), "m3-dc-" + hash(dir + JSON.stringify(config)) + ".cjs"); fs.writeFileSync(cfg, "module.exports = " + JSON.stringify(config) + ";");
  const r = await sh(path.join(BIN, "depcruise"), [...roots, "--config", cfg, "--output-type", "json"], dir);
  const issues = [];
  try {
    for (const v of JSON.parse(r.stdout).summary.violations || []) {
      if (v.rule.name === "no-circular") { const c = (v.cycle || []).map((x) => x.name || x); issues.push({ kind: "cycle", key: "cycle|" + [v.from, ...c].sort().join(">"), file: v.from, other: c, from: v.from, to: v.to }); }
      else issues.push({ kind: "import", key: `import|${v.rule.name}|${v.from}|${v.to}`, file: v.from, to: v.to, why: meta[v.rule.name]?.why || v.rule.name });
    }
  } catch (e) { return { issues, ms: r.ms, error: String(r.stderr || e).slice(0, 300) }; }
  return { issues, ms: r.ms };
}
async function knip(dir) {
  const r = await sh(path.join(BIN, "knip"), ["--include", "files,exports,types", "--reporter", "json", "--no-progress", "--no-exit-code"], dir);
  const issues = [];
  try {
    for (const i of JSON.parse(r.stdout).issues || []) {
      if (TEST.test(i.file) || i.file.startsWith(".toolkit/")) continue;
      if ((i.files || []).length) issues.push({ kind: "unused-file", key: "unused-file|" + i.file, file: i.file });
      for (const x of i.exports || []) issues.push({ kind: "unused-export", key: `unused-export|${i.file}|${x.name}`, file: i.file, line: x.line, name: x.name });
      for (const x of i.types || []) issues.push({ kind: "unused-export", key: `unused-export|${i.file}|${x.name}`, file: i.file, line: x.line, name: x.name, isType: true });
    }
  } catch (e) { return { issues, ms: r.ms, error: String(r.stderr || e).slice(0, 300) }; }
  return { issues, ms: r.ms };
}
async function jscpd(dir, A, roots) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "m3-cpd-"));
  const r = await sh(path.join(BIN, "jscpd"), [...roots, "--min-tokens", String(A.limits?.copyTokens || 50), "--reporters", "json", "--output", out, "--silent", "--ignore", "**/*.test.ts,**/*.test.tsx,**/*.spec.ts,**/*.spec.tsx,**/node_modules/**"], dir);
  const issues = [];
  try {
    for (const d of JSON.parse(fs.readFileSync(path.join(out, "jscpd-report.json"), "utf8")).duplicates || []) {
      const a = d.firstFile, b = d.secondFile; const rel = (n) => path.isAbsolute(n) ? path.relative(dir, n) : n;
      const frag = hash((d.fragment || "").replace(/\s+/g, " ").trim() || `${d.lines}`);
      issues.push({ kind: "copy", key: `copy|${[rel(a.name), rel(b.name)].sort().join("|")}|${frag}`, file: rel(a.name), line: a.start, end: a.end, other: rel(b.name), oline: b.start, oend: b.end, lines: d.lines });
    }
  } catch (e) { fs.rmSync(out, { recursive: true, force: true }); return { issues, ms: r.ms, error: String(r.stderr || e).slice(0, 300) }; }
  fs.rmSync(out, { recursive: true, force: true });
  return { issues, ms: r.ms };
}
/** File length and misplaced files: plain reads, no tool. `read(f)` returns the text or null. */
function local(A, files, read) {
  const issues = []; const limit = A.limits?.fileLines || 300;
  for (const f of files) {
    const t = read(f); if (t == null || TEST.test(f)) continue;
    const n = t.split("\n").length - (t.endsWith("\n") ? 1 : 0);
    if (n > limit) issues.push({ kind: "size", key: "size|" + f, file: f, n, limit });
    for (const l of A.layers) if (l.onlyFiles && f.startsWith(l.path + "/") && !new RegExp(l.onlyFiles).test(f) && !(l.legacy || []).includes(f)) issues.push({ kind: "place", key: "place|" + f, file: f, layer: l.path });
  }
  return issues;
}
/** Exported functions in the shared folders that have no leading JSDoc. */
function jsdoc(dir, A, files, read) {
  const issues = []; let T = null; try { T = require(path.join(dir, "node_modules/typescript")); } catch {}
  for (const f of files) {
    if (TEST.test(f) || !(A.shared || []).some((s) => f.startsWith(s + "/")) || /(^|\/)index\.[jt]sx?$/.test(f)) continue;
    const text = read(f); if (text == null) continue;
    if (T && T.createSourceFile) {
      const sf = T.createSourceFile(f, text, T.ScriptTarget.Latest, true, /x$/.test(f) ? T.ScriptKind.TSX : T.ScriptKind.TS);
      const has = (node) => (T.getLeadingCommentRanges(text, node.getFullStart()) || []).some((r) => text.slice(r.pos, r.pos + 3) === "/**");
      const exported = (n) => (T.getCombinedModifierFlags ? T.getCombinedModifierFlags(n) & T.ModifierFlags.Export : (n.modifiers || []).some((m) => m.kind === T.SyntaxKind.ExportKeyword));
      for (const st of sf.statements) {
        if (T.isFunctionDeclaration(st) && st.name && exported(st)) { if (!has(st)) issues.push({ kind: "jsdoc", key: `jsdoc|${f}|${st.name.text}`, file: f, line: sf.getLineAndCharacterOfPosition(st.getStart()).line + 1, name: st.name.text }); }
        else if (T.isVariableStatement(st) && (st.modifiers || []).some((m) => m.kind === T.SyntaxKind.ExportKeyword)) for (const d of st.declarationList.declarations)
          if (d.initializer && (T.isArrowFunction(d.initializer) || T.isFunctionExpression(d.initializer)) && T.isIdentifier(d.name) && !has(st)) issues.push({ kind: "jsdoc", key: `jsdoc|${f}|${d.name.text}`, file: f, line: sf.getLineAndCharacterOfPosition(st.getStart()).line + 1, name: d.name.text });
      }
    } else {
      const lines = text.split("\n");
      lines.forEach((l, i) => { const m = l.match(/^export\s+(?:async\s+)?function\s+(\w+)|^export\s+const\s+(\w+)\s*=\s*(?:async\s*)?(?:\(|function)/); if (!m) return; let j = i - 1; while (j >= 0 && !lines[j].trim()) j--; if (j < 0 || !/\*\/\s*$/.test(lines[j])) issues.push({ kind: "jsdoc", key: `jsdoc|${f}|${m[1] || m[2]}`, file: f, line: i + 1, name: m[1] || m[2] }); });
    }
  }
  return issues;
}
function roots(dir, A) { return [...new Set(A.layers.map((l) => l.path.split("/")[0]))].filter((r) => fs.existsSync(path.join(dir, r))); }
async function tools(dir, A) {
  const rs = roots(dir, A); const [dc, kn, cp] = await Promise.all([depcruise(dir, A, rs), knip(dir), jscpd(dir, A, rs)]);
  return { issues: [...dc.issues, ...kn.issues, ...cp.issues], ms: { depcruise: dc.ms, knip: kn.ms, jscpd: cp.ms }, errors: [dc.error && "depcruise: " + dc.error, kn.error && "knip: " + kn.error, cp.error && "jscpd: " + cp.error].filter(Boolean) };
}
/** Tool results for the base commit, cached per commit + rules in .toolkit/state. */
async function baseline(dir, A, base) {
  const sha = git(dir, ["rev-parse", base]).trim(); const cache = path.join(dir, ".toolkit/state", `m3-base-${sha.slice(0, 12)}-${hash(JSON.stringify(A))}.json`);
  try { return { ...JSON.parse(fs.readFileSync(cache, "utf8")), cached: true }; } catch {}
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "m3-base-")); const t = Date.now();
  try {
    execFileSync("sh", ["-c", 'git archive "$1" | tar -x -C "$2"', "sh", sha, tmp], { cwd: dir, stdio: ["ignore", "ignore", "ignore"] });
    if (fs.existsSync(path.join(dir, "node_modules"))) fs.symlinkSync(fs.realpathSync(path.join(dir, "node_modules")), path.join(tmp, "node_modules"));
    const r = await tools(tmp, A); r.keys = r.issues.map((i) => i.key); r.counts = count(r.issues); delete r.issues; r.sha = sha; r.totalMs = Date.now() - t;
    if (!r.errors.length) { fs.mkdirSync(path.dirname(cache), { recursive: true }); fs.writeFileSync(cache, JSON.stringify(r)); }
    return r;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const count = (issues) => issues.reduce((c, i) => ((c[i.kind] = (c[i.kind] || 0) + 1), c), {});

/** Run every check. `changed`: files this request changed (default: everything that differs from base). `cleanStart`: the tree had no uncommitted code change when the request began. */
async function check(dir, { base = "HEAD", changed = null, cleanStart = true } = {}) {
  const t0 = Date.now(); const A = ARCH.load(dir);
  const diff = Object.keys(dirty(dir, base)); const ch = new Set(changed || diff);
  const baseRead = (f) => { try { return git(dir, ["show", `${base}:${f}`]); } catch { return null; } };
  const nowRead = (f) => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return null; } };
  const [cur, bas] = await Promise.all([tools(dir, A), baseline(dir, A, base)]);
  const t1 = Date.now(); const files = [...ch];
  const curLocal = [...local(A, files, nowRead), ...jsdoc(dir, A, files, nowRead)];
  const basKeys = new Set([...bas.keys, ...local(A, files, baseRead).map((i) => i.key), ...jsdoc(dir, A, files, baseRead).map((i) => i.key)]);
  const all = [...cur.issues, ...curLocal];
  const touches = (i) => ch.has(i.file) || (i.other && (Array.isArray(i.other) ? i.other.some((o) => ch.has(o)) : ch.has(i.other))) || (i.to && ch.has(i.to));
  // new since base; and tied to this request: it involves a file the request changed, or nothing else was uncommitted when the request began
  const fresh = all.filter((i) => !basKeys.has(i.key) && (touches(i) || cleanStart));
  const order = { import: 0, cycle: 1, place: 2, "unused-file": 3, "unused-export": 4, copy: 5, size: 6, jsdoc: 7 };
  fresh.sort((a, b) => order[a.kind] - order[b.kind] || a.file.localeCompare(b.file) || (a.line || 0) - (b.line || 0));
  return { issues: fresh, counts: count(fresh), preexistingInChanged: count(all.filter((i) => basKeys.has(i.key) && touches(i))), currentAll: count(all), baselineAll: bas.counts, changed: files,
    ms: { total: Date.now() - t0, tools: cur.ms, baseline: bas.cached ? 0 : bas.totalMs, baselineCached: !!bas.cached, local: Date.now() - t1 }, errors: [...cur.errors, ...(bas.errors || [])], mdInSync: ARCH.inSync(dir) };
}

/** One line per issue: where, what, how to fix. Wording is project-neutral. */
function line(i) {
  const at = i.file + (i.line ? ":" + i.line : "");
  switch (i.kind) {
    case "import": return `- ${at} imports ${i.to}: ${i.why} (.toolkit/architecture.md). Move the shared part to a layer both may import, or move this code to where the import is allowed.`;
    case "cycle": return `- ${at} is in an import cycle: ${[i.from, ...i.other].join(" -> ")}. Break it: move the shared part into a module that imports neither.`;
    case "place": return `- ${at} is not a route file but sits in ${i.layer}/ (.toolkit/architecture.md). Move it to the folder for its kind and fix the imports.`;
    case "unused-file": return `- ${at} is imported by no file. Import it where it is needed, or delete it (and its test).`;
    case "unused-export": return `- ${at} exported \`${i.name}\` is used by no other file. Delete it if nothing needs it any more (and its test), or drop \`export\` if only this file uses it.`;
    case "copy": return `- ${i.file}:${i.line}-${i.end} repeats ${i.other}:${i.oline}-${i.oend} (${i.lines} lines). Keep one copy in a shared function or component and use it from both places.`;
    case "size": return `- ${at} has ${i.n} lines (limit ${i.limit}). Move one responsibility out into its own file.`;
    case "jsdoc": return `- ${at} exported \`${i.name}\` has no description. Add a one-line \`/** ... */\` above it saying what it does.`;
  }
  return `- ${at} ${i.kind}`;
}
function message(issues, n, max) {
  const cap = 20; const last = n >= max;
  const head = `Toolkit check ${n} of ${max}: ${issues.length} problem${issues.length === 1 ? "" : "s"} introduced by the changes in this request. Fix each one, then re-run the typecheck and tests before you finish.`;
  const tail = last
    ? "This was the last automatic check. If you leave any of these unfixed, begin your final message with a line `Unresolved checks:` followed by those items and why."
    : "Do not change behaviour the request did not ask for. If a finding is not a real problem, leave it and say why in your final message.";
  return [head, ...issues.slice(0, cap).map(line), ...(issues.length > cap ? [`- ... and ${issues.length - cap} more of the same kinds.`] : []), tail].join("\n");
}
module.exports = { check, message, line, dirty, baseline, tools, count, git, hash, CODE, TEST };

if (require.main === module) (async () => {
  const a = process.argv.slice(2); const dir = path.resolve(a.find((x) => !x.startsWith("-")) || process.cwd()); const bi = a.indexOf("--base"); const base = bi >= 0 ? a[bi + 1] : "HEAD";
  if (a.includes("--baseline")) { const A = ARCH.load(dir); const t = Date.now(); const r = await tools(dir, A); const files = git(dir, ["ls-files"]).split("\n").filter((f) => CODE.test(f) && !f.startsWith(".toolkit/")); const read = (f) => { try { return fs.readFileSync(path.join(dir, f), "utf8"); } catch { return null; } }; const all = [...r.issues, ...local(A, files, read), ...jsdoc(dir, A, files, read)]; const o = { counts: count(all), ms: r.ms, totalMs: Date.now() - t, errors: r.errors, issues: all }; console.log(a.includes("--json") ? JSON.stringify(o) : JSON.stringify({ ...o, issues: undefined }, null, 1)); return; }
  const r = await check(dir, { base });
  if (a.includes("--json")) console.log(JSON.stringify(r)); else { console.log(r.issues.length ? message(r.issues, 1, 2) : "no new problems"); console.error(JSON.stringify({ counts: r.counts, ms: r.ms, errors: r.errors, preexistingInChanged: r.preexistingInChanged })); }
})();

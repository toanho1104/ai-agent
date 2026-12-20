// Stop hook: quality gates. Each gate blocks at most once per session (= one change request), so it cannot loop.
const L = require("./lib.cjs");
const { execFileSync, spawnSync } = require("child_process");
const input = L.readInput(); const dir = L.projectDir(input); const cfg = L.config(dir);
const st = L.loadState(dir, input.session_id); st.gates = st.gates || {};
const BIN = L.path.join(__dirname, "../node_modules/.bin");

function changedSrc() {
  try {
    const out = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", "src"], { cwd: dir, encoding: "utf8" });
    return out.split("\n").filter(Boolean).map((l) => l.slice(3).trim().replace(/^.* -> /, "")).filter((f) => /\.(ts|tsx)$/.test(f));
  } catch { return []; }
}
function block(gate, msg) {
  st.gates[gate] = true; L.saveState(dir, input.session_id, st);
  L.log(dir, { hook: "Stop", block: gate, chars: msg.length, msg: msg.slice(0, 3000) });
  process.stderr.write(msg); process.exit(2);
}
const changed = changedSrc();
if (!changed.length) process.exit(0);
const changedSet = new Set(changed);

// ---- M2a: new helpers that duplicate existing ones, and shared exports without JSDoc ----
if (L.on(cfg, "M2a") && !st.gates.M2a) {
  let base = []; try { base = JSON.parse(L.fs.readFileSync(L.path.join(dir, ".toolkit/state/baseline.json"), "utf8")); } catch {}
  const now = L.buildCatalog(dir); L.writeCatalog(dir, now);
  const key = (f, e) => f.file + "#" + e.name;
  const baseKeys = new Set(base.flatMap((f) => f.exports.map((e) => key(f, e))));
  const all = now.flatMap((f) => f.exports.map((e) => ({ ...e, file: f.file, isNew: !baseKeys.has(key(f, e)) })));
  const norm = (n) => n.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/^(get|format|to|make|build|compute|calc|create)/, "");
  const issues = [];
  for (const e of all.filter((e) => e.isNew && e.kind !== "type" && e.kind !== "component")) {
    const twins = all.filter((o) => o !== e && o.kind !== "type" && ((e.fp && o.fp === e.fp) || (norm(o.name).length >= 5 && norm(o.name) === norm(e.name) && o.file !== e.file)));
    for (const o of twins.slice(0, 2)) issues.push(`- new \`${e.name}\` (${e.file}:${e.line}) ${o.fp === e.fp && e.fp ? "has the same logic as" : "looks like"} \`${o.name}\` (${o.file}:${o.line})`);
  }
  const noDoc = all.filter((e) => e.isNew && !e.doc && ["fn", "hook"].includes(e.kind) && /^src\/(lib|hooks|utils|store|domain|data)\//.test(e.file));
  for (const e of noDoc.slice(0, 15)) issues.push(`- \`${e.name}\` (${e.file}:${e.line}) is a shared export without a one-line JSDoc`);
  if (issues.length) block("M2a", "Toolkit M2a (reuse): before finishing, resolve these. Merge duplicates into one shared function (keep the better one, update callers, delete the other); add a one-line /** JSDoc */ to shared exports so the catalog can describe them.\n" + issues.slice(0, 25).join("\n"));
}

// ---- M3: architecture and hygiene gates, limited to files changed in this request ----
if (L.on(cfg, "M3") && !st.gates.M3) {
  const issues = [];
  const run = (cmd, args) => spawnSync(cmd, args, { cwd: dir, encoding: "utf8", timeout: 120000, maxBuffer: 64 << 20 });
  // dependency rules
  const dc = run(L.path.join(BIN, "depcruise"), ["src", "--config", L.path.join(__dirname, "../templates/depcruise.cjs"), "--output-type", "json", "--ts-config", "tsconfig.json"]);
  try {
    const j = JSON.parse(dc.stdout);
    for (const v of j.summary.violations || []) if (changedSet.has(v.from) || changedSet.has(v.to)) issues.push(`- [${v.rule.name}] ${v.from} -> ${v.to}${v.cycle ? " (cycle: " + v.cycle.map((c) => c.name || c).join(" -> ") + ")" : ""}`);
  } catch (e) { L.log(dir, { hook: "Stop", m3: "depcruise-failed", err: String(dc.stderr || e).slice(0, 300) }); }
  // unused files/exports
  const kn = run(L.path.join(BIN, "knip"), ["--include", "files,exports,types,duplicates", "--reporter", "json", "--no-progress", "--no-exit-code"]);
  try {
    const j = JSON.parse(kn.stdout);
    for (const f of j.files || []) if (changedSet.has(f)) issues.push(`- [unused-file] ${f} is not imported anywhere`);
    for (const i of j.issues || []) {
      if (!changedSet.has(i.file)) continue;
      if ((i.files || []).length) { issues.push(`- [unused-file] ${i.file} is not imported anywhere`); continue; }
      for (const k of ["exports", "types", "duplicates"]) for (const x of i[k] || []) issues.push(`- [unused-${k}] ${i.file}: ${Array.isArray(x) ? x.map((y) => y.name).join(" = ") : x.name}`);
    }
  } catch (e) { L.log(dir, { hook: "Stop", m3: "knip-failed", err: String(kn.stderr || e).slice(0, 300) }); }
  // copy-paste
  const out = L.path.join(dir, ".toolkit/state/jscpd");
  run(L.path.join(BIN, "jscpd"), ["src", "--min-tokens", "50", "--reporters", "json", "--output", out, "--silent", "--ignore", "**/*.test.ts,**/*.test.tsx,**/components/ui/**"]);
  try {
    const j = JSON.parse(L.fs.readFileSync(L.path.join(out, "jscpd-report.json"), "utf8"));
    for (const d of j.duplicates || []) {
      const a = d.firstFile, b = d.secondFile;
      if (changedSet.has(a.name) || changedSet.has(b.name)) issues.push(`- [copy-paste] ${a.name}:${a.start}-${a.end} ~ ${b.name}:${b.start}-${b.end} (${d.lines} lines)`);
    }
  } catch {}
  // file size
  for (const f of changed) { try { const n = L.fs.readFileSync(L.path.join(dir, f), "utf8").split("\n").length; if (n > 300) issues.push(`- [file-size] ${f} has ${n} lines (limit 300): split by responsibility`); } catch {} }
  if (issues.length) block("M3", "Toolkit M3 (architecture gates) found problems in files you changed. Fix them (see ARCHITECTURE.md), then re-run the checks:\n" + issues.slice(0, 30).join("\n"));
}

// ---- M5: an independent tester must check the change before it is called done ----
if (L.on(cfg, "M5") && !st.gates.M5 && !st.testerRan) {
  block("M5", "Toolkit M5: before finishing, run the `tester` subagent (Agent tool, subagent_type \"toolkit:tester\"). Give it the change request text verbatim and the list of files you changed. Fix every defect it reports, then finish.");
}
L.log(dir, { hook: "Stop", pass: true });

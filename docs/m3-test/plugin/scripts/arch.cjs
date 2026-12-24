// Architecture, one source: .toolkit/architecture.json. This module renders the text the lookup tool prints (.toolkit/architecture.md)
// and builds the dependency rules the end-of-request checks enforce, so both always say the same thing.
//   node arch.cjs <projectDir>          re-render .toolkit/architecture.md from .toolkit/architecture.json
//   node arch.cjs <projectDir> --check  exit 1 when the .md was edited by hand or is older than the .json
const fs = require("fs"); const path = require("path"); const crypto = require("crypto");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const load = (dir) => JSON.parse(fs.readFileSync(path.join(dir, ".toolkit/architecture.json"), "utf8"));
const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);
const byId = (A) => Object.fromEntries(A.layers.map((l) => [l.id, l]));
const downward = (A) => A.layers.filter((l) => l.chain !== false && !l.mayImport.some((m) => m.includes("/"))).map((l) => l.short || l.id);

function mayText(A, l) {
  const ids = byId(A);
  if (l.mayImportText) return l.mayImportText;
  if (!l.mayImport.length) return "nothing outside `" + l.path.replace(/^src\//, "") + "`";
  return l.mayImport.map((m) => "`" + (ids[m] ? ids[m].path.replace(/^src\//, "") : m.replace(/^src\//, "")) + "`").join(", ");
}
function render(A) {
  const body = [];
  body.push("<!-- short -->"); for (const s of A.short) body.push("- " + s);
  const chain = A.layers.filter((l) => l.chain !== false).map((l) => l.chainName || l.id);
  body.push(`- Imports point downward: ${chain.join(" → ")}. Nothing imports from \`${A.layers[0].path}\`.`);
  body.push("<!-- /short -->");
  body.push("# Architecture (rendered from .toolkit/architecture.json; edit that file, not this one)", "");
  body.push("| Path | Holds | May import |", "|---|---|---|");
  for (const l of A.layers) {
    const leg = (l.legacy || []).length ? " Older exceptions: " + l.legacy.map((f) => "`" + f.replace(l.path + "/", "") + "`").join(", ") + "; do not add more." : "";
    const np = (l.noPackages || []).length ? " No " + l.noPackages.map((p) => "`" + p + "`").join("/") + " imports." : "";
    body.push(`| \`${l.path}/\` | ${l.holds}${np}${leg} | ${mayText(A, l)} |`);
  }
  for (const r of A.extraRows || []) body.push(`| \`${r.path}\` | ${r.holds} | ${r.mayImport} |`);
  body.push("", "Rules:");
  const rules = [...A.rules];
  rules.splice(1, 0, `Imports point downward: \`${chain.join(" → ")}\`. Nothing imports from \`${A.layers[0].path}\`. No import cycles.`);
  rules.push("An exported function in " + A.shared.map((s) => "`" + s + "`").join(" or ") + " carries a one-line `/** ... */` saying what it does; the lookup tool shows it.");
  rules.push(`A file stays under ${A.limits.fileLines} lines; do not copy a block of code, share it.`);
  rules.forEach((r, i) => body.push(`${i + 1}. ${r}`));
  const text = body.join("\n") + "\n";
  return text + `<!-- source: architecture.json ${sha(JSON.stringify(A))} body ${sha(text)} -->\n`;
}
/** True when the .md on disk is exactly what the .json renders to. */
function inSync(dir) { try { return fs.readFileSync(path.join(dir, ".toolkit/architecture.md"), "utf8") === render(load(dir)); } catch { return false; } }

/** dependency-cruiser config generated from the layers. */
function depRules(A) {
  const ids = byId(A); const forbidden = [{ name: "no-circular", severity: "error", from: {}, to: { circular: true } }];
  const meta = { "no-circular": { why: "import cycle" } };
  const pre = (p) => "^" + esc(p) + "/";
  for (const l of A.layers) {
    const allowedLayers = new Set(l.mayImport.filter((m) => ids[m])); const allowedFiles = l.mayImport.filter((m) => !ids[m]);
    // a literal file in mayImport opens just that file inside an otherwise closed layer
    for (const o of A.layers) {
      if (o.id === l.id || allowedLayers.has(o.id)) continue;
      const open = allowedFiles.filter((f) => f.startsWith(o.path + "/"));
      const name = `${l.id}-may-not-import-${o.id}`;
      forbidden.push({ name, severity: "error", from: { path: pre(l.path) }, to: { path: pre(o.path), ...(open.length ? { pathNot: open.map((f) => "^" + esc(f) + "$") } : {}) } });
      meta[name] = { why: `\`${l.path}\` may not import \`${o.path}\`` };
    }
    if (l.selfImport === false) {
      const name = `${l.id}-do-not-import-each-other`;
      forbidden.push({ name, severity: "error", from: { path: pre(l.path) }, to: { path: pre(l.path) + ".*\\.[jt]sx?$" } });
      meta[name] = { why: `files in \`${l.path}\` do not import each other` };
    }
    if ((l.noPackages || []).length) {
      const name = `${l.id}-no-${l.noPackages[0]}`;
      forbidden.push({ name, severity: "error", from: { path: pre(l.path), pathNot: (l.legacy || []).map((f) => "^" + esc(f) + "$") }, to: { path: "^node_modules/(" + l.noPackages.map(esc).join("|") + ")/" } });
      if (!(l.legacy || []).length) delete forbidden[forbidden.length - 1].from.pathNot;
      meta[name] = { why: `\`${l.path}\` stays free of ${l.noPackages.join("/")}` };
    }
  }
  return { config: { forbidden, options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, exclude: { path: "\\.(test|spec)\\.[jt]sx?$" }, tsConfig: { fileName: "tsconfig.json" } } }, meta };
}
module.exports = { load, render, inSync, depRules, esc };
if (require.main === module) {
  const dir = path.resolve(process.argv[2] || process.cwd());
  if (process.argv.includes("--check")) { const ok = inSync(dir); console.log(ok ? "in sync" : "architecture.md differs from architecture.json: re-render with `node .toolkit/arch.cjs`"); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(path.join(dir, ".toolkit/architecture.md"), render(load(dir))); console.log("rendered .toolkit/architecture.md");
}

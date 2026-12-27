// Replays every Bash command the agents really ran in step 3 through the M6 guard (free). Usage: node guardreplay.cjs <plugin-dir>
const fs = require("fs"); const path = require("path");
const { check } = require(path.join(path.resolve(process.argv[2]), "scripts/guard.cjs"));
const dir = "/home/user/bench2/tkreal/results/bench"; let n = 0; const hits = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); const root = "/home/user/bench2/tkreal/runs/" + r.name + (r.cat === 5 ? ".box/project" : "");
  fs.mkdirSync(root, { recursive: true });
  for (const t of r.tools) { if (t.name !== "Bash" || t.arg.length >= 1500) continue; n++; const b = check(t.arg, root, root); if (b) hits.push(`${r.name} ${b.tag}: ${t.arg.slice(0, 160).replace(/\n/g, "⏎")}`); }
}
console.log(`commands replayed (untruncated ones): ${n}; blocked: ${hits.length}`); for (const h of hits) console.log("  " + h);

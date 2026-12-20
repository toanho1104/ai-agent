// CLI: node catalog.cjs <projectDir> [baseline]  -> writes .toolkit/catalog.{json,md}; with "baseline" also .toolkit/state/baseline.json
const L = require("./lib.cjs");
const dir = L.path.resolve(process.argv[2] || process.cwd());
const files = L.buildCatalog(dir); L.writeCatalog(dir, files);
if (process.argv[3] === "baseline") { L.fs.mkdirSync(L.path.join(dir, ".toolkit/state"), { recursive: true }); L.fs.writeFileSync(L.path.join(dir, ".toolkit/state/baseline.json"), JSON.stringify(files)); }
console.log(`catalog: ${files.length} files, ${files.reduce((a, f) => a + f.exports.length, 0)} exports`);

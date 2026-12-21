// Usage: node srcwrites.cjs <runDir>  (stdin: {"tool_name":..,"tool_input":..}) -> JSON array of src/ paths written.
const L = require("/home/user/bench2/r2test/plugin/scripts/lib.cjs");
const input = JSON.parse(require("fs").readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(L.srcWrites(input, require("path").resolve(process.argv[2]))));

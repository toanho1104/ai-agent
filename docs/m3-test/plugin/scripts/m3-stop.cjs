// Stop hook (M3). Runs only when this request changed code. Blocks at most M3_MAX_BLOCKS times per request (default 2) with one line per problem;
// after that it lets the agent stop (the last message tells it to list what is left). M3_MODE=observe logs and never blocks.
const fs = require("fs"); const path = require("path");
let inp = {}; try { inp = JSON.parse(fs.readFileSync(0, "utf8")); } catch {}
const dir = process.env.CLAUDE_PROJECT_DIR || inp.cwd || process.cwd();
const MAX = Number(process.env.M3_MAX_BLOCKS || 2); const OBSERVE = process.env.M3_MODE === "observe";
const sdir = path.join(dir, ".toolkit/state"); const sfile = path.join(sdir, `m3-${inp.session_id || "session"}.json`);
const log = (o) => { try { fs.mkdirSync(sdir, { recursive: true }); fs.appendFileSync(path.join(sdir, "m3.jsonl"), JSON.stringify({ at: new Date().toISOString(), session: inp.session_id, ...o }) + "\n"); } catch {} };
(async () => {
  const t0 = Date.now();
  if (!fs.existsSync(path.join(dir, ".toolkit/architecture.json"))) process.exit(0);
  const C = require("./m3-check.cjs");
  let st; try { st = JSON.parse(fs.readFileSync(sfile, "utf8")); } catch { st = null; }
  if (!st) { try { st = { head: C.git(dir, ["rev-parse", "HEAD"]).trim(), start: {}, blocks: 0, nomark: true }; } catch { process.exit(0); } }
  const now = C.dirty(dir, st.head);
  const changed = [...new Set([...Object.keys(now), ...Object.keys(st.start)])].filter((f) => now[f] !== st.start[f]);
  if (!changed.length) { log({ ran: false, why: "no code change in this request", ms: Date.now() - t0 }); process.exit(0); }
  const r = await C.check(dir, { base: st.head, changed, cleanStart: !Object.keys(st.start).length });
  const rec = { ran: true, n: st.blocks + 1, changed, counts: r.counts, issues: r.issues.map((i) => ({ kind: i.kind, key: i.key, file: i.file, line: i.line })), preexistingInChanged: r.preexistingInChanged, ms: r.ms, hookMs: 0, errors: r.errors, mdInSync: r.mdInSync };
  if (!r.issues.length) { rec.hookMs = Date.now() - t0; log({ ...rec, blocked: false, why: "clean" }); process.exit(0); }
  if (OBSERVE || st.blocks >= MAX) { rec.hookMs = Date.now() - t0; log({ ...rec, blocked: false, why: OBSERVE ? "observe" : "block limit reached", lines: r.issues.map(C.line) }); process.exit(0); }
  st.blocks += 1; fs.writeFileSync(sfile, JSON.stringify(st));
  const msg = C.message(r.issues, st.blocks, MAX);
  rec.hookMs = Date.now() - t0; log({ ...rec, blocked: true, chars: msg.length, msg });
  process.stderr.write(msg); process.exit(2);
})().catch((e) => { log({ ran: false, why: "error", err: String(e && e.stack || e).slice(0, 600) }); process.exit(0); });

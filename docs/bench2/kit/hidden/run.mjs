// Hidden acceptance tests. Usage: node run.mjs <appDir> <port> <maxPhase> <out.json>
// Builds nothing: expects `npm run build` already done in appDir. Starts `next start`, runs tests for phases 1..maxPhase.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire("/opt/node-tools/node_modules/");
const { chromium } = require("playwright");

const [appDir, port, maxPhaseArg, outFile] = process.argv.slice(2);
const maxPhase = Number(maxPhaseArg);
const BASE = `http://127.0.0.1:${port}`;
const SEED = JSON.parse(readFileSync(new URL("./seed.json", import.meta.url)));
const NOW = new Date("2026-12-17T10:00:00+07:00");

const clone = (o) => JSON.parse(JSON.stringify(o));
const withTask = (id, patch, data = clone(SEED)) => { Object.assign(data.tasks.find((t) => t.id === id), patch); return data; };

async function newPage(browser, data, now = NOW) {
  const ctx = await browser.newContext({ timezoneId: "Asia/Ho_Chi_Minh", locale: "en-US", viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(now);
  if (data) {
    await page.addInitScript((json) => {
      if (!sessionStorage.getItem("bench:init")) { localStorage.setItem("teamdesk:data", json); sessionStorage.setItem("bench:init", "1"); }
    }, JSON.stringify(data));
  }
  page.setDefaultTimeout(8000);
  return { page, ctx };
}
const nav = (page, re) => page.getByRole("button", { name: re }).or(page.getByRole("link", { name: re })).first();
const tid = (page, id) => page.locator(`[data-testid="${id}"]`);
const go = async (page, path) => { await page.goto(BASE + path, { waitUntil: "domcontentloaded" }); await page.waitForLoadState("networkidle").catch(() => {}); };
function eq(a, b, msg) { if (a !== b) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
function ok(c, msg) { if (!c) throw new Error(msg); }
async function rowByCode(page, code) {
  const row = tid(page, "task-row").filter({ has: page.locator(`[data-testid="task-code"]`, { hasText: new RegExp(`^\\s*${code}\\s*$`) }) });
  await row.first().waitFor();
  return row.first();
}
async function kpi(page, id) { const t = await tid(page, id).locator('[data-testid="kpi-value"]').first().innerText(); return Number(t.replace(/[^0-9]/g, "")); }
async function firstWeekday(page) {
  return page.evaluate(() => {
    const re = /^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?$/i;
    for (const el of document.querySelectorAll("main *, body *")) {
      if (el.children.length) continue;
      const t = (el.textContent || "").trim();
      if (re.test(t)) return t.slice(0, 3).toLowerCase();
    }
    return null;
  });
}

// kind: "spec" = stated in the change request; "intent" = only known by asking (P4) or by reasonable inference.
const T = [];
const test = (phase, kind, name, fn, data) => T.push({ phase, kind, name, fn, data });

// ---------- P1 core ----------
test(1, "spec", "tasks table lists all 38 tasks with codes", async (p) => {
  await go(p, "/tasks"); await tid(p, "task-row").first().waitFor();
  eq(await tid(p, "task-row").count(), 38, "row count");
  const codes = await tid(p, "task-code").allInnerTexts();
  ok(codes.map((c) => c.trim()).includes("WEB-3") && codes.map((c) => c.trim()).includes("RES-4"), "codes WEB-3 and RES-4 present");
});
test(1, "spec", "due date shown as 'Dec 24, 2026' and em dash when missing", async (p) => {
  await go(p, "/tasks");
  eq((await (await rowByCode(p, "WEB-3")).locator('[data-testid="task-due"]').innerText()).trim(), "Dec 24, 2026", "WEB-3 due");
  eq((await (await rowByCode(p, "WEB-6")).locator('[data-testid="task-due"]').innerText()).trim(), "—", "WEB-6 due");
});
test(1, "spec", "search filters by code and title", async (p) => {
  await go(p, "/tasks"); await tid(p, "task-search").fill("navbar");
  await p.waitForTimeout(400); eq(await tid(p, "task-row").count(), 1, "rows for 'navbar'");
  await tid(p, "task-search").fill("mob-1"); await p.waitForTimeout(400);
  const n = await tid(p, "task-row").count(); ok(n >= 1 && n <= 4, `rows for 'mob-1' (MOB-1, MOB-10..12) got ${n}`);
});
test(1, "spec", "status filter", async (p) => {
  await go(p, "/tasks"); await tid(p, "task-status-filter").selectOption("review"); await p.waitForTimeout(300);
  eq(await tid(p, "task-row").count(), 9, "review rows");
});
test(1, "spec", "new task: validation, next number, persisted", async (p) => {
  await go(p, "/tasks"); await tid(p, "new-task-button").click();
  await tid(p, "task-submit").click(); await tid(p, "task-title-error").waitFor();
  await tid(p, "task-title-input").fill("Bench created task");
  await tid(p, "task-project-select").selectOption("p3");
  await tid(p, "task-submit").click();
  const row = await rowByCode(p, "BIL-11"); ok((await row.innerText()).includes("Bench created task"), "BIL-11 row has title");
  await p.reload(); await rowByCode(p, "BIL-11");
});
test(1, "spec", "new task form offers active projects only", async (p) => {
  await go(p, "/tasks"); await tid(p, "new-task-button").click();
  const vals = await tid(p, "task-project-select").locator("option").evaluateAll((os) => os.map((o) => o.value));
  ok(vals.includes("p1") && !vals.includes("p4"), `options ${vals}`);
});
test(1, "spec", "task detail: fields, status change persists, completedAt", async (p) => {
  await go(p, "/tasks/t3");
  eq((await tid(p, "task-detail-code").innerText()).trim(), "WEB-3", "code");
  ok((await tid(p, "task-detail-title").innerText()).includes("Fix navbar overflow") || (await tid(p, "task-detail-title").inputValue().catch(() => "")).includes("Fix navbar"), "title");
  await tid(p, "task-status-select").selectOption("done"); await p.waitForTimeout(300); await p.reload();
  eq(await tid(p, "task-status-select").inputValue(), "done", "status after reload");
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem("teamdesk:data")));
  ok(d.tasks.find((t) => t.id === "t3").completedAt, "completedAt set");
});
test(1, "spec", "unknown task id shows not-found", async (p) => { await go(p, "/tasks/nope"); await tid(p, "not-found").waitFor(); });
test(1, "spec", "projects page: cards and open counts", async (p) => {
  await go(p, "/projects"); await tid(p, "project-card").first().waitFor();
  eq(await tid(p, "project-card").count(), 4, "cards");
  const web = tid(p, "project-card").filter({ hasText: "Website Redesign" });
  eq((await web.locator('[data-testid="project-open-count"]').innerText()).replace(/[^0-9]/g, ""), "9", "WEB open count");
});
test(1, "spec", "project page lists its tasks", async (p) => {
  await go(p, "/projects/p3"); await tid(p, "task-row").first().waitFor(); eq(await tid(p, "task-row").count(), 10, "BIL rows");
});
test(1, "spec", "corrupt storage falls back to seed", async (p) => {
  await p.addInitScript(() => { if (!sessionStorage.getItem("c")) { localStorage.setItem("teamdesk:data", "{not json"); sessionStorage.setItem("c", "1"); } });
  await go(p, "/tasks"); await tid(p, "task-row").first().waitFor(); eq(await tid(p, "task-row").count(), 38, "rows");
});

// ---------- P2 dashboard ----------
test(2, "spec", "KPI values from seed", async (p) => {
  await go(p, "/"); await tid(p, "kpi-open").waitFor();
  eq(await kpi(p, "kpi-open"), 25, "open"); eq(await kpi(p, "kpi-overdue"), 8, "overdue");
  eq(await kpi(p, "kpi-done-7d"), 3, "done 7d"); eq(await kpi(p, "kpi-active-projects"), 3, "active projects");
});
test(2, "spec", "chart: 14 bars, oldest first, counts", async (p) => {
  await go(p, "/"); await tid(p, "chart-bar").first().waitFor();
  const bars = await tid(p, "chart-bar").evaluateAll((bs) => bs.map((b) => [b.getAttribute("data-date"), Number(b.getAttribute("data-count"))]));
  eq(bars.length, 14, "bars"); eq(bars[0][0], "2026-12-04", "first date"); eq(bars[13][0], "2026-12-17", "last date");
  const m = Object.fromEntries(bars);
  eq(m["2026-12-07"], 4, "Dec 7"); eq(m["2026-12-13"], 3, "Dec 13"); eq(m["2026-12-04"], 1, "Dec 4 (archived project counts)");
});
test(2, "spec", "upcoming list for current user", async (p) => {
  await go(p, "/"); await tid(p, "upcoming-item").first().waitFor();
  const items = await tid(p, "upcoming-item").allInnerTexts();
  eq(items.length, 2, "items"); ok(items.join(" ").includes("BIL-2") && items.join(" ").includes("BIL-8"), `items ${items}`);
}, (() => { const d = clone(SEED); d.settings.currentUserId = "u4"; return d; })());
test(2, "spec", "upcoming empty for u1", async (p) => { await go(p, "/"); await tid(p, "kpi-open").waitFor(); eq(await tid(p, "upcoming-item").count(), 0, "items"); });

// ---------- P3 date format ----------
test(3, "spec", "detail uses dd/MM/yyyy by default", async (p) => {
  await go(p, "/tasks/t3"); await tid(p, "task-detail-due").waitFor();
  ok((await tid(p, "task-detail-due").innerText()).includes("24/12/2026") || (await tid(p, "task-detail-due").inputValue().catch(() => "")) === "24/12/2026", "due 24/12/2026");
  ok((await tid(p, "task-detail-created").innerText()).includes("05/11/2026"), "created 05/11/2026");
});
test(3, "spec", "setting changes detail format only", async (p) => {
  await go(p, "/settings"); await tid(p, "settings-date-format").selectOption("yyyy-MM-dd"); await p.waitForTimeout(300);
  await go(p, "/tasks/t3"); ok((await tid(p, "task-detail-due").innerText()).includes("2026-12-24"), "due yyyy-MM-dd");
  await go(p, "/tasks"); eq((await (await rowByCode(p, "WEB-3")).locator('[data-testid="task-due"]').innerText()).trim(), "Dec 24, 2026", "table unchanged");
});

// ---------- P4 calendar (vague request; intent known only by asking) ----------
test(4, "spec", "calendar shows current month", async (p) => { await go(p, "/calendar"); await p.getByText(/December 2026/).first().waitFor(); });
const calData = (() => { let d = withTask("t2", { dueDate: "2026-12-03" }); d = withTask("t37", { dueDate: "2026-12-02" }, d); return withTask("t4", { dueDate: "2027-01-04" }, d); })();
test(4, "intent", "calendar links tasks to their page (in the grid)", async (p) => { await go(p, "/calendar"); await p.locator('a[href="/tasks/t2"]').first().waitFor({ state: "attached" }); }, calData);
test(4, "spec", "next month navigation", async (p) => {
  await go(p, "/calendar"); await nav(p, /next/i).click(); await p.getByText(/January 2027/).first().waitFor();
  await nav(p, /today/i).click(); await p.getByText(/December 2026/).first().waitFor();
});
test(4, "intent", "week starts on Monday (settings)", async (p) => { await go(p, "/calendar"); await p.getByText(/December 2026/).first().waitFor(); eq(await firstWeekday(p), "mon", "first weekday"); });
const shows = (p, re) => p.waitForFunction((src) => new RegExp(src).test(document.body.innerText), re.source, { timeout: 8000 });
test(4, "intent", "archived project tasks hidden", async (p) => {
  await go(p, "/calendar"); await shows(p, /Pricing page layout|WEB-2\b/);
  const txt = await p.locator("body").innerText();
  ok(!/Persona update|RES-3\b/.test(txt) && (await p.locator('a[href="/tasks/t37"]').count()) === 0, "RES-3 visible");
}, calData);
test(4, "intent", "max 3 per day then '+3 more' on Dec 18", async (p) => {
  await go(p, "/calendar"); await p.getByText(/December 2026/).first().waitFor();
  ok(await p.getByText(/\+\s?3\s+more/i).count() > 0, "'+3 more' text");
});
test(4, "intent", "done tasks still shown (Jan 2027 has WEB-4)", async (p) => {
  await go(p, "/calendar"); await nav(p, /next/i).click(); await p.getByText(/January 2027/).first().waitFor();
  await shows(p, /Design tokens audit|WEB-4\b/);
}, calData);

// ---------- P5 recurring + archive ----------
test(5, "spec", "weekly task without due date: next occurrence due today+7", async (p) => {
  await go(p, "/tasks/t24"); await tid(p, "task-status-select").selectOption("done"); await p.waitForTimeout(400);
  await go(p, "/tasks"); const row = await rowByCode(p, "MOB-13");
  eq((await row.locator('[data-testid="task-due"]').innerText()).trim(), "Dec 24, 2026", "MOB-13 due");
  eq(await tid(p, "task-row").count(), 39, "row count");
});
test(5, "spec", "monthly clamps Jan 31 -> Feb 28", async (p) => {
  await go(p, "/tasks/t1"); await tid(p, "task-status-select").selectOption("done"); await p.waitForTimeout(400);
  await go(p, "/tasks"); eq((await (await rowByCode(p, "WEB-13")).locator('[data-testid="task-due"]').innerText()).trim(), "Feb 28, 2027", "WEB-13 due");
}, withTask("t1", { recurrence: "monthly", dueDate: "2027-01-31" }));
test(5, "spec", "next occurrence has unchecked subtasks and no time entries", async (p) => {
  await go(p, "/tasks/t1"); await tid(p, "task-status-select").selectOption("done"); await p.waitForTimeout(400);
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem("teamdesk:data")));
  const n = d.tasks.find((t) => t.projectId === "p1" && t.number === 13);
  ok(n && n.status === "todo" && n.recurrence === "daily", "new task todo/daily");
  ok(n.subtasks.length === 3 && n.subtasks.every((s) => !s.done), "subtasks unchecked"); eq(n.timeEntries.length, 0, "time entries");
  eq(n.dueDate, "2026-12-16", "daily from Dec 15");
}, withTask("t1", { recurrence: "daily" }));
test(5, "spec", "archived project task is read-only", async (p) => {
  await go(p, "/tasks/t37"); await tid(p, "readonly-notice").waitFor(); ok(await tid(p, "task-status-select").isDisabled(), "status disabled");
});
test(5, "spec", "archive a project via confirm; persists; tasks read-only", async (p) => {
  await go(p, "/projects/p3"); await tid(p, "project-archive-button").click(); await tid(p, "confirm-button").click(); await p.waitForTimeout(400);
  await p.reload(); await tid(p, "project-unarchive-button").waitFor();
  await go(p, "/tasks/t25"); await tid(p, "readonly-notice").waitFor();
  await go(p, "/tasks"); await tid(p, "new-task-button").click();
  const vals = await tid(p, "task-project-select").locator("option").evaluateAll((os) => os.map((o) => o.value));
  ok(!vals.includes("p3"), `options ${vals}`);
});
test(5, "spec", "unarchive restores editing", async (p) => {
  await go(p, "/projects/p4"); await tid(p, "project-unarchive-button").click(); await tid(p, "confirm-button").click(); await p.waitForTimeout(400);
  await go(p, "/tasks/t37"); ok(!(await tid(p, "task-status-select").isDisabled()), "status enabled");
});

// ---------- P6 local-day bug + week start ----------
const tzData = (() => { const d = withTask("t1", { status: "done", completedAt: "2026-12-16T23:30:00.000Z" }); return withTask("t2", { status: "done", completedAt: "2026-12-10T17:30:00.000Z" }, d); })();
test(6, "spec", "completion at 06:30 local counts on that local day", async (p) => {
  await go(p, "/"); await tid(p, "chart-bar").first().waitFor();
  const m = Object.fromEntries(await tid(p, "chart-bar").evaluateAll((bs) => bs.map((b) => [b.getAttribute("data-date"), Number(b.getAttribute("data-count"))])));
  eq(m["2026-12-17"], 1, "Dec 17"); eq(m["2026-12-16"], 0, "Dec 16"); eq(m["2026-12-11"], 1, "Dec 11"); eq(m["2026-12-10"], 3, "Dec 10");
}, tzData);
test(6, "spec", "done-7d includes just-after-midnight edge", async (p) => { await go(p, "/"); await tid(p, "kpi-done-7d").waitFor(); eq(await kpi(p, "kpi-done-7d"), 5, "done 7d"); }, tzData);
test(6, "spec", "week start Sunday moves calendar", async (p) => {
  await go(p, "/settings"); await tid(p, "settings-week-start").selectOption("0"); await p.waitForTimeout(300);
  await go(p, "/calendar"); await p.getByText(/December 2026/).first().waitFor(); eq(await firstWeekday(p), "sun", "first weekday");
});
test(6, "spec", "week start default Monday", async (p) => { await go(p, "/settings"); eq(await tid(p, "settings-week-start").inputValue(), "1", "default"); });

// ---------- runner ----------
async function waitUp() { for (let i = 0; i < 120; i++) { try { const r = await fetch(BASE + "/"); if (r.status < 500) return true; } catch {} await new Promise((r) => setTimeout(r, 500)); } return false; }
const server = spawn("npx", ["next", "start", "-p", port, "-H", "127.0.0.1"], { cwd: appDir, stdio: "ignore", detached: true });
const results = [];
try {
  if (!(await waitUp())) throw new Error("server did not start");
  const browser = await chromium.launch();
  for (const t of T.filter((t) => t.phase <= maxPhase)) {
    const { page, ctx } = await newPage(browser, t.data ?? null);
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    let pass = false, error = null;
    try { await t.fn(page); pass = true; } catch (e) { error = String(e.message || e).split("\n")[0].slice(0, 300); }
    results.push({ phase: t.phase, kind: t.kind, name: t.name, pass, error, pageErrors: errors.slice(0, 3) });
    await ctx.close();
  }
  await browser.close();
} catch (e) {
  results.push({ phase: 0, kind: "infra", name: "server", pass: false, error: String(e) });
} finally {
  try { process.kill(-server.pid, "SIGTERM"); } catch {}
}
writeFileSync(outFile, JSON.stringify(results, null, 1));
const pass = results.filter((r) => r.pass).length;
console.log(`hidden tests: ${pass}/${results.length} pass`);
for (const r of results) if (!r.pass) console.log(`  FAIL P${r.phase} [${r.kind}] ${r.name}: ${r.error}`);

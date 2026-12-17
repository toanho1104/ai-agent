import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { addMonths, addDays, formatDate, relativeTime, startOfWeek, formatMinutes } from "./dates";
import { nextDueDate, buildRecurringCopy } from "./recurrence";
import { toCsv, escapeCsv } from "./csv";
import { parseMarkdown, findMentions } from "./markdown";
import { filterTasks, sortTasks, parseFilters, serializeFilters, paginate, EMPTY_FILTERS } from "./filters";
import { kpis, completionPerDay, projectReport, memberReport, groupMyTasks } from "./stats";
import { validateImport, validateProjectForm, validateTaskForm, validateLabelName, validateMemberForm, parseStored } from "./validate";
import * as A from "./actions";
import { fuzzyScore } from "./fuzzy";

let n = 0;
const ctx = (actorId = "u1"): A.Ctx => ({ now: "2026-12-17T10:00:00.000Z", today: "2026-12-17", actorId, id: (p) => `${p}_test${++n}` });
const today = "2026-12-17";

describe("dates", () => {
  it("clamps monthly", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
  });
  it("formats", () => {
    expect(formatDate("2026-12-07", "dd/MM/yyyy")).toBe("07/12/2026");
    expect(formatDate("2026-12-07", "MM/dd/yyyy")).toBe("12/07/2026");
    expect(formatDate("2026-12-07", "yyyy-MM-dd")).toBe("2026-12-07");
    expect(formatMinutes(95)).toBe("1h 35m");
  });
  it("weeks", () => {
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("relative", () => {
    const nowD = new Date("2026-12-17T10:00:00Z");
    expect(relativeTime("2026-12-17T09:55:00Z", nowD)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-17T08:00:00Z", nowD)).toBe("2 hours ago");
  });
});

describe("recurrence", () => {
  it("advances", () => {
    expect(nextDueDate("2026-12-17", "daily")).toBe("2026-12-18");
    expect(nextDueDate("2026-12-17", "weekly")).toBe("2026-12-24");
  });
  it("copies on done", () => {
    let d = createSeedData();
    const t = d.tasks.find((x) => x.subtasks.length)!;
    d = A.updateTask(d, t.id, { recurrence: "weekly", dueDate: "2026-12-20", timeEntries: [{ id: "x", userId: "u1", startedAt: "2026-12-01T00:00:00Z", minutes: 5 }] }, ctx());
    const before = d.tasks.length;
    d = A.updateTask(d, t.id, { status: "done" }, ctx());
    expect(d.tasks.length).toBe(before + 1);
    const copy = d.tasks[d.tasks.length - 1]!;
    expect(copy.status).toBe("todo");
    expect(copy.dueDate).toBe("2026-12-27");
    expect(copy.subtasks.every((s) => !s.done)).toBe(true);
    expect(copy.timeEntries).toEqual([]);
    expect(copy.number).toBeGreaterThan(t.number);
  });
  it("uses today without due date", () => {
    const d = createSeedData();
    const t = { ...d.tasks[0]!, dueDate: null, recurrence: "daily" as const };
    expect(buildRecurringCopy(t, today)!.dueDate).toBe("2026-12-18");
    expect(buildRecurringCopy({ ...t, recurrence: "none" }, today)).toBeNull();
  });
});

describe("csv", () => {
  it("escapes", () => {
    expect(escapeCsv('a,b')).toBe('"a,b"');
    expect(escapeCsv('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsv("l1\nl2")).toBe('"l1\nl2"');
    expect(toCsv([["a", 1], ["b,c", null]])).toBe("a,1\r\n\"b,c\",");
  });
});

describe("markdown", () => {
  const users = createSeedData().users;
  it("parses subset", () => {
    const n = parseMarkdown("**b** *i* `c`\nnext", users);
    expect(n.map((x) => x.type)).toEqual(["bold", "text", "italic", "text", "code", "br", "text"]);
  });
  it("blocks javascript links and html", () => {
    const n = parseMarkdown("[x](javascript:alert(1)) <script>", users);
    expect(n.some((x) => x.type === "link")).toBe(false);
    expect(JSON.stringify(n)).toContain("<script>");
    expect(parseMarkdown("[ok](https://a.com)", users)[0]!.type).toBe("link");
  });
  it("mentions", () => {
    expect(findMentions("hi @Linh and @Minh Nguyen, @nobody", users).map((u) => u.id)).toEqual(["u1", "u2"]);
    expect(parseMarkdown("@Linh hi", users)[0]).toMatchObject({ type: "mention", userId: "u1" });
  });
});

describe("filters", () => {
  const d = createSeedData();
  const fc = { data: d, today, weekStartsOn: 1 as const };
  it("filters", () => {
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, q: "WEB-1" }, fc).every((t) => t.projectId === "p1")).toBe(true);
    const od = filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, fc);
    expect(od.every((t) => t.dueDate! < today && t.status !== "done")).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, assignee: "none" }, fc).every((t) => !t.assigneeId)).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "none" }, fc).every((t) => !t.dueDate)).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, q: "zzzzzz" }, fc)).toEqual([]);
  });
  it("url roundtrip", () => {
    const f = { ...EMPTY_FILTERS, q: "a b", status: ["todo" as const, "done" as const], labels: ["l1"], due: "week" as const };
    expect(parseFilters(serializeFilters(f))).toEqual(f);
    expect(parseFilters(new URLSearchParams("status=bogus&due=x"))).toEqual(EMPTY_FILTERS);
  });
  it("sorts and paginates", () => {
    const s = sortTasks(d.tasks, { key: "due", dir: "asc" }, d);
    expect(s[s.length - 1]!.dueDate).toBeNull();
    const r = sortTasks(d.tasks, { key: "priority", dir: "desc" }, d);
    expect(r[0]!.priority).toBe("urgent");
    expect(paginate(d.tasks, 1).items.length).toBe(20);
    expect(paginate(d.tasks, 99).page).toBe(paginate(d.tasks, 1).pages);
  });
});

describe("stats", () => {
  const d = createSeedData();
  it("kpis", () => {
    const k = kpis(d, today);
    expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
    expect(k.activeProjects).toBe(d.projects.filter((p) => p.status === "active").length);
  });
  it("chart", () => {
    const c = completionPerDay(d.tasks, today);
    expect(c).toHaveLength(14);
    expect(c[13]!.date).toBe(today);
  });
  it("reports", () => {
    const r = projectReport(d, today);
    expect(r[0]!.total).toBe(d.tasks.filter((t) => t.projectId === "p1").length);
    expect(projectReport(d, today, "p2")).toHaveLength(1);
    expect(memberReport(d, today)).toHaveLength(d.users.length);
  });
  it("groups my tasks", () => {
    const g = groupMyTasks(d.tasks.filter((t) => t.assigneeId === "u1"), today, 1);
    expect(g.overdue.every((t) => t.dueDate! < today)).toBe(true);
    expect(g.today.every((t) => t.dueDate === today)).toBe(true);
  });
});

describe("validation", () => {
  const d = createSeedData();
  it("task form", () => {
    const p = d.projects[0];
    expect(validateTaskForm({ title: "", projectId: "p1", estimate: "", assigneeId: "" }, p).title).toBeTruthy();
    expect(validateTaskForm({ title: "x".repeat(121), projectId: "p1", estimate: "", assigneeId: "" }, p).title).toBeTruthy();
    expect(validateTaskForm({ title: "ok", projectId: "p1", estimate: "0.3", assigneeId: "" }, p).estimate).toBeTruthy();
    expect(validateTaskForm({ title: "ok", projectId: "p1", estimate: "1.25", assigneeId: "" }, p).estimate).toBeTruthy();
    expect(validateTaskForm({ title: "ok", projectId: "p1", estimate: "100.5", assigneeId: "" }, p).estimate).toBeTruthy();
    expect(validateTaskForm({ title: "ok", projectId: "p1", estimate: "1.5", assigneeId: "u4" }, p).assigneeId).toBeTruthy();
    expect(validateTaskForm({ title: "ok", projectId: "p1", estimate: "1.5", assigneeId: "u1" }, p)).toEqual({});
  });
  it("project/label/member", () => {
    expect(validateProjectForm({ name: "A", key: "WEB" }, d.projects).key).toBeTruthy();
    expect(validateProjectForm({ name: "A", key: "WEB" }, d.projects, "p1").key).toBeUndefined();
    expect(validateProjectForm({ name: "A", key: "w" }, d.projects).key).toBeTruthy();
    expect(validateProjectForm({ name: "", key: "ABC" }, d.projects).name).toBeTruthy();
    expect(validateLabelName("BUG", d.labels)).toBeTruthy();
    expect(validateLabelName("x".repeat(25), d.labels)).toBeTruthy();
    expect(validateLabelName("new", d.labels)).toBeNull();
    expect(validateMemberForm({ name: "a", email: "LINH@teamdesk.dev" }, d.users).email).toBeTruthy();
    expect(validateMemberForm({ name: "a", email: "nope" }, d.users).email).toBeTruthy();
  });
  it("import", () => {
    const good = JSON.stringify(createSeedData());
    const r = validateImport(good);
    expect(r.ok && r.counts.tasks).toBe(createSeedData().tasks.length);
    expect(validateImport("{").ok).toBe(false);
    expect(validateImport(JSON.stringify({ ...createSeedData(), version: 2 })).ok).toBe(false);
    expect(validateImport(JSON.stringify({ version: 1 })).ok).toBe(false);
    expect(parseStored(null)).toBeNull();
    expect(parseStored("garbage")).toBeNull();
  });
});

describe("actions", () => {
  it("creates tasks with numbering, activity, notifications", () => {
    let d = createSeedData();
    const r = A.createTask(d, { projectId: "p1", title: "New", assigneeId: "u2" }, ctx("u1"));
    d = r.data;
    expect(r.task.number).toBe(13);
    expect(d.activity.at(-1)!.type).toBe("task.created");
    expect(d.notifications.some((x) => x.userId === "u2" && x.message.includes("WEB-13"))).toBe(true);
    // number not reused after delete
    const del = A.deleteTask(d, r.task.id, ctx());
    const r2 = A.createTask(del.data, { projectId: "p1", title: "Again" }, ctx());
    expect(r2.task.number).toBe(14);
  });
  it("delete + undo restores task and comments", () => {
    const d = createSeedData();
    const { data, removed } = A.deleteTask(d, "t3", ctx());
    expect(data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(data.comments.filter((c) => c.taskId === "t3")).toHaveLength(0);
    const back = A.restoreTask(data, removed!);
    expect(back.tasks.find((t) => t.id === "t3")).toBeTruthy();
    expect(back.comments.filter((c) => c.taskId === "t3")).toHaveLength(2);
  });
  it("comments with mentions", () => {
    const { data, comment } = A.addComment(createSeedData(), "t1", "ping @Minh and @Linh", ctx("u1"));
    expect(comment).toBeTruthy();
    expect(data.notifications.filter((n) => n.id.startsWith("n_test")).map((n) => n.userId)).toEqual(["u2"]);
    const del = A.deleteComment(data, comment!.id);
    expect(A.restoreComment(del.data, del.removed!).comments.length).toBe(data.comments.length);
  });
  it("moves tasks between and within columns", () => {
    let d = createSeedData();
    const col = (s: string) => d.tasks.filter((t) => t.projectId === "p1" && t.status === s).sort((a, b) => a.order - b.order).map((t) => t.id);
    const id = col("in_progress")[0]!;
    d = A.moveTask(d, id, "review", 0, ctx());
    expect(col("in_progress")).not.toContain(id);
    expect(col("review")[0]).toBe(id);
    expect(d.tasks.find((t) => t.id === id)!.status).toBe("review");
    const c = col("review");
    d = A.moveTask(d, id, "review", c.length - 1, ctx());
    expect(col("review").at(-1)).toBe(id);
    expect(new Set(col("review").map((x) => d.tasks.find((t) => t.id === x)!.order)).size).toBe(col("review").length);
  });
  it("timers: one per user, survives as data", () => {
    let d = createSeedData();
    d = A.startTimer(d, "u1", "t1", { ...ctx(), now: "2026-12-17T10:00:00.000Z" });
    d = A.startTimer(d, "u1", "t2", { ...ctx(), now: "2026-12-17T10:30:00.000Z" });
    expect(d.timers).toHaveLength(1);
    expect(d.timers![0]!.taskId).toBe("t2");
    expect(d.tasks.find((t) => t.id === "t1")!.timeEntries.at(-1)!.minutes).toBe(30);
    d = A.stopTimer(d, "u1", { ...ctx(), now: "2026-12-17T10:45:00.000Z" });
    expect(d.timers).toHaveLength(0);
  });
  it("team rules", () => {
    const d = createSeedData();
    expect(A.removeMember(d, "u1", ctx("u1")).error).toBeTruthy();
    expect(A.removeMember(d, "u1", ctx("u2")).error).toBeTruthy(); // last owner
    expect(A.setRole(d, "u1", "member").error).toBeTruthy();
    const r = A.removeMember(d, "u3", ctx("u1"));
    expect(r.data.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(r.data.users.some((u) => u.id === "u3")).toBe(false);
  });
  it("labels", () => {
    const d = createSeedData();
    const used = A.labelUsage(d, "l1");
    expect(used).toBeGreaterThan(0);
    const r = A.deleteLabel(d, "l1", ctx());
    expect(r.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
  });
  it("fuzzy", () => {
    expect(fuzzyScore("wb1", "WEB-1 Hero")).not.toBeNull();
    expect(fuzzyScore("zzz", "abc")).toBeNull();
  });
});

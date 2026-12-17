import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { addComment, bulkDelete, changeRole, createTask, deleteComment, deleteLabel, deleteTask, moveTask, removeMember, restoreComment, restoreTask, startTimer, stopTimer, updateTask } from "./actions";
import { toCSV } from "./csv";
import { addMonthsClamped, formatDate, relativeTime, startOfWeek } from "./dates";
import { applyFilters, EMPTY_FILTERS, groupMyTasks, paginate, parseFilters, serializeFilters, sortTasks } from "./filters";
import { fuzzyScore } from "./fuzzy";
import { validateImport } from "./importData";
import { parseMarkdown, isSafeUrl } from "./markdown";
import { nextDueDate } from "./recurrence";
import { completionPerDay, computeKpis, memberReport, projectReport } from "./stats";
import { validateProjectForm, validateTaskForm } from "./validation";

const c = { actorId: "u1", now: "2026-12-17T10:00:00.000Z" };
const ctx = { today: "2026-12-17", weekStartsOn: 1 as const, projects: createSeedData().projects };

describe("dates", () => {
  it("clamps month ends", () => {
    expect(addMonthsClamped("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsClamped("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsClamped("2026-12-15", 1)).toBe("2027-01-15");
  });
  it("formats and finds week start", () => {
    expect(formatDate("2026-12-17", "MM/dd/yyyy")).toBe("12/17/2026");
    expect(formatDate("2026-12-17", "dd/MM/yyyy")).toBe("17/12/2026");
    expect(startOfWeek("2026-12-17", 1)).toBe("2026-12-14");
    expect(startOfWeek("2026-12-17", 0)).toBe("2026-12-13");
  });
  it("relative time", () => {
    const ref = new Date("2026-12-17T10:00:00Z");
    expect(relativeTime("2026-12-17T09:55:00Z", ref)).toBe("5 minutes ago");
    expect(relativeTime("2026-12-16T10:00:00Z", ref)).toBe("1 day ago");
  });
});

describe("recurrence", () => {
  it("advances by period and uses today without a due date", () => {
    expect(nextDueDate("2026-12-17", "daily", "2026-12-17")).toBe("2026-12-18");
    expect(nextDueDate("2026-12-17", "weekly", "2026-12-17")).toBe("2026-12-24");
    expect(nextDueDate(null, "monthly", "2026-12-17")).toBe("2027-01-17");
    expect(nextDueDate("2026-12-17", "none", "2026-12-17")).toBeNull();
  });
  it("spawns a reset copy when a recurring task is done", () => {
    const d = createSeedData();
    const t = d.tasks.find((x) => x.title === "Beta feedback triage")!;
    const prepared = { ...d, tasks: d.tasks.map((x) => (x.id === t.id ? { ...x, status: "todo" as const, dueDate: "2026-12-20", subtasks: [{ id: "s", title: "a", done: true }] } : x)) };
    const r = updateTask(prepared, t.id, { status: "done" }, c);
    expect(r.spawned?.status).toBe("todo");
    expect(r.spawned?.dueDate).toBe("2026-12-27");
    expect(r.spawned?.subtasks[0]?.done).toBe(false);
    expect(r.spawned?.timeEntries).toEqual([]);
    expect(r.data.tasks.length).toBe(d.tasks.length + 1);
  });
});

describe("filters", () => {
  const d = createSeedData();
  it("round-trips through the URL", () => {
    const f = { ...EMPTY_FILTERS, q: "nav", status: ["todo" as const, "done" as const], labels: ["l1"], due: "overdue" as const, assignee: "none" };
    expect(parseFilters(serializeFilters(f))).toEqual(f);
  });
  it("filters by status, unassigned, overdue and text", () => {
    const todo = applyFilters(d.tasks, { ...EMPTY_FILTERS, status: ["todo"] }, ctx);
    expect(todo.every((t) => t.status === "todo")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, assignee: "none" }, ctx).every((t) => t.assigneeId === null)).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, ctx).every((t) => t.dueDate! < "2026-12-17" && t.status !== "done")).toBe(true);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "web-3" }, ctx).map((t) => t.id)).toContain("t3");
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "zzzzzz" }, ctx)).toEqual([]);
  });
  it("sorts and paginates", () => {
    const sorted = sortTasks(d.tasks, "due", "asc", { projects: d.projects, users: d.users });
    expect(sorted.at(-1)!.dueDate).toBeNull();
    const desc = sortTasks(d.tasks, "priority", "desc", { projects: d.projects, users: d.users });
    expect(desc[0]!.priority).toBe("urgent");
    const p = paginate(d.tasks, 2, 20);
    expect(p.items.length).toBe(18);
    expect(paginate(d.tasks, 99, 20).page).toBe(2);
  });
  it("groups my tasks", () => {
    const g = groupMyTasks(d.tasks, "2026-12-17", 1);
    expect(g.overdue.every((t) => t.dueDate! < "2026-12-17")).toBe(true);
    expect(g.today.every((t) => t.dueDate === "2026-12-17")).toBe(true);
    expect(g.week.every((t) => t.dueDate! > "2026-12-17" && t.dueDate! <= "2026-12-20")).toBe(true);
  });
});

describe("stats and csv", () => {
  const d = createSeedData();
  it("computes KPIs and the chart series", () => {
    const k = computeKpis(d, "2026-12-17");
    expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
    expect(k.activeProjects).toBe(3);
    const s = completionPerDay(d.tasks, "2026-12-17", 14);
    expect(s).toHaveLength(14);
    expect(s[13]!.date).toBe("2026-12-17");
  });
  it("reports per project and member", () => {
    const rows = projectReport(d, "2026-12-17");
    expect(rows).toHaveLength(4);
    expect(projectReport(d, "2026-12-17", "p1")).toHaveLength(1);
    expect(memberReport(d, new Date("2026-12-17T12:00:00Z"))[0]!.hours30).toBeGreaterThanOrEqual(0);
  });
  it("escapes csv", () => {
    expect(toCSV([["a,b", 'say "hi"', "line\nbreak", 3]])).toBe('"a,b","say ""hi""","line\nbreak",3');
  });
});

describe("markdown", () => {
  const users = createSeedData().users;
  it("renders subset and never raw html", () => {
    const [line] = parseMarkdown("**b** *i* `c` <script>x</script> [l](https://a.b)", users);
    expect(line!.map((n) => n.type)).toEqual(["bold", "text", "italic", "text", "code", "text", "link"]);
    expect(JSON.stringify(line)).toContain("<script>");
    expect(parseMarkdown("a\nb", users)).toHaveLength(2);
  });
  it("blocks javascript links and finds mentions", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    const [line] = parseMarkdown("[x](javascript:alert(1))", users);
    expect(line!.some((n) => n.type === "link")).toBe(false);
    const [m] = parseMarkdown("hi @Linh can you check?", users);
    expect(m!.find((n) => n.type === "mention")).toMatchObject({ userId: "u1" });
  });
});

describe("import validation", () => {
  it("accepts exported data and rejects bad input", () => {
    const d = createSeedData();
    const ok = validateImport(JSON.stringify(d));
    expect(ok.ok && ok.summary).toEqual({ users: 6, projects: 4, tasks: 38 });
    expect(validateImport("{nope").ok).toBe(false);
    expect(validateImport(JSON.stringify({ ...d, version: 2 })).ok).toBe(false);
    expect(validateImport(JSON.stringify({ ...d, tasks: "x" })).ok).toBe(false);
    expect(validateImport("[]").ok).toBe(false);
  });
});

describe("validation", () => {
  const d = createSeedData();
  it("validates task and project forms", () => {
    expect(validateTaskForm({ title: "", projectId: "", estimate: "" })).toMatchObject({ title: expect.any(String), projectId: expect.any(String) });
    expect(validateTaskForm({ title: "x", projectId: "p1", estimate: "0.3" }).estimate).toBeDefined();
    expect(validateTaskForm({ title: "x", projectId: "p1", estimate: "1.25" }).estimate).toBeDefined();
    expect(validateTaskForm({ title: "x", projectId: "p1", estimate: "2.5" })).toEqual({});
    expect(validateProjectForm({ name: "n", key: "WEB" }, d.projects).key).toMatch(/already/);
    expect(validateProjectForm({ name: "n", key: "web" }, d.projects).key).toBeDefined();
    expect(validateProjectForm({ name: "n", key: "WEB" }, d.projects, "p1")).toEqual({});
  });
});

describe("actions", () => {
  it("creates tasks with next number and notifies assignee", () => {
    const d = createSeedData();
    const r = createTask(d, { projectId: "p1", title: " New ", assigneeId: "u2" }, c);
    expect(r.task.number).toBe(13);
    expect(r.task.title).toBe("New");
    expect(r.data.notifications[0]).toMatchObject({ userId: "u2" });
    expect(r.data.activity[0]!.type).toBe("task.created");
  });
  it("delete + restore task and comment", () => {
    const d = createSeedData();
    const del = deleteTask(d, "t3", c);
    expect(del.data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(del.data.comments.filter((x) => x.taskId === "t3")).toHaveLength(0);
    const back = restoreTask(del.data, del.task!, del.comments).data;
    expect(back.tasks.some((t) => t.id === "t3")).toBe(true);
    expect(back.comments.filter((x) => x.taskId === "t3")).toHaveLength(2);
    const dc = deleteComment(d, "c1");
    expect(restoreComment(dc.data, dc.comment!, dc.index).data.comments).toEqual(d.comments);
    expect(bulkDelete(d, ["t1", "t2"], c).data.tasks).toHaveLength(36);
  });
  it("mentions notify members", () => {
    const d = createSeedData();
    const r = addComment(d, "t1", "ping @Chi Vo and @Linh", c);
    expect(r.data.notifications.slice(0, r.data.notifications.length - d.notifications.length).map((n) => n.userId)).toEqual(["u5"]);
  });
  it("moves tasks across columns and persists order", () => {
    const d = createSeedData();
    const t = d.tasks.find((x) => x.projectId === "p1" && x.status !== "review")!;
    const r = moveTask(d, t.id, "review", 0, c).data;
    const col = r.tasks.filter((x) => x.projectId === "p1" && x.status === "review").sort((a, b) => a.order - b.order);
    expect(col[0]!.id).toBe(t.id);
    expect(col.map((x) => x.order)).toEqual(col.map((_, i) => i));
  });
  it("keeps one running timer per user", () => {
    let d = startTimer(createSeedData(), "t1", c).data;
    d = startTimer(d, "t2", { ...c, now: "2026-12-17T10:30:00.000Z" }).data;
    expect(d.timers).toHaveLength(1);
    expect(d.tasks.find((t) => t.id === "t1")!.timeEntries.at(-1)!.minutes).toBe(30);
    d = stopTimer(d, "u1", { ...c, now: "2026-12-17T11:00:00.000Z" }).data;
    expect(d.timers).toHaveLength(0);
  });
  it("guards roles and removals", () => {
    const d = createSeedData();
    expect(changeRole(d, "u1", "member").error).toBeDefined();
    expect(removeMember(d, "u1", c).error).toBeDefined();
    const r = removeMember(d, "u3", c);
    expect(r.data.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(r.data.users).toHaveLength(5);
  });
  it("deleting a label strips it from tasks", () => {
    const r = deleteLabel(createSeedData(), "l1", c).data;
    expect(r.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
  });
});

describe("fuzzy", () => {
  it("matches subsequences and ranks substrings first", () => {
    expect(fuzzyScore("hrc", "Hero section copy")).not.toBeNull();
    expect(fuzzyScore("xyz", "Hero")).toBeNull();
    expect(fuzzyScore("her", "Hero")!).toBeGreaterThan(fuzzyScore("hro", "Hero")!);
  });
});

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import * as ops from "./ops";
import { filterTasks, groupMyTasks, paginate, parseFilters, serializeFilters, sortTasks, EMPTY_FILTERS } from "./filters";
import { completionByDay, dashboardKpis, memberReport, projectReport } from "./stats";
import { toCsv } from "./csv";
import { findMentions, isSafeUrl, parseMarkdown } from "./markdown";
import { validateImport, validateLabel, validateMember, validateProject, validateTaskInput } from "./validate";
import { parseStored } from "./storage";
import { fuzzyScore } from "./fuzzy";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-17T12:00:00")); });
afterEach(() => vi.useRealTimers());

describe("tasks", () => {
  it("creates with next number and notifies assignee", () => {
    const d = createSeedData();
    const r = ops.createTask(d, { projectId: "p1", title: " Hi ", assigneeId: "u2" }, "u1");
    expect(r.task!.number).toBe(13);
    expect(r.task!.title).toBe("Hi");
    expect(ops.taskCode(r.data, r.task!)).toBe("WEB-13");
    expect(r.data.notifications[0]!.userId).toBe("u2");
    expect(r.data.activity[0]!.type).toBe("task.created");
    expect(d.tasks.length).toBe(r.data.tasks.length - 1);
  });
  it("refuses archived project", () => {
    expect(ops.createTask(createSeedData(), { projectId: "p4", title: "x" }, "u1").task).toBeNull();
  });
  it("status change sets completedAt and spawns recurring copy", () => {
    const d = createSeedData();
    const t = d.tasks.find((x) => x.recurrence === "weekly")!;
    const n = ops.updateTask(d, t.id, { status: "done", dueDate: "2026-12-20" }, "u1");
    expect(n.tasks.find((x) => x.id === t.id)!.completedAt).not.toBeNull();
    expect(n.tasks.length).toBe(d.tasks.length + 1);
    const copy = n.tasks[n.tasks.length - 1]!;
    expect(copy.dueDate).toBe("2026-12-27");
    expect(copy.status).toBe("todo");
  });
  it("delete and restore", () => {
    const d = createSeedData();
    const r = ops.deleteTask(d, "t3", "u1");
    expect(r.data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(r.data.comments.some((c) => c.taskId === "t3")).toBe(false);
    const back = ops.restoreTask(r.data, r.removed!);
    expect(back.tasks.find((t) => t.id === "t3")).toEqual(d.tasks.find((t) => t.id === "t3"));
    expect(back.comments.filter((c) => c.taskId === "t3").length).toBe(2);
  });
  it("moveTask reorders column", () => {
    const d = createSeedData();
    const st = ops.STATUS_ORDER.find((s) => d.tasks.filter((t) => t.projectId === "p1" && t.status === s).length >= 3)!;
    const col = d.tasks.filter((t) => t.projectId === "p1" && t.status === st);
    const moved = ops.moveTask(d, col[0]!.id, st, 2, "u1");
    const ids = moved.tasks.filter((t) => t.projectId === "p1" && t.status === st).sort((a, b) => a.order - b.order).map((t) => t.id);
    expect(ids[2]).toBe(col[0]!.id);
  });
  it("subtasks reorder", () => {
    let d = ops.addSubtask(createSeedData(), "t2", "A");
    d = ops.addSubtask(d, "t2", "B");
    const [a] = d.tasks.find((t) => t.id === "t2")!.subtasks;
    d = ops.moveSubtask(d, "t2", a!.id, 1);
    expect(d.tasks.find((t) => t.id === "t2")!.subtasks.map((s) => s.title)).toEqual(["B", "A"]);
  });
});

describe("comments & mentions", () => {
  it("notifies mentioned users", () => {
    const d = ops.addComment(createSeedData(), "t3", "u2", "hi @Linh and @An Pham");
    const ids = d.notifications.filter((n) => n.message.includes("mentioned")).map((n) => n.userId);
    expect(ids).toContain("u1");
    expect(ids).toContain("u3");
  });
  it("only deletes own", () => {
    const d = createSeedData();
    expect(ops.deleteComment(d, "c1", "u1").removed).toBeNull();
    expect(ops.deleteComment(d, "c1", "u2").removed).not.toBeNull();
  });
});

describe("time", () => {
  it("one timer per user", () => {
    let d = ops.startTimer(createSeedData(), "t1", "u1");
    vi.setSystemTime(new Date("2026-12-17T12:30:00"));
    d = ops.startTimer(d, "t2", "u1");
    expect(d.timers!.length).toBe(1);
    expect(d.timers![0]!.taskId).toBe("t2");
    expect(d.tasks.find((t) => t.id === "t1")!.timeEntries.at(-1)!.minutes).toBe(30);
  });
});

describe("team", () => {
  it("guards", () => {
    const d = createSeedData();
    expect(ops.removeMember(d, "u1", "u1").error).toBeTruthy();
    expect(ops.removeMember(d, "u1", "u2").error).toBeTruthy(); // sole owner
    expect(ops.changeRole(d, "u1", "member", "u1").error).toBeTruthy();
    const r = ops.removeMember(d, "u3", "u1").data;
    expect(r.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
  });
  it("label delete strips tasks", () => {
    const d = ops.deleteLabel(createSeedData(), "l1", "u1");
    expect(d.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
  });
});

describe("filters", () => {
  const d = createSeedData();
  const ctx = { today: "2026-12-17", weekStartsOn: 1 as const, codeOf: (t: (typeof d.tasks)[number]) => ops.taskCode(d, t) };
  it("round-trips query string", () => {
    const f = { ...EMPTY_FILTERS, q: "a b", status: ["todo" as const], labels: ["l1", "l2"], due: "overdue" as const };
    expect(parseFilters(serializeFilters(f))).toEqual(f);
  });
  it("filters", () => {
    const over = filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, ctx);
    expect(over.every((t) => t.dueDate! < "2026-12-17" && t.status !== "done")).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, assignee: "none" }, ctx).every((t) => !t.assigneeId)).toBe(true);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, q: "web-1" }, ctx).length).toBeGreaterThan(0);
    expect(filterTasks(d.tasks, { ...EMPTY_FILTERS, due: "none" }, ctx).every((t) => !t.dueDate)).toBe(true);
  });
  it("sorts with nulls last and paginates", () => {
    const lk = { codeOf: ctx.codeOf, projectName: () => "", assigneeName: () => "", labelNames: () => "" };
    for (const dir of ["asc", "desc"] as const) {
      const s = sortTasks(d.tasks, { key: "due", dir }, lk);
      const firstNull = s.findIndex((t) => !t.dueDate);
      expect(s.slice(firstNull).every((t) => !t.dueDate)).toBe(true);
    }
    const p = paginate(d.tasks, 99, 20);
    expect(p.page).toBe(p.pages);
  });
  it("groups my tasks", () => {
    const g = groupMyTasks(d.tasks.filter((t) => t.assigneeId === "u1"), ctx);
    expect(g.overdue.every((t) => t.dueDate! < "2026-12-17")).toBe(true);
    expect(g.today.every((t) => t.dueDate === "2026-12-17")).toBe(true);
  });
});

describe("stats", () => {
  const d = createSeedData();
  it("kpis and chart", () => {
    const k = dashboardKpis(d, "2026-12-17", new Date("2026-12-17T12:00:00"));
    expect(k.activeProjects).toBe(3);
    expect(completionByDay(d.tasks, "2026-12-17").length).toBe(14);
  });
  it("reports", () => {
    const rows = projectReport(d, "2026-12-17");
    expect(rows.length).toBe(4);
    expect(projectReport(d, "2026-12-17", "p1").length).toBe(1);
    expect(memberReport(d, new Date("2026-12-17T12:00:00")).length).toBe(6);
  });
  it("csv escaping", () => {
    expect(toCsv([["a,b", 'q"x', "l1\nl2", "ok"]])).toBe('"a,b","q""x","l1\nl2",ok');
  });
});

describe("markdown", () => {
  it("renders subset", () => {
    const t = parseMarkdown("**b** *i* `c`\n[x](https://a.com)", []);
    expect(t.map((x) => x.type)).toEqual(["bold", "text", "italic", "text", "code", "br", "link"]);
  });
  it("blocks javascript links and keeps html as text", () => {
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeUrl(" JaVa\tScript:alert(1)")).toBe(false);
    const t = parseMarkdown("[x](javascript:alert(1)) <b>hi</b>", []);
    expect(t.some((x) => x.type === "link")).toBe(false);
    expect(JSON.stringify(t)).toContain("<b>hi</b>");
  });
  it("mentions", () => {
    const users = createSeedData().users;
    expect(findMentions("hey @Linh, and @bao le!", users).sort()).toEqual(["u1", "u4"]);
    expect(parseMarkdown("@Linh hi", ["Linh Tran"])[0]).toEqual({ type: "mention", name: "Linh" });
  });
});

describe("validation", () => {
  const d = createSeedData();
  it("project", () => {
    expect(validateProject({ name: "", key: "a" }, d.projects)).toEqual({ name: expect.any(String), key: expect.any(String) });
    expect(validateProject({ name: "x", key: "WEB" }, d.projects).key).toMatch(/used/);
    expect(validateProject({ name: "x", key: "WEB" }, d.projects, "p1")).toEqual({});
  });
  it("task/label/member", () => {
    expect(validateTaskInput({ title: "a".repeat(121), projectId: "", estimateHours: 0.3 })).toHaveProperty("estimateHours");
    expect(validateLabel("BUG", "#ef4444", d.labels).name).toBeTruthy();
    expect(validateLabel("x".repeat(25), "#ef4444", d.labels).name).toBeTruthy();
    expect(validateMember({ name: "a", email: "LINH@teamdesk.dev" }, d.users).email).toBeTruthy();
    expect(validateMember({ name: "a", email: "bad" }, d.users).email).toBeTruthy();
  });
  it("import", () => {
    expect(validateImport(JSON.parse(JSON.stringify(d))).ok).toBe(true);
    expect(validateImport(null).ok).toBe(false);
    expect(validateImport({ ...d, version: 2 }).errors[0]).toMatch(/version/);
    expect(validateImport({ ...d, tasks: [{ id: "x" }] }).ok).toBe(false);
  });
  it("corrupt storage falls back", () => {
    expect(parseStored("{nope").corrupt).toBe(true);
    expect(parseStored(null).corrupt).toBe(false);
    expect(parseStored(JSON.stringify({ version: 9 })).corrupt).toBe(true);
  });
  it("fuzzy", () => {
    expect(fuzzyScore("hrc", "Hero section copy")).toBeGreaterThan(0);
    expect(fuzzyScore("zzz", "Hero")).toBe(-1);
  });
});

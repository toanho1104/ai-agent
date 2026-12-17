import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import * as A from "./actions";
import { toCsv } from "./csv";
import { applyFilters, EMPTY_FILTERS, parseFilters, serializeFilters, sortTasks } from "./filters";
import { fuzzyScore } from "./fuzzy";
import { findMentions, parseMarkdown } from "./markdown";
import { completionsPerDay, kpis, projectStats } from "./stats";
import { validateAppData } from "./validate";

const c = { now: new Date("2026-12-17T10:00:00Z") };
const seed = createSeedData;

describe("csv", () => {
  it("escapes", () => expect(toCsv([["a,b", 'q"x', "l1\nl2", 3]])).toBe('"a,b","q""x","l1\nl2",3'));
});

describe("filters", () => {
  const d = seed();
  const ctx = { projects: d.projects, today: "2026-12-17", weekStartsOn: 1 as const };
  it("round-trips the query string", () => {
    const f = { ...EMPTY_FILTERS, q: "nav", status: ["todo" as const, "done" as const], assignee: "none", due: "overdue" as const };
    expect(parseFilters(serializeFilters(f))).toEqual(f);
    expect(parseFilters(new URLSearchParams("status=bogus&due=x"))).toEqual(EMPTY_FILTERS);
  });
  it("filters", () => {
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, project: "p4" }, ctx)).toHaveLength(4);
    expect(applyFilters(d.tasks, { ...EMPTY_FILTERS, q: "WEB-3" }, ctx).map((t) => t.id)).toContain("t3");
    for (const t of applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "overdue" }, ctx)) expect(t.dueDate! < "2026-12-17" && t.status !== "done").toBe(true);
    for (const t of applyFilters(d.tasks, { ...EMPTY_FILTERS, assignee: "none" }, ctx)) expect(t.assigneeId).toBeNull();
    for (const t of applyFilters(d.tasks, { ...EMPTY_FILTERS, due: "week" }, ctx)) expect(t.dueDate! >= "2026-12-14" && t.dueDate! <= "2026-12-20").toBe(true);
  });
  it("sorts with empty due last", () => {
    for (const dir of ["asc", "desc"] as const) {
      const s = sortTasks(d.tasks, "due", dir, d);
      expect(s.at(-1)!.dueDate).toBeNull();
    }
    const asc = sortTasks(d.tasks, "title", "asc", d);
    expect(asc[0]!.title <= asc[1]!.title.toString()).toBe(true);
  });
});

describe("markdown", () => {
  const users = seed().users;
  it("parses subset", () => {
    expect(parseMarkdown("**b** *i* `c`")).toEqual([{ t: "bold", c: [{ t: "text", v: "b" }] }, { t: "text", v: " " }, { t: "italic", c: [{ t: "text", v: "i" }] }, { t: "text", v: " " }, { t: "code", v: "c" }]);
  });
  it("never renders javascript: links and keeps html as text", () => {
    const out = parseMarkdown("[x](javascript:alert(1)) <img src=x onerror=1>");
    expect(out.some((t) => t.t === "link")).toBe(false);
    expect(parseMarkdown("[ok](https://a.dev)")[0]).toEqual({ t: "link", href: "https://a.dev", v: "ok" });
    expect(out.map((t) => ("v" in t ? t.v : "")).join("")).toContain("<img");
  });
  it("mentions", () => {
    expect(parseMarkdown("hi @Linh Tran!", users)).toContainEqual({ t: "mention", v: "@Linh Tran" });
    expect(findMentions("@Linh and @An", users).map((u) => u.id)).toEqual(["u1", "u3"]);
    expect(findMentions("@Lin", users)).toEqual([]);
  });
  it("line breaks", () => expect(parseMarkdown("a\nb")).toContainEqual({ t: "br" }));
});

describe("stats", () => {
  const d = seed();
  it("kpis and chart", () => {
    const k = kpis(d.tasks, d.projects, "2026-12-17");
    expect(k.activeProjects).toBe(3);
    expect(k.open).toBe(d.tasks.filter((t) => t.status !== "done").length);
    const ch = completionsPerDay(d.tasks, "2026-12-17", 14);
    expect(ch).toHaveLength(14);
    expect(ch.at(-1)!.date).toBe("2026-12-17");
    expect(projectStats(d.projects, d.tasks, "2026-12-17")[0]!.total).toBe(12);
  });
});

describe("fuzzy", () => {
  it("matches", () => {
    expect(fuzzyScore("rprt", "Go to Reports")).toBeGreaterThan(0);
    expect(fuzzyScore("zzz", "Reports")).toBe(-1);
    expect(fuzzyScore("rep", "Reports")).toBeGreaterThan(fuzzyScore("rep", "Go to Reports"));
  });
});

describe("validateAppData", () => {
  it("accepts seed and rejects junk", () => {
    expect(validateAppData(JSON.parse(JSON.stringify(seed()))).ok).toBe(true);
    expect(validateAppData(null).ok).toBe(false);
    expect(validateAppData({ ...seed(), version: 2 }).ok).toBe(false);
    const bad = validateAppData({ ...seed(), tasks: "x" });
    expect(!bad.ok && bad.errors[0]).toMatch(/tasks/);
  });
});

describe("task actions", () => {
  it("creates with next number, logs and notifies assignee", () => {
    const d = seed();
    const { data, task } = A.createTask(d, { projectId: "p1", title: " New ", assigneeId: "u2" }, c);
    expect(task.number).toBe(13);
    expect(task.title).toBe("New");
    expect(data.activity[0]!.type).toBe("task.created");
    expect(data.notifications[0]).toMatchObject({ userId: "u2", href: `/tasks/${task.id}` });
    expect(A.createTask(d, { projectId: "p1", title: "x", assigneeId: "u1" }, c).data.notifications).toHaveLength(3);
  });
  it("validates", () => {
    const d = seed();
    expect(A.validateTask(d, { title: "", projectId: "p1" }).title).toBeTruthy();
    expect(A.validateTask(d, { title: "x".repeat(121), projectId: "p1" }).title).toBeTruthy();
    expect(A.validateTask(d, { title: "x", projectId: "p1", assigneeId: "u4" }).assigneeId).toBeTruthy();
    expect(A.validateTask(d, { title: "x", projectId: "p1", estimateHours: 0.3 }).estimateHours).toBeTruthy();
    expect(A.validateTask(d, { title: "x", projectId: "p1", estimateHours: 1.5 })).toEqual({});
  });
  it("recurring task spawns a copy on done", () => {
    const d = seed();
    const t = d.tasks.find((x) => x.recurrence === "weekly")!;
    const withSub = A.updateTask(d, t.id, { status: "in_progress", dueDate: "2026-12-20", subtasks: [{ id: "s", title: "a", done: true }] }, c);
    const out = A.updateTask(withSub, t.id, { status: "done" }, c);
    const copy = out.tasks.at(-1)!;
    expect(out.tasks).toHaveLength(d.tasks.length + 1);
    expect(copy).toMatchObject({ status: "todo", dueDate: "2026-12-27", timeEntries: [], completedAt: null });
    expect(copy.subtasks.every((s) => !s.done)).toBe(true);
    expect(out.tasks.find((x) => x.id === t.id)!.completedAt).not.toBeNull();
  });
  it("delete + restore round-trips", () => {
    const d = seed();
    const { data, removed } = A.deleteTask(d, "t3", c);
    expect(data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(data.comments.some((x) => x.taskId === "t3")).toBe(false);
    const back = A.restoreTask(data, removed!);
    expect(back.tasks.find((t) => t.id === "t3")).toEqual(d.tasks.find((t) => t.id === "t3"));
    expect(back.comments.filter((x) => x.taskId === "t3")).toHaveLength(2);
  });
  it("moves within and across columns, persisting order", () => {
    const d = seed();
    const col = (x: typeof d, s: string) => x.tasks.filter((t) => t.projectId === "p1" && t.status === s).sort((a, b) => a.order - b.order).map((t) => t.id);
    const first = col(d, "in_progress");
    expect(first.length).toBeGreaterThan(1);
    const out = A.moveTask(d, first[0]!, "in_progress", first.length - 1, c);
    expect(col(out, "in_progress").at(-1)).toBe(first[0]);
    const out2 = A.moveTask(d, first[0]!, "done", 0, c);
    expect(col(out2, "done")[0]).toBe(first[0]);
    expect(out2.tasks.find((t) => t.id === first[0])!.status).toBe("done");
  });
  it("comments notify mentions", () => {
    const d = A.addComment(seed(), "t1", "hey @An Pham and @Linh", c);
    expect(d.notifications.filter((n) => n.message.includes("mentioned") && n.at === c.now.toISOString()).map((n) => n.userId)).toEqual(["u3"]);
  });
  it("one timer per user", () => {
    let d = A.startTimer(seed(), "t1", c);
    d = A.startTimer(d, "t2", { now: new Date("2026-12-17T10:30:00Z") });
    expect(d.timers).toHaveLength(1);
    expect(d.timers![0]!.taskId).toBe("t2");
    expect(d.tasks.find((t) => t.id === "t1")!.timeEntries.at(-1)!.minutes).toBe(30);
  });
});

describe("projects, team, labels", () => {
  const d = seed();
  it("validates project key", () => {
    const i = { name: "A", key: "WEB", description: "", color: "#4f46e5", memberIds: [] };
    expect(A.validateProject(d, i).key).toMatch(/used/);
    expect(A.validateProject(d, i, "p1").key).toBeUndefined();
    expect(A.validateProject(d, { ...i, key: "w" }).key).toBeTruthy();
    expect(A.validateProject(d, { ...i, name: "x".repeat(61), key: "ZZ" }).name).toBeTruthy();
  });
  it("team rules", () => {
    expect(A.removeMember(d, "u1", c)).toBe(d); // current user
    expect(A.setRole(d, "u1", "member", c)).toBe(d); // last owner
    const out = A.removeMember(d, "u3", c);
    expect(out.users.some((u) => u.id === "u3")).toBe(false);
    expect(out.tasks.every((t) => t.assigneeId !== "u3")).toBe(true);
    expect(A.validateMember(d, { name: "x", email: "LINH@teamdesk.dev" }).email).toMatch(/used/);
    expect(A.validateMember(d, { name: "x", email: "nope" }).email).toBeTruthy();
  });
  it("labels", () => {
    expect(A.validateLabel(d, "BUG")).toMatch(/exists/);
    expect(A.validateLabel(d, "bug", "l1")).toBeNull();
    expect(A.validateLabel(d, "x".repeat(25))).toBeTruthy();
    const out = A.deleteLabel(d, "l1", c);
    expect(out.tasks.every((t) => !t.labelIds.includes("l1"))).toBe(true);
    expect(A.labelUsage(d, "l1")).toBeGreaterThan(0);
  });
});

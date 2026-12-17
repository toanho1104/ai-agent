import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import * as M from "./mutations";

const c = (actorId = "u1"): M.Ctx => ({ now: new Date("2026-12-17T10:00:00Z"), actorId });
const seed = () => createSeedData();

describe("tasks", () => {
  it("numbers tasks per project and logs activity", () => {
    const d = seed();
    const max = Math.max(...d.tasks.filter((t) => t.projectId === "p1").map((t) => t.number));
    const { data, task } = M.createTask(d, { projectId: "p1", title: "X" }, c());
    expect(task.number).toBe(max + 1);
    expect(data.activity[0]!.type).toBe("task.created");
  });
  it("notifies the assignee only when assigned by someone else", () => {
    const d = seed();
    const a = M.createTask(d, { projectId: "p1", title: "X", assigneeId: "u2" }, c("u1")).data;
    expect(a.notifications[0]).toMatchObject({ userId: "u2", read: false });
    const b = M.createTask(d, { projectId: "p1", title: "X", assigneeId: "u1" }, c("u1")).data;
    expect(b.notifications.length).toBe(d.notifications.length);
    const e = M.updateTask(d, "t1", { assigneeId: "u3" }, c("u1"));
    expect(e.notifications[0]!.userId).toBe("u3");
  });
  it("completing a recurring task creates the next copy", () => {
    const d = seed();
    const t = d.tasks.find((x) => x.recurrence === "weekly")!;
    const before = d.tasks.length;
    const n = M.updateTask({ ...d, tasks: d.tasks.map((x) => (x.id === t.id ? { ...x, status: "todo", dueDate: "2026-12-17" } : x)) }, t.id, { status: "done" }, c());
    expect(n.tasks.length).toBe(before + 1);
    const copy = n.tasks[n.tasks.length - 1]!;
    expect(copy).toMatchObject({ status: "todo", dueDate: "2026-12-24", recurrence: "weekly" });
    expect(n.tasks.find((x) => x.id === t.id)!.completedAt).not.toBeNull();
  });
  it("non-recurring completion makes no copy", () => {
    const d = seed();
    const n = M.updateTask(d, "t1", { status: "done" }, c());
    expect(n.tasks.length).toBe(d.tasks.length);
  });
  it("delete and restore", () => {
    const d = seed();
    const r = M.deleteTask(d, "t3", c());
    expect(r.data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(r.data.comments.some((x) => x.taskId === "t3")).toBe(false);
    const back = M.restoreTask(r.data, r.removed!);
    expect(back.tasks.find((t) => t.id === "t3")).toBeDefined();
    expect(back.comments.filter((x) => x.taskId === "t3")).toHaveLength(2);
  });
  it("moves within and across columns", () => {
    const d = seed();
    const st = (["todo", "in_progress", "review", "done"] as const).find((s) => d.tasks.filter((t) => t.projectId === "p1" && t.status === s).length >= 3)!;
    const col = d.tasks.filter((t) => t.projectId === "p1" && t.status === st).sort((a, b) => a.order - b.order);
    const first = col[0]!;
    const n = M.moveTask(d, first.id, st, 2, c());
    const after = n.tasks.filter((t) => t.projectId === "p1" && t.status === st).sort((a, b) => a.order - b.order);
    expect(after[2]!.id).toBe(first.id);
    const other = st === "review" ? "todo" : "review";
    const m = M.moveTask(d, first.id, other, 0, c());
    expect(m.tasks.find((t) => t.id === first.id)!.status).toBe(other);
    expect(m.tasks.filter((t) => t.projectId === "p1" && t.status === other).sort((a, b) => a.order - b.order)[0]!.id).toBe(first.id);
  });
});

describe("subtasks and comments", () => {
  it("add, toggle, reorder, delete+undo", () => {
    let d = M.addSubtask(seed(), "t2", "one");
    d = M.addSubtask(d, "t2", "two");
    const [a, b] = d.tasks.find((t) => t.id === "t2")!.subtasks;
    d = M.moveSubtask(d, "t2", b!.id, -1);
    expect(d.tasks.find((t) => t.id === "t2")!.subtasks[0]!.id).toBe(b!.id);
    d = M.updateSubtask(d, "t2", a!.id, { done: true });
    const r = M.removeSubtask(d, "t2", a!.id);
    expect(r.data.tasks.find((t) => t.id === "t2")!.subtasks).toHaveLength(1);
    const back = M.insertSubtask(r.data, "t2", r.subtask!, r.index);
    expect(back.tasks.find((t) => t.id === "t2")!.subtasks[r.index]!.id).toBe(a!.id);
  });
  it("comment mentions notify members except the author", () => {
    const d = M.addComment(seed(), "t1", "hey @Minh and @Linh", c("u1"));
    const mine = d.notifications.slice(0, d.notifications.length - 3);
    expect(mine.map((n) => n.userId)).toEqual(["u2"]);
    expect(d.activity[0]!.type).toBe("comment.created");
  });
  it("delete comment and undo", () => {
    const r = M.deleteComment(seed(), "c1");
    expect(r.data.comments.find((x) => x.id === "c1")).toBeUndefined();
    expect(M.restoreComment(r.data, r.comment!).comments.find((x) => x.id === "c1")).toBeDefined();
  });
});

describe("timers", () => {
  it("one timer per user; starting another logs the first", () => {
    const t0 = new Date("2026-12-17T10:00:00Z");
    let d = M.startTimer(seed(), "u1", "t1", t0);
    d = M.startTimer(d, "u1", "t2", new Date("2026-12-17T10:30:00Z"));
    expect(d.timers).toHaveLength(1);
    expect(d.timers![0]!.taskId).toBe("t2");
    expect(d.tasks.find((t) => t.id === "t1")!.timeEntries.some((e) => e.minutes === 30 && e.userId === "u1")).toBe(true);
    d = M.stopTimer(d, "u1", new Date("2026-12-17T11:00:00Z"));
    expect(d.timers).toHaveLength(0);
  });
});

describe("projects, labels, team", () => {
  it("validates projects", () => {
    const d = seed();
    const base = { name: "N", key: "ABC", description: "", color: "#4f46e5", memberIds: [] };
    expect(M.validateProject(d, base)).toEqual({});
    expect(M.validateProject(d, { ...base, name: " " }).name).toBeDefined();
    expect(M.validateProject(d, { ...base, name: "x".repeat(61) }).name).toBeDefined();
    expect(M.validateProject(d, { ...base, key: "A" }).key).toBeDefined();
    expect(M.validateProject(d, { ...base, key: "abc" }).key).toBeDefined();
    expect(M.validateProject(d, { ...base, key: "WEB" }).key).toMatch(/already/);
    expect(M.validateProject(d, { ...base, key: "WEB" }, "p1").key).toBeUndefined();
    expect(M.validateProject(d, { ...base, color: "#000000" }).color).toBeDefined();
  });
  it("archives", () => {
    const d = M.setProjectArchived(seed(), "p1", true, c());
    expect(d.projects[0]!.status).toBe("archived");
  });
  it("labels are unique case-insensitively and deletion strips tasks", () => {
    const d = seed();
    expect(M.validateLabelName(d, "BUG")).toMatch(/exists/);
    expect(M.validateLabelName(d, "bug", "l1")).toBeNull();
    expect(M.validateLabelName(d, "x".repeat(25))).toBeDefined();
    expect(M.validateLabelName(d, " ")).toBeDefined();
    const n = M.labelUsage(d, "l1");
    expect(n).toBeGreaterThan(0);
    const r = M.deleteLabel(d, "l1", c());
    expect(r.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
  });
  it("member rules", () => {
    const d = seed();
    expect(M.validateMember(d, { name: "A", email: "linh@teamdesk.dev" }).email).toBeDefined();
    expect(M.validateMember(d, { name: "A", email: "LINH@teamdesk.dev" }).email).toBeDefined();
    expect(M.validateMember(d, { name: "A", email: "nope" }).email).toBeDefined();
    expect(M.validateMember(d, { name: "A", email: "new@x.io" })).toEqual({});
    expect(M.changeRole(d, "u1", "member", c())).toBeNull();
    expect(M.removeMember(d, "u1", c("u1"))).toBeNull();
    const r = M.removeMember(d, "u3", c("u1"))!;
    expect(r.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(r.users.find((u) => u.id === "u3")).toBeUndefined();
    expect(r.projects.every((p) => !p.memberIds.includes("u3"))).toBe(true);
  });
});

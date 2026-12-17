import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedData } from "@/data/seed";
import * as A from "./actions";
import type { AppData } from "./types";

let d: AppData;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 17, 12, 0, 0));
  d = createSeedData();
});
afterEach(() => vi.useRealTimers());

const task = (data: AppData, id: string) => data.tasks.find((t) => t.id === id)!;

describe("tasks", () => {
  it("creates tasks with per-project numbers, activity and assignment notification", () => {
    const next = A.createTask(d, { projectId: "p1", title: " New ", assigneeId: "u2" }, "u1", "tx");
    const t = task(next, "tx");
    expect(t.number).toBe(13);
    expect(t.title).toBe("New");
    expect(next.activity[0]!.type).toBe("task.created");
    expect(next.notifications[0]).toMatchObject({ userId: "u2", read: false, href: "/tasks/tx" });
    expect(A.createTask(next, { projectId: "p3", title: "x" }, "u1", "ty").tasks.find((x) => x.id === "ty")!.number).toBe(11);
  });
  it("does not notify when self-assigning and refuses archived projects", () => {
    expect(A.createTask(d, { projectId: "p1", title: "x", assigneeId: "u1" }, "u1").notifications).toHaveLength(3);
    expect(A.createTask(d, { projectId: "p4", title: "x" }, "u1").tasks).toHaveLength(38);
  });
  it("tracks status changes and completion", () => {
    const next = A.updateTask(d, "t1", { status: "done" }, "u1");
    expect(task(next, "t1").completedAt).toBe(new Date(2026, 11, 17, 12).toISOString());
    expect(next.activity[0]!.type).toBe("task.status");
    const back = A.updateTask(next, "t1", { status: "todo" }, "u1");
    expect(task(back, "t1").completedAt).toBeNull();
  });
  it("creates a recurring copy exactly once when completed", () => {
    const base = A.updateTask(d, "t1", { recurrence: "daily", dueDate: "2026-12-20", status: "todo", subtasks: [{ id: "s", title: "a", done: true }] }, "u1");
    const done = A.updateTask(base, "t1", { status: "done" }, "u1");
    expect(done.tasks).toHaveLength(39);
    const copy = done.tasks[done.tasks.length - 1]!;
    expect(copy).toMatchObject({ status: "todo", dueDate: "2026-12-21", recurrence: "daily", number: 13 });
    expect(copy.subtasks[0]!.done).toBe(false);
    expect(A.updateTask(done, "t1", { title: "renamed" }, "u1").tasks).toHaveLength(39);
  });
  it("uses today for recurring tasks without a due date", () => {
    const base = A.updateTask(d, "t1", { recurrence: "weekly", dueDate: null, status: "todo" }, "u1");
    const done = A.updateTask(base, "t1", { status: "done" }, "u1");
    expect(done.tasks[done.tasks.length - 1]!.dueDate).toBe("2026-12-24");
  });
  it("moves tasks within and between columns", () => {
    const p1 = A.createTask(A.createTask(d, { projectId: "p1", title: "A", status: "todo" }, "u1", "ta"), { projectId: "p1", title: "B", status: "todo" }, "u1", "tb");
    const m = A.moveTask(p1, "tb", "todo", "ta", "u1");
    const col = m.tasks.filter((t) => t.projectId === "p1" && t.status === "todo").sort((a, b) => a.order - b.order).map((t) => t.id);
    expect(col.indexOf("tb")).toBeLessThan(col.indexOf("ta"));
    const m2 = A.moveTask(m, "ta", "review", null, "u1");
    expect(task(m2, "ta").status).toBe("review");
    const m3 = A.moveTask(m2, "tb", "review", "ta", "u1");
    const rev = m3.tasks.filter((t) => t.projectId === "p1" && t.status === "review").sort((a, b) => a.order - b.order).map((t) => t.id);
    expect(rev.slice(-2)).toEqual(["tb", "ta"]);
    expect(new Set(rev.map((id) => task(m3, id).order)).size).toBe(rev.length);
  });
  it("deletes and restores a task with its comments", () => {
    const t = task(d, "t3");
    const comments = d.comments.filter((c) => c.taskId === "t3");
    const del = A.deleteTask(d, "t3", "u1");
    expect(del.tasks.find((x) => x.id === "t3")).toBeUndefined();
    expect(del.comments.filter((c) => c.taskId === "t3")).toHaveLength(0);
    const back = A.restoreTask(del, t, comments);
    expect(task(back, "t3")).toEqual(t);
    expect(back.comments.filter((c) => c.taskId === "t3")).toHaveLength(2);
    expect(A.restoreTask(back, t, comments).tasks).toHaveLength(38);
  });
  it("bulk updates", () => {
    const m = A.bulkAddLabel(A.bulkUpdate(d, ["t1", "t2"], { status: "review" }, "u1"), ["t1", "t2"], "l6", "u1");
    expect(task(m, "t1").status).toBe("review");
    expect(task(m, "t2").labelIds).toContain("l6");
  });
});

describe("subtasks and comments", () => {
  it("adds, toggles, reorders, deletes and restores subtasks", () => {
    let m = A.addSubtask(d, "t2", "One", "s1");
    m = A.addSubtask(m, "t2", "Two", "s2");
    m = A.toggleSubtask(m, "t2", "s1");
    m = A.moveSubtask(m, "t2", "s2", -1);
    expect(task(m, "t2").subtasks.map((s) => s.id)).toEqual(["s2", "s1"]);
    expect(task(m, "t2").subtasks[1]!.done).toBe(true);
    m = A.renameSubtask(m, "t2", "s1", "Uno");
    const removed = task(m, "t2").subtasks[1]!;
    m = A.deleteSubtask(m, "t2", "s1");
    expect(task(m, "t2").subtasks).toHaveLength(1);
    m = A.insertSubtask(m, "t2", removed, 1);
    expect(task(m, "t2").subtasks[1]).toEqual({ id: "s1", title: "Uno", done: true });
    expect(A.addSubtask(d, "t2", "  ")).toBe(d);
  });
  it("adds comments with mentions and restores deleted ones", () => {
    const m = A.addComment(d, "t3", "u2", "Ping @Chi and @Minh and **bold**", "cx");
    expect(m.comments.at(-1)!.id).toBe("cx");
    expect(m.notifications.filter((n) => n.userId === "u5")).toHaveLength(1);
    expect(m.notifications.some((n) => n.userId === "u2" && n.message.includes("mentioned"))).toBe(false);
    expect(m.activity[0]!.type).toBe("comment.created");
    const c = m.comments.find((x) => x.id === "cx")!;
    const del = A.deleteComment(m, "cx");
    expect(del.comments.find((x) => x.id === "cx")).toBeUndefined();
    expect(A.restoreComment(del, c).comments.find((x) => x.id === "cx")).toEqual(c);
    expect(A.addComment(d, "t3", "u1", "   ")).toBe(d);
  });
});

describe("projects, members, labels", () => {
  it("creates, edits and archives projects", () => {
    let m = A.createProject(d, { name: "New", key: "NEW", description: "", color: "#10b981", memberIds: ["u1"] }, "u1", "pn");
    expect(m.projects.at(-1)!.status).toBe("active");
    m = A.updateProject(m, "p1", { name: "Web", key: "WEB", description: "", color: "#4f46e5", memberIds: ["u1"] }, "u1");
    expect(task(m, "t3").assigneeId === "u2" || task(m, "t3").assigneeId === null).toBe(true);
    expect(m.tasks.filter((t) => t.projectId === "p1").every((t) => t.assigneeId === null || t.assigneeId === "u1")).toBe(true);
    m = A.setProjectArchived(m, "p1", true, "u1");
    expect(m.projects.find((p) => p.id === "p1")!.status).toBe("archived");
    expect(A.createTask(m, { projectId: "p1", title: "x" }, "u1").tasks).toHaveLength(m.tasks.length);
  });
  it("adds and removes members, unassigning their tasks", () => {
    const m = A.addMember(d, { name: "Eve", email: "eve@x.io", role: "member" }, "u1", "ue");
    expect(m.users.at(-1)).toMatchObject({ id: "ue", role: "member" });
    const r = A.removeMember(m, "u3", "u1");
    expect(r.users.find((u) => u.id === "u3")).toBeUndefined();
    expect(r.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(r.projects.every((p) => !p.memberIds.includes("u3"))).toBe(true);
    expect(A.countAssigned(d, "u3")).toBeGreaterThan(0);
    expect(A.changeRole(d, "u3", "admin", "u1").users.find((u) => u.id === "u3")!.role).toBe("admin");
  });
  it("manages labels", () => {
    const used = A.labelUsage(d, "l1");
    expect(used).toBeGreaterThan(0);
    const m = A.deleteLabel(d, "l1", "u1");
    expect(m.labels.find((l) => l.id === "l1")).toBeUndefined();
    expect(m.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
    const r = A.updateLabel(A.createLabel(d, " new ", "#ef4444", "u1", "lx"), "lx", "renamed", "#10b981", "u1");
    expect(r.labels.find((l) => l.id === "lx")).toEqual({ id: "lx", name: "renamed", color: "#10b981" });
  });
});

describe("time tracking", () => {
  it("runs one timer per user and logs elapsed minutes", () => {
    let m = A.startTimer(d, "u1", "t1");
    expect(m.timers!.u1!.taskId).toBe("t1");
    vi.setSystemTime(new Date(2026, 11, 17, 12, 25, 0));
    const before = task(m, "t1").timeEntries.length;
    m = A.startTimer(m, "u1", "t2");
    expect(Object.keys(m.timers!)).toEqual(["u1"]);
    expect(m.timers!.u1!.taskId).toBe("t2");
    expect(task(m, "t1").timeEntries).toHaveLength(before + 1);
    expect(task(m, "t1").timeEntries.at(-1)!.minutes).toBe(25);
    vi.setSystemTime(new Date(2026, 11, 17, 12, 25, 10));
    m = A.stopTimer(m, "u1");
    expect(m.timers).toEqual({});
    expect(task(m, "t2").timeEntries.at(-1)!.minutes).toBe(1);
    expect(A.stopTimer(m, "u1")).toBe(m);
  });
  it("adds manual entries", () => {
    const m = A.addTimeEntry(d, "t1", "u1", { minutes: 45, date: "2026-12-10", note: " fix " });
    expect(task(m, "t1").timeEntries.at(-1)).toMatchObject({ minutes: 45, note: "fix", userId: "u1" });
    const e = task(m, "t1").timeEntries.at(-1)!;
    expect(task(A.deleteTimeEntry(m, "t1", e.id), "t1").timeEntries.find((x) => x.id === e.id)).toBeUndefined();
  });
});

describe("notifications and settings", () => {
  it("marks read", () => {
    expect(A.markRead(d, "n1").notifications.find((n) => n.id === "n1")!.read).toBe(true);
    expect(A.markAllRead(d, "u1").notifications.every((n) => n.read)).toBe(true);
    expect(A.updateSettings(d, { theme: "dark" }).settings.theme).toBe("dark");
    expect(A.updateUserProfile(d, "u1", { name: "L" }).users[0]!.name).toBe("L");
  });
});

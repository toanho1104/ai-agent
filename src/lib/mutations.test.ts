import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { setNow } from "./clock";
import * as m from "./mutations";
import { taskCode } from "./selectors";
import type { AppData } from "./types";

let d: AppData;
beforeEach(() => { setNow(new Date("2026-12-17T10:00:00Z")); d = createSeedData(); });
afterEach(() => setNow(null));
const as = (data: AppData, id: string): AppData => ({ ...data, settings: { ...data.settings, currentUserId: id } });
const last = <T,>(a: T[]) => a[a.length - 1]!;

describe("createTask", () => {
  it("numbers per project, logs activity, defaults", () => {
    const r = m.createTask(d, { projectId: "p1", title: "New" });
    expect(r.task.number).toBe(13);
    expect(taskCode(r.data, r.task)).toBe("WEB-13");
    expect(r.task).toMatchObject({ status: "todo", priority: "medium", labelIds: [], recurrence: "none", completedAt: null });
    expect(last(r.data.activity)).toMatchObject({ type: "task.created", message: "Linh Tran created WEB-13", taskId: r.task.id });
    expect(d.tasks).toHaveLength(r.data.tasks.length - 1);
  });
  it("notifies assignee unless self", () => {
    const a = m.createTask(d, { projectId: "p1", title: "x", assigneeId: "u2" }).data;
    expect(last(a.notifications)).toMatchObject({ userId: "u2", message: "Linh Tran assigned you WEB-13" });
    const b = m.createTask(d, { projectId: "p1", title: "x", assigneeId: "u1" }).data;
    expect(b.notifications).toHaveLength(d.notifications.length);
  });
});

describe("updateTask", () => {
  it("patches, logs, notifies on reassignment", () => {
    const r = m.updateTask(d, "t1", { title: "Renamed", assigneeId: "u3" });
    expect(r.tasks[0]!.title).toBe("Renamed");
    expect(last(r.activity).type).toBe("task.updated");
    expect(last(r.notifications).userId).toBe("u3");
  });
  it("status change logs task.status and sets completedAt", () => {
    const r = m.updateTask(d, "t1", { status: "done" });
    expect(last(r.activity)).toMatchObject({ type: "task.status", message: "Linh Tran moved WEB-1 to Done" });
    expect(r.tasks[0]!.completedAt).toBe("2026-12-17T10:00:00.000Z");
    expect(m.updateTask(r, "t1", { status: "todo" }).tasks[0]!.completedAt).toBeNull();
  });
  it("done on a recurring task creates the next copy", () => {
    const base = m.updateTask(d, "t1", { recurrence: "monthly", dueDate: "2027-01-31", status: "todo" });
    const r = m.updateTask(base, "t1", { status: "done" });
    expect(r.tasks).toHaveLength(d.tasks.length + 1);
    const copy = last(r.tasks);
    expect(copy).toMatchObject({ projectId: "p1", number: 13, status: "todo", dueDate: "2027-02-28", timeEntries: [], title: d.tasks[0]!.title });
    expect(copy.id).not.toBe("t1");
    expect(last(r.activity).type).toBe("task.created");
  });
  it("no recurrence copy unless transitioning to done", () => {
    const done = m.updateTask(d, "t1", { recurrence: "weekly", status: "done" });
    const n = done.tasks.length;
    expect(m.updateTask(done, "t1", { status: "done", title: "x" }).tasks).toHaveLength(n);
    expect(m.updateTask(done, "t1", { priority: "high" }).tasks).toHaveLength(n);
  });
  it("ignores unknown ids", () => expect(m.updateTask(d, "nope", { title: "x" })).toBe(d));
});

describe("moveTask", () => {
  it("renumbers order in the target column", () => {
    let r = m.updateTask(d, "t2", { status: "todo" });
    r = m.moveTask(r, "t1", "todo", 0);
    const col = r.tasks.filter((t) => t.projectId === "p1" && t.status === "todo").sort((a, b) => a.order - b.order);
    expect(col[0]!.id).toBe("t1");
    expect(col.map((t) => t.order)).toEqual(col.map((_, i) => i));
  });
  it("changing column logs status and index clamps", () => {
    const r = m.moveTask(d, "t1", "review", 99);
    expect(r.tasks[0]!.status).toBe("review");
    expect(r.activity.length).toBe(d.activity.length + 1);
  });
});

describe("delete and restore", () => {
  it("removes task + comments and restores them", () => {
    const { data, restore } = m.deleteTask(d, "t3");
    expect(data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(data.comments.filter((c) => c.taskId === "t3")).toHaveLength(0);
    expect(last(data.activity)).toMatchObject({ type: "task.deleted", message: "Linh Tran deleted WEB-3" });
    const back = restore(data);
    expect(back.tasks.map((t) => t.id).sort()).toEqual(d.tasks.map((t) => t.id).sort());
    expect(back.comments).toHaveLength(d.comments.length);
    expect(back.tasks.find((t) => t.id === "t3")).toEqual(d.tasks[2]);
    expect(back.activity).toHaveLength(d.activity.length); // no leftover task.deleted
  });
  it("restores running timers", () => {
    const r = m.deleteTask(m.startTimer(d, "t3"), "t3");
    expect(r.data.timers).toEqual([]);
    expect(r.restore(r.data).timers).toHaveLength(1);
  });
  it("never reuses a task number, even after delete", () => {
    const first = m.createTask(d, { projectId: "p1", title: "a" });
    const del = m.deleteTask(first.data, first.task.id).data;
    const second = m.createTask(del, { projectId: "p1", title: "b" });
    expect(second.task.number).toBe(first.task.number + 1);
  });
});

describe("subtasks", () => {
  it("add, rename, toggle, move, delete+undo", () => {
    let r = m.addSubtask(d, "t2", "One");
    r = m.addSubtask(r, "t2", "Two");
    const subs = () => r.tasks.find((t) => t.id === "t2")!.subtasks;
    expect(subs().map((s) => s.title)).toEqual(["One", "Two"]);
    r = m.renameSubtask(r, "t2", subs()[0]!.id, "Uno");
    r = m.toggleSubtask(r, "t2", subs()[0]!.id);
    expect(subs()[0]).toMatchObject({ title: "Uno", done: true });
    r = m.moveSubtask(r, "t2", subs()[0]!.id, 1);
    expect(subs().map((s) => s.title)).toEqual(["Two", "Uno"]);
    r = m.moveSubtask(r, "t2", subs()[0]!.id, -1);
    expect(subs().map((s) => s.title)).toEqual(["Two", "Uno"]);
    const del = m.deleteSubtask(r, "t2", subs()[0]!.id);
    expect(del.data.tasks.find((t) => t.id === "t2")!.subtasks).toHaveLength(1);
    r = del.restore(del.data);
    expect(subs().map((s) => s.title)).toEqual(["Two", "Uno"]);
  });
});

describe("comments", () => {
  it("adds, logs, and notifies mentions (first/full name, case-insensitive, not self)", () => {
    const r = m.addComment(d, "t1", "ping @minh and @An Pham, also @linh and @nobody, a@bao.io");
    const c = last(r.comments);
    expect(c).toMatchObject({ taskId: "t1", authorId: "u1" });
    expect(last(r.activity)).toMatchObject({ type: "comment.created", message: "Linh Tran commented on WEB-1" });
    const added = r.notifications.slice(d.notifications.length);
    expect(added.map((n) => n.userId).sort()).toEqual(["u2", "u3"]);
    expect(added[0]!.message).toBe("Linh Tran mentioned you on WEB-1");
  });
  it("mentions notify non-project members too", () => {
    const r = m.addComment(d, "t1", "hi @Bao"); // u4 is not in WEB
    expect(r.notifications.at(-1)!.userId).toBe("u4");
  });
  it("ignores blank bodies", () => expect(m.addComment(d, "t1", "  ")).toBe(d));
  it("deletes only own comments, with undo", () => {
    expect(m.deleteComment(d, "c1").data).toBe(d); // c1 by u2, actor u1
    const r = m.deleteComment(d, "c2");
    expect(r.data.comments.map((c) => c.id)).toEqual(["c1", "c3"]);
    expect(last(r.data.activity).type).toBe("comment.deleted");
    const back = r.restore(r.data);
    expect(back.comments.map((c) => c.id)).toEqual(["c1", "c2", "c3"]);
    expect(back.activity).toHaveLength(d.activity.length);
  });
});

describe("timers", () => {
  it("one per user; stop logs minutes; starting another stops the first", () => {
    let r = m.startTimer(d, "t1");
    expect(r.timers).toEqual([{ userId: "u1", taskId: "t1", startedAt: "2026-12-17T10:00:00.000Z" }]);
    setNow(new Date("2026-12-17T10:25:00Z"));
    r = m.startTimer(r, "t2");
    expect(r.timers).toHaveLength(1);
    expect(r.timers![0]!.taskId).toBe("t2");
    expect(last(r.tasks[0]!.timeEntries)).toMatchObject({ userId: "u1", minutes: 25 });
    r = as(m.startTimer(as(r, "u2"), "t5"), "u1");
    expect(r.timers).toHaveLength(2);
    setNow(new Date("2026-12-17T11:25:00Z"));
    r = m.stopTimer(r, "t2");
    expect(r.timers!.map((t) => t.userId)).toEqual(["u2"]);
    expect(last(r.tasks[1]!.timeEntries).minutes).toBe(60);
    expect(m.stopTimer(r, "t2")).toBe(r);
  });
  it("starting the already-running task is a no-op", () => {
    const r = m.startTimer(d, "t1");
    expect(m.startTimer(r, "t1")).toBe(r);
  });
  it("manual entries", () => {
    const r = m.addTimeEntry(d, "t2", { minutes: 90, date: "2026-12-16", note: "pairing" });
    expect(last(r.tasks[1]!.timeEntries)).toMatchObject({ userId: "u1", minutes: 90, note: "pairing" });
    expect(last(r.tasks[1]!.timeEntries).startedAt.startsWith("2026-12-16")).toBe(true);
    expect(m.addTimeEntry(d, "t2", { minutes: 0, date: "2026-12-16", note: "" })).toBe(d);
  });
});

describe("projects", () => {
  it("create, update, archive", () => {
    const { data, project } = m.createProject(d, { name: "Ops", key: "OPS" });
    expect(project).toMatchObject({ status: "active", memberIds: ["u1"] });
    expect(last(data.activity)).toMatchObject({ type: "project.created", message: "Linh Tran created project Ops" });
    let r = m.updateProject(data, project.id, { name: "Operations" });
    expect(r.projects.find((p) => p.id === project.id)!.name).toBe("Operations");
    r = m.setProjectArchived(r, project.id, true);
    expect(r.projects.find((p) => p.id === project.id)!.status).toBe("archived");
    expect(last(r.activity).type).toBe("project.archived");
  });
});

describe("labels", () => {
  it("create, update, delete strips from tasks", () => {
    const { data, label } = m.createLabel(d, { name: "ops", color: "#10b981" });
    expect(m.updateLabel(data, label.id, { name: "infra" }).labels.find((l) => l.id === label.id)!.name).toBe("infra");
    const r = m.deleteLabel(d, "l1");
    expect(r.labels.find((l) => l.id === "l1")).toBeUndefined();
    expect(r.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
    expect(last(r.activity).type).toBe("label.changed");
  });
});

describe("members", () => {
  it("add, role, remove unassigns", () => {
    const { data, user } = m.addMember(d, { name: "Eve Park", email: "eve@x.io", role: "member" });
    expect(data.users).toHaveLength(7);
    expect(last(data.activity).type).toBe("member.added");
    const promoted = m.setRole(data, user.id, "admin");
    expect(promoted.users.find((u) => u.id === user.id)!.role).toBe("admin");
    expect(last(promoted.activity).type).toBe("member.role");
    const r = m.removeMember(d, "u3");
    expect(r.users.find((u) => u.id === "u3")).toBeUndefined();
    expect(r.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(r.projects.every((p) => !p.memberIds.includes("u3"))).toBe(true);
    expect(last(r.activity).type).toBe("member.removed");
  });
  it("guards: self removal, last owner, non-admin actors", () => {
    expect(m.removeMember(d, "u1")).toBe(d);
    expect(m.setRole(d, "u1", "member")).toBe(d); // sole owner
    const two = m.setRole(d, "u2", "owner");
    expect(m.setRole(two, "u1", "member").users[0]!.role).toBe("member");
    expect(m.removeMember(as(d, "u3"), "u4")).toEqual(as(d, "u3"));
  });
  it("an admin cannot remove the sole owner", () => {
    expect(m.removeMember(as(d, "u2"), "u1").users).toHaveLength(6);
  });
});

describe("settings, user, notifications", () => {
  it("update", () => {
    expect(m.updateSettings(d, { theme: "dark" }).settings.theme).toBe("dark");
    expect(m.updateUser(d, "u1", { name: "L" }).users[0]!.name).toBe("L");
    const one = m.markNotificationRead(d, "n1");
    expect(one.notifications[0]!.read).toBe(true);
    const all = m.markAllRead(d);
    expect(all.notifications.filter((n) => n.userId === "u1").every((n) => n.read)).toBe(true);
  });
});

describe("archived projects are read-only", () => {
  it("no-ops update, move, delete, comment, subtask, time", () => {
    const a = m.setProjectArchived(d, "p1", true);
    expect(m.updateTask(a, "t1", { title: "x" })).toBe(a);
    expect(m.moveTask(a, "t1", "review", 0)).toBe(a);
    expect(m.deleteTask(a, "t1").data).toBe(a);
    expect(m.addComment(a, "t1", "hi")).toBe(a);
    expect(m.addSubtask(a, "t1", "s")).toBe(a);
    expect(m.addTimeEntry(a, "t1", { minutes: 5, date: "2026-12-01", note: "" })).toBe(a);
  });
});

describe("recurrence spawns once", () => {
  it("re-completing does not create another copy", () => {
    const base = m.updateTask(d, "t1", { recurrence: "weekly", status: "todo" });
    const once = m.updateTask(base, "t1", { status: "done" });
    expect(once.tasks.find((t) => t.id === "t1")!.recurredAt).toBeTruthy();
    expect(last(once.tasks).recurredAt).toBeUndefined();
    const again = m.updateTask(m.updateTask(once, "t1", { status: "todo" }), "t1", { status: "done" });
    expect(again.tasks).toHaveLength(once.tasks.length);
  });
});

describe("activity for subtasks, time, and member removal from project", () => {
  it("logs subtask and time entry changes", () => {
    const a = m.addSubtask(d, "t1", "s");
    expect(last(a.activity)).toMatchObject({ type: "task.updated", taskId: "t1" });
    const b = m.addTimeEntry(d, "t1", { minutes: 30, date: "2026-12-01", note: "" });
    expect(last(b.activity).message).toContain("30m");
  });
  it("dropping a member from a project unassigns their tasks there", () => {
    const t = d.tasks.find((x) => x.projectId === "p1" && x.assigneeId)!;
    const r = m.updateProject(d, "p1", { memberIds: d.projects[0]!.memberIds.filter((x) => x !== t.assigneeId) });
    expect(r.tasks.find((x) => x.id === t.id)!.assigneeId).toBeNull();
  });
});

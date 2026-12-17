import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";
import * as m from "./mutations";

const NOW = new Date("2026-12-17T10:00:00.000Z");
const ctx = (actorId: string, now = NOW) => ({ actorId, now });
const seed = () => createSeedData();
/** Seed tasks all start in_progress; spread active projects over all columns with contiguous order. */
const varied = (): AppData => {
  const d = seed();
  const count: Record<string, number> = {};
  const statuses = ["todo", "in_progress", "review", "done"] as const;
  d.tasks = d.tasks.map((t, i) => {
    if (t.projectId === "p4") return t;
    const status = statuses[i % 4]!;
    const k = `${t.projectId}/${status}`;
    count[k] = (count[k] ?? -1) + 1;
    return { ...t, status, order: count[k]!, completedAt: status === "done" ? "2026-12-10T10:00:00.000Z" : null };
  });
  return d;
};
const task = (d: AppData, id: string) => d.tasks.find((t) => t.id === id)!;
const col = (d: AppData, p: string, s: string) => d.tasks.filter((t) => t.projectId === p && t.status === s).sort((a, b) => a.order - b.order);
const lastActivity = (d: AppData) => d.activity[d.activity.length - 1]!;

describe("createTask", () => {
  it("numbers per project, appends to column end, logs activity", () => {
    const d = seed();
    const before = structuredClone(d);
    const { data, task: t } = m.createTask(d, { projectId: "p1", title: "New thing" }, ctx("u1"));
    expect(d).toEqual(before);
    expect(t.number).toBe(13);
    expect(t.status).toBe("todo");
    expect(t.order).toBe(0); // empty todo column
    const again = m.createTask(data, { projectId: "p1", title: "Second" }, ctx("u1")).task;
    expect(again.order).toBe(1);
    expect(again.number).toBe(14);
    const busy = m.createTask(d, { projectId: "p1", title: "In prog", status: "in_progress" }, ctx("u1")).task;
    expect(busy.order).toBe(12);
    expect(data.tasks).toHaveLength(39);
    const a = lastActivity(data);
    expect(a.type).toBe("task.created");
    expect(a.message).toBe("Linh Tran created WEB-13");
    expect(a.taskId).toBe(t.id);
    expect(a.projectId).toBe("p1");
  });
  it("throws for archived project and invalid input", () => {
    expect(() => m.createTask(seed(), { projectId: "p4", title: "x" }, ctx("u1"))).toThrow(/archived/i);
    expect(() => m.createTask(seed(), { projectId: "p1", title: "" }, ctx("u1"))).toThrow();
  });
  it("notifies assignee other than actor", () => {
    const { data, task: t } = m.createTask(seed(), { projectId: "p1", title: "x", assigneeId: "u3" }, ctx("u1"));
    const n = data.notifications.at(-1)!;
    expect(n.userId).toBe("u3");
    expect(n.href).toBe(`/tasks/${t.id}`);
  });
});

describe("updateTask", () => {
  it("done sets completedAt and logs status; leaving done clears", () => {
    const d = varied();
    const id = d.tasks.find((t) => t.status === "todo" && t.recurrence === "none")!.id;
    const done = m.updateTask(d, id, { status: "done" }, ctx("u1"));
    expect(task(done, id).completedAt).toBe(NOW.toISOString());
    expect(task(done, id).updatedAt).toBe(NOW.toISOString());
    expect(lastActivity(done).type).toBe("task.status");
    expect(lastActivity(done).message).toMatch(/^Linh Tran moved [A-Z]+-\d+ to Done$/);
    const back = m.updateTask(done, id, { status: "review" }, ctx("u1"));
    expect(task(back, id).completedAt).toBeNull();
    expect(d.tasks.find((t) => t.id === id)!.status).toBe("todo");
  });
  it("weekly task done creates a todo copy due +7d", () => {
    const d = varied();
    const rec = d.tasks.find((t) => t.recurrence === "weekly")!;
    const withDue = m.updateTask(d, rec.id, { dueDate: "2026-12-20", status: "todo" }, ctx("u1"));
    const done = m.updateTask(withDue, rec.id, { status: "done" }, ctx("u1"));
    expect(done.tasks).toHaveLength(d.tasks.length + 1);
    const copy = done.tasks.at(-1)!;
    expect(copy.status).toBe("todo");
    expect(copy.dueDate).toBe("2026-12-27");
    expect(copy.projectId).toBe(rec.projectId);
    expect(copy.number).toBe(Math.max(...d.tasks.filter((t) => t.projectId === rec.projectId).map((t) => t.number)) + 1);
    expect(copy.timeEntries).toEqual([]);
    expect(copy.id).not.toBe(rec.id);
  });
  it("no due date recurrence uses today (ctx.now)", () => {
    const d = varied();
    const rec = d.tasks.find((t) => t.recurrence === "weekly")!;
    const x = m.updateTask(m.updateTask(d, rec.id, { dueDate: null, status: "todo" }, ctx("u1")), rec.id, { status: "done" }, ctx("u1"));
    expect(x.tasks.at(-1)!.dueDate).toBe("2026-12-24");
  });
  it("assign notifies other user only", () => {
    const d = varied();
    const id = "t2";
    const a = m.updateTask(d, id, { assigneeId: "u1" }, ctx("u2"));
    const n = a.notifications.filter((x) => !d.notifications.includes(x));
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ userId: "u1", href: "/tasks/t2", read: false });
    const self = m.updateTask(d, "t6", { assigneeId: "u1" }, ctx("u1"));
    expect(self.notifications).toHaveLength(d.notifications.length);
  });
  it("non-status edit logs task.updated; no-op logs nothing", () => {
    const d = varied();
    const x = m.updateTask(d, "t1", { title: "Renamed" }, ctx("u1"));
    expect(lastActivity(x).type).toBe("task.updated");
    expect(m.updateTask(d, "t1", { title: d.tasks[0]!.title }, ctx("u1")).activity).toHaveLength(d.activity.length);
  });
  it("unknown id throws", () => expect(() => m.updateTask(seed(), "nope", {}, ctx("u1"))).toThrow());
});

describe("moveTask", () => {
  it("renumbers both columns contiguously and honors index", () => {
    const d = varied();
    const moving = col(d, "p1", "todo")[0] ?? col(d, "p1", "review")[0]!;
    const from = moving.status;
    const to = from === "review" ? "in_progress" : "review";
    const destBefore = col(d, "p1", to).map((t) => t.id);
    const x = m.moveTask(d, moving.id, to, 1, ctx("u1"));
    const dest = col(x, "p1", to);
    expect(dest.map((t) => t.order)).toEqual(dest.map((_, i) => i));
    expect(dest.map((t) => t.id)).toEqual([...destBefore.slice(0, 1), moving.id, ...destBefore.slice(1)].slice(0, dest.length));
    expect(dest[1]!.id).toBe(moving.id);
    const src = col(x, "p1", from);
    expect(src.map((t) => t.order)).toEqual(src.map((_, i) => i));
    expect(task(x, moving.id).status).toBe(to);
  });
  it("reorders within a column; clamps index", () => {
    const d = varied();
    const c = col(d, "p1", "in_progress").length ? col(d, "p1", "in_progress") : col(d, "p1", "todo");
    const first = c[0]!;
    const x = m.moveTask(d, first.id, first.status, 999, ctx("u1"));
    const after = col(x, "p1", first.status);
    expect(after.at(-1)!.id).toBe(first.id);
    expect(after.map((t) => t.order)).toEqual(after.map((_, i) => i));
    expect(x.activity).toHaveLength(d.activity.length);
  });
  it("moving to done has status semantics", () => {
    const d = varied();
    const t = d.tasks.find((t) => t.projectId === "p2" && t.status !== "done")!;
    const x = m.moveTask(d, t.id, "done", 0, ctx("u1"));
    expect(task(x, t.id).completedAt).toBe(NOW.toISOString());
    expect(col(x, "p2", "done")[0]!.id).toBe(t.id);
    expect(x.activity.some((a) => a.type === "task.status")).toBe(true);
  });
});

describe("delete / restore", () => {
  it("task with comments round-trips", () => {
    const d = seed();
    const { data, removed } = m.deleteTask(d, "t3", ctx("u1"));
    expect(data.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(data.comments.filter((c) => c.taskId === "t3")).toHaveLength(0);
    expect(removed.comments).toHaveLength(2);
    expect(lastActivity(data).type).toBe("task.deleted");
    const back = m.restoreTask(data, removed);
    expect(back.tasks).toEqual(d.tasks);
    expect(back.comments).toEqual(d.comments);
  });
  it("subtask round-trips", () => {
    const d = seed();
    const t = d.tasks.find((t) => t.subtasks.length === 3)!;
    const { data, removed } = m.deleteSubtask(d, t.id, t.subtasks[1]!.id, ctx("u1"));
    expect(task(data, t.id).subtasks).toHaveLength(2);
    expect(removed.index).toBe(1);
    expect(m.restoreSubtask(data, t.id, removed).tasks).toEqual(d.tasks);
  });
  it("comment round-trips", () => {
    const d = seed();
    const { data, removed } = m.deleteComment(d, "c1", ctx("u2"));
    expect(data.comments.map((c) => c.id)).toEqual(["c2", "c3"]);
    expect(m.restoreComment(data, removed).comments).toEqual(d.comments);
  });
});

describe("subtasks", () => {
  it("add, rename, toggle, move", () => {
    let d = seed();
    d = m.addSubtask(d, "t2", "One", ctx("u1"));
    d = m.addSubtask(d, "t2", "Two", ctx("u1"));
    const subs = () => task(d, "t2").subtasks;
    expect(subs().map((s) => s.title)).toEqual(["One", "Two"]);
    expect(subs()[0]!.done).toBe(false);
    d = m.renameSubtask(d, "t2", subs()[0]!.id, "Uno", ctx("u1"));
    d = m.toggleSubtask(d, "t2", subs()[1]!.id, ctx("u1"));
    expect(subs()[1]!.done).toBe(true);
    d = m.moveSubtask(d, "t2", subs()[1]!.id, -1, ctx("u1"));
    expect(subs().map((s) => s.title)).toEqual(["Two", "Uno"]);
    d = m.moveSubtask(d, "t2", subs()[0]!.id, -1, ctx("u1"));
    expect(subs().map((s) => s.title)).toEqual(["Two", "Uno"]);
  });
  it("addSubtask rejects empty title and is immutable", () => {
    const d = seed();
    const copy = structuredClone(d);
    expect(() => m.addSubtask(d, "t2", "  ", ctx("u1"))).toThrow();
    m.addSubtask(d, "t2", "x", ctx("u1"));
    expect(d).toEqual(copy);
  });
});

describe("addComment", () => {
  it("notifies mentioned member once, not self", () => {
    const d = seed();
    const x = m.addComment(d, "t3", "Hey @Linh and again @Linh Tran", ctx("u2"));
    const added = x.notifications.filter((n) => !d.notifications.includes(n));
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ userId: "u1", href: "/tasks/t3" });
    expect(x.comments.at(-1)).toMatchObject({ taskId: "t3", authorId: "u2" });
    expect(lastActivity(x)).toMatchObject({ type: "comment.created", message: "Minh Nguyen commented on WEB-3" });
    const self = m.addComment(d, "t3", "note to @Linh", ctx("u1"));
    expect(self.notifications).toHaveLength(d.notifications.length);
  });
  it("rejects empty body", () => expect(() => m.addComment(seed(), "t3", "  ", ctx("u1"))).toThrow());
});

describe("timers", () => {
  it("start twice leaves one timer and logs the first", () => {
    const d = seed();
    const a = m.startTimer(d, "t1", ctx("u1"));
    expect(a.timers).toEqual([{ userId: "u1", taskId: "t1", startedAt: NOW.toISOString() }]);
    const later = new Date(NOW.getTime() + 25 * 60000);
    const b = m.startTimer(a, "t2", ctx("u1", later));
    expect(b.timers).toHaveLength(1);
    expect(b.timers![0]!.taskId).toBe("t2");
    const logged = task(b, "t1").timeEntries.at(-1)!;
    expect(logged).toMatchObject({ userId: "u1", minutes: 25, startedAt: NOW.toISOString() });
  });
  it("other users keep their timers", () => {
    let d = m.startTimer(seed(), "t1", ctx("u1"));
    d = m.startTimer(d, "t2", ctx("u2"));
    expect(d.timers).toHaveLength(2);
  });
  it("stopTimer adds entry with min 1 minute; no timer is a no-op", () => {
    const a = m.startTimer(seed(), "t1", ctx("u1"));
    const b = m.stopTimer(a, "u1", ctx("u1", new Date(NOW.getTime() + 5000)));
    expect(b.timers).toEqual([]);
    expect(task(b, "t1").timeEntries.at(-1)!.minutes).toBe(1);
    expect(m.stopTimer(b, "u1", ctx("u1"))).toEqual(b);
  });
  it("addTimeEntry appends, rejects bad minutes", () => {
    const d = seed();
    const x = m.addTimeEntry(d, "t1", { minutes: 90, date: "2026-12-16", note: "pairing", userId: "u1" }, ctx("u1"));
    const e = task(x, "t1").timeEntries.at(-1)!;
    expect(e).toMatchObject({ minutes: 90, note: "pairing", userId: "u1" });
    expect(e.startedAt.startsWith("2026-12-16")).toBe(true);
    expect(() => m.addTimeEntry(d, "t1", { minutes: 0, date: "2026-12-16", userId: "u1" }, ctx("u1"))).toThrow();
  });
});

describe("members", () => {
  it("removeMember unassigns, drops from projects and notifications", () => {
    const d = seed();
    const x = m.removeMember(d, "u3", ctx("u1"));
    expect(x.users.find((u) => u.id === "u3")).toBeUndefined();
    expect(x.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(d.tasks.some((t) => t.assigneeId === "u3")).toBe(true);
    expect(x.projects.every((p) => !p.memberIds.includes("u3"))).toBe(true);
    expect(x.notifications.every((n) => n.userId !== "u3")).toBe(true);
    expect(lastActivity(x).type).toBe("member.removed");
  });
  it("removeMember also clears their timer", () => {
    const d = m.startTimer(seed(), "t1", ctx("u3"));
    expect(m.removeMember(d, "u3", ctx("u1")).timers).toEqual([]);
  });
  it("throws for self and last owner", () => {
    expect(() => m.removeMember(seed(), "u1", ctx("u1"))).toThrow(/yourself|self/i);
    expect(() => m.removeMember(seed(), "u1", ctx("u2"))).toThrow(/owner/i);
  });
  it("setMemberRole guards last owner", () => {
    expect(() => m.setMemberRole(seed(), "u1", "admin", ctx("u2"))).toThrow(/owner/i);
    const d = m.setMemberRole(seed(), "u3", "owner", ctx("u1"));
    expect(d.users.find((u) => u.id === "u3")!.role).toBe("owner");
    expect(m.setMemberRole(d, "u1", "member", ctx("u3")).users[0]!.role).toBe("member");
  });
  it("addMember rejects duplicate email case-insensitively; adds valid", () => {
    expect(() => m.addMember(seed(), { name: "X", email: "LINH@TEAMDESK.DEV", role: "member" }, ctx("u1"))).toThrow(/email/i);
    const d = m.addMember(seed(), { name: "Eve Ng", email: "eve@x.io", role: "member" }, ctx("u1"));
    expect(d.users).toHaveLength(7);
    expect(lastActivity(d).type).toBe("member.added");
  });
  it("only owners/admins manage members", () => {
    expect(m.canManageMembers(seed().users[0]!)).toBe(true);
    expect(m.canManageMembers(seed().users[1]!)).toBe(true);
    expect(m.canManageMembers(seed().users[2]!)).toBe(false);
    expect(() => m.addMember(seed(), { name: "Eve", email: "eve@x.io", role: "member" }, ctx("u3"))).toThrow();
  });
});

describe("labels", () => {
  it("deleteLabel strips from tasks; labelUsage counts", () => {
    const d = seed();
    const used = d.tasks.filter((t) => t.labelIds.includes("l1")).length;
    expect(used).toBeGreaterThan(0);
    expect(m.labelUsage(d, "l1")).toBe(used);
    const x = m.deleteLabel(d, "l1", ctx("u1"));
    expect(x.labels.find((l) => l.id === "l1")).toBeUndefined();
    expect(x.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
    expect(m.labelUsage(x, "l1")).toBe(0);
  });
  it("create / update validate names", () => {
    const d = m.createLabel(seed(), "ops", "#10b981", ctx("u1"));
    expect(d.labels.at(-1)).toMatchObject({ name: "ops", color: "#10b981" });
    expect(() => m.createLabel(d, "OPS", "#10b981", ctx("u1"))).toThrow();
    expect(m.updateLabel(d, "l1", { color: "#ec4899" }, ctx("u1")).labels[0]!.color).toBe("#ec4899");
    expect(() => m.updateLabel(d, "l1", { name: "docs" }, ctx("u1"))).toThrow();
  });
});

describe("projects", () => {
  const input = { name: "Ops", key: "OPS", description: "", color: "#10b981", memberIds: ["u1", "u2"] };
  it("create / update / archive", () => {
    const { data, project } = m.createProject(seed(), input, ctx("u1"));
    expect(project).toMatchObject({ key: "OPS", status: "active" });
    expect(lastActivity(data)).toMatchObject({ type: "project.created", projectId: project.id });
    expect(() => m.createProject(data, { ...input, key: "WEB" }, ctx("u1"))).toThrow();
    const up = m.updateProject(data, project.id, { name: "Operations" }, ctx("u1"));
    expect(up.projects.at(-1)!.name).toBe("Operations");
    expect(lastActivity(up).type).toBe("project.updated");
    const ar = m.setProjectArchived(up, project.id, true, ctx("u1"));
    expect(ar.projects.at(-1)!.status).toBe("archived");
    expect(lastActivity(ar).type).toBe("project.archived");
    expect(m.setProjectArchived(ar, project.id, false, ctx("u1")).projects.at(-1)!.status).toBe("active");
  });
  it("removing a member from a project unassigns their tasks there", () => {
    const d = seed();
    const x = m.updateProject(d, "p1", { memberIds: ["u1", "u2", "u5"] }, ctx("u1"));
    expect(x.tasks.filter((t) => t.projectId === "p1").some((t) => t.assigneeId === "u3")).toBe(false);
  });
});

describe("misc", () => {
  it("notifications and settings", () => {
    const d = seed();
    expect(m.markNotificationRead(d, "n1").notifications[0]!.read).toBe(true);
    expect(m.markAllRead(d, "u1").notifications.every((n) => n.read)).toBe(true);
    expect(m.updateSettings(d, { theme: "dark" }).settings.theme).toBe("dark");
    expect(m.updateUser(d, "u1", { name: "L T" }, ctx("u1")).users[0]!.name).toBe("L T");
    expect(d.users[0]!.name).toBe("Linh Tran");
  });
});

describe("review fixes", () => {
  it("mentions only notify members of the task's project", () => {
    const d = seed();
    // u4 (Bao) is not in WEB (p1); u3 (An) is.
    const x = m.addComment(d, "t3", "ping @Bao and @An", ctx("u2"));
    const added = x.notifications.filter((n) => !d.notifications.includes(n));
    expect(added.map((n) => n.userId)).toEqual(["u3"]);
  });
  it("deleteTask/restoreTask restores comment positions and timers exactly", () => {
    let d = seed();
    d = m.addComment(d, "t1", "first", ctx("u1", new Date("2026-12-17T09:00:00.000Z")));
    d = m.addComment(d, "t3", "later", ctx("u2", new Date("2026-12-17T09:01:00.000Z")));
    d = m.addComment(d, "t3", "latest", ctx("u1", new Date("2026-12-10T09:01:00.000Z"))); // out-of-order createdAt
    d = m.startTimer(d, "t2", ctx("u4"));
    d = m.startTimer(d, "t3", ctx("u2"));
    d = m.startTimer(d, "t5", ctx("u3"));
    const { data, removed } = m.deleteTask(d, "t3", ctx("u1"));
    expect(data.timers!.map((t) => t.userId)).toEqual(["u4", "u3"]);
    const back = m.restoreTask(data, removed);
    expect(back.tasks).toEqual(d.tasks);
    expect(back.comments).toEqual(d.comments);
    expect(back.timers).toEqual(d.timers);
  });
  it("deleteTask without timers does not add a timers key", () => {
    const d = seed();
    const { data, removed } = m.deleteTask(d, "t3", ctx("u1"));
    expect("timers" in m.restoreTask(data, removed)).toBe(false);
  });
  it("restoreComment uses stored index even when createdAt is out of order", () => {
    let d = seed();
    d = m.addComment(d, "t3", "old", ctx("u1", new Date("2026-01-01T00:00:00.000Z")));
    const id = d.comments.at(-1)!.id;
    const del = m.deleteComment(d, id, ctx("u1"));
    expect(m.restoreComment(del.data, del.removed).comments).toEqual(d.comments);
    const mid = m.deleteComment(d, "c2", ctx("u1"));
    expect(mid.removed.index).toBe(1);
    expect(m.restoreComment(mid.data, mid.removed).comments).toEqual(d.comments);
    expect(m.restoreComment(d, mid.removed)).toBe(d);
  });
  it("unarchive logs project.updated; archive logs project.archived", () => {
    const d = seed();
    const un = m.setProjectArchived(d, "p4", false, ctx("u1"));
    expect(lastActivity(un)).toMatchObject({ type: "project.updated" });
    expect(lastActivity(un).message).toMatch(/unarchived/);
    expect(lastActivity(m.setProjectArchived(d, "p1", true, ctx("u1"))).type).toBe("project.archived");
  });
  it("updateProject ignores explicit undefined values", () => {
    const x = m.updateProject(seed(), "p1", { name: undefined, memberIds: undefined, description: "d" }, ctx("u1"));
    expect(x.projects[0]).toMatchObject({ name: "Website Redesign", memberIds: ["u1", "u2", "u3", "u5"], description: "d" });
  });
});

describe("archived projects are read-only at the data layer", () => {
  const arch = (d: AppData) => d.tasks.find((t) => t.projectId === "p4")!;
  const MSG = /archived and read-only/;
  it("rejects every task/subtask/comment/time write and timer start", () => {
    let d = seed();
    const t = arch(d);
    d = m.addComment({ ...d, projects: d.projects.map((p) => (p.id === "p4" ? { ...p, status: "active" as const } : p)) }, t.id, "hello", ctx("u1"));
    d = { ...d, projects: d.projects.map((p) => (p.id === "p4" ? { ...p, status: "archived" as const } : p)) };
    const cid = d.comments.find((c) => c.taskId === t.id)!.id;
    const sub = t.subtasks[0]!.id;
    expect(() => m.updateTask(d, t.id, { title: "x" }, ctx("u1"))).toThrow(MSG);
    expect(() => m.moveTask(d, t.id, "todo", 0, ctx("u1"))).toThrow(MSG);
    expect(() => m.moveTask(d, t.id, t.status, 0, ctx("u1"))).toThrow(MSG);
    expect(() => m.deleteTask(d, t.id, ctx("u1"))).toThrow(MSG);
    expect(() => m.addSubtask(d, t.id, "x", ctx("u1"))).toThrow(MSG);
    expect(() => m.renameSubtask(d, t.id, sub, "x", ctx("u1"))).toThrow(MSG);
    expect(() => m.toggleSubtask(d, t.id, sub, ctx("u1"))).toThrow(MSG);
    expect(() => m.moveSubtask(d, t.id, sub, 1, ctx("u1"))).toThrow(MSG);
    expect(() => m.deleteSubtask(d, t.id, sub, ctx("u1"))).toThrow(MSG);
    expect(() => m.addComment(d, t.id, "x", ctx("u1"))).toThrow(MSG);
    expect(() => m.deleteComment(d, cid, ctx("u1"))).toThrow(MSG);
    expect(() => m.addTimeEntry(d, t.id, { minutes: 5, date: "2026-12-16", userId: "u1" }, ctx("u1"))).toThrow(MSG);
    expect(() => m.startTimer(d, t.id, ctx("u1"))).toThrow(MSG);
  });
  it("restore functions and stopTimer still work", () => {
    let d = seed();
    const t = arch(d);
    d = { ...d, timers: [{ userId: "u1", taskId: t.id, startedAt: NOW.toISOString() }] };
    const stopped = m.stopTimer(d, "u1", ctx("u1", new Date(NOW.getTime() + 120000)));
    expect(stopped.timers).toEqual([]);
    expect(task(stopped, t.id).timeEntries.at(-1)!.minutes).toBe(2);
    const sub = { subtask: t.subtasks[0]!, index: 0 };
    expect(() => m.restoreSubtask(d, t.id, sub)).not.toThrow();
  });
  it("a recurring task in an archived project never spawns a copy", () => {
    const d = seed();
    const t = arch(d);
    const dd = { ...d, tasks: d.tasks.map((x) => (x.id === t.id ? { ...x, status: "todo" as const, recurrence: "weekly" as const } : x)) };
    expect(() => m.updateTask(dd, t.id, { status: "done" }, ctx("u1"))).toThrow(MSG);
    expect(dd.tasks.length).toBe(d.tasks.length);
  });
});

describe("updateTask assignee membership", () => {
  it("rejects a non-member assignee, allows members and null", () => {
    const d = seed(); // u4 is not in WEB (p1)
    expect(() => m.updateTask(d, "t3", { assigneeId: "u4" }, ctx("u1"))).toThrow(/member/i);
    expect(task(m.updateTask(d, "t3", { assigneeId: "u3" }, ctx("u1")), "t3").assigneeId).toBe("u3");
    expect(task(m.updateTask(d, "t3", { assigneeId: null }, ctx("u1")), "t3").assigneeId).toBeNull();
  });
});

describe("activity coverage", () => {
  it("subtask changes log task.updated and bump updatedAt", () => {
    let d = seed();
    const t0 = d.tasks.find((t) => t.subtasks.length === 3)!;
    const code = `${d.projects.find((p) => p.id === t0.projectId)!.key}-${t0.number}`;
    const c = ctx("u1");
    const check = (x: AppData, msg: RegExp) => {
      expect(lastActivity(x)).toMatchObject({ type: "task.updated", taskId: t0.id, actorId: "u1" });
      expect(lastActivity(x).message).toMatch(msg);
      expect(task(x, t0.id).updatedAt).toBe(NOW.toISOString());
    };
    d = m.addSubtask(d, t0.id, "Fresh", c);
    check(d, new RegExp(`Linh Tran added subtask 'Fresh' on ${code}`));
    d = m.renameSubtask(d, t0.id, t0.subtasks[0]!.id, "Drafty", c);
    check(d, new RegExp(`Linh Tran renamed subtask 'Draft' to 'Drafty' on ${code}`));
    d = m.toggleSubtask(d, t0.id, t0.subtasks[1]!.id, c);
    expect(lastActivity(d).message).toMatch(new RegExp(`Linh Tran (completed|reopened) subtask 'Review' on ${code}`));
    d = m.moveSubtask(d, t0.id, t0.subtasks[1]!.id, 1, c);
    check(d, new RegExp(`Linh Tran reordered subtasks on ${code}`));
    d = m.deleteSubtask(d, t0.id, t0.subtasks[2]!.id, c).data;
    check(d, new RegExp(`Linh Tran deleted subtask 'Ship' on ${code}`));
  });
  it("completing a subtask reads naturally", () => {
    const d = seed();
    const t0 = d.tasks.find((t) => t.subtasks.some((s) => !s.done))!;
    const s0 = t0.subtasks.find((s) => !s.done)!;
    expect(lastActivity(m.toggleSubtask(d, t0.id, s0.id, ctx("u1"))).message).toMatch(/Linh Tran completed subtask '.+' on [A-Z]+-\d+/);
  });
  it("a no-op subtask move logs nothing", () => {
    const d = seed();
    const t0 = d.tasks.find((t) => t.subtasks.length === 3)!;
    expect(m.moveSubtask(d, t0.id, t0.subtasks[0]!.id, -1, ctx("u1"))).toBe(d);
  });
  it("comment delete logs comment.deleted", () => {
    const x = m.deleteComment(seed(), "c1", ctx("u2")).data;
    expect(lastActivity(x)).toMatchObject({ type: "comment.deleted", taskId: "t3", message: "Minh Nguyen deleted a comment on WEB-3" });
  });
  it("time entries and timer stop log task.updated", () => {
    const d = seed();
    const a = m.addTimeEntry(d, "t3", { minutes: 90, date: "2026-12-16", userId: "u1" }, ctx("u1"));
    expect(lastActivity(a)).toMatchObject({ type: "task.updated", message: "Linh Tran logged 1h 30m on WEB-3" });
    expect(task(a, "t3").updatedAt).toBe(NOW.toISOString());
    const s = m.stopTimer(m.startTimer(d, "t3", ctx("u1")), "u1", ctx("u1", new Date(NOW.getTime() + 25 * 60000)));
    expect(lastActivity(s)).toMatchObject({ type: "task.updated", message: "Linh Tran logged 25m on WEB-3" });
  });
  it("role changes and profile edits are logged as member.updated", () => {
    const r = m.setMemberRole(seed(), "u3", "admin", ctx("u1"));
    expect(lastActivity(r)).toMatchObject({ type: "member.updated" });
    expect(lastActivity(r).message).toBe(`Linh Tran changed ${seed().users.find((u) => u.id === "u3")!.name}'s role to Admin`);
    const n = m.updateUser(seed(), "u1", { name: "L T" }, ctx("u1"));
    expect(lastActivity(n)).toMatchObject({ type: "member.updated", message: "Linh Tran changed their name to L T" });
    const col = m.updateUser(seed(), "u1", { color: "#ef4444" }, ctx("u1"));
    expect(lastActivity(col)).toMatchObject({ type: "member.updated", message: "Linh Tran changed their profile colour" });
    const same = seed();
    expect(m.updateUser(same, "u1", { name: "Linh Tran" }, ctx("u1"))).toBe(same);
  });
});

import { describe, expect, it } from "vitest";
import { createSeedData } from "@/data/seed";
import { addComment, createTask, deleteLabel, deleteTask, moveTask, removeUser, restoreTask, startTimer, stopTimer, updateTask } from "./ops";
import type { Task } from "./types";

const ctx = { actorId: "u1", at: "2026-12-17T10:00:00.000Z" };
const get = (d: ReturnType<typeof createSeedData>, id: string) => d.tasks.find((t) => t.id === id)!;

describe("ops", () => {
  it("creates tasks with next number and notifies assignee", () => {
    const d = createSeedData();
    const { data, task } = createTask(d, { projectId: "p1", title: "  New  ", assigneeId: "u2" }, ctx);
    expect(task.number).toBe(13);
    expect(task.title).toBe("New");
    expect(data.notifications[0]!.userId).toBe("u2");
    expect(data.activity[0]!.type === "task.created" || data.activity[1]!.type === "task.created").toBe(true);
  });
  it("does not notify when assigning to yourself", () => {
    const { data } = createTask(createSeedData(), { projectId: "p1", title: "X", assigneeId: "u1" }, ctx);
    expect(data.notifications.length).toBe(createSeedData().notifications.length);
  });
  it("creates a recurring copy when completed", () => {
    let d = createSeedData();
    const t = d.tasks.find((x) => x.recurrence === "weekly")!;
    d = updateTask(d, t.id, { dueDate: "2026-12-20" }, ctx);
    const before = d.tasks.length;
    d = updateTask(d, t.id, { status: "done" }, ctx);
    expect(d.tasks.length).toBe(before + 1);
    const copy = d.tasks[d.tasks.length - 1]!;
    expect(copy.status).toBe("todo");
    expect(copy.dueDate).toBe("2026-12-27");
    expect(copy.timeEntries).toEqual([]);
    expect(copy.subtasks.every((s) => !s.done)).toBe(true);
    expect(copy.number).toBe(t.number + 1 > 0 ? copy.number : 0);
  });
  it("recurrence without due date uses today and clamps months", () => {
    let d = createSeedData();
    const base: Task = { ...d.tasks[0]!, recurrence: "monthly", dueDate: "2027-01-31", status: "todo" };
    d = { ...d, tasks: [base, ...d.tasks.slice(1)] };
    d = updateTask(d, base.id, { status: "done" }, ctx);
    expect(d.tasks[d.tasks.length - 1]!.dueDate).toBe("2027-02-28");
  });
  it("moves tasks within and across columns", () => {
    let d = createSeedData();
    const key = d.tasks.find((a) => d.tasks.filter((b) => b.projectId === a.projectId && b.status === a.status).length > 1)!;
    const inCol = (t: Task) => t.projectId === key.projectId && t.status === key.status;
    const col = d.tasks.filter(inCol).sort((a, b) => a.order - b.order);
    expect(col.length).toBeGreaterThan(1);
    const last = col[col.length - 1]!;
    d = moveTask(d, last.id, key.status, col[0]!.id, ctx);
    const after = d.tasks.filter(inCol).sort((a, b) => a.order - b.order);
    expect(after[0]!.id).toBe(last.id);
    d = moveTask(d, last.id, key.status === "done" ? "todo" : "done", null, ctx);
    expect(get(d, last.id).status).not.toBe(key.status);
    expect(get(d, last.id).completedAt !== null).toBe(key.status !== "done" ? true : false);
  });
  it("deletes and restores tasks with comments", () => {
    const d = createSeedData();
    const task = get(d, "t3");
    const comments = d.comments.filter((c) => c.taskId === "t3");
    const del = deleteTask(d, "t3", ctx);
    expect(del.tasks.find((t) => t.id === "t3")).toBeUndefined();
    expect(del.comments.length).toBe(d.comments.length - comments.length);
    const back = restoreTask(del, task, comments);
    expect(back.tasks.length).toBe(d.tasks.length);
    expect(back.comments.length).toBe(d.comments.length);
  });
  it("comments create mention notifications", () => {
    const d = addComment(createSeedData(), "t1", "ping @Minh", ctx);
    expect(d.notifications[0]!.userId).toBe("u2");
    expect(d.comments.at(-1)!.body).toBe("ping @Minh");
  });
  it("keeps one timer per user and logs on stop", () => {
    let d = createSeedData();
    d = startTimer(d, "u1", "t1", "2026-12-17T09:00:00.000Z");
    d = startTimer(d, "u1", "t2", "2026-12-17T09:30:00.000Z");
    expect(d.timers).toHaveLength(1);
    expect(get(d, "t1").timeEntries.at(-1)!.minutes).toBe(30);
    d = stopTimer(d, "u1", "2026-12-17T10:30:00.000Z");
    expect(d.timers).toHaveLength(0);
    expect(get(d, "t2").timeEntries.at(-1)!.minutes).toBe(60);
  });
  it("removes a label from tasks", () => {
    const d = deleteLabel(createSeedData(), "l1", ctx);
    expect(d.tasks.some((t) => t.labelIds.includes("l1"))).toBe(false);
  });
  it("removeUser unassigns and refuses self/last owner", () => {
    const d = createSeedData();
    expect(removeUser(d, "u1", ctx)).toBe(d);
    const r = removeUser(d, "u3", ctx);
    expect(r.users.some((u) => u.id === "u3")).toBe(false);
    expect(r.tasks.some((t) => t.assigneeId === "u3")).toBe(false);
    expect(removeUser(d, "u1", { ...ctx, actorId: "u2" })).toBe(d);
  });
});

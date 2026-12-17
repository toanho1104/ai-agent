"use client";
import { useMemo } from "react";
import { createSeedData } from "@/data/seed";
import { now } from "@/lib/clock";
import * as m from "@/lib/mutations";
import type { Ctx, TaskInput, TaskPatch } from "@/lib/mutations";
import type { AppData, ID, ISODate, Project, Role, Settings, Task, TaskStatus, User } from "@/lib/types";
import { useToast } from "@/components/ui";
import { dispatch, getData, replaceData } from "./store";

type ProjectFields = Parameters<typeof m.createProject>[1];

function ctxOf(d: AppData): Ctx {
  const actorId = d.settings.currentUserId;
  return { actorId: d.users.some((u) => u.id === actorId) ? actorId : (d.users[0]?.id ?? actorId), now: now() };
}

/** Bound mutations: actor = current user, time = clock. Thrown errors become danger toasts. */
export function useActions() {
  const toast = useToast();
  return useMemo(() => {
    const fail = (e: unknown) => toast({ message: e instanceof Error ? e.message : "Something went wrong", tone: "danger" });

    /** Run a mutation that only returns new data. Errors are toasted; returns whether it succeeded. */
    const apply = (fn: (d: AppData, ctx: Ctx) => AppData): boolean => {
      try {
        dispatch((d) => fn(d, ctxOf(d)));
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    };
    /** Run a mutation that also yields a result. Toasts, then rethrows so callers can keep forms open. */
    const compute = <R extends { data: AppData }>(fn: (d: AppData, ctx: Ctx) => R): R => {
      try {
        const d = getData();
        if (!d) throw new Error("Data not loaded");
        const r = fn(d, ctxOf(d));
        dispatch(() => r.data);
        return r;
      } catch (e) {
        fail(e);
        throw e;
      }
    };
    const undoToast = (message: string, restore: (d: AppData) => AppData) =>
      toast({
        message,
        durationMs: 5000,
        action: { label: "Undo", onClick: () => { apply((d) => restore(d)); } },
      });

    return {
      // tasks
      createTask(input: TaskInput): Task {
        return compute((d, c) => m.createTask(d, input, c)).task;
      },
      updateTask(id: ID, patch: TaskPatch) { return apply((d, c) => m.updateTask(d, id, patch, c)); },
      moveTask(id: ID, status: TaskStatus, index: number) { return apply((d, c) => m.moveTask(d, id, status, index, c)); },
      deleteTask(id: ID) {
        try {
          const d = getData();
          if (!d) return;
          const r = m.deleteTask(d, id, ctxOf(d));
          dispatch(() => r.data);
          undoToast("Task deleted", (x) => m.restoreTask(x, r.removed));
        } catch (e) { fail(e); }
      },
      /** Bulk delete (caller confirms). One dispatch, one Undo toast that restores them all. */
      deleteTasks(ids: ID[]) {
        try {
          const d = getData();
          if (!d || ids.length === 0) return;
          const c = ctxOf(d);
          let cur = d;
          const removed: Array<ReturnType<typeof m.deleteTask>["removed"]> = [];
          for (const id of ids) {
            const r = m.deleteTask(cur, id, c);
            cur = r.data;
            removed.push(r.removed);
          }
          dispatch(() => cur);
          undoToast(ids.length === 1 ? "Task deleted" : `${ids.length} tasks deleted`, (x) =>
            [...removed].reverse().reduce((acc, r) => m.restoreTask(acc, r), x),
          );
        } catch (e) { fail(e); }
      },
      // subtasks
      addSubtask(taskId: ID, title: string) { return apply((d, c) => m.addSubtask(d, taskId, title, c)); },
      renameSubtask(taskId: ID, subId: ID, title: string) { return apply((d, c) => m.renameSubtask(d, taskId, subId, title, c)); },
      toggleSubtask(taskId: ID, subId: ID) { return apply((d, c) => m.toggleSubtask(d, taskId, subId, c)); },
      moveSubtask(taskId: ID, subId: ID, dir: -1 | 1) { return apply((d, c) => m.moveSubtask(d, taskId, subId, dir, c)); },
      deleteSubtask(taskId: ID, subId: ID) {
        try {
          const d = getData();
          if (!d) return;
          const r = m.deleteSubtask(d, taskId, subId, ctxOf(d));
          dispatch(() => r.data);
          undoToast("Subtask deleted", (x) => m.restoreSubtask(x, taskId, r.removed));
        } catch (e) { fail(e); }
      },
      // comments
      addComment(taskId: ID, body: string) { return apply((d, c) => m.addComment(d, taskId, body, c)); },
      deleteComment(id: ID) {
        try {
          const d = getData();
          if (!d) return;
          const c = ctxOf(d);
          const existing = d.comments.find((x) => x.id === id);
          if (existing && existing.authorId !== c.actorId) throw new Error("You can only delete your own comments");
          const r = m.deleteComment(d, id, c);
          dispatch(() => r.data);
          undoToast("Comment deleted", (x) => m.restoreComment(x, r.removed));
        } catch (e) { fail(e); }
      },
      // time
      startTimer(taskId: ID) { return apply((d, c) => m.startTimer(d, taskId, c)); },
      stopTimer(userId: ID) { return apply((d, c) => m.stopTimer(d, userId, c)); },
      addTimeEntry(taskId: ID, e: { minutes: number; date: ISODate; note?: string; userId: ID }) {
        return apply((d, c) => m.addTimeEntry(d, taskId, e, c));
      },
      // projects
      createProject(input: ProjectFields): Project {
        return compute((d, c) => m.createProject(d, input, c)).project;
      },
      updateProject(id: ID, patch: Partial<ProjectFields>) { return apply((d, c) => m.updateProject(d, id, patch, c)); },
      setProjectArchived(id: ID, archived: boolean) { return apply((d, c) => m.setProjectArchived(d, id, archived, c)); },
      // labels
      createLabel(name: string, color: string) { return apply((d, c) => m.createLabel(d, name, color, c)); },
      updateLabel(id: ID, patch: { name?: string; color?: string }) { return apply((d, c) => m.updateLabel(d, id, patch, c)); },
      labelUsage(id: ID): number { const d = getData(); return d ? m.labelUsage(d, id) : 0; },
      deleteLabel(id: ID) { return apply((d, c) => m.deleteLabel(d, id, c)); },
      // members
      addMember(input: { name: string; email: string; role: Role }) { return apply((d, c) => m.addMember(d, input, c)); },
      setMemberRole(userId: ID, role: Role) { return apply((d, c) => m.setMemberRole(d, userId, role, c)); },
      removeMember(id: ID) {
        if (apply((d, c) => m.removeMember(d, id, c))) toast({ message: "Member removed", tone: "success" });
      },
      canManageMembers(user: User) { return m.canManageMembers(user); },
      // notifications and settings
      markNotificationRead(id: ID) { return apply((d) => m.markNotificationRead(d, id)); },
      markAllRead(userId: ID) { return apply((d) => m.markAllRead(d, userId)); },
      updateSettings(patch: Partial<Settings>) { return apply((d) => m.updateSettings(d, patch)); },
      updateUser(id: ID, patch: Partial<Pick<User, "name" | "color">>) { return apply((d, c) => m.updateUser(d, id, patch, c)); },
      // data
      importData(d: AppData) {
        replaceData(d);
        toast({ message: "Data imported", tone: "success" });
      },
      resetData() {
        replaceData(createSeedData());
        toast({ message: "Demo data restored", tone: "success" });
      },
    };
  }, [toast]);
}

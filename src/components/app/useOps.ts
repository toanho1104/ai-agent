"use client";
import { useCallback } from "react";
import { useToast } from "@/components/ui";
import { bulkDelete, deleteComment, deleteTask, restoreComment, restoreSubtask, restoreTask, setSubtasks } from "@/lib/actions";
import { getSnapshot } from "@/lib/store";
import type { ID } from "@/lib/types";
import { useConfirm } from "./ConfirmProvider";
import { useMutate } from "./AppProvider";

/** Destructive operations that show an Undo toast. */
export function useDeleteOps() {
  const mutate = useMutate();
  const toast = useToast();
  const confirm = useConfirm();

  const removeTask = useCallback((id: ID) => {
    const r = mutate((d, c) => deleteTask(d, id, c));
    if (!r.task) return;
    const { task, comments } = r;
    toast({ message: "Task deleted", action: { label: "Undo", onClick: () => mutate((d) => restoreTask(d, task, comments)) } });
  }, [mutate, toast]);

  const removeTasks = useCallback(async (ids: ID[]) => {
    const ok = await confirm({ title: "Delete tasks", message: `Delete ${ids.length} selected task${ids.length === 1 ? "" : "s"}? You can undo this for a few seconds.`, confirmLabel: "Delete", danger: true });
    if (!ok) return false;
    const r = mutate((d, c) => bulkDelete(d, ids, c));
    toast({ message: `${r.removed.length} tasks deleted`, action: { label: "Undo", onClick: () => { for (const x of r.removed) mutate((d) => restoreTask(d, x.task, x.comments)); } } });
    return true;
  }, [mutate, toast, confirm]);

  const removeComment = useCallback((id: ID) => {
    const r = mutate((d) => deleteComment(d, id));
    if (!r.comment) return;
    const { comment, index } = r;
    toast({ message: "Comment deleted", action: { label: "Undo", onClick: () => mutate((d) => restoreComment(d, comment, index)) } });
  }, [mutate, toast]);

  const removeSubtask = useCallback((taskId: ID, subId: ID) => {
    const t = getSnapshot()?.tasks.find((x) => x.id === taskId);
    const index = t?.subtasks.findIndex((s) => s.id === subId) ?? -1;
    const sub = t?.subtasks[index];
    if (!sub) return;
    mutate((d, c) => setSubtasks(d, taskId, (s) => s.filter((x) => x.id !== subId), c));
    toast({ message: "Subtask deleted", action: { label: "Undo", onClick: () => mutate((d) => restoreSubtask(d, taskId, sub, index)) } });
  }, [mutate, toast]);

  return { removeTask, removeTasks, removeComment, removeSubtask };
}

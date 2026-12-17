"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Button, Modal, useToast } from "@/components/ui";
import * as A from "@/lib/actions";
import { now as clockNow, today as clockToday } from "@/lib/clock";
import { formatDate } from "@/lib/dates";
import { mutate } from "@/lib/store";
import type { AppData, ID, Task } from "@/lib/types";

const DataCtx = createContext<AppData | null>(null);
export const DataProvider = DataCtx.Provider;

// ---- confirm dialog ----
type ConfirmOpts = { title: string; message: string; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = createContext<((o: ConfirmOpts) => Promise<boolean>) | null>(null);
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setReq({ ...o, resolve })), []);
  const done = (v: boolean) => { req?.resolve(v); setReq(null); };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!req}
        onClose={() => done(false)}
        title={req?.title ?? ""}
        footer={<><Button variant="secondary" onClick={() => done(false)}>Cancel</Button><Button variant={req?.danger === false ? "primary" : "danger"} onClick={() => done(true)}>{req?.confirmLabel ?? "Confirm"}</Button></>}
      >
        <p className="text-sm">{req?.message}</p>
      </Modal>
    </ConfirmCtx.Provider>
  );
}

// ---- task form opener (modal itself lives in the shell) ----
export interface TaskFormRequest { task?: Task; projectId?: ID; status?: Task["status"]; dueDate?: string }
const TaskFormCtx = createContext<(r?: TaskFormRequest) => void>(() => {});
export const TaskFormProvider = TaskFormCtx.Provider;
export const useTaskForm = () => useContext(TaskFormCtx);

/** Everything a page needs: data, current user, and mutation helpers that stamp the clock. */
export function useApp() {
  const data = useContext(DataCtx);
  if (!data) throw new Error("useApp must be used inside the app shell");
  const toast = useToast();
  const confirm = useContext(ConfirmCtx)!;
  return useMemo(() => {
    const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0]!;
    const run = (fn: (d: AppData, c: { now: Date }) => AppData) => mutate((d) => fn(d, { now: clockNow() }));
    const fmt = (s: string | null | undefined) => formatDate(s, data.settings.dateFormat);
    const user = (id: ID | null) => data.users.find((u) => u.id === id);
    const project = (id: ID) => data.projects.find((p) => p.id === id);
    const isArchived = (projectId: ID) => project(projectId)?.status === "archived";

    const deleteTask = (id: ID) => {
      let removed: A.RemovedTask | null = null;
      run((d, c) => { const r = A.deleteTask(d, id, c); removed = r.removed; return r.data; });
      const r = removed as A.RemovedTask | null;
      if (r) toast({ message: `Deleted ${r.task.title}`, action: { label: "Undo", onClick: () => run((d) => A.restoreTask(d, r)) } });
      return !!r;
    };
    const deleteComment = (id: ID) => {
      const cm = data.comments.find((x) => x.id === id);
      if (!cm) return;
      run((d) => A.deleteComment(d, id));
      toast({ message: "Comment deleted", action: { label: "Undo", onClick: () => run((d) => A.restoreComment(d, cm)) } });
    };
    const deleteSubtask = (taskId: ID, subId: ID) => {
      const t = data.tasks.find((x) => x.id === taskId);
      const idx = t?.subtasks.findIndex((s) => s.id === subId) ?? -1;
      if (!t || idx < 0) return;
      const sub = t.subtasks[idx]!;
      run((d, c) => A.withSubtasks(d, taskId, (s) => s.filter((x) => x.id !== subId), c));
      toast({
        message: "Subtask deleted",
        action: { label: "Undo", onClick: () => run((d, c) => A.withSubtasks(d, taskId, (s) => { const a = [...s]; a.splice(Math.min(idx, a.length), 0, sub); return a; }, c)) },
      });
    };
    return { data, me, run, fmt, user, project, isArchived, toast, confirm, today: clockToday(), now: clockNow, deleteTask, deleteComment, deleteSubtask };
  }, [data, toast, confirm]);
}

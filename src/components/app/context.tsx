"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AppData, ID, TaskStatus, User } from "@/lib/types";
import { now as clockNow } from "@/lib/clock";
import { formatDate, toISODate } from "@/lib/dates";
import { mutate, peek } from "@/lib/store";
import type { Ctx } from "@/lib/mutations";
import * as M from "@/lib/mutations";
import { useToast } from "@/components/ui";

interface DB { data: AppData; me: User }
const DBContext = createContext<DB | null>(null);

export function DBProvider({ data, children }: { data: AppData; children: ReactNode }) {
  const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0]!;
  const v = useMemo(() => ({ data, me }), [data, me]);
  return <DBContext.Provider value={v}>{children}</DBContext.Provider>;
}

export function useDB() {
  const db = useContext(DBContext);
  if (!db) throw new Error("useDB must be used inside <DBProvider>");
  const { data, me } = db;
  const today = toISODate(clockNow());
  const fmt = useCallback((d: string | null | undefined) => formatDate(d, data.settings.dateFormat), [data.settings.dateFormat]);
  /** Runs a pure mutation with the current actor and clock. */
  const run = useCallback((fn: (d: AppData, c: Ctx) => AppData) => mutate((d) => fn(d, { now: clockNow(), actorId: d.settings.currentUserId })), []);
  return { data, me, today, fmt, run, now: clockNow };
}

/* ------------ UI actions (modals, confirm) ------------ */
export interface TaskModalRequest { taskId?: ID; projectId?: ID; dueDate?: string; status?: TaskStatus }
export interface ConfirmRequest { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean }
interface UI {
  openTask: (r?: TaskModalRequest) => void;
  openProject: (id?: ID | null) => void;
  confirm: (r: ConfirmRequest) => Promise<boolean>;
  openPalette: () => void;
  openHelp: () => void;
}
const UIContext = createContext<UI | null>(null);
export const UIProvider = UIContext.Provider;
export function useUI() {
  const ui = useContext(UIContext);
  if (!ui) throw new Error("useUI must be used inside the app shell");
  return ui;
}

/** Local state hook used by the shell to implement the promise-based confirm. */
export function useConfirmState() {
  const [req, setReq] = useState<(ConfirmRequest & { resolve: (v: boolean) => void }) | null>(null);
  const confirm = useCallback((r: ConfirmRequest) => new Promise<boolean>((resolve) => setReq({ ...r, resolve })), []);
  const settle = (v: boolean) => { req?.resolve(v); setReq(null); };
  return { req, confirm, settle };
}

/** Delete helpers that offer Undo for 5 seconds. */
export function useDeleteActions() {
  const toast = useToast();
  const deleteTask = useCallback((id: ID, label = "Task deleted") => {
    const d = peek();
    if (!d) return;
    const r = M.deleteTask(d, id, { now: clockNow(), actorId: d.settings.currentUserId });
    mutate(() => r.data);
    const removed = r.removed;
    if (removed) toast({ message: label, durationMs: 5000, action: { label: "Undo", onClick: () => mutate((x) => M.restoreTask(x, removed)) } });
  }, [toast]);
  const deleteComment = useCallback((id: ID) => {
    const d = peek();
    if (!d) return;
    const r = M.deleteComment(d, id);
    mutate(() => r.data);
    const comment = r.comment;
    if (comment) toast({ message: "Comment deleted", durationMs: 5000, action: { label: "Undo", onClick: () => mutate((x) => M.restoreComment(x, comment)) } });
  }, [toast]);
  const deleteSubtask = useCallback((taskId: ID, sid: ID) => {
    const d = peek();
    if (!d) return;
    const r = M.removeSubtask(d, taskId, sid);
    mutate(() => r.data);
    const sub = r.subtask;
    if (sub) toast({ message: "Subtask deleted", durationMs: 5000, action: { label: "Undo", onClick: () => mutate((x) => M.insertSubtask(x, taskId, sub, r.index)) } });
  }, [toast]);
  return { deleteTask, deleteComment, deleteSubtask };
}

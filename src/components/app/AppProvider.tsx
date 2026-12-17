"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, Modal, Spinner, useToast } from "@/components/ui";
import { makeId, deleteTask, restoreTask, addComment, deleteComment, restoreComment, type Ctx, type DeletedTask } from "@/lib/actions";
import { now, todayISO } from "@/lib/clock";
import { formatDate } from "@/lib/dates";
import { consumeCorruptFlag, getServerState, getState, setState, subscribe } from "@/lib/store";
import type { AppData, Comment, ID, TaskStatus, User } from "@/lib/types";
import { TaskFormModal } from "./TaskFormModal";
import { ProjectFormModal } from "./ProjectFormModal";

export interface TaskFormRequest { taskId?: ID; projectId?: ID; dueDate?: string; status?: TaskStatus }
export interface ConfirmRequest { title: string; message: string; confirmLabel?: string; danger?: boolean }

interface UiApi {
  openTask: (r?: TaskFormRequest) => void;
  openProject: (r?: { projectId?: ID }) => void;
  confirm: (r: ConfirmRequest) => Promise<boolean>;
}
const UiContext = createContext<UiApi | null>(null);

export function makeCtx(data: AppData): Ctx {
  return { now: now().toISOString(), today: todayISO(), actorId: data.settings.currentUserId, id: makeId };
}

/** Mutate the store with a pure action. Always reads the latest state. */
export function mutate<R extends { data: AppData }>(fn: (d: AppData, c: Ctx) => R): R;
export function mutate(fn: (d: AppData, c: Ctx) => AppData): void;
export function mutate(fn: (d: AppData, c: Ctx) => AppData | { data: AppData }): unknown {
  const d = getState()!;
  const r = fn(d, makeCtx(d));
  const next = "version" in r ? r : r.data;
  setState(next);
  return "version" in r ? undefined : r;
}

export function useAppData(): AppData | null {
  return useSyncExternalStore(subscribe, getState, getServerState);
}

export function useUi(): UiApi {
  const c = useContext(UiContext);
  if (!c) throw new Error("useUi outside AppProvider");
  return c;
}

export function useApp() {
  const data = useAppData();
  const ui = useUi();
  const toast = useToast();
  const ops = useOps(toast);
  if (!data) throw new Error("useApp used before data is ready; wrap in <Ready>");
  const me = data.users.find((u) => u.id === data.settings.currentUserId) ?? data.users[0]!;
  const fmt = (d: string | null | undefined) => formatDate(d, data.settings.dateFormat);
  return { data, me, today: todayISO(), fmt, toast, ...ui, mutate, ...ops };
}

/** Delete operations that offer Undo for 5 seconds. */
function useOps(toast: ReturnType<typeof useToast>) {
  return useMemo(
    () => ({
      deleteTasksUndo(ids: ID[], onDone?: () => void) {
        const removed: DeletedTask[] = [];
        mutate((d, c) => {
          let data = d;
          for (const id of ids) {
            const r = deleteTask(data, id, c);
            data = r.data;
            if (r.removed) removed.push(r.removed);
          }
          return data;
        });
        onDone?.();
        toast({
          message: ids.length === 1 ? "Task deleted" : `${ids.length} tasks deleted`,
          durationMs: 5000,
          action: { label: "Undo", onClick: () => mutate((d) => removed.reduce((acc, r) => restoreTask(acc, r), d)) },
        });
      },
      deleteCommentUndo(id: ID) {
        let removed: Comment | null = null;
        mutate((d) => {
          const r = deleteComment(d, id);
          removed = r.removed;
          return r.data;
        });
        toast({ message: "Comment deleted", durationMs: 5000, action: { label: "Undo", onClick: () => removed && mutate((d) => restoreComment(d, removed!)) } });
      },
      addComment(taskId: ID, body: string) {
        return mutate((d, c) => addComment(d, taskId, body, c)).comment;
      },
    }),
    [toast],
  );
}

/** Renders children only when persisted data has been loaded on the client. */
export function Ready({ children }: { children: ReactNode }) {
  const data = useAppData();
  if (!data) {
    return (
      <div className="flex min-h-[40dvh] items-center justify-center" aria-busy="true">
        <Spinner label="Loading data" />
      </div>
    );
  }
  return <>{children}</>;
}

function applyTheme(theme: "light" | "dark" | "system") {
  const resolved = theme === "system" ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
  document.documentElement.dataset.theme = resolved;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const data = useAppData();
  const toast = useToast();
  const theme = data?.settings.theme;
  const [taskReq, setTaskReq] = useState<TaskFormRequest | null>(null);
  const [projectReq, setProjectReq] = useState<{ projectId?: ID } | null>(null);
  const [confirmState, setConfirmState] = useState<(ConfirmRequest & { resolve: (v: boolean) => void }) | null>(null);

  useEffect(() => {
    if (consumeCorruptFlag()) toast({ message: "Saved data was corrupt or an unknown version. Demo data was restored.", tone: "danger", durationMs: 8000 });
  }, [toast]);

  useEffect(() => {
    if (!theme) return;
    applyTheme(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = () => applyTheme("system");
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [theme]);

  const confirm = useCallback((r: ConfirmRequest) => new Promise<boolean>((resolve) => setConfirmState({ ...r, resolve })), []);
  const api = useMemo<UiApi>(() => ({ openTask: (r = {}) => setTaskReq(r), openProject: (r = {}) => setProjectReq(r), confirm }), [confirm]);
  const close = (v: boolean) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };

  return (
    <UiContext.Provider value={api}>
      {children}
      {data && taskReq ? <TaskFormModal request={taskReq} onClose={() => setTaskReq(null)} /> : null}
      {data && projectReq ? <ProjectFormModal request={projectReq} onClose={() => setProjectReq(null)} /> : null}
      {confirmState ? (
        <Modal
          open
          onClose={() => close(false)}
          title={confirmState.title}
          footer={
            <>
              <Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
              <Button variant={confirmState.danger ? "danger" : "primary"} onClick={() => close(true)} autoFocus>{confirmState.confirmLabel ?? "Confirm"}</Button>
            </>
          }
        >
          <p className="text-sm">{confirmState.message}</p>
        </Modal>
      ) : null}
    </UiContext.Provider>
  );
}

export type { User };

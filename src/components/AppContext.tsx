"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Modal } from "@/components/ui";
import { today as clockToday } from "@/lib/clock";
import { formatDate } from "@/lib/dates";
import { taskCode } from "@/lib/ops";
import { update, useStoreData } from "@/lib/store";
import type { AppData, ID, Label, Project, Task, User, TaskStatus } from "@/lib/types";

/* ------------------------------- app data hook ------------------------------ */

export function useApp() {
  const data = useStoreData();
  if (!data) throw new Error("useApp must be used after data has loaded");
  return useAppFrom(data);
}

function useAppFrom(data: AppData) {
  return useMemo(() => {
    const users = new Map<ID, User>(data.users.map((u) => [u.id, u]));
    const projects = new Map<ID, Project>(data.projects.map((p) => [p.id, p]));
    const labels = new Map<ID, Label>(data.labels.map((l) => [l.id, l]));
    const me = users.get(data.settings.currentUserId) ?? data.users[0]!;
    const fmt = (d: string | null | undefined) => formatDate(d, data.settings.dateFormat);
    return {
      data,
      me,
      users,
      projects,
      labels,
      today: clockToday(),
      weekStartsOn: data.settings.weekStartsOn,
      fmt,
      code: (t: Task) => taskCode(data, t),
      /** Runs a pure transition as the current user. */
      act: (fn: (d: AppData, actorId: ID) => AppData) => update((d) => fn(d, d.settings.currentUserId)),
      update,
    };
  }, [data]);
}
export type AppApi = ReturnType<typeof useApp>;

/* --------------------------------- confirm ---------------------------------- */

interface ConfirmOptions { title: string; message: string; confirmLabel?: string; danger?: boolean }
const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);
export const useConfirm = () => {
  const c = useContext(ConfirmContext);
  if (!c) throw new Error("useConfirm outside provider");
  return c;
};

/* ------------------------------- task form modal ---------------------------- */

export interface TaskFormRequest { taskId?: ID; projectId?: ID; status?: TaskStatus; dueDate?: string }
interface UiContextValue {
  openTaskForm: (r?: TaskFormRequest) => void;
  closeTaskForm: () => void;
  taskForm: TaskFormRequest | null;
  openProjectForm: (projectId?: ID | null) => void;
  closeProjectForm: () => void;
  projectForm: { projectId: ID | null } | null;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
  helpOpen: boolean;
  setHelpOpen: (v: boolean) => void;
}
const UiContext = createContext<UiContextValue | null>(null);
export const useUi = () => {
  const c = useContext(UiContext);
  if (!c) throw new Error("useUi outside provider");
  return c;
};

export function UiProvider({ children }: { children: ReactNode }) {
  const [taskForm, setTaskForm] = useState<TaskFormRequest | null>(null);
  const [projectForm, setProjectForm] = useState<{ projectId: ID | null } | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const resolverRef = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => {
    resolverRef.current = resolve;
    setConfirmState({ ...o, resolve });
  }), []);
  const settle = (v: boolean) => {
    resolverRef.current?.(v);
    resolverRef.current = null;
    setConfirmState(null);
  };

  const value = useMemo<UiContextValue>(() => ({
    openTaskForm: (r) => setTaskForm(r ?? {}),
    closeTaskForm: () => setTaskForm(null),
    taskForm,
    openProjectForm: (id) => setProjectForm({ projectId: id ?? null }),
    closeProjectForm: () => setProjectForm(null),
    projectForm,
    paletteOpen, setPaletteOpen, helpOpen, setHelpOpen,
  }), [taskForm, projectForm, paletteOpen, helpOpen]);

  return (
    <UiContext.Provider value={value}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <Modal
          open={!!confirmState}
          onClose={() => settle(false)}
          title={confirmState?.title ?? "Confirm"}
          footer={
            <>
              <Button variant="secondary" onClick={() => settle(false)}>Cancel</Button>
              <Button variant={confirmState?.danger ? "danger" : "primary"} onClick={() => settle(true)}>{confirmState?.confirmLabel ?? "Confirm"}</Button>
            </>
          }
        >
          <p className="text-sm">{confirmState?.message}</p>
        </Modal>
      </ConfirmContext.Provider>
    </UiContext.Provider>
  );
}

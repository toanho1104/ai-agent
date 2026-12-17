"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@/components/ui";
import { useData } from "@/lib/store";
import type { ISODate, Project, Task, TaskStatus } from "@/lib/types";
import { CommandPalette } from "./CommandPalette";
import { ProjectFormModal } from "./ProjectFormModal";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { TaskFormModal } from "./TaskFormModal";

export interface NewTaskOptions { projectId?: string; status?: TaskStatus; dueDate?: ISODate }
export interface ConfirmOptions { title: string; message: string; confirmLabel?: string; danger?: boolean }
interface Ui {
  newTask: (o?: NewTaskOptions) => void;
  editTask: (t: Task) => void;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
  openPalette: () => void;
  openShortcuts: () => void;
  editProject: (p: Project | null) => void;
}
const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const c = useContext(UiContext);
  if (!c) throw new Error("useUi outside UiProvider");
  return c;
}

const NAV_KEYS: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };

function isTyping(el: EventTarget | null): boolean {
  const e = el as HTMLElement | null;
  if (!e || !e.tagName) return false;
  return ["INPUT", "TEXTAREA", "SELECT"].includes(e.tagName) || e.isContentEditable;
}

export function UiProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ready = useData() !== null;
  const [taskForm, setTaskForm] = useState<{ task?: Task; opts?: NewTaskOptions } | null>(null);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const [projectForm, setProjectForm] = useState<{ project: Project | null } | null>(null);

  const newTask = useCallback((o?: NewTaskOptions) => setTaskForm({ opts: o }), []);
  const editTask = useCallback((task: Task) => setTaskForm({ task }), []);
  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ ...o, resolve })), []);
  const settle = (v: boolean) => { confirmState?.resolve(v); setConfirmState(null); };

  const ui = useMemo<Ui>(() => ({
    newTask, editTask, confirm,
    openPalette: () => setPalette(true),
    openShortcuts: () => setShortcuts(true),
    editProject: (p) => setProjectForm({ project: p }),
  }), [newTask, editTask, confirm]);

  useEffect(() => {
    if (!ready) return;
    let g = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector("dialog[open]")) return;
      if (g) {
        g = false;
        const dest = NAV_KEYS[e.key];
        if (dest) { e.preventDefault(); router.push(dest); }
        return;
      }
      if (e.key === "?") { e.preventDefault(); setShortcuts(true); }
      else if (e.key === "n") { e.preventDefault(); setTaskForm({}); }
      else if (e.key === "g") { g = true; clearTimeout(timer); timer = setTimeout(() => { g = false; }, 1200); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(timer); };
  }, [ready, router]);

  return (
    <UiContext.Provider value={ui}>
      {children}
      {ready ? (
        <>
          <TaskFormModal open={taskForm !== null} onClose={() => setTaskForm(null)} task={taskForm?.task} opts={taskForm?.opts} />
          <ProjectFormModal open={projectForm !== null} onClose={() => setProjectForm(null)} project={projectForm?.project ?? null} />
          <CommandPalette open={palette} onClose={() => setPalette(false)} />
          <ShortcutsDialog open={shortcuts} onClose={() => setShortcuts(false)} />
        </>
      ) : null}
      <Modal
        open={confirmState !== null}
        onClose={() => settle(false)}
        title={confirmState?.title ?? "Confirm"}
        footer={
          <>
            <Button variant="secondary" onClick={() => settle(false)}>Cancel</Button>
            <Button variant={confirmState?.danger === false ? "primary" : "danger"} onClick={() => settle(true)}>{confirmState?.confirmLabel ?? "Confirm"}</Button>
          </>
        }
      >
        <p className="text-sm">{confirmState?.message}</p>
      </Modal>
    </UiContext.Provider>
  );
}

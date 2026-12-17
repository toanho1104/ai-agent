"use client";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@/components/ui";
import { TaskFormModal, type TaskFormOptions } from "./TaskForm";
import { ProjectFormModal, type ProjectFormOptions } from "./ProjectForm";
import { CommandPalette } from "./CommandPalette";
import { ShortcutsHelp } from "./ShortcutsHelp";
import { useApp } from "@/components/AppProvider";

export interface ConfirmOptions { title: string; message: string; confirmLabel?: string; danger?: boolean }

interface UiContextValue {
  openTaskForm(o?: TaskFormOptions): void;
  openProjectForm(o?: ProjectFormOptions): void;
  confirm(o: ConfirmOptions): Promise<boolean>;
  openPalette(): void;
  openHelp(): void;
}
const UiContext = createContext<UiContextValue | null>(null);
export function useUi(): UiContextValue {
  const v = use(UiContext);
  if (!v) throw new Error("useUi must be used inside <UiProvider>");
  return v;
}

function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function UiProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { actions } = useApp();
  const [taskForm, setTaskForm] = useState<TaskFormOptions | null>(null);
  const [projectForm, setProjectForm] = useState<ProjectFormOptions | null>(null);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const gPending = useRef<number | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ ...o, resolve })), []);
  const closeConfirm = useCallback((v: boolean) => {
    setConfirmState((s) => { s?.resolve(v); return null; });
  }, []);

  const value = useMemo<UiContextValue>(() => ({
    openTaskForm: (o = {}) => setTaskForm(o),
    openProjectForm: (o = {}) => setProjectForm(o),
    confirm,
    openPalette: () => setPalette(true),
    openHelp: () => setHelp(true),
  }), [confirm]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || document.querySelector("dialog[open]")) return;
      if (gPending.current !== null) {
        window.clearTimeout(gPending.current);
        gPending.current = null;
        const dest: Record<string, string> = { d: "/", p: "/projects", t: "/tasks", c: "/calendar" };
        const to = dest[e.key.toLowerCase()];
        if (to) { e.preventDefault(); router.push(to); return; }
      }
      if (e.key === "?") { e.preventDefault(); setHelp(true); }
      else if (e.key === "n") { e.preventDefault(); setTaskForm({}); }
      else if (e.key === "g") gPending.current = window.setTimeout(() => { gPending.current = null; }, 1500);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <UiContext value={value}>
      {children}
      <TaskFormModal options={taskForm} onClose={() => setTaskForm(null)} />
      <ProjectFormModal options={projectForm} onClose={() => setProjectForm(null)} />
      <Modal
        open={confirmState !== null}
        onClose={() => closeConfirm(false)}
        title={confirmState?.title ?? "Confirm"}
        footer={
          <>
            <Button variant="secondary" onClick={() => closeConfirm(false)}>Cancel</Button>
            <Button variant={confirmState?.danger === false ? "primary" : "danger"} onClick={() => closeConfirm(true)}>{confirmState?.confirmLabel ?? "Confirm"}</Button>
          </>
        }
      >
        <p>{confirmState?.message}</p>
      </Modal>
      <CommandPalette open={palette} onClose={() => setPalette(false)} onNewTask={() => setTaskForm({})} onNewProject={() => setProjectForm({})} onHelp={() => setHelp(true)} onToggleTheme={() => actions.updateSettings({ theme: document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark" })} />
      <ShortcutsHelp open={help} onClose={() => setHelp(false)} />
    </UiContext>
  );
}

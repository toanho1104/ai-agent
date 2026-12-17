"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { ID, ISODate, TaskStatus } from "@/lib/types";

export type TaskFormState = { taskId?: ID; projectId?: ID; dueDate?: ISODate; status?: TaskStatus };
export type ConfirmOptions = { title: string; message: string; confirmLabel?: string; tone?: "danger" | "primary" };

export interface UIApi {
  openTaskForm(o?: TaskFormState): void;
  openPalette(): void;
  openHelp(): void;
  confirm(o: ConfirmOptions): Promise<boolean>;
}

/** State read by the hosts (task form modal, palette, help, confirm dialog) rendered in AppProviders. */
export interface UIHostState {
  taskForm: TaskFormState | null;
  closeTaskForm(): void;
  paletteOpen: boolean;
  setPaletteOpen(open: boolean): void;
  helpOpen: boolean;
  setHelpOpen(open: boolean): void;
  confirmState: ConfirmOptions | null;
  resolveConfirm(result: boolean): void;
}

const UIContext = createContext<UIApi | null>(null);
const HostContext = createContext<UIHostState | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [taskForm, setTaskForm] = useState<TaskFormState | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const resolveConfirm = useCallback((result: boolean) => {
    const r = resolver.current;
    resolver.current = null; // idempotent: a dialog close event after a button click is a no-op
    setConfirmState(null);
    r?.(result);
  }, []);

  const api = useMemo<UIApi>(
    () => ({
      openTaskForm: (o) => setTaskForm(o ?? {}),
      openPalette: () => setPaletteOpen(true),
      openHelp: () => setHelpOpen(true),
      confirm: (o) =>
        new Promise<boolean>((resolve) => {
          resolver.current?.(false);
          resolver.current = resolve;
          setConfirmState(o);
        }),
    }),
    [],
  );

  const host = useMemo<UIHostState>(
    () => ({
      taskForm,
      closeTaskForm: () => setTaskForm(null),
      paletteOpen,
      setPaletteOpen,
      helpOpen,
      setHelpOpen,
      confirmState,
      resolveConfirm,
    }),
    [taskForm, paletteOpen, helpOpen, confirmState, resolveConfirm],
  );

  return (
    <UIContext.Provider value={api}>
      <HostContext.Provider value={host}>{children}</HostContext.Provider>
    </UIContext.Provider>
  );
}

export function useUI(): UIApi {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside <UIProvider>");
  return ctx;
}

export function useUIHost(): UIHostState {
  const ctx = useContext(HostContext);
  if (!ctx) throw new Error("useUIHost must be used inside <UIProvider>");
  return ctx;
}

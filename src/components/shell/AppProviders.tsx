"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Spinner, ToastProvider, useToast } from "@/components/ui";
import { TaskFormModal, type TaskModalOpts } from "@/components/tasks/TaskFormModal";
import { useAppData, useLoadError } from "@/lib/store";
import { resolveTheme } from "@/lib/shell";

const TaskModalCtx = createContext<{ open: (opts?: TaskModalOpts) => void }>({ open: () => {} });
export const useTaskModal = () => useContext(TaskModalCtx);

function Inner({ children }: { children: ReactNode }) {
  const data = useAppData();
  const loadError = useLoadError();
  const toast = useToast();
  const theme = data?.settings.theme;
  const [modal, setModal] = useState<{ opts: TaskModalOpts } | null>(null);
  const open = useCallback((opts: TaskModalOpts = {}) => setModal({ opts }), []);
  const ctx = useMemo(() => ({ open }), [open]);

  useEffect(() => {
    if (loadError) toast({ message: "Saved data was unreadable; sample data was loaded.", tone: "danger" });
  }, [loadError, toast]);

  useEffect(() => {
    if (!theme) return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = resolveTheme(theme, mq.matches); };
    apply();
    if (theme !== "system") return;
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  if (!data) return <div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading data" /></div>;
  return (
    <TaskModalCtx.Provider value={ctx}>
      {children}
      <TaskFormModal open={!!modal} onClose={() => setModal(null)} opts={modal?.opts ?? {}} />
    </TaskModalCtx.Provider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return <ToastProvider><Inner>{children}</Inner></ToastProvider>;
}

"use client";
import { useEffect, type ReactNode } from "react";
import { TaskFormModal } from "@/components/task/TaskFormModal";
import { ConfirmDialog, Spinner, ToastProvider, useToast } from "@/components/ui";
import { UIProvider, useUIHost } from "@/components/ui-state";
import { consumeRecoveredFlag } from "@/store/store";
import { useData } from "@/store/hooks";
import { CommandPalette } from "./CommandPalette";
import { GlobalShortcuts, ShortcutsHelp } from "./ShortcutsHelp";
import { ThemeApplier } from "./ThemeApplier";

/** Renders a spinner until the store has loaded on the client (server snapshot is null). */
function StoreGate({ children }: { children: ReactNode }) {
  const data = useData();
  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <Spinner label="Loading data" />
      </div>
    );
  }
  return <>{children}</>;
}

function RecoveredNotice() {
  const toast = useToast();
  useEffect(() => {
    if (consumeRecoveredFlag()) toast({ message: "Saved data was unreadable; demo data restored.", tone: "danger", durationMs: 8000 });
  }, [toast]);
  return null;
}

function Hosts() {
  const { taskForm, closeTaskForm, confirmState, resolveConfirm } = useUIHost();
  return (
    <>
      <TaskFormModal state={taskForm} onClose={closeTaskForm} />
      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
      <CommandPalette />
      <ShortcutsHelp />
      <GlobalShortcuts />
    </>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <StoreGate>
        <ThemeApplier />
        <RecoveredNotice />
        <UIProvider>
          <Hosts />
          {children}
        </UIProvider>
      </StoreGate>
    </ToastProvider>
  );
}

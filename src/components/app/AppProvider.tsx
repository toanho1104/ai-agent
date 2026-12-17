"use client";
import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Spinner, useToast } from "@/components/ui";
import type { Ctx, Result } from "@/lib/actions";
import { formatDate, nowISO, todayISO } from "@/lib/dates";
import { getServerSnapshot, getSnapshot, setData, subscribe, takeLoadIssue } from "@/lib/store";
import type { AppData, User } from "@/lib/types";

const DataContext = createContext<AppData | null>(null);

/** Subscribes to the localStorage-backed store. Renders a spinner on the server and until data is loaded. */
export function DataProvider({ children }: { children: ReactNode }) {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const toast = useToast();
  const ready = data !== null;
  useEffect(() => {
    if (!ready) return;
    const issue = takeLoadIssue();
    if (issue) toast({ message: issue, tone: "danger", durationMs: 8000 });
  }, [ready, toast]);
  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg">
        <Spinner label="Loading TeamDesk" />
      </div>
    );
  }
  return <DataContext value={data}>{children}</DataContext>;
}

export function useData(): AppData {
  const d = useContext(DataContext);
  if (!d) throw new Error("useData must be used inside <DataProvider>");
  return d;
}
export function useMe(): User {
  const d = useData();
  return d.users.find((u) => u.id === d.settings.currentUserId) ?? d.users[0]!;
}
export function useFmt(): (iso: string | null | undefined) => string {
  const { dateFormat } = useData().settings;
  return useCallback((iso) => formatDate(iso, dateFormat), [dateFormat]);
}
export function useToday(): string {
  return todayISO();
}

/** Runs a pure action against the latest stored data (never a stale render snapshot) and persists the result. */
export function useMutate() {
  return useCallback(<R extends Result>(fn: (d: AppData, c: Ctx) => R): R => {
    const cur = getSnapshot()!;
    const r = fn(cur, { actorId: cur.settings.currentUserId, now: nowISO() });
    setData(r.data);
    return r;
  }, []);
}
export function useReplaceData() {
  return useCallback((d: AppData) => setData(d), []);
}

"use client";
import { useMemo, useSyncExternalStore } from "react";
import { today as clockToday } from "@/lib/clock";
import { formatDate } from "@/lib/dates";
import { taskCode } from "@/lib/filters";
import type { AppData, ID, ISODate, Label, Project, Task, User } from "@/lib/types";
import { getData, subscribe } from "./store";

const serverSnapshot = () => null;

/** null on the server and during hydration; the loaded data afterwards. */
export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, getData, serverSnapshot);
}

/** Call only below StoreGate. */
export function useLoaded(): AppData {
  const d = useData();
  if (!d) throw new Error("useLoaded must be used below <StoreGate>");
  return d;
}

export function useCurrentUser(): User {
  const d = useLoaded();
  return d.users.find((u) => u.id === d.settings.currentUserId) ?? d.users[0]!;
}

export function useFmt(): { date(iso: ISODate | null): string; weekStartsOn: 0 | 1; today: ISODate } {
  const { dateFormat, weekStartsOn } = useLoaded().settings;
  const today = clockToday();
  return useMemo(
    () => ({ date: (iso: ISODate | null) => (iso ? formatDate(iso, dateFormat) : "—"), weekStartsOn, today }),
    [dateFormat, weekStartsOn, today],
  );
}

export function useTaskLookup(): {
  project(id: ID): Project | undefined;
  user(id: ID): User | undefined;
  label(id: ID): Label | undefined;
  code(task: Task): string;
} {
  const d = useLoaded();
  return useMemo(() => {
    const projects = new Map(d.projects.map((p) => [p.id, p]));
    const users = new Map(d.users.map((u) => [u.id, u]));
    const labels = new Map(d.labels.map((l) => [l.id, l]));
    return {
      project: (id) => projects.get(id),
      user: (id) => users.get(id),
      label: (id) => labels.get(id),
      code: (task) => taskCode(task, d.projects),
    };
  }, [d.projects, d.users, d.labels]);
}

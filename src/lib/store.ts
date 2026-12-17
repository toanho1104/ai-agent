import { useSyncExternalStore } from "react";
import { loadData, saveData, STORAGE_KEY } from "./storage";
import { formatDate } from "./dates";
import { currentUser } from "./selectors";
import type { AppData, ID, ISODate, User } from "./types";

/**
 * Client-side store: one AppData object persisted to localStorage on every write.
 * The server snapshot is null, so data-dependent UI renders only after hydration.
 */
let state: AppData | null = null;
let loadError: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const r = loadData(window.localStorage);
  state = r.data;
  loadError = r.error;
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    const next = loadData(window.localStorage);
    state = next.data;
    emit();
  });
}
function emit() { listeners.forEach((l) => l()); }
function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; }
const getSnapshot = (): AppData | null => { ensureLoaded(); return state; };
const getServerSnapshot = (): AppData | null => null;

/** Applies a pure update and persists immediately. */
export function commit(fn: (d: AppData) => AppData): void {
  ensureLoaded();
  if (!state) return;
  const next = fn(state);
  if (next === state) return;
  state = next;
  saveData(typeof window !== "undefined" ? window.localStorage : null, next);
  emit();
}
/** Like commit, but passes the current (acting) user id. */
export function act(fn: (d: AppData, actorId: ID) => AppData): void {
  commit((d) => fn(d, d.settings.currentUserId));
}
/** Replaces everything (import / reset). */
export function replaceData(data: AppData): void {
  ensureLoaded();
  state = data;
  loadError = null;
  saveData(window.localStorage, data);
  emit();
}
export function consumeLoadError(): string | null {
  ensureLoaded();
  const e = loadError;
  loadError = null;
  return e;
}

export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
/** For components rendered only after the shell has confirmed data is loaded. */
export function useDB(): AppData {
  const d = useData();
  if (!d) throw new Error("useDB called before data was loaded");
  return d;
}
export function useMe(): User {
  return currentUser(useDB());
}
export function useFormatDate(): (d: ISODate | null | undefined) => string {
  const fmt = useDB().settings.dateFormat;
  return (d) => formatDate(d, fmt);
}

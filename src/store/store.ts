import type { AppData } from "@/lib/types";
import { loadData, saveData } from "@/lib/storage";

let data: AppData | null = null;
let loaded = false;
let recovered = false;
const listeners = new Set<() => void>();

function ensureLoaded(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  const r = loadData(storage ?? { getItem: () => null });
  data = r.data;
  recovered = r.recovered;
  // Replace unreadable data right away so it (and the recovery toast) does not come back on every reload.
  if (r.recovered && storage) saveData(storage as Storage, r.data);
}

function emit(): void {
  listeners.forEach((l) => l());
}

/** Client snapshot: loads from localStorage on first call. Server: null. */
export function getData(): AppData | null {
  ensureLoaded();
  return data;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function persist(next: AppData): void {
  data = next;
  try {
    saveData(window.localStorage, next);
  } catch {
    // storage unavailable: keep in memory
  }
  emit();
}

export function dispatch(fn: (d: AppData) => AppData): void {
  const cur = getData();
  if (!cur) return;
  const next = fn(cur);
  if (next === cur) return;
  persist(next);
}

export function replaceData(d: AppData): void {
  ensureLoaded();
  persist(d);
}

/** True once if stored data was unreadable and seed data replaced it. */
export function consumeRecoveredFlag(): boolean {
  const r = recovered;
  recovered = false;
  return r;
}

/** Tests only. */
export function resetStoreForTests(): void {
  data = null;
  loaded = false;
  recovered = false;
  listeners.clear();
}

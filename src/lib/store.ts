import { createSeedData } from "@/data/seed";
import { STORAGE_KEY } from "./constants";
import { validateImport } from "./importData";
import type { AppData } from "./types";

/** Module-level external store over localStorage (read with useSyncExternalStore; null on the server). */
let state: AppData | null = null;
let loadIssue: string | null = null;
const listeners = new Set<() => void>();

function persist(d: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or unavailable: keep working in memory */
  }
}

function load(): AppData {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  if (raw === null) {
    const seed = createSeedData();
    persist(seed);
    return seed;
  }
  const r = validateImport(raw);
  if (r.ok) return r.data;
  loadIssue = "Saved data was corrupt or from an unknown version. Demo data was restored.";
  const seed = createSeedData();
  persist(seed);
  return seed;
}

export function getSnapshot(): AppData | null {
  if (state === null && typeof window !== "undefined") state = load();
  return state;
}
export function getServerSnapshot(): AppData | null {
  return null;
}
export function subscribe(l: () => void): () => void {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || e.newValue === null) return;
    const r = validateImport(e.newValue);
    if (r.ok) {
      state = r.data;
      listeners.forEach((x) => x());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}
export function setData(d: AppData): void {
  state = d;
  persist(d);
  listeners.forEach((l) => l());
}
export function takeLoadIssue(): string | null {
  const i = loadIssue;
  loadIssue = null;
  return i;
}

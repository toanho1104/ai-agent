import type { AppData } from "./types";
import { loadData, saveData, STORAGE_KEY } from "./storage";

/** Browser-side external store: one AppData object persisted to localStorage on every write. */
let state: AppData | null = null;
let recovered = false;
let wired = false;
const listeners = new Set<() => void>();

function emit() { listeners.forEach((l) => l()); }

function ensure(): AppData | null {
  if (typeof window === "undefined") return null;
  if (!state) {
    const res = loadData(window.localStorage);
    state = res.data;
    recovered = res.recovered;
  }
  if (!wired) {
    wired = true;
    window.addEventListener("storage", (e) => {
      if (e.key !== STORAGE_KEY) return;
      state = null;
      emit();
    });
  }
  return state;
}

export function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
export function getSnapshot(): AppData | null { return ensure(); }
export function getServerSnapshot(): null { return null; }
export function getData(): AppData {
  const d = ensure();
  if (!d) throw new Error("Data store is only available in the browser");
  return d;
}
export function setData(next: AppData | ((d: AppData) => AppData)): boolean {
  const cur = getData();
  const value = typeof next === "function" ? next(cur) : next;
  if (value === cur) return true;
  state = value;
  const ok = saveData(window.localStorage, value);
  emit();
  return ok;
}
/** True once if the stored data was corrupt and seed data was substituted. */
export function consumeRecovered(): boolean {
  const r = recovered;
  recovered = false;
  return r;
}

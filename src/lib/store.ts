import { createSeedData } from "@/data/seed";
import { validateAppData } from "./validate";
import type { AppData } from "./types";
import { useSyncExternalStore } from "react";

export const STORAGE_KEY = "teamdesk:data";
let state: AppData | null = null;
let loadError: string | null = null;
const listeners = new Set<() => void>();

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* quota or private mode: keep working in memory */ }
}
function read(): AppData {
  let raw: string | null = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  if (raw === null) return createSeedData();
  try {
    const v = validateAppData(JSON.parse(raw));
    if (v.ok) return v.data;
  } catch { /* fall through */ }
  loadError = "Saved data was corrupt or from an unknown version. Demo data was loaded instead.";
  return createSeedData();
}
function init() {
  if (state || typeof window === "undefined") return;
  state = read();
  if (loadError) persist();
}
const emit = () => listeners.forEach((l) => l());

let bound = false;
function subscribe(l: () => void) {
  init();
  listeners.add(l);
  if (!bound) {
    bound = true;
    // Keep tabs in sync.
    window.addEventListener("storage", (e) => { if (e.key === STORAGE_KEY) { state = read(); emit(); } });
  }
  return () => listeners.delete(l);
}
export function mutate(fn: (d: AppData) => AppData) {
  init();
  state = fn(state!);
  persist();
  emit();
}
export const replaceData = (d: AppData) => mutate(() => d);
export const getData = () => { init(); return state; };
export function takeLoadError() { const e = loadError; loadError = null; return e; }
export const useStoreData = () => useSyncExternalStore(subscribe, getData, () => null);

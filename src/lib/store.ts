import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";
import { parseStored } from "./validate";

export const STORAGE_KEY = "teamdesk:data";

let state: AppData | null = null;
let loaded = false;
let corrupt = false;
const listeners = new Set<() => void>();

function persist(d: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or unavailable: keep working in memory */
  }
}

function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  const parsed = parseStored(raw);
  if (raw != null && !parsed) corrupt = true;
  state = parsed ?? createSeedData();
  if (!parsed) persist(state);
}

export function getState(): AppData | null {
  if (typeof window === "undefined") return null;
  ensureLoaded();
  return state;
}
export function getServerState(): AppData | null {
  return null;
}
export function setState(next: AppData) {
  ensureLoaded();
  state = next;
  persist(next);
  listeners.forEach((l) => l());
}
export function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
/** True once if stored data was corrupt and was replaced by the seed. */
export function consumeCorruptFlag(): boolean {
  ensureLoaded();
  const c = corrupt;
  corrupt = false;
  return c;
}
/** Test helper */
export function resetStoreForTests() {
  state = null;
  loaded = false;
  corrupt = false;
}

"use client";
import { useSyncExternalStore } from "react";
import type { AppData } from "./types";
import { createSeedData } from "@/data/seed";
import { validateAppData } from "./importData";

export const STORAGE_KEY = "teamdesk:data";

let state: AppData | null = null;
let loaded = false;
let loadError: string | null = null;
const listeners = new Set<() => void>();

function persist(d: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or unavailable: keep in-memory state */
  }
}

/** Reads localStorage once on the client. Corrupt or unknown-version data falls back to seed data. */
export function loadData(): AppData {
  let raw: string | null = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
  if (raw === null) {
    const seed = createSeedData();
    persist(seed);
    return seed;
  }
  try {
    const res = validateAppData(JSON.parse(raw));
    if (res.ok) return res.data;
    loadError = "Saved data was invalid or from an unknown version, so demo data was loaded.";
  } catch {
    loadError = "Saved data was corrupt, so demo data was loaded.";
  }
  const seed = createSeedData();
  persist(seed);
  return seed;
}

function ensure() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    state = loadData();
  }
}

export function getSnapshot(): AppData | null {
  ensure();
  return state;
}
export const getServerSnapshot = (): AppData | null => null;

export function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    const res = (() => { try { return validateAppData(JSON.parse(e.newValue)); } catch { return null; } })();
    if (res?.ok) { state = res.data; listeners.forEach((x) => x()); }
  };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

/** Synchronously updates and persists the data. */
export function mutate(fn: (d: AppData) => AppData) {
  ensure();
  if (!state) return;
  const next = fn(state);
  if (next === state) return;
  state = next;
  persist(next);
  listeners.forEach((l) => l());
}
export function replaceData(d: AppData) { mutate(() => d); }
export function takeLoadError(): string | null { const e = loadError; loadError = null; return e; }
export function peek(): AppData | null { ensure(); return state; }

/** Test helper: reset module state. */
export function _resetStoreForTests() { state = null; loaded = false; loadError = null; listeners.clear(); }

export function useData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

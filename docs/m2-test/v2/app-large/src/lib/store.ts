"use client";
import { useSyncExternalStore } from "react";
import { parseData, STORAGE_KEY } from "./storage";
import type { AppData } from "./types";

let state: AppData | null = null;
const listeners = new Set<() => void>();

function read(): AppData {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  return parseData(raw);
}

function getSnapshot(): AppData {
  if (!state) state = read();
  return state;
}

function emit() { listeners.forEach((l) => l()); }

function onStorage(e: StorageEvent) {
  if (e.key === STORAGE_KEY || e.key === null) { state = read(); emit(); }
}

function subscribe(l: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(l);
  return () => {
    listeners.delete(l);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Replace the data and persist immediately. */
export function updateData(fn: (d: AppData) => AppData): void {
  const next = fn(getSnapshot());
  state = next;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* quota or unavailable */ }
  emit();
}

/** AppData shared by all pages; null until the client has loaded it. */
export function useAppData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

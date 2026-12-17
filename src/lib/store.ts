"use client";
import { useCallback, useSyncExternalStore } from "react";
import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";

export const STORAGE_KEY = "teamdesk:data";

let data: AppData | null = null;
let loadError = false;
const listeners = new Set<() => void>();

const REQUIRED = ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"] as const;

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return createSeedData();
    const parsed = JSON.parse(raw) as AppData | null;
    if (parsed && parsed.version === 1 && REQUIRED.every((k) => Array.isArray(parsed[k])) && parsed.settings) return parsed;
  } catch {
    // fall through to seed
  }
  loadError = true;
  return createSeedData();
}

function persist(d: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    // quota/private mode: keep working in memory
  }
}

export function getData(): AppData {
  if (!data) data = load();
  return data;
}

export function replaceData(d: AppData): void {
  data = d;
  persist(d);
  listeners.forEach((l) => l());
}

export function resetToSeed(): void {
  replaceData(createSeedData());
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** null until loaded on the client (server render is always null). */
export function useAppData(): AppData | null {
  return useSyncExternalStore(subscribe, getData, () => null);
}

export function useUpdate(): (fn: (d: AppData) => AppData) => void {
  return useCallback((fn) => replaceData(fn(getData())), []);
}

export function getLoadError(): boolean {
  getData();
  return loadError;
}

export function useLoadError(): boolean {
  return useSyncExternalStore(subscribe, getLoadError, () => false);
}

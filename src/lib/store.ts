"use client";
import { useSyncExternalStore } from "react";
import { createSeedData } from "@/data/seed";
import { loadData, saveData, STORAGE_KEY } from "./storage";
import type { AppData } from "./types";

type Listener = () => void;
let current: AppData | null = null;
let corrupt = false;
const listeners = new Set<Listener>();

function init(): AppData {
  if (current) return current;
  const r = loadData();
  current = r.data;
  corrupt = r.corrupt;
  return current;
}

function emit() { listeners.forEach((l) => l()); }

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      current = loadData().data;
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}

export const getSnapshot = (): AppData => init();
export const getServerSnapshot = (): AppData | null => null;

/** Applies a pure transition and persists it immediately. */
export function update(fn: (d: AppData) => AppData): void {
  const next = fn(init());
  if (next === current) return;
  current = next;
  saveData(next);
  emit();
}

export function replaceData(d: AppData): void { update(() => d); }
export function resetData(): void { update(() => createSeedData()); }

/** True once if stored data was unreadable and seed data was used instead. */
export function consumeCorruptFlag(): boolean {
  const c = corrupt;
  corrupt = false;
  return c;
}

export function useStoreData(): AppData | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

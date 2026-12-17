import type { AppData } from "./types";
import { createSeedData } from "@/data/seed";
import { validateAppData } from "./importData";

export const STORAGE_KEY = "teamdesk:data";

export interface LoadResult { data: AppData; recovered: boolean }

/** Reads and validates stored data; falls back to seed data (recovered = true) when corrupt or unknown version. */
export function loadData(storage: Pick<Storage, "getItem" | "setItem">): LoadResult {
  let raw: string | null = null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { /* storage unavailable */ }
  if (raw === null) {
    const data = createSeedData();
    saveData(storage, data);
    return { data, recovered: false };
  }
  try {
    const res = validateAppData(JSON.parse(raw));
    if (res.ok) return { data: res.data, recovered: false };
  } catch { /* fall through */ }
  const data = createSeedData();
  saveData(storage, data);
  return { data, recovered: true };
}
export function saveData(storage: Pick<Storage, "setItem">, data: AppData): boolean {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; } catch { return false; }
}

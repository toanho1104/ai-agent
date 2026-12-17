import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";
import { validateImport } from "./validate";

export const STORAGE_KEY = "teamdesk:data";

export interface LoadResult { data: AppData; corrupt: boolean }

export function parseStored(raw: string | null): LoadResult {
  if (raw === null) return { data: createSeedData(), corrupt: false };
  try {
    const res = validateImport(JSON.parse(raw));
    if (res.ok && res.data) return { data: res.data, corrupt: false };
  } catch {
    /* fall through */
  }
  return { data: createSeedData(), corrupt: true };
}

export function loadData(storage: Pick<Storage, "getItem"> = localStorage): LoadResult {
  let raw: string | null = null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { /* unavailable */ }
  return parseStored(raw);
}

export function saveData(data: AppData, storage: Pick<Storage, "setItem"> = localStorage): void {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* quota / unavailable */ }
}

import { createSeedData } from "@/data/seed";
import { validateAppData } from "./importData";
import type { AppData } from "./types";

export const STORAGE_KEY = "teamdesk:data";

export interface LoadResult { data: AppData; error: string | null }

export function loadData(storage: Pick<Storage, "getItem"> | null): LoadResult {
  if (!storage) return { data: createSeedData(), error: null };
  let raw: string | null;
  try { raw = storage.getItem(STORAGE_KEY); } catch { return { data: createSeedData(), error: "Storage is unavailable. Changes will not be saved." }; }
  if (raw === null) return { data: createSeedData(), error: null };
  const res = validateAppData(raw);
  if (res.ok) return { data: res.data, error: null };
  return { data: createSeedData(), error: "Saved data was unreadable or from an unknown version. Demo data was loaded instead." };
}

export function saveData(storage: Pick<Storage, "setItem"> | null, data: AppData): boolean {
  if (!storage) return false;
  try { storage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; } catch { return false; }
}

import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";
import { parseImport } from "./validate";

export const STORAGE_KEY = "teamdesk:data";

/** Never throws: missing key -> seed; corrupt / unknown version / wrong shape -> seed with recovered = true. */
export function loadData(storage: Pick<Storage, "getItem">): { data: AppData; recovered: boolean } {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { data: createSeedData(), recovered: true };
  }
  if (raw === null || raw === undefined) return { data: createSeedData(), recovered: false };
  const r = parseImport(raw);
  if (r.ok) return { data: r.data, recovered: false };
  return { data: createSeedData(), recovered: true };
}

export function saveData(storage: Pick<Storage, "setItem">, data: AppData): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Quota exceeded or storage unavailable: keep working in memory.
  }
}

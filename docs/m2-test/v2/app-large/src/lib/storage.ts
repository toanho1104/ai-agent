import { createSeedData } from "@/data/seed";
import type { AppData } from "./types";

export const STORAGE_KEY = "teamdesk:data";

function isAppData(v: unknown): v is AppData {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  return (
    d.version === 1 &&
    ["users", "projects", "labels", "tasks", "comments", "activity", "notifications"].every((k) => Array.isArray(d[k])) &&
    !!d.settings && typeof d.settings === "object"
  );
}

/** Parse stored JSON; null/corrupt/unknown version → seed data. */
export function parseData(raw: string | null): AppData {
  if (raw === null) return createSeedData();
  try {
    const v: unknown = JSON.parse(raw);
    return isAppData(v) ? v : createSeedData();
  } catch {
    return createSeedData();
  }
}

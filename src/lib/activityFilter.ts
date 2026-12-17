import type { Activity, ActivityType, ID } from "./types";

/** Newest first; empty/undefined filters match everything. */
export function filterActivity(list: Activity[], projectId?: ID, type?: ActivityType): Activity[] {
  return list
    .filter((a) => (!projectId || a.projectId === projectId) && (!type || a.type === type))
    .sort((a, b) => b.at.localeCompare(a.at));
}

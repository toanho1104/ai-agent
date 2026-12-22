import { localDay } from "../stats";
import type { Activity, ActivityType, AppData, ISODate } from "../types";
import { bucketBy } from "../util/collections";

/** The latest activity entries, newest first, at most `limit`. */
export function recentActivity(data: AppData, limit = 10): Activity[] {
  return [...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export interface FeedGroup { day: ISODate; items: Activity[] }

/** Recent activity grouped by calendar day; the first group is the most recent day. */
export function feedGroups(data: AppData, limit = 20): FeedGroup[] {
  const groups = bucketBy(recentActivity(data, limit), (a) => localDay(a.at) ?? "");
  return [...groups.entries()].map(([day, items]) => ({ day, items }));
}

/** Short verb for an activity type: "created", "commented", "moved"… */
export function activityVerb(type: ActivityType): string {
  if (type.endsWith(".created")) return type === "comment.created" ? "commented" : "created";
  if (type === "task.status") return "moved";
  if (type.endsWith(".archived")) return "archived";
  if (type.endsWith(".deleted") || type.endsWith(".removed")) return "removed";
  return "updated";
}

/** Activity of one project, newest first. */
export function projectActivity(data: AppData, projectId: string): Activity[] {
  return recentActivity(data, data.activity.length).filter((a) => a.projectId === projectId);
}

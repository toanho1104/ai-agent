import { recentActivity } from "../activity/feed";
import { capacityRows } from "../people/capacity";
import type { AppData, ISODate, ISODateTime } from "../types";
import { mean } from "../util/num";
import { metricValue } from "./registry";

/** How long ago a moment was, in words: "just now", "5 min ago", "3 h ago", "2 d ago". */
export function sinceLabel(ts: ISODateTime, now: Date): string {
  const min = Math.floor((now.getTime() - new Date(ts).getTime()) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 60 * 24) return `${Math.floor(min / 60)} h ago`;
  return `${Math.floor(min / (60 * 24))} d ago`;
}

/** Digest line with the team's average load. */
export function teamLoadLine(data: AppData): string {
  const loads = capacityRows(data).map((r) => r.load);
  return `Average load: ${Math.round(mean(loads) * 100)}%`;
}

/** Digest line judging how fast work gets finished. */
export function cycleLine(data: AppData): string {
  const days = metricValue("cycle", data);
  return `Cycle time: ${days > 14 ? "slow" : "ok"} (${days} d)`;
}

/** Digest line with the most recent thing that happened in the workspace. */
export function lastActiveLine(data: AppData): string {
  const latest = recentActivity(data, 1)[0];
  return latest ? `Latest: ${latest.message}` : "No activity yet";
}

/** All lines of the weekly digest e-mail. */
export function weeklyDigest(data: AppData, today: ISODate): string[] {
  return [`Week of ${today}`, teamLoadLine(data), cycleLine(data), lastActiveLine(data)];
}

import { todayISO } from "../clock";
import type { AppData } from "../types";
import { cycleTime, weeklyThroughput, wipCount } from "./velocity";

export type MetricKey = "cycle" | "throughput" | "wip";

export const METRIC_LABEL: Record<MetricKey, string> = { cycle: "Cycle time", throughput: "Done this week", wip: "In progress" };

/** The number behind each headline metric, by key. */
export const METRICS: Record<MetricKey, (data: AppData) => number> = {
  cycle: (data) => cycleTime(data.tasks),
  throughput: (data) => weeklyThroughput(data.tasks, todayISO()),
  wip: (data) => wipCount(data.tasks),
};

/** Value of one headline metric. */
export function metricValue(key: MetricKey, data: AppData): number {
  return METRICS[key](data);
}

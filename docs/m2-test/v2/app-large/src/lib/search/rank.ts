import { daysUntil as until } from "../dates/ranges";
import type { AppData, ISODate, Task } from "../types";
import { matchesAll, parseTaskCode, tokenize } from "./tokens";

const PRIORITY_WEIGHT = { low: 0, medium: 10, high: 20, urgent: 30 } as const;

/** How badly a task needs attention: priority plus closeness of the due date; overdue tasks score highest, more so the later they are. */
export function urgencyScore(task: Task, today: ISODate): number {
  if (task.status === "done") return 0;
  let score = PRIORITY_WEIGHT[task.priority];
  if (task.dueDate) {
    const d = until(task.dueDate, today);
    score += d < 0 ? 50 - d : Math.max(0, 14 - d);
  }
  return score;
}

/** Tasks ordered by urgency, most urgent first. */
export function rankTasks(tasks: Task[], today: ISODate): Task[] {
  return [...tasks].sort((a, b) => urgencyScore(b, today) - urgencyScore(a, today));
}

/** Open tasks whose title contains every word of the query, most urgent first. A query that is a task code returns exactly that task. */
export function searchTasks(data: AppData, query: string, today: ISODate): Task[] {
  const code = parseTaskCode(query);
  if (code) {
    const project = data.projects.find((p) => p.key === code.key);
    return data.tasks.filter((t) => t.projectId === project?.id && t.number === code.number);
  }
  const tokens = tokenize(query);
  return rankTasks(data.tasks.filter((t) => t.status !== "done" && matchesAll(t.title, tokens)), today);
}

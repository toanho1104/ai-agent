import type { AppData, Label, Task } from "../types";
import { tally } from "../util/collections";

/** The label with this id, if any. */
export function labelById(data: AppData, id: string): Label | undefined {
  return data.labels.find((l) => l.id === id);
}

/** Labels attached to a task, in the order stored on the task. */
export function taskLabels(data: AppData, task: Task): Label[] {
  return task.labelIds.map((id) => labelById(data, id)).filter((l): l is Label => !!l);
}

/** How many tasks carry each label, by label id. */
export function labelUsage(data: AppData): Record<string, number> {
  return tally(data.tasks.flatMap((t) => t.labelIds), (id) => id);
}

/** Labels no task uses. */
export function unusedLabels(data: AppData): Label[] {
  const used = labelUsage(data);
  return data.labels.filter((l) => !used[l.id]);
}

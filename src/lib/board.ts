import type { ID, Task, TaskStatus } from "./types";

export const BOARD_STATUSES: TaskStatus[] = ["todo", "in_progress", "review", "done"];

/** Tasks of one status sorted by `order`. */
export const columnTasks = (tasks: Task[], status: TaskStatus): Task[] =>
  tasks.filter((t) => t.status === status).sort((a, b) => a.order - b.order);

/** Insertion index among cards whose vertical midpoints are `mids` (top to bottom), for pointer `y`. */
export const dropIndex = (mids: number[], y: number): number => mids.filter((m) => m < y).length;

/**
 * Converts an index into the *visible* (filtered) column, dragged task excluded, into the index
 * moveTask expects in the *full* column (dragged task excluded), so hidden tasks keep their place.
 */
export function resolveMoveIndex(all: Task[], visible: Task[], id: ID, status: TaskStatus, visIndex: number): number {
  const full = columnTasks(all, status).filter((t) => t.id !== id);
  const vis = columnTasks(visible, status).filter((t) => t.id !== id);
  if (visIndex < vis.length) return full.findIndex((t) => t.id === vis[Math.max(0, visIndex)]!.id);
  const last = vis[vis.length - 1];
  return last ? full.findIndex((t) => t.id === last.id) + 1 : full.length;
}

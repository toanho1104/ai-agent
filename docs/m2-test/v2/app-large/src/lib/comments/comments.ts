import { clip } from "../text";
import type { AppData, Comment } from "../types";
import { stripMarkdown } from "../util/strings";

/** Comments on a task, oldest first. */
export function commentsFor(data: AppData, taskId: string): Comment[] {
  return data.comments.filter((c) => c.taskId === taskId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Number of comments on a task. */
export function commentCount(data: AppData, taskId: string): number {
  return data.comments.filter((c) => c.taskId === taskId).length;
}

/** One-line plain-text preview of a comment body. */
export function excerpt(body: string, max = 80): string {
  return clip(stripMarkdown(body).replace(/\s+/g, " "), max);
}

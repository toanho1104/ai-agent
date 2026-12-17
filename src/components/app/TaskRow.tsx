"use client";
import { LabelChip, PriorityBadge, StatusBadge, UserAvatar, DueDate, useCode } from "./bits";
import { useApp } from "./context";
import Link from "next/link";
import type { Task } from "@/lib/types";

/** Compact list row used on project overview and my-tasks. */
export function TaskRow({ task, extra }: { task: Task; extra?: React.ReactNode }) {
  const { data } = useApp();
  const code = useCode();
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
      {extra}
      <span className="font-mono text-xs text-muted">{code(task)}</span>
      <Link href={`/tasks/${task.id}`} className="min-w-0 flex-1 truncate hover:underline">{task.title}</Link>
      {task.subtasks.length ? <span className="text-xs text-muted" aria-label={`${done} of ${task.subtasks.length} subtasks done`}>{done}/{task.subtasks.length}</span> : null}
      {task.labelIds.map((id) => { const l = data.labels.find((x) => x.id === id); return l ? <LabelChip key={id} label={l} /> : null; })}
      <PriorityBadge priority={task.priority} />
      <StatusBadge status={task.status} />
      <span className="w-32 text-right text-[13px]"><DueDate task={task} /></span>
      <UserAvatar user={data.users.find((u) => u.id === task.assigneeId)} />
    </li>
  );
}

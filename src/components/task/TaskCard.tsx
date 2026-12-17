"use client";
import type { Task } from "@/lib/types";
import { useTaskLookup } from "@/store/hooks";
import { DueDate, LabelChip, PriorityBadge, SubtaskProgress, TaskCode, UserAvatar } from "./shared";

/** Compact task card (board, lists). Clicking anywhere, or activating the title with the keyboard, calls onOpen. */
export function TaskCard({ task, onOpen }: { task: Task; onOpen?: (task: Task) => void }) {
  const lookup = useTaskLookup();
  const labels = task.labelIds.map((id) => lookup.label(id)).filter((l) => !!l);
  return (
    <article
      onClick={onOpen ? () => onOpen(task) : undefined}
      className={`flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-sm ${onOpen ? "cursor-pointer hover:bg-surface-2" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <TaskCode task={task} />
        <PriorityBadge priority={task.priority} />
      </div>
      {onOpen ? (
        <button type="button" className="text-left text-sm font-medium text-text">{task.title}</button>
      ) : (
        <p className="text-sm font-medium text-text">{task.title}</p>
      )}
      {labels.length > 0 ? (
        <div className="flex flex-wrap gap-1">{labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>
      ) : null}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3"><DueDate task={task} /><SubtaskProgress task={task} /></div>
        <UserAvatar userId={task.assigneeId} size={22} />
      </div>
    </article>
  );
}

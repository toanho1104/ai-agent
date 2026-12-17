import Link from "next/link";
import { AssigneeAvatar, DueDate, LabelChip, PriorityBadge, STATUS_LABELS } from "@/components/tasks/badges";
import { BOARD_STATUSES } from "@/lib/board";
import { isOverdue, taskCode, userById } from "@/lib/selectors";
import type { AppData, ISODate, Task, TaskStatus } from "@/lib/types";

const btn = "rounded border border-border px-1.5 py-0.5 text-xs text-muted hover:bg-surface-2 hover:text-text disabled:opacity-40 disabled:hover:bg-transparent";

export function BoardCard({ data, task, today, interactive, isFirst, isLast, dragging, onDragStart, onDragEnd, onMove, onShift }: {
  data: AppData; task: Task; today: ISODate; interactive: boolean; isFirst: boolean; isLast: boolean; dragging: boolean;
  onDragStart: () => void; onDragEnd: () => void; onMove: (s: TaskStatus) => void; onShift: (dir: -1 | 1) => void;
}) {
  const labels = data.labels.filter((l) => task.labelIds.includes(l.id));
  const sub = task.subtasks.length ? `${task.subtasks.filter((s) => s.done).length}/${task.subtasks.length}` : null;
  return (
    <li
      data-card-id={task.id}
      tabIndex={-1}
      draggable={interactive}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; onDragStart(); }}
      onDragEnd={onDragEnd}
      className={`rounded-md border border-border bg-surface p-3 text-sm shadow-sm ${interactive ? "cursor-grab" : ""} ${dragging ? "opacity-50" : ""}`}
    >
      <div className="font-mono text-xs text-muted">{taskCode(data, task)}</div>
      <Link href={`/tasks/${task.id}`} className="font-medium hover:text-primary hover:underline">{task.title}</Link>
      <div className="mt-2 flex flex-wrap items-center gap-1.5"><PriorityBadge priority={task.priority} />{labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>
      <div className="mt-2 flex items-center justify-between gap-2 text-xs">
        <DueDate due={task.dueDate} format={data.settings.dateFormat} overdue={isOverdue(task, today)} />
        <span className="flex items-center gap-2">{sub ? <span className="text-muted" aria-label={`Subtasks ${sub}`}>{sub}</span> : null}<AssigneeAvatar user={userById(data, task.assigneeId)} size={20} /></span>
      </div>
      {interactive ? (
        <div role="group" aria-label={`Move ${taskCode(data, task)}`} className="mt-2 flex flex-wrap gap-1">
          {BOARD_STATUSES.filter((s) => s !== task.status).map((s) => (
            <button key={s} type="button" className={btn} aria-label={`Move to ${STATUS_LABELS[s]}`} onClick={() => onMove(s)}>{STATUS_LABELS[s]}</button>
          ))}
          <button type="button" className={btn} aria-label="Move up" disabled={isFirst} onClick={() => onShift(-1)}>Up</button>
          <button type="button" className={btn} aria-label="Move down" disabled={isLast} onClick={() => onShift(1)}>Down</button>
        </div>
      ) : null}
    </li>
  );
}

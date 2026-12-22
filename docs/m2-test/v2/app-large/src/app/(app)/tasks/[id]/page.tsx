"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CommentList } from "@/components/app/CommentList";
import { Loaded } from "@/components/app/Loaded";
import { PriorityBadge } from "@/components/app/badges";
import { Avatar, Card, ColorDot, EmptyState, Select } from "@/components/ui";
import { now, todayISO } from "@/lib/clock";
import { updateData } from "@/lib/store";
import { formatDateWith, formatTimestampWith, isOverdue, isTaskReadOnly, RECURRENCE_LABEL, RECURRENCES, setTaskRecurrence, setTaskStatus, STATUS_LABEL, STATUSES, taskCode } from "@/lib/tasks";
import { loggedHours } from "@/lib/timelog";
import { remainingHours } from "@/lib/workload";
import type { Recurrence, TaskStatus } from "@/lib/types";

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Loaded>
      {(data) => {
        const task = data.tasks.find((t) => t.id === id);
        if (!task) {
          return <div data-testid="not-found"><EmptyState title="Task not found" action={<Link href="/tasks" className="text-primary underline">Back to tasks</Link>} /></div>;
        }
        const project = data.projects.find((p) => p.id === task.projectId);
        const assignee = data.users.find((u) => u.id === task.assigneeId);
        const readOnly = isTaskReadOnly(data, task);
        const overdue = isOverdue(task, todayISO());
        return (
          <div className="space-y-4">
            <p className="font-mono text-[13px] text-muted" data-testid="task-detail-code">{taskCode(task, project)}</p>
            <h1 data-testid="task-detail-title" className="text-xl font-semibold tracking-tight">{task.title}</h1>
            {readOnly ? <div data-testid="readonly-notice" role="status" className="rounded-md border border-border bg-surface-2 px-4 py-3 text-sm">This task belongs to an archived project and is read-only. Unarchive the project to edit it.</div> : null}
            <Card className="grid gap-4 p-5 sm:grid-cols-2">
              <Row label="Project">{project ? <Link href={`/projects/${project.id}`} className="inline-flex items-center gap-2 hover:underline"><ColorDot color={project.color} />{project.name}</Link> : "—"}</Row>
              <Row label="Status">
                <Select aria-label="Status" data-testid="task-status-select" value={task.status} disabled={readOnly} className="max-w-48"
                  onChange={(e) => updateData((d) => setTaskStatus(d, task.id, e.target.value as TaskStatus, now()))}>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </Select>
              </Row>
              <Row label="Repeats">
                <Select aria-label="Repeats" data-testid="task-recurrence-select" value={task.recurrence} disabled={readOnly} className="max-w-48"
                  onChange={(e) => updateData((d) => setTaskRecurrence(d, task.id, e.target.value as Recurrence, now()))}>
                  {RECURRENCES.map((r) => <option key={r} value={r}>{RECURRENCE_LABEL[r]}</option>)}
                </Select>
              </Row>
              <Row label="Priority"><PriorityBadge priority={task.priority} /></Row>
              <Row label="Assignee">{assignee ? <span className="inline-flex items-center gap-2"><Avatar name={assignee.name} color={assignee.color} size={24} />{assignee.name}</span> : "Unassigned"}</Row>
              <Row label="Due date"><span data-testid="task-detail-due" className={overdue ? "text-danger" : undefined}>{formatDateWith(task.dueDate, data.settings.dateFormat)}{overdue ? " (overdue)" : ""}</span></Row>
              <Row label="Logged"><span data-testid="task-detail-logged">{loggedHours(task)}h{remainingHours(task) !== null ? ` (${remainingHours(task)}h left)` : ""}</span></Row>
              <Row label="Created"><span data-testid="task-detail-created">{formatTimestampWith(task.createdAt, data.settings.dateFormat)}</span></Row>
            </Card>
            <Card className="p-5">
              <h2 className="mb-2 text-[15px] font-semibold">Description</h2>
              {task.description ? <p className="whitespace-pre-wrap text-sm">{task.description}</p> : <p className="text-[13px] text-muted">No description.</p>}
            </Card>
            <Card className="p-5">
              <h2 className="mb-2 text-[15px] font-semibold">Comments</h2>
              <CommentList data={data} taskId={task.id} />
            </Card>
          </div>
        );
      }}
    </Loaded>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-col gap-1"><span className="text-[13px] text-muted">{label}</span><div className="text-sm">{children}</div></div>;
}

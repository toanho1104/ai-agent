"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, taskCode } from "@/lib/filters";
import { relativeTime } from "@/lib/dates";
import * as M from "@/lib/mutations";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { useDB, useDeleteActions, useUI } from "@/components/app/context";
import { Markdown } from "@/components/tasks/Markdown";
import { Comments, Subtasks, TimeTracking } from "@/components/tasks/TaskParts";

/** Text field that commits on blur / Enter. Re-keyed by the stored value so external changes show. */
function CommitInput({ label, value, onCommit, multiline, readOnly }: { label: string; value: string; onCommit: (v: string) => void; multiline?: boolean; readOnly?: boolean }) {
  const [v, setV] = useState(value);
  const commit = () => { if (v !== value) onCommit(v); };
  return multiline
    ? <Textarea aria-label={label} value={v} readOnly={readOnly} onChange={(e) => setV(e.target.value)} onBlur={commit} />
    : <Input aria-label={label} value={v} readOnly={readOnly} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="h-10 text-lg font-semibold" />;
}

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, run, fmt, now } = useDB();
  const ui = useUI();
  const router = useRouter();
  const { deleteTask } = useDeleteActions();
  const [estErr, setEstErr] = useState("");
  const [titleErr, setTitleErr] = useState("");
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return <EmptyState title="Task not found" description="This task does not exist or was deleted." action={<Link href="/tasks"><Button>Back to tasks</Button></Link>} />;
  const project = data.projects.find((p) => p.id === task.projectId);
  const ro = project?.status === "archived";
  const patch = (p: Partial<Task>) => run((d, c) => M.updateTask(d, task.id, p, c));
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const activity = data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));
  const names = data.users.map((u) => u.name);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Breadcrumb" className="text-[13px] text-muted"><Link href="/tasks" className="hover:underline">Tasks</Link> / {project ? <Link href={`/projects/${project.id}`} className="hover:underline">{project.name}</Link> : null} / <span className="font-mono">{taskCode(task, data.projects)}</span></nav>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => ui.openTask({ taskId: task.id })} disabled={ro}>Edit in dialog</Button>
          <Button variant="danger" onClick={async () => { if (await ui.confirm({ title: "Delete task", message: `Delete ${taskCode(task, data.projects)}? You can undo for 5 seconds.`, confirmLabel: "Delete", danger: true })) { deleteTask(task.id); router.push("/tasks"); } }}>Delete</Button>
        </div>
      </div>
      {ro ? <p role="status" className="rounded-md bg-warning-bg px-4 py-2 text-[13px] text-warning">This project is archived, so the task is read-only.</p> : null}
      <div>
        <CommitInput key={task.title} label="Title" value={task.title} readOnly={ro} onCommit={(v) => { if (!v.trim()) setTitleErr("Title is required"); else if (v.trim().length > 120) setTitleErr("Title must be 120 characters or fewer"); else { setTitleErr(""); patch({ title: v.trim() }); } }} />
        {titleErr ? <p className="mt-1 text-xs text-danger" role="alert">{titleErr}</p> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Description" />
            <div className="space-y-3 p-5">
              {task.description ? <Markdown source={task.description} names={names} /> : <p className="text-[13px] text-muted">No description</p>}
              <Field label="Edit description">{(p) => <CommitInputArea id={p.id} key={task.description} value={task.description} readOnly={ro} onCommit={(v) => patch({ description: v })} />}</Field>
            </div>
          </Card>
          <Subtasks task={task} readOnly={ro} />
          <TimeTracking task={task} readOnly={ro} />
          <Comments task={task} readOnly={ro} />
          <Card>
            <CardHeader title="Activity" />
            {activity.length === 0 ? <p className="p-5 text-[13px] text-muted">No activity for this task</p> : (
              <ul className="divide-y divide-border">{activity.map((a) => <li key={a.id} className="flex justify-between gap-3 px-5 py-2 text-[13px]"><span>{a.message}</span><span className="shrink-0 text-muted">{relativeTime(a.at, now())}</span></li>)}</ul>
            )}
          </Card>
        </div>
        <Card className="h-fit p-5">
          <div className="grid gap-4">
            <Field label="Status">{(p) => <Select {...p} disabled={ro} value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
            <Field label="Priority">{(p) => <Select {...p} disabled={ro} value={task.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
            <Field label="Assignee">{(p) => <Select {...p} disabled={ro} value={task.assigneeId ?? ""} onChange={(e) => patch({ assigneeId: e.target.value || null })}><option value="">Unassigned</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}</Field>
            <Field label="Due date" hint={task.dueDate ? `Shown as ${fmt(task.dueDate)}` : undefined}>{(p) => <Input {...p} type="date" disabled={ro} value={task.dueDate ?? ""} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
            <Field label="Estimate (hours)" error={estErr}>{(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} disabled={ro} defaultValue={task.estimateHours ?? ""} key={task.estimateHours ?? "none"} onBlur={(e) => {
              const raw = e.target.value;
              if (raw === "") { setEstErr(""); patch({ estimateHours: null }); return; }
              const n = Number(raw);
              if (!(n >= 0.5 && n <= 100) || Math.round(n * 2) !== n * 2) setEstErr("Use 0.5 to 100 in steps of 0.5"); else { setEstErr(""); patch({ estimateHours: n }); }
            }} />}</Field>
            <Field label="Recurrence">{(p) => <Select {...p} disabled={ro} value={task.recurrence} onChange={(e) => patch({ recurrence: e.target.value as Recurrence })}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select>}</Field>
            <fieldset>
              <legend className="mb-1 text-[13px] font-medium">Labels</legend>
              <div className="flex flex-col gap-1">{data.labels.map((l) => <Checkbox key={l.id} label={l.name} disabled={ro} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}</div>
            </fieldset>
            <p className="text-xs text-muted">Created {fmt(task.createdAt.slice(0, 10))} · Updated {fmt(task.updatedAt.slice(0, 10))}{task.completedAt ? ` · Completed ${fmt(task.completedAt.slice(0, 10))}` : ""}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

function CommitInputArea({ id, value, onCommit, readOnly }: { id: string; value: string; onCommit: (v: string) => void; readOnly: boolean }) {
  const [v, setV] = useState(value);
  return <Textarea id={id} value={v} readOnly={readOnly} placeholder="Markdown supported" onChange={(e) => setV(e.target.value)} onBlur={() => { if (v !== value) onCommit(v); }} />;
}

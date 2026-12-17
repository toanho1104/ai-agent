"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { Markdown } from "@/components/app/Markdown";
import { Subtasks } from "@/components/app/task/Subtasks";
import { Comments } from "@/components/app/task/Comments";
import { TimeTracking } from "@/components/app/task/TimeTracking";
import { ProjectChip } from "@/components/app/common";
import { PRIORITIES, PRIORITY_LABEL, STATUS_LABEL, STATUSES } from "@/lib/filters";
import { relativeTime } from "@/lib/dates";
import { taskCode } from "@/lib/ops";
import { validateTask } from "@/lib/validation";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";

function TitleEditor({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { actions } = useApp();
  const [value, setValue] = useState(task.title);
  const [synced, setSynced] = useState(task.title);
  if (synced !== task.title) { setSynced(task.title); setValue(task.title); }
  const [error, setError] = useState<string>();
  const commit = () => {
    const err = validateTask({ title: value, projectId: task.projectId, estimateHours: null }).title;
    setError(err);
    if (err) return;
    if (value.trim() !== task.title) actions.updateTask(task.id, { title: value.trim() });
  };
  return (
    <Field label="Title" error={error}>
      {(p) => <Input {...p} value={value} readOnly={readOnly} onChange={(e) => setValue(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="h-10 text-lg font-semibold" />}
    </Field>
  );
}

function EstimateEditor({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { actions } = useApp();
  const [value, setValue] = useState(task.estimateHours?.toString() ?? "");
  const [error, setError] = useState<string>();
  const commit = () => {
    const est = value.trim() === "" ? null : Number(value);
    const err = validateTask({ title: "x", projectId: task.projectId, estimateHours: est }).estimateHours;
    setError(err);
    if (!err) actions.updateTask(task.id, { estimateHours: est });
  };
  return <Field label="Estimate (hours)" error={error}>{(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} value={value} readOnly={readOnly} onChange={(e) => setValue(e.target.value)} onBlur={commit} />}</Field>;
}

function Description({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { actions } = useApp();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(task.description);
  return (
    <Card>
      <CardHeader title="Description" actions={!readOnly && !editing ? <Button size="sm" variant="secondary" onClick={() => { setValue(task.description); setEditing(true); }}>Edit</Button> : undefined} />
      <div className="p-5">
        {editing ? (
          <div className="space-y-3">
            <Field label="Description" hint="Supports **bold**, *italic*, `code` and links">{(p) => <Textarea {...p} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />}</Field>
            <div className="flex gap-2"><Button onClick={() => { actions.updateTask(task.id, { description: value }); setEditing(false); }}>Save</Button><Button variant="secondary" onClick={() => setEditing(false)}>Cancel</Button></div>
          </div>
        ) : task.description ? <Markdown body={task.description} /> : <p className="text-[13px] text-muted">No description.</p>}
      </div>
    </Card>
  );
}

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, actions } = useApp();
  const { openTaskForm } = useUi();
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return <EmptyState title="Task not found" description="It may have been deleted." action={<Link href="/tasks"><Button variant="secondary">Back to tasks</Button></Link>} />;

  const project = data.projects.find((p) => p.id === task.projectId);
  const readOnly = project?.status === "archived";
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const activity = data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));
  const code = taskCode(data, task);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <Link href="/tasks" className="hover:underline">Tasks</Link><span aria-hidden>/</span>
          <span className="font-mono text-text">{code}</span>
          <Link href={`/projects/${task.projectId}`} className="hover:underline"><ProjectChip project={project} /></Link>
          {readOnly ? <Badge tone="warning">Archived project · read-only</Badge> : null}
        </div>
        {!readOnly ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => openTaskForm({ taskId: task.id })}>Edit in form</Button>
            <Button variant="danger" onClick={() => { actions.deleteTask(task.id); router.push("/tasks"); }}>Delete</Button>
          </div>
        ) : null}
      </div>
      <TitleEditor key={task.id} task={task} readOnly={!!readOnly} />
      <Card className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Status">{(p) => <Select {...p} disabled={readOnly} value={task.status} onChange={(e) => actions.updateTask(task.id, { status: e.target.value as TaskStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Priority">{(p) => <Select {...p} disabled={readOnly} value={task.priority} onChange={(e) => actions.updateTask(task.id, { priority: e.target.value as Priority })}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Assignee">
          {(p) => (
            <Select {...p} disabled={readOnly} value={task.assigneeId ?? ""} onChange={(e) => actions.updateTask(task.id, { assigneeId: e.target.value || null })}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Due date">{(p) => <Input {...p} type="date" disabled={readOnly} value={task.dueDate ?? ""} onChange={(e) => actions.updateTask(task.id, { dueDate: e.target.value || null })} />}</Field>
        <EstimateEditor key={`${task.id}-${task.estimateHours}`} task={task} readOnly={!!readOnly} />
        <Field label="Repeat">
          {(p) => (
            <Select {...p} disabled={readOnly} value={task.recurrence} onChange={(e) => actions.updateTask(task.id, { recurrence: e.target.value as Recurrence })}>
              <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </Select>
          )}
        </Field>
        <fieldset className="sm:col-span-2 lg:col-span-3">
          <legend className="mb-1 text-[13px] font-medium">Labels</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels defined.</span> : data.labels.map((l) => (
              <Checkbox key={l.id} label={l.name} disabled={readOnly} checked={task.labelIds.includes(l.id)} onChange={(e) => actions.updateTask(task.id, { labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />
            ))}
          </div>
        </fieldset>
      </Card>
      <Description key={`d-${task.id}`} task={task} readOnly={!!readOnly} />
      <Subtasks task={task} readOnly={!!readOnly} />
      <TimeTracking task={task} readOnly={!!readOnly} />
      <Comments task={task} readOnly={!!readOnly} />
      <Card>
        <CardHeader title="Activity" />
        {activity.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No activity recorded for this task.</p> : (
          <ul>{activity.map((a) => <li key={a.id} className="flex justify-between gap-3 border-b border-border px-5 py-2.5 text-[13px] last:border-b-0"><span>{a.message}</span><span className="shrink-0 text-muted">{relativeTime(a.at)}</span></li>)}</ul>
        )}
      </Card>
    </div>
  );
}

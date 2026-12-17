"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, EmptyState, Field, Input, Select, Textarea, useToast } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { AssigneeAvatar, DueDate, LabelChip, PRIORITY_LABELS, PriorityBadge, STATUS_LABELS, StatusBadge } from "@/components/tasks/badges";
import { RECURRENCE_LABELS } from "@/components/tasks/TaskFormModal";
import { SubtaskList } from "@/components/tasks/SubtaskList";
import { Comments } from "@/components/tasks/Comments";
import { TimeTracker } from "@/components/tasks/TimeTracker";
import { now } from "@/lib/clock";
import { formatDate, relativeTime, todayISO } from "@/lib/dates";
import { deleteTask, updateTask, validateTaskInput, type TaskInput } from "@/lib/mutations";
import { isOverdue, taskCode } from "@/lib/selectors";
import { getData, useAppData, useUpdate } from "@/lib/store";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";

export function TaskDetailView() {
  const { id } = useParams<{ id: string }>();
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editingDesc, setEditingDesc] = useState(false);
  const [desc, setDesc] = useState("");
  const task = data.tasks.find((t) => t.id === id);

  if (!task) {
    return <EmptyState title="Task not found" description="It may have been deleted." action={<Link href="/tasks" className="text-primary underline">Back to tasks</Link>} />;
  }
  const project = data.projects.find((p) => p.id === task.projectId);
  const readOnly = project?.status === "archived";
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const fmt = data.settings.dateFormat;

  /** Validates the whole task with the patch applied; applies it only when valid. */
  function save(field: string, patch: Partial<TaskInput>) {
    const t = task as Task;
    const merged: TaskInput = { ...t, ...patch };
    const { errors: errs } = validateTaskInput(data, merged);
    setErrors((e) => ({ ...e, [field]: errs[field] ?? "" }));
    if (!errs[field]) update((d) => updateTask(d, t.id, patch));
  }

  function remove() {
    const r = deleteTask(getData(), (task as Task).id);
    update(() => r.data);
    toast({ message: `Deleted ${taskCode(data, task as Task)}`, action: { label: "Undo", onClick: () => update(r.restore) }, durationMs: 5000 });
    router.push("/tasks");
  }

  const activity = data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));
  const sel = { disabled: readOnly };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-[13px] text-muted">{taskCode(data, task)} · {project?.name}</p>
        <Field label="Title" error={errors.title} className="[&>label]:sr-only">
          {(p) => (
            <Input
              {...p} key={task.title} defaultValue={task.title} disabled={readOnly} className="h-11 text-xl font-semibold"
              onBlur={(e) => { if (e.target.value !== task.title) save("title", { title: e.target.value }); }}
              onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            />
          )}
        </Field>
        {readOnly && <p className="rounded-md bg-warning-bg px-3 py-2 text-[13px] text-warning">This task belongs to an archived project and is read-only.</p>}
      </header>

      <Card className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Status">{(p) => <Select {...p} {...sel} value={task.status} onChange={(e) => save("status", { status: e.target.value as TaskStatus })}>{Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
        <Field label="Priority">{(p) => <Select {...p} {...sel} value={task.priority} onChange={(e) => save("priority", { priority: e.target.value as Priority })}>{Object.entries(PRIORITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
        <Field label="Assignee" error={errors.assigneeId}>
          {(p) => (
            <Select {...p} {...sel} value={task.assigneeId ?? ""} onChange={(e) => save("assigneeId", { assigneeId: e.target.value || null })}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Due date" error={errors.dueDate}>{(p) => <Input {...p} {...sel} type="date" value={task.dueDate ?? ""} onChange={(e) => save("dueDate", { dueDate: e.target.value || null })} />}</Field>
        <Field label="Estimate (hours)" error={errors.estimateHours}>
          {(p) => (
            <Input
              {...p} {...sel} key={task.estimateHours} type="number" min={0.5} max={100} step={0.5} defaultValue={task.estimateHours ?? ""}
              onBlur={(e) => { const v = e.target.value.trim() === "" ? null : Number(e.target.value); if (v !== task.estimateHours) save("estimateHours", { estimateHours: v }); }}
            />
          )}
        </Field>
        <Field label="Recurrence">{(p) => <Select {...p} {...sel} value={task.recurrence} onChange={(e) => save("recurrence", { recurrence: e.target.value as Recurrence })}>{Object.entries(RECURRENCE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}</Field>
        <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
          <span className="text-[13px] font-medium">Labels</span>
          <div className="flex flex-wrap gap-2">
            {data.labels.map((l) => {
              const on = task.labelIds.includes(l.id);
              return (
                <button key={l.id} type="button" aria-pressed={on} disabled={readOnly} aria-label={`Label ${l.name}`}
                  onClick={() => save("labelIds", { labelIds: on ? task.labelIds.filter((x) => x !== l.id) : [...task.labelIds, l.id] })}
                  className={on ? "" : "opacity-40"}>
                  <LabelChip label={l} />
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-muted sm:col-span-2 lg:col-span-3">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          <AssigneeAvatar user={data.users.find((u) => u.id === task.assigneeId)} />
          <DueDate due={task.dueDate} format={fmt} overdue={isOverdue(task, todayISO())} />
          <span>Created {formatDate(task.createdAt, fmt)} · Updated {formatDate(task.updatedAt, fmt)}</span>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Description</h2>
          {!editingDesc && !readOnly && <Button size="sm" variant="secondary" onClick={() => { setDesc(task.description); setEditingDesc(true); }}>Edit</Button>}
        </div>
        {editingDesc ? (
          <div className="flex flex-col gap-2">
            <Textarea aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { save("description", { description: desc }); setEditingDesc(false); }}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => setEditingDesc(false)}>Cancel</Button>
            </div>
          </div>
        ) : task.description ? <div className="text-sm"><Markdown source={task.description} /></div> : <p className="text-[13px] text-muted">No description.</p>}
      </Card>

      <Card className="p-5"><SubtaskList task={task} readOnly={readOnly} /></Card>
      <Card className="p-5"><TimeTracker task={task} readOnly={readOnly} /></Card>
      <Card className="p-5"><Comments task={task} readOnly={readOnly} /></Card>

      <Card className="p-5">
        <h2 className="mb-3 text-[15px] font-semibold">Activity</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {activity.map((a) => <li key={a.id}>{a.message} <span className="text-[13px] text-muted">· {relativeTime(a.at, now())}</span></li>)}
          {activity.length === 0 && <li className="text-[13px] text-muted">No activity yet.</li>}
        </ul>
      </Card>

      <div><Button variant="danger" disabled={readOnly} onClick={remove}>Delete task</Button></div>
    </div>
  );
}

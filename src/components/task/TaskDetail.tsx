"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { IconTrash } from "@/components/icons";
import { Markdown } from "@/components/markdown/Markdown";
import { useUI } from "@/components/ui-state";
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Select, Textarea } from "@/components/ui";
import { now } from "@/lib/clock";
import { relativeTime, toISODate } from "@/lib/dates";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { validateTaskInput } from "@/lib/validate";
import { useActions } from "@/store/actions";
import { useFmt, useLoaded, useTaskLookup } from "@/store/hooks";
import { CommentList } from "./CommentList";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, TaskCode } from "./shared";
import { SubtaskList } from "./SubtaskList";
import { TimeTracker } from "./TimeTracker";

const RECURRENCES: Array<{ value: Recurrence; label: string }> = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function TaskDetail() {
  const params = useParams<{ id: string }>();
  const d = useLoaded();
  const task = d.tasks.find((t) => t.id === params.id);
  if (!task) {
    return (
      <EmptyState
        title="Task not found"
        description="This task does not exist or was deleted."
        action={<Link href="/tasks" className="text-primary hover:underline">Back to tasks</Link>}
      />
    );
  }
  return <TaskDetailBody key={task.id} task={task} />;
}

function TitleEditor({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const actions = useActions();
  const [draft, setDraft] = useState(task.title);
  const [error, setError] = useState("");
  const commit = () => {
    const next = draft.trim();
    if (!next) { setError("Title is required"); return; }
    if (next.length > 120) { setError("Title must be 120 characters or fewer"); return; }
    setError("");
    if (next !== task.title) actions.updateTask(task.id, { title: next });
    setDraft(next);
  };
  return (
    <div className="flex flex-col gap-1">
      <Input
        aria-label="Title"
        aria-invalid={error ? true : undefined}
        value={draft}
        readOnly={readOnly}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setDraft(task.title); setError(""); }
        }}
        className="h-11 border-transparent bg-transparent text-xl font-semibold tracking-tight hover:border-border"
      />
      {error ? <p role="alert" className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}

function DescriptionEditor({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const actions = useActions();
  const d = useLoaded();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.description);
  const project = d.projects.find((p) => p.id === task.projectId);
  const members = d.users.filter((u) => project?.memberIds.includes(u.id));
  return (
    <section aria-label="Description" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">Description</h2>
        {!editing && !readOnly ? (
          <Button variant="ghost" size="sm" onClick={() => { setDraft(task.description); setEditing(true); }}>Edit description</Button>
        ) : null}
      </div>
      {editing ? (
        <div className="flex flex-col gap-2">
          <Textarea aria-label="Description" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" onClick={() => { if (draft !== task.description) actions.updateTask(task.id, { description: draft }); setEditing(false); }}>Save description</Button>
          </div>
        </div>
      ) : task.description.trim() ? (
        <Markdown source={task.description} members={members} />
      ) : (
        <p className="text-[13px] text-muted">No description.</p>
      )}
    </section>
  );
}

function TaskDetailBody({ task }: { task: Task }) {
  const d = useLoaded();
  const lookup = useTaskLookup();
  const actions = useActions();
  const ui = useUI();
  const fmt = useFmt();
  const router = useRouter();
  const project = lookup.project(task.projectId);
  const readOnly = project?.status === "archived";
  const members = d.users.filter((u) => project?.memberIds.includes(u.id));
  const [estimate, setEstimate] = useState(task.estimateHours == null ? "" : String(task.estimateHours));
  const [estimateError, setEstimateError] = useState("");
  const [dueError, setDueError] = useState("");
  const activity = d.activity.filter((a) => a.taskId === task.id).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  const commitEstimate = () => {
    const raw = estimate.trim();
    const value = raw === "" ? null : Number(raw);
    const errs = validateTaskInput(d, { projectId: task.projectId, title: task.title, estimateHours: value });
    if (errs.estimateHours) { setEstimateError(errs.estimateHours); return; }
    setEstimateError("");
    if (value !== task.estimateHours) actions.updateTask(task.id, { estimateHours: value });
  };
  const commitDue = (value: string) => {
    const errs = validateTaskInput(d, { projectId: task.projectId, title: task.title, dueDate: value || null });
    if (errs.dueDate) { setDueError(errs.dueDate); return; }
    setDueError("");
    actions.updateTask(task.id, { dueDate: value || null });
  };
  const toggleLabel = (id: string) =>
    actions.updateTask(task.id, { labelIds: task.labelIds.includes(id) ? task.labelIds.filter((l) => l !== id) : [...task.labelIds, id] });

  const remove = async () => {
    const ok = await ui.confirm({
      title: "Delete task?",
      message: `"${task.title}" and its comments will be deleted. You can undo this for a few seconds.`,
      confirmLabel: "Delete task",
      tone: "danger",
    });
    if (!ok) return;
    actions.deleteTask(task.id);
    router.push("/tasks");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px]">
          <TaskCode task={task} />
          {project ? <Link href={`/projects/${project.id}`} className="text-muted hover:text-primary">{project.name}</Link> : null}
          {readOnly ? <Badge tone="warning">Archived project (read-only)</Badge> : null}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" aria-label="Edit task" disabled={readOnly} onClick={() => ui.openTaskForm({ taskId: task.id })}>Edit</Button>
          <Button variant="danger" size="sm" disabled={readOnly} onClick={remove}><IconTrash size={14} />Delete task</Button>
        </div>
      </div>
      <TitleEditor key={task.title} task={task} readOnly={readOnly} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Card className="p-5"><DescriptionEditor key={task.description} task={task} readOnly={readOnly} /></Card>
          <Card className="p-5"><SubtaskList task={task} readOnly={readOnly} /></Card>
          <Card className="p-5"><TimeTracker task={task} readOnly={readOnly} /></Card>
          <Card className="p-5"><CommentList task={task} readOnly={readOnly} /></Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <div className="flex flex-col gap-4 p-5">
              <Field label="Status">
                {(p) => (
                  <Select {...p} value={task.status} disabled={readOnly} onChange={(e) => actions.updateTask(task.id, { status: e.target.value as TaskStatus })}>
                    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Priority">
                {(p) => (
                  <Select {...p} value={task.priority} disabled={readOnly} onChange={(e) => actions.updateTask(task.id, { priority: e.target.value as Priority })}>
                    {PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Assignee">
                {(p) => (
                  <Select {...p} value={task.assigneeId ?? ""} disabled={readOnly} onChange={(e) => actions.updateTask(task.id, { assigneeId: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="Due date" error={dueError}>
                {(p) => <Input {...p} type="date" value={task.dueDate ?? ""} disabled={readOnly} onChange={(e) => commitDue(e.target.value)} />}
              </Field>
              <Field label="Estimate (hours)" error={estimateError}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={0.5}
                    max={100}
                    step={0.5}
                    value={estimate}
                    disabled={readOnly}
                    onChange={(e) => setEstimate(e.target.value)}
                    onBlur={commitEstimate}
                    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  />
                )}
              </Field>
              <Field label="Repeats">
                {(p) => (
                  <Select {...p} value={task.recurrence} disabled={readOnly} onChange={(e) => actions.updateTask(task.id, { recurrence: e.target.value as Recurrence })}>
                    {RECURRENCES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </Select>
                )}
              </Field>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-[13px] font-medium">Labels</legend>
                {d.labels.length === 0 ? <p className="text-[13px] text-muted">No labels defined.</p> : null}
                {d.labels.map((l) => (
                  <label key={l.id} className="inline-flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 rounded border-border accent-[var(--primary)]" checked={task.labelIds.includes(l.id)} disabled={readOnly} onChange={() => toggleLabel(l.id)} />
                    <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: l.color }} />
                    {l.name}
                  </label>
                ))}
              </fieldset>
              <dl className="flex flex-col gap-1 border-t border-border pt-3 text-[13px]">
                <div className="flex justify-between gap-2"><dt className="text-muted">Created</dt><dd>{fmt.date(toISODate(new Date(task.createdAt)))}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted">Updated</dt><dd>{fmt.date(toISODate(new Date(task.updatedAt)))}</dd></div>
              </dl>
            </div>
          </Card>
          <Card>
            <CardHeader title="Activity" />
            <div className="p-5">
              {activity.length === 0 ? (
                <p className="text-[13px] text-muted">No activity yet.</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border" aria-label="Task activity">
                  {activity.map((a) => (
                    <li key={a.id} className="flex flex-col py-2 text-[13px]">
                      <span>{a.message}</span>
                      <span className="text-xs text-muted">{relativeTime(a.at, now())}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

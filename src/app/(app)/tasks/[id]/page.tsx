"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, ProgressBar, Select, Textarea, useToast } from "@/components/ui";
import { useApp, useConfirm, useUi, type AppApi } from "@/components/AppContext";
import { Icons } from "@/components/Icons";
import { Markdown } from "@/components/Markdown";
import { LabelChip, PriorityBadge, StatusBadge } from "@/components/TaskBits";
import { now } from "@/lib/clock";
import { formatDateTime, relativeTime } from "@/lib/dates";
import {
  PRIORITY_LABEL, STATUS_LABEL, STATUS_ORDER, addComment, addSubtask, addTimeEntry, deleteComment, deleteSubtask, deleteTask, deleteTimeEntry, insertSubtask, moveSubtask,
  renameSubtask, restoreComment, restoreTask, startTimer, stopTimer, timerOf, toggleSubtask, updateTask, type TaskPatch,
} from "@/lib/ops";
import { formatMinutes, loggedMinutes } from "@/lib/stats";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { useNow } from "@/lib/useNow";

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const app = useApp();
  const task = app.data.tasks.find((t) => t.id === id);
  if (!task) return <EmptyState title="Task not found" description="It may have been deleted." action={<Link href="/tasks" className="text-primary hover:underline">Back to tasks</Link>} />;
  return <TaskDetail task={task} app={app} />;
}

function TaskDetail({ task, app }: { task: Task; app: AppApi }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { openTaskForm } = useUi();
  const project = app.projects.get(task.projectId);
  const readOnly = project?.status === "archived";
  const members = project ? app.data.users.filter((u) => project.memberIds.includes(u.id)) : [];
  const patch = (p: TaskPatch) => app.act((d, a) => updateTask(d, task.id, p, a));
  const [editTitle, setEditTitle] = useState<string | null>(null);
  const [editDesc, setEditDesc] = useState<string | null>(null);
  const names = app.data.users.map((u) => u.name);

  async function remove() {
    const ok = await confirm({ title: "Delete task", message: `Delete ${app.code(task)} "${task.title}"?`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    let removed: ReturnType<typeof deleteTask>["removed"] = null;
    app.act((d, a) => { const r = deleteTask(d, task.id, a); removed = r.removed; return r.data; });
    router.push("/tasks");
    toast({ message: `Deleted ${app.code(task)}`, action: { label: "Undo", onClick: () => { if (removed) app.update((d) => restoreTask(d, removed!)); } } });
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-2 text-[13px] text-muted">
        <Link href="/tasks" className="hover:underline">Tasks</Link> / {project ? <Link href={`/projects/${project.id}`} className="hover:underline">{project.name}</Link> : null} / <span className="font-mono">{app.code(task)}</span>
      </nav>
      {readOnly ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This project is archived, so the task is read-only.</p> : null}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {editTitle === null ? (
            <h1 className="text-xl font-semibold tracking-tight">
              <span className="mr-2 font-mono text-base text-muted">{app.code(task)}</span>
              {task.title}
              {!readOnly ? <button type="button" onClick={() => setEditTitle(task.title)} className="ml-2 text-[13px] font-normal text-primary hover:underline" aria-label="Edit title">Rename</button> : null}
            </h1>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (editTitle.trim() && editTitle.trim().length <= 120) { patch({ title: editTitle }); setEditTitle(null); } }} className="flex gap-2">
              <Input aria-label="Title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} autoFocus maxLength={120} onKeyDown={(e) => { if (e.key === "Escape") setEditTitle(null); }} />
              <Button type="submit" size="sm">Save</Button><Button size="sm" variant="secondary" onClick={() => setEditTitle(null)}>Cancel</Button>
            </form>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={readOnly} onClick={() => openTaskForm({ taskId: task.id })}>Edit</Button>
          <Button variant="danger" onClick={remove}>Delete</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader title="Description" actions={!readOnly && editDesc === null ? <Button size="sm" variant="secondary" onClick={() => setEditDesc(task.description)}>Edit</Button> : undefined} />
            <div className="p-5">
              {editDesc !== null ? (
                <div className="flex flex-col gap-2">
                  <Textarea aria-label="Description" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
                  <div className="flex gap-2"><Button size="sm" onClick={() => { patch({ description: editDesc }); setEditDesc(null); }}>Save</Button><Button size="sm" variant="secondary" onClick={() => setEditDesc(null)}>Cancel</Button></div>
                </div>
              ) : task.description ? <Markdown body={task.description} memberNames={names} /> : <p className="text-[13px] text-muted">No description.</p>}
            </div>
          </Card>
          <Subtasks task={task} app={app} readOnly={!!readOnly} />
          <Time task={task} app={app} readOnly={!!readOnly} />
          <Comments task={task} app={app} />
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <div className="grid gap-4 p-5">
              <Field label="Status">{(p) => <Select {...p} disabled={readOnly} value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>{STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Priority">{(p) => <Select {...p} disabled={readOnly} value={task.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>{(Object.keys(PRIORITY_LABEL) as Priority[]).map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Assignee">{(p) => <Select {...p} disabled={readOnly} value={task.assigneeId ?? ""} onChange={(e) => patch({ assigneeId: e.target.value || null })}><option value="">Unassigned</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}</Field>
              <Field label="Due date">{(p) => <Input {...p} type="date" disabled={readOnly} value={task.dueDate ?? ""} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
              <Field label="Estimate (hours)" hint="0.5 – 100, step 0.5">
                {(p) => <Input {...p} type="number" min="0.5" max="100" step="0.5" disabled={readOnly} defaultValue={task.estimateHours ?? ""} key={task.estimateHours ?? "none"} onBlur={(e) => {
                  const v = e.target.value.trim() === "" ? null : Number(e.target.value);
                  if (v === null || (v >= 0.5 && v <= 100 && Math.round(v * 2) === v * 2)) patch({ estimateHours: v }); else { e.target.value = task.estimateHours?.toString() ?? ""; toast({ message: "Estimate must be 0.5–100 in steps of 0.5", tone: "danger" }); }
                }} />}
              </Field>
              <Field label="Recurrence">{(p) => <Select {...p} disabled={readOnly} value={task.recurrence} onChange={(e) => patch({ recurrence: e.target.value as Recurrence })}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select>}</Field>
              <fieldset>
                <legend className="mb-1 text-[13px] font-medium">Labels</legend>
                <div className="flex flex-col gap-1.5">
                  {app.data.labels.map((l) => <Checkbox key={l.id} disabled={readOnly} label={l.name} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">{task.labelIds.map((l) => app.labels.get(l)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div>
              </fieldset>
              <div className="flex gap-2"><StatusBadge status={task.status} /><PriorityBadge priority={task.priority} /></div>
              <p className="text-xs text-muted">Created {formatDateTime(task.createdAt, app.data.settings.dateFormat)} · Updated {formatDateTime(task.updatedAt, app.data.settings.dateFormat)}</p>
            </div>
          </Card>
          <TaskActivity task={task} app={app} />
        </div>
      </div>
    </>
  );
}

function Subtasks({ task, app, readOnly }: { task: Task; app: AppApi; readOnly: boolean }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(null);
  const done = task.subtasks.filter((s) => s.done).length;
  function add(e: FormEvent) { e.preventDefault(); if (!title.trim()) return; app.update((d) => addSubtask(d, task.id, title)); setTitle(""); }
  function remove(i: number) {
    const s = task.subtasks[i]!;
    app.update((d) => deleteSubtask(d, task.id, s.id));
    toast({ message: `Subtask "${s.title}" deleted`, action: { label: "Undo", onClick: () => app.update((d) => insertSubtask(d, task.id, s, i)) } });
  }
  return (
    <Card>
      <CardHeader title="Subtasks" description={task.subtasks.length ? `${done}/${task.subtasks.length} done` : undefined} />
      <div className="p-5">
        {task.subtasks.length > 0 ? <div className="mb-3"><ProgressBar value={(done / task.subtasks.length) * 100} label="Subtask progress" /></div> : <p className="mb-3 text-[13px] text-muted">No subtasks yet.</p>}
        <ul className="flex flex-col gap-1">
          {task.subtasks.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <Checkbox aria-label={`Toggle ${s.title}`} disabled={readOnly} checked={s.done} onChange={() => app.update((d) => toggleSubtask(d, task.id, s.id))} />
              {editing?.id === s.id ? (
                <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); app.update((d) => renameSubtask(d, task.id, s.id, editing.title)); setEditing(null); }}>
                  <Input aria-label="Subtask title" value={editing.title} autoFocus onChange={(e) => setEditing({ id: s.id, title: e.target.value })} onKeyDown={(e) => { if (e.key === "Escape") setEditing(null); }} className="h-8" />
                  <Button size="sm" type="submit">Save</Button>
                </form>
              ) : (
                <>
                  <span className={`flex-1 text-sm ${s.done ? "text-muted line-through" : ""}`}>{s.title}</span>
                  {!readOnly ? (
                    <span className="flex items-center">
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ id: s.id, title: s.title })} aria-label={`Rename ${s.title}`}>Rename</Button>
                      <button type="button" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => app.update((d) => moveSubtask(d, task.id, s.id, -1))} className="rounded-sm p-1.5 text-muted hover:bg-surface-2 disabled:opacity-30">{Icons.up}</button>
                      <button type="button" aria-label={`Move ${s.title} down`} disabled={i === task.subtasks.length - 1} onClick={() => app.update((d) => moveSubtask(d, task.id, s.id, 1))} className="rounded-sm p-1.5 text-muted hover:bg-surface-2 disabled:opacity-30">{Icons.down}</button>
                      <button type="button" aria-label={`Delete ${s.title}`} onClick={() => remove(i)} className="rounded-sm p-1.5 text-danger hover:bg-surface-2">{Icons.trash}</button>
                    </span>
                  ) : null}
                </>
              )}
            </li>
          ))}
        </ul>
        {!readOnly ? (
          <form onSubmit={add} className="mt-3 flex gap-2">
            <Input aria-label="New subtask" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" variant="secondary">Add</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

function Time({ task, app, readOnly }: { task: Task; app: AppApi; readOnly: boolean }) {
  const timer = timerOf(app.data, app.me.id);
  const running = timer?.taskId === task.id;
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(app.today);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string>();
  const total = loggedMinutes(task);
  const est = task.estimateHours;
  function submit(e: FormEvent) {
    e.preventDefault();
    const m = Number(minutes);
    if (!(m > 0) || !Number.isFinite(m)) { setErr("Enter minutes greater than 0"); return; }
    if (!date) { setErr("Choose a date"); return; }
    setErr(undefined);
    app.update((d) => addTimeEntry(d, task.id, { userId: app.me.id, minutes: m, date, note }));
    setMinutes(""); setNote("");
  }
  return (
    <Card>
      <CardHeader
        title="Time"
        description={est ? `${formatMinutes(total)} logged of ${est}h estimated` : `${formatMinutes(total)} logged · no estimate`}
        actions={
          <Button size="sm" variant={running ? "danger" : "secondary"} disabled={readOnly} onClick={() => app.update((d) => (running ? stopTimer(d, app.me.id) : startTimer(d, task.id, app.me.id)))}>
            {running ? <>{Icons.stop} Stop timer</> : <>{Icons.play} Start timer</>}
          </Button>
        }
      />
      <div className="p-5">
        {running ? <RunningTime startedAt={timer.startedAt} /> : null}
        {est ? <div className="mb-3"><ProgressBar value={(total / (est * 60)) * 100} label="Logged time versus estimate" /></div> : null}
        <ul className="mb-3 flex flex-col gap-1 text-sm">
          {task.timeEntries.length === 0 ? <li className="text-[13px] text-muted">No time logged yet.</li> : null}
          {task.timeEntries.map((e) => {
            const u = app.users.get(e.userId);
            return (
              <li key={e.id} className="flex items-center justify-between gap-2">
                <span>{formatMinutes(e.minutes)} · {u?.name ?? "Unknown"} · {app.fmt(e.startedAt.slice(0, 10))}{e.note ? ` · ${e.note}` : ""}</span>
                {!readOnly ? <button type="button" aria-label="Delete time entry" onClick={() => app.update((d) => deleteTimeEntry(d, task.id, e.id))} className="rounded-sm p-1.5 text-danger hover:bg-surface-2">{Icons.trash}</button> : null}
              </li>
            );
          })}
        </ul>
        {!readOnly ? (
          <form onSubmit={submit} className="grid items-end gap-2 sm:grid-cols-[100px_150px_1fr_auto]" noValidate>
            <Field label="Minutes" error={err}>{(p) => <Input {...p} type="number" min="1" value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
            <Field label="Date">{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <Field label="Note">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            <Button type="submit" variant="secondary">Log time</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

function RunningTime({ startedAt }: { startedAt: string }) {
  const n = useNow(1000);
  const s = Math.max(0, Math.floor((n.getTime() - new Date(startedAt).getTime()) / 1000));
  return <p className="mb-3 text-sm text-info" role="status">Timer running: {Math.floor(s / 60)}m {s % 60}s</p>;
}

function Comments({ task, app }: { task: Task; app: AppApi }) {
  const toast = useToast();
  const [body, setBody] = useState("");
  const n = useNow(60000);
  const list = app.data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const names = app.data.users.map((u) => u.name);
  function submit(e: FormEvent) { e.preventDefault(); if (!body.trim()) return; app.act((d, a) => addComment(d, task.id, a, body)); setBody(""); }
  function remove(id: string) {
    let removed: ReturnType<typeof deleteComment>["removed"] = null;
    app.act((d, a) => { const r = deleteComment(d, id, a); removed = r.removed; return r.data; });
    if (removed) toast({ message: "Comment deleted", action: { label: "Undo", onClick: () => app.update((d) => restoreComment(d, removed!)) } });
  }
  return (
    <Card>
      <CardHeader title={`Comments (${list.length})`} />
      <div className="p-5">
        <ul className="mb-4 flex flex-col gap-4">
          {list.length === 0 ? <li className="text-[13px] text-muted">No comments yet.</li> : null}
          {list.map((c) => {
            const u = app.users.get(c.authorId);
            return (
              <li key={c.id} className="flex gap-3">
                {u ? <Avatar name={u.name} color={u.color} size={28} /> : <Badge>?</Badge>}
                <div className="min-w-0 flex-1">
                  <p className="text-[13px]"><span className="font-medium">{u?.name ?? "Unknown"}</span> <span className="text-muted">{relativeTime(c.createdAt, n)}</span></p>
                  <Markdown body={c.body} memberNames={names} />
                </div>
                {c.authorId === app.me.id ? <Button size="sm" variant="ghost" onClick={() => remove(c.id)} aria-label="Delete comment">Delete</Button> : null}
              </li>
            );
          })}
        </ul>
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Field label="Add a comment" hint="Markdown: **bold**, *italic*, `code`, [link](https://…). Mention teammates with @Name.">{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
          <div><Button type="submit" disabled={!body.trim()}>Comment</Button></div>
        </form>
      </div>
    </Card>
  );
}

function TaskActivity({ task, app }: { task: Task; app: AppApi }) {
  const n = now();
  const list = app.data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
  return (
    <Card>
      <CardHeader title="Activity" />
      <ul className="flex flex-col gap-3 p-5 text-[13px]">
        {list.length === 0 ? <li className="text-muted">No activity recorded.</li> : null}
        {list.map((a) => <li key={a.id}><p>{a.message}</p><p className="text-xs text-muted">{relativeTime(a.at, n)}</p></li>)}
      </ul>
    </Card>
  );
}

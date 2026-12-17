"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActivityList } from "@/components/app/ActivityList";
import { useData, useFmt, useMe, useMutate } from "@/components/app/AppProvider";
import { Markdown } from "@/components/app/Markdown";
import { NotFound } from "@/components/app/NotFound";
import { LabelChip, StatusBadge, useTaskCode } from "@/components/app/TaskBits";
import { useTaskModal } from "@/components/app/TaskModal";
import { useTick } from "@/components/app/TimerIndicator";
import { useDeleteOps } from "@/components/app/useOps";
import { Avatar, Button, Card, CardHeader, Checkbox, ColorDot, EmptyState, Field, Input, ProgressBar, Select, Textarea, useToast } from "@/components/ui";
import { addComment, addTimeEntry, deleteTimeEntry, moveItem, setSubtasks, startTimer, stopTimer, updateTask, type TaskPatch } from "@/lib/actions";
import { PRIORITIES, PRIORITY_LABEL, RECURRENCES, RECURRENCE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import { formatDuration, formatElapsed, formatDateTime, todayISO, relativeTime } from "@/lib/dates";
import { uid } from "@/lib/ids";
import { loggedMinutes } from "@/lib/stats";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";

export function TaskDetail({ id }: { id: string }) {
  const data = useData();
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return <NotFound what="Task" href="/tasks" back="Back to tasks" />;
  return <TaskView key={task.id} task={task} />;
}

function TaskView({ task }: { task: Task }) {
  const data = useData();
  const mutate = useMutate();
  const router = useRouter();
  const toast = useToast();
  const code = useTaskCode();
  const { openEdit } = useTaskModal();
  const { removeTask } = useDeleteOps();
  const project = data.projects.find((p) => p.id === task.projectId);
  const readOnly = project?.status === "archived";
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const [title, setTitle] = useState(task.title);
  const [titleError, setTitleError] = useState("");
  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState(task.description);
  const patch = (p: TaskPatch) => {
    const r = mutate((d, c) => updateTask(d, task.id, p, c));
    if (r.spawned) toast({ message: `Recurring task: created ${code(r.spawned)} due ${r.spawned.dueDate ?? "–"}`, tone: "success" });
  };
  function commitTitle() {
    const v = title.trim();
    if (!v) { setTitleError("Title is required"); return; }
    if (v.length > 120) { setTitleError("Title must be 120 characters or fewer"); return; }
    setTitleError("");
    if (v !== task.title) patch({ title: v });
  }
  const activity = data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-3 text-[13px] text-muted">
        <Link href="/tasks" className="hover:underline">Tasks</Link> / {project ? <Link href={`/projects/${project.id}`} className="hover:underline">{project.name}</Link> : null} / <span className="font-mono">{code(task)}</span>
      </nav>
      {readOnly ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-4 py-2 text-sm text-warning">This task belongs to an archived project and is read-only.</p> : null}
      <div className="mb-6 flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <Field label="Title" error={titleError}>
            {(p) => <Input {...p} value={title} disabled={readOnly} onChange={(e) => setTitle(e.target.value)} onBlur={commitTitle} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} className="h-10 text-lg font-semibold" />}
          </Field>
        </div>
        <div className="flex items-center gap-2 pt-6">
          <StatusBadge status={task.status} />
          <Button variant="secondary" disabled={readOnly} onClick={() => openEdit(task.id)}>Edit</Button>
          <Button variant="danger" disabled={readOnly} onClick={() => { removeTask(task.id); router.push("/tasks"); }}>Delete</Button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader title="Description" actions={editDesc || readOnly ? null : <Button variant="ghost" size="sm" onClick={() => { setDesc(task.description); setEditDesc(true); }}>Edit</Button>} />
            <div className="p-5">
              {editDesc ? (
                <div className="flex flex-col gap-2">
                  <Textarea aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} autoFocus />
                  <div className="flex gap-2"><Button size="sm" onClick={() => { patch({ description: desc }); setEditDesc(false); }}>Save</Button><Button size="sm" variant="secondary" onClick={() => setEditDesc(false)}>Cancel</Button></div>
                </div>
              ) : task.description ? <Markdown source={task.description} users={data.users} /> : <p className="text-[13px] text-muted">No description.</p>}
            </div>
          </Card>
          <Subtasks task={task} readOnly={!!readOnly} />
          <Comments task={task} readOnly={!!readOnly} />
          <Card>
            <CardHeader title="Activity" />
            {activity.length ? <ActivityList items={activity} /> : <p className="p-5 text-[13px] text-muted">No activity for this task yet.</p>}
          </Card>
        </div>
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4 p-5">
            <Field label="Status">{(p) => <Select {...p} disabled={readOnly} value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
            <Field label="Priority">{(p) => <Select {...p} disabled={readOnly} value={task.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
            <Field label="Assignee">{(p) => <Select {...p} disabled={readOnly} value={task.assigneeId ?? ""} onChange={(e) => patch({ assigneeId: e.target.value || null })}><option value="">Unassigned</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}</Field>
            <Field label="Due date">{(p) => <Input {...p} type="date" disabled={readOnly} value={task.dueDate ?? ""} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
            <EstimateField task={task} readOnly={!!readOnly} onSave={(v) => patch({ estimateHours: v })} />
            <Field label="Recurrence" hint="A new copy is created when the task is marked done.">{(p) => <Select {...p} disabled={readOnly} value={task.recurrence} onChange={(e) => patch({ recurrence: e.target.value as Recurrence })}>{RECURRENCES.map((r) => <option key={r} value={r}>{RECURRENCE_LABEL[r]}</option>)}</Select>}</Field>
            <fieldset>
              <legend className="mb-1 text-[13px] font-medium">Labels</legend>
              <div className="flex flex-col gap-1">
                {data.labels.map((l) => <Checkbox key={l.id} disabled={readOnly} label={l.name} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}
              </div>
              {task.labelIds.length ? <div className="mt-2 flex flex-wrap gap-1">{task.labelIds.map((l) => data.labels.find((x) => x.id === l)).filter((l) => !!l).map((l) => <LabelChip key={l.id} label={l} />)}</div> : null}
            </fieldset>
            <p className="flex items-center gap-2 text-xs text-muted">{project ? <><ColorDot color={project.color} />{project.name}</> : null} · Created <TimeAgo iso={task.createdAt} /></p>
          </Card>
          <TimeTracking task={task} readOnly={!!readOnly} />
        </div>
      </div>
    </>
  );
}

function TimeAgo({ iso }: { iso: string }) {
  const fmt = useData().settings.dateFormat;
  return <time dateTime={iso} title={relativeTime(iso)}>{formatDateTime(iso, fmt)}</time>;
}

function EstimateField({ task, readOnly, onSave }: { task: Task; readOnly: boolean; onSave: (v: number | null) => void }) {
  const [v, setV] = useState(task.estimateHours?.toString() ?? "");
  const [err, setErr] = useState("");
  function commit() {
    if (v.trim() === "") { setErr(""); if (task.estimateHours !== null) onSave(null); return; }
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0.5 || n > 100 || Math.round(n * 2) !== n * 2) { setErr("Use 0.5–100 in steps of 0.5"); return; }
    setErr("");
    if (n !== task.estimateHours) onSave(n);
  }
  return <Field label="Estimate (hours)" error={err}>{(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} disabled={readOnly} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} />}</Field>;
}

function Subtasks({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const mutate = useMutate();
  const { removeSubtask } = useDeleteOps();
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const done = task.subtasks.filter((s) => s.done).length;
  const set = (fn: Parameters<typeof setSubtasks>[2]) => mutate((d, c) => setSubtasks(d, task.id, fn, c));
  return (
    <Card>
      <CardHeader title="Subtasks" description={task.subtasks.length ? `${done}/${task.subtasks.length} done` : undefined} />
      <div className="p-5">
        {task.subtasks.length ? <div className="mb-3"><ProgressBar value={(done / task.subtasks.length) * 100} label="Subtask progress" /></div> : <p className="mb-3 text-[13px] text-muted">No subtasks yet.</p>}
        <ul className="flex flex-col gap-1">
          {task.subtasks.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <Checkbox aria-label={`Toggle ${s.title}`} disabled={readOnly} checked={s.done} onChange={() => set((xs) => xs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} />
              {editing === s.id ? (
                <Input aria-label="Subtask title" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => { if (draft.trim()) set((xs) => xs.map((x) => (x.id === s.id ? { ...x, title: draft.trim() } : x))); setEditing(null); }} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditing(null); }} />
              ) : (
                <button type="button" disabled={readOnly} onClick={() => { setEditing(s.id); setDraft(s.title); }} title="Click to rename" className={`flex-1 text-left text-sm ${s.done ? "text-muted line-through" : ""}`}>{s.title}</button>
              )}
              {readOnly ? null : (
                <span className="flex gap-1">
                  <Button variant="ghost" size="sm" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => set((xs) => moveItem(xs, i, i - 1))}>↑</Button>
                  <Button variant="ghost" size="sm" aria-label={`Move ${s.title} down`} disabled={i === task.subtasks.length - 1} onClick={() => set((xs) => moveItem(xs, i, i + 1))}>↓</Button>
                  <Button variant="ghost" size="sm" aria-label={`Delete ${s.title}`} onClick={() => removeSubtask(task.id, s.id)}>✕</Button>
                </span>
              )}
            </li>
          ))}
        </ul>
        {readOnly ? null : (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; set((xs) => [...xs, { id: uid("s"), title: title.trim(), done: false }]); setTitle(""); }}>
            <Input aria-label="New subtask" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" variant="secondary">Add</Button>
          </form>
        )}
      </div>
    </Card>
  );
}

function Comments({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
  const { removeComment } = useDeleteOps();
  const [body, setBody] = useState("");
  const list = data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <Card>
      <CardHeader title={`Comments (${list.length})`} />
      <div className="p-5">
        {list.length === 0 ? <p className="mb-4 text-[13px] text-muted">No comments yet.</p> : (
          <ul className="mb-4 flex flex-col gap-4">
            {list.map((c) => {
              const u = data.users.find((x) => x.id === c.authorId);
              return (
                <li key={c.id} className="flex gap-3">
                  {u ? <Avatar name={u.name} color={u.color} size={28} /> : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[13px]"><span className="font-medium">{u?.name ?? "Unknown"}</span><span className="text-xs text-muted">{relativeTime(c.createdAt)}</span>
                      {c.authorId === me.id ? <Button variant="ghost" size="sm" className="ml-auto" aria-label="Delete comment" onClick={() => removeComment(c.id)}>Delete</Button> : null}</div>
                    <Markdown source={c.body} users={data.users} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {readOnly ? null : (
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (!body.trim()) return; mutate((d, c) => addComment(d, task.id, body, c)); setBody(""); }}>
            <Field label="Add a comment" hint="Supports **bold**, *italic*, `code`, [links](https://…) and @Name mentions.">{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
            <div><Button type="submit" disabled={!body.trim()}>Comment</Button></div>
          </form>
        )}
      </div>
    </Card>
  );
}

function TimeTracking({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
  const fmt = useFmt();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const running = timer?.taskId === task.id;
  const tick = useTick(running);
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(() => todayISO());
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const total = loggedMinutes(task);
  const est = task.estimateHours ? task.estimateHours * 60 : 0;
  const elapsed = running ? Math.max(0, tick - new Date(timer!.startedAt).getTime()) : 0;
  const entries = [...task.timeEntries].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return (
    <Card>
      <CardHeader title="Time" description={`${formatDuration(total)} logged${task.estimateHours ? ` of ${task.estimateHours}h estimated` : ""}`} />
      <div className="flex flex-col gap-4 p-5">
        {est ? <ProgressBar value={(total / est) * 100} label="Logged time versus estimate" /> : null}
        {running ? (
          <Button variant="danger" onClick={() => mutate((d, c) => stopTimer(d, me.id, c))}>Stop timer · <span className="font-mono">{formatElapsed(elapsed)}</span></Button>
        ) : (
          <Button variant="secondary" disabled={readOnly} onClick={() => mutate((d, c) => startTimer(d, task.id, c))}>▶ Start timer</Button>
        )}
        {timer && !running ? <p className="text-xs text-muted">A timer is running on another task. Starting here will stop it.</p> : null}
        {readOnly ? null : (
          <form className="grid grid-cols-2 gap-2" onSubmit={(e) => {
            e.preventDefault();
            const n = Number(minutes);
            if (!Number.isInteger(n) || n < 1 || n > 1440) { setErr("Enter whole minutes (1–1440)"); return; }
            if (!date) { setErr("Pick a date"); return; }
            setErr("");
            mutate((d, c) => addTimeEntry(d, task.id, { minutes: n, date, note }, c));
            setMinutes(""); setNote("");
          }}>
            <Field label="Minutes" error={err}>{(p) => <Input {...p} type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
            <Field label="Date">{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <Field label="Note" className="col-span-2">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            <div className="col-span-2"><Button type="submit" variant="secondary" size="sm">Log time</Button></div>
          </form>
        )}
        {entries.length === 0 ? <EmptyState title="No time logged" /> : (
          <ul className="flex flex-col gap-1 text-[13px]">
            {entries.map((e) => {
              const u = data.users.find((x) => x.id === e.userId);
              return (
                <li key={e.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{formatDuration(e.minutes)} · {fmt(e.startedAt.slice(0, 10))} · {u?.name.split(" ")[0]}{e.note ? ` · ${e.note}` : ""}</span>
                  {readOnly ? null : <Button variant="ghost" size="sm" aria-label="Delete time entry" onClick={() => mutate((d) => deleteTimeEntry(d, task.id, e.id))}>✕</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}

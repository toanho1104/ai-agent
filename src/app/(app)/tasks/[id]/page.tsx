"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Textarea } from "@/components/ui";
import { addTimeEntry, moveItem, newSubtask, startTimer, stopTimer, updateTask, type TaskPatch } from "@/lib/actions";
import { now } from "@/lib/clock";
import { formatMinutes, localDateOf, relativeTime } from "@/lib/dates";
import { loggedMinutes } from "@/lib/stats";
import type { Subtask, Task } from "@/lib/types";
import { mutate, useApp } from "@/components/app/AppProvider";
import { LabelChip, Markdown, PRIORITIES, RECURRENCES, STATUSES, taskCodeOf } from "@/components/app/common";

function SubtaskRow({ s, i, n, disabled, onChange, onDelete, onMove }: { s: Subtask; i: number; n: number; disabled: boolean; onChange: (p: Partial<Subtask>) => void; onDelete: () => void; onMove: (d: number) => void }) {
  const [title, setTitle] = useState(s.title);
  const commit = () => {
    const t = title.trim();
    if (!t) setTitle(s.title);
    else if (t !== s.title) onChange({ title: t });
  };
  return (
    <li className="flex items-center gap-2 py-1.5">
      <Checkbox aria-label={`Done: ${s.title}`} checked={s.done} disabled={disabled} onChange={(e) => onChange({ done: e.target.checked })} />
      <Input aria-label={`Subtask ${i + 1} title`} className="h-8 flex-1 border-transparent" value={title} disabled={disabled} onChange={(e) => setTitle(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      <Button size="sm" variant="ghost" aria-label={`Move ${s.title} up`} disabled={disabled || i === 0} onClick={() => onMove(-1)}>↑</Button>
      <Button size="sm" variant="ghost" aria-label={`Move ${s.title} down`} disabled={disabled || i === n - 1} onClick={() => onMove(1)}>↓</Button>
      <Button size="sm" variant="ghost" aria-label={`Delete subtask ${s.title}`} disabled={disabled} onClick={onDelete}>✕</Button>
    </li>
  );
}

function TaskView({ task }: { task: Task }) {
  const { data, me, today, fmt, toast, confirm, openTask, deleteTasksUndo, deleteCommentUndo, addComment } = useApp();
  const router = useRouter();
  const project = data.projects.find((p) => p.id === task.projectId);
  const archived = project?.status === "archived";
  const code = taskCodeOf(data, task);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const patch = (p: TaskPatch) => mutate((d, c) => updateTask(d, task.id, p, c));

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(task.title);
  const [titleErr, setTitleErr] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState(task.description);
  const [newSub, setNewSub] = useState("");
  const [comment, setComment] = useState("");
  const [estDraft, setEstDraft] = useState(task.estimateHours != null ? String(task.estimateHours) : "");
  const [estErr, setEstErr] = useState("");
  const [minutes, setMinutes] = useState("");
  const [entryDate, setEntryDate] = useState(today);
  const [note, setNote] = useState("");
  const [timeErr, setTimeErr] = useState("");

  const comments = data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const activity = data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at));
  const total = loggedMinutes(task);
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const timerHere = timer?.taskId === task.id;
  const subDone = task.subtasks.filter((s) => s.done).length;

  const saveTitle = () => {
    const t = titleDraft.trim();
    if (!t) return setTitleErr("Title is required.");
    if (t.length > 120) return setTitleErr("Title must be at most 120 characters.");
    setTitleErr("");
    if (t !== task.title) patch({ title: t });
    setEditingTitle(false);
  };
  const saveEstimate = () => {
    if (estDraft.trim() === "") { setEstErr(""); if (task.estimateHours !== null) patch({ estimateHours: null }); return; }
    const n = Number(estDraft);
    if (!Number.isFinite(n) || n < 0.5 || n > 100 || Math.abs(n * 2 - Math.round(n * 2)) > 1e-9) return setEstErr("0.5–100, in steps of 0.5.");
    setEstErr("");
    if (n !== task.estimateHours) patch({ estimateHours: n });
  };
  const setSubtasks = (subtasks: Subtask[]) => patch({ subtasks });
  const addManual = () => {
    const m = Math.round(Number(minutes));
    if (!Number.isFinite(m) || m < 1 || m > 24 * 60) return setTimeErr("Enter minutes between 1 and 1440.");
    if (!entryDate) return setTimeErr("Pick a date.");
    setTimeErr("");
    mutate((d, c) => addTimeEntry(d, task.id, { userId: me.id, startedAt: new Date(`${entryDate}T12:00:00`).toISOString(), minutes: m, note: note.trim() || undefined }, c));
    setMinutes(""); setNote("");
    toast({ message: "Time logged", tone: "success" });
  };
  async function remove() {
    if (!(await confirm({ title: "Delete task", message: `Delete ${code} "${task.title}"? You can undo for a few seconds.`, confirmLabel: "Delete", danger: true }))) return;
    deleteTasksUndo([task.id], () => router.push(project ? `/projects/${project.id}` : "/tasks"));
  }

  return (
    <>
      <p className="mb-2 text-[13px] text-muted">
        <Link href="/tasks" className="hover:underline">Tasks</Link> / {project ? <Link href={`/projects/${project.id}`} className="hover:underline">{project.name}</Link> : null} / {code}
      </p>
      {archived ? <p role="status" className="mb-4 rounded-md bg-warning-bg px-3 py-2 text-[13px] text-warning">This project is archived, so the task is read-only.</p> : null}
      <PageHeader
        title={`${code}`}
        actions={<><Button variant="secondary" disabled={archived} onClick={() => openTask({ taskId: task.id })}>Edit in form</Button><Button variant="danger" disabled={archived} onClick={remove}>Delete</Button></>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <div className="p-5">
              {editingTitle ? (
                <form onSubmit={(e) => { e.preventDefault(); saveTitle(); }} className="flex flex-col gap-2">
                  <Field label="Title" error={titleErr}>{(p) => <Input {...p} value={titleDraft} onChange={(e) => setTitleDraft(e.target.value)} autoFocus onKeyDown={(e) => { if (e.key === "Escape") { setEditingTitle(false); setTitleDraft(task.title); setTitleErr(""); } }} />}</Field>
                  <div className="flex gap-2"><Button size="sm" type="submit">Save</Button><Button size="sm" variant="secondary" onClick={() => { setEditingTitle(false); setTitleDraft(task.title); setTitleErr(""); }}>Cancel</Button></div>
                </form>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-semibold">{task.title}</h2>
                  <Button size="sm" variant="ghost" disabled={archived} aria-label="Edit title" onClick={() => { setTitleDraft(task.title); setEditingTitle(true); }}>Edit</Button>
                </div>
              )}
              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between"><h3 className="text-[13px] font-medium">Description</h3>{editingDesc ? null : <Button size="sm" variant="ghost" disabled={archived} onClick={() => { setDescDraft(task.description); setEditingDesc(true); }}>Edit</Button>}</div>
                {editingDesc ? (
                  <div className="flex flex-col gap-2">
                    <Textarea aria-label="Description" value={descDraft} onChange={(e) => setDescDraft(e.target.value)} />
                    <div className="flex gap-2"><Button size="sm" onClick={() => { patch({ description: descDraft }); setEditingDesc(false); }}>Save</Button><Button size="sm" variant="secondary" onClick={() => setEditingDesc(false)}>Cancel</Button></div>
                  </div>
                ) : task.description ? <Markdown text={task.description} users={data.users} /> : <p className="text-[13px] text-muted">No description.</p>}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Subtasks" description={task.subtasks.length ? `${subDone}/${task.subtasks.length} done` : undefined} />
            <div className="p-5">
              {task.subtasks.length ? <div className="mb-3"><ProgressBar label="Subtask progress" value={(subDone / task.subtasks.length) * 100} /></div> : <p className="mb-3 text-[13px] text-muted">No subtasks yet.</p>}
              <ul className="divide-y divide-border">
                {task.subtasks.map((s, i) => (
                  <SubtaskRow
                    key={s.id + s.title}
                    s={s} i={i} n={task.subtasks.length} disabled={!!archived}
                    onChange={(p) => setSubtasks(task.subtasks.map((x) => (x.id === s.id ? { ...x, ...p } : x)))}
                    onMove={(dlt) => setSubtasks(moveItem(task.subtasks, i, i + dlt))}
                    onDelete={() => {
                      const before = task.subtasks;
                      setSubtasks(before.filter((x) => x.id !== s.id));
                      toast({ message: "Subtask deleted", durationMs: 5000, action: { label: "Undo", onClick: () => setSubtasks(before) } });
                    }}
                  />
                ))}
              </ul>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newSub.trim()) return; mutate((d, c) => updateTask(d, task.id, { subtasks: [...task.subtasks, newSubtask(newSub, c)] }, c)); setNewSub(""); }}>
                <Input aria-label="New subtask" placeholder="Add a subtask…" value={newSub} disabled={archived} onChange={(e) => setNewSub(e.target.value)} />
                <Button type="submit" variant="secondary" disabled={archived}>Add</Button>
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader title="Comments" description={`${comments.length}`} />
            <div className="p-5">
              {comments.length === 0 ? <p className="mb-3 text-[13px] text-muted">No comments yet.</p> : (
                <ul className="mb-4 flex flex-col gap-4">
                  {comments.map((c) => {
                    const a = data.users.find((u) => u.id === c.authorId);
                    return (
                      <li key={c.id} className="flex gap-3">
                        <Avatar name={a?.name ?? "Unknown"} color={a?.color ?? "#64748b"} size={28} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px]"><span className="font-medium">{a?.name ?? "Unknown user"}</span> <span className="text-muted">{relativeTime(c.createdAt, now())}</span></p>
                          <Markdown text={c.body} users={data.users} />
                          {c.authorId === me.id ? <button type="button" className="mt-1 text-xs text-muted hover:text-danger" onClick={() => deleteCommentUndo(c.id)}>Delete<span className="sr-only"> comment</span></button> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form onSubmit={(e) => { e.preventDefault(); if (!comment.trim()) return; addComment(task.id, comment); setComment(""); }} className="flex flex-col gap-2">
                <Field label="Add a comment" hint="**bold**, *italic*, `code`, links, @Name to mention">{(p) => <Textarea {...p} value={comment} disabled={archived} onChange={(e) => setComment(e.target.value)} />}</Field>
                <div><Button type="submit" disabled={archived || !comment.trim()}>Comment</Button></div>
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader title="Activity" />
            <div className="p-5">
              {activity.length === 0 ? <p className="text-[13px] text-muted">No activity recorded.</p> : (
                <ul className="flex flex-col gap-2 text-[13px]">
                  {activity.map((a) => <li key={a.id} className="flex justify-between gap-3"><span>{a.message}</span><span className="shrink-0 text-muted">{relativeTime(a.at, now())}</span></li>)}
                </ul>
              )}
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Details" />
            <div className="flex flex-col gap-3 p-5">
              <Field label="Status">{(p) => <Select {...p} value={task.status} disabled={archived} onChange={(e) => patch({ status: e.target.value as Task["status"] })}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>}</Field>
              <Field label="Priority">{(p) => <Select {...p} value={task.priority} disabled={archived} onChange={(e) => patch({ priority: e.target.value as Task["priority"] })}>{PRIORITIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>}</Field>
              <Field label="Assignee">{(p) => <Select {...p} value={task.assigneeId ?? ""} disabled={archived} onChange={(e) => patch({ assigneeId: e.target.value || null })}><option value="">Unassigned</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}</Field>
              <Field label="Due date" hint={task.dueDate ? fmt(task.dueDate) + (task.status !== "done" && task.dueDate < today ? " · Overdue" : "") : undefined}>{(p) => <Input {...p} type="date" value={task.dueDate ?? ""} disabled={archived} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
              <Field label="Estimate (hours)" error={estErr}>{(p) => <Input {...p} type="number" step={0.5} min={0.5} max={100} value={estDraft} disabled={archived} onChange={(e) => setEstDraft(e.target.value)} onBlur={saveEstimate} onKeyDown={(e) => { if (e.key === "Enter") saveEstimate(); }} />}</Field>
              <Field label="Recurrence">{(p) => <Select {...p} value={task.recurrence} disabled={archived} onChange={(e) => patch({ recurrence: e.target.value as Task["recurrence"] })}>{RECURRENCES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select>}</Field>
              <fieldset>
                <legend className="mb-1 text-[13px] font-medium">Labels</legend>
                <div className="flex flex-col gap-1.5">
                  {data.labels.map((l) => <Checkbox key={l.id} label={l.name} disabled={archived} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}
                </div>
                <div className="mt-2 flex flex-wrap gap-1">{task.labelIds.map((id) => data.labels.find((l) => l.id === id)).filter((l) => !!l).map((l) => <LabelChip key={l!.id} label={l!} />)}</div>
              </fieldset>
              <p className="text-xs text-muted">Created {fmt(localDateOf(task.createdAt))} · Updated {relativeTime(task.updatedAt, now())}{task.completedAt ? ` · Completed ${fmt(localDateOf(task.completedAt))}` : ""}</p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Time" description={`${formatMinutes(total)} logged${task.estimateHours ? ` of ${task.estimateHours}h estimated` : ""}`} />
            <div className="flex flex-col gap-3 p-5">
              {task.estimateHours ? <ProgressBar label="Time logged vs estimate" value={(total / 60 / task.estimateHours) * 100} /> : null}
              {total > 0 && task.estimateHours && total / 60 > task.estimateHours ? <Badge tone="danger">Over estimate</Badge> : null}
              {timerHere ? (
                <Button variant="danger" onClick={() => mutate((d, c) => stopTimer(d, me.id, c))}>Stop timer</Button>
              ) : (
                <Button variant="secondary" disabled={archived} onClick={() => { mutate((d, c) => startTimer(d, me.id, task.id, c)); toast({ message: timer ? "Switched timer to this task" : "Timer started" }); }}>Start timer</Button>
              )}
              <form onSubmit={(e) => { e.preventDefault(); addManual(); }} className="flex flex-col gap-2 border-t border-border pt-3">
                <span className="text-[13px] font-medium">Log time manually</span>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Minutes">{(p) => <Input {...p} type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
                  <Field label="Date">{(p) => <Input {...p} type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />}</Field>
                </div>
                <Field label="Note" error={timeErr}>{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
                <div><Button type="submit" size="sm" disabled={archived}>Add entry</Button></div>
              </form>
              {task.timeEntries.length ? (
                <ul className="flex flex-col gap-1 text-[13px]">
                  {[...task.timeEntries].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map((e) => (
                    <li key={e.id} className="flex justify-between gap-2"><span>{fmt(localDateOf(e.startedAt))} · {data.users.find((u) => u.id === e.userId)?.name ?? "?"}{e.note ? ` · ${e.note}` : ""}</span><span className="font-medium">{formatMinutes(e.minutes)}</span></li>
                  ))}
                </ul>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useApp();
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return <EmptyState title="Task not found" description="It may have been deleted, or the link is wrong." action={<Link href="/tasks" className="text-primary hover:underline">Back to tasks</Link>} />;
  return <TaskView key={task.id} task={task} />;
}

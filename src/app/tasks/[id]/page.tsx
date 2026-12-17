"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Markdown, PriorityBadge, StatusBadge, UserAvatar, useCode } from "@/components/app/bits";
import { ActivityList } from "@/components/app/ActivityList";
import { useApp, useTaskForm } from "@/components/app/context";
import { NotFound } from "@/components/app/Shell";
import { Badge, Button, Card, CardHeader, Checkbox, Field, Input, ProgressBar, Select, Textarea } from "@/components/ui";
import * as A from "@/lib/actions";
import { formatDuration, relativeTime } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/labels";
import { loggedMinutes } from "@/lib/stats";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";

function Subtasks({ task }: { task: Task }) {
  const { run, deleteSubtask } = useApp();
  const [title, setTitle] = useState("");
  const done = task.subtasks.filter((s) => s.done).length;
  const edit = (fn: (s: Task["subtasks"]) => Task["subtasks"]) => run((d, c) => A.withSubtasks(d, task.id, fn, c));
  return (
    <Card>
      <CardHeader title="Subtasks" description={task.subtasks.length ? `${done}/${task.subtasks.length} done` : undefined} />
      <div className="p-5">
        {task.subtasks.length ? <div className="mb-3"><ProgressBar value={(done / task.subtasks.length) * 100} label="Subtask progress" /></div> : <p className="mb-3 text-[13px] text-muted">No subtasks yet.</p>}
        <ul className="flex flex-col gap-1">
          {task.subtasks.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <Checkbox aria-label={`Done: ${s.title}`} checked={s.done} onChange={() => edit((xs) => xs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} />
              <Input aria-label="Subtask title" defaultValue={s.title} key={s.title} className="h-8 flex-1 border-transparent"
                onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== s.title) edit((xs) => xs.map((x) => (x.id === s.id ? { ...x, title: v } : x))); else e.target.value = s.title; }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              <Button variant="ghost" size="sm" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => edit((xs) => A.moveItem(xs, i, i - 1))}>↑</Button>
              <Button variant="ghost" size="sm" aria-label={`Move ${s.title} down`} disabled={i === task.subtasks.length - 1} onClick={() => edit((xs) => A.moveItem(xs, i, i + 1))}>↓</Button>
              <Button variant="ghost" size="sm" aria-label={`Delete ${s.title}`} onClick={() => deleteSubtask(task.id, s.id)}>✕</Button>
            </li>
          ))}
        </ul>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = title.trim(); if (!v) return; edit((xs) => [...xs, { id: `s_${Date.now().toString(36)}${xs.length}`, title: v, done: false }]); setTitle(""); }}>
          <Input aria-label="New subtask" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" variant="secondary">Add</Button>
        </form>
      </div>
    </Card>
  );
}

function Comments({ task }: { task: Task }) {
  const { data, me, run, deleteComment, now } = useApp();
  const [body, setBody] = useState("");
  const list = data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <Card>
      <CardHeader title={`Comments (${list.length})`} />
      <div className="flex flex-col gap-4 p-5">
        {list.length === 0 ? <p className="text-[13px] text-muted">No comments yet.</p> : null}
        {list.map((c) => {
          const u = data.users.find((x) => x.id === c.authorId);
          return (
            <div key={c.id} className="flex gap-3">
              <UserAvatar user={u} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[13px]"><span className="font-medium">{u?.name ?? "Unknown"}</span><span className="text-muted">{relativeTime(c.createdAt, now())}</span>
                  {c.authorId === me.id ? <Button variant="ghost" size="sm" className="ml-auto" aria-label="Delete comment" onClick={() => deleteComment(c.id)}>Delete</Button> : null}</div>
                <Markdown source={c.body} />
              </div>
            </div>
          );
        })}
        <form onSubmit={(e) => { e.preventDefault(); if (!body.trim()) return; run((d, c) => A.addComment(d, task.id, body, c)); setBody(""); }} className="flex flex-col gap-2">
          <Field label="Add a comment" hint="Supports **bold**, *italic*, `code`, [links](https://…) and @Name mentions.">{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
          <div><Button type="submit" disabled={!body.trim()}>Comment</Button></div>
        </form>
      </div>
    </Card>
  );
}

function Time({ task }: { task: Task }) {
  const { data, me, run, today, toast } = useApp();
  const [f, setF] = useState({ minutes: "", date: today, note: "" });
  const [err, setErr] = useState("");
  const total = loggedMinutes(task);
  const running = (data.timers ?? []).find((t) => t.userId === me.id && t.taskId === task.id);
  const est = task.estimateHours ? task.estimateHours * 60 : 0;
  return (
    <Card>
      <CardHeader title="Time" description={`${formatDuration(total)} logged${task.estimateHours ? ` of ${task.estimateHours}h estimated` : ""}`}
        actions={running ? <Button variant="danger" size="sm" onClick={() => run((d, c) => A.stopTimer(d, c))}>Stop timer</Button> : <Button size="sm" onClick={() => run((d, c) => A.startTimer(d, task.id, c))}>Start timer</Button>} />
      <div className="flex flex-col gap-3 p-5">
        {est ? <ProgressBar value={(total / est) * 100} label="Logged vs estimate" /> : null}
        {task.timeEntries.length === 0 ? <p className="text-[13px] text-muted">No time logged.</p> : (
          <ul className="text-[13px]">{task.timeEntries.map((e) => <li key={e.id} className="flex justify-between border-b border-border py-1"><span>{data.users.find((u) => u.id === e.userId)?.name} · {e.startedAt.slice(0, 10)}{e.note ? ` · ${e.note}` : ""}</span><span>{formatDuration(e.minutes)}</span></li>)}</ul>
        )}
        <form className="grid grid-cols-[6rem_9rem_1fr_auto] items-end gap-2" onSubmit={(e) => {
          e.preventDefault();
          const m = Number(f.minutes);
          if (!Number.isFinite(m) || m <= 0 || m > 1440 || !f.date) { setErr("Enter minutes (1–1440) and a date."); return; }
          setErr("");
          run((d, c) => A.addTimeEntry(d, task.id, { minutes: Math.round(m), startedAt: `${f.date}T09:00:00.000Z`, note: f.note.trim() }, c));
          setF({ ...f, minutes: "", note: "" });
          toast({ message: "Time logged", tone: "success" });
        }}>
          <Field label="Minutes" error={err}>{(p) => <Input {...p} type="number" min={1} value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value })} />}</Field>
          <Field label="Date">{(p) => <Input {...p} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />}</Field>
          <Field label="Note">{(p) => <Input {...p} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />}</Field>
          <Button type="submit" variant="secondary">Log time</Button>
        </form>
      </div>
    </Card>
  );
}

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const { data, run, deleteTask, isArchived, toast } = useApp();
  const router = useRouter();
  const openTask = useTaskForm();
  const code = useCode();
  const [editDesc, setEditDesc] = useState(false);
  const [desc, setDesc] = useState("");
  const task = data.tasks.find((t) => t.id === id);
  if (!task) return <NotFound what="Task" />;
  const project = data.projects.find((p) => p.id === task.projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const archived = isArchived(task.projectId);
  const patch = (p: Partial<Task>) => run((d, c) => A.updateTask(d, task.id, p, c));
  return (
    <>
      <p className="mb-2 text-[13px] text-muted"><Link href="/tasks" className="hover:underline">Tasks</Link> / <Link href={`/projects/${task.projectId}`} className="hover:underline">{project?.name}</Link> / <span className="font-mono">{code(task)}</span></p>
      {archived ? <div className="mb-4"><Badge tone="warning">Project archived: this task is read-only.</Badge></div> : null}
      <fieldset disabled={archived} className="min-w-0 border-0 p-0">
        <div className="mb-6 flex flex-wrap items-start gap-3">
          <Input aria-label="Title" key={task.title} defaultValue={task.title} maxLength={120} className="h-10 min-w-0 flex-1 border-transparent text-xl font-semibold hover:border-border"
            onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== task.title) patch({ title: v }); else e.target.value = task.title; }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => openTask({ task })}>Edit</Button>
            <Button variant="danger" onClick={() => { if (deleteTask(task.id)) router.push(`/projects/${task.projectId}`); }}>Delete</Button>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card>
              <CardHeader title="Description" actions={editDesc ? null : <Button variant="ghost" size="sm" onClick={() => { setDesc(task.description); setEditDesc(true); }}>Edit</Button>} />
              <div className="p-5">
                {editDesc ? (
                  <div className="flex flex-col gap-2">
                    <Textarea aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
                    <div className="flex gap-2"><Button size="sm" onClick={() => { patch({ description: desc }); setEditDesc(false); }}>Save</Button><Button size="sm" variant="secondary" onClick={() => setEditDesc(false)}>Cancel</Button></div>
                  </div>
                ) : task.description ? <Markdown source={task.description} /> : <p className="text-[13px] text-muted">No description.</p>}
              </div>
            </Card>
            <Subtasks task={task} />
            <Time task={task} />
            <Comments task={task} />
          </div>
          <aside className="flex flex-col gap-6">
            <Card className="flex flex-col gap-3 p-5">
              <div className="flex items-center gap-2"><StatusBadge status={task.status} /><PriorityBadge priority={task.priority} />{task.recurrence !== "none" ? <Badge tone="primary">↻ {task.recurrence}</Badge> : null}</div>
              <Field label="Status">{(p) => <Select {...p} value={task.status} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Priority">{(p) => <Select {...p} value={task.priority} onChange={(e) => patch({ priority: e.target.value as Priority })}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
              <Field label="Assignee">{(p) => <Select {...p} value={task.assigneeId ?? ""} onChange={(e) => patch({ assigneeId: e.target.value || null })}><option value="">Unassigned</option>{members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}</Field>
              <Field label="Due date">{(p) => <Input {...p} type="date" value={task.dueDate ?? ""} onChange={(e) => patch({ dueDate: e.target.value || null })} />}</Field>
              <Field label="Estimate (hours)">
                {(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} key={task.estimateHours ?? "none"} defaultValue={task.estimateHours ?? ""}
                  onBlur={(e) => { const raw = e.target.value; const n = raw === "" ? null : Number(raw); if (n !== null && (n < 0.5 || n > 100 || Math.round(n * 2) !== n * 2)) { toast({ message: "Estimate must be 0.5–100 hours in steps of 0.5", tone: "danger" }); e.target.value = String(task.estimateHours ?? ""); } else if (n !== task.estimateHours) patch({ estimateHours: n }); }} />}
              </Field>
              <Field label="Recurrence">{(p) => <Select {...p} value={task.recurrence} onChange={(e) => patch({ recurrence: e.target.value as Recurrence })}>{(["none", "daily", "weekly", "monthly"] as const).map((r) => <option key={r} value={r}>{r === "none" ? "Does not repeat" : r[0]!.toUpperCase() + r.slice(1)}</option>)}</Select>}</Field>
              <fieldset><legend className="mb-1 text-[13px] font-medium">Labels</legend>
                <div className="flex flex-col gap-1">{data.labels.map((l) => <Checkbox key={l.id} label={l.name} checked={task.labelIds.includes(l.id)} onChange={(e) => patch({ labelIds: e.target.checked ? [...task.labelIds, l.id] : task.labelIds.filter((x) => x !== l.id) })} />)}</div>
              </fieldset>
            </Card>
            <Card>
              <CardHeader title="Activity" />
              {data.activity.filter((a) => a.taskId === task.id).length ? <ActivityList items={data.activity.filter((a) => a.taskId === task.id).sort((a, b) => b.at.localeCompare(a.at))} /> : <p className="p-5 text-[13px] text-muted">No activity yet.</p>}
            </Card>
          </aside>
        </div>
      </fieldset>
    </>
  );
}

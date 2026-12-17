"use client";
import { useState } from "react";
import { Button, Card, CardHeader, Checkbox, EmptyState, Field, Input, Textarea, ProgressBar } from "@/components/ui";
import { formatDuration, formatElapsed, relativeTime } from "@/lib/dates";
import * as M from "@/lib/mutations";
import type { Task } from "@/lib/types";
import { useDB, useDeleteActions } from "@/components/app/context";
import { UserAvatar } from "./bits";
import { Markdown } from "./Markdown";
import { loggedMinutes } from "@/lib/stats";
import { useEffect } from "react";

export function Subtasks({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { run } = useDB();
  const { deleteSubtask } = useDeleteActions();
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const done = task.subtasks.filter((s) => s.done).length;
  return (
    <Card>
      <CardHeader title="Subtasks" description={task.subtasks.length ? `${done}/${task.subtasks.length} done` : undefined} />
      <div className="space-y-3 p-5">
        {task.subtasks.length ? <ProgressBar value={(done / task.subtasks.length) * 100} label="Subtask progress" /> : <p className="text-[13px] text-muted">No subtasks yet</p>}
        <ul className="space-y-1">
          {task.subtasks.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <Checkbox aria-label={`Toggle ${s.title}`} checked={s.done} disabled={readOnly} onChange={() => run((d) => M.updateSubtask(d, task.id, s.id, { done: !s.done }))} />
              {editing === s.id ? (
                <Input aria-label="Subtask title" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={() => { if (draft.trim()) run((d) => M.updateSubtask(d, task.id, s.id, { title: draft.trim() })); setEditing(null); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditing(null); }} className="h-8" />
              ) : (
                <button type="button" disabled={readOnly} className={`flex-1 text-left text-sm ${s.done ? "text-muted line-through" : ""}`} onClick={() => { setEditing(s.id); setDraft(s.title); }} aria-label={`Rename ${s.title}`}>{s.title}</button>
              )}
              {!readOnly ? <>
                <Button size="sm" variant="ghost" aria-label={`Move ${s.title} up`} disabled={i === 0} onClick={() => run((d) => M.moveSubtask(d, task.id, s.id, -1))}>↑</Button>
                <Button size="sm" variant="ghost" aria-label={`Move ${s.title} down`} disabled={i === task.subtasks.length - 1} onClick={() => run((d) => M.moveSubtask(d, task.id, s.id, 1))}>↓</Button>
                <Button size="sm" variant="ghost" aria-label={`Delete ${s.title}`} onClick={() => deleteSubtask(task.id, s.id)}>✕</Button>
              </> : null}
            </li>
          ))}
        </ul>
        {!readOnly ? (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { run((d) => M.addSubtask(d, task.id, title.trim())); setTitle(""); } }}>
            <Input aria-label="New subtask" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" variant="secondary">Add</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

export function Comments({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { data, me, run, now } = useDB();
  const { deleteComment } = useDeleteActions();
  const [body, setBody] = useState("");
  const list = data.comments.filter((c) => c.taskId === task.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const names = data.users.map((u) => u.name);
  return (
    <Card>
      <CardHeader title="Comments" description={`${list.length} comment${list.length === 1 ? "" : "s"}`} />
      <div className="space-y-4 p-5">
        {list.length === 0 ? <EmptyState title="No comments yet" description="Start the conversation. Use @Name to mention a teammate." /> : (
          <ul className="space-y-4">
            {list.map((c) => {
              const a = data.users.find((u) => u.id === c.authorId);
              return (
                <li key={c.id} className="flex gap-3">
                  <UserAvatar user={a} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[13px]"><span className="font-medium">{a?.name ?? "Unknown user"}</span><span className="text-muted">{relativeTime(c.createdAt, now())}</span>
                      {c.authorId === me.id ? <Button size="sm" variant="ghost" className="ml-auto" aria-label="Delete comment" onClick={() => deleteComment(c.id)}>Delete</Button> : null}
                    </div>
                    <Markdown source={c.body} names={names} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {!readOnly ? (
          <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) { run((d, c) => M.addComment(d, task.id, body.trim(), c)); setBody(""); } }} className="space-y-2">
            <Field label="Add a comment" hint="Supports **bold**, *italic*, `code`, links and @Name mentions">{(p) => <Textarea {...p} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
            <Button type="submit" disabled={!body.trim()}>Comment</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

export function TimeTracking({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { data, me, run, today, now, fmt } = useDB();
  const timer = (data.timers ?? []).find((t) => t.userId === me.id);
  const running = timer?.taskId === task.id;
  const [, tick] = useState(0);
  useEffect(() => { if (!running) return; const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, [running]);
  const [minutes, setMinutes] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const total = loggedMinutes(task);
  const est = task.estimateHours;
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const m = Number(minutes);
    if (!Number.isFinite(m) || m <= 0 || m > 24 * 60) return setErr("Enter minutes between 1 and 1440");
    if (!date) return setErr("Pick a date");
    setErr("");
    run((d) => M.addTimeEntry(d, task.id, { userId: me.id, startedAt: `${date}T12:00:00.000Z`, minutes: Math.round(m), note: note.trim() || undefined }));
    setMinutes(""); setNote("");
  };
  return (
    <Card>
      <CardHeader title="Time" description={`${formatDuration(total)} logged${est ? ` of ${est}h estimated` : ""}`}
        actions={running ? <Button variant="danger" size="sm" onClick={() => run((d, c) => M.stopTimer(d, c.actorId, c.now))}>Stop · {formatElapsed(now().getTime() - new Date(timer!.startedAt).getTime())}</Button>
          : <Button size="sm" disabled={readOnly} onClick={() => run((d, c) => M.startTimer(d, c.actorId, task.id, c.now))}>Start timer</Button>} />
      <div className="space-y-3 p-5">
        {est ? <ProgressBar value={(total / (est * 60)) * 100} label="Logged versus estimate" /> : null}
        {task.timeEntries.length === 0 ? <p className="text-[13px] text-muted">No time logged</p> : (
          <ul className="divide-y divide-border text-[13px]">
            {task.timeEntries.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 py-1.5">
                <span>{fmt(e.startedAt.slice(0, 10))} · {data.users.find((u) => u.id === e.userId)?.name ?? "Unknown"} · <b>{formatDuration(e.minutes)}</b>{e.note ? ` · ${e.note}` : ""}</span>
                {!readOnly ? <Button size="sm" variant="ghost" aria-label="Remove time entry" onClick={() => run((d) => M.removeTimeEntry(d, task.id, e.id))}>✕</Button> : null}
              </li>
            ))}
          </ul>
        )}
        {!readOnly ? (
          <form onSubmit={add} className="grid gap-2 sm:grid-cols-[100px_150px_1fr_auto] sm:items-end">
            <Field label="Minutes" error={err}>{(p) => <Input {...p} type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} />}</Field>
            <Field label="Date">{(p) => <Input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <Field label="Note">{(p) => <Input {...p} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            <Button type="submit" variant="secondary">Log time</Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

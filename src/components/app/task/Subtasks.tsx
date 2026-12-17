"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, Checkbox, Input } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import type { Task } from "@/lib/types";

function SubtaskRow({ task, index, readOnly }: { task: Task; index: number; readOnly: boolean }) {
  const { actions } = useApp();
  const s = task.subtasks[index]!;
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(s.title);
  const save = () => { setEditing(false); if (title.trim() && title.trim() !== s.title) actions.renameSubtask(task.id, s.id, title); else setTitle(s.title); };
  return (
    <li className="flex items-center gap-2 border-b border-border px-5 py-2 last:border-b-0">
      <Checkbox aria-label={`Mark "${s.title}" ${s.done ? "not done" : "done"}`} checked={s.done} disabled={readOnly} onChange={() => actions.toggleSubtask(task.id, s.id)} />
      {editing ? (
        <Input aria-label="Subtask title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") { setTitle(s.title); setEditing(false); } }} className="h-8" />
      ) : (
        <button type="button" disabled={readOnly} onClick={() => setEditing(true)} className={`flex-1 truncate text-left text-sm ${s.done ? "text-muted line-through" : ""}`} aria-label={`Rename subtask ${s.title}`}>{s.title}</button>
      )}
      {!readOnly ? (
        <span className="flex shrink-0 gap-1">
          <Button size="sm" variant="ghost" aria-label={`Move "${s.title}" up`} disabled={index === 0} onClick={() => actions.moveSubtask(task.id, s.id, -1)}>↑</Button>
          <Button size="sm" variant="ghost" aria-label={`Move "${s.title}" down`} disabled={index === task.subtasks.length - 1} onClick={() => actions.moveSubtask(task.id, s.id, 1)}>↓</Button>
          <Button size="sm" variant="ghost" aria-label={`Delete subtask "${s.title}"`} onClick={() => actions.deleteSubtask(task.id, s.id)}>✕</Button>
        </span>
      ) : null}
    </li>
  );
}

export function Subtasks({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const { actions } = useApp();
  const [title, setTitle] = useState("");
  const done = task.subtasks.filter((s) => s.done).length;
  const add = (e: FormEvent) => { e.preventDefault(); if (!title.trim()) return; actions.addSubtask(task.id, title); setTitle(""); };
  return (
    <Card>
      <CardHeader title="Subtasks" description={task.subtasks.length ? `${done}/${task.subtasks.length} done` : undefined} />
      {task.subtasks.length === 0 ? <p className="px-5 py-4 text-[13px] text-muted">No subtasks yet.</p> : (
        <ul>{task.subtasks.map((s, i) => <SubtaskRow key={s.id} task={task} index={i} readOnly={readOnly} />)}</ul>
      )}
      {!readOnly ? (
        <form onSubmit={add} className="flex gap-2 border-t border-border p-4">
          <Input aria-label="New subtask title" placeholder="Add a subtask…" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!title.trim()}>Add</Button>
        </form>
      ) : null}
    </Card>
  );
}

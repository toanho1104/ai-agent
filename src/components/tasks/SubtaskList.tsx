"use client";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Input, useToast } from "@/components/ui";
import { addSubtask, deleteSubtask, moveSubtask, renameSubtask, toggleSubtask } from "@/lib/mutations";
import { subtaskProgress } from "@/lib/selectors";
import { getData, useUpdate } from "@/lib/store";
import type { Task } from "@/lib/types";

export function SubtaskList({ task, readOnly }: { task: Task; readOnly: boolean }) {
  const update = useUpdate();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const { done, total } = subtaskProgress(task);

  const add = (e: FormEvent) => {
    e.preventDefault();
    update((d) => addSubtask(d, task.id, title));
    setTitle("");
  };
  const remove = (id: string) => {
    const r = deleteSubtask(getData(), task.id, id);
    update(() => r.data);
    toast({ message: "Subtask deleted", action: { label: "Undo", onClick: () => update(r.restore) } });
  };

  return (
    <section aria-label="Subtasks" className="flex flex-col gap-3">
      <h2 className="text-[15px] font-semibold">Subtasks <span className="text-[13px] font-normal text-muted">{done}/{total}</span></h2>
      <ul className="flex flex-col gap-1">
        {task.subtasks.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2">
            <Checkbox checked={s.done} disabled={readOnly} aria-label={`Done: ${s.title}`} onChange={() => update((d) => toggleSubtask(d, task.id, s.id))} />
            {editing === s.id ? (
              <Input
                autoFocus defaultValue={s.title} aria-label="Subtask title" className="h-8"
                onBlur={(e) => { update((d) => renameSubtask(d, task.id, s.id, e.target.value)); setEditing(null); }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditing(null); }}
              />
            ) : (
              <button type="button" disabled={readOnly} onClick={() => setEditing(s.id)} className={`flex-1 text-left text-sm ${s.done ? "text-muted line-through" : ""}`}>{s.title}</button>
            )}
            {!readOnly && (
              <span className="flex gap-1">
                <Button size="sm" variant="ghost" aria-label={`Move up: ${s.title}`} disabled={i === 0} onClick={() => update((d) => moveSubtask(d, task.id, s.id, -1))}>↑</Button>
                <Button size="sm" variant="ghost" aria-label={`Move down: ${s.title}`} disabled={i === total - 1} onClick={() => update((d) => moveSubtask(d, task.id, s.id, 1))}>↓</Button>
                <Button size="sm" variant="ghost" aria-label={`Delete subtask: ${s.title}`} onClick={() => remove(s.id)}>✕</Button>
              </span>
            )}
          </li>
        ))}
        {total === 0 && <li className="text-[13px] text-muted">No subtasks yet.</li>}
      </ul>
      {!readOnly && (
        <form onSubmit={add} className="flex gap-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a subtask" aria-label="New subtask" />
          <Button type="submit" variant="secondary" disabled={!title.trim()}>Add</Button>
        </form>
      )}
    </section>
  );
}

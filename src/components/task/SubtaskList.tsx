"use client";
import { useState, type FormEvent } from "react";
import { IconArrowDown, IconArrowUp, IconTrash } from "@/components/icons";
import { Button, Checkbox, Input, ProgressBar } from "@/components/ui";
import type { Subtask, Task } from "@/lib/types";
import { useActions } from "@/store/actions";

function SubtaskRow({ task, sub, index, readOnly }: { task: Task; sub: Subtask; index: number; readOnly: boolean }) {
  const actions = useActions();
  const [draft, setDraft] = useState(sub.title);
  const commit = () => {
    const next = draft.trim();
    if (!next) setDraft(sub.title);
    else if (next !== sub.title) actions.renameSubtask(task.id, sub.id, next);
  };
  const last = index === task.subtasks.length - 1;
  return (
    <li className="flex items-center gap-2 py-1.5">
      <Checkbox
        aria-label={`Mark "${sub.title}" done`}
        checked={sub.done}
        disabled={readOnly}
        onChange={() => actions.toggleSubtask(task.id, sub.id)}
      />
      <Input
        aria-label={`Rename subtask "${sub.title}"`}
        value={draft}
        readOnly={readOnly}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") { setDraft(sub.title); e.currentTarget.blur(); }
        }}
        className={`h-8 border-transparent bg-transparent ${sub.done ? "text-muted line-through" : ""}`}
      />
      <Button variant="ghost" size="sm" aria-label={`Move "${sub.title}" up`} disabled={readOnly || index === 0} onClick={() => actions.moveSubtask(task.id, sub.id, -1)}>
        <IconArrowUp size={14} />
      </Button>
      <Button variant="ghost" size="sm" aria-label={`Move "${sub.title}" down`} disabled={readOnly || last} onClick={() => actions.moveSubtask(task.id, sub.id, 1)}>
        <IconArrowDown size={14} />
      </Button>
      <Button variant="ghost" size="sm" aria-label={`Delete subtask "${sub.title}"`} disabled={readOnly} onClick={() => actions.deleteSubtask(task.id, sub.id)}>
        <IconTrash size={14} />
      </Button>
    </li>
  );
}

export function SubtaskList({ task, readOnly = false }: { task: Task; readOnly?: boolean }) {
  const actions = useActions();
  const [title, setTitle] = useState("");
  const done = task.subtasks.filter((s) => s.done).length;
  const total = task.subtasks.length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    if (actions.addSubtask(task.id, t)) setTitle("");
  };

  return (
    <section aria-label="Subtasks" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold">Subtasks</h2>
        {total > 0 ? <span className="text-[13px] text-muted" data-testid="subtask-progress">{done}/{total}</span> : null}
      </div>
      {total > 0 ? <ProgressBar value={(done / total) * 100} label="Subtask progress" /> : null}
      {total === 0 ? (
        <p className="text-[13px] text-muted">No subtasks yet. Break the work into smaller steps.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {task.subtasks.map((s, i) => <SubtaskRow key={s.id} task={task} sub={s} index={i} readOnly={readOnly} />)}
        </ul>
      )}
      {readOnly ? null : (
        <form onSubmit={submit} className="flex gap-2">
          <Input aria-label="New subtask" placeholder="Add a subtask" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={!title.trim()}>Add subtask</Button>
        </form>
      )}
    </section>
  );
}

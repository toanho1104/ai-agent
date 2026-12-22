"use client";
import { useState, type FormEvent } from "react";
import { Button, Field, Input, Modal, Select } from "@/components/ui";
import { now } from "@/lib/clock";
import { updateData } from "@/lib/store";
import { createTask, PRIORITIES, PRIORITY_LABEL, validateTitle } from "@/lib/tasks";
import type { AppData, Priority } from "@/lib/types";

const FORM_ID = "new-task-form";

function NewTaskForm({ data, onDone }: { data: AppData; onDone: () => void }) {
  const projects = data.projects.filter((p) => p.status === "active");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const members = data.users.filter((u) => projects.find((p) => p.id === projectId)?.memberIds.includes(u.id));

  function submit(e: FormEvent) {
    e.preventDefault();
    const err = validateTitle(title);
    if (err) { setError(err); return; }
    if (!projectId) { setError("Create an active project first"); return; }
    const id = `t-${crypto.randomUUID()}`;
    updateData((d) => createTask(d, { projectId, title, assigneeId: assigneeId || null, priority, dueDate: dueDate || null }, now(), id));
    onDone();
  }

  return (
    <form id={FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="new-task-title" className="text-[13px] font-medium text-text">Title</label>
        <Input
          id="new-task-title"
          data-testid="task-title-input"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setError(null); }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "new-task-title-error" : undefined}
          required
          autoFocus
        />
        {error ? <p id="new-task-title-error" data-testid="task-title-error" role="alert" className="text-xs text-danger">{error}</p> : null}
      </div>
      <Field label="Project">
        {(p) => (
          <Select {...p} data-testid="task-project-select" value={projectId} onChange={(e) => { setProjectId(e.target.value); setAssigneeId(""); }}>
            {projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Assignee">
        {(p) => (
          <Select {...p} data-testid="task-assignee-select" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Priority">
        {(p) => (
          <Select {...p} data-testid="task-priority-select" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {PRIORITIES.map((pr) => <option key={pr} value={pr}>{PRIORITY_LABEL[pr]}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Due date">
        {(p) => <Input {...p} type="date" data-testid="task-due-input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
      </Field>
    </form>
  );
}

export function NewTaskModal({ open, onClose, data }: { open: boolean; onClose: () => void; data: AppData }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New task"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form={FORM_ID} data-testid="task-submit">Create task</Button></>}
    >
      {open ? <NewTaskForm data={data} onDone={onClose} /> : null}
    </Modal>
  );
}

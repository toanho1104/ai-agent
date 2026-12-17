"use client";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/filters";
import { validateTask } from "@/lib/validation";

export interface TaskFormOptions {
  /** Edit this task when set; otherwise create. */
  taskId?: string;
  projectId?: string;
  status?: TaskStatus;
  dueDate?: string;
}

export function TaskFormModal({ options, onClose }: { options: TaskFormOptions | null; onClose: () => void }) {
  const editing = options?.taskId;
  return (
    <Modal
      open={options !== null}
      onClose={onClose}
      title={editing ? "Edit task" : "New task"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="task-form">{editing ? "Save changes" : "Create task"}</Button>
        </>
      }
    >
      {options ? <TaskForm options={options} onDone={onClose} /> : null}
    </Modal>
  );
}

const RECURRENCES: Array<{ id: Recurrence; label: string }> = [
  { id: "none", label: "Does not repeat" }, { id: "daily", label: "Daily" }, { id: "weekly", label: "Weekly" }, { id: "monthly", label: "Monthly" },
];

function TaskForm({ options, onDone }: { options: TaskFormOptions; onDone: () => void }) {
  const { data, actions, me } = useApp();
  const task = options.taskId ? data.tasks.find((t) => t.id === options.taskId) : undefined;
  const activeProjects = data.projects.filter((p) => p.status === "active" || p.id === task?.projectId);
  const defaultProject = task?.projectId ?? options.projectId ?? activeProjects.find((p) => p.memberIds.includes(me.id))?.id ?? activeProjects[0]?.id ?? "";

  const [title, setTitle] = useState(task?.title ?? "");
  const [projectId, setProjectId] = useState(defaultProject);
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? options.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(task?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(task?.dueDate ?? options.dueDate ?? "");
  const [estimate, setEstimate] = useState(task?.estimateHours != null ? String(task.estimateHours) : "");
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? "none");
  const [errors, setErrors] = useState<ReturnType<typeof validateTask>>({});

  const project = data.projects.find((p) => p.id === projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const assigneeValid = !assigneeId || members.some((u) => u.id === assigneeId);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const est = estimate.trim() === "" ? null : Number(estimate);
    const errs = validateTask({ title, projectId, estimateHours: est });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const values = {
      title: title.trim(), description, status, priority,
      assigneeId: assigneeValid && assigneeId ? assigneeId : null,
      labelIds, dueDate: dueDate || null, estimateHours: est, recurrence,
    };
    if (task) actions.updateTask(task.id, values);
    else {
      actions.createTask({ ...values, projectId });
    }
    onDone();
  };

  return (
    <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" error={errors.title} className="sm:col-span-2">{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} data-autofocus maxLength={200} placeholder="What needs to be done?" />}</Field>
      <Field label="Project" error={errors.projectId}>
        {(p) => (
          <Select {...p} value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={!!task}>
            <option value="">Select a project…</option>
            {activeProjects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>)}
          </Select>
        )}
      </Field>
      <Field label="Assignee">
        {(p) => (
          <Select {...p} value={assigneeValid ? assigneeId : ""} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Status">{(p) => <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
      <Field label="Priority">{(p) => <Select {...p} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
      <Field label="Due date">{(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>
      <Field label="Estimate (hours)" error={errors.estimateHours} hint="0.5 to 100, in steps of 0.5">
        {(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} value={estimate} onChange={(e) => setEstimate(e.target.value)} />}
      </Field>
      <Field label="Repeat" className="sm:col-span-2">{(p) => <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>{RECURRENCES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select>}</Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-[13px] font-medium">Labels</legend>
        {data.labels.length === 0 ? <p className="text-[13px] text-muted">No labels yet. Create some in Settings.</p> : (
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {data.labels.map((l) => (
              <Checkbox key={l.id} label={l.name} checked={labelIds.includes(l.id)} onChange={(e) => setLabelIds((xs) => (e.target.checked ? [...xs, l.id] : xs.filter((x) => x !== l.id)))} />
            ))}
          </div>
        )}
      </fieldset>
      <Field label="Description" hint="Supports **bold**, *italic*, `code` and links" className="sm:col-span-2">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
    </form>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { createTask, updateTask } from "@/lib/actions";
import { newId } from "@/lib/ids";
import { PRIORITIES, PRIORITY_LABEL, RECURRENCE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/selectors";
import { act, useDB } from "@/lib/store";
import type { Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { validateTaskInput, type Errors } from "@/lib/validation";
import type { NewTaskOptions } from "./UiProvider";

function Form({ task, opts, onDone }: { task?: Task; opts?: NewTaskOptions; onDone: () => void }) {
  const d = useDB();
  const toast = useToast();
  const router = useRouter();
  const activeProjects = d.projects.filter((p) => p.status === "active");
  const [title, setTitle] = useState(task?.title ?? "");
  const [projectId, setProjectId] = useState(task?.projectId ?? (opts?.projectId && activeProjects.some((p) => p.id === opts.projectId) ? opts.projectId : activeProjects[0]?.id ?? ""));
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? opts?.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(task?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(task?.dueDate ?? opts?.dueDate ?? "");
  const [estimate, setEstimate] = useState(task?.estimateHours?.toString() ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? "none");
  const [errors, setErrors] = useState<Errors>({});

  const project = d.projects.find((p) => p.id === projectId);
  const members = d.users.filter((u) => project?.memberIds.includes(u.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const estimateHours = estimate.trim() === "" ? null : Number(estimate);
    const errs = validateTaskInput({ title, projectId, estimateHours });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const assignee = assigneeId && members.some((m) => m.id === assigneeId) ? assigneeId : null;
    const fields = { title: title.trim(), description, status, priority, assigneeId: assignee, labelIds, dueDate: dueDate || null, estimateHours, recurrence };
    if (task) {
      act((x, actor) => updateTask(x, task.id, fields, actor));
      toast({ message: "Task updated", tone: "success" });
    } else {
      const id = newId("t");
      act((x, actor) => createTask(x, { projectId, ...fields }, actor, id));
      toast({ message: "Task created", tone: "success", action: { label: "Open", onClick: () => router.push(`/tasks/${id}`) } });
    }
    onDone();
  };

  return (
    <form id="task-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Title" error={errors.title}>{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} data-autofocus />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project" error={errors.projectId}>
          {(p) => (
            <Select {...p} value={projectId} disabled={!!task} onChange={(e) => { setProjectId(e.target.value); setAssigneeId(""); }}>
              <option value="">Select a project…</option>
              {(task ? d.projects : activeProjects).map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>)}
            </Select>
          )}
        </Field>
        <Field label="Assignee">
          {(p) => (
            <Select {...p} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Status">{(p) => <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Priority">{(p) => <Select {...p} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Due date">{(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>
        <Field label="Estimate (hours)" hint="0.5 to 100, in steps of 0.5" error={errors.estimateHours}>
          {(p) => <Input {...p} type="number" step={0.5} min={0.5} max={100} value={estimate} onChange={(e) => setEstimate(e.target.value)} />}
        </Field>
        <Field label="Repeats">{(p) => <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>{(Object.keys(RECURRENCE_LABEL) as Recurrence[]).map((r) => <option key={r} value={r}>{RECURRENCE_LABEL[r]}</option>)}</Select>}</Field>
      </div>
      <Field label="Description" hint="Supports **bold**, *italic*, `code` and links">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Labels</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {d.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet.</span> : null}
          {d.labels.map((l) => (
            <Checkbox key={l.id} label={l.name} checked={labelIds.includes(l.id)} onChange={(e) => setLabelIds(e.target.checked ? [...labelIds, l.id] : labelIds.filter((x) => x !== l.id))} />
          ))}
        </div>
      </fieldset>
    </form>
  );
}

export function TaskFormModal({ open, onClose, task, opts }: { open: boolean; onClose: () => void; task?: Task; opts?: NewTaskOptions }) {
  const d = useDB();
  const noProjects = !task && !d.projects.some((p) => p.status === "active");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Edit task" : "New task"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="task-form" disabled={noProjects}>{task ? "Save" : "Create task"}</Button></>}
    >
      {open ? (noProjects ? <p className="text-sm text-muted">Create an active project before adding tasks.</p> : <Form task={task} opts={opts} onDone={onClose} />) : null}
    </Modal>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { createTask, updateTask } from "@/lib/actions";
import { validateTaskForm } from "@/lib/validate";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";
import { PRIORITIES, RECURRENCES, STATUSES, taskCodeOf } from "./common";
import { mutate, useApp, type TaskFormRequest } from "./AppProvider";

export function TaskFormModal({ request, onClose }: { request: TaskFormRequest; onClose: () => void }) {
  const { data, toast } = useApp();
  const router = useRouter();
  const editing = request.taskId ? data.tasks.find((t) => t.id === request.taskId) : undefined;
  const activeProjects = data.projects.filter((p) => p.status === "active");
  const defaultProject = request.projectId ?? editing?.projectId ?? activeProjects[0]?.id ?? "";

  const [title, setTitle] = useState(editing?.title ?? "");
  const [projectId, setProjectId] = useState(defaultProject);
  const [description, setDescription] = useState(editing?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? request.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(editing?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(editing?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? request.dueDate ?? "");
  const [estimate, setEstimate] = useState(editing?.estimateHours != null ? String(editing.estimateHours) : "");
  const [recurrence, setRecurrence] = useState<Recurrence>(editing?.recurrence ?? "none");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const project = data.projects.find((p) => p.id === projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const archived = project?.status === "archived";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (archived) return;
    const errs = validateTaskForm({ title, projectId, estimate, assigneeId }, project);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const fields = {
      title: title.trim(),
      description,
      status,
      priority,
      assigneeId: assigneeId || null,
      labelIds,
      dueDate: dueDate || null,
      estimateHours: estimate.trim() === "" ? null : Number(estimate),
      recurrence,
    };
    if (editing) {
      mutate((d, c) => updateTask(d, editing.id, fields, c));
      toast({ message: "Task updated", tone: "success" });
      onClose();
    } else {
      const { task } = mutate((d, c) => createTask(d, { projectId, ...fields }, c));
      toast({ message: `Created ${taskCodeOf({ projects: data.projects }, task)}`, tone: "success", action: { label: "Open", onClick: () => router.push(`/tasks/${task.id}`) } });
      onClose();
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? `Edit ${taskCodeOf(data, editing)}` : "New task"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="task-form" disabled={archived}>{editing ? "Save changes" : "Create task"}</Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" error={errors.title} className="sm:col-span-2">
          {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus maxLength={200} placeholder="What needs to be done?" />}
        </Field>
        <Field label="Project" error={errors.projectId} hint={editing ? "A task cannot change project." : archived ? "This project is archived (read-only)." : undefined}>
          {(p) => (
            <Select
              {...p}
              value={projectId}
              disabled={!!editing}
              onChange={(e) => {
                setProjectId(e.target.value);
                setAssigneeId("");
              }}
            >
              {!projectId ? <option value="">Select a project…</option> : null}
              {(editing ? data.projects : activeProjects).map((pr) => (
                <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Assignee" error={errors.assigneeId}>
          {(p) => (
            <Select {...p} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Status">
          {(p) => <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>}
        </Field>
        <Field label="Priority">
          {(p) => <Select {...p} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>}
        </Field>
        <Field label="Due date">
          {(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
        </Field>
        <Field label="Estimate (hours)" error={errors.estimate} hint="0.5 to 100, in steps of 0.5">
          {(p) => <Input {...p} type="number" step={0.5} min={0.5} max={100} value={estimate} onChange={(e) => setEstimate(e.target.value)} />}
        </Field>
        <Field label="Recurrence" className="sm:col-span-2">
          {(p) => <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>{RECURRENCES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select>}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-[13px] font-medium">Labels</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet.</span> : null}
            {data.labels.map((l) => (
              <Checkbox key={l.id} label={l.name} checked={labelIds.includes(l.id)} onChange={(e) => setLabelIds(e.target.checked ? [...labelIds, l.id] : labelIds.filter((x) => x !== l.id))} />
            ))}
          </div>
        </fieldset>
        <Field label="Description" hint="Supports **bold**, *italic*, `code`, links and @mentions" className="sm:col-span-2">
          {(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>
      </form>
    </Modal>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { isValidISODate } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL, taskCode } from "@/lib/filters";
import * as M from "@/lib/mutations";
import { validateTaskForm, type TaskFormValues } from "@/lib/taskForm";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";
import { useDB, type TaskModalRequest } from "@/components/app/context";

function Form({ request, onClose }: { request: TaskModalRequest; onClose: () => void }) {
  const { data, run, today } = useDB();
  const toast = useToast();
  const router = useRouter();
  const editing = request.taskId ? data.tasks.find((t) => t.id === request.taskId) : undefined;
  const activeProjects = data.projects.filter((p) => p.status === "active");
  const [v, setV] = useState<TaskFormValues>(() =>
    editing
      ? { title: editing.title, projectId: editing.projectId, description: editing.description, status: editing.status, priority: editing.priority, assigneeId: editing.assigneeId ?? "", labelIds: editing.labelIds, dueDate: editing.dueDate ?? "", estimate: editing.estimateHours === null ? "" : String(editing.estimateHours), recurrence: editing.recurrence }
      : { title: "", projectId: request.projectId ?? activeProjects[0]?.id ?? "", description: "", status: request.status ?? "todo", priority: "medium", assigneeId: "", labelIds: [], dueDate: request.dueDate ?? "", estimate: "", recurrence: "none" },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof TaskFormValues, string>>>({});
  const set = <K extends keyof TaskFormValues>(k: K, val: TaskFormValues[K]) => setV((x) => ({ ...x, [k]: val }));
  const project = data.projects.find((p) => p.id === v.projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  const projectOptions = editing ? data.projects.filter((p) => p.id === editing.projectId || p.status === "active") : activeProjects;
  const readOnly = project?.status === "archived";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateTaskForm(v, data);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const fields = {
      title: v.title.trim(), description: v.description, status: v.status, priority: v.priority,
      assigneeId: v.assigneeId || null, labelIds: v.labelIds, dueDate: v.dueDate || null,
      estimateHours: v.estimate === "" ? null : Number(v.estimate), recurrence: v.recurrence,
    };
    if (editing) {
      run((d, c) => M.updateTask(d, editing.id, { ...fields, projectId: v.projectId }, c));
      toast({ message: "Task updated", tone: "success" });
    } else {
      let created = "";
      run((d, c) => { const r = M.createTask(d, { ...fields, projectId: v.projectId }, c); created = `${taskCode(r.task, r.data.projects)}`; return r.data; });
      toast({ message: `Created ${created}`, tone: "success" });
    }
    onClose();
    void router;
  };

  return (
    <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      {readOnly ? <p className="text-[13px] text-warning sm:col-span-2" role="status">This project is archived and read-only.</p> : null}
      <Field label="Title" error={errors.title} className="sm:col-span-2">{(p) => <Input {...p} value={v.title} maxLength={200} onChange={(e) => set("title", e.target.value)} placeholder="What needs to be done?" />}</Field>
      <Field label="Project" error={errors.projectId}>
        {(p) => (
          <Select {...p} value={v.projectId} disabled={!!editing} onChange={(e) => { const pid = e.target.value; const pr = data.projects.find((x) => x.id === pid); setV((x) => ({ ...x, projectId: pid, assigneeId: pr?.memberIds.includes(x.assigneeId) ? x.assigneeId : "" })); }}>
            <option value="">Select a project</option>
            {projectOptions.map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>)}
          </Select>
        )}
      </Field>
      <Field label="Assignee">
        {(p) => (
          <Select {...p} value={v.assigneeId} onChange={(e) => set("assigneeId", e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Status">{(p) => <Select {...p} value={v.status} onChange={(e) => set("status", e.target.value as TaskStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
      <Field label="Priority">{(p) => <Select {...p} value={v.priority} onChange={(e) => set("priority", e.target.value as Priority)}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
      <Field label="Due date" error={errors.dueDate}>{(p) => <Input {...p} type="date" value={v.dueDate} onChange={(e) => set("dueDate", isValidISODate(e.target.value) || e.target.value === "" ? e.target.value : v.dueDate)} min={undefined} data-today={today} />}</Field>
      <Field label="Estimate (hours)" error={errors.estimate} hint="0.5 to 100, in steps of 0.5">{(p) => <Input {...p} type="number" inputMode="decimal" min={0.5} max={100} step={0.5} value={v.estimate} onChange={(e) => set("estimate", e.target.value)} />}</Field>
      <Field label="Recurrence">
        {(p) => (
          <Select {...p} value={v.recurrence} onChange={(e) => set("recurrence", e.target.value as Recurrence)}>
            <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
          </Select>
        )}
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-[13px] font-medium">Labels</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet</span> : null}
          {data.labels.map((l) => (
            <Checkbox key={l.id} label={l.name} checked={v.labelIds.includes(l.id)} onChange={(e) => set("labelIds", e.target.checked ? [...v.labelIds, l.id] : v.labelIds.filter((x) => x !== l.id))} />
          ))}
        </div>
      </fieldset>
      <Field label="Description" className="sm:col-span-2">{(p) => <Textarea {...p} value={v.description} onChange={(e) => set("description", e.target.value)} />}</Field>
    </form>
  );
}

export function TaskModal({ request, onClose }: { request: TaskModalRequest | null; onClose: () => void }) {
  const editing = !!request?.taskId;
  return (
    <Modal
      open={!!request}
      onClose={onClose}
      title={editing ? "Edit task" : "New task"}
      className="max-w-2xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="task-form">{editing ? "Save changes" : "Create task"}</Button></>}
    >
      {request ? <Form key={JSON.stringify(request)} request={request} onClose={onClose} /> : null}
    </Modal>
  );
}

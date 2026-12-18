"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { PRIORITY_LABEL, STATUS_LABEL, STATUS_ORDER, createTask, updateTask } from "@/lib/ops";
import { validateTaskInput } from "@/lib/validate";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";
import { useApp, useUi, type TaskFormRequest } from "./AppContext";

export function TaskFormModal() {
  const { taskForm, closeTaskForm } = useUi();
  if (!taskForm) return null;
  return <TaskForm key={taskForm.taskId ?? "new"} request={taskForm} onClose={closeTaskForm} />;
}

function TaskForm({ request, onClose }: { request: TaskFormRequest; onClose: () => void }) {
  const app = useApp();
  const { data, me } = app;
  const toast = useToast();
  const router = useRouter();
  const editing = request.taskId ? data.tasks.find((t) => t.id === request.taskId) : undefined;
  const activeProjects = data.projects.filter((p) => p.status === "active");
  const defaultProject = editing?.projectId ?? (request.projectId && activeProjects.some((p) => p.id === request.projectId) ? request.projectId : "");

  const [title, setTitle] = useState(editing?.title ?? "");
  const [projectId, setProjectId] = useState(defaultProject);
  const [description, setDescription] = useState(editing?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? request.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(editing?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<string[]>(editing?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? request.dueDate ?? "");
  const [estimate, setEstimate] = useState(editing?.estimateHours?.toString() ?? "");
  const [recurrence, setRecurrence] = useState<Recurrence>(editing?.recurrence ?? "none");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const project = data.projects.find((p) => p.id === projectId);
  const members = project ? data.users.filter((u) => project.memberIds.includes(u.id)) : [];

  function submit(e: FormEvent) {
    e.preventDefault();
    const est = estimate.trim() === "" ? null : Number(estimate);
    const errs = validateTaskInput({ title, projectId, estimateHours: est !== null && Number.isNaN(est) ? "invalid" : est, dueDate: dueDate || null });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const assignee = assigneeId && members.some((m) => m.id === assigneeId) ? assigneeId : null;
    const fields = { title: title.trim(), description, status, priority, assigneeId: assignee, labelIds, dueDate: dueDate || null, estimateHours: est, recurrence };
    if (editing) {
      app.act((d, actor) => updateTask(d, editing.id, fields, actor));
      toast({ message: "Task updated", tone: "success" });
    } else {
      const res = createTask(data, { projectId, ...fields }, me.id);
      if (!res.task) { toast({ message: "Could not create the task (project is archived)", tone: "danger" }); return; }
      app.update(() => res.data);
      toast({ message: `Task ${app.code(res.task)} created`, tone: "success", action: { label: "Open", onClick: () => router.push(`/tasks/${res.task!.id}`) } });
    }
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Edit task" : "New task"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="task-form">{editing ? "Save changes" : "Create task"}</Button></>}
    >
      <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" error={errors.title} className="sm:col-span-2">{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus maxLength={200} />}</Field>
        <Field label="Project" error={errors.projectId}>
          {(p) => (
            <Select {...p} value={projectId} disabled={!!editing} onChange={(e) => { setProjectId(e.target.value); setAssigneeId(""); }}>
              <option value="">Select a project…</option>
              {(editing ? data.projects : activeProjects).map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>)}
            </Select>
          )}
        </Field>
        <Field label="Assignee" hint={project ? undefined : "Choose a project first"}>
          {(p) => (
            <Select {...p} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} disabled={!project}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Status">{(p) => <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>{STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Priority">{(p) => <Select {...p} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{(Object.keys(PRIORITY_LABEL) as Priority[]).map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Due date" error={errors.dueDate}>{(p) => <Input {...p} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}</Field>
        <Field label="Estimate (hours)" error={errors.estimateHours} hint="0.5 – 100, step 0.5">{(p) => <Input {...p} type="number" step="0.5" min="0.5" max="100" value={estimate} onChange={(e) => setEstimate(e.target.value)} />}</Field>
        <Field label="Recurrence" className="sm:col-span-2">
          {(p) => (
            <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>
              <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
            </Select>
          )}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1 text-[13px] font-medium">Labels</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet</span> : null}
            {data.labels.map((l) => (
              <Checkbox key={l.id} label={l.name} checked={labelIds.includes(l.id)} onChange={(e) => setLabelIds(e.target.checked ? [...labelIds, l.id] : labelIds.filter((x) => x !== l.id))} />
            ))}
          </div>
        </fieldset>
        <Field label="Description" hint="Supports **bold**, *italic*, `code` and links" className="sm:col-span-2">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      </form>
    </Modal>
  );
}

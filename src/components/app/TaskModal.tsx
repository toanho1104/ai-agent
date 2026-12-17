"use client";
import { useState } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import * as A from "@/lib/actions";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "@/lib/labels";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";
import { useApp, type TaskFormRequest } from "./context";

function Form({ req, onClose }: { req: TaskFormRequest; onClose: () => void }) {
  const { data, run, me, toast } = useApp();
  const t = req.task;
  const active = data.projects.filter((p) => p.status === "active" || p.id === t?.projectId);
  const [v, setV] = useState({
    title: t?.title ?? "", projectId: t?.projectId ?? req.projectId ?? active[0]?.id ?? "", description: t?.description ?? "",
    status: (t?.status ?? req.status ?? "todo") as TaskStatus, priority: (t?.priority ?? "medium") as Priority,
    assigneeId: t?.assigneeId ?? "", labelIds: t?.labelIds ?? [], dueDate: t?.dueDate ?? req.dueDate ?? "",
    estimate: t?.estimateHours != null ? String(t.estimateHours) : "", recurrence: (t?.recurrence ?? "none") as Recurrence,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV((s) => ({ ...s, [k]: x }));
  const project = data.projects.find((p) => p.id === v.projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      projectId: v.projectId, title: v.title, description: v.description, status: v.status, priority: v.priority,
      assigneeId: v.assigneeId || null, labelIds: v.labelIds, dueDate: v.dueDate || null,
      estimateHours: v.estimate === "" ? null : Number(v.estimate), recurrence: v.recurrence,
    };
    const errs = A.validateTask(data, input);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (t) {
      run((d, c) => A.updateTask(d, t.id, { ...input, title: input.title.trim() }, c));
      toast({ message: "Task saved", tone: "success" });
    } else {
      run((d, c) => A.createTask(d, input, c).data);
      toast({ message: "Task created", tone: "success" });
    }
    onClose();
  };

  return (
    <form id="task-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Field label="Title" error={errors.title}>{(p) => <Input {...p} value={v.title} maxLength={200} onChange={(e) => set("title", e.target.value)} autoFocus />}</Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Project" error={errors.projectId}>
          {(p) => (
            <Select {...p} value={v.projectId} onChange={(e) => { set("projectId", e.target.value); set("assigneeId", ""); }} disabled={!!t}>
              <option value="">Select project…</option>
              {active.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Assignee" error={errors.assigneeId}>
          {(p) => (
            <Select {...p} value={v.assigneeId} onChange={(e) => set("assigneeId", e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Status">{(p) => <Select {...p} value={v.status} onChange={(e) => set("status", e.target.value as TaskStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Priority">{(p) => <Select {...p} value={v.priority} onChange={(e) => set("priority", e.target.value as Priority)}>{PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}</Select>}</Field>
        <Field label="Due date">{(p) => <Input {...p} type="date" value={v.dueDate} onChange={(e) => set("dueDate", e.target.value)} />}</Field>
        <Field label="Estimate (hours)" error={errors.estimateHours}>{(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} value={v.estimate} onChange={(e) => set("estimate", e.target.value)} />}</Field>
        <Field label="Recurrence">
          {(p) => (
            <Select {...p} value={v.recurrence} onChange={(e) => set("recurrence", e.target.value as Recurrence)}>
              {(["none", "daily", "weekly", "monthly"] as const).map((r) => <option key={r} value={r}>{r === "none" ? "Does not repeat" : r[0]!.toUpperCase() + r.slice(1)}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Description" hint="Markdown subset supported.">{(p) => <Textarea {...p} value={v.description} onChange={(e) => set("description", e.target.value)} />}</Field>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[13px] font-medium">Labels</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.labels.map((l) => <Checkbox key={l.id} label={l.name} checked={v.labelIds.includes(l.id)} onChange={(e) => set("labelIds", e.target.checked ? [...v.labelIds, l.id] : v.labelIds.filter((x) => x !== l.id))} />)}
          {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet.</span> : null}
        </div>
      </fieldset>
      {!t && v.assigneeId && v.assigneeId !== me.id ? <p className="text-xs text-muted">The assignee will be notified.</p> : null}
    </form>
  );
}

export function TaskModal({ req, onClose }: { req: TaskFormRequest | null; onClose: () => void }) {
  return (
    <Modal
      open={!!req}
      onClose={onClose}
      title={req?.task ? "Edit task" : "New task"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="task-form">{req?.task ? "Save" : "Create task"}</Button></>}
    >
      {req ? <Form key={req.task?.id ?? "new"} req={req} onClose={onClose} /> : null}
    </Modal>
  );
}

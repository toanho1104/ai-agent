"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/components/tasks/badges";
import { useAppData, useUpdate } from "@/lib/store";
import { createTask, updateTask, validateTaskInput, type TaskInput } from "@/lib/mutations";
import { taskCode } from "@/lib/selectors";
import type { Priority, Recurrence, TaskStatus } from "@/lib/types";

export interface TaskModalOpts { taskId?: string; projectId?: string; dueDate?: string; status?: TaskStatus }

export const RECURRENCE_LABELS: Record<Recurrence, string> = { none: "Does not repeat", daily: "Daily", weekly: "Weekly", monthly: "Monthly" };

function Form({ opts, onClose }: { opts: TaskModalOpts; onClose: () => void }) {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const router = useRouter();
  const existing = data.tasks.find((t) => t.id === opts.taskId);
  const active = data.projects.filter((p) => p.status === "active");
  const [v, setV] = useState(() => ({
    title: existing?.title ?? "",
    projectId: existing?.projectId ?? (active.some((p) => p.id === opts.projectId) ? opts.projectId! : ""),
    description: existing?.description ?? "",
    status: existing?.status ?? opts.status ?? "todo",
    priority: existing?.priority ?? "medium",
    assigneeId: existing?.assigneeId ?? "",
    labelIds: existing?.labelIds ?? [],
    dueDate: existing?.dueDate ?? opts.dueDate ?? "",
    estimate: existing?.estimateHours?.toString() ?? "",
    recurrence: existing?.recurrence ?? "none",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV((s) => ({ ...s, [k]: x }));
  const project = data.projects.find((p) => p.id === v.projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));

  const changeProject = (projectId: string) =>
    setV((s) => {
      const p = data.projects.find((x) => x.id === projectId);
      return { ...s, projectId, assigneeId: p?.memberIds.includes(s.assigneeId) ? s.assigneeId : "" };
    });

  function submit(e: FormEvent) {
    e.preventDefault();
    const input: TaskInput = {
      projectId: v.projectId, title: v.title, description: v.description, status: v.status, priority: v.priority,
      assigneeId: v.assigneeId || null, labelIds: v.labelIds, dueDate: v.dueDate || null,
      estimateHours: v.estimate.trim() === "" ? null : Number(v.estimate), recurrence: v.recurrence,
    };
    const { errors: errs } = validateTaskInput(data, input);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (existing) {
      const patch: Partial<TaskInput> = { ...input };
      delete patch.projectId; // project is fixed once a task has a code
      update((d) => updateTask(d, existing.id, patch));
      toast({ message: `Saved ${taskCode(data, existing)}`, tone: "success" });
    } else {
      const res = createTask(data, input);
      update(() => res.data);
      toast({ message: `Created ${taskCode(res.data, res.task)}`, tone: "success", action: { label: "Open", onClick: () => router.push(`/tasks/${res.task.id}`) } });
    }
    onClose();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Title" error={errors.title}>{(p) => <Input {...p} value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={200} autoFocus />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project" error={errors.projectId}>
          {(p) => (
            <Select {...p} value={v.projectId} disabled={!!existing} onChange={(e) => changeProject(e.target.value)}>
              <option value="">Select a project</option>
              {(existing ? data.projects : active).map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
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
        <Field label="Status">
          {(p) => <Select {...p} value={v.status} onChange={(e) => set("status", e.target.value as TaskStatus)}>{Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}
        </Field>
        <Field label="Priority">
          {(p) => <Select {...p} value={v.priority} onChange={(e) => set("priority", e.target.value as Priority)}>{Object.entries(PRIORITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}
        </Field>
        <Field label="Due date" error={errors.dueDate}>{(p) => <Input {...p} type="date" value={v.dueDate} onChange={(e) => set("dueDate", e.target.value)} />}</Field>
        <Field label="Estimate (hours)" error={errors.estimateHours}>
          {(p) => <Input {...p} type="number" min={0.5} max={100} step={0.5} value={v.estimate} onChange={(e) => set("estimate", e.target.value)} />}
        </Field>
        <Field label="Recurrence">
          {(p) => <Select {...p} value={v.recurrence} onChange={(e) => set("recurrence", e.target.value as Recurrence)}>{Object.entries(RECURRENCE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>}
        </Field>
      </div>
      <fieldset className="flex flex-col gap-1">
        <legend className="text-[13px] font-medium">Labels</legend>
        <div className="flex flex-wrap gap-2">
          {data.labels.map((l) => {
            const on = v.labelIds.includes(l.id);
            return (
              <button
                key={l.id} type="button" aria-pressed={on}
                onClick={() => set("labelIds", on ? v.labelIds.filter((x) => x !== l.id) : [...v.labelIds, l.id])}
                className={`rounded-full border px-2 py-0.5 text-xs font-medium ${on ? "text-primary-fg" : ""}`}
                style={{ color: on ? undefined : l.color, borderColor: l.color, background: on ? l.color : "transparent" }}
              >
                {l.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <Field label="Description" hint="Supports **bold**, *italic*, `code` and links.">
        {(p) => <Textarea {...p} value={v.description} onChange={(e) => set("description", e.target.value)} />}
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">{existing ? "Save" : "Create task"}</Button>
      </div>
    </form>
  );
}

export function TaskFormModal({ open, onClose, opts }: { open: boolean; onClose: () => void; opts: TaskModalOpts }) {
  const data = useAppData();
  return (
    <Modal open={open} onClose={onClose} title={opts.taskId ? "Edit task" : "New task"}>
      {/* mounted only while open, so form state resets on every open */}
      {open && data ? <Form opts={opts} onClose={onClose} /> : null}
    </Modal>
  );
}

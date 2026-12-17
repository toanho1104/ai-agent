"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { TaskFormState } from "@/components/ui-state";
import { Button, ColorDot, EmptyState, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { TaskInput } from "@/lib/mutations";
import type { ID, Priority, Recurrence, TaskStatus } from "@/lib/types";
import { validateTaskInput, type Errors } from "@/lib/validate";
import { useActions } from "@/store/actions";
import { useLoaded } from "@/store/hooks";
import { PRIORITIES, PRIORITY_LABEL, STATUSES, STATUS_LABEL } from "./shared";

const FORM_ID = "task-form";
const RECURRENCES: Array<{ value: Recurrence; label: string }> = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];
/** Order used to focus the first invalid field. */
const FOCUS_ORDER = ["title", "projectId", "assigneeId", "dueDate", "estimateHours"] as const;

/** Create/edit task modal, mounted once in AppProviders and opened through useUI().openTaskForm. */
export function TaskFormModal({ state, onClose }: { state: TaskFormState | null; onClose: () => void }) {
  const editing = !!state?.taskId;
  return (
    <Modal
      open={state !== null}
      onClose={onClose}
      title={editing ? "Edit task" : "New task"}
      footer={
        state ? (
          <>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" form={FORM_ID}>{editing ? "Save changes" : "Create task"}</Button>
          </>
        ) : null
      }
    >
      {state ? <TaskForm state={state} onClose={onClose} /> : null}
    </Modal>
  );
}

function TaskForm({ state, onClose }: { state: TaskFormState; onClose: () => void }) {
  const data = useLoaded();
  const actions = useActions();
  const toast = useToast();
  const existing = state.taskId ? data.tasks.find((t) => t.id === state.taskId) : undefined;
  const activeProjects = data.projects.filter((p) => p.status === "active");
  const defaultProject = activeProjects.find((p) => p.id === state.projectId) ?? activeProjects[0];

  const [title, setTitle] = useState(existing?.title ?? "");
  const [projectId, setProjectId] = useState<ID>(existing?.projectId ?? defaultProject?.id ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(existing?.status ?? state.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState<ID>(existing?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<ID[]>(existing?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(existing ? (existing.dueDate ?? "") : (state.dueDate ?? ""));
  const [estimate, setEstimate] = useState(existing?.estimateHours != null ? String(existing.estimateHours) : "");
  const [recurrence, setRecurrence] = useState<Recurrence>(existing?.recurrence ?? "none");
  const [errors, setErrors] = useState<Errors>({});
  const refs = useRef<Record<string, HTMLInputElement | HTMLSelectElement | null>>({});

  useEffect(() => {
    // The dialog is opened by Modal's effect after this mounts, so focus on the next tick.
    const t = setTimeout(() => refs.current.title?.focus(), 0);
    return () => clearTimeout(t);
  }, []);

  if (state.taskId && !existing) {
    return <EmptyState title="Task not found" description="This task may have been deleted." action={<Button variant="secondary" onClick={onClose}>Close</Button>} />;
  }
  if (!existing && activeProjects.length === 0) {
    return (
      <EmptyState
        title="No active project"
        description={data.projects.length ? "All projects are archived. Unarchive a project or create a new one before adding tasks." : "Create a project before adding tasks."}
        action={<Link href="/projects" onClick={onClose} className="text-sm font-medium text-primary hover:underline">Go to projects</Link>}
      />
    );
  }

  const project = data.projects.find((p) => p.id === projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));
  // Editing keeps the task's own project selectable even if it is archived; projects are locked while editing.
  const projectOptions = existing ? data.projects.filter((p) => p.id === existing.projectId) : activeProjects;

  const onProjectChange = (id: ID) => {
    setProjectId(id);
    const next = data.projects.find((p) => p.id === id);
    if (assigneeId && !next?.memberIds.includes(assigneeId)) setAssigneeId("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const est = estimate.trim() === "" ? null : Number(estimate);
    const input: TaskInput = {
      projectId,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      assigneeId: assigneeId || null,
      labelIds,
      dueDate: dueDate || null,
      estimateHours: est,
      recurrence,
    };
    const found = validateTaskInput(data, input);
    setErrors(found);
    const firstBad = FOCUS_ORDER.find((k) => found[k]);
    if (firstBad) {
      refs.current[firstBad]?.focus();
      return;
    }
    try {
      if (existing) {
        const { projectId: _locked, ...patch } = input;
        void _locked;
        if (!actions.updateTask(existing.id, patch)) return; // failure already toasted; keep the form open
        toast({ message: `Task ${project?.key}-${existing.number} updated`, tone: "success" });
      } else {
        const task = actions.createTask(input);
        toast({ message: `Task ${project?.key}-${task.number} created`, tone: "success" });
      }
      onClose();
    } catch {
      // actions already showed a danger toast; keep the form open so nothing is lost
    }
  };

  const bind = (key: string) => (el: HTMLInputElement | HTMLSelectElement | null) => { refs.current[key] = el; };

  return (
    <form id={FORM_ID} noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Title" error={errors.title}>
        {(p) => <Input {...p} ref={bind("title")} maxLength={120} required value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <Field label="Project" error={errors.projectId}>
        {(p) => (
          <Select {...p} ref={bind("projectId")} value={projectId} disabled={!!existing} onChange={(e) => onProjectChange(e.target.value)}>
            {projectOptions.map((pr) => <option key={pr.id} value={pr.id}>{pr.name} ({pr.key})</option>)}
          </Select>
        )}
      </Field>
      <Field label="Description">
        {(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status">
          {(p) => (
            <Select {...p} value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Priority">
          {(p) => (
            <Select {...p} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((s) => <option key={s} value={s}>{PRIORITY_LABEL[s]}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <Field label="Assignee" error={errors.assigneeId}>
        {(p) => (
          <Select {...p} ref={bind("assigneeId")} value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
      </Field>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-[13px] font-medium text-text">Labels</legend>
        {data.labels.length === 0 ? <p className="text-[13px] text-muted">No labels yet. Create some in Settings.</p> : null}
        <div className="flex flex-wrap gap-2">
          {data.labels.map((l) => (
            <label key={l.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs has-[:checked]:bg-surface-2 has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
              <input
                type="checkbox"
                className="sr-only"
                checked={labelIds.includes(l.id)}
                onChange={(e) => setLabelIds(e.target.checked ? [...labelIds, l.id] : labelIds.filter((x) => x !== l.id))}
              />
              <ColorDot color={l.color} />
              {l.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Due date" error={errors.dueDate}>
          {(p) => <Input {...p} ref={bind("dueDate")} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
        </Field>
        <Field label="Estimate (hours)" error={errors.estimateHours}>
          {(p) => <Input {...p} ref={bind("estimateHours")} type="number" step={0.5} min={0.5} max={100} value={estimate} onChange={(e) => setEstimate(e.target.value)} />}
        </Field>
      </div>
      <Field label="Recurrence">
        {(p) => (
          <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>
            {RECURRENCES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </Select>
        )}
      </Field>
    </form>
  );
}

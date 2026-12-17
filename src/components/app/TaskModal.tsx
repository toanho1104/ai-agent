"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Button, Checkbox, Field, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import { createTask, updateTask } from "@/lib/actions";
import { PRIORITIES, PRIORITY_LABEL, RECURRENCES, RECURRENCE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/constants";
import type { ISODate, ID, Priority, Recurrence, Task, TaskStatus } from "@/lib/types";
import { validateTaskForm } from "@/lib/validation";
import { useData, useMutate } from "./AppProvider";

export interface NewTaskDefaults { projectId?: ID; status?: TaskStatus; dueDate?: ISODate }
type ModalState = { mode: "new"; defaults: NewTaskDefaults } | { mode: "edit"; taskId: ID } | null;
interface TaskModalApi { openNew: (defaults?: NewTaskDefaults) => void; openEdit: (taskId: ID) => void }
const TaskModalContext = createContext<TaskModalApi | null>(null);

export function useTaskModal(): TaskModalApi {
  const c = useContext(TaskModalContext);
  if (!c) throw new Error("useTaskModal must be used inside <TaskModalProvider>");
  return c;
}

export function TaskModalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ModalState>(null);
  const openNew = useCallback((defaults: NewTaskDefaults = {}) => setState({ mode: "new", defaults }), []);
  const openEdit = useCallback((taskId: ID) => setState({ mode: "edit", taskId }), []);
  const api = useMemo(() => ({ openNew, openEdit }), [openNew, openEdit]);
  const close = useCallback(() => setState(null), []);
  return (
    <TaskModalContext value={api}>
      {children}
      <Modal open={state !== null} onClose={close} title={state?.mode === "edit" ? "Edit task" : "New task"} className="max-w-2xl" footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button type="submit" form="task-form">{state?.mode === "edit" ? "Save changes" : "Create task"}</Button></>}>
        {state ? <TaskForm key={state.mode === "edit" ? state.taskId : "new"} state={state} onDone={close} /> : null}
      </Modal>
    </TaskModalContext>
  );
}

function TaskForm({ state, onDone }: { state: NonNullable<ModalState>; onDone: () => void }) {
  const data = useData();
  const mutate = useMutate();
  const toast = useToast();
  const editing: Task | undefined = state.mode === "edit" ? data.tasks.find((t) => t.id === state.taskId) : undefined;
  const defaults = state.mode === "new" ? state.defaults : {};
  const projects = data.projects.filter((p) => p.status === "active" || p.id === editing?.projectId);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [projectId, setProjectId] = useState(editing?.projectId ?? defaults.projectId ?? projects[0]?.id ?? "");
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? defaults.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState(editing?.assigneeId ?? "");
  const [labelIds, setLabelIds] = useState<ID[]>(editing?.labelIds ?? []);
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? defaults.dueDate ?? "");
  const [estimate, setEstimate] = useState(editing?.estimateHours != null ? String(editing.estimateHours) : "");
  const [recurrence, setRecurrence] = useState<Recurrence>(editing?.recurrence ?? "none");
  const [errors, setErrors] = useState<ReturnType<typeof validateTaskForm>>({});

  const project = data.projects.find((p) => p.id === projectId);
  const members = data.users.filter((u) => project?.memberIds.includes(u.id));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateTaskForm({ title, projectId, estimate });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const values = {
      title, description, status, priority, projectId, labelIds, recurrence,
      assigneeId: assigneeId && members.some((m) => m.id === assigneeId) ? assigneeId : null,
      dueDate: dueDate || null,
      estimateHours: estimate.trim() === "" ? null : Number(estimate),
    };
    if (editing) {
      mutate((d, c) => updateTask(d, editing.id, values, c));
      toast({ message: "Task updated", tone: "success" });
    } else {
      const r = mutate((d, c) => createTask(d, values, c));
      const key = data.projects.find((p) => p.id === projectId)?.key;
      toast({ message: `Created ${key}-${r.task.number}`, tone: "success" });
    }
    onDone();
  }

  return (
    <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Title" error={errors.title} className="sm:col-span-2">{(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} autoFocus />}</Field>
      <Field label="Project" error={errors.projectId}>
        {(p) => (
          <Select {...p} value={projectId} onChange={(e) => { setProjectId(e.target.value); setAssigneeId(""); }}>
            <option value="">Select a project…</option>
            {projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </Select>
        )}
      </Field>
      <Field label="Assignee" hint="Members of the project only">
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
      <Field label="Estimate (hours)" error={errors.estimate}>{(p) => <Input {...p} type="number" step={0.5} min={0.5} max={100} value={estimate} onChange={(e) => setEstimate(e.target.value)} />}</Field>
      <Field label="Recurrence">{(p) => <Select {...p} value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>{RECURRENCES.map((r) => <option key={r} value={r}>{RECURRENCE_LABEL[r]}</option>)}</Select>}</Field>
      <fieldset className="flex flex-col gap-1 sm:col-span-2">
        <legend className="mb-1 text-[13px] font-medium">Labels</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.labels.map((l) => (
            <Checkbox key={l.id} label={l.name} checked={labelIds.includes(l.id)} onChange={(e) => setLabelIds(e.target.checked ? [...labelIds, l.id] : labelIds.filter((x) => x !== l.id))} />
          ))}
          {data.labels.length === 0 ? <span className="text-[13px] text-muted">No labels yet. Create some in Settings.</span> : null}
        </div>
      </fieldset>
      <Field label="Description" hint="Markdown subset supported" className="sm:col-span-2">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
    </form>
  );
}

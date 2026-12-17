"use client";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, cn, Field, Input, Modal, Textarea } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { LABEL_COLORS } from "@/lib/types";
import { validateProject } from "@/lib/validation";

export interface ProjectFormOptions { projectId?: string }

export function ProjectFormModal({ options, onClose }: { options: ProjectFormOptions | null; onClose: () => void }) {
  const editing = options?.projectId;
  return (
    <Modal
      open={options !== null}
      onClose={onClose}
      title={editing ? "Edit project" : "New project"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="project-form">{editing ? "Save changes" : "Create project"}</Button>
        </>
      }
    >
      {options ? <ProjectForm options={options} onDone={onClose} /> : null}
    </Modal>
  );
}

function ProjectForm({ options, onDone }: { options: ProjectFormOptions; onDone: () => void }) {
  const { data, actions, me } = useApp();
  const project = options.projectId ? data.projects.find((p) => p.id === options.projectId) : undefined;
  const [name, setName] = useState(project?.name ?? "");
  const [key, setKey] = useState(project?.key ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<string>(project?.color ?? LABEL_COLORS[data.projects.length % LABEL_COLORS.length]!);
  const [memberIds, setMemberIds] = useState<string[]>(project?.memberIds ?? [me.id]);
  const [errors, setErrors] = useState<ReturnType<typeof validateProject>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateProject({ name, key, color }, data.projects, project?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const values = { name: name.trim(), key, description, color, memberIds };
    if (project) actions.updateProject(project.id, values);
    else actions.createProject(values);
    onDone();
  };

  return (
    <form id="project-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" error={errors.name} className="sm:col-span-2">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} data-autofocus />}</Field>
      <Field label="Key" error={errors.key} hint="2–5 uppercase letters, used in task codes">{(p) => <Input {...p} value={key} maxLength={5} onChange={(e) => setKey(e.target.value.toUpperCase())} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Color</legend>
        <div className="flex flex-wrap gap-2">
          {LABEL_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Color ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={cn("size-7 rounded-full border-2 border-transparent", color === c && "border-text")}
              style={{ background: c }}
            />
          ))}
        </div>
      </fieldset>
      <Field label="Description" className="sm:col-span-2">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {data.users.map((u) => (
            <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => setMemberIds((xs) => (e.target.checked ? [...xs, u.id] : xs.filter((x) => x !== u.id)))} />
          ))}
        </div>
      </fieldset>
    </form>
  );
}

"use client";
import { useState } from "react";
import { Avatar, Button, Checkbox, Field, Input, Modal, Textarea, cn, useToast } from "@/components/ui";
import { createProject, updateProject, type ProjectInput } from "@/lib/actions";
import { LABEL_COLORS, type Project } from "@/lib/types";
import { validateProjectForm } from "@/lib/validation";
import { useData, useMe, useMutate } from "@/components/app/AppProvider";

/** `project` undefined = create. Render only while open so state resets between uses. */
export function ProjectFormModal({ open, onClose, project, onSaved }: { open: boolean; onClose: () => void; project?: Project; onSaved?: (id: string) => void }) {
  return (
    <Modal open={open} onClose={onClose} title={project ? "Edit project" : "New project"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="project-form">{project ? "Save changes" : "Create project"}</Button></>}>
      {open ? <ProjectForm project={project} onClose={onClose} onSaved={onSaved} /> : null}
    </Modal>
  );
}

function ProjectForm({ project, onClose, onSaved }: { project?: Project; onClose: () => void; onSaved?: (id: string) => void }) {
  const data = useData();
  const me = useMe();
  const mutate = useMutate();
  const toast = useToast();
  const [name, setName] = useState(project?.name ?? "");
  const [key, setKey] = useState(project?.key ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<string>(project?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(project?.memberIds ?? [me.id]);
  const [errors, setErrors] = useState<ReturnType<typeof validateProjectForm>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateProjectForm({ name, key }, data.projects, project?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const input: ProjectInput = { name, key, description, color, memberIds };
    if (project) {
      mutate((d, c) => updateProject(d, project.id, input, c));
      toast({ message: "Project updated", tone: "success" });
      onSaved?.(project.id);
    } else {
      const r = mutate((d, c) => createProject(d, input, c));
      toast({ message: `Created ${r.project.name}`, tone: "success" });
      onSaved?.(r.project.id);
    }
    onClose();
  }
  return (
    <form id="project-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
      <Field label="Key" error={errors.key} hint="2–5 uppercase letters, used in task codes like WEB-12">{(p) => <Input {...p} value={key} maxLength={5} onChange={(e) => setKey(e.target.value.toUpperCase())} className="w-32 font-mono" />}</Field>
      <Field label="Description">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Color</legend>
        <div className="flex flex-wrap gap-2">
          {LABEL_COLORS.map((c) => (
            <label key={c} className={cn("flex size-8 cursor-pointer items-center justify-center rounded-full text-white ring-offset-2 ring-offset-surface focus-within:ring-2 focus-within:ring-ring", color === c && "ring-2 ring-text")} style={{ background: c }}>
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} className="sr-only" aria-label={`Color ${c}`} />
              {color === c ? <span aria-hidden>✓</span> : null}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {data.users.map((u) => (
            <div key={u.id} className="flex items-center gap-2">
              <Checkbox checked={memberIds.includes(u.id)} aria-label={u.name} onChange={(e) => setMemberIds(e.target.checked ? [...memberIds, u.id] : memberIds.filter((x) => x !== u.id))} />
              <Avatar name={u.name} color={u.color} size={20} />
              <span className="text-sm">{u.name}</span>
            </div>
          ))}
        </div>
      </fieldset>
    </form>
  );
}

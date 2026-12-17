"use client";
import { useRef, useState, type FormEvent } from "react";
import { Button, Checkbox, ColorDot, Field, Input, Modal, Textarea } from "@/components/ui";
import { validateProjectInput, type Errors } from "@/lib/validate";
import { LABEL_COLORS, type Project } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useCurrentUser, useLoaded } from "@/store/hooks";

/** Create (no `project`) or edit a project. Content mounts only while open so state resets each time. */
export function ProjectFormModal({ open, onClose, project }: { open: boolean; onClose: () => void; project?: Project }) {
  return (
    <Modal open={open} onClose={onClose} title={project ? "Edit project" : "New project"}>
      {open ? <ProjectForm key={project?.id ?? "new"} project={project} onClose={onClose} /> : null}
    </Modal>
  );
}

function ProjectForm({ project, onClose }: { project?: Project; onClose: () => void }) {
  const d = useLoaded();
  const me = useCurrentUser();
  const actions = useActions();
  const [name, setName] = useState(project?.name ?? "");
  const [key, setKey] = useState(project?.key ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<string>(project?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(project?.memberIds ?? [me.id]);
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = { name: name.trim(), key, description: description.trim(), color, memberIds };
    const errs = validateProjectInput(d, input, project?.id);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      const first = (["name", "key"] as const).find((k) => errs[k]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    try {
      if (project) actions.updateProject(project.id, input);
      else actions.createProject(input);
      onClose();
    } catch {
      // the action already showed a danger toast; keep the form open
    }
  };

  const toggleMember = (id: string, on: boolean) =>
    setMemberIds((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>
        {(p) => <Input {...p} name="name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />}
      </Field>
      <Field label="Key" error={errors.key} hint="2 to 5 uppercase letters, used in task codes like WEB-12.">
        {(p) => <Input {...p} name="key" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} className="font-mono uppercase" />}
      </Field>
      <Field label="Description">
        {(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}
      </Field>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-[13px] font-medium">Color</legend>
        <div role="radiogroup" aria-label="Project color" className="flex flex-wrap gap-2">
          {LABEL_COLORS.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="color" value={c} checked={color === c} onChange={() => setColor(c)} aria-label={`Color ${c}`} className="peer sr-only" />
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-transparent peer-checked:border-text peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                <ColorDot color={c} className="size-5" />
              </span>
            </label>
          ))}
        </div>
        {errors.color ? <p role="alert" className="text-xs text-danger">{errors.color}</p> : null}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        {d.users.map((u) => (
          <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => toggleMember(u.id, e.target.checked)} />
        ))}
      </fieldset>
      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">{project ? "Save project" : "Create project"}</Button>
      </div>
    </form>
  );
}

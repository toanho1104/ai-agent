"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Field, Input, Modal, Textarea, useToast } from "@/components/ui";
import { createProject, updateProject } from "@/lib/actions";
import { newId } from "@/lib/ids";
import { act, useDB } from "@/lib/store";
import { LABEL_COLORS, type Project } from "@/lib/types";
import { validateProjectInput, type Errors } from "@/lib/validation";
import { ColorPicker } from "./ColorPicker";

function Form({ project, onDone }: { project: Project | null; onDone: () => void }) {
  const d = useDB();
  const toast = useToast();
  const router = useRouter();
  const [name, setName] = useState(project?.name ?? "");
  const [key, setKey] = useState(project?.key ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<string>(project?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(project?.memberIds ?? [d.settings.currentUserId]);
  const [errors, setErrors] = useState<Errors>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProjectInput({ name, key, color }, d.projects, project?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const input = { name, key, description, color, memberIds };
    if (project) {
      act((x, actor) => updateProject(x, project.id, input, actor));
      toast({ message: "Project updated", tone: "success" });
    } else {
      const id = newId("p");
      act((x, actor) => createProject(x, input, actor, id));
      toast({ message: "Project created", tone: "success" });
      router.push(`/projects/${id}`);
    }
    onDone();
  };

  return (
    <form id="project-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} data-autofocus />}</Field>
      <Field label="Key" hint="2–5 uppercase letters, used in task codes like WEB-12" error={errors.key}>
        {(p) => <Input {...p} value={key} maxLength={5} onChange={(e) => setKey(e.target.value.toUpperCase())} />}
      </Field>
      <Field label="Description">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <div>
        <p className="mb-1 text-[13px] font-medium">Color</p>
        <ColorPicker value={color} onChange={setColor} label="Project color" />
      </div>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="grid grid-cols-2 gap-2">
          {d.users.map((u) => (
            <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => setMemberIds(e.target.checked ? [...memberIds, u.id] : memberIds.filter((m) => m !== u.id))} />
          ))}
        </div>
      </fieldset>
    </form>
  );
}

export function ProjectFormModal({ open, onClose, project }: { open: boolean; onClose: () => void; project: Project | null }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "Edit project" : "New project"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="project-form">{project ? "Save" : "Create project"}</Button></>}
    >
      {open ? <Form project={project} onDone={onClose} /> : null}
    </Modal>
  );
}

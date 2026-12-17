"use client";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, Modal, Textarea } from "@/components/ui";
import { createProject, updateProject } from "@/lib/actions";
import { LABEL_COLORS } from "@/lib/types";
import { validateProjectForm } from "@/lib/validate";
import { mutate, useApp } from "./AppProvider";

export function ColorPicker({ value, onChange, label = "Color" }: { value: string; onChange: (c: string) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {LABEL_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className="size-7 rounded-full border-2 border-transparent text-xs text-white aria-checked:border-text"
          style={{ background: c }}
        >
          {value === c ? "✓" : ""}
        </button>
      ))}
    </div>
  );
}

export function ProjectFormModal({ request, onClose }: { request: { projectId?: string }; onClose: () => void }) {
  const { data, me, toast } = useApp();
  const editing = request.projectId ? data.projects.find((p) => p.id === request.projectId) : undefined;
  const [name, setName] = useState(editing?.name ?? "");
  const [key, setKey] = useState(editing?.key ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [color, setColor] = useState<string>(editing?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(editing?.memberIds ?? [me.id]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateProjectForm({ name, key }, data.projects, editing?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const input = { name: name.trim(), key, description, color, memberIds };
    if (editing) mutate((d, c) => updateProject(d, editing.id, input, c));
    else mutate((d, c) => createProject(d, input, c));
    toast({ message: editing ? "Project updated" : "Project created", tone: "success" });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Edit project" : "New project"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="project-form">{editing ? "Save changes" : "Create project"}</Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}
        </Field>
        <Field label="Key" error={errors.key} hint="2–5 uppercase letters, used in task codes like WEB-12">
          {(p) => <Input {...p} value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} maxLength={5} />}
        </Field>
        <Field label="Description">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
        <div className="flex flex-col gap-1">
          <span className="text-[13px] font-medium">Color</span>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <fieldset>
          <legend className="mb-1 text-[13px] font-medium">Members</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.users.map((u) => (
              <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => setMemberIds(e.target.checked ? [...memberIds, u.id] : memberIds.filter((x) => x !== u.id))} />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

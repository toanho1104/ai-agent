"use client";
import { useId, useState } from "react";
import { Button, Checkbox, Field, Input, Modal, Textarea, useToast } from "@/components/ui";
import { createProject, updateProject, validateProjectInput } from "@/lib/mutations";
import { getData, useAppData, useUpdate } from "@/lib/store";
import { COLOR_NAMES } from "@/lib/colors";
import { LABEL_COLORS } from "@/lib/types";

function Form({ projectId, formId, onClose }: { projectId?: string; formId: string; onClose: () => void }) {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const existing = data.projects.find((p) => p.id === projectId);
  const [name, setName] = useState(existing?.name ?? "");
  const [key, setKey] = useState(existing?.key ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [color, setColor] = useState<string>(existing?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(existing?.memberIds ?? [data.settings.currentUserId]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = { name, key, description, color, memberIds };
    const { errors: errs } = validateProjectInput(getData(), input, projectId);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (existing) update((d) => updateProject(d, existing.id, input));
    else update((d) => createProject(d, input).data);
    toast({ message: existing ? `Updated ${name.trim()}` : `Created ${name.trim()}`, tone: "success" });
    onClose();
  }

  return (
    <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Key" error={errors.key} hint="2 to 5 uppercase letters, used in task codes">
        {(p) => <Input {...p} value={key} maxLength={5} onChange={(e) => setKey(e.target.value.toUpperCase())} />}
      </Field>
      <Field label="Description">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Color</legend>
        <div className="flex gap-2">
          {LABEL_COLORS.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name={`${formId}-color`} value={c} checked={color === c} onChange={() => setColor(c)} aria-label={`Color ${COLOR_NAMES[c]}`} className="peer sr-only" />
              <span className="block size-7 rounded-full ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-ring peer-focus-visible:ring-2 peer-focus-visible:ring-ring" style={{ background: c }} />
            </label>
          ))}
        </div>
        {errors.color ? <p role="alert" className="mt-1 text-xs text-danger">{errors.color}</p> : null}
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="flex flex-col gap-2">
          {data.users.map((u) => (
            <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => setMemberIds(e.target.checked ? [...memberIds, u.id] : memberIds.filter((x) => x !== u.id))} />
          ))}
        </div>
      </fieldset>
    </form>
  );
}

export function ProjectFormModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId?: string }) {
  const formId = useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={projectId ? "Edit project" : "New project"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form={formId}>{projectId ? "Save" : "Create project"}</Button></>}
    >
      {open ? <Form projectId={projectId} formId={formId} onClose={onClose} /> : null}
    </Modal>
  );
}

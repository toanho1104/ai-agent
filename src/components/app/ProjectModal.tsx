"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar, Button, Checkbox, Field, Input, Modal, Textarea } from "@/components/ui";
import * as A from "@/lib/actions";
import { LABEL_COLORS, type Project } from "@/lib/types";
import { useApp } from "./context";

export function ColorPicker({ value, onChange, label = "Color" }: { value: string; onChange: (c: string) => void; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {LABEL_COLORS.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={c} onClick={() => onChange(c)}
          className="size-7 rounded-full border-2 border-transparent" style={{ background: c, outline: value === c ? "2px solid var(--text)" : undefined, outlineOffset: 2 }}>
          {value === c ? <span className="text-xs text-white" aria-hidden>✓</span> : null}
        </button>
      ))}
    </div>
  );
}

function Form({ project, onClose }: { project?: Project; onClose: () => void }) {
  const { data, run, me, toast } = useApp();
  const router = useRouter();
  const [v, setV] = useState({ name: project?.name ?? "", key: project?.key ?? "", description: project?.description ?? "", color: project?.color ?? LABEL_COLORS[0], memberIds: project?.memberIds ?? [me.id] });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = A.validateProject(data, v, project?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    let id = "";
    run((d, c) => { const r = A.saveProject(d, v, project?.id, c); id = r.id; return r.data; });
    toast({ message: project ? "Project saved" : "Project created", tone: "success" });
    onClose();
    if (!project) router.push(`/projects/${id}`);
  };
  return (
    <form id="project-form" onSubmit={submit} noValidate className="flex flex-col gap-3">
      <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus />}</Field>
      <Field label="Key" hint="2–5 uppercase letters, used in task codes like WEB-12." error={errors.key}>
        {(p) => <Input {...p} value={v.key} onChange={(e) => setV({ ...v, key: e.target.value.toUpperCase() })} maxLength={5} />}
      </Field>
      <Field label="Description">{(p) => <Textarea {...p} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />}</Field>
      <div><p className="mb-1 text-[13px] font-medium">Color</p><ColorPicker value={v.color} onChange={(color) => setV({ ...v, color })} /></div>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="flex flex-col gap-1">
          {data.users.map((u) => (
            <div key={u.id} className="flex items-center gap-2">
              <Checkbox checked={v.memberIds.includes(u.id)} aria-label={u.name} onChange={(e) => setV({ ...v, memberIds: e.target.checked ? [...v.memberIds, u.id] : v.memberIds.filter((x) => x !== u.id) })} />
              <Avatar name={u.name} color={u.color} size={20} /><span>{u.name}</span>
            </div>
          ))}
        </div>
      </fieldset>
    </form>
  );
}

export function ProjectModal({ open, project, onClose }: { open: boolean; project?: Project; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={project ? "Edit project" : "New project"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="project-form">{project ? "Save" : "Create project"}</Button></>}>
      {open ? <Form key={project?.id ?? "new"} project={project} onClose={onClose} /> : null}
    </Modal>
  );
}

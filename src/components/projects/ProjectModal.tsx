"use client";
import { useState } from "react";
import { Button, Checkbox, Field, Input, Modal, Textarea, useToast } from "@/components/ui";
import * as M from "@/lib/mutations";
import { LABEL_COLORS } from "@/lib/types";
import { useDB } from "@/components/app/context";

function Form({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, run, me } = useDB();
  const toast = useToast();
  const p = id ? data.projects.find((x) => x.id === id) : undefined;
  const [v, setV] = useState<M.ProjectInput>(() => p ? { name: p.name, key: p.key, description: p.description, color: p.color, memberIds: p.memberIds } : { name: "", key: "", description: "", color: LABEL_COLORS[0], memberIds: [me.id] });
  const [errors, setErrors] = useState<Partial<Record<keyof M.ProjectInput, string>>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = M.validateProject(data, v, p?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (p) run((d, c) => M.updateProject(d, p.id, v, c));
    else run((d, c) => M.createProject(d, v, c).data);
    toast({ message: p ? "Project updated" : "Project created", tone: "success" });
    onClose();
  };
  return (
    <form id="project-form" onSubmit={submit} noValidate className="grid gap-4">
      <Field label="Name" error={errors.name}>{(f) => <Input {...f} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />}</Field>
      <Field label="Key" error={errors.key} hint="2–5 uppercase letters, used in task codes">{(f) => <Input {...f} value={v.key} maxLength={5} onChange={(e) => setV({ ...v, key: e.target.value.toUpperCase() })} />}</Field>
      <Field label="Description">{(f) => <Textarea {...f} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />}</Field>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Color</legend>
        <div className="flex gap-2" role="radiogroup" aria-label="Project color">
          {LABEL_COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={v.color === c} aria-label={`Color ${c}`} onClick={() => setV({ ...v, color: c })} className={`size-7 rounded-full border-2 ${v.color === c ? "border-text" : "border-transparent"}`} style={{ background: c }}>
              {v.color === c ? <span className="text-xs text-white">✓</span> : null}
            </button>
          ))}
        </div>
        {errors.color ? <p className="text-xs text-danger" role="alert">{errors.color}</p> : null}
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-[13px] font-medium">Members</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.users.map((u) => <Checkbox key={u.id} label={u.name} checked={v.memberIds.includes(u.id)} onChange={(e) => setV({ ...v, memberIds: e.target.checked ? [...v.memberIds, u.id] : v.memberIds.filter((m) => m !== u.id) })} />)}
        </div>
      </fieldset>
    </form>
  );
}

export function ProjectModal({ request, onClose }: { request: { id: string | null } | null; onClose: () => void }) {
  return (
    <Modal open={!!request} onClose={onClose} title={request?.id ? "Edit project" : "New project"} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="project-form">{request?.id ? "Save changes" : "Create project"}</Button></>}>
      {request ? <Form key={String(request.id)} id={request.id} onClose={onClose} /> : null}
    </Modal>
  );
}

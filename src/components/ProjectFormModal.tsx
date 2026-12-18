"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Field, Input, Modal, Textarea, cn, useToast } from "@/components/ui";
import { createProject, updateProject } from "@/lib/ops";
import { LABEL_COLORS } from "@/lib/types";
import { validateProject } from "@/lib/validate";
import { useApp, useUi } from "./AppContext";

export function ProjectFormModal() {
  const { projectForm, closeProjectForm } = useUi();
  if (!projectForm) return null;
  return <ProjectForm key={projectForm.projectId ?? "new"} projectId={projectForm.projectId} onClose={closeProjectForm} />;
}

function ProjectForm({ projectId, onClose }: { projectId: string | null; onClose: () => void }) {
  const app = useApp();
  const { data, me } = app;
  const router = useRouter();
  const toast = useToast();
  const editing = projectId ? data.projects.find((p) => p.id === projectId) : undefined;
  const [name, setName] = useState(editing?.name ?? "");
  const [key, setKey] = useState(editing?.key ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [color, setColor] = useState<string>(editing?.color ?? LABEL_COLORS[0]);
  const [memberIds, setMemberIds] = useState<string[]>(editing?.memberIds ?? [me.id]);
  const [errors, setErrors] = useState<{ name?: string; key?: string }>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = validateProject({ name, key }, data.projects, editing?.id);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const input = { name, key, description, color, memberIds };
    if (editing) {
      app.act((d, actor) => updateProject(d, editing.id, input, actor));
      toast({ message: "Project updated", tone: "success" });
    } else {
      const res = createProject(data, input, me.id);
      app.update(() => res.data);
      toast({ message: `Project ${res.project.name} created`, tone: "success" });
      router.push(`/projects/${res.project.id}`);
    }
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Edit project" : "New project"}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="project-form">{editing ? "Save changes" : "Create project"}</Button></>}
    >
      <form id="project-form" onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Name" error={errors.name}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
        <Field label="Key" error={errors.key} hint="2–5 uppercase letters, used in task codes">
          {(p) => <Input {...p} value={key} maxLength={5} onChange={(e) => setKey(e.target.value.toUpperCase())} className="font-mono" />}
        </Field>
        <Field label="Description">{(p) => <Textarea {...p} value={description} onChange={(e) => setDescription(e.target.value)} />}</Field>
        <fieldset>
          <legend className="mb-1 text-[13px] font-medium">Color</legend>
          <div className="flex flex-wrap gap-2">
            {LABEL_COLORS.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="project-color" value={c} checked={color === c} onChange={() => setColor(c)} className="peer sr-only" aria-label={`Color ${c}`} />
                <span className={cn("block size-7 rounded-full border-2 border-transparent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ring", color === c && "border-text")} style={{ background: c }}>
                  <span className="sr-only">{c}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-[13px] font-medium">Members</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {data.users.map((u) => (
              <Checkbox key={u.id} label={u.name} checked={memberIds.includes(u.id)} onChange={(e) => setMemberIds(e.target.checked ? [...memberIds, u.id] : memberIds.filter((x) => x !== u.id))} />
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

"use client";
import { useState } from "react";
import { Button, Card, ColorDot, ConfirmDialog, EmptyState, Field, Input, PageHeader, useToast } from "@/components/ui";
import { ColorSwatches } from "./ColorSwatches";
import { SettingsNav } from "./SettingsNav";
import { createLabel, deleteLabel, updateLabel } from "@/lib/admin";
import { useAppData, useUpdate } from "@/lib/store";
import { validateLabelInput } from "@/lib/validate";
import { LABEL_COLORS, type Label } from "@/lib/types";

function LabelRow({ label, onDelete }: { label: Label; onDelete: () => void }) {
  const data = useAppData()!;
  const update = useUpdate();
  const [name, setName] = useState(label.name);
  const [error, setError] = useState("");
  const commit = () => {
    if (name.trim() === label.name) return setError("");
    const { errors } = validateLabelInput(data, { name, color: label.color }, label.id);
    if (errors.name) return setError(errors.name);
    setError("");
    update((d) => updateLabel(d, label.id, { name }));
  };
  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <ColorDot color={label.color} />
        <Field label={`Name of label ${label.name}`} error={error} className="min-w-48 flex-1 [&>label]:sr-only">
          {(p) => (
            <Input {...p} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onBlur={commit}
              onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />
          )}
        </Field>
        <ColorSwatches value={label.color} label={`Color of ${label.name}`} onChange={(color) => update((d) => updateLabel(d, label.id, { color }))} />
        <Button variant="danger" onClick={onDelete}>Delete</Button>
      </div>
    </li>
  );
}

export function LabelsView() {
  const data = useAppData()!;
  const update = useUpdate();
  const toast = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState("");
  const [del, setDel] = useState<Label | null>(null);
  const used = del ? data.tasks.filter((t) => t.labelIds.includes(del.id)).length : 0;

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const { errors } = validateLabelInput(data, { name, color });
    if (errors.name) return setError(errors.name);
    update((d) => createLabel(d, { name, color }).data);
    setName(""); setError("");
    toast({ message: "Label created", tone: "success" });
  };

  return (
    <>
      <PageHeader title="Labels" />
      <SettingsNav />
      <div className="grid max-w-3xl gap-6">
        <Card>
          <form onSubmit={create} className="flex flex-col gap-4 p-5" noValidate>
            <Field label="New label name" error={error} hint="Up to 24 characters, unique.">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <ColorSwatches value={color} onChange={setColor} label="New label color" />
            <div><Button type="submit">Create label</Button></div>
          </form>
        </Card>
        {data.labels.length === 0 ? (
          <EmptyState title="No labels yet" description="Create a label to categorize tasks." />
        ) : (
          <Card><ul className="divide-y divide-border">
            {data.labels.map((l) => <LabelRow key={`${l.id}:${l.name}`} label={l} onDelete={() => setDel(l)} />)}
          </ul></Card>
        )}
      </div>
      <ConfirmDialog
        open={!!del}
        danger
        title="Delete label"
        message={`Delete "${del?.name}"? Used by ${used} ${used === 1 ? "task" : "tasks"}; it will be removed from them.`}
        confirmLabel="Delete"
        onCancel={() => setDel(null)}
        onConfirm={() => { if (del) update((d) => deleteLabel(d, del.id)); setDel(null); toast({ message: "Label deleted", tone: "success" }); }}
      />
    </>
  );
}

"use client";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, ColorDot, EmptyState, Field, Input, PageHeader, useToast } from "@/components/ui";
import { ColorPicker } from "@/components/app/ColorPicker";
import { SettingsNav } from "@/components/app/SettingsNav";
import { useUi } from "@/components/app/UiProvider";
import { createLabel, deleteLabel, labelUsage, updateLabel } from "@/lib/actions";
import { act, useDB } from "@/lib/store";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { validateLabelInput } from "@/lib/validation";

function LabelRow({ label }: { label: Label }) {
  const d = useDB();
  const ui = useUi();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(label.name);
  const [color, setColor] = useState(label.color);
  const [error, setError] = useState<string | null>(null);
  const used = labelUsage(d, label.id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateLabelInput(name, d.labels, label.id);
    setError(err);
    if (err) return;
    act((x, actor) => updateLabel(x, label.id, name, color, actor));
    setEditing(false);
  };
  const remove = async () => {
    const ok = await ui.confirm({ title: "Delete label", message: `Delete "${label.name}"? It is used by ${used} task${used === 1 ? "" : "s"} and will be removed from ${used === 1 ? "it" : "them"}.`, confirmLabel: "Delete" });
    if (!ok) return;
    act((x, actor) => deleteLabel(x, label.id, actor));
    toast({ message: `Label "${label.name}" deleted`, tone: "success" });
  };

  if (editing) {
    return (
      <li className="px-5 py-3">
        <form onSubmit={save} noValidate className="flex flex-col gap-3">
          <Field label="Name" error={error ?? undefined}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
          <ColorPicker value={color} onChange={setColor} label={`Color for ${label.name}`} />
          <div className="flex gap-2"><Button type="submit" size="sm">Save</Button><Button size="sm" variant="secondary" onClick={() => { setEditing(false); setName(label.name); setColor(label.color); setError(null); }}>Cancel</Button></div>
        </form>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-3 px-5 py-3 text-sm">
      <ColorDot color={label.color} />
      <span className="flex-1 font-medium">{label.name}</span>
      <Badge>{used} task{used === 1 ? "" : "s"}</Badge>
      <Button size="sm" variant="secondary" aria-label={`Edit ${label.name}`} onClick={() => setEditing(true)}>Edit</Button>
      <Button size="sm" variant="ghost" aria-label={`Delete ${label.name}`} onClick={remove}>Delete</Button>
    </li>
  );
}

export default function LabelsPage() {
  const d = useDB();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateLabelInput(name, d.labels);
    setError(err);
    if (err) return;
    act((x, actor) => createLabel(x, name, color, actor));
    setName("");
  };
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="New label" />
          <form onSubmit={create} noValidate className="flex flex-col gap-4 p-5">
            <Field label="Name" hint="Up to 24 characters, unique" error={error ?? undefined}>{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
            <ColorPicker value={color} onChange={setColor} label="Label color" />
            <div><Button type="submit">Create label</Button></div>
          </form>
        </Card>
        <Card>
          <CardHeader title="Labels" description={`${d.labels.length} labels`} />
          {d.labels.length === 0 ? <div className="p-5"><EmptyState title="No labels" description="Create a label to categorize tasks." /></div> : (
            <ul className="divide-y divide-border">{d.labels.map((l) => <LabelRow key={l.id} label={l} />)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}

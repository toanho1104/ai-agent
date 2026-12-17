"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, EmptyState, Field, Input, PageHeader } from "@/components/ui";
import { createLabel, deleteLabel, labelUsage, updateLabel } from "@/lib/actions";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { validateLabelName } from "@/lib/validate";
import { mutate, useApp } from "@/components/app/AppProvider";
import { ColorPicker } from "@/components/app/ProjectFormModal";

function LabelRow({ label }: { label: Label }) {
  const { data, confirm, toast } = useApp();
  const [name, setName] = useState(label.name);
  const [err, setErr] = useState("");
  const commit = () => {
    const e = validateLabelName(name, data.labels, label.id);
    setErr(e ?? "");
    if (e) return;
    if (name.trim() !== label.name) mutate((d, c) => updateLabel(d, label.id, { name }, c));
  };
  async function remove() {
    const n = labelUsage(data, label.id);
    if (!(await confirm({ title: "Delete label", message: `Delete "${label.name}"? It is used by ${n} task${n === 1 ? "" : "s"} and will be removed from ${n === 1 ? "it" : "them"}.`, confirmLabel: "Delete", danger: true }))) return;
    mutate((d, c) => deleteLabel(d, label.id, c));
    toast({ message: "Label deleted", tone: "success" });
  }
  return (
    <li className="flex flex-wrap items-start gap-4 px-5 py-3">
      <div className="w-56"><Field label="Name" error={err}>{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />}</Field></div>
      <div className="flex flex-col gap-1"><span className="text-[13px] font-medium">Color</span><ColorPicker label={`Color for ${label.name}`} value={label.color} onChange={(c) => mutate((d, cx) => updateLabel(d, label.id, { color: c }, cx))} /></div>
      <div className="ml-auto self-end"><Button variant="danger" size="sm" onClick={remove}>Delete<span className="sr-only"> {label.name}</span></Button></div>
    </li>
  );
}

export default function LabelsPage() {
  const { data } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [err, setErr] = useState("");
  function add(e: FormEvent) {
    e.preventDefault();
    const v = validateLabelName(name, data.labels);
    setErr(v ?? "");
    if (v) return;
    mutate((d, c) => createLabel(d, name, color, c));
    setName("");
  }
  return (
    <>
      <PageHeader title="Labels" description="Used to categorize tasks" />
      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader title="New label" />
          <form onSubmit={add} className="flex flex-wrap items-start gap-4 p-5" noValidate>
            <div className="w-56"><Field label="Name" error={err}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field></div>
            <div className="flex flex-col gap-1"><span className="text-[13px] font-medium">Color</span><ColorPicker label="New label color" value={color} onChange={setColor} /></div>
            <Button type="submit" className="self-end">Add label</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title={`All labels (${data.labels.length})`} />
          {data.labels.length === 0 ? <div className="p-5"><EmptyState title="No labels" description="Create a label above." /></div> : <ul className="divide-y divide-border">{data.labels.map((l) => <LabelRow key={l.id} label={l} />)}</ul>}
        </Card>
      </div>
    </>
  );
}

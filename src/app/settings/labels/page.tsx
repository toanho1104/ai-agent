"use client";
import { useState } from "react";
import { Button, Card, EmptyState, Field, Input, PageHeader, useToast } from "@/components/ui";
import * as M from "@/lib/mutations";
import { LABEL_COLORS } from "@/lib/types";
import { useDB, useUI } from "@/components/app/context";

function ColorPicker({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5">
      {LABEL_COLORS.map((c) => <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={`Color ${c}`} onClick={() => onChange(c)} className={`size-6 rounded-full border-2 ${value === c ? "border-text" : "border-transparent"}`} style={{ background: c }}>{value === c ? <span className="text-[10px] text-white">✓</span> : null}</button>)}
    </div>
  );
}

function Row({ id }: { id: string }) {
  const { data, run } = useDB();
  const ui = useUI();
  const label = data.labels.find((l) => l.id === id)!;
  const [name, setName] = useState(label.name);
  const [err, setErr] = useState<string | null>(null);
  const commit = () => {
    if (name.trim() === label.name) { setErr(null); return; }
    const e = M.validateLabelName(data, name, id);
    setErr(e);
    if (!e) run((d, c) => M.updateLabel(d, id, { name }, c));
  };
  const del = async () => {
    const n = M.labelUsage(data, id);
    if (await ui.confirm({ title: "Delete label", message: n ? `"${label.name}" is used by ${n} task${n === 1 ? "" : "s"}. It will be removed from them.` : `Delete "${label.name}"? No tasks use it.`, confirmLabel: "Delete", danger: true })) run((d, c) => M.deleteLabel(d, id, c));
  };
  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3">
      <Field label="Label name" error={err ?? undefined} className="w-56">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); }} />}</Field>
      <div className="pt-6"><ColorPicker label={`Color for ${label.name}`} value={label.color} onChange={(c) => run((d, cx) => M.updateLabel(d, id, { color: c }, cx))} /></div>
      <Button variant="ghost" className="mt-6 ml-auto" aria-label={`Delete label ${label.name}`} onClick={del}>Delete</Button>
    </li>
  );
}

export default function LabelsPage() {
  const { data, run } = useDB();
  const toast = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [err, setErr] = useState<string | null>(null);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const er = M.validateLabelName(data, name);
    setErr(er);
    if (er) return;
    run((d, c) => M.createLabel(d, name, color, c));
    toast({ message: "Label created", tone: "success" });
    setName("");
  };
  return (
    <>
      <PageHeader title="Labels" description="Used to categorize tasks" />
      <Card className="mb-6 p-5">
        <form onSubmit={add} className="flex flex-wrap items-start gap-3" noValidate>
          <Field label="New label" error={err ?? undefined} className="w-56">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. urgent-fix" />}</Field>
          <div className="pt-6"><ColorPicker label="New label color" value={color} onChange={setColor} /></div>
          <Button type="submit" className="mt-6">Add label</Button>
        </form>
      </Card>
      {data.labels.length === 0 ? <EmptyState title="No labels" description="Create your first label above." /> : <Card><ul className="divide-y divide-border">{data.labels.map((l) => <Row key={l.id} id={l.id} />)}</ul></Card>}
    </>
  );
}

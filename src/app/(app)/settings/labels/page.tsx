"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, cn, ColorDot, EmptyState, Field, Input, PageHeader } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import { useUi } from "@/components/app/ui-context";
import { countLabelUse } from "@/lib/ops";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { validateLabel } from "@/lib/validation";

function ColorPicker({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {LABEL_COLORS.map((c) => (
        <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={value === c} onClick={() => onChange(c)} className={cn("size-6 rounded-full border-2 border-transparent", value === c && "border-text")} style={{ background: c }} />
      ))}
    </div>
  );
}

function LabelRow({ label }: { label: Label }) {
  const { data, actions } = useApp();
  const { confirm } = useUi();
  const [name, setName] = useState(label.name);
  const [error, setError] = useState<string>();
  const save = (nm: string, color: string) => {
    const err = validateLabel(nm, color, data.labels, label.id).name;
    setError(err);
    if (err) return false;
    if (nm.trim() !== label.name || color !== label.color) actions.updateLabel(label.id, nm, color);
    return true;
  };
  const remove = async () => {
    const n = countLabelUse(data, label.id);
    if (await confirm({ title: "Delete label", message: `Delete “${label.name}”? It is used by ${n} task${n === 1 ? "" : "s"} and will be removed from ${n === 1 ? "it" : "them"}.`, confirmLabel: "Delete" })) actions.deleteLabel(label.id);
  };
  return (
    <li className="grid gap-3 border-b border-border px-5 py-3 last:border-b-0 md:grid-cols-[1fr_auto_auto] md:items-start">
      <Field label={`Name of label ${label.name}`} error={error}>
        {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => { if (!save(name, label.color)) return; }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />}
      </Field>
      <div className="md:mt-7"><ColorPicker label={`Color of ${label.name}`} value={label.color} onChange={(c) => save(name, c)} /></div>
      <div className="md:mt-6"><Button variant="ghost" size="sm" onClick={remove} aria-label={`Delete label ${label.name}`}>Delete</Button></div>
    </li>
  );
}

export default function LabelsPage() {
  const { data, actions } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState<string>();
  const add = (e: FormEvent) => {
    e.preventDefault();
    const err = validateLabel(name, color, data.labels).name;
    setError(err);
    if (err) return;
    actions.createLabel(name, color);
    setName("");
  };
  return (
    <>
      <PageHeader title="Labels" description="Shared across all projects." />
      <div className="space-y-6">
        <Card>
          <CardHeader title="New label" />
          <form onSubmit={add} noValidate className="flex flex-wrap items-start gap-4 p-5">
            <Field label="Name" error={error} className="w-64">{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
            <div className="mt-7"><ColorPicker label="New label color" value={color} onChange={setColor} /></div>
            <Button type="submit" className="mt-6">Create label</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title={`All labels (${data.labels.length})`} />
          {data.labels.length === 0 ? <div className="p-5"><EmptyState title="No labels" description="Create a label above." /></div> : (
            <ul>{data.labels.map((l) => <LabelRow key={`${l.id}-${l.name}-${l.color}`} label={l} />)}</ul>
          )}
        </Card>
        <p className="flex items-center gap-2 text-[13px] text-muted"><ColorDot color={color} /> Names are unique (ignoring case) and up to 24 characters.</p>
      </div>
    </>
  );
}

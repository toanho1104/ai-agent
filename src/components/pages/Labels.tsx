"use client";
import { useState } from "react";
import { useData, useMutate } from "@/components/app/AppProvider";
import { useConfirm } from "@/components/app/ConfirmProvider";
import { Button, Card, CardHeader, cn, ColorDot, EmptyState, Field, Input, PageHeader, useToast } from "@/components/ui";
import { createLabel, deleteLabel, labelUsage, updateLabel } from "@/lib/actions";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { validateLabelName } from "@/lib/validation";
import { SettingsNav } from "./SettingsNav";

function ColorPicker({ value, onChange, name }: { value: string; onChange: (c: string) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label="Color" className="flex gap-1.5">
      {LABEL_COLORS.map((c) => (
        <label key={c} className={cn("flex size-6 cursor-pointer items-center justify-center rounded-full text-xs text-white focus-within:ring-2 focus-within:ring-ring", value === c && "ring-2 ring-text ring-offset-1 ring-offset-surface")} style={{ background: c }}>
          <input type="radio" name={name} className="sr-only" aria-label={`Color ${c}`} checked={value === c} onChange={() => onChange(c)} />
          {value === c ? <span aria-hidden>✓</span> : null}
        </label>
      ))}
    </div>
  );
}

export function Labels() {
  const data = useData();
  const mutate = useMutate();
  const toast = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState("");
  return (
    <>
      <PageHeader title="Labels" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="New label" />
          <form className="flex flex-col gap-3 p-5" noValidate onSubmit={(e) => {
            e.preventDefault();
            const err = validateLabelName(name, data.labels);
            setError(err ?? "");
            if (err) return;
            mutate((d, c) => createLabel(d, name, color, c));
            toast({ message: "Label created", tone: "success" });
            setName("");
          }}>
            <Field label="Name" error={error}>{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
            <ColorPicker name="new-label-color" value={color} onChange={setColor} />
            <div><Button type="submit">Create label</Button></div>
          </form>
        </Card>
        <Card>
          <CardHeader title={`All labels (${data.labels.length})`} />
          {data.labels.length === 0 ? <div className="p-5"><EmptyState title="No labels" description="Create a label above." /></div> : (
            <ul className="divide-y divide-border">{data.labels.map((l) => <LabelRow key={l.id} label={l} />)}</ul>
          )}
        </Card>
      </div>
    </>
  );
}

function LabelRow({ label }: { label: Label }) {
  const data = useData();
  const mutate = useMutate();
  const confirm = useConfirm();
  const toast = useToast();
  const [name, setName] = useState(label.name);
  const [error, setError] = useState("");
  const used = labelUsage(data, label.id);
  function commit() {
    if (name.trim() === label.name) { setError(""); return; }
    const err = validateLabelName(name, data.labels, label.id);
    setError(err ?? "");
    if (err) return;
    mutate((d, c) => updateLabel(d, label.id, { name }, c));
  }
  async function remove() {
    const ok = await confirm({ title: "Delete label", message: `Delete “${label.name}”? It is used by ${used} task${used === 1 ? "" : "s"} and will be removed from ${used === 1 ? "it" : "them"}.`, confirmLabel: "Delete", danger: true });
    if (!ok) return;
    mutate((d, c) => deleteLabel(d, label.id, c));
    toast({ message: "Label deleted" });
  }
  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3">
      <span className="pt-2"><ColorDot color={label.color} className="size-3.5" /></span>
      <div className="min-w-40 flex-1">
        <Field label={`Name of ${label.name}`} error={error}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />}</Field>
        <p className="mt-1 text-xs text-muted">{used} task{used === 1 ? "" : "s"}</p>
      </div>
      <div className="pt-6"><ColorPicker name={`color-${label.id}`} value={label.color} onChange={(c) => mutate((d, ctx) => updateLabel(d, label.id, { color: c }, ctx))} /></div>
      <div className="pt-6"><Button variant="danger" size="sm" onClick={remove} aria-label={`Delete label ${label.name}`}>Delete</Button></div>
    </li>
  );
}

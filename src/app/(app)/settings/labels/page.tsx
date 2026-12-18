"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, ColorDot, EmptyState, Field, Input, PageHeader, cn, useToast } from "@/components/ui";
import { useApp, useConfirm } from "@/components/AppContext";
import { createLabel, deleteLabel, labelUsage, updateLabel } from "@/lib/ops";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { validateLabel } from "@/lib/validate";

function ColorPicker({ value, onChange, name }: { value: string; onChange: (c: string) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label="Color" className="flex gap-1.5">
      {LABEL_COLORS.map((c) => (
        <label key={c} className="cursor-pointer">
          <input type="radio" name={name} className="peer sr-only" checked={value === c} onChange={() => onChange(c)} aria-label={`Color ${c}`} />
          <span className={cn("block size-6 rounded-full border-2 border-transparent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ring", value === c && "border-text")} style={{ background: c }} />
        </label>
      ))}
    </div>
  );
}

export default function LabelsPage() {
  const app = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState<{ id: string; name: string; color: string; error?: string } | null>(null);

  function add(e: FormEvent) {
    e.preventDefault();
    const errs = validateLabel(name, color, app.data.labels);
    if (errs.name || errs.color) { setError(errs.name ?? errs.color); return; }
    setError(undefined);
    app.act((d, a) => createLabel(d, name, color, a));
    setName("");
  }
  function save(l: Label) {
    if (!editing) return;
    const errs = validateLabel(editing.name, editing.color, app.data.labels, l.id);
    if (errs.name || errs.color) { setEditing({ ...editing, error: errs.name ?? errs.color }); return; }
    app.act((d, a) => updateLabel(d, l.id, editing.name, editing.color, a));
    setEditing(null);
  }
  async function remove(l: Label) {
    const n = labelUsage(app.data, l.id);
    const ok = await confirm({ title: "Delete label", message: n ? `"${l.name}" is used by ${n} task${n === 1 ? "" : "s"}. It will be removed from them.` : `Delete "${l.name}"? No tasks use it.`, confirmLabel: "Delete", danger: true });
    if (ok) { app.act((d, a) => deleteLabel(d, l.id, a)); toast({ message: `Label ${l.name} deleted` }); }
  }

  return (
    <>
      <PageHeader title="Labels" description="Labels are shared across all projects." />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="New label" />
          <form onSubmit={add} noValidate className="flex flex-wrap items-start gap-3 p-5">
            <Field label="Name" error={error} className="w-56">{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />}</Field>
            <div className="flex flex-col gap-1"><span className="text-[13px] font-medium">Color</span><div className="flex h-9 items-center"><ColorPicker value={color} onChange={setColor} name="new-label-color" /></div></div>
            <Button type="submit" className="mt-6">Create label</Button>
          </form>
        </Card>
        {app.data.labels.length === 0 ? <EmptyState title="No labels" description="Create a label to categorize tasks." /> : (
          <Card>
            <CardHeader title={`All labels (${app.data.labels.length})`} />
            <ul className="divide-y divide-border">
              {app.data.labels.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  {editing?.id === l.id ? (
                    <form className="flex flex-1 flex-wrap items-start gap-3" noValidate onSubmit={(e) => { e.preventDefault(); save(l); }}>
                      <Field label="Label name" error={editing.error} className="w-52">{(p) => <Input {...p} value={editing.name} autoFocus onChange={(e) => setEditing({ ...editing, name: e.target.value, error: undefined })} />}</Field>
                      <div className="mt-6"><ColorPicker value={editing.color} onChange={(c) => setEditing({ ...editing, color: c })} name={`color-${l.id}`} /></div>
                      <Button type="submit" size="sm" className="mt-6">Save</Button><Button size="sm" variant="secondary" className="mt-6" onClick={() => setEditing(null)}>Cancel</Button>
                    </form>
                  ) : (
                    <>
                      <span className="flex items-center gap-2 text-sm"><ColorDot color={l.color} className="size-3" />{l.name}<span className="text-xs text-muted">{labelUsage(app.data, l.id)} tasks</span></span>
                      <span className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing({ id: l.id, name: l.name, color: l.color })} aria-label={`Edit ${l.name}`}>Edit</Button><Button size="sm" variant="ghost" onClick={() => remove(l)} aria-label={`Delete ${l.name}`}>Delete</Button></span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}

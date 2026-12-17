"use client";
import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader, ColorDot, EmptyState, Field, Input, PageHeader, cn } from "@/components/ui";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { useUI } from "@/components/ui-state";
import { validateLabelName } from "@/lib/validate";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { useActions } from "@/store/actions";
import { useLoaded } from "@/store/hooks";

const COLOR_NAMES = ["Indigo", "Sky", "Green", "Amber", "Red", "Pink", "Violet", "Slate"];

function ColorPicker({ value, onChange, label }: { value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {LABEL_COLORS.map((c, i) => {
        const selected = c === value;
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={COLOR_NAMES[i]}
            onClick={() => onChange(c)}
            className={cn(
              "inline-flex size-6 items-center justify-center rounded-full border-2 text-[11px] font-bold text-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected ? "border-text" : "border-transparent",
            )}
            style={{ background: c }}
          >
            {selected ? <span aria-hidden>✓</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function LabelRow({ label }: { label: Label }) {
  const d = useLoaded();
  const actions = useActions();
  const ui = useUI();
  const [name, setName] = useState(label.name);
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const n = name.trim();
    if (n === label.name) { setError(null); setName(n); return; }
    const err = validateLabelName(d, n, label.id);
    if (err) return setError(err);
    setError(null);
    if (actions.updateLabel(label.id, { name: n })) setName(n);
  };

  const remove = async () => {
    const n = actions.labelUsage(label.id);
    const ok = await ui.confirm({
      title: `Delete label "${label.name}"?`,
      message: `${n} ${n === 1 ? "task uses" : "tasks use"} this label. It will be removed from ${n === 1 ? "it" : "them"}.`,
      confirmLabel: "Delete label",
      tone: "danger",
    });
    if (ok) actions.deleteLabel(label.id);
  };

  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3">
      <span className="mt-3"><ColorDot color={label.color} /></span>
      <div className="min-w-48 flex-1">
        <Field label={`Name of label ${label.name}`} error={error ?? undefined} className="[&>label]:sr-only">
          {(p) => (
            <Input
              {...p}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") { setName(label.name); setError(null); }
              }}
            />
          )}
        </Field>
      </div>
      <div className="mt-1.5">
        <ColorPicker label={`Color of ${label.name}`} value={label.color} onChange={(c) => actions.updateLabel(label.id, { color: c })} />
      </div>
      <Button variant="danger" size="sm" onClick={remove} aria-label={`Delete label ${label.name}`}>Delete</Button>
    </li>
  );
}

export function LabelsView() {
  const d = useLoaded();
  const actions = useActions();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [error, setError] = useState<string | undefined>();

  const create = (e: FormEvent) => {
    e.preventDefault();
    const err = validateLabelName(d, name);
    if (err) return setError(err);
    if (actions.createLabel(name, color)) {
      setName("");
      setError(undefined);
    }
  };

  return (
    <div>
      <PageHeader title="Labels" description="Organize tasks with colored labels" />
      <SettingsNav />
      <div className="grid max-w-3xl gap-6">
        <Card>
          <CardHeader title="New label" />
          <form onSubmit={create} noValidate className="grid gap-3 px-5 py-4">
            <Field label="Label name" error={error}>
              {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Customer" />}
            </Field>
            <ColorPicker label="New label color" value={color} onChange={setColor} />
            <div><Button type="submit">Create label</Button></div>
          </form>
        </Card>
        {d.labels.length === 0 ? (
          <EmptyState title="No labels yet" description="Create a label above to start organizing tasks." />
        ) : (
          <Card>
            <ul className="divide-y divide-border" aria-label="Labels">
              {d.labels.map((l) => <LabelRow key={l.id} label={l} />)}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}

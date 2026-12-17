"use client";
import { useState } from "react";
import { ColorPicker } from "@/components/app/ProjectModal";
import { useApp } from "@/components/app/context";
import { Button, Card, CardHeader, ColorDot, EmptyState, Field, Input, PageHeader } from "@/components/ui";
import * as A from "@/lib/actions";
import { LABEL_COLORS, type Label } from "@/lib/types";
import { SettingsNav } from "../SettingsNav";

function Row({ label }: { label: Label }) {
  const { data, run, confirm } = useApp();
  const [name, setName] = useState(label.name);
  const [err, setErr] = useState<string | null>(null);
  const commit = () => {
    if (name.trim() === label.name) return setErr(null);
    const e = A.validateLabel(data, name, label.id);
    setErr(e);
    if (!e) run((d, c) => A.saveLabel(d, { name, color: label.color }, label.id, c));
  };
  const del = async () => {
    const n = A.labelUsage(data, label.id);
    if (await confirm({ title: "Delete label", message: `Delete "${label.name}"? It will be removed from ${n} task${n === 1 ? "" : "s"}.`, confirmLabel: "Delete" })) run((d, c) => A.deleteLabel(d, label.id, c));
  };
  return (
    <li className="flex flex-wrap items-start gap-3 px-5 py-3">
      <ColorDot color={label.color} className="mt-3.5" />
      <div className="w-56">
        <Field label={`Name of ${label.name}`} error={err ?? undefined}>{(p) => <Input {...p} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && commit()} />}</Field>
      </div>
      <div className="mt-6"><ColorPicker value={label.color} label={`Color of ${label.name}`} onChange={(color) => run((d, c) => A.saveLabel(d, { name: label.name, color }, label.id, c))} /></div>
      <Button variant="danger" size="sm" className="mt-6 ml-auto" onClick={del}>Delete</Button>
    </li>
  );
}

export default function Labels() {
  const { data, run } = useApp();
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0]);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <PageHeader title="Labels" />
      <SettingsNav />
      <div className="flex max-w-3xl flex-col gap-6">
        <Card>
          <CardHeader title="New label" />
          <form className="flex flex-wrap items-end gap-3 p-5" onSubmit={(e) => { e.preventDefault(); const er = A.validateLabel(data, name); setErr(er); if (er) return; run((d, c) => A.saveLabel(d, { name, color }, undefined, c)); setName(""); }}>
            <div className="w-56"><Field label="Name" error={err ?? undefined}>{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field></div>
            <ColorPicker value={color} onChange={setColor} />
            <Button type="submit">Create label</Button>
          </form>
        </Card>
        <Card>
          <CardHeader title={`Labels (${data.labels.length})`} />
          {data.labels.length === 0 ? <div className="p-5"><EmptyState title="No labels" description="Create one above." /></div> : <ul className="divide-y divide-border">{data.labels.map((l) => <Row key={l.id + l.name + l.color} label={l} />)}</ul>}
        </Card>
      </div>
    </>
  );
}

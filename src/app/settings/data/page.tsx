"use client";
import { useRef, useState } from "react";
import { useApp } from "@/components/app/context";
import { Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { createSeedData } from "@/data/seed";
import { replaceData } from "@/lib/store";
import type { AppData } from "@/lib/types";
import { validateAppData } from "@/lib/validate";
import { SettingsNav } from "../SettingsNav";

export default function DataPage() {
  const { data, confirm, toast } = useApp();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<{ name: string; data: AppData } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "teamdesk-data.json"; a.click();
    URL.revokeObjectURL(url);
  };
  const pick = async (file?: File) => {
    setPending(null); setErrors([]);
    if (!file) return;
    let json: unknown;
    try { json = JSON.parse(await file.text()); } catch { return setErrors(["File is not valid JSON."]); }
    const v = validateAppData(json);
    if (v.ok) setPending({ name: file.name, data: v.data }); else setErrors(v.errors);
  };
  const apply = async () => {
    if (!pending || !(await confirm({ title: "Replace all data", message: "This replaces everything currently stored in this browser with the imported file.", confirmLabel: "Replace data" }))) return;
    replaceData(pending.data);
    toast({ message: "Data imported", tone: "success" });
    setPending(null);
    if (input.current) input.current.value = "";
  };
  const reset = async () => {
    if (await confirm({ title: "Reset to demo data", message: "All your changes will be lost and the demo data restored.", confirmLabel: "Reset" })) { replaceData(createSeedData()); toast({ message: "Demo data restored", tone: "success" }); }
  };
  return (
    <>
      <PageHeader title="Data" />
      <SettingsNav />
      <div className="flex max-w-2xl flex-col gap-6">
        <Card>
          <CardHeader title="Export" description={`${data.users.length} users, ${data.projects.length} projects, ${data.tasks.length} tasks`} />
          <div className="p-5"><Button onClick={exportJson}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Choose a TeamDesk JSON export. Nothing changes until you confirm." />
          <div className="flex flex-col gap-3 p-5">
            <input ref={input} type="file" accept="application/json,.json" aria-label="JSON file to import" onChange={(e) => pick(e.target.files?.[0])} className="text-sm" />
            {errors.length ? <div role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger"><p className="font-medium">Import failed. No data was changed.</p><ul className="list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul></div> : null}
            {pending ? (
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="font-medium">Preview of {pending.name}</p>
                <p>{pending.data.users.length} users · {pending.data.projects.length} projects · {pending.data.tasks.length} tasks</p>
                <div className="mt-2 flex gap-2"><Button onClick={apply}>Replace data…</Button><Button variant="secondary" onClick={() => { setPending(null); if (input.current) input.current.value = ""; }}>Cancel</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Restore the demo data." />
          <div className="p-5"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </>
  );
}

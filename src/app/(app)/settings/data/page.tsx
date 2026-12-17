"use client";
import { useState } from "react";
import { createSeedData } from "@/data/seed";
import { Button, Card, CardHeader, PageHeader, useToast } from "@/components/ui";
import { SettingsNav } from "@/components/app/SettingsNav";
import { useUi } from "@/components/app/UiProvider";
import { summarizeData, validateAppData } from "@/lib/importData";
import { replaceData, useDB } from "@/lib/store";
import type { AppData } from "@/lib/types";

export default function DataPage() {
  const d = useDB();
  const ui = useUi();
  const toast = useToast();
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<{ name: string; data: AppData } | null>(null);
  const [inputKey, setInputKey] = useState(0);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "teamdesk-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  const onFile = async (file: File | undefined) => {
    setErrors([]);
    setPending(null);
    if (!file) return;
    const res = validateAppData(await file.text());
    if (res.ok) setPending({ name: file.name, data: res.data });
    else setErrors(res.errors);
  };
  const applyImport = async () => {
    if (!pending) return;
    const ok = await ui.confirm({ title: "Replace all data", message: "This replaces every user, project and task with the imported file. This cannot be undone.", confirmLabel: "Replace data" });
    if (!ok) return;
    replaceData(pending.data);
    setPending(null);
    setInputKey((k) => k + 1);
    toast({ message: "Data imported", tone: "success" });
  };
  const reset = async () => {
    const ok = await ui.confirm({ title: "Reset to demo data", message: "All your changes will be lost and the demo data restored.", confirmLabel: "Reset" });
    if (!ok) return;
    replaceData(createSeedData());
    toast({ message: "Demo data restored", tone: "success" });
  };
  const summary = pending ? summarizeData(pending.data) : null;

  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download everything as one JSON file" />
          <div className="p-5"><Button onClick={exportJson}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Replace all data from a previously exported file" />
          <div className="flex flex-col gap-3 p-5">
            <label className="flex flex-col gap-1 text-[13px] font-medium">
              JSON file
              <input key={inputKey} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm font-normal file:mr-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-sm" />
            </label>
            {errors.length ? (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger">
                <p className="font-medium">This file can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {summary && pending ? (
              <div className="rounded-md bg-info-bg p-3 text-sm text-info">
                <p className="font-medium">Preview of {pending.name}</p>
                <p>{summary.users} users, {summary.projects} projects, {summary.tasks} tasks</p>
                <div className="mt-2"><Button size="sm" onClick={applyImport}>Replace data…</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Restore the deterministic demo data" />
          <div className="p-5"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </>
  );
}

"use client";
import { useRef, useState } from "react";
import { useData, useReplaceData } from "@/components/app/AppProvider";
import { useConfirm } from "@/components/app/ConfirmProvider";
import { Button, Card, CardHeader, PageHeader, useToast } from "@/components/ui";
import { createSeedData } from "@/data/seed";
import { todayISO } from "@/lib/dates";
import { validateImport, type ImportResult } from "@/lib/importData";
import { SettingsNav } from "./SettingsNav";

export function DataSettings() {
  const data = useData();
  const replace = useReplaceData();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");

  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `teamdesk-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setResult(validateImport(await file.text()));
  }
  async function applyImport() {
    if (!result?.ok) return;
    const ok = await confirm({ title: "Replace all data", message: "This replaces all current data with the imported file. This cannot be undone.", confirmLabel: "Replace data", danger: true });
    if (!ok) return;
    replace(result.data);
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
    toast({ message: "Data imported", tone: "success" });
  }
  async function reset() {
    const ok = await confirm({ title: "Reset to demo data", message: "All your changes will be lost and the demo data restored.", confirmLabel: "Reset", danger: true });
    if (!ok) return;
    replace(createSeedData());
    toast({ message: "Demo data restored", tone: "success" });
  }
  return (
    <>
      <PageHeader title="Data" />
      <SettingsNav />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download everything as a JSON file." />
          <div className="p-5"><Button onClick={exportJson}>Export JSON</Button></div>
        </Card>
        <Card>
          <CardHeader title="Import" description="Replace all data with a previously exported file." />
          <div className="flex flex-col gap-3 p-5">
            <label className="flex flex-col gap-1 text-[13px] font-medium">JSON file
              <input ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm font-normal" />
            </label>
            {result && !result.ok ? (
              <div role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger">
                <p className="font-medium">{fileName} can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {result?.ok ? (
              <div className="rounded-md bg-info-bg p-3 text-sm text-info">
                <p className="font-medium">Preview of {fileName}</p>
                <p>{result.summary.users} users · {result.summary.projects} projects · {result.summary.tasks} tasks</p>
                <div className="mt-2 flex gap-2"><Button size="sm" onClick={applyImport}>Replace data…</Button><Button size="sm" variant="secondary" onClick={() => { setResult(null); if (fileRef.current) fileRef.current.value = ""; }}>Cancel</Button></div>
              </div>
            ) : null}
          </div>
        </Card>
        <Card>
          <CardHeader title="Reset" description="Restore the demo data set." />
          <div className="p-5"><Button variant="danger" onClick={reset}>Reset to demo data</Button></div>
        </Card>
      </div>
    </>
  );
}

"use client";
import { useRef, useState } from "react";
import { Button, Card, CardHeader, PageHeader, useToast } from "@/components/ui";
import { useApp, useConfirm } from "@/components/AppContext";
import { createSeedData } from "@/data/seed";
import { replaceData } from "@/lib/store";
import { validateImport, type ImportResult } from "@/lib/validate";

export default function DataPage() {
  const app = useApp();
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");

  function exportJson() {
    const blob = new Blob([JSON.stringify(app.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `teamdesk-export-${app.today}.json`; a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(file: File | undefined) {
    setResult(null);
    if (!file) return;
    setFileName(file.name);
    try {
      const text = await file.text();
      setResult(validateImport(JSON.parse(text)));
    } catch {
      setResult({ ok: false, errors: ["The file is not valid JSON."] });
    }
  }

  async function applyImport() {
    if (!result?.ok || !result.data) return;
    const c = result.counts!;
    const ok = await confirm({ title: "Replace all data", message: `This replaces everything with ${c.users} users, ${c.projects} projects and ${c.tasks} tasks from ${fileName}.`, confirmLabel: "Replace data", danger: true });
    if (!ok) return;
    replaceData(result.data);
    setResult(null); setFileName("");
    if (fileRef.current) fileRef.current.value = "";
    toast({ message: "Data imported", tone: "success" });
  }

  async function reset() {
    const ok = await confirm({ title: "Reset to demo data", message: "All your changes will be lost and the demo data restored.", confirmLabel: "Reset", danger: true });
    if (!ok) return;
    replaceData(createSeedData());
    toast({ message: "Demo data restored", tone: "success" });
  }

  return (
    <>
      <PageHeader title="Data" description="Everything is stored in this browser." />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <CardHeader title="Export" description="Download all data as a JSON file." />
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
                <p className="font-medium">This file can&apos;t be imported. Nothing was changed.</p>
                <ul className="mt-1 list-disc pl-5">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </div>
            ) : null}
            {result?.ok ? (
              <div role="status" className="rounded-md bg-success-bg p-3 text-sm text-success">
                <p className="font-medium">Valid file. Preview:</p>
                <p>{result.counts!.users} users · {result.counts!.projects} projects · {result.counts!.tasks} tasks</p>
              </div>
            ) : null}
            <div><Button variant="danger" disabled={!result?.ok} onClick={applyImport}>Replace data…</Button></div>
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
